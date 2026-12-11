import type { APIRoute } from 'astro';
import { applyAction, codeFor, createRoom, digest, expires, GameError, view, type Room } from '../../lib/tombala/rules';
import { memoryStore, redisStore, updateRoom } from '../../lib/tombala/store';

export const prerender = false;
const developmentStore = import.meta.env.DEV ? memoryStore() : null;

function getStore() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL
    ?? import.meta.env.KV_REST_API_URL ?? import.meta.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN
    ?? import.meta.env.KV_REST_API_TOKEN ?? import.meta.env.UPSTASH_REDIS_REST_TOKEN;
  const namespace = process.env.TOMBALA_REDIS_NAMESPACE ?? import.meta.env.TOMBALA_REDIS_NAMESPACE
    ?? process.env.VERCEL_ENV ?? (import.meta.env.DEV ? 'development' : 'production');
  if (url && token) return redisStore(url, token, namespace);
  if (developmentStore && !url && !token) return developmentStore;
  throw new GameError('Çevrimiçi oda hizmeti henüz yapılandırılmadı.', 503);
}

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' },
});

export const POST: APIRoute = async ({ request }) => {
  try {
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin && request.headers.get('sec-fetch-site') !== 'same-origin') {
      throw new GameError('Geçersiz istek kaynağı.', 403);
    }
    if (!request.headers.get('content-type')?.startsWith('application/json')) throw new GameError('Geçersiz istek.', 415);
    const length = 2048;
    const reader = request.body?.getReader();
    if (!reader) throw new GameError('İstek boş.', 400);
    const decoder = new TextDecoder();
    let raw = '';
    let bytes = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > length) {
        await reader.cancel();
        throw new GameError('İstek çok büyük.', 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    let input: Record<string, unknown>;
    try { input = JSON.parse(raw + decoder.decode()); } catch { throw new GameError('Geçersiz istek.', 400); }
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new GameError('Geçersiz istek.', 400);
    const session = request.headers.get('authorization') ?? '';
    if (!/^Bearer [a-f0-9]{64}$/.test(session)) throw new GameError('Geçersiz oturum.', 401);
    const token = session.slice(7);
    const credential = digest(token);
    const create = input.action === 'create';
    const code = create ? codeFor(token) : String(input.code ?? '').toUpperCase();
    if (!/^[A-F0-9]{8}$/.test(code)) throw new GameError('8 karakterli oda kodunu yaz.', 400);

    return await updateRoom(getStore(), code, (previous, now) => {
      let room: Room;
      if (!previous || now >= expires(previous)) {
        if (!create) throw new GameError('Oda bulunamadı veya süresi doldu.', 404);
        room = createRoom(code, credential, input, now);
      } else {
        room = previous;
        if (create && !room.players.some(p => p.credential === credential)) {
          throw new GameError('Oda kodu çakıştı. Yeniden oda kur.', 409);
        }
      }
      const { player, changed } = applyAction(room, credential, input, now);
      if (changed) room.revision++;
      return { save: room !== previous || changed ? room : undefined,
        result: json(view(room, player, now, input.pool === true)) };
    });
  } catch (error) {
    if (error instanceof GameError) return json({ error: error.message }, error.status);
    console.error('Tombala room request failed', error instanceof Error ? error.name : 'Unknown error');
    return json({ error: 'Odaya şu anda ulaşılamıyor. Tekrar dene.' }, 503);
  }
};
