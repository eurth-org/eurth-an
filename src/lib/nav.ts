// Site navigation: one source for the header, the footer and the active state.

export type PageKey =
  | 'home'
  | 'organs'
  | 'members'
  | 'agencies'
  | 'missions'
  | 'resolutions'
  | 'stats'
  | 'about'
  | 'charter'
  | 'news'
  | 'contact';

export interface NavLink {
  key: PageKey;
  label: string;
  href: string;
}

/** Main nav, on its own row under the logo (UN-style). */
export const mainNav: NavLink[] = [
  { key: 'home', label: 'Home', href: '/' },
  { key: 'organs', label: 'Organs', href: '/organs' },
  { key: 'members', label: 'Member states', href: '/members' },
  { key: 'agencies', label: 'Agencies', href: '/agencies' },
  { key: 'missions', label: 'Peacekeeping', href: '/missions' },
  { key: 'resolutions', label: 'Resolutions', href: '/resolutions' },
  { key: 'stats', label: 'Statistics', href: '/stats' },
];

/** Minor nav, top right of the logo row. */
export const minorNav: NavLink[] = [
  { key: 'about', label: 'About', href: '/about' },
  { key: 'charter', label: 'Charter', href: '/charter' },
  { key: 'news', label: 'News', href: '/news' },
  { key: 'contact', label: 'Contact', href: '/contact' },
];

/** Languages in the header menu. Only Anglish exists for now (multi-language is out of scope). */
export const languages = [
  { name: 'Anglish', available: true },
  { name: 'Cristinese', available: false },
  { name: 'Laimiaic', available: false },
  { name: 'Lysian', available: false },
  { name: 'Oharic', available: false },
  { name: 'Sahrabic', available: false },
];

export interface FooterGroup {
  title: string;
  links: { label: string; href: string }[];
}

export const footerNav: FooterGroup[] = [
  {
    title: 'About',
    links: [
      { label: 'News', href: '/news' },
      { label: 'Charter', href: '/charter' },
      { label: 'Organs', href: '/organs' },
      { label: 'Member states', href: '/members' },
    ],
  },
  {
    title: 'Our work',
    links: [
      { label: 'Agencies', href: '/agencies' },
      { label: 'Peacekeeping missions', href: '/missions' },
      { label: 'Resolutions', href: '/resolutions' },
      { label: 'Statistics and open data', href: '/stats' },
    ],
  },
  {
    title: 'Eurth',
    links: [
      { label: 'eurth.org forum', href: 'https://eurth.org' },
      { label: 'Map of Eurth', href: 'https://eurth.org/map' },
      { label: 'Eurth News Network', href: 'https://news.eurth.org/' },
      { label: 'IIWiki: Assembled Nations', href: 'https://iiwiki.com/w/Assembled_Nations' },
    ],
  },
];
