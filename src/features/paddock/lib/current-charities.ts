import type { Charity, CurrentCharity } from '@/features/paddock/types';

import { translate } from '@/lib/i18n';

/** S13-15 `charities[]` when present, else the single active charity. Skips malformed entries from old caches. */
export function currentCharities(charity: Charity): CurrentCharity[] {
  const list = validCharities(charity);
  if (list.length > 0)
    return list;
  return [{ name: charity.charityName, url: charity.websiteUrl, description: charity.description, logoUrl: charity.logoUrl }];
}

function validCharities(charity: Pick<Charity, 'charities'>): CurrentCharity[] {
  return Array.isArray(charity.charities)
    ? charity.charities.filter(c => c && typeof c.name === 'string' && c.name !== '')
    : [];
}

export function hasSeveralCharities(charity: Pick<Charity, 'charities'>): boolean {
  return validCharities(charity).length > 1;
}

/** The charity's name, or "our charity partners" when there are several. */
export function charityPartnerName(charity: Pick<Charity, 'charities' | 'charityName'>): string {
  return hasSeveralCharities(charity) ? translate('paddock.charity.partnersName') : charity.charityName;
}
