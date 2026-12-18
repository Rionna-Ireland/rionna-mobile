import type { InsideTrackResult, MemberFeedItem } from '@/features/member-content/types';

import { useRouter } from 'expo-router';
import * as React from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Card, Dots, IconButton, MonoLabel, MotionPressable, Tag, Text } from '@/components/ui';
import colors from '@/components/ui/colors';
import { CaretRightV2, PlayV2 } from '@/components/ui/icons/v2';
import { isNewItem, pickInsideTrackItems } from '@/features/home/lib/card-helpers';
import { usePagedCarousel } from '@/features/home/lib/use-paged-carousel';
import { translate } from '@/lib/i18n';
import { EntranceItem, useFirstLoadEntrance } from '@/lib/motion';

export const INSIDE_TRACK_HEIGHT = 183;
/** Height of the "See all" row under the cards (44pt touch target). */
export const SEE_ALL_HEIGHT = 44;
// S18-10: each slide uses its article's own image; this brand horseback photo is
// the fallback (no image, or it fails to load). The photo scrim keeps titles readable.
const INSIDE_TRACK_BACKGROUND = require('../../../../assets/inside-track-bg.jpg');

/** "4 min watch" (rounded up); `null` without a positive duration. */
export function minWatchLabel(seconds: number | undefined): string | null {
  if (!seconds || seconds <= 0)
    return null;
  const count = Math.ceil(seconds / 60);
  return translate(count === 1 ? 'home.insideTrack.minWatchOne' : 'home.insideTrack.minWatchOther', { count });
}

type SlideProps = { item: MemberFeedItem; index: number; width: number; now: Date };

function Slide({ item, index, width, now }: SlideProps) {
  const router = useRouter();
  const [failed, setFailed] = React.useState(false);
  const watchLabel = minWatchLabel(item.videoDurationSeconds);
  const open = () => {
    if (item.spaceId)
      router.push(`/post/${encodeURIComponent(item.spaceId)}/${encodeURIComponent(item.id)}`);
    else
      router.push('/inside-track');
  };
  const useOwn = Boolean(item.imageUrl) && !failed;

  return (
    <Card
      testID={`home-inside-track-slide-${index}`}
      accessibilityLabel={translate('home.insideTrack.a11y', { title: item.title })}
      onPress={open}
      variant="photo"
      image={useOwn ? { uri: item.imageUrl as string } : INSIDE_TRACK_BACKGROUND}
      onImageError={() => setFailed(true)}
      // Remount so the card's image drops its failed state when the source switches.
      key={useOwn ? 'own' : 'brand'}
      className="justify-between"
      style={{ width, height: INSIDE_TRACK_HEIGHT }}
    >
      <View className="gap-2.5 pr-20">
        <MonoLabel tone="white">{translate('home.insideTrack.kicker')}</MonoLabel>
        <Text variant="display-md" className="text-white" numberOfLines={2}>{item.title}</Text>
      </View>
      <View className="flex-row items-end justify-between">
        <IconButton variant="circle" accessibilityLabel={translate(watchLabel ? 'home.insideTrack.play' : 'home.insideTrack.read')} onPress={open} testID={`home-inside-track-play-${index}`}>
          {/* Only a video duration tells us it's a video; anything else is a read. */}
          {watchLabel ? <PlayV2 size={12} color={colors.ink} /> : <CaretRightV2 size={14} color={colors.ink} />}
        </IconButton>
        <View className="flex-row gap-1.5">
          {watchLabel ? <Tag variant="ice-outline" label={watchLabel} testID={`home-inside-track-duration-${index}`} /> : null}
          {isNewItem(item.createdAt, now) ? <Tag variant="ice" label={translate('home.insideTrack.new')} testID={`home-inside-track-new-${index}`} /> : null}
        </View>
      </View>
    </Card>
  );
}

type InsideTrackCardProps = { data: InsideTrackResult | undefined; now: Date; width: number; entranceIndex: number };

/**
 * S13-03 §6 / S18-10: full-bleed photo cards in a paged carousel (up to 5, latest
 * first, topped up from pinned). One article shows a single card with no dots.
 * "N min watch" shows only when the item carries a video duration (S13-13).
 * Nothing auto-advances; the dots follow the scroll like the hero's.
 */
export function InsideTrackCard({ data, now, width, entranceIndex }: InsideTrackCardProps) {
  const router = useRouter();
  const items = pickInsideTrackItems(data);
  const { index, progress, onScroll, onMomentumScrollEnd } = usePagedCarousel(items.length, width);
  // Fades up the first time it has something to show (S14-02 §6).
  const entering = useFirstLoadEntrance(items.length > 0)(entranceIndex);
  if (items.length === 0)
    return null;

  return (
    <EntranceItem entering={entering}>
      <View testID="home-inside-track" style={{ width }}>
        <Animated.ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          onMomentumScrollEnd={onMomentumScrollEnd}
          scrollEventThrottle={16}
          scrollEnabled={items.length > 1}
          testID="home-inside-track-scroll"
        >
          {items.map((item, i) => <Slide key={item.id} item={item} index={i} width={width} now={now} />)}
        </Animated.ScrollView>
        {items.length > 1
          ? <Dots testID="home-inside-track-dots" count={items.length} index={index} progress={progress} className="absolute top-4 right-4" />
          : null}
        <MotionPressable
          accessibilityRole="link"
          accessibilityLabel={translate('home.insideTrack.seeAllA11y')}
          onPress={() => router.push('/inside-track')}
          className="items-end justify-center"
          style={{ height: SEE_ALL_HEIGHT }}
        >
          <Text variant="label" className="text-ink">{translate('home.insideTrack.seeAll')}</Text>
        </MotionPressable>
      </View>
    </EntranceItem>
  );
}
