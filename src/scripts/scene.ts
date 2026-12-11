// The hero: a pixel-art workroom drawn on a low-res canvas, scaled up crisply.
// Scrolling zooms the camera into the monitor, which fades into the page below.

import { rect, rng, drawAvatar, pixelCanvas, type Ctx } from './pixel';
import { drawTree } from './winter-art';
import { AVATAR_W, AVATAR_H } from './avatar';

// The avatar is drawn at its own (finer) resolution on top of the room; this is its height in room pixels.
const CHAR_H = 44;
const CHAR_W = Math.round((CHAR_H * AVATAR_W) / AVATAR_H);

const C = {
  wall: '#8a4e34', wallShade: '#7d4630', wains: '#6b3a27', trim: '#b0693f',
  floor: '#4a2c20', plank: '#3c231a',
  frame: '#3a2318', sill: '#b7764a',
  wood: '#b7764a', woodHi: '#d08c58', woodDark: '#8c5432', woodDeep: '#5a3322',
  metal: '#2b2b33', metalHi: '#44444f',
  screen: '#f6efe2', screenBar: '#e4d9c4',
  gold: '#f2c14e', goldDark: '#c99a2e',
  teal: '#2aa198', tealDark: '#1d8079', tealHi: '#3cc0b4',
  far: '#b0563a', near: '#7a3424', light: '#fbd58a',
  cloud: '#f6d2a8', sun: '#fff1c1', sunGlow: '#fde0a0',
  glow: '#fff3c4',
};
const SKY = ['#d9644a', '#e57a4f', '#ec8a52', '#f19c58', '#f4ae60', '#f8c06e', '#fbd58a'];
const CODE = ['#c4572e', '#2f5d62', '#d08c58', '#6b5b8f', '#9b8f80'];

type Box = { x: number; y: number; w: number; h: number };
type HotKey = 'monitor' | 'drone' | 'trophy' | 'printer' | 'tree';

function layout(W: number, H: number) {
  const floorY = H - Math.max(14, Math.round(H * 0.13));
  const cx = Math.round(W / 2);
  const deskY = floorY - 26;
  const shelfY = floorY - 72;
  return {
    W, H, floorY, cx, deskY, shelfY,
    tree: { x: Math.max(1, cx - 103), y: floorY - 67, w: 57, h: 69 },
    win: { x: cx - 94, y: floorY - 88, w: 80, h: 54 },
    desk: { x: cx - 6, y: deskY, w: 68, h: 26 },
    mon: { x: cx + 8, y: deskY - 30, w: 40, h: 27 },
    char: { x: cx - 44, y: floorY + 3 - CHAR_H, w: CHAR_W, h: CHAR_H },
    clock: { x: cx + 12, y: floorY - 82, w: 9, h: 9 },
    shelf: { x: cx + 28, y: shelfY, w: 62, h: 2 },
    trophy: { x: cx + 32, y: shelfY - 9, w: 8, h: 9 },
    drone: { x: cx + 46, y: shelfY - 8, w: 14, h: 8 },
    cabinet: { x: cx + 68, y: floorY - 14, w: 26, h: 14 },
    printer: { x: cx + 70, y: floorY - 36, w: 22, h: 22 },
  };
}
type Layout = ReturnType<typeof layout>;

// ---------- static data ----------
const r = rng(1071);
const FAR: { x: number; w: number; h: number }[] = [];
const NEAR: { x: number; w: number; h: number; lit: number }[] = [];
for (let x = -2; x < 80; ) { const w = 3 + Math.floor(r() * 5); FAR.push({ x, w, h: 10 + Math.floor(r() * 14) }); x += w; }
for (let x = -2; x < 80; ) { const w = 3 + Math.floor(r() * 6); NEAR.push({ x, w, h: 4 + Math.floor(r() * 8), lit: Math.floor(r() * 3) }); x += w; }
const CODE_LINES = Array.from({ length: 24 }, () => {
  const indent = Math.floor(r() * 3);
  const segs: [number, string][] = [];
  let n = 1 + Math.floor(r() * 3);
  while (n--) segs.push([2 + Math.floor(r() * 7), CODE[Math.floor(r() * CODE.length)]]);
  return { indent, segs };
});
const clouds = [
  { x: 4, y: 6, w: 14 }, { x: 34, y: 12, w: 10 }, { x: 58, y: 4, w: 16 }, { x: 22, y: 20, w: 8 },
];

