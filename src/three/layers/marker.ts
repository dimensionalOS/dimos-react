// visualization_msgs.Marker / MarkerArray: every marker type RViz draws except meshes (MESH_RESOURCE shows its bounding
// box and is reported). Markers are kept by (ns, id), replaced on ADD, removed on DELETE/DELETEALL or when their
// lifetime runs out (on the data clock, so a paused replay keeps them), and each is placed by its own header's frame.
import {
    BoxGeometry,
    BufferGeometry,
    ConeGeometry,
    CylinderGeometry,
    DoubleSide,
    Float32BufferAttribute,
    Group,
    InstancedMesh,
    Matrix4,
    Mesh,
    MeshLambertMaterial,
    Points,
    PointsMaterial,
    SphereGeometry,
    Vector3,
} from "three"
import type { Color, Object3D } from "three"
import { disposeTree } from "../robot_model.ts"
import { FatLines } from "../lines.ts"
import { LabelPool } from "../labels.ts"
import { type LayerContext, registerLayer, rgba, subscribeDecoded, type Topic } from "./registry.ts"
import type { FrameInfo } from "../viewer.ts"
import { poseMatrix } from "./pose.tsx"

export const MARKER_TYPE = {
    ARROW: 0,
    CUBE: 1,
    SPHERE: 2,
    CYLINDER: 3,
    LINE_STRIP: 4,
    LINE_LIST: 5,
    CUBE_LIST: 6,
    SPHERE_LIST: 7,
    POINTS: 8,
    TEXT: 9,
    MESH: 10,
    TRIANGLES: 11,
}
const ACTION = { ADD: 0, DELETE: 2, DELETEALL: 3 }

type PointMessage = { x: number; y: number; z: number }
type ColorMessage = Parameters<typeof rgba>[0]

/** A decoded visualization_msgs.Marker (the fields the layer reads). */
export interface MarkerMessage {
    header?: { frame_id?: string }
    ns?: string
    id?: number
    type?: number
    action?: number
    pose?: Parameters<typeof poseMatrix>[0]
    scale?: { x?: number; y?: number; z?: number }
    color?: ColorMessage
    lifetime?: { sec?: number; nsec?: number }
    points?: PointMessage[]
    colors?: ColorMessage[]
    text?: string
}

/** A decoded Marker or MarkerArray. */
export interface MarkerMessages extends MarkerMessage {
    markers?: MarkerMessage[]
}

interface KeptMarker {
    object: Object3D
    frame: string
    pose: Matrix4
    expiresAt: number
    label?: { text: string; color: string }
}

const unitBox = new BoxGeometry(1, 1, 1)
const unitSphere = new SphereGeometry(0.5, 20, 14)
// three's cylinders run along Y; markers' along Z
const unitCylinder = new CylinderGeometry(0.5, 0.5, 1, 24).rotateX(Math.PI / 2)
const unitCone = new ConeGeometry(0.5, 1, 20)
const shared: Set<BufferGeometry> = new Set([unitBox, unitSphere, unitCylinder, unitCone])

function material(color: ColorMessage): MeshLambertMaterial {
    const { color: rgb, alpha } = rgba(color)
    return new MeshLambertMaterial({ color: rgb, transparent: alpha < 1, opacity: alpha, side: DoubleSide })
}

function arrow(marker: MarkerMessage): Group {
    const group = new Group()
    const scale = marker.scale ?? {}
    let start = new Vector3(),
        end = new Vector3(scale.x || 1, 0, 0)
    let shaft = scale.y || 0.05,
        head = scale.z || 0.1,
        headLength = 0
    if (marker.points && marker.points.length >= 2) {
        // points form: start→end, scale = shaft diameter, head diameter, head length
        start = new Vector3(marker.points[0].x, marker.points[0].y, marker.points[0].z)
        end = new Vector3(marker.points[1].x, marker.points[1].y, marker.points[1].z)
        shaft = scale.x || 0.05
        head = scale.y || shaft * 2
        headLength = scale.z || 0
    }
    const direction = end.clone().sub(start)
    const length = direction.length() || 1e-3
    headLength = headLength || Math.min(length * 0.3, head * 1.5)
    const paint = material(marker.color)
    const body = new Mesh(unitCylinder, paint)
    body.scale.set(shaft, shaft, Math.max(1e-3, length - headLength))
    body.position.set(0, 0, (length - headLength) / 2)
    const tip = new Mesh(unitCone, paint)
    tip.rotation.x = Math.PI / 2
    tip.scale.set(head, headLength, head)
    tip.position.set(0, 0, length - headLength / 2)
    group.add(body, tip)
    group.position.copy(start)
    group.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), direction.normalize())
    const wrapper = new Group()
    wrapper.add(group)
    return wrapper
}

