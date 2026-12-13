// Desktop's theme without React: the theme this browser shows (dimos.theme, else Desktop's default, else Portal) and corners, applied to <html> and followed live (README "Theme").
import { SKIN_NAMES, SKINS, TOKENS_CSS } from "./tokens.ts"
import { COMPONENT_CSS } from "./css.ts"
import { type Resolved, resolveTheme } from "./resolve.ts"

export { SKIN_NAMES, SKINS }
export type { Resolved }

/** This browser's own theme pick. */
export const THEME_KEY = "dimos.theme"
/** The device's default for new web users, as last heard. */
export const DEFAULT_THEME_KEY = "dimos.theme.default"
/** The old per-device pick, adopted once into THEME_KEY. */
export const LEGACY_THEME_KEY = "portal.theme"
const MIGRATED_KEY = "dimos.theme.migrated"
/** @deprecated the theme key's old name: now THEME_KEY ("dimos.theme"). */
export const SKIN_KEY = THEME_KEY
export const CORNERS_KEY = "portal.corners"
export const DESKTOP_THEME_URL = "/theme.css"
/** Desktop's theme list: `{ default, themes: [{ id, name, dark, builtin }] }`. */
export const DESKTOP_THEMES_URL = "/gateways/desktop/themes"
/** The shell's old message to its frames (`{ type: "dimos-theme", id?, preview?, version? }`): no longer listened for. */
export const THEME_MESSAGE = "dimos-theme"
const PREVIEW_STYLE = "dimos-theme-preview"
const BASE_THEME = "portal"
const THEME_ID = /^[a-z0-9-]+$/
const PREFIX = "--dimos-desktop--"

/** Corners: "sharp", "rounded", or "theme" (the skin's own). */
export type Corners = "sharp" | "rounded" | "theme"

/** The theme's palette (themeColors()): CSS color strings, plus the mono / sans font stacks. */
export interface ThemeColors {
    bg: string
    surface: string
    raised: string
    card: string
    fg: string
    mutedFg: string
    border: string
    primary: string
    primaryFg: string
    ok: string
    warn: string
    danger: string
    info: string
    sceneBg: string
    sceneGrid: string
    sceneGridMajor: string
    /** a floor plan's floor, wall and wall-edge colors (optional tokens: "" when a skin leaves them out) */
    sceneFloor: string
    sceneWall: string
    sceneWallRim: string
    axisX: string
    axisY: string
    axisZ: string
    /** the four categorical colors */
    cat: string[]
    mono: string
    sans: string
}

/** What applyTheme put in effect. */
export interface AppliedTheme {
    skin: string
    corners: Corners
    dark: boolean
    square: boolean
}

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">
function store(): Store | null {
    try {
        return globalThis.localStorage ?? null
    } catch {
        return null
    }
}
function stored(key: string): string | null {
    try {
        return store()?.getItem(key) ?? null
    } catch {
        return null
    }
}
function save(key: string, value: string | null): void {
    try {
        if (value === null) {
            store()?.removeItem(key)
        } else if (stored(key) !== value) {
            store()?.setItem(key, value)
        }
    } catch {
        // storage unavailable: this page only
    }
}
const validId = (id: string | null | undefined): string | null => (id && THEME_ID.test(id) ? id : null)

/** Whether this page is one of Desktop's apps (served at /apps/<name>/, so Desktop's /theme.css is there). */
export function onDesktop(): boolean {
    return !!globalThis.location?.pathname?.startsWith("/apps/")
}

/** This browser's own theme pick, or null (it follows the device's default); the old "portal.theme" is adopted once. */
export function chosenTheme(): string | null {
    const id = validId(stored(THEME_KEY))
    if (id || stored(MIGRATED_KEY)) {
        return id
    }
    save(MIGRATED_KEY, "1")
    const old = stored(LEGACY_THEME_KEY)
    // phosphor was renamed hackerman
    const migrated = validId(old === "phosphor" ? "hackerman" : old)
    save(THEME_KEY, migrated)
    return migrated
}

