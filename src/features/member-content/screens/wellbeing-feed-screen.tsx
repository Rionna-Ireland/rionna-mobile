import Env from 'env';
import { Stack, useRouter } from 'expo-router';
import * as React from 'react';

import { usePullToRefresh } from '@/components/ui';
import { useAuthStore } from '@/features/auth/use-auth-store';
import { useMemberFeed } from '@/features/member-content/api/use-member-feed';
import { usePostLike } from '@/features/member-content/api/use-post-like';
import { chipToFilter } from '@/features/member-content/lib/chip-filter';
import { SpaceFeedView } from '@/features/member-content/screens/space-feed-screen';
import { usePollVote } from '@/features/polls/api/use-poll-vote';
import { translate } from '@/lib/i18n';
import { isFirstLoad } from '@/lib/motion';

// Same filter as the Community Wellbeing chip.
const WELLBEING_FILTER = chipToFilter({ id: 'wellbeing', kind: 'wellbeing', label: '', spaceIds: [] });

/** The Paddock's Wellbeing row: the member feed filtered to posts tagged Wellbeing, in the space-feed layout. */
export function WellbeingFeedScreen() {
  const router = useRouter();
  const member = useAuthStore.use.user();
  const scope = React.useMemo(
    () => ({ organizationId: Env.EXPO_PUBLIC_CLUB_ID, memberId: member?.id ?? '' }),
    [member?.id],
  );
  const feed = useMemberFeed(scope, WELLBEING_FILTER);
  const like = usePostLike(scope);
  const poll = usePollVote(scope);
  const pull = usePullToRefresh(() => feed.refetch());

  if (!member)
    return null;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <SpaceFeedView
        kicker={translate('paddock.wellbeing.kicker')}
        title={translate('paddock.wellbeing.title')}
        emptyTitle={translate('community.feed.emptyWellbeingTitle')}
        emptyBody={translate('community.feed.emptyWellbeingBody')}
        items={feed.data}
        contentState={feed.contentState}
        isLoading={isFirstLoad(feed)}
        isRefetching={pull.refreshing}
        onRefresh={pull.onRefresh}
        onOpenPost={(spaceId, postId) => router.push(
          `/post/${encodeURIComponent(spaceId)}/${encodeURIComponent(postId)}`,
        )}
        onToggleLike={(postId, liked) => like.toggleLike({ postId, liked })}
        pendingLikePostId={like.pendingPostId}
        onVote={(pollId, optionId) => poll.vote({ pollId, optionId })}
        pendingVotePollIds={poll.pendingPollIds}
        onBack={() => router.back()}
      />
    </>
  );
}
