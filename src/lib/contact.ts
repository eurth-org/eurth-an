// Contact form: validation, anti-spam checks and the text of the card.
// Each message becomes a topic in the private AN tasks category on eurth.org, tagged "an-received"
// and unassigned, so it shows up as a card in the Received column of the Assembled Nations board.

import { md, quote, utcStamp } from './discourse';

export const TOPICS = ['General question', 'Statistics and data', 'Press', 'Membership'] as const;
export const MAX_WORDS = 300;
const MAX_CHARS = 4000;
const MIN_SECONDS = 3; // a human needs at least this long to fill the form

export interface ContactInput {
  name: string;
  email: string;
  topic: string;
  message: string;
}

export const countWords = (s: string) => (s.trim().match(/\S+/g) ?? []).length;

/** Read and check the posted form. Returns the clean values, or a message for the sender. */
export function parseContactForm(form: FormData, now = Date.now()):
  | { ok: true; value: ContactInput; spam: boolean }
  | { ok: false; error: string; value: ContactInput } {
  const get = (k: string) => String(form.get(k) ?? '').trim();
  const value: ContactInput = {
    name: get('name').slice(0, 100),
    email: get('email').slice(0, 200),
    topic: get('topic'),
    message: get('message').slice(0, MAX_CHARS + 1),
  };

  // Spam traps: a hidden field people never fill, and a minimum time on the page.
  const started = Number(get('t'));
  const spam = get('website') !== '' || !Number.isFinite(started) || now - started < MIN_SECONDS * 1000;

  if (!value.name) return { ok: false, error: 'Please enter your name or nation.', value };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) return { ok: false, error: 'Please enter a valid email address.', value };
  if (!(TOPICS as readonly string[]).includes(value.topic)) return { ok: false, error: 'Please choose a topic.', value };
  if (!value.message) return { ok: false, error: 'Please write a message.', value };
  if (countWords(value.message) > MAX_WORDS || value.message.length > MAX_CHARS) {
    return { ok: false, error: `Your message is too long. Shorten it to ${MAX_WORDS} words or fewer.`, value };
  }
  return { ok: true, value, spam };
}

export function buildTopic(v: ContactInput, now = new Date()) {
  const title = `Contact form: ${v.topic} from ${v.name}`.slice(0, 200) + ` (${utcStamp(now)})`;
  const raw = [
    `**From:** ${md(v.name)}`,
    `**Email:** ${md(v.email)}`,
    `**Topic:** ${md(v.topic)}`,
    `**Sent:** ${utcStamp(now)} via the contact form on an.eurth.org`,
    '',
    quote(v.message),
    '',
    '---',
    'Created automatically by an.eurth.org. The sender cannot see this topic: reply to them by email.',
  ].join('\n');
  return { title, raw };
}
