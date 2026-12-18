import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import * as React from 'react';
import { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';

/**
 * Paging state shared by the Home carousels: `progress` tracks the scroll on the
 * UI thread for `Dots`, `index` settles at the end of a swipe (a11y, dots).
 */
export function usePagedCarousel(count: number, width: number) {
  const [index, setIndex] = React.useState(0);
  const progress = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    progress.set(e.contentOffset.x / width);
  });
  const onMomentumScrollEnd = React.useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const next = Math.round(e.nativeEvent.contentOffset.x / width);
      setIndex(Math.max(0, Math.min(count - 1, next)));
    },
    [width, count],
  );
  return { index, progress, onScroll, onMomentumScrollEnd };
}
