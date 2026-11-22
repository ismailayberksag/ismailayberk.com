import type { APIRoute } from 'astro';
import { getLatestVideos } from '../../lib/youtube';

// Runs on demand as a Vercel function; Vercel's CDN caches the response for 30 minutes.
export const prerender = false;

export const GET: APIRoute = async () => {
  const videos = await getLatestVideos(3);
  return new Response(JSON.stringify({ videos }), {
    status: videos.length ? 200 : 502,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': videos.length
        ? 'public, max-age=0, s-maxage=1800, stale-while-revalidate=86400'
        : 'no-store',
    },
  });
};
