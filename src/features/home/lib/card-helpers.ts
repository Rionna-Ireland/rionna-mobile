import type { ClubEventRsvp } from '@/features/events/types';
import type { InsideTrackResult, MemberFeedItem } from '@/features/member-content/types';

const NEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/** "NEW" shows when the piece was created within the last 7 days. */
export function isNewItem(createdAt: string | null, now: Date): boolean {
  if (!createdAt)
    return false;
  const t = new Date(createdAt).getTime();
  if (Number.isNaN(t))
    return false;
  const age = now.getTime() - t;
  return age >= 0 && age <= NEW_WINDOW_MS;
}

export const INSIDE_TRACK_MAX = 5;

/** Latest first, topped up from pinned (by id), capped at 5. The first item is the old single teaser. */
export function pickInsideTrackItems(data: InsideTrackResult | undefined): MemberFeedItem[] {
  if (!data)
    return [];
  const seen = new Set<string>();
  return [...data.latest, ...data.pinned]
    .filter(x => !seen.has(x.id) && seen.add(x.id))
    .slice(0, INSIDE_TRACK_MAX);
}

/** "12/20 slots remaining", only when the event has an RSVP limit. */
export function slotsRemaining(rsvp: ClubEventRsvp): string | null {
  if (rsvp.limit === null || rsvp.limit <= 0)
    return null;
  const left = Math.max(0, rsvp.limit - rsvp.count);
  return `${left}/${rsvp.limit} slots remaining`;
}
