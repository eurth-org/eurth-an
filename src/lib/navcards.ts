// One source for every page card (NavCard): image, alt text, title and text per page.
// Change an image or a text here and every page that uses <NavCard> follows.
import type { ImageMetadata } from 'astro';
import organs from '../assets/images/card-organs.jpg';
import members from '../assets/images/card-members.jpg';
import agencies from '../assets/images/card-agencies.jpg';
import missions from '../assets/images/card-missions.jpg';
import resolutions from '../assets/images/card-resolutions.jpg';
import stats from '../assets/images/card-stats.jpg';
import charter from '../assets/images/card-charter.jpg';
import news from '../assets/images/card-news.jpg';

export type NavCardPage = 'organs' | 'members' | 'agencies' | 'missions' | 'resolutions' | 'stats' | 'charter' | 'news';

export interface NavCardData {
  href: string;
  title: string;
  img: ImageMetadata;
  alt: string;
  text: string;
}

export const navCards: Record<NavCardPage, NavCardData> = {
  organs: {
    href: '/organs',
    title: 'Organs',
    img: organs,
    alt: 'A semicircular assembly chamber with rows of desks',
    text: 'The Assembled Council, the Security Council, the International Tribunal Court and the Secretariat.',
  },
  members: {
    href: '/members',
    title: 'Member states',
    img: members,
    alt: 'A long row of national flags on flagpoles',
    text: 'Who belongs to the Assembled Nations, and how membership works.',
  },
  agencies: {
    href: '/agencies',
    title: 'Agencies',
    img: agencies,
    alt: 'Two volunteers carrying boxes of food aid',
    text: 'Programmes, funds and specialised agencies, from ANICEF to the Wurld Health Organisation.',
  },
  missions: {
    href: '/missions',
    title: 'Peacekeeping missions',
    img: missions,
    alt: 'Helicopters flying over green farmland',
    text: 'The Peace Legion and its missions, from Gotneska in 1979 to Velaheria today.',
  },
  resolutions: {
    href: '/resolutions',
    title: 'Resolutions',
    img: resolutions,
    alt: 'Delegates raising their hands to vote in a meeting',
    text: 'Recent resolutions of the Assembled Council and the Security Council.',
  },
  stats: {
    href: '/stats',
    title: 'Statistics',
    img: stats,
    alt: 'Printed bar and line charts on a desk',
    text: 'Population, land area and economic output of every member, with a map and open data.',
  },
  charter: {
    href: '/charter',
    title: 'Charter',
    img: charter,
    alt: 'A hand signing a document with a fountain pen',
    text: 'The Treaty of Deva of 1957: the founding rules of the Assembled Nations.',
  },
  news: {
    href: '/news',
    title: 'News',
    img: news,
    alt: 'A stack of folded newspapers',
    text: 'The latest updates from the AN, including new figures as soon as members report them.',
  },
};
