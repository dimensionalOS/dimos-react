// dimos-react's comments: comments on anything an app shows, kept by Desktop for the user and agents to read and reply
// to. A client for Desktop's endpoints and events, useComments, and the composer / thread / badge.
export { DESKTOP_GATEWAY, DesktopApiError, desktopEvents, desktopJson } from "./comments/desktop.ts"
export type { DesktopApiOptions, DesktopEvent } from "./comments/desktop.ts"
export {
    commentMatches,
    commentsClient,
    commentsQuery,
    defaultCommentsClient,
    openCounts,
    targetKey,
    upsertComment,
} from "./comments/client.ts"
export type {
    Comment,
    CommentContext,
    CommentEvent,
    CommentFilter,
    CommentReply,
    CommentsClient,
    CommentsClientOptions,
    CommentStatus,
    CommentTarget,
    NewComment,
} from "./comments/client.ts"
export { useComments } from "./comments/use_comments.ts"
export type { UseComments } from "./comments/use_comments.ts"
export { CommentBadge, CommentComposer, CommentThread, commentTime, targetLabel } from "./comments/components.tsx"
export type { CommentBadgeProps, CommentComposerProps, CommentThreadProps } from "./comments/components.tsx"
