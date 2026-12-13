// The 3D view: its box, the label overlay, scene labels pinned to 3D points, camera buttons and the stats pill.
export const SCENE_CSS = /* css */ `
.dr-scene {
    position: relative;
    overflow: hidden;
    min-height: 120px;
    background: var(--dimos-desktop--view--bg, var(--dimos-desktop--primary--bg--page));
    border-radius: inherit;
    isolation: isolate;
}
.dr-scene-host {
    position: absolute;
    inset: 0;
}
.dr-scene-canvas {
    display: block;
    touch-action: none;
    outline: none;
}
.dr-scene-labels {
    position: absolute;
    inset: 0;
    /* its own layer under the view cube and buttons: CSS2DRenderer gives each label a z-index up to the label count */
    z-index: 1;
    pointer-events: none;
}
.dr-scene-label {
    font: 600 11px/1.2 var(--dimos-desktop--font--body);
    color: var(--dimos-desktop--primary--fg--normal);
    padding: 2px 6px;
    border-radius: var(--dimos-desktop--effect--radius-sm);
    white-space: nowrap;
    background: color-mix(in srgb, var(--dimos-desktop--primary--bg--raised) 80%, transparent);
    border-left: 3px solid var(--label-color, var(--dimos-desktop--primary--fg--accent));
    transform: translateY(-14px);
    transition: opacity 0.15s;
}
.dr-scene-label.dr-frame-label {
    font-weight: 500;
    font-size: 10px;
    opacity: 0.8;
    border-left-color: var(--label-color, var(--dimos-desktop--primary--fg--muted));
}
.dr-scene-label.dr-highlight {
    font-size: 12.5px;
    font-weight: 700;
    color: var(--dimos-desktop--solid--fg--normal);
    background: var(--dimos-desktop--primary--fg--accent);
    border-left-color: var(--dimos-desktop--primary--fg--normal);
    z-index: 2;
}
.dr-scene-label.dr-note {
    white-space: pre;
    text-align: center;
    font-size: 12px;
    color: var(--label-color, var(--dimos-desktop--primary--fg--warn));
    border-left-color: var(--label-color, var(--dimos-desktop--primary--fg--warn));
}
.dr-scene-label.dr-covered {
    opacity: 0;
}
.dr-scene-overlay {
    position: absolute;
    z-index: 2;
    pointer-events: auto;
}
.dr-scene-controls {
    position: absolute;
    z-index: 2;
    right: 10px;
    bottom: calc(10px + var(--dim-inset-bottom, 0px));
    display: flex;
    flex-direction: column;
    gap: 6px;
}
.dr-scene-controls--top-right { bottom: auto; top: 10px; }
.dr-scene-controls--top-left { bottom: auto; top: 10px; right: auto; left: 10px; }
.dr-scene-controls--bottom-left { right: auto; left: 10px; }
.dr-scene-btn {
    appearance: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    cursor: pointer;
    color: var(--dimos-desktop--primary--fg--normal);
    background: var(--dimos-desktop--overlay--glass, var(--dimos-desktop--primary--bg--panel));
    backdrop-filter: var(--dimos-desktop--effect--blur);
    -webkit-backdrop-filter: var(--dimos-desktop--effect--blur);
    border: 1px solid var(--dimos-desktop--line--normal);
    border-radius: var(--dimos-desktop--effect--radius-md);
    transition: background 0.15s ease, border-color 0.15s ease;
}
.dr-scene-btn:hover {
    background: var(--dimos-desktop--state--hover);
    border-color: var(--dimos-desktop--line--strong);
}
.dr-scene-btn:focus-visible {
    outline: none;
    border-color: var(--dimos-desktop--line--focus);
    box-shadow: var(--dr-focus);
}
.dr-scene-viewcube {
    position: absolute;
    z-index: 3;
    top: 10px;
    right: 10px;
    touch-action: none;
    filter: drop-shadow(0 1px 3px color-mix(in srgb, var(--dimos-desktop--primary--bg--page) 60%, transparent));
}
.dr-scene-viewcube--top-left { right: auto; left: 10px; }
.dr-scene-viewcube--bottom-right { top: auto; bottom: calc(10px + var(--dim-inset-bottom, 0px)); }
.dr-scene-viewcube--bottom-left {
    top: auto;
    right: auto;
    left: 10px;
    bottom: calc(10px + var(--dim-inset-bottom, 0px));
}
.dr-scene-stats {
    position: absolute;
    z-index: 2;
    left: 10px;
    bottom: calc(10px + var(--dim-inset-bottom, 0px));
    font: 11px/1.4 var(--dimos-desktop--font--mono);
    color: var(--dimos-desktop--primary--fg--muted);
    padding: 3px 8px;
    background: var(--dimos-desktop--overlay--glass, var(--dimos-desktop--primary--bg--panel));
    border: 1px solid var(--dimos-desktop--line--normal);
    border-radius: var(--dimos-desktop--effect--radius-pill);
    pointer-events: none;
}
.dr-scene-stats--detailed {
    border-radius: var(--dimos-desktop--effect--radius-md);
    display: grid;
    gap: 1px;
    left: auto;
    right: 10px;
    top: 10px;
    bottom: auto;
}
/* point-style cards (StylePicker) */
.dr-style-picker {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
    gap: 6px;
}
.dr-style-card {
    appearance: none;
    display: grid;
    grid-template-columns: 22px 1fr;
    grid-template-rows: auto auto;
    column-gap: 8px;
    align-items: center;
    text-align: left;
    padding: 6px 8px;
    cursor: pointer;
    color: var(--dimos-desktop--primary--fg--normal);
    font: inherit;
    background: var(--dimos-desktop--primary--bg--panel);
    border: 1px solid var(--dimos-desktop--line--normal);
    border-radius: var(--dimos-desktop--effect--radius-md);
}
.dr-style-card:hover {
    background: var(--dimos-desktop--state--hover);
}
.dr-style-card--on {
    border-color: var(--dimos-desktop--primary--fg--accent);
    box-shadow: inset 0 0 0 1px var(--dimos-desktop--primary--fg--accent);
}
.dr-style-card:focus-visible {
    outline: none;
    box-shadow: var(--dr-focus);
}
.dr-style-swatch {
    grid-row: span 2;
    width: 22px;
    height: 22px;
    border-radius: var(--dimos-desktop--effect--radius-sm);
    background: radial-gradient(circle at 35% 35%, var(--dimos-desktop--primary--fg--normal), var(--dimos-desktop--primary--fg--accent) 45%, transparent 70%);
}
.dr-style-swatch--voxel {
    border-radius: 2px;
    background: linear-gradient(135deg, var(--dimos-desktop--primary--fg--accent), color-mix(in srgb, var(--dimos-desktop--primary--fg--accent) 45%, var(--dimos-desktop--primary--bg--page)));
}
.dr-style-swatch--splat {
    background: radial-gradient(circle, var(--dimos-desktop--primary--fg--accent), transparent 70%);
}
.dr-style-swatch--square {
    border-radius: 0;
    background: var(--dimos-desktop--primary--fg--accent);
}
.dr-style-swatch--default {
    background: repeating-linear-gradient(45deg, var(--dimos-desktop--primary--fg--muted) 0 3px, transparent 3px 6px);
}
.dr-style-name {
    font-size: 12.5px;
    font-weight: 600;
}
.dr-style-about {
    font-size: 11px;
    color: var(--dimos-desktop--primary--fg--muted);
    line-height: 1.3;
}
.dr-range-inputs {
    display: flex;
    gap: 6px;
}
.dr-look-editor,
.dr-layer-settings-grid {
    display: grid;
    gap: 8px;
}
/* LayersPanel */
.dr-layers {
    display: grid;
    gap: 12px;
}
.dr-layer-group {
    display: grid;
    gap: 4px;
}
.dr-layer-group-title {
    margin: 0;
    font: 600 11px/1.3 var(--dimos-desktop--font--body);
    letter-spacing: 0.04em;
    text-transform: var(--dimos-desktop--text--label-case, uppercase);
    color: var(--dimos-desktop--primary--fg--muted);
}
.dr-layer-row {
    border: 1px solid transparent;
    border-radius: var(--dimos-desktop--effect--radius-md);
    padding: 4px 6px;
}
.dr-layer-row--on {
    background: color-mix(in srgb, var(--dimos-desktop--primary--bg--panel) 70%, transparent);
    border-color: var(--dimos-desktop--line--normal);
}
.dr-layer-line {
    display: flex;
    align-items: center;
    gap: 8px;
}
.dr-layer-name {
    appearance: none;
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: baseline;
    gap: 6px;
    padding: 2px 0;
    font: inherit;
    color: var(--dimos-desktop--primary--fg--normal);
    text-align: left;
    background: none;
    border: 0;
    cursor: pointer;
}
.dr-layer-name:disabled {
    cursor: default;
}
.dr-layer-topic {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font: 12.5px/1.3 var(--dimos-desktop--font--mono);
}
.dr-layer-type {
    font-size: 11px;
    color: var(--dimos-desktop--primary--fg--muted);
}
.dr-layer-chevron {
    margin-left: auto;
    display: inline-flex;
    color: var(--dimos-desktop--primary--fg--muted);
    transition: transform 0.15s;
}
.dr-layer-chevron--open {
    transform: rotate(90deg);
}
.dr-layer-status {
    margin: 2px 0 0 40px;
    font: 11px/1.35 var(--dimos-desktop--font--mono);
    color: var(--dimos-desktop--primary--fg--muted);
}
.dr-layer-status--problem {
    color: var(--dimos-desktop--primary--fg--warn);
}
.dr-layer-settings {
    margin: 8px 0 4px;
    padding: 8px;
    border-top: 1px solid var(--dimos-desktop--line--normal);
}
.dr-layer-other summary {
    cursor: pointer;
    font-size: 12px;
    color: var(--dimos-desktop--primary--fg--muted);
}
.dr-layer-other-topic {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    font: 11.5px/1.5 var(--dimos-desktop--font--mono);
}
/* TfPanel */
.dr-tf-panel {
    display: grid;
    gap: 8px;
}
.dr-hint {
    margin: 0;
    font-size: 12px;
    color: var(--dimos-desktop--primary--fg--muted);
}
.dr-tf-tree {
    font: 12px/1.6 var(--dimos-desktop--font--mono);
}
.dr-tf-frame {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    border-radius: var(--dimos-desktop--effect--radius-sm);
    cursor: default;
}
.dr-tf-frame:hover,
.dr-tf-frame--highlighted {
    background: var(--dimos-desktop--state--hover);
}
.dr-tf-frame--stale {
    color: var(--dimos-desktop--primary--fg--warn);
}
.dr-tf-frame--flagged {
    box-shadow: inset 2px 0 0 var(--dimos-desktop--primary--fg--warn);
}
.dr-tf-age {
    color: var(--dimos-desktop--primary--fg--muted);
}
.dr-tf-footnote {
    appearance: none;
    position: absolute;
    z-index: 2;
    left: 10px;
    top: 10px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: calc(100% - 20px);
    padding: 3px 8px;
    font: 11.5px/1.4 var(--dimos-desktop--font--body);
    color: var(--dimos-desktop--primary--fg--warn);
    cursor: pointer;
    background: var(--dimos-desktop--overlay--glass, var(--dimos-desktop--primary--bg--panel));
    border: 1px solid var(--dimos-desktop--line--warn, var(--dimos-desktop--line--normal));
    border-radius: var(--dimos-desktop--effect--radius-pill);
}
.dr-tf-footnote span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.dr-gradient-picker {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(38px, 1fr));
    gap: 5px;
    width: 100%;
}
.dr-gradient-picker__swatch {
    appearance: none;
    height: 14px;
    padding: 0;
    cursor: pointer;
    border: 2px solid transparent;
    border-radius: var(--dimos-desktop--effect--radius-sm);
}
.dr-gradient-picker__swatch[aria-checked="true"] {
    border-color: var(--dimos-desktop--primary--fg--normal);
}
.dr-gradient-picker__swatch:focus-visible {
    outline: none;
    box-shadow: var(--dr-focus);
}
`
