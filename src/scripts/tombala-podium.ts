import { STAGES, type RoomView, type Winner } from '../lib/tombala/shared';
import { drawVillager } from './winter-art';

interface PodiumCard {
  title: string;
  winners: Winner[];
  x: number;
  width: number;
  color: string;
  featured?: boolean;
}

function cardRows(card: PodiumCard) {
  const columns = Math.max(1, Math.min(card.featured ? 3 : 2, card.winners.length));
  return { columns, rows: Math.max(1, Math.ceil(card.winners.length / columns)) };
}

export async function winnerImage(room: RoomView): Promise<Blob> {
  await document.fonts.load('700 32px "Pixelify Sans"').catch(() => []);
  const canvas = document.createElement('canvas');
  canvas.width = 840;

  const [first, second, winner] = room.winners;
  const main: PodiumCard = {
    title: winner.length > 1 ? 'Kazananlar' : 'Kazanan',
    winners: winner, x: 170, width: 500, color: '#ffe5a5', featured: true,
  };
  const sides: PodiumCard[] = [
    { title: STAGES[0].slice(0, -1), winners: first, x: 27, width: 383, color: '#d5e3ec' },
    { title: STAGES[1].slice(0, -1), winners: second, x: 430, width: 383, color: '#ecd4c7' },
  ];

  const mainTop = 122;
  const mainHeight = 68 + cardRows(main).rows * 128;
  const sidesTop = mainTop + mainHeight + 20;
  const sidesHeight = 52 + Math.max(...sides.map(card => cardRows(card).rows)) * 90;
  canvas.height = sidesTop + sidesHeight + 27;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2b1d16';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff8df';
  ctx.fillRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.fillStyle = '#263b59';
  ctx.fillRect(8, 8, canvas.width - 16, 93);
  ctx.fillStyle = '#fff5dd';
  ctx.font = '700 36px system-ui, sans-serif';
  ctx.fillText(room.teamName, canvas.width / 2, 66, canvas.width - 70);

  const sprite = document.createElement('canvas');
  sprite.width = 16;
  sprite.height = 21;
  const small = sprite.getContext('2d')!;

  function drawCard(card: PodiumCard, top: number, height: number) {
    const center = card.x + card.width / 2;
    ctx.fillStyle = card.color;
    ctx.fillRect(card.x, top, card.width, height);
    ctx.strokeStyle = '#2b1d16';
    ctx.lineWidth = 4;
    ctx.strokeRect(card.x, top, card.width, height);
    ctx.fillStyle = '#2b1d16';
    ctx.font = card.featured ? '700 36px "Pixelify Sans", monospace' : '700 27px "Pixelify Sans", monospace';
    ctx.fillText(card.title, center, top + (card.featured ? 46 : 36));

    if (!card.winners.length) {
      ctx.font = '600 20px system-ui, sans-serif';
      ctx.fillText('İlan edilmedi', center, top + 93);
      return;
    }

    const { columns } = cardRows(card);
    const step = (card.width - 24) / Math.max(1, columns);
    const scale = card.featured ? 4 : 2;
    const rowHeight = card.featured ? 128 : 90;
    card.winners.forEach((player, index) => {
      const row = Math.floor(index / columns);
      const rowSize = Math.min(columns, card.winners.length - row * columns);
      const x = center + (index % columns - (rowSize - 1) / 2) * step;
      const y = top + (card.featured ? 58 : 48) + row * rowHeight;
      small.clearRect(0, 0, 16, 21);
      drawVillager(small, 0, 0, player.avatar);
      ctx.drawImage(sprite, x - 8 * scale, y, 16 * scale, 21 * scale);
      ctx.font = card.featured ? '700 26px system-ui, sans-serif' : '700 20px system-ui, sans-serif';
      ctx.fillText(player.name, x, y + 21 * scale + (card.featured ? 26 : 22), step - 8);
    });
  }

  drawCard(main, mainTop, mainHeight);
  for (const card of sides) drawCard(card, sidesTop, sidesHeight);

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG oluşturulamadı.')), 'image/png');
  });
}
