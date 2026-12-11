import { STAGES, type RoomView } from '../lib/tombala/shared';
import { drawVillager } from './winter-art';

export const PODIUM = [
  { stage: 1, place: 2, height: 78, color: '#cddce7' },
  { stage: 2, place: 1, height: 111, color: '#f4c669' },
  { stage: 0, place: 3, height: 57, color: '#d6a188' },
] as const;

export async function podiumImage(room: RoomView): Promise<Blob> {
  await document.fonts.load('700 30px "Pixelify Sans"').catch(() => []);
  const canvas = document.createElement('canvas');
  const width = 1200;
  const stacks = Math.max(...room.winners.map(winners => Math.ceil(winners.length / 3)));
  const base = 290 + stacks * 128;
  canvas.width = width;
  canvas.height = base + 42;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const ink = '#2b1d16';
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, width, canvas.height);
  ctx.fillStyle = '#e7edf1';
  ctx.fillRect(8, 8, width - 16, canvas.height - 16);
  ctx.fillStyle = '#263b59';
  ctx.fillRect(8, 8, width - 16, 103);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff5dd';
  ctx.font = '700 35px "Pixelify Sans", monospace';
  ctx.fillText('Köy Meydanı Tombalası', width / 2, 55);
  ctx.font = '700 22px "Pixelify Sans", monospace';
  ctx.fillText('Oda ' + room.code + ' · Tur ' + room.round, width / 2, 87);
  const span = 368;

  PODIUM.forEach(({ stage, place, height, color }, index) => {
    const x = 36 + index * (span + 12);
    const y = base - height;
    const winners = room.winners[stage];
    ctx.fillStyle = ink;
    ctx.fillRect(x, y, span, height);
    ctx.fillStyle = color;
    ctx.fillRect(x + 4, y + 4, span - 8, height - 8);
    ctx.fillStyle = ink;
    ctx.font = '700 28px "Pixelify Sans", monospace';
    ctx.fillText(place + '.  ' + STAGES[stage], x + span / 2, y + 38);

    if (!winners.length) {
      ctx.font = '18px sans-serif';
      ctx.fillText('—', x + span / 2, y - 12);
    }
    const sprite = document.createElement('canvas');
    sprite.width = 16;
    sprite.height = 21;
    const small = sprite.getContext('2d')!;
    winners.forEach((winner, i) => {
      const rowIndex = Math.floor(i / 3);
      const rowSize = Math.min(3, winners.length - rowIndex * 3);
      const center = x + span / 2 + ((i % 3) - (rowSize - 1) / 2) * 120;
      const bottom = y - (Math.ceil(winners.length / 3) - rowIndex - 1) * 128;
      small.clearRect(0, 0, 16, 21);
      drawVillager(small, 0, 0, winner.avatar);
      ctx.fillStyle = ink;
      ctx.font = '600 16px sans-serif';
      const lines = [''];
      for (const character of winner.name) {
        const last = lines.length - 1;
        if (ctx.measureText(lines[last] + character).width > 112) lines.push(character);
        else lines[last] += character;
      }
      const baseline = bottom - 10 - (lines.length - 1) * 16;
      ctx.drawImage(sprite, center - 16, baseline - 59, 32, 42);
      lines.forEach((line, i) => ctx.fillText(line, center, baseline + i * 16, 112));
    });
  });

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG oluşturulamadı.')), 'image/png');
  });
}
