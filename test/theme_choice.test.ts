// Theme v2: the per-browser pick ("dimos.theme", adopting "portal.theme" once), the device's default on Desktop,
// onTheme's data on load and on every change, and themeColors() reading the same values as before for every skin.
import { afterEach, beforeEach, test, vi } from "vitest"
import { testGlobals } from "./fake_globals.ts"
import { assert, assertEquals } from "./assert.ts"
import { resolveTheme } from "../src/theme/resolve.ts"
import { SKINS, TOKENS_CSS } from "../src/theme/tokens.ts"

type Dom = InstanceType<typeof import("happy-dom").Window>
let dom: Dom
const saved = { fetch: globalThis.fetch }

async function page(url: string): Promise<typeof import("../src/theme/theme.ts")> {
    const { Window } = await import("happy-dom")
    dom = new Window({ url })
    testGlobals.window = dom
    testGlobals.self = dom
    testGlobals.parent = dom
    testGlobals.location = dom.location
    testGlobals.document = dom.document
    Object.defineProperty(globalThis, "localStorage", { value: dom.localStorage, configurable: true, writable: true })
    testGlobals.getComputedStyle = dom.getComputedStyle.bind(dom)
    testGlobals.addEventListener = dom.addEventListener.bind(dom)
    testGlobals.removeEventListener = dom.removeEventListener.bind(dom)
    testGlobals.dispatchEvent = dom.dispatchEvent.bind(dom)
    // a fresh module per test: its following state starts over
    vi.resetModules()
    return await import("../src/theme/theme.ts")
}

/** Resolves once `count` calls have come in. */
function calls<T>(count: number) {
    const got: T[] = []
    let done: () => void
    const all = new Promise<void>((resolve) => (done = resolve))
    return { got, all, push: (value: T) => got.push(value) >= count && done() }
}

beforeEach(() => {
    testGlobals.fetch = saved.fetch
})
afterEach(async () => {
    testGlobals.fetch = saved.fetch
    await dom?.happyDOM.close()
})

test("the old portal.theme is adopted once into dimos.theme, then left alone", async () => {
    const theme = await page("http://localhost/apps/demo/")
    dom.localStorage.setItem("portal.theme", "research")
    assertEquals(theme.chosenTheme(), "research")
    assertEquals(dom.localStorage.getItem("dimos.theme"), "research")
    dom.localStorage.setItem("portal.theme", "retro")
    assertEquals(theme.chosenTheme(), "research")
    assertEquals(theme.desktopSkin(), "research")
})

test("phosphor (hackerman's old id) migrates as hackerman; nothing saved means no pick", async () => {
    const theme = await page("http://localhost/apps/demo/")
    dom.localStorage.setItem("portal.theme", "phosphor")
    assertEquals(theme.chosenTheme(), "hackerman")
    dom.localStorage.clear()
    assertEquals(theme.chosenTheme(), null)
    assertEquals(dom.localStorage.getItem("dimos.theme.migrated"), "1")
    dom.localStorage.setItem("portal.theme", "green")
    assertEquals(theme.chosenTheme(), null)
})

test("on Desktop with no pick: the device's default for new web users (GET /gateways/desktop/themes)", async () => {
    const theme = await page("http://localhost/apps/demo/")
    const asked: string[] = []
    testGlobals.fetch = (url: string) => {
        asked.push(String(url))
        return Promise.resolve(new Response(JSON.stringify({ default: "green", themes: [] })))
    }
    assertEquals(theme.desktopSkin(), "portal")
    const changed = calls<void>(1)
    theme.watchDesktopTheme(() => changed.push())
    await changed.all
    assert(asked.includes("/gateways/desktop/themes"), `${asked}`)
    assertEquals(theme.desktopSkin(), "green")
    // the browser's own pick outranks the default
    dom.localStorage.setItem("dimos.theme", "retro")
    assertEquals(theme.desktopSkin(), "retro")
})

test("off Desktop: Portal unless this browser picked, and no server is asked", async () => {
    const theme = await page("http://localhost/demo/")
    testGlobals.fetch = () => {
        throw new Error("off Desktop nothing is fetched")
    }
    dom.localStorage.setItem("dimos.theme.default", "green")
    assertEquals(theme.desktopSkin(), "portal")
    dom.localStorage.setItem("dimos.theme", "research")
    assertEquals(theme.desktopSkin(), "research")
})

