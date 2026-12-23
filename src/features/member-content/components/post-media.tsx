import type { ImageLoadEventData } from 'expo-image';

import * as React from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, Image, MonoLabel, MotionPressable, PhotoFallback, Text } from '@/components/ui';
import { PlayV2 } from '@/components/ui/icons/v2';
import { formatDuration } from '@/features/member-content/lib/content-format';
import { clampRatio, DEFAULT_RATIO, learnRatio } from '@/features/member-content/lib/media-size';
import { translate } from '@/lib/i18n';

/** Photos shown in a grid; the last one carries "+N" for the rest. */
const MAX_TILES = 4;

type PhotoProps = {
  uri: string;
  accessibilityLabel?: string;
  /** Fit the whole photo over a blurred copy of itself when it is much taller than its frame. */
  showWhole?: boolean;
  testID?: string;
};

/** One photo filling its parent, with the brand pattern and a label if it fails to load. */
function Photo({ uri, accessibilityLabel, showWhole = false, testID }: PhotoProps) {
  const [failed, setFailed] = React.useState(false);
  const [isTall, setIsTall] = React.useState(false);
  const onLoad = (e: ImageLoadEventData) => {
    const ratio = e.source.width / e.source.height;
    if (ratio > 0) {
      learnRatio(uri, ratio);
      setIsTall(ratio < 1);
    }
  };
  const contained = showWhole && isTall;
  return (
    <>
      {contained
        ? (
            <Image
              source={{ uri }}
              contentFit="cover"
              blurRadius={30}
              cachePolicy="memory-disk"
              accessible={false}
              style={StyleSheet.absoluteFill}
            />
          )
        : null}
      <Image
        testID={testID}
        source={{ uri }}
        contentFit={contained ? 'contain' : 'cover'}
        cachePolicy="memory-disk"
        accessibilityLabel={failed ? translate('community.media.imageFailed') : accessibilityLabel}
        fallback={{ colourway: 'cream' }}
        onLoad={onLoad}
        onError={() => setFailed(true)}
        style={StyleSheet.absoluteFill}
      />
      {failed
        ? (
            <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
              <View className="rounded-[5px] bg-white px-2.5 py-1.5">
                <MonoLabel>{translate('community.media.imageFailed')}</MonoLabel>
              </View>
            </View>
          )
        : null}
    </>
  );
}

type SinglePhotoProps = Omit<PhotoProps, 'showWhole'> & {
  /** The photo's own shape when known. */
  ratio?: number | null;
};

export function SinglePhoto({ ratio, ...photo }: SinglePhotoProps) {
  // Held from mount: loading the photo teaches its shape, and a re-render must not then reframe or recrop it.
  const [known] = React.useState(ratio);
  return (
    <View className="w-full overflow-hidden rounded-md bg-secondary-container" style={{ aspectRatio: known ? clampRatio(known) : DEFAULT_RATIO }}>
      <Photo key={photo.uri} {...photo} showWhole={!known} />
    </View>
  );
}

type PhotoGridProps = {
  uris: string[];
  /** Makes each photo a button (post screen). Omitted in the feed, where the whole card opens the post. */
  onOpen?: (uri: string) => void;
};

function Tile({ uris, index, onOpen }: PhotoGridProps & { index: number }) {
  const uri = uris[index];
  const hidden = index === MAX_TILES - 1 ? uris.length - MAX_TILES : 0;
  const content = (
    <>
      <Photo key={uri} uri={uri} />
      {hidden > 0
        ? (
            <View className="absolute inset-0 items-center justify-center bg-ink/50" pointerEvents="none">
              <Text variant="display-sm" className="text-white">{`+${hidden}`}</Text>
            </View>
          )
        : null}
    </>
  );
  if (!onOpen) {
    return <View className="flex-1 bg-secondary-container">{content}</View>;
  }
  return (
    <MotionPressable
      testID="circle-image-open"
      accessibilityRole="imagebutton"
      accessibilityLabel={translate('community.media.openImageOf', { index: index + 1, total: uris.length })}
      onPress={() => onOpen(uri)}
      className="flex-1 bg-secondary-container"
    >
      {content}
    </MotionPressable>
  );
}

/** Two or more photos in one fixed frame: 2 side by side, 3 as one large and two small, 4+ as a square of four. */
export function PhotoGrid({ uris, onOpen }: PhotoGridProps) {
  const tile = (index: number) => <Tile key={index} uris={uris} index={index} onOpen={onOpen} />;
  const count = Math.min(uris.length, MAX_TILES);
  return (
    <View
      testID="photo-grid"
      className="w-full flex-row gap-1 overflow-hidden rounded-md"
      style={{ aspectRatio: count === MAX_TILES ? 1 : DEFAULT_RATIO }}
    >
      <View className="flex-1 gap-1">
        {tile(0)}
        {count === MAX_TILES ? tile(2) : null}
      </View>
      <View className="flex-1 gap-1">
        {tile(1)}
        {count === 3 ? tile(2) : null}
        {count === MAX_TILES ? tile(3) : null}
      </View>
    </View>
  );
}

/** Round ice play button (the login video's), drawn over a video. */
export function PlayBadge() {
  return (
    <View
      className="size-14 items-center justify-center rounded-full bg-ice-light"
      style={{ shadowColor: colors.navyDeep, shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}
    >
      <PlayV2 size={20} color={colors.ink} />
    </View>
  );
}

/** "0:08" in the corner of a video; "Video" when its length isn't known. */
export function VideoTag({ seconds }: { seconds?: number | null }) {
  return (
    <View className="absolute bottom-2 left-2 rounded-[5px] bg-ink/70 px-2 py-1" pointerEvents="none">
      <MonoLabel tone="white">{seconds ? formatDuration(seconds) : translate('community.media.video')}</MonoLabel>
    </View>
  );
}

/** A feed card's photos and video. Not interactive: the card itself opens the post. */
export function FeedMedia({ uris, hasVideo, videoSeconds, label }: {
  uris: string[];
  hasVideo: boolean;
  videoSeconds?: number;
  label: string;
}) {
  if (uris.length === 0 && !hasVideo) {
    return null;
  }
  return (
    <View>
      {uris.length > 1
        ? <PhotoGrid uris={uris} />
        : uris.length === 1
          ? <SinglePhoto uri={uris[0]} accessibilityLabel={label} />
          : (
              <View testID="feed-video-tile" className="aspect-video w-full items-center justify-center overflow-hidden rounded-md">
                <PhotoFallback colourway="navy" style={StyleSheet.absoluteFill} />
                <PlayBadge />
              </View>
            )}
      {hasVideo ? <VideoTag seconds={videoSeconds} /> : null}
    </View>
  );
}
