// dimos-react's graph view: lay out a directed graph of boxes and draw it as a pannable, zoomable SVG.
export { layered, layout, LAYOUTS, overlaps, placeInOrder, separate } from "./graph/layout.ts"
export type { Box, LayoutId, Link, Placement, Point } from "./graph/layout.ts"
export { edgeKey, edgeMidpoint, flowPath, gridAt, straightPath, textWidth } from "./graph/paths.ts"
export type { Placed } from "./graph/paths.ts"
export { GraphView } from "./graph/graph_view.tsx"
export type { GraphViewHandle, GraphViewProps, ScreenPoint } from "./graph/graph_view.tsx"
export { GraphControls } from "./graph/graph_controls.tsx"
export type { GraphControlsProps } from "./graph/graph_controls.tsx"
export {
    BlueprintGraph,
    blueprintTarget,
    blueprintViewState,
    buildBlueprintGraph,
    findBlueprintTarget,
    moduleClassName,
    topicOf,
    useFullscreen,
    useNoPagePinch,
} from "./graph/blueprint_graph.tsx"
export type {
    BlueprintEdge,
    BlueprintGraphHandle,
    BlueprintGraphProps,
    BlueprintModule,
    BlueprintModuleNode,
    BlueprintNode,
    BlueprintSelection,
    BlueprintSpot,
    BlueprintStream,
    BlueprintTargetRef,
    BlueprintTopicNode,
    ExtraTopic,
    FullscreenMode,
    MeasureText,
} from "./graph/blueprint_graph.tsx"
export { searchGraph } from "./graph/search.ts"
export type { GraphSearchHit, GraphSearchItem } from "./graph/search.ts"
export { GraphSearch } from "./graph/graph_search.tsx"
export type { GraphSearchProps } from "./graph/graph_search.tsx"
export {
    GRAPH_LAYOUT_SETTING,
    GRAPH_LAYOUT_STORAGE_KEY,
    isLayoutId,
    loadGraphLayout,
    putView,
    saveGraphLayout,
    storedGraphLayout,
    useGraphLayoutSetting,
} from "./graph/desktop_state.ts"
export type {
    GraphLayoutOptions,
    GraphLayoutSettingOptions,
    GraphViewState,
    ViewConnection,
    ViewModule,
} from "./graph/desktop_state.ts"
export { blueprintCommentSource, pythonBlockAt } from "./graph/source.ts"
export type { SourcedModule } from "./graph/source.ts"
export { ChoiceResolutionError, resolveBlueprint } from "./graph/resolve.ts"
export type {
    Composition,
    CompositionCall,
    CompositionModule,
    CompositionNode,
    CompositionRemapping,
    CompositionTransport,
    ConfigField,
    ResolvedBlueprint,
    ResolvedModule,
    ResolvedStream,
    Tagged,
} from "./graph/resolve.ts"
