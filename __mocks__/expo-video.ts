import { View } from 'react-native';

const player = {
  status: 'readyToPlay',
  addListener: jest.fn(() => ({ remove: jest.fn() })),
  replaceAsync: jest.fn(async () => {}),
  muted: false,
  loop: false,
  play: jest.fn(),
  pause: jest.fn(),
};

module.exports = {
  useVideoPlayer: jest.fn((_source: unknown, setup?: (p: typeof player) => void) => {
    setup?.(player);
    return player;
  }),
  VideoView: View,
};
