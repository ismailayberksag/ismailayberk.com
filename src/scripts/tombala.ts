import { CARD_COLORS, EMOJIS, REACTION_LIMIT, STAGES, type Card, type RoomView } from '../lib/tombala/shared';
import { avatarCanvas, winterVillage } from './winter-art';
import { winnerImage } from './tombala-podium';
import { readyBurst, winFireworks } from './tombala-effects';

const root = document.querySelector<HTMLElement>('#tombala')!;
const find = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
const form = find<HTMLFormElement>('[data-entry-form]');
const entry = find('[data-entry]');
const roomPanel = find('[data-room]');
const message = find('[data-message]');
const startForm = find<HTMLFormElement>('[data-start-form]');
const startButton = startForm.querySelector<HTMLButtonElement>('button[type=submit]')!;
const teamName = startForm.elements.namedItem('teamName') as HTMLInputElement;
const villagersLayer = find('[data-villagers]');
const header = find('.winter-header');
const transfer = find<HTMLSelectElement>('[data-transfer]');
const pool = find('[data-pool]');
const button = (action: string) => find<HTMLButtonElement>('[data-action="' + action + '"]');
const initialCode = (new URL(location.href).searchParams.get('oda') ?? '').toUpperCase();
const codeField = form.elements.namedItem('code') as HTMLInputElement;

const ts = (code: string) => 'tombala-session:' + code;
const remembered = new Map<string, string>();
function stored(key: string) {
  try { return localStorage.getItem(key) ?? remembered.get(key); }
  catch { return remembered.get(key); }
}
function save(key: string, value: string) {
  remembered.set(key, value);
  try { localStorage.setItem(key, value); } catch { /* The active page can still play. */ }
}
function createToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('');
}

const elem = <K extends keyof HTMLElementTagNameMap>(tag: K, text?: string) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
};
const setText = (selector: string, text: string) => {
  const element = find(selector);
  if (element.textContent !== text) element.textContent = text;
};
const keys = new Map<string, string>();
function refreshPart(key: string, data: unknown, draw: () => void) {
  const signature = JSON.stringify(data);
  if (keys.get(key) === signature) return;
  keys.set(key, signature);
  draw();
}

let room: RoomView | null = null;
let code = initialCode;
let token = stored(ts(code)) ?? '';
let browsing = false;
let inAction = false;
let syncing: Promise<void> | null = null;
let reconnecting = false;
let resume = !!(code && token);
let lastEvent: number | null = null;
let lane = 0;
let preferStart = false;
let reactionQueue = Promise.resolve();
let pendingReactions = 0;
let reactionsResumeAt = 0;

winterVillage(find<HTMLCanvasElement>('[data-village]'), top => {
  villagersLayer.style.top = top + 'px';
  positionRoom();
});
const squareObserver = new ResizeObserver(positionRoom);
squareObserver.observe(villagersLayer);
squareObserver.observe(header);

function positionRoom() {
  const squareBottom = (parseFloat(villagersLayer.style.top) || 0) + villagersLayer.offsetHeight;
  const headerBottom = header.offsetTop + header.offsetHeight;
  roomPanel.style.marginTop = Math.max(0, squareBottom - headerBottom + 14) + 'px';
}
root.querySelectorAll<HTMLElement>('[data-avatar-choice]').forEach(node => {
  node.prepend(avatarCanvas(Number(node.dataset.avatarChoice)));
});
codeField.value = initialCode;

function notice(text = '', error = false) {
  message.textContent = text;
  message.hidden = !text;
  message.classList.toggle('error', error);
}

class RequestError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function request(action: string, input: Record<string, unknown> = {}) {
  const response = await fetch('/api/tombala', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ action, code, round: room?.round, pool: browsing, ...input }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new RequestError('Odaya şu anda ulaşılamıyor. Tekrar dene.', 503);
  }
  const data = await response.json();
  if (!response.ok) throw new RequestError(data.error, response.status);
  const next: RoomView = data;
  if (!room || room.code !== next.code) reactionsResumeAt = 0;
  if (next.reactionWaitMs > 0) reactionsResumeAt = Math.max(reactionsResumeAt, Date.now() + next.reactionWaitMs);
  if (room && next.revision < room.revision) return;
  if (reconnecting) notice();
  reconnecting = false;
  room = next;
  render(next);
}

