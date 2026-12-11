import { expires, GameError, type Room } from './rules.ts';

export interface RoomStore {
  read(key: string): Promise<string | null>;
  write(key: string, expected: string | null, room: Room): Promise<boolean>;
}

// Comparing the exact previous value inside Redis serializes changes across Vercel instances.
const compareAndSet = `
local current = redis.call('GET', KEYS[1])
if (not current and ARGV[1] == '') or current == ARGV[1] then
  redis.call('SET', KEYS[1], ARGV[2], 'PX', ARGV[3])
  return 1
end
return 0
`;

export function redisStore(url: string, token: string, namespace: string): RoomStore {
  async function command<T>(args: (string | number)[]) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(3_500),
    });
    const data = await response.json() as { result?: T; error?: string };
    if (!response.ok || data.error || data.result === undefined) throw new Error('Tombala Redis command failed');
    return data.result;
  }
  const key = (code: string) => 'tombala:v1:' + namespace + ':' + code;
  return {
    read: code => command<string | null>(['GET', key(code)]),
    async write(code, expected, room) {
      const ttl = Math.max(1, expires(room) - Date.now());
      return await command<number>(['EVAL', compareAndSet, 1, key(code), expected ?? '', JSON.stringify(room), ttl]) === 1;
    },
  };
}

export function memoryStore(): RoomStore {
  const rooms = new Map<string, { value: string; deadline: number }>();
  let nextCleanup = 0;
  return {
    async read(key) {
      const now = Date.now();
      if (now >= nextCleanup) {
        nextCleanup = now + 60_000;
        for (const [code, record] of rooms) if (now >= record.deadline) rooms.delete(code);
      }
      const record = rooms.get(key);
      return record && now < record.deadline ? record.value : null;
    },
    async write(key, expected, room) {
      const record = rooms.get(key);
      const value = record && Date.now() < record.deadline ? record.value : null;
      if (value !== expected) return false;
      rooms.set(key, { value: JSON.stringify(room), deadline: expires(room) });
      return true;
    },
  };
}

export async function updateRoom<T>(
  store: RoomStore,
  key: string,
  update: (room: Room | null, now: number) => { save?: Room; result: T },
) {
  for (let attempt = 0; attempt < 16; attempt++) {
    const raw = await store.read(key);
    const now = Date.now();
    const previous: Room | null = raw ? JSON.parse(raw) : null;
    const { save, result } = update(previous, now);
    if (!save || await store.write(key, raw, save)) return result;
    await new Promise(resolve => setTimeout(resolve, 4 + Math.random() * (10 + attempt * 5)));
  }
  throw new GameError('Oda meşgul. Birazdan yeniden dene.', 503);
}
