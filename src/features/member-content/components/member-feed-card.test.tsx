import type { MemberFeedItem } from '@/features/member-content/types';

import * as React from 'react';
import { MemberFeedCard } from '@/features/member-content/components/member-feed-card';

import { cleanup, fireEvent, render, screen, setup } from '@/lib/test-utils';

afterEach(cleanup);

const item: MemberFeedItem = {
  id: 'post-42',
  spaceId: 'space-7',
  kind: 'post',
  title: 'Morning from the yard',
  excerpt: 'The horses have finished first lot.',
  createdAt: '2026-07-13T08:30:00.000Z',
  spaceName: 'Stable Updates',
  authorName: 'Jane Doyle',
  commentCount: 4,
  likeCount: 9,
  isLiked: false,
  imageUrl: null,
  url: null,
};

describe('memberFeedCard', () => {
  it('shows the post and read-only community activity', () => {
    render(<MemberFeedCard item={item} onOpen={jest.fn()} />);

    expect(screen.getByText('Morning from the yard')).toBeOnTheScreen();
    expect(screen.getByText('The horses have finished first lot.')).toBeOnTheScreen();
    expect(screen.getByText('Jane Doyle')).toBeOnTheScreen();
    expect(screen.getByLabelText('9 likes')).toBeOnTheScreen();
    expect(screen.getByLabelText('4 comments')).toBeOnTheScreen();
  });

  it('opens a post with the Circle space and post ids', async () => {
    const onOpen = jest.fn();
    const { user } = setup(<MemberFeedCard item={item} onOpen={onOpen} />);

    await user.press(screen.getByRole('button', { name: /morning from the yard/i }));
    expect(onOpen).toHaveBeenCalledWith('space-7', 'post-42');
  });

  it('keeps a post without a Circle space visible but non-interactive', () => {
    const onOpen = jest.fn();
    render(<MemberFeedCard item={{ ...item, spaceId: null }} onOpen={onOpen} />);
    expect(screen.queryByRole('button', { name: /morning from the yard/i })).toBeNull();
    expect(screen.getByText('Morning from the yard')).toBeOnTheScreen();
  });

  it('likes an unliked post from the heart button', async () => {
    const onToggleLike = jest.fn();
    const { user } = setup(
      <MemberFeedCard item={item} onOpen={jest.fn()} onToggleLike={onToggleLike} />,
    );

    await user.press(screen.getByLabelText('Like'));
    expect(onToggleLike).toHaveBeenCalledWith('post-42', true);
  });

  it('unlikes a liked post from the heart button', async () => {
    const onToggleLike = jest.fn();
    const { user } = setup(
      <MemberFeedCard
        item={{ ...item, isLiked: true }}
        onOpen={jest.fn()}
        onToggleLike={onToggleLike}
      />,
    );

    await user.press(screen.getByLabelText('Liked'));
    expect(onToggleLike).toHaveBeenCalledWith('post-42', false);
  });

  it('disables the heart while its like is in flight', async () => {
    const onToggleLike = jest.fn();
    const { user } = setup(
      <MemberFeedCard
        item={item}
        onOpen={jest.fn()}
        onToggleLike={onToggleLike}
        likePending
      />,
    );

    await user.press(screen.getByLabelText('Like'));
    expect(onToggleLike).not.toHaveBeenCalled();
  });

  it('shows a read-only like count when no like handler is wired', () => {
    render(<MemberFeedCard item={item} onOpen={jest.fn()} />);
    expect(screen.queryByLabelText('Like')).toBeNull();
    expect(screen.getByLabelText('9 likes')).toBeOnTheScreen();
  });

  it('reads as one summary with Like as a screen-reader action (A-004)', () => {
    const onToggleLike = jest.fn();
    render(<MemberFeedCard item={item} onOpen={jest.fn()} onToggleLike={onToggleLike} />);
    const card = screen.getByRole('button', { name: /^Jane Doyle, Stable Updates, .*Morning from the yard/ });
    expect(card.props.accessibilityLabel).toMatch(/The horses have finished first lot\., 9 likes, 4 comments$/);
    expect(card.props.accessibilityActions).toEqual([{ name: 'like', label: 'Like' }]);
    fireEvent(card, 'accessibilityAction', { nativeEvent: { actionName: 'like' } });
    expect(onToggleLike).toHaveBeenCalledWith('post-42', true);
  });

  it('shows every photo and a video, and says so to a screen reader', () => {
    render(<MemberFeedCard item={{ ...item, imageUrl: 'https://img/1.jpg', imageUrls: ['https://img/1.jpg', 'https://img/2.jpg'], hasVideo: true, videoDurationSeconds: 65 }} onOpen={jest.fn()} />);
    expect(screen.getByTestId('photo-grid', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('1:05', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: /2 photos, Video, 9 likes/ })).toBeOnTheScreen();
  });

  it('shows a video tile for a post with only a video, and does not repeat the title', () => {
    render(<MemberFeedCard item={{ ...item, title: 'Shared a video', excerpt: 'Shared a video', hasVideo: true }} onOpen={jest.fn()} />);
    expect(screen.getByTestId('feed-video-tile', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getAllByText('Shared a video', { includeHiddenElements: true })).toHaveLength(1);
  });

  it('offers no Like action while the like is in flight', () => {
    render(<MemberFeedCard item={item} onOpen={jest.fn()} onToggleLike={jest.fn()} likePending />);
    const card = screen.getByRole('button', { name: /Morning from the yard/ });
    expect(card.props.accessibilityActions).toBeUndefined();
  });
});
