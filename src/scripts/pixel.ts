// Shared pixel-art helpers: primitives, the avatar and project thumbnails.
import { AVATAR, AVATAR_PAL, AVATAR_W, AVATAR_H, AVATAR_HEAD_ROWS } from './avatar';

export type Ctx = CanvasRenderingContext2D;

export const rect = (ctx: Ctx, x: number, y: number, w: number, h: number, color: string) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

/** Deterministic PRNG so the skyline looks the same on every visit. */
export function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}


/** Sets up a canvas to a fixed low-res size; CSS scales it up with `image-rendering: pixelated`. */
export function pixelCanvas(canvas: HTMLCanvasElement, w: number, h: number) {
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

function brackets(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, len = 3) {
  rect(ctx, x, y, len, 1, color); rect(ctx, x, y, 1, len, color);
  rect(ctx, x + w - len, y, len, 1, color); rect(ctx, x + w - 1, y, 1, len, color);
  rect(ctx, x, y + h - 1, len, 1, color); rect(ctx, x, y + h - len, 1, len, color);
  rect(ctx, x + w - len, y + h - 1, len, 1, color); rect(ctx, x + w - 1, y + h - len, 1, len, color);
}

// ---------- Project thumbnails (64 x 36) ----------

const THUMBS: Record<string, (ctx: Ctx) => void> = {
  ailab(ctx) {
    rect(ctx, 0, 0, 64, 36, '#3b4a5c');
    rect(ctx, 0, 28, 64, 8, '#2c3846');
    // server rack
    rect(ctx, 6, 6, 16, 24, '#1f2630');
    for (let i = 0; i < 5; i++) {
      rect(ctx, 8, 8 + i * 4, 12, 3, '#2e3947');
      rect(ctx, 17, 9 + i * 4, 1, 1, i % 2 ? '#5eead4' : '#f2c14e');
      rect(ctx, 15, 9 + i * 4, 1, 1, '#7ee081');
    }
    // door with RFID reader
    rect(ctx, 34, 5, 16, 25, '#8a5a3c');
    rect(ctx, 36, 7, 12, 21, '#a36b47');
    rect(ctx, 45, 17, 2, 2, '#f2c14e');
    rect(ctx, 52, 14, 4, 6, '#1f2630');
    rect(ctx, 53, 15, 2, 1, '#7ee081');
    // card being scanned
    rect(ctx, 57, 15, 5, 3, '#efe6d2');
    rect(ctx, 58, 16, 2, 1, '#2f5d62');
    // signal waves
    rect(ctx, 56, 12, 1, 1, '#7ee081'); rect(ctx, 57, 11, 1, 1, '#7ee081');
  },
  saw(ctx) {
    rect(ctx, 0, 0, 64, 36, '#d9c7a7');
    rect(ctx, 0, 29, 64, 7, '#a88f6a');
    // machine body
    rect(ctx, 8, 10, 40, 19, '#e0a030');
    rect(ctx, 8, 10, 40, 2, '#f2c14e');
    rect(ctx, 12, 14, 32, 10, '#3a3a40');
    // band saw blade loop
    rect(ctx, 14, 16, 28, 1, '#c9cdd2'); rect(ctx, 14, 22, 28, 1, '#c9cdd2');
    rect(ctx, 14, 16, 1, 7, '#c9cdd2'); rect(ctx, 41, 16, 1, 7, '#c9cdd2');
    for (let i = 15; i < 41; i += 2) rect(ctx, i, 23, 1, 1, '#9aa0a6');
    // crack
    rect(ctx, 28, 22, 1, 1, '#d1495b'); rect(ctx, 29, 23, 1, 1, '#d1495b'); rect(ctx, 30, 22, 1, 1, '#d1495b');
    // detection box
    brackets(ctx, 25, 19, 9, 7, '#7ee081');
    rect(ctx, 25, 16, 12, 3, '#7ee081');
    rect(ctx, 26, 17, 8, 1, '#1f2630');
    // control panel
    rect(ctx, 50, 12, 8, 12, '#3a3a40');
    rect(ctx, 51, 13, 6, 4, '#5eead4');
    rect(ctx, 52, 19, 2, 2, '#d1495b');
  },
  aero(ctx) {
    // bird's-eye view: fields, roads, cars with detections
    rect(ctx, 0, 0, 64, 36, '#6f9a4e');
    rect(ctx, 0, 0, 22, 14, '#83ad5c'); rect(ctx, 40, 22, 24, 14, '#5d8a42');
    rect(ctx, 0, 16, 64, 5, '#5b5f66'); rect(ctx, 28, 0, 5, 36, '#5b5f66');
    for (let i = 2; i < 64; i += 6) rect(ctx, i, 18, 3, 1, '#e9e3d6');
    rect(ctx, 44, 4, 10, 8, '#c4572e'); rect(ctx, 44, 4, 10, 2, '#e07a5f');
    const cars: [number, number, string][] = [[8, 17, '#e9e3d6'], [19, 19, '#2f5d62'], [29, 6, '#f2c14e'], [50, 17, '#d1495b']];
    for (const [x, y, c] of cars) {
      const vertical = x === 29;
      const w = vertical ? 2 : 3, h = vertical ? 3 : 2;
      rect(ctx, x, y, w, h, c);
      brackets(ctx, x - 2, y - 2, w + 4, h + 4, '#f2a33a', 2);
    }
    // shadow of the aircraft
    rect(ctx, 10, 27, 6, 1, 'rgba(0,0,0,.25)'); rect(ctx, 12, 26, 2, 3, 'rgba(0,0,0,.25)');
  },
  translation(ctx) {
    rect(ctx, 0, 0, 64, 36, '#e9dcc4');
    // source + translation documents
    for (const [x, c] of [[5, '#fffdf8'], [35, '#fffdf8']] as const) {
      rect(ctx, x + 1, 5, 24, 27, '#b9a888');
      rect(ctx, x, 4, 24, 27, c);
      rect(ctx, x, 4, 24, 3, x === 5 ? '#2f5d62' : '#c4572e');
    }
    const lines = [16, 20, 12, 18, 14, 19];
    lines.forEach((w, i) => {
      rect(ctx, 8, 10 + i * 3, w, 1, '#9b8f80');
      rect(ctx, 38, 10 + i * 3, w - 2, 1, '#9b8f80');
    });
    // flagged phrase + suggested fix
    rect(ctx, 44, 15, 10, 3, '#f2c14e'); rect(ctx, 44, 16, 10, 1, '#d1495b');
    rect(ctx, 30, 16, 3, 1, '#2b1d16'); rect(ctx, 32, 15, 1, 3, '#2b1d16');
    // feedback bubble
    rect(ctx, 41, 23, 20, 8, '#2f5d62');
    rect(ctx, 43, 25, 10, 1, '#fffdf8'); rect(ctx, 43, 27, 14, 1, '#fffdf8');
    rect(ctx, 44, 31, 3, 2, '#2f5d62');
    rect(ctx, 56, 25, 1, 1, '#7ee081'); rect(ctx, 57, 26, 1, 1, '#7ee081'); rect(ctx, 58, 25, 1, 1, '#7ee081'); rect(ctx, 59, 24, 1, 1, '#7ee081');
  },
  decyra(ctx) {
    rect(ctx, 0, 0, 64, 36, '#1f2a3a');
    for (let x = 0; x < 64; x += 4) for (let y = 0; y < 36; y += 4) rect(ctx, x, y, 1, 1, '#2c3a4f');
    // decision node
    rect(ctx, 28, 14, 8, 8, '#f2a33a'); rect(ctx, 29, 15, 6, 6, '#f2c14e');
    rect(ctx, 31, 16, 2, 3, '#2b1d16'); rect(ctx, 31, 20, 2, 1, '#2b1d16');
    // synthetic personas with reactions
    const people: [number, number, string, string][] = [
      [6, 4, '#e8b48a', '#7ee081'], [6, 24, '#c98e66', '#d1495b'], [50, 4, '#f0c8a0', '#7ee081'],
      [50, 24, '#a87454', '#f2c14e'], [18, 13, '#e0a882', '#7ee081'], [40, 13, '#b98260', '#f2c14e'],
    ];
    for (const [x, y, skin, mood] of people) {
      const cx = x + 4, cy = y + 4;
      const tx = cx < 32 ? 28 : 36;
      for (let i = 0; i <= 6; i++) {
        const px = cx + ((tx - cx) * i) / 6, py = cy + ((18 - cy) * i) / 6;
        if (i % 2) rect(ctx, px, py, 1, 1, '#4b5d78');
      }
      rect(ctx, x + 2, y, 4, 2, '#2a1a14');
      rect(ctx, x + 2, y + 2, 4, 3, skin);
      rect(ctx, x + 1, y + 5, 6, 3, '#5b7fa3');
      rect(ctx, x + 7, y, 2, 2, mood);
    }
  },
  aila(ctx) {
    rect(ctx, 0, 0, 64, 36, '#f3e3c7');
    rect(ctx, 0, 27, 64, 9, '#c08a5c');
    for (let x = 0; x < 64; x += 8) rect(ctx, x, 27, 1, 9, '#a8754a');
    // table
    rect(ctx, 44, 20, 18, 2, '#8a4e34'); rect(ctx, 46, 22, 2, 6, '#8a4e34'); rect(ctx, 58, 22, 2, 6, '#8a4e34');
    rect(ctx, 50, 17, 3, 3, '#fffdf8'); rect(ctx, 55, 18, 4, 2, '#c4572e');
    // robot
    rect(ctx, 20, 5, 16, 11, '#fffdf8'); rect(ctx, 20, 5, 16, 1, '#e4d9c4');
    rect(ctx, 22, 7, 12, 7, '#1f2630');
    rect(ctx, 24, 9, 2, 2, '#5eead4'); rect(ctx, 30, 9, 2, 2, '#5eead4');
    rect(ctx, 26, 12, 4, 1, '#5eead4');
    rect(ctx, 27, 3, 2, 2, '#9aa0a6'); rect(ctx, 27, 2, 2, 1, '#d1495b');
    rect(ctx, 25, 16, 6, 2, '#9aa0a6');
    rect(ctx, 21, 18, 14, 9, '#fffdf8'); rect(ctx, 21, 18, 14, 1, '#e4d9c4');
    rect(ctx, 25, 20, 6, 3, '#2f5d62'); rect(ctx, 26, 21, 1, 1, '#7ee081');
    rect(ctx, 18, 19, 3, 6, '#e4d9c4'); rect(ctx, 35, 19, 3, 6, '#e4d9c4');
    rect(ctx, 20, 27, 16, 3, '#3a3a40'); rect(ctx, 21, 30, 3, 2, '#1c1412'); rect(ctx, 32, 30, 3, 2, '#1c1412');
    // speech bubble
    rect(ctx, 4, 4, 13, 7, '#2f5d62'); rect(ctx, 14, 11, 2, 2, '#2f5d62');
    rect(ctx, 6, 6, 2, 1, '#fffdf8'); rect(ctx, 9, 6, 2, 1, '#fffdf8'); rect(ctx, 12, 6, 2, 1, '#fffdf8');
    rect(ctx, 6, 8, 6, 1, '#fffdf8');
  },
  chatbot(ctx) {
    rect(ctx, 0, 0, 64, 36, '#2b2b33');
    rect(ctx, 4, 3, 56, 30, '#f6efe2');
    rect(ctx, 4, 3, 56, 4, '#2f5d62');
    rect(ctx, 6, 4, 2, 2, '#f2c14e'); rect(ctx, 10, 4, 14, 1, '#fffdf8'); rect(ctx, 10, 5, 8, 1, '#9fc6c9');
    // user question (right)
    rect(ctx, 32, 9, 25, 6, '#c4572e');
    rect(ctx, 34, 11, 18, 1, '#fffdf8'); rect(ctx, 34, 13, 12, 1, '#fffdf8');
    // bot answer (left) with retrieved "sources"
    rect(ctx, 7, 17, 32, 9, '#fffdf8'); rect(ctx, 7, 17, 32, 1, '#e4d9c4');
    rect(ctx, 9, 19, 24, 1, '#5c4a3f'); rect(ctx, 9, 21, 27, 1, '#5c4a3f'); rect(ctx, 9, 23, 15, 1, '#5c4a3f');
    rect(ctx, 26, 23, 4, 2, '#f2a33a'); rect(ctx, 31, 23, 4, 2, '#f2a33a');
    // typing dots
    rect(ctx, 9, 29, 2, 2, '#9b8f80'); rect(ctx, 13, 29, 2, 2, '#9b8f80'); rect(ctx, 17, 29, 2, 2, '#9b8f80');
    // local / offline chip
    rect(ctx, 46, 28, 12, 4, '#3f9b5a'); rect(ctx, 48, 29, 8, 2, '#e3f4e6');
  },
  iha(ctx) {
    const bands = ['#8ecae6', '#9dd2ea', '#acdaee', '#bde3f2', '#cfeaf5', '#e0f1f8'];
    bands.forEach((c, i) => rect(ctx, 0, i * 6, 64, 6, c));
    rect(ctx, 6, 8, 8, 2, '#ffffff'); rect(ctx, 8, 7, 5, 1, '#ffffff');
    rect(ctx, 46, 27, 10, 2, '#ffffff'); rect(ctx, 48, 26, 5, 1, '#ffffff');
    // opponent UAV silhouette
    const cx = 34, cy = 17;
    rect(ctx, cx - 6, cy, 13, 2, '#2b2b33');
    rect(ctx, cx - 1, cy - 4, 3, 10, '#2b2b33');
    rect(ctx, cx - 3, cy + 5, 7, 1, '#2b2b33');
    rect(ctx, cx, cy - 5, 1, 1, '#2b2b33');
    // lock-on
    brackets(ctx, cx - 9, cy - 8, 19, 16, '#d1495b', 4);
    rect(ctx, cx, 2, 1, 5, 'rgba(209,73,91,.6)'); rect(ctx, cx, 28, 1, 6, 'rgba(209,73,91,.6)');
    rect(ctx, 14, cy + 1, 8, 1, 'rgba(209,73,91,.6)'); rect(ctx, 47, cy + 1, 8, 1, 'rgba(209,73,91,.6)');
    rect(ctx, cx - 9, cy - 11, 12, 3, '#d1495b');
  },
};

export function drawThumbs() {
  document.querySelectorAll<HTMLCanvasElement>('canvas[data-thumb]').forEach((c) => {
    const draw = THUMBS[c.dataset.thumb!];
    if (draw) draw(pixelCanvas(c, 64, 36));
  });
}

/** Draws the avatar (or just its head) into a canvas at its native resolution. */
export function drawAvatar(canvas: HTMLCanvasElement, headOnly = false) {
  const h = headOnly ? AVATAR_HEAD_ROWS : AVATAR_H;
  const ctx = pixelCanvas(canvas, AVATAR_W, h);
  for (let r = 0; r < h; r++) {
    const row = AVATAR[r];
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== '.') rect(ctx, c, r, 1, 1, AVATAR_PAL[row[c]]);
    }
  }
}

export function drawAvatars() {
  document.querySelectorAll<HTMLCanvasElement>('canvas[data-avatar]').forEach((c) => drawAvatar(c, c.dataset.avatar !== 'full'));
}
