import { pixelCanvas, rect, rng, type Ctx } from './pixel';
import { AVATARS } from '../lib/tombala/shared';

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

function house(ctx: Ctx, x: number, ground: number, w: number, h: number, wall: string, roof: string) {
  const y = ground - h;
  rect(ctx, x + 3, ground - 2, w + 3, 5, '#a4bdd5');
  rect(ctx, x, y, w, h, outline);
  rect(ctx, x + 2, y + 1, w - 4, h - 3, wall);
  for (let line = y + 5; line < ground - 2; line += 5) rect(ctx, x + 2, line, w - 4, 1, '#231d2d44');
  rect(ctx, x + w - 13, y - 26, 7, 16, outline);
  rect(ctx, x + w - 11, y - 25, 3, 13, '#b57565');
  rect(ctx, x + w - 14, y - 27, 9, 2, '#e2eff2');
  for (let row = 0; row < 27; row++) {
    const half = Math.floor(2 + (w / 2 + 1) * row / 26);
    const center = x + Math.floor(w / 2);
    rect(ctx, center - half, y - 25 + row, half * 2 + 1, 1, outline);
    if (row < 25) rect(ctx, center - half + 2, y - 25 + row, half * 2 - 3, 1, row % 4 <= 1 ? '#edf5fa' : roof);
  }
  const bulbs = ['#ffe271', '#ff829b', '#92f1de', '#b8adff'];
  for (let dx = 4; dx < w - 2; dx += 4) {
    rect(ctx, x + dx - 1, y + 2 + (dx % 3), 4, 4, '#35203667');
    rect(ctx, x + dx, y + 3 + (dx % 3), 2, 2, bulbs[((dx / 4) + w) % bulbs.length]);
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

function gift(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, ribbon: string) {
  rect(ctx, x - 1, y - 1, w + 2, h + 2, outline);
  rect(ctx, x, y, w, h, color);
  rect(ctx, x, y + 2, w, 2, ribbon);
  rect(ctx, x + Math.floor(w / 2), y, 2, h, ribbon);
  rect(ctx, x + Math.floor(w / 2) - 2, y - 2, 6, 2, ribbon);
}

function plazaTree(ctx: Ctx, x: number, y: number, time: number) {
  for (const [dx, dy, size] of [[-14, -93, 7], [12, -97, 5], [-10, -110, 4], [9, -108, 4]]) {
    rect(ctx, x + dx, y + dy, size, 1, '#ffe59db8');
    rect(ctx, x + dx + Math.floor(size / 2), y + dy - 2, 1, 5, '#fff3b1');
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.5, 1.5);
  drawTree(ctx, 0, 0, time);
  ctx.restore();

  rect(ctx, x - 59, y + 8, 118, 4, '#a3bfd2');
  const packages = [
    [-56, -9, 15, 17, '#8b5fd1', '#ffe184'], [-41, -16, 14, 14, '#c64065', '#ffd884'],
    [35, -17, 13, 17, '#387fa7', '#f7d56b'], [49, -6, 12, 13, '#e98346', '#f9e3a1'],
    [-49, 1, 13, 9, '#247d83', '#fbb5a0'], [-33, 1, 15, 11, '#d94865', '#ffe184'],
    [-16, 4, 13, 9, '#5d69b7', '#f1ca7c'], [0, 1, 13, 11, '#289e6c', '#f7df82'],
    [15, 3, 16, 10, '#d6445b', '#f6ca62'], [34, 2, 14, 12, '#aa54bf', '#ffdb85'],
  ] as const;
  for (const [dx, dy, w, h, color, ribbon] of packages) gift(ctx, x + dx, y + dy, w, h, color, ribbon);
}

function santa(ctx: Ctx, x: number, y: number) {
  rect(ctx, x - 8, y + 1, 48, 3, '#a3bfd2');
  rect(ctx, x + 12, y - 31, 24, 29, outline);
  rect(ctx, x + 8, y - 26, 33, 20, outline);
  rect(ctx, x + 14, y - 29, 20, 25, '#a66a43');
  rect(ctx, x + 10, y - 24, 29, 16, '#bd8252');
  rect(ctx, x + 30, y - 24, 8, 17, '#835135');
  rect(ctx, x + 18, y - 34, 12, 5, '#d29352');
  rect(ctx, x + 18, y - 31, 12, 2, '#f7cb73');
  gift(ctx, x + 24, y - 32, 8, 7, '#bb4058', '#ffdc75');

  rect(ctx, x - 6, y - 28, 23, 24, outline);
  rect(ctx, x - 4, y - 25, 19, 19, '#e44056');
  rect(ctx, x - 4, y - 15, 19, 4, '#392329');
  rect(ctx, x + 3, y - 16, 5, 6, '#f8cd63');
  rect(ctx, x - 3, y - 7, 17, 3, '#fff3dc');
  rect(ctx, x - 5, y - 4, 8, 6, outline);
  rect(ctx, x + 8, y - 4, 8, 6, outline);
  rect(ctx, x - 1, y - 40, 14, 15, outline);
  rect(ctx, x + 1, y - 38, 10, 8, '#f4b98e');
  rect(ctx, x, y - 33, 12, 6, '#fff3dc');
  rect(ctx, x + 3, y - 27, 6, 3, '#e5e5db');
  rect(ctx, x + 3, y - 36, 2, 2, outline);
  rect(ctx, x + 8, y - 36, 2, 2, outline);
  rect(ctx, x - 3, y - 42, 18, 4, '#fff3dc');
  rect(ctx, x, y - 48, 12, 6, '#db3f54');
  rect(ctx, x + 4, y - 51, 10, 4, '#db3f54');
  rect(ctx, x + 13, y - 50, 4, 4, '#fff3dc');
}

function olaf(ctx: Ctx, x: number, y: number) {
  const snow = '#fffdf5', shade = '#b0cfdf', branch = '#704634';
  rect(ctx, x - 11, y + 1, 23, 3, '#a3bfd2');
  rect(ctx, x - 9, y - 11, 18, 12, shade);
  rect(ctx, x - 7, y - 13, 14, 13, snow);
  rect(ctx, x - 7, y - 23, 14, 13, shade);
  rect(ctx, x - 6, y - 24, 12, 13, snow);
  rect(ctx, x - 8, y - 40, 17, 18, shade);
  rect(ctx, x - 7, y - 43, 15, 18, snow);
  rect(ctx, x - 5, y - 27, 11, 6, snow);
  rect(ctx, x - 4, y - 37, 3, 3, outline);
  rect(ctx, x + 3, y - 37, 3, 3, outline);
  rect(ctx, x + 1, y - 33, 13, 3, '#f58d3c');
  rect(ctx, x + 11, y - 32, 5, 1, '#f9a54a');
  rect(ctx, x - 4, y - 29, 11, 4, outline);
  rect(ctx, x, y - 29, 4, 3, snow);
  for (const dy of [-19, -12, -6]) rect(ctx, x, y + dy, 2, 2, outline);
  for (const dx of [-4, 0, 4]) rect(ctx, x + dx, y - 48 + Math.abs(dx) / 2, 1, 6, branch);
  rect(ctx, x - 15, y - 25, 9, 2, branch);
  rect(ctx, x - 16, y - 29, 2, 6, branch);
  rect(ctx, x + 6, y - 22, 11, 2, branch);
  rect(ctx, x + 15, y - 28, 2, 7, branch);
}

function feedingBird(ctx: Ctx, x: number, y: number, time: number) {
  const peck = Math.floor(time * 4) % 7 < 3;
  for (const [dx, dy] of [[5, 0], [9, 2], [12, 0], [16, 3], [20, 1]]) {
    rect(ctx, x + dx, y + dy, 2, 1, '#ba8a51');
  }
  rect(ctx, x - 9, y - 8, 12, 6, outline);
  rect(ctx, x - 8, y - 7, 11, 4, '#699bb4');
  rect(ctx, x - 6, y - 5, 7, 3, '#cbdde2');
  rect(ctx, x - 13, y - 10, 5, 3, '#4c728e');
  rect(ctx, x - 5, y - 2, 2, 2, '#c4854b');
  rect(ctx, x + 1, y - 2, 2, 2, '#c4854b');
  const head = y - (peck ? 6 : 12);
  rect(ctx, x + 2, head, 7, 6, outline);
  rect(ctx, x + 3, head + 1, 5, 4, '#829eb5');
  rect(ctx, x + 6, head + 2, 1, 1, outline);
  rect(ctx, x + 8, head + (peck ? 5 : 3), 4, 2, '#dfa64c');
  rect(ctx, x + 2, head - 2, 6, 2, '#ec7952');
  rect(ctx, x + 2, head, 7, 1, '#fff3dc');
}

const animals = [
  {
    coat: '#aa6545', light: '#e8a977', hat: '#e53656', head: 17, legs: [5, 12], speed: 12, offset: .22, lane: .035,
    sprite: [
      '.............#...#...',
      '..............#.#....',
      '..............###....',
      '..............######.',
      '..............#l#l###',
      '.............#llllb##',
      '.#..........#bb####..',
      '##.##########bb#.....',
      '.##bbbbbbbbbbbl#.....',
      '..#bllllllllbb#......',
      '...###########.......',
    ],
  },
  {
    coat: '#bc793d', light: '#fbd596', hat: '#2e9be4', head: 13, legs: [4, 11], speed: 17, offset: .76, lane: .14,
    sprite: [
      '...........####......',
      '..........#bll####...',
      '#.........#bll#l##...',
      '##.......##llllbb##..',
      '.##.#####b#llllllll#.',
      '..##bbbblb#########..',
      '...#bbbbllbb#........',
      '...#bllllbbb#........',
      '....########.........',
    ],
  },
  {
    coat: '#747ab3', light: '#d5cef5', hat: '#ad51dc', head: 13, legs: [4, 10], speed: 10, offset: .62, lane: .39,
    sprite: [
      '.#........#...#.....',
      '##........##.##.....',
      '#.........#l#b#.....',
      '#........#l#l#l#....',
      '.#..######llbll#....',
      '..##bbbbbl#lll#.....',
      '...#bbbllll###......',
      '....########........',
    ],
  },
  {
    coat: '#d9b0a5', light: '#fff2db', hat: '#17936d', head: 9, legs: [3, 8], speed: 14, offset: .11, lane: .79,
    sprite: [
      '......##..##...',
      '......#l##l#...',
      '.......#ll#....',
      '.......#ll##...',
      '......#ll#l#...',
      '.###.#lllll#...',
      '#lll#lllll#....',
      '.##bbbbbl#.....',
      '..#######......',
    ],
  },
  {
    coat: '#f4bf43', light: '#ffe78c', hat: '#e86e9d', head: 9, legs: [4, 7], speed: 12, offset: .35, lane: .10,
    sprite: ['......####..', '.....#ll#b#.', '....##lllbo.', '...#bllllo..', '..#blll#....', '...#####....'],
  },
  {
    coat: '#fff3d9', light: '#e5d3b1', hat: '#c15bbf', head: 11, legs: [4, 8], speed: 9, offset: .31, lane: .13,
    sprite: ['..........oo...', '.........#ll#..', '.#......#b#oo..', '##....###bboo..', '.#####bbbb#....', '..#bbbblbb#....', '...#######.....'],
  },
  {
    coat: '#f6eedc', light: '#3e3949', hat: '#49a969', head: 12, legs: [4, 10], speed: 7, offset: .12, lane: .50,
    sprite: ['.........#...#..', '........#######.', '.......#blblbb#.', '...#####bl#lbb#.', '..#bbbl##bbbb#..', '.#bbbbbll####...', '.#bbbbbllll#....', '..#llllbll#.....', '...#######......'],
  },
  {
    coat: '#4b526d', light: '#fff6e0', hat: '#428cc9', head: 8, legs: [4, 8], speed: 8, offset: .85, lane: .49,
    sprite: ['.....#####.....', '....#bbb#b#....', '....#bllboo....', '....#llll#.....', '...#bllllb#....', '..#bbllllbb#...', '...#bllllb#....', '....######.....'],
  },
];

function drawAnimal(ctx: Ctx, animal: typeof animals[number], x: number, y: number, time: number, direction: number) {
  const hop = Math.floor(time * 7) % 2;
  const feet = animal.sprite.length;
  rect(ctx, x - 10, y + feet + 1, 20, 2, '#9ebcd0');
  ctx.save();
  ctx.translate(Math.round(x - direction * 10), Math.round(y - hop));
  ctx.scale(direction, 1);
  for (const [index, leg] of animal.legs.entries()) {
    const step = index === hop ? 1 : 0;
    rect(ctx, leg + step, feet - 1, 3, 3 + step, outline);
    rect(ctx, leg + step, feet - 1, 2, 2, animal.coat);
  }
  const colors: Record<string, string> = { '#': outline, b: animal.coat, l: animal.light, o: '#d68e44' };
  animal.sprite.forEach((row, dy) => [...row].forEach((pixel, dx) => {
    if (pixel !== '.') rect(ctx, dx, dy, 1, 1, colors[pixel]);
  }));
  const head = animal.head;
  rect(ctx, head - 4, 1, 8, 3, outline);
  rect(ctx, head - 3, -2, 6, 4, animal.hat);
  rect(ctx, head - 2, -3, 4, 2, animal.hat);
  rect(ctx, head - 3, 2, 6, 1, '#fff5e8');
  rect(ctx, head + 2, -4, 2, 2, '#fff5e8');
  ctx.restore();
}

export function winterVillage(canvas: HTMLCanvasElement, positionPlayers?: (top: number) => void) {
  const sky = document.createElement('canvas');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let draw: (time: number) => void;
  let last = -Infinity;
  let animation = 0;
  const origin = performance.now();

  function resize() {
    const { clientWidth, clientHeight } = canvas;
    const scale = Math.max(1, Math.min(clientWidth / 400, clientHeight / 240, 3));
    const w = Math.max(1, Math.round(clientWidth / scale));
    const h = Math.max(1, Math.round(clientHeight / scale));
    const center = Math.round(w / 2);
    const ground = Math.max(100, Math.round(h * (clientWidth <= 720 ? .25 : .36)));
    positionPlayers?.(Math.round((ground + 29) * clientHeight / h));
    const layer = pixelCanvas(sky, w, h);
    const ctx = pixelCanvas(canvas, w, h);
    const random = rng(2012);
    const stars = Array.from({ length: Math.ceil(w * .25) }, () => [random() * w, random() * (ground - 25), random()]);
    const snow = Array.from({ length: Math.ceil(w * h / 1000) }, () => [random() * w, random() * h, random()]);
    const tones = ['#172844', '#203653', '#2d4562', '#3e5670', '#586c83', '#73869a'];
    layer.fillStyle = tones[0];
    layer.fillRect(0, 0, w, h);
    const band = Math.ceil((ground - 23) / tones.length);
    tones.forEach((color, i) => rect(layer, 0, i * band, w, band + 1, color));
    stars.forEach(([x, y, bright]) => rect(layer, x, y, bright > .87 ? 2 : 1, 1, bright > .5 ? '#d9dfde' : '#8395a9'));
    const moon = Math.round(w * .71);
    rect(layer, moon, 24, 24, 20, '#f1e2b0');
    rect(layer, moon + 4, 20, 16, 28, '#f1e2b0');
    rect(layer, moon + 15, 17, 12, 14, tones[Math.min(5, Math.floor(25 / band))]);
    for (let x = 0; x < w; x += 2) {
      const ridge = Math.floor(ground - 42 - 12 * Math.sin(x / 30) - 7 * Math.sin(x / 11));
      rect(layer, x, ridge, 2, h - ridge, '#536b87');
      rect(layer, x, ridge, 2, 2, '#8b9fb4');
      const bank = Math.floor(ground - 24 + 7 * Math.cos(x / 31) + 4 * Math.sin(x / 12));
      rect(layer, x, bank, 2, h - bank, '#c6daea');
      rect(layer, x, bank + 15, 2, h - bank - 15, '#e4eff6');
    }
    for (let i = 0; i < w * h / 810; i++) {
      const x = random() * w;
      const y = ground - 9 + random() * (h - ground + 9);
      rect(layer, x, y, 2 + random() * 9, 1, y < ground + 12 ? '#aebfd4' : '#c6d9e8');
    }

    const houses = [
      [-194, 3, 63, 44, '#be4d5b', '#e06d79'],
      [-127, -4, 49, 38, '#267d94', '#469abb'],
      [-74, -6, 42, 32, '#c7833c', '#e9a74f'],
      [31, -6, 43, 34, '#8552a1', '#b286d3'],
      [78, -2, 51, 39, '#26785f', '#43a97e'],
      [135, 4, 59, 44, '#bd5964', '#df6d98'],
    ] as const;
    for (const [x, y, width, height, wall, roof] of houses) {
      house(layer, center + x, ground + y, width, height, wall, roof);
    }
    for (let gap = 200; gap < center + 48; gap += 62) {
      house(layer, center - gap - 57, ground + 7, 52, 36, '#3c7da5', '#63afd1');
      house(layer, center + gap, ground + 7, 51, 38, '#ae7040', '#dda953');
    }

    draw = time => {
      ctx.drawImage(sky, 0, 0);
      const fly = (time + 17) % 27;
      if (!reduced.matches && fly > 21) sleigh(ctx, -75 + (fly - 21) * (w + 75) / 6, 31 + Math.sin(fly * .9) * 5, time);
      plazaTree(ctx, center, ground + 14, time);
      const flank = Math.min(108, Math.round(w * .26));
      santa(ctx, center - flank - 9, ground + 24);
      olaf(ctx, center + flank, ground + 23);
      feedingBird(ctx, center + flank - 27, ground + 34, time);
      animals.forEach(animal => {
        const track = w + 28;
        const distance = (time * animal.speed + track * animal.offset) % (track * 2);
        const direction = distance < track ? 1 : -1;
        const x = (direction === 1 ? distance : track * 2 - distance) - 14;
        const y = ground + 13 + (h - ground - 35) * animal.lane + Math.sin(x / 31 + animal.offset * 7) * 7;
        drawAnimal(ctx, animal, x, y, time, direction);
      });
      snow.forEach(([x, y, size]) => {
        rect(ctx, (x + time * 4) % w, (y + time * (8 + size * 8)) % h, size > .82 ? 2 : 1, 1, '#f1f7fc');
      });
    };
    render(performance.now());
  }

  function render(now: number) {
    draw(reduced.matches ? 0 : (now - origin) / 1000);
    last = now;
  }

  function frame(now: number) {
    if (now - last > 85) render(now);
    animation = requestAnimationFrame(frame);
  }

  function updateMotion() {
    cancelAnimationFrame(animation);
    if (reduced.matches) render(performance.now());
    else animation = requestAnimationFrame(frame);
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  reduced.addEventListener('change', updateMotion);
  updateMotion();
}
