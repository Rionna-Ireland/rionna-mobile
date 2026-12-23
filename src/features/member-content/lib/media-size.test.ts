import { clampRatio, mediaMetadata } from '@/features/member-content/lib/media-size';

describe('media size', () => {
  it('reads the shape from the node, its attrs or its resolved attachment', () => {
    const metadata = { width: 720, height: 1280, duration: 8 };
    const expected = { ratio: 720 / 1280, duration: 8 };
    expect(mediaMetadata({ type: 'file', metadata } as never)).toEqual(expected);
    expect(mediaMetadata({ type: 'file', attrs: { metadata } })).toEqual(expected);
    expect(mediaMetadata({ type: 'image', attrs: { _resolved: { metadata } } })).toEqual(expected);
  });

  it('ignores missing or unusable numbers', () => {
    expect(mediaMetadata({ type: 'image' })).toEqual({ ratio: null, duration: null });
    expect(mediaMetadata({ type: 'image', attrs: { metadata: { width: 0, height: 10 } } }).ratio).toBeNull();
  });

  it('keeps frames between 4:5 and 2:1', () => {
    expect(clampRatio(9 / 16)).toBe(0.8);
    expect(clampRatio(3)).toBe(2);
    expect(clampRatio(1.5)).toBe(1.5);
  });
});
