// Site navigation: one source for the header, the footer and the active state.
import type { IconName } from './icons';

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

export interface AccountLink {
  id: string;
  label: string;
  href: string;
  icon: IconName;
  /** Which number of /account.json goes with it (src/lib/desk.ts). */
  count?: 'review' | 'nations' | 'returned' | 'requests' | 'nobody';
  /** Nobody waits for it: a quiet number that is not in the red counter. */
  quiet?: boolean;
  /** Only for staff, or only for people with a nation. Without it: for everyone who is logged in. */
  show?: 'staff' | 'own' | 'asked';
}
/** The menu under your username (AccountMenu.astro). */
export const accountNav: { title: string; links: AccountLink[] }[] = [
  {
    title: 'Tasks',
    links: [
      { id: 'review', label: 'Review submissions', href: '/submissions', icon: 'scale-balanced', count: 'review', show: 'staff' },
      { id: 'nations', label: 'Manage nations', href: '/members/manage', icon: 'flag', count: 'nations', show: 'staff' },
      { id: 'returned', label: 'Your submissions', href: '/submissions#an-own', icon: 'paper-plane', count: 'returned' },
      { id: 'asked', label: 'Data requests for your nations', href: '/stats#an-gaps', icon: 'clipboard-list', count: 'requests', quiet: true, show: 'asked' },
    ],
  },
  {
    title: 'Tools',
    links: [
      { id: 'own', label: 'Your country profile', href: '/stats#an-profile', icon: 'pen-to-square', show: 'own' },
      { id: 'send', label: 'Statistics and country profiles', href: '/stats', icon: 'chart-column' },
      { id: 'add', label: 'Add a nation', href: '/members/manage/new', icon: 'user-plus', show: 'staff' },
      { id: 'nobody', label: 'Nations without a focal point', href: '/members/manage?show=nobody', icon: 'user', count: 'nobody', quiet: true, show: 'staff' },
      { id: 'board', label: 'AN task board on the forum', href: 'https://eurth.org/boards/assembled-nations/2', icon: 'list-check', show: 'staff' },
    ],
  },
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