/** The device's default theme for new web users as last heard (null off Desktop, or before it was ever asked). */
export function defaultTheme(): string | null {
    return onDesktop() ? validId(stored(DEFAULT_THEME_KEY)) : null
}

/** The theme this browser shows: the shell's word, else its own pick, else the device's default, else Portal. */
export function desktopSkin(): string {
    return live.id ?? chosenTheme() ?? defaultTheme() ?? BASE_THEME
}

/** Desktop's corners setting: "sharp", "rounded", or "theme" (the skin's own). */
export function desktopCorners(): Corners {
    const value = stored(CORNERS_KEY)
    return value === "sharp" || value === "rounded" ? value : "theme"
}

/** Adds a <style> (once per id) holding `css`; returns it. */
function ensureStyle(id: string, css: string, { first = false }: { first?: boolean } = {}): HTMLStyleElement {
    let style = document.querySelector<HTMLStyleElement>(`style[data-dimos-react="${id}"]`)
    if (!style) {
        style = document.createElement("style")
        style.dataset.dimosReact = id
        if (first) {
            document.head.prepend(style)
        } else {
            document.head.append(style)
        }
    }
    if (style.textContent !== css) {
        style.textContent = css
    }
    return style
}

/**
 * Puts the theme's stylesheets in the page: Desktop's /theme.css (on Desktop, or `themeUrl`), else the bundled
 * tokens; then the components' CSS. Both go first in <head> so the app's own CSS still wins ties.
 * @returns resolves when the tokens are in effect
 */
export function installThemeCss({
    themeUrl = null,
    bundled,
}: { themeUrl?: string | null; bundled?: boolean } = {}): Promise<void> {
    if (typeof document === "undefined") {
        return Promise.resolve()
    }
    ensureStyle("components", COMPONENT_CSS, { first: true })
    const url = themeUrl ?? (onDesktop() ? DESKTOP_THEME_URL : null)
    const useBundled = bundled ?? !url
    if (useBundled) {
        ensureStyle("tokens", TOKENS_CSS, { first: true })
        return Promise.resolve()
    }
    if (!url) {
        // bundled: false off Desktop with no themeUrl: no tokens wanted and no sheet to link
        return Promise.resolve()
    }
    const existing = document.querySelector("link[data-dimos-react-theme]")
    if (existing && existing.getAttribute("href") === url) {
        return Promise.resolve()
    }
    existing?.remove()
    const link = document.createElement("link")
    link.rel = "stylesheet"
    link.href = url
    link.dataset.dimosReactTheme = ""
    const loaded = new Promise<void>((resolve) => {
        link.addEventListener("load", () => resolve(), { once: true })
        link.addEventListener(
            "error",
            () => {
                // Desktop's sheet unreachable: the bundled copy keeps the page themed
                ensureStyle("tokens", TOKENS_CSS, { first: true })
                resolve()
            },
            { once: true },
        )
    })
    document.head.prepend(link)
    return loaded
}

/**
 * Sets html[data-skin], html[data-corners] (Desktop's /theme.css keys off both) and html[data-dr-dark] (the
 * components' dark structural rules), and returns what is in effect.
 */
export function applyTheme({
    skin = "portal",
    corners = "theme",
}: { skin?: string; corners?: Corners } = {}): AppliedTheme {
    const root = document.documentElement
    root.dataset.skin = skin
    if (corners === "theme") {
        delete root.dataset.corners
    } else {
        root.dataset.corners = corners
    }
    const style = getComputedStyle(root)
    const dark = !/light/.test(style.getPropertyValue("color-scheme") || style.colorScheme || "")
    root.toggleAttribute("data-dr-dark", dark)
    const square = /^0(px)?$/.test(style.getPropertyValue("--dimos-desktop--effect--radius-lg").trim())
    root.toggleAttribute("data-dr-square", square)
    return { skin, corners, dark, square }
}

