import { createHash, randomInt, randomUUID } from 'node:crypto';
import { EMOJIS, STAGES, AVATARS, CARD_COLORS, REACTION_LIMIT, REACTION_WINDOW, type RoomView, type Winner, type CardColor } from './shared.ts';

export const LEASE = 9_000;
export const TRANSFER_AFTER = 30_000;
export const EMPTY_TTL = 900_000;
export const HEARTBEAT = 4_000;
const LIMIT = 20;
const STONES = Array.from({ length: 90 }, (_, i) => i + 1);

export class GameError extends Error {
  readonly status: number;

  constructor(message: string, status = 409) {
    super(message);
    this.status = status;
  }
}

export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export const codeFor = (token: string) => digest('tombala-room:' + token).slice(0, 8).toUpperCase();

export function shuffle<T>(values: readonly T[]) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function makeCards() {
  const cards = [];
  const signatures = new Set<string>();
  while (cards.length < 40) {
    const columns = Array.from({ length: 9 }, (_, col) => shuffle(STONES.filter(n =>
      Math.min(8, Math.floor(n / 10)) === col)));
    const mask = Array.from({ length: 3 }, () => shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 5));
    if (columns.some((_, col) => mask.every(row => !row.includes(col)))) continue;
    const rows = mask.map(() => Array<number>(9).fill(0));
    columns.forEach((numbers, col) => {
      const occupants = mask.flatMap((row, i) => row.includes(col) ? [i] : []);
      numbers.slice(0, occupants.length).sort((a, b) => a - b)
        .forEach((number, i) => { rows[occupants[i]][col] = number; });
    });
    const signature = rows.flat().filter(Boolean).sort((a, b) => a - b).join(',');
    if (signatures.has(signature)) continue;
    signatures.add(signature);
    cards.push({ id: cards.length + 1, rows });
  }
  return cards;
}

export interface Player extends Winner {
  credential: string;
  seen: number;
  ready: boolean;
  cardId: number | null;
  cardColor?: CardColor | null;
  marks: number[];
  reactionTimes?: number[];
}

export interface Room {
  code: string;
  revision: number;
  round: number;
  teamName?: string;
  phase: RoomView['phase'];
  hostId: string;
  players: Player[];
  cards: ReturnType<typeof makeCards>;
  drawn: number[];
  drawnAt: number;
  winners: RoomView['winners'];
  events: RoomView['events'];
  eventId: number;
}

export function alive(player: Player, now: number) { return now < player.seen + LEASE; }
export function expires(room: Room) {
  return Math.max(...room.players.map(p => p.seen)) + LEASE + EMPTY_TTL;
}
const identity = ({ id, name, avatar }: Player): Winner => ({ id, name, avatar });

function newPlayer(credential: string, input: Record<string, unknown>, now: number): Player {
  const name = typeof input.name === 'string' ? input.name.trim().replace(/\s+/g, ' ') : '';
  if (!name || [...name].length > 20 || /[\p{C}]/u.test(name)) throw new GameError('1–20 karakterlik bir takma ad yaz.', 400);
  const avatar = AVATARS.find((_, index) => index === input.avatar);
  if (!avatar) throw new GameError('Bir avatar seç.', 400);
  return { id: randomUUID(), credential, name, avatar: Number(input.avatar), seen: now,
    ready: false, cardId: null, cardColor: null, marks: [] };
}

export function createRoom(code: string, credential: string, input: Record<string, unknown>, now: number): Room {
  const player = newPlayer(credential, input, now);
  return { code, revision: 1, round: 1, phase: 'lobby', hostId: player.id,
    players: [player], cards: makeCards(), drawn: [], drawnAt: 0, winners: [[], [], []], events: [], eventId: 0 };
}

function emit(room: Room, player: Winner, label: string, now: number, kind?: RoomView['events'][number]['kind']) {
  room.events = room.events.filter(e => e.at > now - 45_000).slice(-119);
  room.events.push({ player, label, at: now, id: ++room.eventId, ...(kind ? { kind } : {}) });
}

function draw(room: Room, now: number) {
  const available = STONES.filter(stone => !room.drawn.includes(stone));
  room.drawn.push(available[randomInt(available.length)]);
  room.drawnAt = now;
}