function cardGrid(card: Card, game?: RoomView) {
  const grid = elem('span');
  grid.className = 'card-grid';
  const color = CARD_COLORS.find(option => option.id === game?.cardColor);
  if (color) grid.style.setProperty('--card-ink', color.ink);
  for (const value of card.rows.flat()) {
    const marked = !!game?.marks.includes(value);
    const canMark = game && game.phase === 'playing' && value !== 0 && !marked;
    const cell = canMark ? elem('button', String(value)) : elem('span', value ? String(value) : undefined);
    if (!value) cell.className = 'blank';
    if (marked) { cell.className = 'marked'; cell.setAttribute('aria-label', value + ' kapalı'); }
    if (cell instanceof HTMLButtonElement) {
      cell.type = 'button';
      cell.dataset.action = 'mark';
      cell.dataset.value = String(value);
      cell.setAttribute('aria-label', value + ' sayısını kapat');
    }
    grid.append(cell);
  }
  return grid;
}

function renderPlayers(current: RoomView) {
  refreshPart('players', [current.players, current.hostId, current.phase], () => {
    const villagers = current.players.map(player => {
      const item = elem('li');
      item.dataset.player = player.id;
      item.classList.toggle('offline', !player.online);
      if (current.phase === 'lobby') item.dataset.ready = String(player.online && player.ready);
      const title = player.id === current.hostId ? ' · Moderatör' : '';
      const state = !player.online ? ' · Bağlantı kesildi'
        : current.phase === 'lobby' ? (player.ready ? ' · Hazır' : ' · Bekliyor')
        : player.hasCard ? '' : ' · İzleyici';
      item.title = player.name + title + state;
      const nickname = elem('b', player.name + (title ? ' ★' : '') + (current.phase === 'lobby' && player.ready ? ' ✓' : ''));
      nickname.setAttribute('aria-label', item.title);
      item.append(nickname, avatarCanvas(player.avatar));
      return item;
    });
    villagersLayer.replaceChildren(...villagers);
  });
  const candidates = current.players.filter(player => player.online && player.id !== current.me);
  refreshPart('transfer', candidates.map(({ id, name }) => [id, name]), () => {
    const selected = transfer.value;
    transfer.replaceChildren(...candidates.map(player => new Option(player.name, player.id)));
    if (candidates.some(player => player.id === selected)) transfer.value = selected;
  });
  return candidates.length > 0;
}

function renderBoard(current: RoomView) {
  refreshPart('stones', current.drawn, () => {
    const last = current.drawn.at(-1);
    setText('[data-last]', last ? String(last) : '–');
    setText('[data-remaining]', String(90 - current.drawn.length));
    setText('[data-history]', current.drawn.length ? current.drawn.join(' · ') : 'Henüz taş çekilmedi.');
    const stones = new Set(current.drawn);
    find('[data-board]').replaceChildren(...Array.from({ length: 90 }, (_, index) => {
      const n = index + 1;
      const stone = elem('span', String(n));
      if (stones.has(n)) {
        stone.className = last === n ? 'latest' : 'drawn';
        stone.setAttribute('aria-label', n + (last === n ? ', son taş' : ', çekildi'));
      }
      return stone;
    }));
  });
  refreshPart('stage-winners', current.winners, () => {
    find('[data-stage-winners]').replaceChildren(...current.winners.flatMap((winners, index) =>
      winners.length ? [elem('li', STAGES[index] + ' ' + winners.map(person => person.name).join(', '))] : []));
    setText('[data-winner-label]', current.winners[2].length > 1 ? 'Kazananlar' : 'Kazanan');
    current.winners.forEach((winners, stage) => {
      const list = find('[data-winner-stage="' + stage + '"]');
      list.hidden = !winners.length;
      list.replaceChildren(...winners.map(winner => {
        const name = elem('li');
        name.append(avatarCanvas(winner.avatar), elem('span', winner.name));
        return name;
      }));
      const unclaimed = root.querySelector<HTMLElement>('[data-unclaimed-stage="' + stage + '"]');
      if (unclaimed) unclaimed.hidden = winners.length > 0;
    });
  });
}

