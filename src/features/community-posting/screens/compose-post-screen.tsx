import type { CreatePostFailure, CreatePostInput, PostableSpace } from '@/features/community-posting/types';
import type { MemberContentScope } from '@/features/member-content/types';

import Env from 'env';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as React from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { ActivityIndicator, Button, ChipRow, FormField, MonoLabel, ScreenHeader, Text } from '@/components/ui';
import { useAuthStore } from '@/features/auth/use-auth-store';
import { useCreatePost } from '@/features/community-posting/api/use-create-post';
import { usePostableSpaces } from '@/features/community-posting/api/use-postable-spaces';
import { ComposeMediaStrip } from '@/features/community-posting/components/compose-media-strip';
import { useComposeMedia } from '@/features/community-posting/lib/use-compose-media';
import { useFeedChips } from '@/features/member-content/api/use-feed-chips';
import { translate } from '@/lib/i18n';
import { getItem, setItem } from '@/lib/storage';

const TITLE_MAX = 120;
const BODY_MAX = 2000;
const MIN_BODY_LENGTH = 10;

const FAILURE_KEY = {
  blocked: 'community.compose.failureBlocked',
  rate_limited: 'community.compose.failureRateLimited',
  not_allowed: 'community.compose.failureNotAllowed',
  image_failed: 'community.compose.failureImage',
  circle_failed: 'community.compose.failurePublish',
  network: 'community.compose.failurePublish',
} as const satisfies Record<CreatePostFailure | 'network', string>;

function lastSpaceKey(memberId: string) {
  return `community-posting:last-space:${memberId}`;
}

/** Sorts spaces into the community feed's chip order; spaces on no chip keep their place at the end. */
function orderLikeFeedChips(spaces: PostableSpace[], chipSpaceIds: string[]) {
  const rank = (id: string) => {
    const index = chipSpaceIds.indexOf(id);
    return index === -1 ? chipSpaceIds.length : index;
  };
  return [...spaces].sort((a, b) => rank(a.id) - rank(b.id));
}

function useSpacesInFeedOrder(scope: MemberContentScope, spaces: PostableSpace[] | undefined) {
  const chips = useFeedChips(scope).data?.chips;
  return React.useMemo(
    () => orderLikeFeedChips(spaces ?? [], chips?.flatMap(chip => chip.spaceIds) ?? []),
    [spaces, chips],
  );
}

/** Mirrors the backend's `createPost` rule: a title, enough text, or any media. */
function hasEnoughToPost(title: string, body: string, mediaCount: number) {
  return title.trim().length > 0 || body.trim().length >= MIN_BODY_LENGTH || mediaCount > 0;
}

/** Why Post is disabled, once the member has started; an untouched form needs no explanation. */
function disabledReason(body: string, enough: boolean, media: { isBusy: boolean; hasFailed: boolean }) {
  if (media.hasFailed) {
    return translate('community.compose.uploadsFailed');
  }
  if (media.isBusy && enough) {
    return translate('community.compose.uploadsPending');
  }
  return !enough && body.trim().length > 0 ? translate('community.compose.tooShort') : null;
}

/**
 * Resolves the initially-selected space: the `spaceId` search param, then the
 * member's last-used space (MMKV), then the first postable space.
 */
function useInitialSpaceId(
  memberId: string | undefined,
  paramSpaceId: string | undefined,
  spaces: PostableSpace[],
) {
  const [selectedSpaceId, setSelectedSpaceId] = React.useState<string | null>(paramSpaceId ?? null);

  React.useEffect(() => {
    if (selectedSpaceId || spaces.length === 0) {
      return;
    }
    const lastUsed = memberId ? getItem<string>(lastSpaceKey(memberId)) : null;
    const fallback = lastUsed && spaces.some(space => space.id === lastUsed) ? lastUsed : spaces[0]?.id;
    const initial = paramSpaceId ?? fallback ?? null;
    if (initial) {
      setSelectedSpaceId(initial);
    }
  }, [spaces, selectedSpaceId, memberId, paramSpaceId]);

  return [selectedSpaceId, setSelectedSpaceId] as const;
}

