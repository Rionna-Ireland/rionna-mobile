import { useEvent, useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as React from 'react';
import { StyleSheet, View } from 'react-native';

import { ActivityIndicator, Button, Text } from '@/components/ui';
import { MotionPressable } from '@/components/ui/pressable';
import { PlayBadge, VideoTag } from '@/features/member-content/components/post-media';
import { clampRatio, DEFAULT_RATIO } from '@/features/member-content/lib/media-size';
import { translate } from '@/lib/i18n';

export type CircleVideoPlayerProps = {
  uri: string;
  ratio: number | null;
  duration: number | null;
};

/**
 * An uploaded video in a post. Paused on its first frame (the poster) under our
 * play button; once started, the system controls take over, including full screen.
 * Only `CircleVideo` mounts this, and only when the binary has `expo-video`.
 */
export function CircleVideoPlayer({ uri, ratio, duration }: CircleVideoPlayerProps) {
  const player = useVideoPlayer(uri);
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const [started, setStarted] = React.useState(false);

  useEventListener(player, 'playToEnd', () => {
    player.seekBy(-player.currentTime);
    setStarted(false);
  });

  return (
    <View
      testID="circle-video"
      className="w-full items-center justify-center overflow-hidden rounded-md bg-ink"
      style={{ aspectRatio: ratio ? clampRatio(ratio) : DEFAULT_RATIO }}
    >
      {status === 'error'
        ? (
            <View className="items-center gap-3 px-4">
              <Text variant="body" className="text-center text-white">{translate('community.media.videoFailed')}</Text>
              <Button
                variant="on-dark"
                size="md"
                fullWidth={false}
                label={translate('common.tryAgain')}
                onPress={() => void player.replaceAsync(uri)}
              />
            </View>
          )
        : (
            <>
              <VideoView
                player={player}
                // Fill the frame while it's a poster; show the whole picture while playing.
                contentFit={ratio && !started ? 'cover' : 'contain'}
                nativeControls={started}
                // Android: a texture is clipped to the rounded corners, a surface isn't.
                surfaceType="textureView"
                style={StyleSheet.absoluteFill}
              />
              {started
                ? null
                : (
                    <MotionPressable
                      testID="circle-video-play"
                      accessibilityRole="button"
                      accessibilityLabel={translate('community.media.playVideo')}
                      className="absolute inset-0 items-center justify-center"
                      onPress={() => {
                        setStarted(true);
                        player.play();
                      }}
                    >
                      {status === 'loading' ? <ActivityIndicator color="white" /> : <PlayBadge />}
                      <VideoTag seconds={duration} />
                    </MotionPressable>
                  )}
            </>
          )}
    </View>
  );
}
