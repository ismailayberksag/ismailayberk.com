export const STAGES = ['1. Çinko!', '2. Çinko!', 'Tombala!'] as const;
export const CARD_COLORS = [
  { id: 'ruby', label: 'Yakut', ink: '#942c46' },
  { id: 'amber', label: 'Kehribar', ink: '#874420' },
  { id: 'gold', label: 'Altın', ink: '#73520f' },
  { id: 'pine', label: 'Çam', ink: '#286652' },
  { id: 'teal', label: 'Turkuaz', ink: '#21646e' },
  { id: 'blue', label: 'Lacivert', ink: '#354d8d' },
  { id: 'plum', label: 'Mor', ink: '#654388' },
  { id: 'rose', label: 'Gül', ink: '#92345e' },
] as const;
export type CardColor = (typeof CARD_COLORS)[number]['id'];

export const AVATARS = [
  { name: 'Çam', coat: '#2b856b', hat: '#d74754', skin: '#f4b47e' },
  { name: 'Kutup', coat: '#5269a6', hat: '#91d3ec', skin: '#b97054' },
  { name: 'Tarçın', coat: '#a95344', hat: '#e8af4d', skin: '#e7a571' },
  { name: 'Gece', coat: '#765077', hat: '#b39ad4', skin: '#8e523e' },
  { name: 'Kardelen', coat: '#3f7581', hat: '#f0dc83', skin: '#f0c398' },
  { name: 'Kızılcık', coat: '#ad4668', hat: '#ea97a8', skin: '#ad6f50' },
] as const;

export const REACTION_LIMIT = 5;
export const REACTION_WINDOW = 5_000;
export const EMOJIS = [
  { key: '❤️', label: 'Kalp' },
  { key: '😂', label: 'Kahkaha' },
  { key: '👍', label: 'Beğendim' },
  { key: '🎉', label: 'Kutlama' },
  { key: '🔥', label: 'Ateş' },
  { key: '👏', label: 'Alkış' },
  { key: '😍', label: 'Bayıldım' },
  { key: '😮', label: 'Şaşırdım' },
  { key: '😢', label: 'Üzüldüm' },
  { key: '🤣', label: 'Gülmekten kırıldım' },
] as const;

export interface Winner { id: string; name: string; avatar: number }
export interface Card { id: number; rows: number[][] }
export interface RoomView {
  code: string;
  revision: number;
  round: number;
  teamName: string;
  phase: 'lobby' | 'playing' | 'results';
  hostId: string;
  hostOnline: boolean;
  players: Array<Winner & { online: boolean; ready: boolean; hasCard: boolean }>;
  me: string;
  card: Card | null;
  marks: number[];
  cardColor: CardColor | null;
  claims: number[];
  pool: Card[] | null;
  drawn: number[];
  winners: [Winner[], Winner[], Winner[]];
  events: Array<{ id: number; at: number; player: Winner; label: string; kind?: 'ready' | 'claim' }>;
  eventId: number;
  reactionWaitMs: number;
}
