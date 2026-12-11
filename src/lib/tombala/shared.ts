export const STAGES = ['1. Çinko!', '2. Çinko!', 'Tombala!'] as const;
export const AVATARS = [
  { name: 'Çam', coat: '#2b856b', hat: '#d74754', skin: '#f4b47e' },
  { name: 'Kutup', coat: '#5269a6', hat: '#91d3ec', skin: '#b97054' },
  { name: 'Tarçın', coat: '#a95344', hat: '#e8af4d', skin: '#e7a571' },
  { name: 'Gece', coat: '#765077', hat: '#b39ad4', skin: '#8e523e' },
  { name: 'Kardelen', coat: '#3f7581', hat: '#f0dc83', skin: '#f0c398' },
  { name: 'Kızılcık', coat: '#ad4668', hat: '#ea97a8', skin: '#ad6f50' },
] as const;

export const EMOJIS = [
  { key: '❤️', label: 'Kalp', pixels: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], color: '#e84f65' },
  { key: '⭐', label: 'Yıldız', pixels: ['...#...', '...#...', '#######', '.#####.', '..###..', '..#.#..'], color: '#f7b93f' },
  { key: '🎉', label: 'Kutlama', pixels: ['..#...#', '#...#..', '...#..#', '..##...', '.####..', '###....', '##.....'], color: '#e27a52' },
  { key: '❄️', label: 'Kar tanesi', pixels: ['#..#..#', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '#..#..#'], color: '#61bce7' },
] as const;

export interface Winner { id: string; name: string; avatar: number }
export interface Card { id: number; rows: number[][] }
export interface RoomView {
  code: string;
  revision: number;
  round: number;
  assisted: boolean;
  phase: 'lobby' | 'playing' | 'results';
  hostId: string;
  hostOnline: boolean;
  players: Array<Winner & { online: boolean; ready: boolean; hasCard: boolean }>;
  me: string;
  card: Card | null;
  marks: number[];
  pool: Card[] | null;
  drawn: number[];
  winners: [Winner[], Winner[], Winner[]];
  events: Array<{ id: number; at: number; player: Winner; label: string }>;
  eventId: number;
}
