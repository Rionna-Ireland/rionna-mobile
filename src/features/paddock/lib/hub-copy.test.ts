import { charitySubtitle, offersSubtitle } from '@/features/paddock/lib/hub-copy';

describe('offersSubtitle', () => {
  it('falls back while unknown or empty', () => {
    expect(offersSubtitle(null)).toBe('Restaurants, hotels, lifestyle partners');
    expect(offersSubtitle(0)).toBe('Restaurants, hotels, lifestyle partners');
  });
  it('pluralises', () => {
    expect(offersSubtitle(1)).toBe('1 offer');
    expect(offersSubtitle(3)).toBe('3 offers');
  });
});

describe('charitySubtitle', () => {
  it('falls back without a charity', () => {
    expect(charitySubtitle(null)).toBe('Total donated, voting and impact stories');
    expect(charitySubtitle(undefined)).toBe('Total donated, voting and impact stories');
  });
  it('names the partners together when several are current', () => {
    const charities = [{ name: 'A', url: null }, { name: 'B', url: null }];
    expect(charitySubtitle({ totalCents: 2_450_000, pollId: null, charities })).toBe('€24,500 raised for our charity partners');
    expect(charitySubtitle({ totalCents: 2_450_000, pollId: null, charities: [charities[0]] })).toBe('€24,500 raised to date');
  });
  it('adds the vote clause only with a poll', () => {
    expect(charitySubtitle({ totalCents: 2_450_000, pollId: 'p1' })).toBe('€24,500 raised to date. Vote on what’s next');
    expect(charitySubtitle({ totalCents: 2_450_000, pollId: null })).toBe('€24,500 raised to date');
  });
});