function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    rect(ctx, x0, y0, 1, 1, color);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

// ---------- drawing ----------
function drawRoom(ctx: Ctx, L: Layout) {
  rect(ctx, 0, 0, L.W, L.floorY, C.wall);
  for (let x = (L.cx % 16) - 16; x < L.W; x += 16) rect(ctx, x, 0, 1, L.floorY - 14, C.wallShade);
  rect(ctx, 0, L.floorY - 14, L.W, 14, C.wains);
  rect(ctx, 0, L.floorY - 15, L.W, 2, C.trim);
  rect(ctx, 0, L.floorY, L.W, L.H - L.floorY, C.floor);
  for (let y = L.floorY + 5, i = 0; y < L.H; y += 5, i++) {
    rect(ctx, 0, y, L.W, 1, C.plank);
    for (let x = (i * 11) % 23; x < L.W; x += 23) rect(ctx, x, y - 4, 1, 4, C.plank);
  }
}

function drawWindow(ctx: Ctx, L: Layout, t: number) {
  const { x, y, w, h } = L.win;
  const ix = x + 2, iy = y + 2, iw = w - 4, ih = h - 4, base = iy + ih;
  ctx.save();
  ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();

  SKY.forEach((c, i) => rect(ctx, ix, iy + i * 7, iw, 7, c));
  // sun
  const sx = ix + 60, sy = base - 21;
  for (let dy = -7; dy <= 7; dy++) {
    const hw = Math.round(Math.sqrt(49 - dy * dy));
    rect(ctx, sx - hw, sy + dy, hw * 2, 1, C.sunGlow);
  }
  for (let dy = -5; dy <= 5; dy++) {
    const hw = Math.round(Math.sqrt(25 - dy * dy));
    rect(ctx, sx - hw, sy + dy, hw * 2, 1, C.sun);
  }
  // clouds
  for (const c of clouds) {
    const cxp = ix + ((((c.x + t * 1.5) % (iw + c.w)) + iw + c.w) % (iw + c.w)) - c.w;
    rect(ctx, cxp, iy + c.y, c.w, 2, C.cloud);
    rect(ctx, cxp + 3, iy + c.y - 1, c.w - 6, 1, C.cloud);
  }
  // far skyline
  for (const b of FAR) rect(ctx, ix + b.x, base - b.h, b.w, b.h, C.far);

  // turquoise conical dome (a nod to Konya's skyline)
  const mx = ix + 16;
  rect(ctx, mx, base - 16, 6, 16, C.teal);
  for (let i = 1; i < 6; i += 2) rect(ctx, mx + i, base - 16, 1, 16, C.tealDark);
  rect(ctx, mx - 1, base - 17, 8, 1, C.tealDark);
  for (let i = 0; i < 10; i++) {
    const wd = Math.max(1, 6 - Math.floor((i * 6) / 10));
    rect(ctx, mx + Math.floor((6 - wd) / 2), base - 18 - i, wd, 1, i % 2 ? C.tealHi : C.teal);
  }
  rect(ctx, mx + 2, base - 30, 1, 2, C.gold);

  // near skyline with a domed mosque and two minarets
  for (const b of NEAR) {
    rect(ctx, ix + b.x, base - b.h, b.w, b.h, C.near);
    if (b.lit && b.h > 5) rect(ctx, ix + b.x + 1, base - b.h + 2, 1, 1, C.light);
    if (b.lit === 2 && b.w > 4) rect(ctx, ix + b.x + 3, base - b.h + 4, 1, 1, C.light);
  }
  const dcx = ix + 46;
  rect(ctx, dcx - 7, base - 9, 14, 9, C.near);
  for (let dy = 0; dy < 6; dy++) {
    const hw = Math.round(Math.sqrt(36 - dy * dy));
    rect(ctx, dcx - hw, base - 10 - dy, hw * 2, 1, C.near);
  }
  rect(ctx, dcx, base - 18, 1, 2, C.near);
  for (const m of [dcx - 11, dcx + 9]) {
    rect(ctx, m, base - 24, 2, 24, C.near);
    rect(ctx, m - 1, base - 18, 4, 1, C.near);
    rect(ctx, m, base - 26, 2, 2, C.near);
    rect(ctx, m, base - 27, 1, 1, C.near);
  }
  ctx.restore();

  // frame + mullions + sill
  rect(ctx, x, y, w, 2, C.frame); rect(ctx, x, y + h - 2, w, 2, C.frame);
  rect(ctx, x, y, 2, h, C.frame); rect(ctx, x + w - 2, y, 2, h, C.frame);
  rect(ctx, x + w / 2 - 1, y, 2, h, C.frame);
  rect(ctx, x, y + Math.round(h * 0.42), w, 2, C.frame);
  rect(ctx, x - 3, y + h, w + 6, 3, C.sill);
  rect(ctx, x - 3, y + h, w + 6, 1, C.woodHi);
}