function claimableStages(room: Room, player: Player) {
  if (room.phase !== 'playing') return [];
  const card = room.cards.find(c => c.id === player.cardId);
  if (!card) return [];
  const marks = new Set(player.marks);
  const completedRows = card.rows.filter(row => row.every(number => number === 0 || marks.has(number))).length;
  return room.winners.flatMap((winners, stage) => !winners.length && completedRows > stage ? [stage] : []);
}

export function applyAction(room: Room, credential: string, input: Record<string, unknown>, now: number) {
  const action = input.action;
  let player = room.players.find(p => p.credential === credential);
  let changed = false;
  const host = room.players.find(p => p.id === room.hostId)!;
  if (now >= host.seen + LEASE + TRANSFER_AFTER) {
    // Array order preserves the original join order across reconnects.
    const successor = room.players.find(p => p.id !== host.id &&
      (alive(p, now) || p === player));
    if (successor) { room.hostId = successor.id; changed = true; }
  }
  if (!player && action === 'join') {
    if (room.players.length >= LIMIT) {
      const stale = room.players.findIndex(p => p.id !== room.hostId &&
        now >= p.seen + LEASE + EMPTY_TTL && (room.phase !== 'playing' || p.cardId === null));
      if (stale < 0) throw new GameError('Oda dolu. En fazla 20 kişi katılabilir.');
      room.players.splice(stale, 1);
    }
    player = newPlayer(credential, input, now);
    room.players.push(player);
    changed = true;
  }
  if (!player) throw new GameError('Bu odadaki oturum bulunamadı.', 401);
  if (now - player.seen >= HEARTBEAT) {
    player.seen = now;
    changed = true;
  }
  if (action === 'sync' || action === 'join' || action === 'create') return { player, changed };
  if (input.round !== room.round) throw new GameError('Tur değişti. Birazdan oda güncellenecek.');

  if (['start', 'draw', 'transfer', 'next'].includes(String(action)) && player.id !== room.hostId) {
    throw new GameError('Bu işlem moderatöre ait.', 403);
  }

  switch (action) {
    case 'card': {
      if (room.phase !== 'lobby') throw new GameError('Kartlar tur başlayınca sabitlenir.');
      const available = room.cards.filter(c => !room.players.some(p => p.cardId === c.id));
      const card = input.cardId === null && available.length
        ? available[randomInt(available.length)]
        : available.find(c => c.id === input.cardId);
      if (!card) throw new GameError('Bu kart artık boş değil. Başka bir kart seç.');
      player.cardId = card.id;
      player.cardColor = null;
      player.ready = false;
      break;
    }
    case 'color': {
      if (room.phase !== 'lobby' || !player.cardId) throw new GameError('Önce bir kart seç.');
      const color = CARD_COLORS.find(option => option.id === input.color);
      if (!color) throw new GameError('Bir kart rengi seç.', 400);
      if (player.cardColor === color.id) return { player, changed };
      player.cardColor = color.id;
      player.ready = false;
      break;
    }
    case 'ready':
      if (room.phase !== 'lobby' || !player.cardId || typeof input.ready !== 'boolean') throw new GameError('Önce bir kart seç.');
      if (input.ready && !player.cardColor) throw new GameError('Önce kartının rengini seç.');
      if (player.ready === input.ready) return { player, changed };
      player.ready = input.ready;
      if (player.ready) emit(room, identity(player), 'Hazır', now, 'ready');
      break;
    case 'start': {
      const present = room.players.filter(p => alive(p, now));
      if (room.phase !== 'lobby' || !present.every(p => p.ready && p.cardId && p.cardColor)) throw new GameError('Bağlı herkes kartını ve rengini seçip hazır olmalı.');
      const teamName = typeof input.teamName === 'string' ? input.teamName.trim().replace(/\s+/g, ' ') : '';
      if (!teamName || [...teamName].length > 32 || /[\p{C}]/u.test(teamName)) {
        throw new GameError('1-32 karakterlik bir ekip adı yaz.', 400);
      }
      room.teamName = teamName;
      for (const p of room.players) {
        if (!present.includes(p)) { p.cardId = null; p.cardColor = null; p.ready = false; }
      }
      room.phase = 'playing';
      break;
    }
    case 'draw':
      if (input.expected !== room.drawn.length) return { player, changed };
      if (room.phase !== 'playing') throw new GameError('Şu anda taş çekilemez.');
      if (room.drawn.length === STONES.length) return { player, changed };
      if (room.drawn.length && now - room.drawnAt < 550) return { player, changed };
      draw(room, now);
      break;
    case 'mark': {
      const number = Number(input.number);
      const card = room.cards.find(c => c.id === player.cardId);
      if (room.phase !== 'playing' || !room.drawn.includes(number)
        || !card?.rows.some(row => row.includes(number))) throw new GameError('Bu sayı kapatılamaz.');
      if (player.marks.includes(number)) return { player, changed };
      player.marks.push(number);
      break;
    }
    case 'claim': {
      const stage = input.stage;
      if (typeof stage !== 'number' || !Number.isInteger(stage) || stage < 0 || stage >= STAGES.length) {
        throw new GameError('Geçerli bir ilan seç.', 400);
      }
      const winners = room.winners[stage];
      if (winners.some(winner => winner.id === player.id)) return { player, changed };
      if (winners.length) throw new GameError('Bu ilanı başka bir oyuncu senden önce yaptı.');
      if (!claimableStages(room, player).includes(stage)) throw new GameError('Bu ilanı şu anda yapamazsın.');
      const winner = identity(player);
      winners.push(winner);
      emit(room, winner, STAGES[stage], now, 'claim');
      if (stage === STAGES.length - 1) room.phase = 'results';
      break;
    }
    case 'emoji': {
      const emoji = EMOJIS.find(option => option.key === input.emoji);
      if (!emoji) throw new GameError('Bir tepki seç.', 400);
      const recent = (player.reactionTimes ?? []).filter(at => at > now - REACTION_WINDOW);
      if (recent.length >= REACTION_LIMIT) return { player, changed };
      player.reactionTimes = [...recent, now];
      emit(room, identity(player), emoji.key, now);
      break;
    }
    case 'transfer': {
      const recipient = room.players.find(p => p.id === input.playerId && p.id !== player.id && alive(p, now));
      if (!recipient) throw new GameError('Bağlı bir oyuncu seç.');
      room.hostId = recipient.id;
      break;
    }
    case 'next':
      if (room.phase !== 'results') throw new GameError('Önce tur tamamlanmalı.');
      room.round++;
      room.phase = 'lobby';
      room.cards = makeCards();
      room.drawn = [];
      room.winners = [[], [], []];
      for (const p of room.players) { p.cardId = null; p.cardColor = null; p.ready = false; p.marks = []; }
      break;
    default:
      throw new GameError('Geçersiz işlem.', 400);
  }
  return { player, changed: true };
}

