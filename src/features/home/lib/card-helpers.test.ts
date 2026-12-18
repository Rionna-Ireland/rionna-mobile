import { isNewItem, pickInsideTrackItems, slotsRemaining } from './card-helpers';

const now = new Date(2026, 9, 2, 9, 0);
const DAY = 24 * 60 * 60 * 1000;

describe('isNewItem', () => {
  it('is new within 7 days', () => {
    expect(isNewItem(new Date(now.getTime() - 6 * DAY).toISOString(), now)).toBe(true);
    expect(isNewItem(new Date(now.getTime() - 8 * DAY).toISOString(), now)).toBe(false);
  });

  it('is not new without a valid date', () => {
    expect(isNewItem(null, now)).toBe(false);
    expect(isNewItem('nope', now)).toBe(false);
  });
});

describe('pickInsideTrackItems', () => {
  const item = (id: string) => ({ id }) as never;
  const data = (latest: string[], pinned: string[]) => ({ ok: true, configured: true, latest: latest.map(item), pinned: pinned.map(item) });
  const ids = (d: ReturnType<typeof data> | undefined) => pickInsideTrackItems(d).map(x => x.id);

  it('is empty without data or articles', () => {
    expect(ids(undefined)).toEqual([]);
    expect(ids(data([], []))).toEqual([]);
  });

  it('starts with the same article the single teaser used', () => {
    expect(ids(data(['a'], ['b']))[0]).toBe('a');
    expect(ids(data([], ['b']))[0]).toBe('b');
  });

  it('tops up latest from pinned, de-duplicated by id', () => {
    expect(ids(data(['a', 'b'], ['b', 'c']))).toEqual(['a', 'b', 'c']);
  });

  it('caps at 5', () => {
    expect(ids(data(['a', 'b', 'c', 'd', 'e', 'f'], ['g']))).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(ids(data(['a', 'b', 'c'], ['d', 'e', 'f']))).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
});
describe('slotsRemaining', () => {
  const rsvp = { going: false, status: null, disabled: false, full: false };

  it('shows remaining over limit when a limit is set', () => {
    expect(slotsRemaining({ ...rsvp, count: 8, limit: 20 })).toBe('12/20 slots remaining');
    expect(slotsRemaining({ ...rsvp, count: 25, limit: 20 })).toBe('0/20 slots remaining');
  });

  it('is hidden without a limit', () => {
    expect(slotsRemaining({ ...rsvp, count: 8, limit: null })).toBeNull();
  });
});
