/* eslint-disable react/no-unnecessary-use-prefix -- jest mock factories mirror real hook names */
import type { SharedValue } from 'react-native-reanimated';
import type { HeroSlide } from '@/features/home/lib/hero-slides';

import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as React from 'react';

import { HeroCarousel } from './hero-carousel';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

function slide(key: string): HeroSlide {
  return {
    key,
    kind: 'news',
    title: `Headline ${key}`,
    date: null,
    excerpt: null,
    imageUrl: null,
    cta: { label: 'Read', kind: 'route', href: '/news/x' },
  };
}

const scrollY = { value: 0, get: () => 0, set: () => {} } as unknown as SharedValue<number>;

describe('heroCarousel', () => {
  it('keeps the 360pt floor, and grows every slide to the tallest at larger type (A-021)', () => {
    render(<HeroCarousel slides={[slide('a'), slide('b')]} width={358} scrollY={scrollY} />);
    expect(screen.getByTestId('home-hero-slide-1')).toHaveStyle({ minHeight: 360 });
    fireEvent(screen.getByTestId('home-hero-slide-0'), 'layout', { nativeEvent: { layout: { height: 380 } } });
    expect(screen.getByTestId('home-hero-slide-1')).toHaveStyle({ minHeight: 380 });
    expect(screen.getByTestId('home-hero-slide-0')).not.toHaveStyle({ height: 360 });
  });

  it('shows the countdown on race day and the date otherwise', () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 9, 2, 9, 0));
    const run = (key: string, day: number): HeroSlide => ({ ...slide(key), kind: 'run', date: `Date ${key}`, postTime: new Date(2026, 9, day, 11, 14).toISOString() });
    render(<HeroCarousel slides={[run('today', 2), run('later', 3)]} width={358} scrollY={scrollY} />);
    expect(screen.getByText('2h 14m')).toBeOnTheScreen();
    expect(screen.queryByText('Date today')).toBeNull();
    expect(screen.getByText('Date later')).toBeOnTheScreen();
    act(() => jest.advanceTimersByTime(60_000));
    expect(screen.getByText('2h 13m')).toBeOnTheScreen();
    jest.useRealTimers();
  });
});
