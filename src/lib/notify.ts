// After a review step: move the card on the AN board and tell the submitter on the forum. The decision itself is
// already stored, so a forum that does not answer never undoes it; the reviewer gets a note about what failed.
import { md, moveCard, quote, sendMessage } from './discourse';
import type { Status, Submission } from './review';

function message(s: Submission, status: Exclude<Status, 'pending' | 'recommended'>, note: string, origin: string, gone: boolean) {
  const page = `${origin}/submissions/${s.id}`;
  const nation = md(s.nation);
  const foot = ['', '---', 'Sent automatically by an.eurth.org. Nobody reads replies to this message: post on the forum if you need staff.'];
  if (status === 'approved') {
    return {
      title: `Your figures for ${s.nation} are approved (${s.ref})`,
      raw: [
        `Thank you. ANSO approved your figures for **${nation}**. They are now live on [the country profile](${origin}/stats?nation=${encodeURIComponent(s.nation_id)}#an-profile).`,
        '',
        `[See your submission](${page})`,
        ...foot,
      ].join('\n'),
    };
  }
  if (status === 'returned') {
    return {
      title: `A question about your figures for ${s.nation} (${s.ref})`,
      raw: [
        `ANSO has a question about your figures for **${nation}**:`,
        '',
        quote(note),
        '',
        `Nothing is published yet. [Open your submission](${page}) to correct the figures or the source, and send it again.`,
        ...foot,
      ].join('\n'),
    };
  }
  return {
    title: `Your figures for ${s.nation} were not accepted (${s.ref})`,
    raw: [
      `ANSO did not accept your figures for **${nation}**. The reason:`,
      '',
      quote(note),
      '',
      `${gone ? '' : 'The current figures stay as they are. You can send new figures at any time. '}[See your submission](${page})`,
      ...foot,
    ].join('\n'),
  };
}

export type Failure = 'card' | 'message';
/** Returns what did not work: the card, the message, both or nothing. `gone`: the nation is no longer a Member State. */
export async function announce(env: Cloudflare.Env, s: Submission, status: Exclude<Status, 'pending'>, note: string, origin: string, gone = false): Promise<Failure[]> {
  const jobs: [Failure, Promise<unknown>][] = [];
  if (s.topic_id) jobs.push(['card', moveCard(env, s.topic_id, status)]);
  // Submissions from before login existed have a name but no account to write to.
  if (status !== 'recommended' && s.submitter_id) jobs.push(['message', sendMessage(env, s.submitted_by, message(s, status, note, origin, gone))]);
  const done = await Promise.allSettled(jobs.map(([, p]) => p));
  return done.flatMap((d, i) => {
    if (d.status === 'fulfilled') return [];
    console.error(`${jobs[i][0]} for ${s.ref}:`, d.reason instanceof Error ? d.reason.message : d.reason);
    return [jobs[i][0]];
  });
}