function reactionWait(player: Player, now: number) {
  const earliest = player.reactionTimes?.at(-REACTION_LIMIT);
  return earliest === undefined ? 0 : Math.max(0, earliest + REACTION_WINDOW - now);
}

export function view(room: Room, player: Player, now: number, includePool: boolean): RoomView {
  const card = room.cards.find(c => c.id === player.cardId) ?? null;
  return {
    code: room.code, revision: room.revision, round: room.round, teamName: room.teamName ?? (room.phase === 'lobby' ? '' : 'Tombala Ekibi'), phase: room.phase,
    hostId: room.hostId, hostOnline: room.players.some(p => p.id === room.hostId && alive(p, now)),
    players: room.players.map(p => ({ ...identity(p), online: alive(p, now), ready: p.ready && (room.phase !== 'lobby' || !!p.cardColor), hasCard: p.cardId !== null })),
    me: player.id, card, marks: player.marks, cardColor: player.cardColor ?? null,
    claims: claimableStages(room, player),
    pool: includePool && room.phase === 'lobby' ? room.cards.filter(c => !room.players.some(p => p.cardId === c.id)) : null,
    drawn: room.drawn, winners: room.winners, events: room.events.filter(e => e.at > now - 12_000),
    eventId: room.eventId,
    reactionWaitMs: reactionWait(player, now),
  };
}
