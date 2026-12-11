import { pixelCanvas, rect, rng, type Ctx } from './pixel';
import { AVATARS, EMOJIS } from '../lib/tombala/shared';

const outline = '#231d2d';

export function drawTree(ctx: Ctx, x: number, ground: number, time = 0) {
  const y = ground - 67;
  rect(ctx, x - 25, ground - 2, 51, 4, '#28263a');
  rect(ctx, x - 4, ground - 12, 9, 12, '#513022');
  rect(ctx, x - 2, ground - 10, 4, 9, '#a2643c');
  for (const [top, height, width] of [[26, 29, 26], [18, 27, 21], [11, 24, 15], [7, 16, 9]]) {
    for (let row = 0; row < height; row++) {
      const half = 2 + Math.floor(row / 3) * 3;
      const edge = Math.min(half, width);
      rect(ctx, x - edge, y + top + row, edge * 2 + 1, 1, outline);
      if (row > 1 && row < height - 2) {
        rect(ctx, x - edge + 2, y + top + row, edge * 2 - 3, 1, '#287054');
        rect(ctx, x + Math.floor(edge / 3), y + top + row, edge - Math.floor(edge / 3) - 1, 1, '#174738');
      }
    }
  }
  for (const [dx, dy, width] of [[-6, 23, 13], [-12, 33, 25], [-17, 43, 32], [-21, 51, 39]]) {
    for (let step = 0; step < width; step++) {
      const rise = Math.round(Math.sin(Math.PI * step / width) * 4 - step / width * 3);
      rect(ctx, x + dx + step, y + dy + rise, 1, 1, '#c89650');
      if (step % 5 === 1) rect(ctx, x + dx + step, y + dy + rise, 2, 2,
        Math.floor(time * 2 + step) % 4 ? '#ffcf61' : '#fff6c7');
    }
  }
  const colors = ['#e95465', '#8ed6dc', '#f5b34f', '#e8799f'];
  [[-3, 17], [5, 23], [-10, 29], [10, 34], [-5, 39], [-17, 43], [17, 45], [4, 49], [-13, 52]].forEach(([dx, dy], i) => {
    rect(ctx, x + dx - 1, y + dy - 1, 5, 5, outline);
    rect(ctx, x + dx, y + dy, 3, 3, colors[i % colors.length]);
    rect(ctx, x + dx, y + dy, 1, 1, '#ffe6bc');
  });
  rect(ctx, x - 2, y, 5, 11, outline);
  rect(ctx, x - 5, y + 3, 11, 5, outline);
  rect(ctx, x - 1, y + 1, 3, 9, '#ffce54');
  rect(ctx, x - 4, y + 4, 9, 3, '#ffce54');
  rect(ctx, x, y + 4, 2, 2, '#fff3b1');
  for (const [dx, w, h, color] of [[-22, 11, 8, '#ad3e54'], [9, 12, 10, '#ce694e'], [19, 9, 6, '#457d9a']] as const) {
    rect(ctx, x + dx - 1, ground - h - 1, w + 2, h + 2, outline);
    rect(ctx, x + dx, ground - h, w, h, color);
    rect(ctx, x + dx, ground - h + 2, w, 1, '#efc16d');
    rect(ctx, x + dx + Math.floor(w / 2), ground - h, 2, h, '#f2c377');
  }
}

export function drawVillager(ctx: Ctx, x: number, y: number, index: number) {
  const { coat, hat, skin } = AVATARS[index] ?? AVATARS[0];
  rect(ctx, x + 2, y + 19, 12, 2, '#90a7bf');
  rect(ctx, x + 3, y + 2, 10, 11, outline);
  rect(ctx, x + 1, y + 11, 14, 7, outline);
  rect(ctx, x + 3, y + 17, 4, 3, outline);
  rect(ctx, x + 9, y + 17, 4, 3, outline);
  rect(ctx, x + 2, y + 12, 12, 5, coat);
  rect(ctx, x + 5, y + 6, 6, 5, skin);
  rect(ctx, x + 5, y + 8, 1, 1, outline);
  rect(ctx, x + 10, y + 8, 1, 1, outline);
  rect(ctx, x + 3, y + 5, 10, 2, hat);
  rect(ctx, x + 5, y + 2, 6, 3, hat);
  rect(ctx, x + 7, y, 2, 2, '#fff1ce');
  rect(ctx, x + 5, y + 11, 7, 2, '#f1cf82');
  rect(ctx, x + 9, y + 13, 2, 2, '#f1cf82');
  rect(ctx, x + 7, y + 15, 1, 1, '#ffebac');
}

