import type { SharedValue } from 'react-native-reanimated';
import type { HeroSlide } from '@/features/home/lib/hero-slides';

import { useRouter } from 'expo-router';
import * as React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { Button, Card, Dots, Gradient, Image, MonoLabel, Text } from '@/components/ui';
import { countdownLabel } from '@/features/home/lib/hero-slides';
import { splitHeadline } from '@/features/home/lib/split-headline';
import { usePagedCarousel } from '@/features/home/lib/use-paged-carousel';
import { translate } from '@/lib/i18n';
import { useMotion } from '@/lib/motion';

/**
 * S18-11: taller than Figma's 239 so the photo has room. A floor, not a fixed height (A-021):
 * at larger Dynamic Type a 3-line headline + CTA outgrows it, so every slide
 * grows to the tallest one and paging stays aligned.
 */
export const HERO_HEIGHT = 360;
/** How far (pt) the photo drifts against a swipe or scroll; it overfills the card by the same. */
const DRIFT = 36;
const TICK_MS = 30_000;

/** Full-bleed photo behind a slide, moving slower than the card. Still under Reduce Motion. */
function HeroPhoto({ uri, index, progress, scrollY }: { uri: string | null; index: number; progress: SharedValue<number>; scrollY: SharedValue<number> }) {
  const { reduceMotion } = useMotion();
  const drift = useAnimatedStyle(() => {
    if (reduceMotion)
      return { transform: [{ translateX: 0 }, { translateY: 0 }] };
    const x = Math.max(-1, Math.min(1, progress.get() - index));
    const y = Math.max(0, Math.min(1, scrollY.get() / HERO_HEIGHT));
    return { transform: [{ translateX: x * DRIFT }, { translateY: y * DRIFT }] };
  });
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.photo, drift]}>
        <Image
          testID={`home-hero-photo-${index}`}
          source={uri ? { uri } : null}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
          fallback={{ colourway: 'navy' }}
          accessibilityIgnoresInvertColors
        />
      </Animated.View>
      <Gradient variant="photo-scrim" pointerEvents="none" style={StyleSheet.absoluteFill} />
    </>
  );
}

/** "Off in 2h 14m" on the day of the race; otherwise the slide's usual date line. */
function When({ slide }: { slide: HeroSlide }) {
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    if (!slide.postTime)
      return;
    const timer = setInterval(() => setNow(new Date()), TICK_MS);
    return () => clearInterval(timer);
  }, [slide.postTime]);
  const countdown = countdownLabel(slide.postTime, now);
  if (countdown) {
    return (
      <View testID="home-hero-countdown" accessible accessibilityLabel={`${translate('home.hero.offIn')} ${countdown}`}>
        <MonoLabel tone="white">{translate('home.hero.offIn')}</MonoLabel>
        <Text variant="display-xl" className="text-primary-fixed">{countdown}</Text>
      </View>
    );
  }
  return slide.date ? <Text variant="body-sm" className="text-white/80">{slide.date}</Text> : null;
}

function Headline({ title }: { title: string }) {
  const { accent, rest } = splitHeadline(title);
  return (
    <Text variant="display-md" className="text-primary-fixed" numberOfLines={3} accessibilityRole="header">
      {accent}
      {rest ? <Text variant="display-md" className="text-white">{` ${rest}`}</Text> : null}
    </Text>
  );
}

type SlideProps = {
  slide: HeroSlide;
  width: number;
  index: number;
  minHeight: number;
  onHeight: (height: number) => void;
  progress: SharedValue<number>;
  scrollY: SharedValue<number>;
};

function Slide({ slide, width, index, minHeight, onHeight, progress, scrollY }: SlideProps) {
  const router = useRouter();
  const onPress = () => router.push(slide.cta.href);
  return (
    <Card
      variant="navy"
      testID={`home-hero-slide-${index}`}
      className="justify-between"
      style={{ width, minHeight }}
      patternOverlay={<HeroPhoto uri={slide.imageUrl} index={index} progress={progress} scrollY={scrollY} />}
      onLayout={e => onHeight(e.nativeEvent.layout.height)}
    >
      <Headline title={slide.title} />
      <View className="gap-4">
        <View className="gap-1 pr-10">
          <When slide={slide} />
          {slide.excerpt ? <Text variant="body" className="text-white" numberOfLines={1}>{slide.excerpt}</Text> : null}
        </View>
        <Button
          testID={`home-hero-cta-${index}`}
          variant="on-dark"
          size="md"
          fullWidth={false}
          className="self-start"
          label={slide.cta.label}
          onPress={onPress}
        />
      </View>
    </Card>
  );
}

/**
 * S13-03 §4: swipeable, paged hero. Plain horizontal paging ScrollView (≤5
 * slides, no virtualisation needed); native paging snap. The dots' pill tracks
 * the scroll position on the UI thread (S14-02 §7); `index` is for a11y.
 */
export function HeroCarousel({ slides, width, scrollY }: { slides: HeroSlide[]; width: number; scrollY: SharedValue<number> }) {
  const [tallest, setTallest] = React.useState(HERO_HEIGHT);
  const onSlideHeight = React.useCallback((height: number) => {
    setTallest(prev => (height > prev ? height : prev));
  }, []);
  const { index, progress, onScroll, onMomentumScrollEnd } = usePagedCarousel(slides.length, width);

  if (slides.length === 0)
    return null;

  return (
    <View testID="home-hero" style={{ width, minHeight: HERO_HEIGHT }}>
      <Animated.ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        onMomentumScrollEnd={onMomentumScrollEnd}
        scrollEventThrottle={16}
        testID="home-hero-scroll"
      >
        {slides.map((slide, i) => <Slide key={slide.key} slide={slide} width={width} index={i} minHeight={tallest} onHeight={onSlideHeight} progress={progress} scrollY={scrollY} />)}
      </Animated.ScrollView>
      {slides.length > 1
        ? (
            <Dots
              testID="home-hero-dots"
              count={slides.length}
              index={index}
              progress={progress}
              className="absolute right-4 bottom-5"
            />
          )
        : null}
    </View>
  );
}

const styles = StyleSheet.create({ photo: { position: 'absolute', top: -DRIFT, bottom: -DRIFT, left: -DRIFT, right: -DRIFT } });