function showEvents(current: RoomView) {
  if (lastEvent === null) {
    let previous = NaN;
    try { previous = Number(sessionStorage.getItem('tombala-events:' + current.code) ?? NaN); } catch { /* optional */ }
    lastEvent = Number.isFinite(previous) && previous <= current.eventId ? previous : current.eventId;
  }
  for (const event of current.events) {
    if (event.id <= lastEvent) continue;
    if (event.kind === 'ready') {
      if (current.phase === 'lobby') {
        const avatar = Array.from(villagersLayer.children).find(item => (item as HTMLElement).dataset.player === event.player.id);
        if (avatar) readyBurst(avatar);
      }
      continue;
    }
    if (event.kind === 'claim' || STAGES.some(stage => stage === event.label)) {
      setText('[data-announcement]', event.player.name + ' · ' + event.label);
      winFireworks(find('[data-floats]'), event.label === STAGES[2]);
    }
    const float = elem('div');
    const emoji = EMOJIS.some(option => option.key === event.label);
    float.className = 'winter-float';
    float.style.setProperty('--lane', (6 + (lane++ * 19) % 63) + '%');
    float.append(avatarCanvas(event.player.avatar), elem('span', event.player.name),
      emoji ? elem('span', event.label) : elem('strong', event.label));
    if (emoji) float.lastElementChild?.classList.add('winter-emoji');
    find('[data-floats]').append(float);
    setTimeout(() => float.remove(), 3_750);
  }
  lastEvent = current.eventId;
  try { sessionStorage.setItem('tombala-events:' + current.code, String(lastEvent)); } catch { /* optional */ }
}