// ── following Desktop: storage events (another page saved a pick or the default) and the shell's messages

/** What the shell said is in effect: the theme id, the tweaker's unsaved CSS, and the custom themes' version. */
export interface ThemeState {
    id: string | null
    preview: string | null
    version: string | number | null
}
const live: ThemeState = { id: null, preview: null, version: null }
const followers = new Set<() => void>()
let following = false

/** The tweaker's unsaved values on this page (the shell's preview CSS), or null. */
export function themePreview(): string | null {
    return live.preview
}

function notify(): void {
    for (const follower of followers) {
        follower()
    }
}

/** The preview's <style>, last in <head> so it wins ties; null removes it. */
function applyPreview(css: string | null): void {
    if (typeof document === "undefined") {
        return
    }
    let style = document.getElementById(PREVIEW_STYLE) as HTMLStyleElement | null
    if (css === null) {
        style?.remove()
        return
    }
    if (!style) {
        style = document.createElement("style")
        style.id = PREVIEW_STYLE
    }
    if (style.textContent !== css) {
        style.textContent = css
    }
    if (document.head.lastElementChild !== style) {
        document.head.append(style)
    }
}

/** Fetches Desktop's /theme.css again (a custom theme changed); resolves once the new sheet is in and the old one gone. */
function reloadThemeCss(version: string | number): Promise<void> {
    const links = [...document.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet"]')].filter((link) => {
        const url = new URL(link.href, document.baseURI)
        return /^(\/gateways\/desktop)?\/theme\.css$/.test(url.pathname) &&
            url.searchParams.get("v") !== String(version)
    })
    return Promise.all(links.map((link) =>
        new Promise<void>((resolve) => {
            const url = new URL(link.href, document.baseURI)
            url.searchParams.set("v", String(version))
            const fresh = link.cloneNode() as HTMLLinkElement
            fresh.href = url.pathname + url.search
            fresh.onload = fresh.onerror = () => {
                link.remove()
                resolve()
            }
            link.after(fresh)
        })
    )).then(() => {})
}

/** Applies a message from the shell; true when something changed. */
function heard(message: { id?: unknown; preview?: unknown; version?: unknown }): boolean {
    const id = validId(typeof message.id === "string" ? message.id : null) ?? live.id
    const preview = message.preview === undefined
        ? live.preview
        : typeof message.preview === "string"
        ? message.preview
        : null
    const version = typeof message.version === "string" || typeof message.version === "number"
        ? message.version
        : live.version
    const changed = id !== live.id || preview !== live.preview || version !== live.version
    const reload = version !== null && version !== live.version
    Object.assign(live, { id, preview, version })
    applyPreview(preview)
    if (reload && typeof document !== "undefined") {
        // followers re-read the theme once the new sheet is in
        reloadThemeCss(version).then(notify)
    } else if (changed) {
        notify()
    }
    return changed
}

/** Asks Desktop for its default theme for new web users and remembers it (on Desktop only). */
async function learnDefault(): Promise<void> {
    if (!onDesktop() || typeof fetch !== "function") {
        return
    }
    try {
        const response = await fetch(DESKTOP_THEMES_URL)
        const id = validId(response.ok ? (await response.json())?.default : null)
        if (id && id !== stored(DEFAULT_THEME_KEY)) {
            save(DEFAULT_THEME_KEY, id)
            // this page's own write fires no storage event here
            notify()
        }
    } catch {
        // an older Desktop without the themes list: the cached default (or Portal) stays
    }
}