test("onTheme: called on load and on every change (storage event, Desktop's theme-preview event)", async () => {
    const theme = await page("http://localhost/apps/demo/")
    // Desktop's bus as GET ui/events, and what it says on it
    const sources: { url: string; listeners: ((message: { data: string }) => void)[] }[] = []
    testGlobals.EventSource = class {
        listeners: ((message: { data: string }) => void)[] = []
        constructor(readonly url: string) {
            sources.push(this)
        }
        addEventListener(_type: string, listener: (message: { data: string }) => void) {
            this.listeners.push(listener)
        }
        close() {}
    }
    testGlobals.fetch = (url: string) =>
        Promise.resolve(
            new Response(
                JSON.stringify(
                    String(url).endsWith("/tweaker") ? { preview: null } : { default: "portal", themes: [] },
                ),
                { status: String(url).endsWith("/vars") ? 404 : 200 },
            ),
        )
    const seen = calls<import("../src/theme/theme.ts").ThemeInfo>(3)
    const off = theme.onTheme(seen.push)
    await vi.waitUntil(() => seen.got.length === 1)
    assertEquals(sources.map((source) => source.url), ["http://localhost/gateways/desktop/ui/events"])
    dom.localStorage.setItem("dimos.theme", "vibeslop-light")
    dom.dispatchEvent(new dom.StorageEvent("storage", { key: "dimos.theme" }))
    await vi.waitUntil(() => seen.got.length === 2)
    dom.localStorage.setItem("dimos.theme", "retro")
    const preview = "html:root {\n    --dimos-desktop--primary--bg--page: #123456;\n}\n"
    sources[0].listeners.forEach((listener) =>
        listener({ data: JSON.stringify({ type: "theme-preview", css: preview }) })
    )
    await seen.all
    off()
    const [first, second, third] = seen.got
    assertEquals([first.id, first.name, first.dark], ["portal", "Portal", true])
    assertEquals([second.id, second.dark], ["vibeslop-light", false])
    assertEquals(third.id, "retro")
    assertEquals(third.values["--dimos-desktop--primary--bg--page"].css, "#123456")
    assert(third.css.includes("--dimos-desktop--primary--bg--page: #123456;"))
    assertEquals(dom.document.getElementById("dimos-theme-preview")?.textContent, preview)
    // every value is worked out: nothing left to compute
    for (const [name, value] of Object.entries(first.values)) {
        assert(!/var\(/.test(value.css), `${name} still reads a variable: ${value.css}`)
    }
    assertEquals(first.values["--dimos-desktop--primary--fg--accent"].kind, "color")
})

test("onTheme on Desktop reads the device's merged variables (GET /gateways/desktop/themes/{id}/vars)", async () => {
    const theme = await page("http://localhost/apps/demo/")
    dom.localStorage.setItem("dimos.theme", "mine")
    testGlobals.fetch = (url: string) =>
        Promise.resolve(
            new Response(
                JSON.stringify(
                    String(url).endsWith("/vars")
                        ? {
                            id: "mine",
                            name: "Mine",
                            dark: false,
                            vars: { "--dimos-desktop--mode--dark": "0", "--dimos-desktop--a": "#fff" },
                        }
                        : { default: "portal", themes: [] },
                ),
            ),
        )
    const info = await new Promise<import("../src/theme/theme.ts").ThemeInfo>((resolve) => {
        const off = theme.onTheme((got) => {
            off()
            resolve(got)
        })
    })
    assertEquals([info.id, info.name, info.dark], ["mine", "Mine", false])
    assertEquals(info.values["--dimos-desktop--a"].css, "#ffffff")
})

/** `--name: value` of the rules a skin sees at page level (:root, then its html[data-skin] rule). */
function pageVars(css: string, skin: string): Record<string, string> {
    const out: Record<string, string> = {}
    for (const match of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const selector = match[1].trim()
        if (selector === ":root" || selector === `html[data-skin="${skin}"]`) {
            for (const declaration of match[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
                out[declaration[1]] = declaration[2].trim()
            }
        }
    }
    return out
}

// themeColors()'s fields as 0.3 read them, by their old names
const OLD_NAMES: Record<string, string> = {
    bg: "--bg",
    surface: "--surface",
    raised: "--raised",
    card: "--card",
    fg: "--fg",
    mutedFg: "--muted-fg",
    border: "--border",
    primary: "--primary",
    primaryFg: "--primary-fg",
    ok: "--ok",
    warn: "--warn",
    danger: "--danger",
    info: "--info",
    sceneBg: "--scene-bg",
    sceneGrid: "--scene-grid",
    sceneGridMajor: "--scene-grid-major",
    sceneFloor: "--scene-floor",
    sceneWall: "--scene-wall",
    sceneWallRim: "--scene-wall-rim",
    axisX: "--axis-x",
    axisY: "--axis-y",
    axisZ: "--axis-z",
    mono: "--mono",
    sans: "--sans",
}

test("themeColors() gives the same values as 0.3's bundled tokens, in every skin", async () => {
    const theme = await page("http://localhost/demo/")
    const old = await Deno.readTextFile(new URL("./fixtures/tokens_v1.css", import.meta.url))
    assertEquals(SKINS.length, 8)
    for (const skin of SKINS) {
        const before = resolveTheme(pageVars(old, skin)).values
        const now = resolveTheme(pageVars(TOKENS_CSS, skin)).values
        // a computed style that answers each variable with its worked-out value
        testGlobals.getComputedStyle = () => ({ getPropertyValue: (name: string) => now[name]?.css ?? "" })
        const colors = theme.themeColors() as Record<string, unknown>
        for (const [field, name] of Object.entries(OLD_NAMES)) {
            assertEquals(colors[field], before[name]?.css ?? "", `${skin} ${field}`)
        }
        assertEquals(colors.cat, [1, 2, 3, 4].map((n) => before[`--cat-${n}`].css), `${skin} cat`)
        assert(colors.bg, `${skin} has a background`)
    }
})
