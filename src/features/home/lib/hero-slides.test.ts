import type { HeroResultInput, HeroRunInput } from './hero-slides';
import type { NewsItem } from '@/features/pulse/api/use-latest-news';

import { buildHeroSlides, countdownLabel, formatDayDate, formatDayTime, ordinal } from './hero-slides';

const now = new Date(2026, 9, 2, 9, 0);
const DAY = 24 * 60 * 60 * 1000;

function run(overrides: Partial<HeroRunInput> = {}): HeroRunInput {
  return {
    id: 'e1',
    status: 'DECLARED',
    draw: null,
    weightLbs: null,
    horse: { id: 'h1', name: 'Ashfield Rose', photos: [] },
    race: {
      id: 'r1',
      name: null,
      postTime: new Date(2026, 9, 3, 15, 5).toISOString(),
      meeting: { id: 'm1', date: '2026-10-03', course: { id: 'c1', name: 'Leopardstown' } },
    },
    jockey: null,
    ...overrides,
  };
}

function news(id: string): NewsItem {
  return {
    id,
    slug: `slug-${id}`,
    title: `News ${id}`,
    subtitle: `Subtitle ${id}`,
    featuredImageUrl: 'https://example.com/img.jpg',
    publishedAt: new Date(2026, 9, 1, 12).toISOString(),
    author: null,
  };
}

function result(ranAt: Date, overrides: Partial<HeroResultInput> = {}): HeroResultInput {
  return {
    id: 'res1',
    finishingPosition: 2,
    horse: { id: 'h2', name: 'Mountain Thyme' },
    race: { id: 'r2', postTime: ranAt.toISOString(), meeting: { course: { name: 'Naas' } } },
    ...overrides,
  };
}

describe('buildHeroSlides', () => {
  it('orders run → news → result', () => {
    const slides = buildHeroSlides(
      { nextRun: run(), news: [news('a'), news('b')], results: [result(new Date(now.getTime() - DAY))] },
      now,
    );
    expect(slides.map(s => s.kind)).toEqual(['run', 'news', 'news', 'result']);
  });

  it('builds the run slide', () => {
    const [slide] = buildHeroSlides({ nextRun: run({ timeformComment: 'Ger says she has never worked better.' }), news: [], results: [] }, now);
    expect(slide).toMatchObject({
      title: 'Ashfield Rose declares for Leopardstown',
      date: 'Saturday, 3.05pm',
      excerpt: 'Ger says she has never worked better.',
      cta: { label: 'See the race', kind: 'route', href: '/stables/h1' },
    });
  });

  it('says "runs at" for an entry that is not declared yet', () => {
    const [slide] = buildHeroSlides({ nextRun: run({ status: 'ENTERED' }), news: [], results: [] }, now);
    expect(slide.title).toBe('Ashfield Rose runs at Leopardstown');
  });

  it('says what happened when a runner did not finish', () => {
    const ranAt = new Date(now.getTime() - DAY);
    const title = (outcomeCode?: string) =>
      buildHeroSlides({ nextRun: null, news: [], results: [result(ranAt, { finishingPosition: null, outcomeCode })] }, now)[0].title;
    expect(title('UR')).toBe('Mountain Thyme unseated rider at Naas');
    expect(title()).toBe('Mountain Thyme ran at Naas');
  });

  it('says "runs at" for a declared horse on race day', () => {
    const today = run();
    today.race.postTime = new Date(2026, 9, 2, 15, 5).toISOString();
    const [slide] = buildHeroSlides({ nextRun: today, news: [], results: [] }, now);
    expect(slide.title).toBe('Ashfield Rose runs at Leopardstown');
  });

  it('builds news slides from the subtitle and the featured image', () => {
    const [slide] = buildHeroSlides({ nextRun: null, news: [news('a')], results: [] }, now);
    expect(slide).toMatchObject({
      title: 'News a',
      excerpt: 'Subtitle a',
      cta: { label: 'Read the update', kind: 'route', href: '/news/slug-a' },
    });
    expect(slide.imageUrl).toBe('https://example.com/img.jpg');
  });

  it('includes a result only within 7 days', () => {
    const fresh = buildHeroSlides({ nextRun: null, news: [], results: [result(new Date(now.getTime() - 6 * DAY))] }, now);
    expect(fresh).toHaveLength(1);
    expect(fresh[0].title).toBe('Mountain Thyme finishes 2nd at Naas');
    const stale = buildHeroSlides({ nextRun: null, news: [], results: [result(new Date(now.getTime() - 8 * DAY))] }, now);
    expect(stale).toHaveLength(0);
  });

  it('always uses "See the result" — replays are hidden for v1 (S13-16)', () => {
    const withReplay = { ...result(new Date(now.getTime() - DAY)), replayUrl: 'https://replay' };
    const [slide] = buildHeroSlides({ nextRun: null, news: [], results: [withReplay] }, now);
    expect(slide.cta).toEqual({ label: 'See the result', kind: 'route', href: '/stables/h2' });
  });

  it('gives runs and results the horse photo, or none', () => {
    const photos = [{ url: 'https://x/h.jpg' }];
    const slides = buildHeroSlides({
      nextRun: run({ horse: { id: 'h1', name: 'Ashfield Rose', photos } }),
      news: [],
      results: [result(new Date(now.getTime() - DAY))],
      horses: [{ id: 'h2', photos }],
    }, now);
    expect(slides.map(s => s.imageUrl)).toEqual(['https://x/h.jpg?width=1000&quality=80', 'https://x/h.jpg?width=1000&quality=80']);
    expect(buildHeroSlides({ nextRun: run(), news: [], results: [] }, now)[0].imageUrl).toBeNull();
  });

  it('caps at 5 slides', () => {
    const slides = buildHeroSlides(
      {
        nextRun: run(),
        news: [news('a'), news('b'), news('c'), news('d')],
        results: [result(new Date(now.getTime() - DAY))],
      },
      now,
    );
    expect(slides).toHaveLength(5);
    expect(slides.map(s => s.kind)).toEqual(['run', 'news', 'news', 'news', 'news']);
  });

  it('is empty with no data', () => {
    expect(buildHeroSlides({ nextRun: null, news: undefined, results: undefined }, now)).toEqual([]);
  });
});

describe('countdownLabel', () => {
  const at = (h: number, m: number, day = 2) => new Date(2026, 9, day, h, m).toISOString();
  it('counts down only on race day, before the off', () => {
    expect(countdownLabel(at(11, 14), now)).toBe('2h 14m');
    expect(countdownLabel(at(10, 0), now)).toBe('1h 0m');
    expect(countdownLabel(at(9, 14), now)).toBe('14m');
    expect(countdownLabel(at(9, 0), now)).toBeNull();
    expect(countdownLabel(at(8, 0), now)).toBeNull();
    expect(countdownLabel(at(11, 0, 3), now)).toBeNull();
    expect(countdownLabel(undefined, now)).toBeNull();
    expect(countdownLabel('nope', now)).toBeNull();
  });
});

describe('formatters', () => {
  it('formats day and time', () => {
    expect(formatDayTime(new Date(2026, 9, 3, 15, 5).toISOString())).toBe('Saturday, 3.05pm');
    expect(formatDayTime(new Date(2026, 9, 3, 0, 30).toISOString())).toBe('Saturday, 12.30am');
    expect(formatDayTime('nope')).toBeNull();
  });

  it('formats day and date', () => {
    expect(formatDayDate(new Date(2026, 9, 2, 12).toISOString())).toBe('Friday 2 October');
  });

  it('builds ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd']);
  });
});