function render(current: RoomView) {
  const lobby = current.phase === 'lobby';
  const host = current.hostId === current.me;
  const me = current.players.find(player => player.id === current.me)!;
  const ready = current.players.filter(player => player.online).every(player => player.ready);
  if (!lobby) browsing = false;
  const candidates = renderPlayers(current);
  entry.hidden = true;
  roomPanel.hidden = false;
  villagersLayer.hidden = false;
  find('[data-room-nav]').hidden = false;
  find('[data-reactions]').hidden = false;
  setText('[data-room-badge]', current.code);
  setText('[data-room-title]', current.teamName || 'Meydan');
  setText('[data-room-summary]', current.players.filter(player => player.online).length + '/20 bağlı');
  const moderator = current.players.find(player => player.id === current.hostId)!;
  const hostStatus = current.hostOnline ? 'Moderatör ' + moderator.name + '.'
    : 'Moderatörün bağlantısı kesildi. Dönmezse yetki devredilecek.';
  setText('[data-room-note]', hostStatus + (lobby ? ' Bağlı herkes kartını ve rengini seçip hazır olduğunda tur başlayabilir.' : ''));
  find('[data-host-tools]').hidden = !host || !candidates;

  find('[data-lobby-actions]').hidden = !lobby;
  find('[data-card-colors]').hidden = !lobby || !current.card;
  root.querySelectorAll<HTMLButtonElement>('[data-action="color"]').forEach(control => {
    control.setAttribute('aria-pressed', String(control.dataset.value === current.cardColor));
  });
  button('ready').disabled = !current.card || !current.cardColor;
  button('ready').setAttribute('aria-pressed', String(me.ready));
  startForm.hidden = !host || !lobby;
  refreshPart('team-name', [current.code, current.round, current.hostId], () => {
    teamName.value = current.teamName;
  });
  startButton.disabled = !ready;
  button('pool').setAttribute('aria-expanded', String(browsing));
  pool.hidden = !browsing;
  find('[data-card-label]').hidden = !current.card;
  setText('[data-card-id]', String(current.card?.id ?? ''));
  setText('[data-card-note]', lobby
    ? (current.card ? 'Kartının rengini seçip hazır ol.' : 'Havuzdan bir kart seç veya rastgele kart al.')
    : !current.card ? 'Bu turu izliyorsun. Yeni turda kart seçebilirsin.'
    : current.phase === 'results' ? 'Tur tamamlandı.'
    : 'Çekilen sayıları kapat. Bir satır tamamlandığında ilan düğmesini kullan.');
  refreshPart('personal', [current.card, current.marks, current.phase, current.cardColor], () => {
    find('[data-card]').replaceChildren(...(current.card ? [cardGrid(current.card, current)] : []));
  });
  const claims = find('[data-claims]');
  claims.hidden = !current.claims.length;
  refreshPart('claims', current.claims, () => {
    claims.replaceChildren(...current.claims.map(stage => {
      const control = elem('button', STAGES[stage].replace('!', ' ilan et'));
      control.type = 'button';
      control.className = 'btn';
      control.dataset.action = 'claim';
      control.dataset.value = String(stage);
      return control;
    }));
  });
  refreshPart('pool', [browsing, current.round, current.pool], () => {
    pool.replaceChildren();
    if (!browsing) return;
    if (!current.pool?.length) {
      pool.append(elem('p', current.pool ? 'Havuzda boş kart yok.' : 'Kartlar yükleniyor…'));
      return;
    }
    for (const card of current.pool) {
      const choice = elem('button', 'Kart ' + card.id);
      choice.className = 'card-choice';
      choice.type = 'button';
      choice.dataset.action = 'pick';
      choice.dataset.value = String(card.id);
      choice.append(cardGrid(card));
      pool.append(choice);
    }
  });

  find('[data-stones]').hidden = lobby;
  find('[data-results]').hidden = current.phase !== 'results';
  find('[data-stage-winners]').hidden = current.phase === 'results';
  setText('[data-results-title]', current.teamName);
  button('draw').hidden = !host || current.phase !== 'playing';
  button('draw').disabled = current.drawn.length >= 90;
  button('next').hidden = !host;
  renderBoard(current);
  showEvents(current);
  if (preferStart && !lobby) {
    preferStart = false;
    find('[data-stones]').scrollIntoView({ block: 'nearest' });
  }
}

function connectionError(error: unknown, recovery: boolean) {
  if (error instanceof RequestError && [401, 404].includes(error.status) && recovery) {
    resume = false;
    room = null;
    roomPanel.hidden = true;
    find('[data-room-nav]').hidden = true;
    find('[data-reactions]').hidden = true;
    find<HTMLDetailsElement>('.room-menu').open = false;
    villagersLayer.hidden = true;
    villagersLayer.replaceChildren();
    entry.hidden = false;
  }
  const unavailable = !(error instanceof RequestError) || error.status >= 500;
  reconnecting = unavailable && resume;
  notice(error instanceof RequestError ? error.message :
    (recovery ? 'Bağlantı kesildi. Odaya yeniden bağlanılıyor…' : 'Bağlantı kurulamadı. Tekrar dene.'), true);
}
function sync() {
  if (!resume || inAction || syncing) return;
  syncing = request('sync').catch(error => connectionError(error, true)).finally(() => { syncing = null; });
}
setInterval(sync, 1_700);
window.addEventListener('online', sync);
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
if (resume) sync();

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (inAction) return;
  inAction = true;
  form.querySelectorAll('button').forEach(control => { control.disabled = true; });
  await syncing;
  const formData = new FormData(form);
  const requested = (event.submitter as HTMLButtonElement | null)?.value;
  const action = (requested === 'join' || (!requested && codeField.value.trim())) ? 'join' : 'create';
  code = codeField.value.trim().toUpperCase();
  const storage = action === 'create' ? 'tombala-pending-create' : ts(code);
  token = stored(storage) ?? createToken();
  save(storage, token);
  try {
    notice();
    await request(action, { name: String(formData.get('name')), avatar: Number(formData.get('avatar')) });
    code = room!.code;
    save(ts(code), token);
    if (action === 'create') save(storage, createToken());
    history.replaceState(null, '', '/tombala?oda=' + code);
    resume = true;
  } catch (error) {
    if (action === 'create' && error instanceof RequestError && error.status === 409) save(storage, createToken());
    connectionError(error, false);
  } finally {
    inAction = false;
    form.querySelectorAll('button').forEach(control => { control.disabled = false; });
  }
});

