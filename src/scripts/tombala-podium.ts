import type { RoomView } from '../lib/tombala/shared';
import { drawVillager } from './winter-art';

export async function winnerImage(room: RoomView): Promise<Blob> {
  await document.fonts.load('700 32px "Pixelify Sans"').catch(() => []);
  const winners = room.winners[2];
  const columns = Math.max(1, Math.min(4, winners.length));
  const rows = Math.max(1, Math.ceil(winners.length / columns));
  const canvas = document.createElement('canvas');
  canvas.width = 840;
  canvas.height = 200 + 132 * rows;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const center = canvas.width / 2;
  ctx.fillStyle = '#2b1d16';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff8df';
  ctx.fillRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.fillStyle = '#263b59';
  ctx.fillRect(8, 8, canvas.width - 16, 93);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff5dd';
  ctx.font = '700 36px system-ui, sans-serif';
  ctx.fillText(room.teamName, center, 66, canvas.width - 70);

  ctx.fillStyle = '#ffe5a5';
  ctx.fillRect(27, 122, canvas.width - 54, canvas.height - 149);
  ctx.strokeStyle = '#2b1d16';
  ctx.lineWidth = 4;
  ctx.strokeRect(27, 122, canvas.width - 54, canvas.height - 149);
  ctx.fillStyle = '#2b1d16';
  ctx.font = '700 32px "Pixelify Sans", monospace';
  ctx.fillText(winners.length > 1 ? 'Kazananlar' : 'Kazanan', center, 170);

  const sprite = document.createElement('canvas');
  sprite.width = 16;
  sprite.height = 21;
  const small = sprite.getContext('2d')!;
  winners.forEach((winner, index) => {
    const row = Math.floor(index / columns);
    const rowSize = Math.min(columns, winners.length - row * columns);
    const x = center + (index % columns - (rowSize - 1) / 2) * 182;
    const y = 190 + row * 132;
    small.clearRect(0, 0, 16, 21);
    drawVillager(small, 0, 0, winner.avatar);
    ctx.drawImage(sprite, x - 24, y, 48, 63);
    ctx.font = '700 23px system-ui, sans-serif';
    ctx.fillText(winner.name, x, y + 94, 170);
  });

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG oluşturulamadı.')), 'image/png');
  });
}
