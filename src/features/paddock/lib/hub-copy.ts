import type { Charity } from '@/features/paddock/types';

import { hasSeveralCharities } from '@/features/paddock/lib/current-charities';
import { formatEuro } from '@/features/paddock/lib/format-euro';
import { translate } from '@/lib/i18n';

/** "N offers" once the count is known and non-zero, else the static line. */
export function offersSubtitle(count: number | null): string {
  if (count === null || count === 0)
    return translate('paddock.hub.benefitsFallback');
  return count === 1 ? translate('paddock.hub.oneOffer') : translate('paddock.hub.manyOffers', { count });
}

/** "€X raised to date." plus the vote clause only when a poll is linked. */
export function charitySubtitle(charity: Pick<Charity, 'totalCents' | 'pollId'> & Pick<Partial<Charity>, 'charities'> | null | undefined): string {
  if (!charity)
    return translate('paddock.hub.charityFallback');
  const amount = formatEuro(charity.totalCents);
  const raised = hasSeveralCharities(charity)
    ? translate('paddock.hub.raisedPartners', { amount })
    : translate('paddock.hub.raised', { amount });
  return charity.pollId ? translate('paddock.hub.raisedVote', { raised }) : raised;
}
