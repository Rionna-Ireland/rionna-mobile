import type { Poll } from '@/features/polls/types';

export type MemberContentScope = {
  organizationId: string;
  memberId: string;
};

export type MemberPostCacheLocator = MemberContentScope & {
  spaceId: string;
  postId: string;
};

export const MEMBER_CONTENT_QUERY_ROOT = 'member-content';

/** S13-11 author role badge values. */
export type AuthorRole = 'expert' | 'staff';

export type MemberFeedItem = {
  id: string;
  spaceId: string | null;
  kind: 'news' | 'post' | 'poll' | 'story';
  /** Present only when kind === 'poll' (S12-01a). */
  poll?: Poll;
  /** Present only when kind === 'story' (S12-02b): a merged news/charity story. */
  story?: { slug: string; category: 'charity' | null };
  title: string;
  excerpt: string | null;
  createdAt: string | null;
  spaceName: string | null;
  authorName: string | null;
  commentCount: number;
  likeCount: number;
  isLiked: boolean;
  imageUrl: string | null;
  url: string | null;
  /** S13-11: set by the backend for Official Announcements / pinned posts. Absent until it ships. */
  isAnnouncement?: boolean;
  /** S13-11: author's club role (shows a badge). Absent until it ships. */
  authorRole?: AuthorRole | null;
  /** S13-19: free-text tag for experts ("vet"); shown instead of the role name. */
  authorRoleLabel?: string | null;
  /** Avatar URL when the feed payload carries one. */
  authorAvatarUrl?: string | null;
  /** Inside Track items: video length in seconds, when known. */
  videoDurationSeconds?: number;
  /** Every photo in the post, when there are at least two. Absent on older backends. */
  imageUrls?: string[];
  /** The post has a video. Absent when it doesn't, and on older backends. */
  hasVideo?: boolean;
};

/** The Community tab's featured card: the soonest upcoming Q&A event (first page only). */
export type FeaturedQa = {
  kind: 'qa';
  eventId: string;
  title: string;
  startsAt: string;
  cta: string;
  /** Companion questions thread (comments are the questions); absent on older events/backends. */
  questionsPostId?: string;
  questionsSpaceId?: string;
};

export type MemberFeedResult = {
  ok: boolean;
  items: MemberFeedItem[];
  page: number;
  hasNextPage: boolean;
  /** Present on page 1 only; `null` when no upcoming Q&A. Absent on older backends. */
  featured?: FeaturedQa | null;
};

export type InsideTrackResult = {
  ok: boolean;
  configured: boolean;
  pinned: MemberFeedItem[];
  latest: MemberFeedItem[];
};

export type MemberPostDetail = {
  id: string;
  spaceId: string | null;
  title: string;
  bodyHtml: string | null;
  bodyText: string | null;
  imageUrl: string | null;
  tiptapDoc: unknown | null;
  embeds: Record<string, unknown>;
  inlineAttachments: Array<Record<string, unknown>>;
  authorName: string | null;
  authorAvatarUrl: string | null;
  spaceName: string | null;
  createdAt: string | null;
  commentCount: number;
  likeCount: number;
  isLiked: boolean;
  url: string | null;
  /** Whether the signed-in member authored this post. Absent on older cached posts — treat as false. */
  isOwn?: boolean;
  /** S13-11: author's club role. Absent until it ships. */
  authorRole?: AuthorRole | null;
  /** S13-19: free-text tag for experts ("vet"); shown instead of the role name. */
  authorRoleLabel?: string | null;
};

export type PostComment = {
  id: string;
  parentCommentId: string | null;
  bodyText: string | null;
  tiptapDoc: Record<string, unknown> | null;
  authorName: string | null;
  authorAvatarUrl: string | null;
  createdAt: string | null;
  likeCount: number;
  isLiked: boolean;
  canDelete: boolean;
  /** S13-11: author's club role. Absent until it ships. */
  authorRole?: AuthorRole | null;
  /** S13-19: free-text tag for experts ("vet"); shown instead of the role name. */
  authorRoleLabel?: string | null;
  replies: PostComment[];
};

export type PostCommentsPage = {
  ok: boolean;
  comments: PostComment[];
  hasNextPage: boolean;
  totalCount: number | null;
  /** S13-19: the thread's pinned expert answer; never also in `comments`. */
  pinnedAnswer?: PostComment | null;
  /** S13-19: the viewer may pin/unpin answers. */
  canPin?: boolean;
};

export type FeedChipKind = 'all' | 'horses' | 'news' | 'charity' | 'wellbeing' | 'polls' | 'space';

export type FeedChip = {
  id: string;
  label: string;
  kind: FeedChipKind;
  spaceIds: string[];
};

export type FeedChipsResult = {
  ok: boolean;
  chips: FeedChip[];
};

export type FeedFilter = {
  kind?: 'poll' | 'story';
  category?: 'charity' | 'wellbeing';
  spaceIds?: string[];
};

export type MemberContentState = 'fresh' | 'saved' | 'empty' | 'unavailable';

export type CachedContent<T> = {
  data: T;
  fetchedAt: number;
};