type ComposeFieldsProps = {
  title: string;
  onChangeTitle: (value: string) => void;
  body: string;
  onChangeBody: (value: string) => void;
};

function ComposeFields({ title, onChangeTitle, body, onChangeBody }: ComposeFieldsProps) {
  return (
    <View>
      <FormField
        accessibilityLabel={translate('community.compose.titleA11y')}
        placeholder={translate('community.compose.titlePlaceholder')}
        value={title}
        onChangeText={onChangeTitle}
        maxLength={TITLE_MAX}
      />
      <FormField
        accessibilityLabel={translate('community.compose.bodyA11y')}
        placeholder={translate('community.compose.bodyPlaceholder')}
        value={body}
        onChangeText={onChangeBody}
        maxLength={BODY_MAX}
        multiline
        textAlignVertical="top"
        className="min-h-40"
      />
    </View>
  );
}

function SpaceChips({
  spaces,
  selectedSpaceId,
  onSelect,
}: {
  spaces: PostableSpace[];
  selectedSpaceId: string | null;
  onSelect: (space: PostableSpace) => void;
}) {
  const items = React.useMemo(
    () => spaces.map(space => ({ key: space.id, label: `${space.emoji ? `${space.emoji} ` : ''}${space.name}` })),
    [spaces],
  );
  return (
    <View className="mb-4 gap-2">
      <MonoLabel>{translate('community.compose.postIn')}</MonoLabel>
      <View className="-mx-4">
        <ChipRow
          testID="compose-post-space"
          items={items}
          selectedKey={selectedSpaceId ?? undefined}
          contentInset={16}
          onSelect={(key) => {
            const space = spaces.find(candidate => candidate.id === key);
            if (space) {
              onSelect(space);
            }
          }}
        />
      </View>
    </View>
  );
}

type SpacesStatusProps = {
  isError: boolean;
  isEmpty: boolean;
  onRetry: () => void;
};

/** Replaces the composer's form with copy when there's nothing postable to show — no dead form. */
function SpacesStatus({ isError, isEmpty, onRetry }: SpacesStatusProps) {
  if (isError) {
    return (
      <View className="mb-4 gap-3 rounded-lg bg-white p-4">
        <Text variant="body" className="text-ink-variant">{translate('community.compose.spacesFailed')}</Text>
        <Button
          testID="compose-post-spaces-retry"
          variant="secondary"
          size="md"
          fullWidth={false}
          label={translate('common.tryAgain')}
          onPress={onRetry}
        />
      </View>
    );
  }
  if (isEmpty) {
    return (
      <View className="mb-4 rounded-lg bg-white p-4">
        <Text variant="body" className="text-ink-variant">{translate('community.compose.noSpaces')}</Text>
      </View>
    );
  }
  return null;
}

type ComposeFooterProps = {
  errorMessage: string | null;
  hint: string | null;
  isPending: boolean;
  canSubmit: boolean;
  onSubmit: () => void;
};

function ComposeFooter({ errorMessage, hint, isPending, canSubmit, onSubmit }: ComposeFooterProps) {
  return (
    <View className="mt-4 gap-3">
      {errorMessage
        ? <Text variant="body" className="text-plum">{errorMessage}</Text>
        : null}
      {hint
        ? <Text variant="body-sm" className="text-ink-variant" accessibilityLiveRegion="polite">{hint}</Text>
        : null}
      <Button
        testID="compose-post-submit"
        size="lg"
        label={translate(isPending ? 'community.compose.posting' : 'community.compose.post')}
        accessibilityLabel={translate('community.compose.post')}
        disabled={!canSubmit || isPending}
        onPress={onSubmit}
      />
    </View>
  );
}

