const festiveColors = ['#f7c950', '#ee506c', '#70d8d5', '#b995f5', '#f98e49', '#fff1ba', '#75d39c'];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function burst(target: Element, options: {
  count: number; radius: number; duration: number; x?: string; y?: string; delay?: number; streamers?: boolean;
}) {
  const effect = document.createElement('span');
  effect.className = 'tombala-burst';
  effect.setAttribute('aria-hidden', 'true');
  if (options.x) effect.style.left = options.x;
  if (options.y) effect.style.top = options.y;
  const delay = options.delay ?? 0;
  for (let i = 0; i < options.count; i++) {
    const piece = document.createElement('i');
    const angle = (i + Math.random() * .8) * 2 * Math.PI / options.count;
    const speed = options.radius * (.45 + Math.random() * .55);
    const size = options.streamers ? 5 + Math.random() * 6 : 3 + Math.random() * 4;
    piece.style.setProperty('--dx', Math.cos(angle) * speed + 'px');
    piece.style.setProperty('--dy', Math.sin(angle) * speed + 'px');
    piece.style.setProperty('--fall', options.radius * .45 + 'px');
    piece.style.setProperty('--spin', (Math.random() * 700 - 350) + 'deg');
    piece.style.setProperty('--duration', options.duration + 'ms');
    piece.style.setProperty('--delay', delay + 'ms');
    piece.style.width = size + 'px';
    piece.style.height = size * (options.streamers ? 1.7 : 1) + 'px';
    piece.style.background = festiveColors[i % festiveColors.length];
    effect.append(piece);
  }
  target.append(effect);
  setTimeout(() => effect.remove(), options.duration + delay + 60);
}

export function readyBurst(avatar: Element) {
  if (reducedMotion.matches) return;
  burst(avatar, { count: 18, radius: 43, duration: 760 });
}

export function winFireworks(layer: Element, tombala: boolean) {
  if (reducedMotion.matches) return;
  const radius = Math.min(innerWidth, innerHeight) * .4;
  burst(layer, { count: 32, radius, x: '24%', y: '33%', duration: 1250 });
  burst(layer, { count: 36, radius, x: '76%', y: '30%', duration: 1350, delay: 120 });
  burst(layer, { count: 44, radius: radius * 1.3, x: '50%', y: '49%', duration: 1600, delay: 180, streamers: true });
  if (tombala) {
    burst(layer, { count: 54, radius: radius * 1.6, x: '50%', y: '23%', duration: 1800, delay: 330, streamers: true });
  }
}