const pointsOf = (marker: MarkerMessage): Vector3[] =>
    (marker.points ?? []).map((point) => new Vector3(point.x, point.y, point.z))

function colorsOf(marker: MarkerMessage, count: number): Color[] | null {
    const list = marker.colors ?? []
    return list.length === count ? list.map((color) => rgba(color).color) : null
}

export class MarkerLayer {
    root = new Group()
    #kept: Map<string, KeptMarker> = new Map()
    #labels = new LabelPool()
    #stop: () => void
    #unsupported = 0
    context: LayerContext

    constructor(context: LayerContext, topic: Topic) {
        this.context = context
        this.root.add(this.#labels.group)
        const isArray = topic.type === "visualization_msgs.MarkerArray"
        this.#stop = subscribeDecoded(
            context,
            topic,
            { maxHz: 30, reliable: isArray },
            (message: MarkerMessages, timestamp: number | undefined) => {
                for (const marker of isArray ? (message.markers ?? []) : [message]) {
                    this.#apply(marker)
                }
                context.viewer.noteData(timestamp)
            },
        )
    }

    #apply(marker: MarkerMessage) {
        const key = `${marker.ns}/${marker.id}`
        if (marker.action === ACTION.DELETEALL) {
            for (const [other] of this.#kept) {
                if (!marker.ns || other.startsWith(`${marker.ns}/`)) {
                    this.#remove(other)
                }
            }
            return
        }
        this.#remove(key)
        if (marker.action === ACTION.DELETE) {
            return
        }
        const object = this.#build(marker)
        if (!object) {
            return
        }
        object.matrixAutoUpdate = false
        const lifetime = (marker.lifetime?.sec ?? 0) + (marker.lifetime?.nsec ?? 0) / 1e9
        const kept: KeptMarker = {
            object,
            frame: marker.header?.frame_id ?? "",
            pose: poseMatrix(marker.pose),
            expiresAt: lifetime > 0 ? this.context.viewer.dataClock() + lifetime * 1000 : Infinity,
        }
        if (marker.type === MARKER_TYPE.TEXT) {
            const { color } = rgba(marker.color)
            kept.label = { text: marker.text ?? "", color: `#${color.getHexString()}` }
        }
        this.#kept.set(key, kept)
        this.root.add(object)
    }

    #build(marker: MarkerMessage): Group | null {
        const scale = marker.scale ?? { x: 1, y: 1, z: 1 }
        const sized = (geometry: BufferGeometry) => {
            const mesh = new Mesh(geometry, material(marker.color))
            mesh.scale.set(scale.x || 1e-3, scale.y || 1e-3, scale.z || 1e-3)
            const group = new Group()
            group.add(mesh)
            return group
        }
        switch (marker.type) {
            case MARKER_TYPE.ARROW:
                return arrow(marker)
            case MARKER_TYPE.CUBE:
                return sized(unitBox)
            case MARKER_TYPE.SPHERE:
                return sized(unitSphere)
            case MARKER_TYPE.CYLINDER:
                return sized(unitCylinder)
            case MARKER_TYPE.MESH:
                this.#unsupported++
                this.context.setStatus({
                    problem: `${this.#unsupported} MESH_RESOURCE marker(s) drawn as their bounding box`,
                })
                return sized(unitBox)
            case MARKER_TYPE.LINE_STRIP:
            case MARKER_TYPE.LINE_LIST: {
                const list = pointsOf(marker)
                const perPoint = colorsOf(marker, list.length)
                const lines = new FatLines(this.context.viewer.resolution, {
                    width: Math.max(0.005, scale.x || 0.02),
                    worldUnits: true,
                    vertexColors: !!perPoint,
                    color: rgba(marker.color).color,
                })
                const step = marker.type === MARKER_TYPE.LINE_LIST ? 2 : 1
                for (let index = 0; index + 1 < list.length; index += step) {
                    const a = list[index],
                        b = list[index + 1]
                    lines.push(a.x, a.y, a.z, b.x, b.y, b.z, perPoint?.[index])
                }
                lines.commit()
                const group = new Group()
                group.add(lines.object)
                return group
            }
            case MARKER_TYPE.CUBE_LIST:
            case MARKER_TYPE.SPHERE_LIST: {
                const list = pointsOf(marker)
                const mesh = new InstancedMesh(
                    marker.type === MARKER_TYPE.CUBE_LIST ? unitBox : unitSphere,
                    material(marker.color),
                    Math.max(1, list.length),
                )
                const perPoint = colorsOf(marker, list.length)
                const matrix = new Matrix4()
                list.forEach((point, index) => {
                    mesh.setMatrixAt(
                        index,
                        matrix.makeScale(scale.x || 0.05, scale.y || 0.05, scale.z || 0.05).setPosition(point),
                    )
                    if (perPoint) {
                        mesh.setColorAt(index, perPoint[index])
                    }
                })
                mesh.count = list.length
                mesh.frustumCulled = false
                const group = new Group()
                group.add(mesh)
                return group
            }
            case MARKER_TYPE.POINTS: {
                const list = pointsOf(marker)
                const geometry = new BufferGeometry().setFromPoints(list)
                const perPoint = colorsOf(marker, list.length)
                if (perPoint) {
                    geometry.setAttribute(
                        "color",
                        new Float32BufferAttribute(
                            perPoint.flatMap((color) => [color.r, color.g, color.b]),
                            3,
                        ),
                    )
                }
                const { color, alpha } = rgba(marker.color)
                const cloud = new Points(
                    geometry,
                    new PointsMaterial({
                        size: scale.x || 0.05,
                        color: perPoint ? 0xffffff : color,
                        vertexColors: !!perPoint,
                        transparent: alpha < 1,
                        opacity: alpha,
                    }),
                )
                const group = new Group()
                group.add(cloud)
                return group
            }
            case MARKER_TYPE.TEXT:
                return new Group()
            case MARKER_TYPE.TRIANGLES: {
                const list = pointsOf(marker)
                const geometry = new BufferGeometry().setFromPoints(list)
                const perPoint = colorsOf(marker, list.length)
                if (perPoint) {
                    geometry.setAttribute(
                        "color",
                        new Float32BufferAttribute(
                            perPoint.flatMap((color) => [color.r, color.g, color.b]),
                            3,
                        ),
                    )
                }
                geometry.computeVertexNormals()
                const paint = material(marker.color)
                paint.vertexColors = !!perPoint
                const mesh = new Mesh(geometry, paint)
                mesh.scale.set(scale.x || 1, scale.y || 1, scale.z || 1)
                const group = new Group()
                group.add(mesh)
                return group
            }
        }
        this.context.setStatus({ problem: `unknown marker type ${marker.type}` })
        return null
    }

    #remove(key: string) {
        const kept = this.#kept.get(key)
        if (!kept) {
            return
        }
        this.#kept.delete(key)
        kept.object.traverse((child) => {
            // a shared unit geometry is detached so disposeTree leaves it alone
            const holder = child as { geometry?: BufferGeometry | null }
            if (holder.geometry && shared.has(holder.geometry)) {
                holder.geometry = null
            }
        })
        disposeTree(kept.object)
    }

    /** The data jumped (a replay's seek): what was kept belongs to another time. */
    reset() {
        for (const key of [...this.#kept.keys()]) {
            this.#remove(key)
        }
        this.context.viewer.requestRender()
    }

    update(frame: FrameInfo) {
        const missing: Set<string> = new Set()
        this.#labels.begin()
        const scratch = new Vector3()
        for (const [key, kept] of this.#kept) {
            if (frame.dataNow > kept.expiresAt) {
                this.#remove(key)
                this.context.viewer.requestRender()
                continue
            }
            const world = this.context.tf.lookup(kept.frame, frame.fixedFrame)
            kept.object.visible = !!world
            if (!world) {
                missing.add(kept.frame)
                continue
            }
            kept.object.matrix.multiplyMatrices(world, kept.pose)
            kept.object.matrixWorldNeedsUpdate = true
            if (kept.label) {
                this.#labels.place(kept.label.text, scratch.setFromMatrixPosition(kept.object.matrix), kept.label.color)
            }
        }
        this.#labels.end()
        this.context.setStatus({
            info: `${this.#kept.size} markers`,
            problem: missing.size
                ? `no TF path to "${frame.fixedFrame}" from ${[...missing].map((name) => `"${name}"`).join(", ")}`
                : null,
            frame: [...missing][0] ?? "",
        })
    }

    dispose() {
        this.#stop()
        this.reset()
        this.#labels.dispose()
    }
}

registerLayer({
    id: "marker",
    label: "Markers",
    types: ["visualization_msgs.Marker", "visualization_msgs.MarkerArray"],
    defaults: {},
    create: (context, topic) => {
        if (!topic) {
            throw new Error("the marker layer draws a topic (it has no setData)")
        }
        return new MarkerLayer(context, topic)
    },
})
