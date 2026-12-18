import type { ScrollView } from 'react-native';
import type { TileSpec } from '@/components/brand/pattern';
import type { JourneyBadge } from '@/features/paddock/components/journey-card';

import Env from 'env';
import { useRouter } from 'expo-router';
import * as React from 'react';

import { PatternTile } from '@/components/brand/pattern';
import {
  Card,
  colors,
  FocusAwareStatusBar,
  MonoLabel,
  MotionPressable,
  ScreenBackground,
  Text,
  View,
} from '@/components/ui';
import { CaretRightV2 } from '@/components/ui/icons/v2';
import { useScreenTopPadding } from '@/components/ui/screen-layout';
import { AnimatedScrollView, CollapsingTitle, CompactHeaderBar, useScrollHeader } from '@/components/ui/scroll-header';
import { useTabScrollToTop } from '@/components/ui/scroll-to-top';
import { useTabBarContentPadding } from '@/components/ui/tab-bar-layout';
import { useAuthStore } from '@/features/auth/use-auth-store';
import { useFeedChips } from '@/features/member-content/api/use-feed-chips';
import { useCharity } from '@/features/paddock/api/use-charity';
import { useOffers } from '@/features/paddock/api/use-offers';
import { JourneyCard } from '@/features/paddock/components/journey-card';
import { HubSubtitleSkeleton } from '@/features/paddock/components/paddock-skeletons';
import { charitySubtitle, offersSubtitle } from '@/features/paddock/lib/hub-copy';
import { useMembership } from '@/features/settings/api/use-membership';
import { translate } from '@/lib/i18n';
import { EntranceItem, isFirstLoad, SkeletonSwap, useFirstLoadEntrance } from '@/lib/motion';

const TILE_PLUM: TileSpec = { kind: 'gem', colourway: 'plum', turn: 0 };
const TILE_GREEN: TileSpec = { kind: 'gem', colourway: 'green', turn: 0 };
const TILE_PLUM_TURNED: TileSpec = { kind: 'gem', colourway: 'plum', turn: 1 };
const TILE_GREEN_TURNED: TileSpec = { kind: 'gem', colourway: 'green', turn: 1 };

/** Frame 12: a 40pt tile, r6. */
function RowIcon({ spec }: { spec: TileSpec }) {
  return (
    <View className="size-10 overflow-hidden rounded-md">
      <PatternTile spec={spec} size={40} />
    </View>
  );
}

type HubRowProps = {
  title: string;
  subtitle: string;
  spec: TileSpec;
  onPress?: () => void;
  comingSoon?: boolean;
  /** The subtitle's count/total is on a cold first load: a skeleton line crossfades to it. */
  subtitleLoading?: boolean;
};

function HubRow({ title, subtitle, spec, onPress, comingSoon, subtitleLoading = false }: HubRowProps) {
  const body = (
    <Card className="min-h-[72px] flex-row items-center gap-4">
      <RowIcon spec={spec} />
      <View className="flex-1">
        <View className="flex-row flex-wrap items-center gap-2">
          <Text variant="body-lg">{title}</Text>
          {comingSoon
            ? (
                <View className="rounded-full bg-label/10 px-2 py-1">
                  <MonoLabel size="sm">{translate('paddock.comingSoon')}</MonoLabel>
                </View>
              )
            : null}
        </View>
        <SkeletonSwap loading={subtitleLoading} skeleton={<HubSubtitleSkeleton />}>
          <Text variant="body-sm" className="text-ink-variant">{subtitle}</Text>
        </SkeletonSwap>
      </View>
      {comingSoon ? null : <CaretRightV2 size={20} color={colors.ink} />}
    </Card>
  );

  if (comingSoon || !onPress) {
    return (
      <View testID={`paddock-row-${title}`} accessibilityState={{ disabled: true }}>
        {body}
      </View>
    );
  }
  return (
    <MotionPressable
      size="flat"
      pressedOpacity={0.85}
      testID={`paddock-row-${title}`}
      accessibilityRole="button"
      onPress={onPress}
    >
      {body}
    </MotionPressable>
  );
}

type PaddockHubViewProps = {
  offersCount: number | null;
  charitySummary: string;
  offersLoading?: boolean;
  charityLoading?: boolean;
  badges?: JourneyBadge[];
  /** Wellbeing needs the backend tag filter, so the row shows only once the chip exists. */
  showWellbeing?: boolean;
  onOpenBenefits: () => void;
  onOpenCharity: () => void;
  onOpenInsideTrack: () => void;
  onOpenWellbeing: () => void;
};