export function avatarCanvas(index: number) {
  const canvas = document.createElement('canvas');
  canvas.className = 'px villager';
  canvas.setAttribute('aria-hidden', 'true');
  drawVillager(pixelCanvas(canvas, 16, 21), 0, 0, index);
  return canvas;
}

export function emojiCanvas(index: number) {
  const canvas = document.createElement('canvas');
  canvas.className = 'px winter-emoji';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = pixelCanvas(canvas, 9, 9);
  const { pixels, color } = EMOJIS[index];
  pixels.forEach((row, y) => [...row].forEach((pixel, x) => {
    if (pixel === '#') rect(ctx, x, y, 3, 3, outline);
  }));
  pixels.forEach((row, y) => [...row].forEach((pixel, x) => {
    if (pixel === '#') rect(ctx, x + 1, y + 1, 1, 1, color);
  }));
  return canvas;
}

function house(ctx: Ctx, x: number, ground: number, w: number, h: number, wall: string, roof: string) {
  const y = ground - h;
  rect(ctx, x + 3, ground - 2, w + 3, 5, '#a4bdd5');
  rect(ctx, x, y, w, h, outline);
  rect(ctx, x + 2, y + 1, w - 4, h - 3, wall);
  for (let line = y + 5; line < ground - 2; line += 5) rect(ctx, x + 2, line, w - 4, 1, '#543c4d');
  rect(ctx, x + w - 13, y - 26, 7, 16, outline);
  rect(ctx, x + w - 11, y - 25, 3, 13, '#b57565');
  rect(ctx, x + w - 14, y - 27, 9, 2, '#e2eff2');
  for (let row = 0; row < 27; row++) {
    const half = Math.floor(2 + (w / 2 + 1) * row / 26);
    const center = x + Math.floor(w / 2);
    rect(ctx, center - half, y - 25 + row, half * 2 + 1, 1, outline);
    if (row < 25) rect(ctx, center - half + 2, y - 25 + row, half * 2 - 3, 1, row % 4 <= 1 ? '#edf5fa' : roof);
  }
  for (let dx = 4; dx < w - 2; dx += 4) {
    rect(ctx, x + dx, y + 3 + (dx % 3), 2, 2, dx % 8 ? '#eec969' : '#ef8693');
  }
  for (const dx of [6, w - 17]) {
    rect(ctx, x + dx, y + 12, 11, 12, outline);
    rect(ctx, x + dx + 1, y + 13, 9, 9, '#f7cb75');
    rect(ctx, x + dx + 5, y + 13, 1, 9, '#874e3f');
    rect(ctx, x + dx + 1, y + 17, 9, 1, '#874e3f');
    rect(ctx, x + dx - 1, y + 24, 13, 2, '#f0f5f6');
  }
  rect(ctx, x + Math.floor(w / 2) - 5, ground - 17, 11, 17, outline);
  rect(ctx, x + Math.floor(w / 2) - 3, ground - 15, 7, 13, '#70474f');
  rect(ctx, x + Math.floor(w / 2) - 1, ground - 12, 4, 4, '#528e70');
  rect(ctx, x + Math.floor(w / 2), ground - 9, 2, 1, '#ed8791');
}