function drawClock(ctx: Ctx, L: Layout) {
  const { x, y } = L.clock;
  const cx = x + 4, cy = y + 4;
  for (let dy = -4; dy <= 4; dy++) {
    const hw = Math.round(Math.sqrt(20 - dy * dy * 0.9));
    rect(ctx, cx - hw, cy + dy, hw * 2 + 1, 1, dy === -4 || dy === 4 ? C.woodDeep : '#efe6d2');
  }
  rect(ctx, cx - 4, cy - 1, 1, 3, C.woodDeep); rect(ctx, cx + 4, cy - 1, 1, 3, C.woodDeep);
  const now = new Date();
  const m = (now.getMinutes() / 60) * Math.PI * 2;
  const h = ((now.getHours() % 12) / 12) * Math.PI * 2 + m / 12;
  line(ctx, cx, cy, cx + Math.sin(m) * 3, cy - Math.cos(m) * 3, C.metal);
  line(ctx, cx, cy, cx + Math.sin(h) * 2, cy - Math.cos(h) * 2, '#c4572e');
}

function drawShelf(ctx: Ctx, L: Layout, t: number) {
  const s = L.shelf;
  rect(ctx, s.x, s.y, s.w, 2, C.woodDeep);
  rect(ctx, s.x, s.y, s.w, 1, C.woodDark);
  rect(ctx, s.x + 4, s.y + 2, 1, 3, C.woodDeep); rect(ctx, s.x + 4, s.y + 4, 3, 1, C.woodDeep);
  rect(ctx, s.x + s.w - 5, s.y + 2, 1, 3, C.woodDeep); rect(ctx, s.x + s.w - 7, s.y + 4, 3, 1, C.woodDeep);

  // trophy
  const tr = L.trophy;
  rect(ctx, tr.x + 1, tr.y, 6, 1, C.gold);
  rect(ctx, tr.x + 2, tr.y + 1, 4, 3, C.gold);
  rect(ctx, tr.x + 2, tr.y + 1, 1, 3, '#ffe08a');
  rect(ctx, tr.x, tr.y + 1, 1, 2, C.goldDark); rect(ctx, tr.x + 7, tr.y + 1, 1, 2, C.goldDark);
  rect(ctx, tr.x + 3, tr.y + 4, 2, 2, C.goldDark);
  rect(ctx, tr.x + 2, tr.y + 6, 4, 1, C.goldDark);
  rect(ctx, tr.x + 1, tr.y + 7, 6, 2, C.woodDeep);

  // drone with spinning props
  const d = L.drone;
  rect(ctx, d.x, d.y + 2, 14, 1, '#55555f');
  rect(ctx, d.x + 4, d.y + 2, 6, 3, C.metal);
  rect(ctx, d.x + 5, d.y + 3, 4, 1, C.metalHi);
  rect(ctx, d.x, d.y + 1, 2, 1, C.metal); rect(ctx, d.x + 12, d.y + 1, 2, 1, C.metal);
  const spin = Math.floor(t * 12) % 2;
  const prop = 'rgba(210,214,220,.85)';
  if (spin) { rect(ctx, d.x - 2, d.y, 6, 1, prop); rect(ctx, d.x + 10, d.y, 6, 1, prop); }
  else { rect(ctx, d.x - 1, d.y, 4, 1, prop); rect(ctx, d.x + 11, d.y, 4, 1, prop); }
  rect(ctx, d.x + 4, d.y + 5, 1, 3, C.metal); rect(ctx, d.x + 9, d.y + 5, 1, 3, C.metal);
  rect(ctx, d.x + 7, d.y + 4, 1, 1, Math.floor(t * 2) % 2 ? '#7ee081' : '#d1495b');

  // books
  const books = ['#2f5d62', '#c4572e', '#f2c14e', '#6b5b8f', '#3f8f4f'];
  let bx = s.x + 40;
  books.forEach((c, i) => {
    const bh = 8 + (i % 3);
    rect(ctx, bx, s.y - bh, 3, bh, c);
    rect(ctx, bx, s.y - bh + 2, 3, 1, 'rgba(255,255,255,.25)');
    bx += 3 + (i === 2 ? 1 : 0);
  });
  // leaning book
  line(ctx, bx + 1, s.y - 1, bx + 5, s.y - 8, '#b04a2e');
  line(ctx, bx + 2, s.y - 1, bx + 6, s.y - 8, '#b04a2e');
}

