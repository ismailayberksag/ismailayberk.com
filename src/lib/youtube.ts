// Reads the channel's public YouTube RSS feed (no API key needed) and returns the latest long-form videos.

export const YOUTUBE_CHANNEL_ID = 'UCW-1OA9BxX-Nv-gVG-InoNA';
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${YOUTUBE_CHANNEL_ID}`;

export type Video = {
  id: string;
  title: string;
  url: string;
  thumb: string;
  published: string; // ISO date
};

const decode = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

export function parseFeed(xml: string, limit = 3): Video[] {
  const videos: Video[] = [];
  for (const [, entry] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const url = entry.match(/<link rel="alternate" href="([^"]+)"/)?.[1] ?? '';
    if (url.includes('/shorts/')) continue; // long-form videos only
    const id = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1];
    const title = entry.match(/<title>([^<]*)<\/title>/)?.[1];
    const published = entry.match(/<published>([^<]+)<\/published>/)?.[1];
    if (!id || !title || !published) continue;
    videos.push({
      id,
      title: decode(title),
      url: `https://www.youtube.com/watch?v=${id}`,
      thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      published,
    });
    if (videos.length >= limit) break;
  }
  return videos;
}

/** Fetches the latest videos; returns [] on any failure so the page never breaks. */
export async function getLatestVideos(limit = 3): Promise<Video[]> {
  try {
    const res = await fetch(FEED_URL, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    return parseFeed(await res.text(), limit);
  } catch {
    return [];
  }
}
