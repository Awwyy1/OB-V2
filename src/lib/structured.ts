import { site } from './site';

/** Facts for search engines. A fact the owner has not given yet is left out. */
export const companyId = (home: URL) => new URL('/#company', home).href;

/** The company and the name of its website, for the home page. */
export const company = (home: URL) => [
  {
    '@type': 'Organization',
    '@id': companyId(home),
    name: site.name,
    url: home.href,
    logo: new URL('/icon-192.png', home).href,
    description: 'A construction company in London that refurbishes period houses.',
    legalName: site.registeredName,
    telephone: site.phone,
    email: site.email,
    address: site.registeredOffice,
    areaServed: site.areas,
    vatID: site.vatNumber,
    sameAs: site.instagram && [site.instagram],
  },
  { '@type': 'WebSite', name: site.name, url: home.href, inLanguage: 'en-GB', publisher: { '@id': companyId(home) } },
];

/** The way from the home page to this one. */
export const trail = (home: URL, steps: [name: string, path: string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: ([['Home', '/'], ...steps] as [string, string][]).map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: new URL(path, home).href })),
});