function drawDesk(ctx: Ctx, L: Layout, t: number) {
  const d = L.desk;
  // lamp
  const lx = d.x + 2;
  rect(ctx, lx, d.y - 2, 6, 2, C.metal);
  line(ctx, lx + 2, d.y - 3, lx + 5, d.y - 14, C.metal);
  line(ctx, lx + 5, d.y - 14, lx + 11, d.y - 17, C.metal);
  rect(ctx, lx + 10, d.y - 18, 5, 3, '#c4572e');
  ctx.fillStyle = 'rgba(255, 236, 170, 0.13)';
  ctx.beginPath(); ctx.moveTo(lx + 10, d.y - 15); ctx.lineTo(lx + 15, d.y - 15); ctx.lineTo(lx + 24, d.y); ctx.lineTo(lx + 4, d.y); ctx.fill();

  // desk
  rect(ctx, d.x, d.y, d.w, 3, C.wood);
  rect(ctx, d.x, d.y, d.w, 1, C.woodHi);
  rect(ctx, d.x + 2, d.y + 3, 3, L.floorY - d.y - 3 + 2, C.woodDark);
  const dr = { x: d.x + d.w - 20, w: 18 };
  rect(ctx, dr.x, d.y + 3, dr.w, L.floorY - d.y - 1, C.woodDark);
  for (let i = 0; i < 3; i++) {
    const yy = d.y + 5 + i * 7;
    rect(ctx, dr.x + 1, yy, dr.w - 2, 6, C.wood);
    rect(ctx, dr.x + 7, yy + 2, 4, 1, C.woodDeep);
  }

  // monitor
  const m = L.mon;
  rect(ctx, m.x + m.w / 2 - 2, m.y + m.h, 4, 3, C.metal);
  rect(ctx, m.x + m.w / 2 - 6, d.y - 1, 12, 1, C.metal);
  rect(ctx, m.x, m.y, m.w, m.h, C.metal);
  rect(ctx, m.x, m.y, m.w, 1, C.metalHi);
  const sx = m.x + 2, sy = m.y + 2, sw = m.w - 4, sh = m.h - 4;
  rect(ctx, sx, sy, sw, sh, C.screen);
  rect(ctx, sx, sy, sw, 2, C.screenBar);
  rect(ctx, sx + 1, sy + 0.5, 1, 1, '#d1495b'); rect(ctx, sx + 3, sy + 0.5, 1, 1, C.gold); rect(ctx, sx + 5, sy + 0.5, 1, 1, '#7ee081');
  const offset = Math.floor(t * 1.5);
  const rows = Math.floor((sh - 4) / 3);
  for (let i = 0; i < rows; i++) {
    const ln = CODE_LINES[(offset + i) % CODE_LINES.length];
    let x = sx + 2 + ln.indent * 2;
    const y = sy + 4 + i * 3;
    for (const [len, color] of ln.segs) {
      const l = Math.min(len, sx + sw - 2 - x);
      if (l > 0) rect(ctx, x, y, l, 1, color);
      x += len + 1;
    }
    if (i === rows - 1 && Math.floor(t * 2) % 2) rect(ctx, Math.min(x, sx + sw - 3), y - 1, 1, 3, '#2b1d16');
  }

  // keyboard + mug
  rect(ctx, m.x + 5, d.y - 2, 28, 2, '#d8d0c0');
  for (let k = m.x + 6; k < m.x + 32; k += 2) rect(ctx, k, d.y - 2, 1, 1, '#b9b0a0');
  const gx = d.x + d.w - 12;
  rect(ctx, gx, d.y - 5, 4, 5, '#ece5d8');
  rect(ctx, gx + 4, d.y - 4, 1, 2, '#ece5d8');
  rect(ctx, gx, d.y - 5, 4, 1, '#5a3322');
  const st = Math.floor(t * 3) % 3;
  rect(ctx, gx + 1 + (st % 2), d.y - 8 - st, 1, 2, 'rgba(255,255,255,.5)');
}