async function act(action: string, input: Record<string, unknown> = {}, control?: HTMLButtonElement) {
  if (inAction || !room) return;
  inAction = true;
  const round = room.round;
  if (control) control.disabled = true;
  try {
    if (action !== 'claim') await syncing;
    if (!room) return;
    notice();
    await request(action, { ...input, round });
  } catch (error) {
    connectionError(error, true);
  } finally {
    inAction = false;
    if (control) control.disabled = false;
    if (room) render(room);
  }
}

function sendReaction(emoji: string, current: RoomView) {
  if (Date.now() < reactionsResumeAt || pendingReactions >= REACTION_LIMIT) return;
  pendingReactions++;
  reactionQueue = reactionQueue.then(async () => {
    if (room?.code !== current.code || room.round !== current.round || Date.now() < reactionsResumeAt) return;
    await request('emoji', { emoji });
  }).catch(() => {
    // A reaction is optional; the regular room sync handles connection feedback.
  }).finally(() => { pendingReactions--; });
}

startForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!room || inAction || startButton.disabled) return;
  preferStart = true;
  await act('start', { teamName: teamName.value }, startButton);
  preferStart = false;
});
root.addEventListener('click', async event => {
  const control = (event.target as Element).closest<HTMLButtonElement>('button[data-action]');
  if (!room || !control || control.disabled) return;
  const value = control.dataset.value;
  const action = control.dataset.action!;
  if (action === 'emoji') { if (value) sendReaction(value, room); return; }
  if (inAction) return;
  switch (action) {
    case 'invite':
    case 'copy-code': {
      const onlyCode = action === 'copy-code';
      const value = onlyCode ? room.code : new URL('/tombala?oda=' + room.code, location.origin).href;
      try {
        await navigator.clipboard.writeText(value);
        notice(onlyCode ? 'Oda kodu kopyalandı.' : 'Davet bağlantısı kopyalandı.');
      } catch { notice(value); }
      break;
    }
    case 'png': {
      const result = room;
      control.disabled = true;
      try {
        const url = URL.createObjectURL(await winnerImage(result));
        const link = elem('a');
        link.href = url;
        link.download = 'tombala-sonucu.png';
        root.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      } catch { notice('PNG oluşturulamadı. Tekrar dene.', true); }
      finally { control.disabled = false; }
      break;
    }
    case 'pool':
      browsing = !browsing;
      render(room);
      if (browsing) await act('sync');
      break;
    case 'random': await act('card', { cardId: null }, control); break;
    case 'pick': await act('card', { cardId: Number(value) }, control); break;
    case 'color': await act(action, { color: value }, control); break;
    case 'claim': await act(action, { stage: Number(value) }, control); break;
    case 'ready': await act('ready', { ready: !room.players.find(p => p.id === room!.me)!.ready }, control); break;
    case 'draw': await act(action, { expected: room.drawn.length }, control); break;
    case 'mark': {
      const number = Number(value);
      if (room.drawn.includes(number)) await act(action, { number }, control);
      break;
    }
    case 'transfer': await act(action, { playerId: transfer.value }, control); break;
    default: await act(action, {}, control);
  }
});