export function PaddockHubView({ offersCount, charitySummary, offersLoading, charityLoading, badges = [], showWellbeing = false, onOpenBenefits, onOpenCharity, onOpenInsideTrack, onOpenWellbeing }: PaddockHubViewProps) {
  const contentPaddingBottom = useTabBarContentPadding(24);
  const contentPaddingTop = useScreenTopPadding();
  const { scrollY, onScroll } = useScrollHeader();
  const scrollRef = React.useRef<ScrollView>(null);
  useTabScrollToTop(scrollRef);
  // The hub rows are static (subtitles fill in later), so they enter on mount.
  const entering = useFirstLoadEntrance(true);

  return (
    <View className="flex-1 bg-background">
      <ScreenBackground />
      <FocusAwareStatusBar />
      <AnimatedScrollView
        ref={scrollRef}
        className="flex-1"
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: contentPaddingTop,
          paddingBottom: contentPaddingBottom,
          gap: 32,
        }}
      >
        <View className="gap-2">
          <CollapsingTitle scrollY={scrollY}>
            <Text variant="display-lg" accessibilityRole="header">{translate('paddock.title')}</Text>
          </CollapsingTitle>
          <Text variant="body">
            {translate('paddock.subtitleLead')}
            <Text variant="body" className="text-plum-mid">{translate('paddock.subtitleAccent')}</Text>
          </Text>
        </View>
        <View className="gap-3">
          <JourneyCard badges={badges} />
          <View className="gap-2">
            <EntranceItem entering={entering(0)}>
              <HubRow
                title={translate('paddock.rows.benefits')}
                subtitle={offersSubtitle(offersCount)}
                subtitleLoading={offersLoading}
                spec={TILE_PLUM}
                onPress={onOpenBenefits}
              />
            </EntranceItem>
            <EntranceItem entering={entering(1)}>
              <HubRow
                title={translate('paddock.rows.charity')}
                subtitle={charitySummary}
                subtitleLoading={charityLoading}
                spec={TILE_GREEN}
                onPress={onOpenCharity}
              />
            </EntranceItem>
            <EntranceItem entering={entering(2)}>
              <HubRow
                title={translate('paddock.rows.insideTrack')}
                subtitle={translate('paddock.hub.insideTrack')}
                spec={TILE_PLUM_TURNED}
                onPress={onOpenInsideTrack}
              />
            </EntranceItem>
            {showWellbeing
              ? (
                  <EntranceItem entering={entering(3)}>
                    <HubRow
                      title={translate('paddock.rows.wellbeing')}
                      subtitle={translate('paddock.hub.wellbeing')}
                      spec={TILE_GREEN_TURNED}
                      onPress={onOpenWellbeing}
                    />
                  </EntranceItem>
                )
              : null}
          </View>
        </View>
      </AnimatedScrollView>
      <CompactHeaderBar scrollY={scrollY} title={translate('paddock.title')} testID="paddock-compact-header" />
    </View>
  );
}

export function PaddockScreen() {
  const router = useRouter();
  const user = useAuthStore.use.user();
  const scope = React.useMemo(
    () => ({ organizationId: Env.EXPO_PUBLIC_CLUB_ID, memberId: user?.id ?? '' }),
    [user?.id],
  );
  const offers = useOffers(scope);
  const charity = useCharity(scope);
  const chips = useFeedChips(scope);
  const membership = useMembership(user?.id);
  // No badge (and so no journey card) until the member is flagged a founding member.
  const badges: JourneyBadge[] = membership.data?.foundingMember ? ['founding-member'] : [];

  return (
    <PaddockHubView
      offersCount={offers.data ? offers.data.offers.length : null}
      charitySummary={charitySubtitle(charity.data?.charity)}
      offersLoading={isFirstLoad(offers)}
      charityLoading={isFirstLoad(charity)}
      badges={badges}
      showWellbeing={Boolean(chips.data?.chips?.some(chip => chip.kind === 'wellbeing'))}
      onOpenBenefits={() => router.push('/paddock/benefits')}
      onOpenCharity={() => router.push('/paddock/charity')}
      onOpenInsideTrack={() => router.push('/inside-track')}
      onOpenWellbeing={() => router.push('/paddock/wellbeing')}
    />
  );
}