function drawPrinter(ctx: Ctx, L: Layout, t: number) {
  const c = L.cabinet;
  rect(ctx, c.x, c.y, c.w, c.h + 1, C.woodDark);
  rect(ctx, c.x, c.y, c.w, 1, C.wood);
  rect(ctx, c.x + 2, c.y + 3, c.w - 4, c.h - 5, C.wood);
  rect(ctx, c.x + c.w / 2 - 2, c.y + 6, 4, 1, C.woodDeep);

  const p = L.printer;
  rect(ctx, p.x, p.y, p.w, 2, C.metal);
  rect(ctx, p.x, p.y, 2, p.h, C.metal);
  rect(ctx, p.x + p.w - 2, p.y, 2, p.h, C.metal);
  rect(ctx, p.x - 1, p.y + p.h - 3, p.w + 2, 3, C.metal);
  rect(ctx, p.x + 2, p.y + p.h - 3, 4, 1, '#5eead4');
  const bedY = p.y + p.h - 5;
  rect(ctx, p.x + 3, bedY, p.w - 6, 1, '#8a8a95');
  const hh = Math.floor((t * 0.8) % 9);
  rect(ctx, p.x + 8, bedY - hh, 6, hh, C.teal);
  if (hh > 1) rect(ctx, p.x + 8, bedY - hh, 6, 1, C.tealHi);
  const gy = bedY - hh - 4;
  rect(ctx, p.x + 2, gy, p.w - 4, 1, '#666673');
  const hx = p.x + 7 + Math.round(Math.sin(t * 5) * 3);
  rect(ctx, hx, gy - 1, 4, 3, '#e07a5f');
  rect(ctx, hx + 1, gy + 2, 2, 1, C.metal);
  // filament spool
  rect(ctx, p.x + p.w - 1, p.y + 4, 4, 6, C.teal);
  rect(ctx, p.x + p.w, p.y + 6, 2, 2, C.metal);
}

function drawRug(ctx: Ctx, L: Layout) {
  const x = L.cx - 56, y = L.floorY + 4, w = 44, h = 7;
  rect(ctx, x, y, w, h, '#2f6f6a');
  rect(ctx, x + 1, y + 1, w - 2, 1, '#3f8f88'); rect(ctx, x + 1, y + h - 2, w - 2, 1, '#3f8f88');
  for (let i = x + 4; i < x + w - 4; i += 6) rect(ctx, i, y + 3, 2, 1, '#e0a030');
  for (let i = x; i < x + w; i += 2) { rect(ctx, i, y - 1, 1, 1, '#c9bfa8'); rect(ctx, i, y + h, 1, 1, '#c9bfa8'); }
}

