import { fireEvent, render, screen } from '@testing-library/react-native';
import * as React from 'react';

import { WellbeingFeedScreen } from '@/features/member-content/screens/wellbeing-feed-screen';

const mockBack = jest.fn();
const mockPush = jest.fn();
const mockUseMemberFeed = jest.fn();
const mockToggleLike = jest.fn();
const mockRefetch = jest.fn();

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ back: mockBack, push: mockPush }),
}));
jest.mock('@/features/auth/use-auth-store', () => ({
  useAuthStore: { use: { user: () => ({ id: 'member-1' }) } },
}));
jest.mock('@/features/member-content/api/use-member-feed', () => ({
  useMemberFeed: (...args: unknown[]) => mockUseMemberFeed(...args),
}));
jest.mock('@/features/member-content/api/use-post-like', () => ({
  usePostLike: () => ({ toggleLike: mockToggleLike, pendingPostId: null }),
}));
jest.mock('@/features/polls/api/use-poll-vote', () => ({
  usePollVote: () => ({ vote: jest.fn(), pendingPollIds: [] }),
}));
jest.mock('@/components/ui/screen-layout', () => ({ useScreenTopPadding: () => 70, useScreenBottomPadding: () => 34 }));

const ITEM = {
  id: 'post-1',
  spaceId: 'space-1',
  kind: 'post' as const,
  title: 'Vet check for Laska',
  excerpt: 'All clear.',
  createdAt: '2026-12-01T08:00:00.000Z',
  spaceName: 'Laska',
  authorName: 'Rionna Racing',
  commentCount: 0,
  likeCount: 2,
  isLiked: false,
  imageUrl: null,
  url: null,
};

function feed(overrides: Record<string, unknown> = {}) {
  return { data: [ITEM], contentState: 'fresh', isLoading: false, isError: false, isFetching: false, refetch: mockRefetch, ...overrides };
}

describe('wellbeingFeedScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseMemberFeed.mockReturnValue(feed());
  });

  it('queries the member feed with the wellbeing category only', () => {
    render(<WellbeingFeedScreen />);
    expect(mockUseMemberFeed.mock.calls[0][1]).toEqual({ category: 'wellbeing' });
  });

  it('opens a post, likes it and goes back to the Paddock', () => {
    render(<WellbeingFeedScreen />);
    expect(screen.getByText('WELLBEING')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Vet check for Laska' }));
    expect(mockPush).toHaveBeenCalledWith('/post/space-1/post-1');
    fireEvent.press(screen.getByLabelText('Back'));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('shows its own empty state', () => {
    mockUseMemberFeed.mockReturnValue(feed({ data: [], contentState: 'empty' }));
    render(<WellbeingFeedScreen />);
    expect(screen.getByText('No wellbeing posts yet')).toBeOnTheScreen();
  });
});
