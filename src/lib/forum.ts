// Latest topics from the Assembled Nations category on the Eurth forum (Discourse), for the News page.
// Read from the public category JSON on each request; the edge caches the answer for five minutes.

export const FORUM_CATEGORY_PATH = 'c/diplomacy/assembled-nations/75';
export const FORUM_LIMIT = 50;
const CACHE_SECONDS = 300;
const TIMEOUT_MS = 4000;

export interface ForumTopic {
  id: number;
  title: string;
  url: string;
  started: string; // ISO
  lastPost: string; // ISO
  replies: number;
  closed: boolean;
}

interface DiscourseTopic {
  id: number;
  title: string;
  slug: string;
  posts_count: number;
  created_at: string;
  last_posted_at: string | null;
  bumped_at: string;
  pinned: boolean;
  closed: boolean;
  visible: boolean;
}

export const forumCategoryUrl = (baseUrl: string) => `${baseUrl.replace(/\/$/, '')}/${FORUM_CATEGORY_PATH}`;

/** The most recently active topics, newest first. Returns null when the forum cannot be reached. */
export async function getForumTopics(baseUrl: string, limit = FORUM_LIMIT): Promise<ForumTopic[] | null> {
  const base = baseUrl.replace(/\/$/, '');
  try {
    const res = await fetch(`${base}/${FORUM_CATEGORY_PATH}/l/latest.json?per_page=${limit}`, {
      headers: { Accept: 'application/json', 'User-Agent': 'an.eurth.org news feed' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cf: { cacheTtl: CACHE_SECONDS, cacheEverything: true },
    } as RequestInit);
    if (!res.ok) return null;
    const data = (await res.json()) as { topic_list?: { topics?: DiscourseTopic[] } };
    const topics = data.topic_list?.topics ?? [];
    return topics
      // Leave out the pinned "About the … category" topic and anything hidden.
      .filter((t) => t.visible && !(t.pinned && t.title.startsWith('About the ')))
      .slice(0, limit)
      .map((t) => ({
        id: t.id,
        title: t.title,
        url: `${base}/t/${t.slug}/${t.id}`,
        started: t.created_at,
        lastPost: t.last_posted_at ?? t.bumped_at,
        replies: Math.max(0, t.posts_count - 1),
        closed: t.closed,
      }));
  } catch {
    return null;
  }
}