function drawPlant(ctx: Ctx, L: Layout) {
  const x = L.win.x - 18;
  if (x < 2) return;
  const y = L.floorY - 9;
  rect(ctx, x, y, 9, 10, '#b04a2e'); rect(ctx, x - 1, y, 11, 2, '#c4572e');
  const leaf = '#3f8f4f', leafHi = '#5bb36a';
  line(ctx, x + 4, y, x + 1, y - 12, leaf); line(ctx, x + 4, y, x + 8, y - 14, leaf);
  line(ctx, x + 5, y, x + 5, y - 18, leaf);
  rect(ctx, x - 1, y - 13, 3, 2, leafHi); rect(ctx, x + 7, y - 15, 3, 2, leafHi); rect(ctx, x + 4, y - 19, 3, 2, leafHi);
  rect(ctx, x + 1, y - 7, 2, 2, leafHi); rect(ctx, x + 7, y - 8, 2, 2, leafHi);
}

function glow(ctx: Ctx, b: Box, t: number) {
  const c = Math.floor(t * 4) % 2 ? C.glow : '#ffffff';
  const x = b.x - 2, y = b.y - 2, w = b.w + 4, h = b.h + 4;
  rect(ctx, x, y, w, 1, c); rect(ctx, x, y + h - 1, w, 1, c);
  rect(ctx, x, y, 1, h, c); rect(ctx, x + w - 1, y, 1, h, c);
}