function follow(): void {
    if (following || typeof addEventListener !== "function") {
        return
    }
    following = true
    addEventListener("storage", (event: StorageEvent) => {
        const keys = [THEME_KEY, DEFAULT_THEME_KEY, LEGACY_THEME_KEY, CORNERS_KEY]
        if (event.key === null || keys.includes(event.key)) {
            // the browser's own pick now outranks what the shell last said
            if (event.key !== CORNERS_KEY) {
                live.id = null
            }
            notify()
        }
    })
    // a saved custom theme (new CSS) and the tweaker's live values are Desktop's bus events `themes` and `theme-preview`,
    // followed here without the zenoh-gateway on GET /gateways/desktop/ui/events (an app lists them under
    // `uses: "@desktop-gateway": events:`); GET /gateways/desktop/tweaker says what's previewed now
    const origin = globalThis.location?.origin ?? ""
    try {
        if (onDesktop() && typeof EventSource !== "undefined" && origin) {
            new EventSource(`${origin}/gateways/desktop/ui/events`).addEventListener(
                "message",
                (message: MessageEvent) => {
                    try {
                        const event = JSON.parse(String(message.data))
                        if (event?.type === "themes") {
                            heard({ version: Date.now() })
                        } else if (event?.type === "theme-preview") {
                            heard({ preview: event.css ?? null })
                        }
                    } catch {
                        // not one of Desktop's
                    }
                },
            )
            fetch(`${origin}/gateways/desktop/tweaker`).then((r) => r.ok ? r.json() : null).then((tweaker) => {
                if (tweaker && "preview" in tweaker) {
                    heard({ preview: tweaker.preview ?? null })
                }
            }, () => {})
        }
    } catch {
        // no Desktop to follow: this browser's own pick only
    }
    learnDefault()
}

/** Calls `listener()` whenever the theme in effect, its preview or the corners change (any page or the shell). Returns unsubscribe. */
export function watchDesktopTheme(listener: () => void): () => void {
    follow()
    followers.add(listener)
    return () => followers.delete(listener)
}

// ── the theme as data (onTheme): for what CSS can't reach (canvases, 3D, native elements)

/** onTheme's argument: the theme's id and name, whether it's dark, its variables as CSS text, and every value worked out. */
export interface ThemeInfo {
    id: string
    name: string
    dark: boolean
    /** `:root { --dimos-desktop--…: <declared value>; … }`: the theme merged (base + extends chain + its own) */
    css: string
    /** each variable worked out by resolve.ts: `{ kind: "color", css, rgba } | { kind: "gradient", … } | { kind: "other", css }` */
    values: Record<string, Resolved>
}
type ThemeVars = { id: string; name: string; vars: Record<string, string> }