// iOS presents this route as a page sheet, which already sits below the status
// bar, so the root safe-area top inset would leave a gap above the header.
function ComposeHeader({ onCancel }: { onCancel: () => void }) {
  const isSheet = Platform.OS === 'ios';
  return (
    <ScreenHeader
      kicker={translate('community.compose.kicker')}
      onBack={onCancel}
      backLabel={translate('community.compose.cancel')}
      safeArea={!isSheet}
      className={isSheet ? 'pt-3 pb-4' : 'pb-4'}
    />
  );
}

export function ComposePostScreen() {
  const params = useLocalSearchParams<{ spaceId?: string }>();
  const router = useRouter();
  const member = useAuthStore.use.user();

  const scope = React.useMemo(
    () => ({ organizationId: Env.EXPO_PUBLIC_CLUB_ID, memberId: member?.id ?? '' }),
    [member?.id],
  );

  const spacesQuery = usePostableSpaces(scope);
  const { create, isPending, failure } = useCreatePost(scope);
  const spaces = useSpacesInFeedOrder(scope, spacesQuery.data?.spaces);

  const [selectedSpaceId, setSelectedSpaceId] = useInitialSpaceId(member?.id, params.spaceId, spaces);
  const [title, setTitle] = React.useState('');
  const [body, setBody] = React.useState('');
  const media = useComposeMedia(scope.organizationId);

  const refetchSpacesRef = React.useRef(spacesQuery.refetch);
  refetchSpacesRef.current = spacesQuery.refetch;

  React.useEffect(() => {
    if (failure === 'not_allowed') {
      void refetchSpacesRef.current();
    }
  }, [failure]);

  const onSubmit = React.useCallback(async () => {
    if (!selectedSpaceId) {
      return;
    }
    const input: CreatePostInput = {
      spaceId: selectedSpaceId,
      title: title.trim() || undefined,
      body: body.trim(),
      media: media.items.length > 0 ? media.items.map(item => ({ mediaToken: item.mediaToken! })) : undefined,
    };
    const result = await create(input);
    if (result?.ok === true) {
      if (member?.id) {
        void setItem(lastSpaceKey(member.id), result.post.spaceId);
      }
      router.replace(`/post/${result.post.spaceId}/${result.post.circlePostId}`);
    }
  }, [selectedSpaceId, title, body, media.items, create, router, member?.id]);

  if (!member) {
    return null;
  }

  const spacesEmpty = spacesQuery.isSuccess && spaces.length === 0;
  const spacesUnusable = spacesQuery.isError || spacesEmpty;
  const enoughToPost = hasEnoughToPost(title, body, media.items.length);
  const spacesLoading = !spacesQuery.isError && !spacesQuery.isSuccess;

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1 bg-surface">
      <ComposeHeader onCancel={() => router.back()} />
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
      >
        {spacesLoading
          ? (
              <View className="mb-4 items-center justify-center py-6" testID="compose-post-spaces-loading">
                <ActivityIndicator />
              </View>
            )
          : spacesUnusable
            ? (
                <SpacesStatus
                  isError={spacesQuery.isError}
                  isEmpty={spacesEmpty}
                  onRetry={() => void spacesQuery.refetch()}
                />
              )
            : (
                <>
                  <SpaceChips spaces={spaces} selectedSpaceId={selectedSpaceId} onSelect={space => setSelectedSpaceId(space.id)} />
                  <ComposeFields title={title} onChangeTitle={setTitle} body={body} onChangeBody={setBody} />
                  <View className="mt-1">
                    <ComposeMediaStrip
                      items={media.items}
                      canAdd={media.canAdd}
                      isAdding={media.isAdding}
                      error={media.error}
                      onAdd={() => void media.add()}
                      onRemove={media.remove}
                      onRetry={media.retry}
                    />
                  </View>
                </>
              )}
        <ComposeFooter
          errorMessage={failure ? translate(FAILURE_KEY[failure]) : null}
          hint={disabledReason(body, enoughToPost, media)}
          isPending={isPending}
          canSubmit={enoughToPost && Boolean(selectedSpaceId) && !media.isBusy}
          onSubmit={() => void onSubmit()}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