function sleigh(ctx: Ctx, x: number, y: number, t: number) {
  rect(ctx, x, y + 4, 18, 4, '#9c4f70');
  rect(ctx, x + 4, y, 7, 6, '#c87988');
  rect(ctx, x + 7, y - 2, 4, 2, '#f3c5aa');
  rect(ctx, x + 1, y + 10, 19, 1, '#e6b478');
  rect(ctx, x + 18, y + 8, 2, 2, '#e6b478');
  rect(ctx, x + 19, y + 4, 35, 1, '#b79286');
  for (const dx of [24, 40, 56]) {
    const step = Math.floor(t * 8 + dx) % 2;
    rect(ctx, x + dx, y + 3, 9, 4, '#9c786e');
    rect(ctx, x + dx + 7, y, 5, 4, '#aa8477');
    rect(ctx, x + dx + 8, y - 3, 1, 3, '#d1a67d');
    rect(ctx, x + dx + 6, y - 3, 2, 1, '#d1a67d');
    rect(ctx, x + dx + 1 + step, y + 6, 2, 3, '#9c786e');
    rect(ctx, x + dx + 6 - step, y + 6, 2, 3, '#9c786e');
  }
  rect(ctx, x + 67, y + 2, 2, 1, '#f19892');
}

export function winterVillage(canvas: HTMLCanvasElement) {
  const w = 400, h = 202;
  const sky = document.createElement('canvas');
  const layer = pixelCanvas(sky, w, h);
  const ctx = pixelCanvas(canvas, w, h);
  const random = rng(2012);
  const stars = Array.from({ length: 95 }, () => [random() * w, random() * 95, random()]);
  const snow = Array.from({ length: 70 }, () => [random() * w, random() * h, random()]);
  const tones = ['#172844', '#203653', '#2d4562', '#3e5670', '#586c83', '#73869a'];
  tones.forEach((color, i) => rect(layer, 0, i * 17, w, 17, color));
  stars.forEach(([x, y, bright]) => rect(layer, x, y, bright > .87 ? 2 : 1, 1, bright > .5 ? '#d9dfde' : '#8395a9'));
  rect(layer, 280, 22, 24, 20, '#f1e2b0');
  rect(layer, 284, 18, 16, 28, '#f1e2b0');
  rect(layer, 295, 15, 12, 14, '#203653');
  rect(layer, 302, 26, 5, 6, '#203653');
  for (let x = 0; x < w; x += 2) {
    const ridge = Math.floor(89 - 14 * Math.sin(x / 30) - 8 * Math.sin(x / 11));
    rect(layer, x, ridge, 2, h - ridge, '#536b87');
    rect(layer, x, ridge, 2, 2, '#8b9fb4');
    const bank = Math.floor(109 + 7 * Math.cos(x / 31) + 4 * Math.sin(x / 12));
    rect(layer, x, bank, 2, h - bank, '#c6daea');
    rect(layer, x, bank + 15, 2, h - bank - 15, '#e4eff6');
  }
  for (let i = 0; i < 97; i++) {
    const x = random() * w, y = 117 + random() * 81;
    rect(layer, x, y, 2 + random() * 9, 1, y < 144 ? '#aebfd4' : '#c6d9e8');
  }
  house(layer, 6, 137, 63, 44, '#875357', '#8a5769');
  house(layer, 73, 130, 49, 38, '#776078', '#7a7691');
  house(layer, 126, 128, 42, 32, '#7d6563', '#997969');
  house(layer, 231, 128, 43, 34, '#716278', '#846e8f');
  house(layer, 278, 132, 51, 39, '#815b62', '#a06a71');
  house(layer, 335, 138, 59, 44, '#6c6078', '#737d97');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let origin = performance.now();
  let last = -Infinity;
  function draw(now: number) {
    const time = reduced.matches ? 0 : (now - origin) / 1000;
    ctx.drawImage(sky, 0, 0);
    const fly = (time + 17) % 27;
    if (!reduced.matches && fly > 21) sleigh(ctx, -75 + (fly - 21) * 81, 31 + Math.sin(fly * .9) * 5, time);
    drawTree(ctx, 200, 147, time);
    snow.forEach(([x, y, size]) => {
      rect(ctx, (x + time * 4) % w, (y + time * (8 + size * 8)) % h, size > .82 ? 2 : 1, 1, '#f1f7fc');
    });
  }
  function frame(now: number) {
    if (now - last > 85) { draw(now); last = now; }
    if (!reduced.matches) requestAnimationFrame(frame);
  }
  reduced.addEventListener('change', () => { origin = performance.now(); frame(origin); });
  frame(origin);
}