/** `--dimos-desktop--a: v;` declarations in a CSS text. */
function varsOfCss(css: string): Record<string, string> {
    return Object.fromEntries(
        [...css.matchAll(/(--dimos-desktop--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]),
    )
}

/** The declarations of one top-level rule of the bundled tokens. */
function bundledBlock(selector: string): Record<string, string> {
    const at = TOKENS_CSS.indexOf(`\n${selector} {\n`)
    return at < 0 ? {} : varsOfCss(TOKENS_CSS.slice(at, TOKENS_CSS.indexOf("}", at)))
}

/** A theme's merged variables from the bundled copy (Portal's, for a theme it doesn't have). */
export function bundledThemeVars(id: string): Record<string, string> {
    const own = id === BASE_THEME ? {} : bundledBlock(`html[data-skin="${id}"]`)
    return { ...bundledBlock(":root"), ...own }
}

const fetched = new Map<string, Promise<ThemeVars | null>>()
/** Desktop's merged variables for a theme (GET /gateways/desktop/themes/{id}/vars), else the bundled copy's. */
async function themeVars(id: string): Promise<ThemeVars> {
    const bundled = { id, name: SKIN_NAMES[id] ?? id, vars: bundledThemeVars(id) }
    if (!onDesktop() || typeof fetch !== "function") {
        return bundled
    }
    const key = `${id}@${live.version ?? ""}`
    if (!fetched.has(key)) {
        fetched.set(
            key,
            fetch(`${DESKTOP_THEMES_URL}/${encodeURIComponent(id)}/vars`)
                .then((response) => (response.ok ? response.json() : null))
                .catch(() => null),
        )
    }
    const answer = await fetched.get(key)
    return answer?.vars ? { id, name: answer.name ?? bundled.name, vars: answer.vars } : bundled
}

/** The theme as data, `{ id, name, dark, css, values }`, for `id` (default: the one in effect) with the shell's preview and the corners on top. */
export async function themeInfo(
    id: string = desktopSkin(),
    { corners = desktopCorners(), preview = live.preview }: { corners?: Corners; preview?: string | null } = {},
): Promise<ThemeInfo> {
    const theme = await themeVars(id)
    const vars = {
        ...theme.vars,
        ...(preview ? varsOfCss(preview) : {}),
        ...(corners === "theme" ? {} : bundledBlock(`html:root[data-corners="${corners}"]`)),
    }
    return {
        id,
        name: theme.name,
        dark: (vars[`${PREFIX}mode--dark`] ?? "1").trim() !== "0",
        css: `:root {\n${Object.entries(vars).map(([name, value]) => `    ${name}: ${value};\n`).join("")}}\n`,
        values: resolveTheme(vars).values,
    }
}

/** Calls `callback({ id, name, dark, css, values })` now and on every theme change; returns its unsubscribe. */
export function onTheme(callback: (theme: ThemeInfo) => void): () => void {
    let latest = 0
    let stopped = false
    const deliver = async () => {
        const call = ++latest
        const theme = await themeInfo()
        // a newer change already went out
        if (call === latest && !stopped) {
            callback(theme)
        }
    }
    const off = watchDesktopTheme(deliver)
    deliver()
    return () => {
        stopped = true
        off()
    }
}

/** The current palette, for canvases, charts and 3D scenes (read from the theme's variables). */
export function themeColors(): Partial<ThemeColors> {
    if (typeof document === "undefined") {
        return {}
    }
    const style = getComputedStyle(document.body ?? document.documentElement)
    const read = (name: string) => style.getPropertyValue(name).trim()
    return {
        bg: read("--dimos-desktop--primary--bg--page"),
        surface: read("--dimos-desktop--primary--bg--panel"),
        raised: read("--dimos-desktop--primary--bg--raised"),
        card: read("--dimos-desktop--overlay--card"),
        fg: read("--dimos-desktop--primary--fg--normal"),
        mutedFg: read("--dimos-desktop--primary--fg--muted"),
        border: read("--dimos-desktop--line--normal"),
        primary: read("--dimos-desktop--primary--fg--accent"),
        primaryFg: read("--dimos-desktop--solid--fg--normal"),
        ok: read("--dimos-desktop--primary--fg--ok"),
        warn: read("--dimos-desktop--primary--fg--warn"),
        danger: read("--dimos-desktop--primary--fg--danger"),
        info: read("--dimos-desktop--primary--fg--info"),
        sceneBg: read("--dimos-desktop--view--bg"),
        sceneGrid: read("--dimos-desktop--view--grid"),
        sceneGridMajor: read("--dimos-desktop--view--grid-major"),
        sceneFloor: read("--scene-floor"),
        sceneWall: read("--scene-wall"),
        sceneWallRim: read("--scene-wall-rim"),
        axisX: read("--dimos-desktop--robot--axis-x"),
        axisY: read("--dimos-desktop--robot--axis-y"),
        axisZ: read("--dimos-desktop--robot--axis-z"),
        cat: [
            read("--dimos-desktop--chart--1"),
            read("--dimos-desktop--chart--2"),
            read("--dimos-desktop--chart--3"),
            read("--dimos-desktop--chart--4"),
        ],
        mono: read("--dimos-desktop--font--mono"),
        sans: read("--dimos-desktop--font--body"),
    }
}

/** Kept for older callers: Desktop sees a page paint by itself, so there's nothing to tell it. */
export function signalReady(): void {}

/**
 * Kept for older callers: `--dim-inset-top/bottom/left/right` (how much of the page Desktop's shell covers) are set
 * inline on the page's <html> by Desktop itself, and theme.css makes them 0 outside Desktop.
 */
export function installInsets(): void {}
