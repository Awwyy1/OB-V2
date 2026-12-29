import facts from '../content/site.json';

const filled = Object.fromEntries(Object.entries(facts as Record<string, string | null>).map(([key, value]) => [key, value?.trim() || undefined]));

/** Everything here comes from the owner. A missing fact is left out of the page. */
export const site = {
  name: filled.name ?? 'OB Solutions',
  phone: filled.phone,
  email: filled.email,
  areas: filled.areas,
  instagram: filled.instagram,
  registeredName: filled.registeredName,
  companyNumber: filled.companyNumber,
  registeredOffice: filled.registeredOffice,
  vatNumber: filled.vatNumber,
};

export const telephone = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;
