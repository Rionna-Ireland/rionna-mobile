import { fireEvent, render, screen } from '@testing-library/react-native';
import * as React from 'react';

import { InsideTrackCard, minWatchLabel } from '@/features/home/components/inside-track-card';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

function item(id: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    spaceId: `s-${id}`,
    kind: 'post' as const,
    title: `Title ${id}`,
    excerpt: null,
    createdAt: '2020-01-01T00:00:00.000Z',
    spaceName: null,
    authorName: null,
    commentCount: 0,
    likeCount: 0,
    isLiked: false,
    imageUrl: null,
    url: null,
    ...extra,
  };
}

function data(latest: ReturnType<typeof item>[], pinned: ReturnType<typeof item>[] = []) {
  return { ok: true, configured: true, pinned, latest };
}

function renderCard(d: ReturnType<typeof data> | undefined) {
  return render(<InsideTrackCard data={d} now={new Date('2026-10-07')} width={358} entranceIndex={0} />);
}

describe('minWatchLabel', () => {
  it('rounds up to whole minutes with singular and plural', () => {
    expect(minWatchLabel(61)).toBe('2 min watch');
    expect(minWatchLabel(240)).toBe('4 min watch');
    expect(minWatchLabel(30)).toBe('1 min watch');
  });

  it('is null without a positive duration', () => {
    expect(minWatchLabel(undefined)).toBeNull();
    expect(minWatchLabel(0)).toBeNull();
  });
});

describe('insideTrackCard duration tag', () => {
  it('shows the min watch tag when the item has a duration', () => {
    renderCard(data([item('a', { videoDurationSeconds: 200 })]));
    expect(screen.getByText('4 min watch')).toBeOnTheScreen();
  });

  it('hides the tag without a duration', () => {
    renderCard(data([item('a')]));
    expect(screen.queryByTestId('home-inside-track-duration-0')).toBeNull();
  });
});

describe('insideTrackCard carousel', () => {
  beforeEach(() => mockPush.mockClear());

  it('renders nothing with no articles', () => {
    renderCard(data([]));
    expect(screen.queryByTestId('home-inside-track')).toBeNull();
    expect(screen.queryByText('See all')).toBeNull();
  });

  it('renders one plain card, no dots, with See all', () => {
    renderCard(data([item('a')]));
    expect(screen.getByTestId('home-inside-track-slide-0')).toBeOnTheScreen();
    expect(screen.queryByTestId('home-inside-track-slide-1')).toBeNull();
    expect(screen.queryByTestId('home-inside-track-dots')).toBeNull();
    expect(screen.getByText('See all')).toBeOnTheScreen();
  });

  it('renders every article with dots, capped at 5, tops up from pinned', () => {
    renderCard(data(['a', 'b', 'c'].map(id => item(id)), ['c', 'd', 'e', 'f'].map(id => item(id))));
    expect(screen.getAllByTestId(/^home-inside-track-slide-\d$/)).toHaveLength(5);
    expect(screen.getByText('Title d')).toBeOnTheScreen();
    expect(screen.getByText('Title e')).toBeOnTheScreen();
    expect(screen.queryByText('Title f')).toBeNull();
    expect(screen.getByTestId('home-inside-track-dots')).toBeOnTheScreen();
  });

  it('labels each slide and opens that article', () => {
    renderCard(data([item('a'), item('b')]));
    fireEvent.press(screen.getByLabelText('Inside Track: Title b'));
    expect(mockPush).toHaveBeenCalledWith('/post/s-b/b');
  });

  it('opens the list for an article without a space', () => {
    renderCard(data([item('a', { spaceId: null })]));
    fireEvent.press(screen.getByTestId('home-inside-track-slide-0'));
    expect(mockPush).toHaveBeenCalledWith('/inside-track');
  });

  it('see all opens the full list', () => {
    renderCard(data([item('a'), item('b')]));
    fireEvent.press(screen.getByLabelText('See all Inside Track articles'));
    expect(mockPush).toHaveBeenCalledWith('/inside-track');
  });
});

describe('insideTrackCard images', () => {
  it('uses the article image, else the brand photo', () => {
    renderCard(data([item('a', { imageUrl: 'https://x.test/a.jpg' }), item('b')]));
    expect(screen.UNSAFE_getAllByType(require('expo-image').Image).map((i: { props: { source: unknown } }) => i.props.source))
      .toEqual([{ uri: 'https://x.test/a.jpg' }, expect.anything()]);
  });

  it('falls back to the brand photo when the article image fails', () => {
    renderCard(data([item('a', { imageUrl: 'https://x.test/a.jpg' })]));
    const Img = require('expo-image').Image;
    fireEvent(screen.UNSAFE_getByType(Img), 'error', { error: 'boom' });
    const sources = screen.UNSAFE_getAllByType(Img).map((i: { props: { source: unknown } }) => i.props.source);
    expect(sources).toHaveLength(1);
    expect(sources[0]).not.toEqual({ uri: 'https://x.test/a.jpg' });
  });
});

it('offers Play only on videos and Read on written articles', () => {
  renderCard(data([item('a', { videoDurationSeconds: 200 }), item('b')]));
  expect(screen.getByTestId('home-inside-track-play-0')).toHaveProp('accessibilityLabel', 'Play');
  expect(screen.getByTestId('home-inside-track-play-1')).toHaveProp('accessibilityLabel', 'Read');
});
