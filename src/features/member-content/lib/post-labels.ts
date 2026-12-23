import type { AuthorRole, MemberFeedItem } from '@/features/member-content/types';

import { a11ySummary } from '@/components/ui/a11y-card';
import { formatRelativeTime } from '@/features/member-content/lib/space-tag';
import { translate } from '@/lib/i18n';

const ROLE_KEY = { expert: 'community.role.expert', staff: 'community.role.staff' } as const;

/** Display name for a post or comment author; a blank name reads as "Rionna member". */
export function authorDisplayName(name: string | null | undefined): string {
  return name?.trim() || translate('community.post.anonymousAuthor');
}

/** "1 like" / "24 likes". */
export function likeCountLabel(count: number): string {
  return translate(count === 1 ? 'community.like.countOne' : 'community.like.countOther', { count });
}

/** "1 comment" / "12 comments". */
export function commentCountLabel(count: number): string {
  return translate(count === 1 ? 'community.post.commentCountOne' : 'community.post.commentCountOther', { count });
}

/** Role badge text ("Staff"); an expert shows their own tag ("Vet"). */
export function roleLabel(role: AuthorRole, label?: string | null): string {
  return (role === 'expert' && label?.trim()) || translate(ROLE_KEY[role]);
}

/** What a feed card shows: its photos, and whether there is a video. */
export function feedItemMedia(item: MemberFeedItem): { uris: string[]; hasVideo: boolean } {
  return {
    uris: item.imageUrls ?? (item.imageUrl ? [item.imageUrl] : []),
    hasVideo: item.hasVideo ?? item.videoDurationSeconds !== undefined,
  };
}

/**
 * Everything VoiceOver needs from the card in one label (S14-08 A-004):
 * "Jane Doyle, Stable Updates, 2h ago, Morning from the yard, The horses…, 9 likes, 4 comments".
 */
export function feedCardSummary(item: MemberFeedItem): string {
  const { uris, hasVideo } = feedItemMedia(item);
  return a11ySummary([
    authorDisplayName(item.authorName),
    item.spaceName,
    formatRelativeTime(item.createdAt),
    item.title,
    item.excerpt === item.title ? null : item.excerpt,
    uris.length > 0
      ? translate(uris.length === 1 ? 'community.media.photoOne' : 'community.media.photoOther', { count: uris.length })
      : null,
    hasVideo ? translate('community.media.video') : null,
    item.isLiked ? translate('community.like.liked') : null,
    likeCountLabel(item.likeCount),
    commentCountLabel(item.commentCount),
  ]);
}