// ---------- setup ----------
function init() {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  const canvas = document.querySelector<HTMLCanvasElement>('[data-scene]');
  const zoomEl = document.querySelector<HTMLElement>('[data-zoom]');
  const bubble = document.querySelector<HTMLElement>('[data-bubble]');
  const fade = document.querySelector<HTMLElement>('[data-fade]');
  const hint = document.querySelector<HTMLElement>('[data-scroll-hint]');
  const avatar = document.querySelector<HTMLCanvasElement>('[data-hero-avatar]');
  if (avatar) drawAvatar(avatar);
  if (!hero || !canvas || !zoomEl) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hotspots = new Map<HotKey, HTMLElement>();
  document.querySelectorAll<HTMLElement>('[data-hotspot]').forEach((el) => hotspots.set(el.dataset.hotspot as HotKey, el));

  let s = 4, L = layout(200, 120), ctx: Ctx = canvas.getContext('2d')!;
  let hovered: HotKey | null = null;
  let vw = 0, vh = 0;

  const boxes = (): Record<HotKey, Box> => ({ monitor: L.mon, drone: L.drone, trophy: L.trophy, tree: L.tree, printer: { x: L.printer.x - 1, y: L.printer.y, w: L.printer.w + 5, h: L.printer.h } });

  function measure() {
    vw = window.innerWidth; vh = window.innerHeight;
    const portrait = vh > vw;
    s = portrait ? Math.max(2, Math.floor(vw / 125)) : Math.max(2, Math.floor(Math.min(vw / 200, vh / 115)));
    const W = Math.ceil(vw / s), H = Math.ceil(vh / s);
    L = layout(W, H);
    ctx = pixelCanvas(canvas!, W, H);
    canvas!.style.width = `${W * s}px`;
    canvas!.style.height = `${H * s}px`;

    if (avatar) {
      Object.assign(avatar.style, { left: `${L.char.x * s}px`, top: `${L.char.y * s}px`, width: `${L.char.w * s}px`, height: `${L.char.h * s}px` });
    }

    const b = boxes();
    hotspots.forEach((el, k) => {
      const box = b[k];
      const visible = box.x >= 0 && box.x + box.w <= W;
      el.hidden = k !== 'tree' && !visible;
      Object.assign(el.style, { left: `${(box.x - 2) * s}px`, top: `${(box.y - 2) * s}px`, width: `${(box.w + 4) * s}px`, height: `${(box.h + 4) * s}px` });
    });

    if (bubble && portrait) {
      // Tall screens have empty wall up top: put the bubble there, clear of the room.
      bubble.classList.add('bubble-top');
      bubble.style.left = '16px';
      bubble.style.top = '96px';
    } else if (bubble) {
      bubble.classList.remove('bubble-top');
      const headX = (L.char.x + L.char.w / 2) * s;
      const bw = bubble.offsetWidth;
      // Prefer sitting left of the monitor so the screen stays visible.
      const monLeft = (L.mon.x - 3) * s;
      const left = Math.max(16, Math.min(headX - 56, vw - bw - 16, monLeft - bw));
      bubble.style.left = `${left}px`;
      bubble.style.top = `${(L.char.y - 3) * s}px`;
      bubble.style.setProperty('--tail', `${Math.max(16, Math.min(bw - 24, headX - left))}px`);
    }
    onScroll();
    draw(performance.now() / 1000);
  }

  function draw(t: number) {
    drawRoom(ctx, L);
    drawWindow(ctx, L, t);
    drawClock(ctx, L);
    drawShelf(ctx, L, t);
    drawRug(ctx, L);
    if (L.tree.x > 15) drawPlant(ctx, L);
    drawDesk(ctx, L, t);
    drawPrinter(ctx, L, t);
    drawTree(ctx, L.tree.x + 28, L.floorY, t);
    if (hovered) glow(ctx, boxes()[hovered], t);
  }

  // Scroll: zoom the camera into the monitor screen.
  function onScroll() {
    if (reduce) return;
    const total = hero!.offsetHeight - vh;
    const p = total > 0 ? Math.min(1, Math.max(0, -hero!.getBoundingClientRect().top / total)) : 0;
    const e = p * p * (3 - 2 * p);
    const scr = { x: (L.mon.x + 2) * s, y: (L.mon.y + 2) * s, w: (L.mon.w - 4) * s, h: (L.mon.h - 4) * s };
    const cx = scr.x + scr.w / 2, cy = scr.y + scr.h / 2;
    const zEnd = Math.max(vw / scr.w, vh / scr.h) * 1.25;
    const z = 1 + (zEnd - 1) * e;
    zoomEl!.style.transformOrigin = `${cx}px ${cy}px`;
    zoomEl!.style.transform = `translate(${(vw / 2 - cx) * e}px, ${(vh / 2 - cy) * e}px) scale(${z})`;
    if (fade) fade.style.opacity = String(Math.min(1, Math.max(0, (p - 0.72) / 0.22)));
    const out = String(Math.max(0, 1 - p * 6));
    if (bubble) { bubble.style.opacity = out; bubble.style.pointerEvents = p > 0.1 ? 'none' : ''; }
    if (hint) hint.style.opacity = out;
  }

  hotspots.forEach((el, k) => {
    const on = () => { hovered = k; if (reduce) draw(0); };
    const off = () => { if (hovered === k) hovered = null; if (reduce) draw(0); };
    el.addEventListener('pointerenter', on); el.addEventListener('focus', on);
    el.addEventListener('pointerleave', off); el.addEventListener('blur', off);
  });

  let running = false, raf = 0, last = 0;
  const loop = (now: number) => {
    if (!running) return;
    if (now - last > 45) { last = now; draw(now / 1000); }
    raf = requestAnimationFrame(loop);
  };
  const start = () => { if (!running && !reduce) { running = true; raf = requestAnimationFrame(loop); } };
  const stop = () => { running = false; cancelAnimationFrame(raf); };

  let inView = true;
  new IntersectionObserver(([en]) => { inView = en.isIntersecting; inView && !document.hidden ? start() : stop(); }).observe(hero);
  document.addEventListener('visibilitychange', () => (document.hidden || !inView ? stop() : start()));
  window.addEventListener('scroll', onScroll, { passive: true });
  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(measure, 100); });
  // Re-measure once fonts load so the bubble width is final.
  document.fonts?.ready.then(measure);

  measure();
  start();
}

init();
