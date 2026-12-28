import assert from 'node:assert/strict';
import test from 'node:test';
import { applyAction, createRoom, EMPTY_TTL, expires, LEASE, makeCards, TRANSFER_AFTER, view } from '../src/lib/tombala/rules.ts';
import { EMOJIS, REACTION_LIMIT, REACTION_WINDOW } from '../src/lib/tombala/shared.ts';
import { memoryStore, updateRoom } from '../src/lib/tombala/store.ts';

const setup = (now = 100_000) => {
  const room = createRoom('ABCD1234', 'host', { name: 'Ayberk', avatar: 0 }, now);
  const run = (credential, action, fields = {}, at = now) =>
    applyAction(room, credential, { action, round: room.round, ...fields }, at);
  const join = (credential, at = now) => run(credential, 'join', { name: credential, avatar: 1 }, at).player;
  return { room, run, join, now };
};

test('40 classic cards have five cells per row, decade columns, sorted numbers and unique sets', () => {
  for (let sample = 0; sample < 8; sample++) {
    const cards = makeCards();
    assert.equal(cards.length, 40);
    const signatures = cards.map(({ rows }) => {
      assert.equal(rows.length, 3);
      for (const row of rows) {
        assert.equal(row.length, 9);
        assert.equal(row.filter(Boolean).length, 5);
      }
      for (let column = 0; column < 9; column++) {
        const values = rows.map(row => row[column]).filter(Boolean);
        assert.ok(values.length);
        assert.deepEqual(values, [...values].sort((a, b) => a - b));
        assert.ok(values.every(n => Math.min(8, Math.floor(n / 10)) === column && n >= 1 && n <= 90));
      }
      const numbers = rows.flat().filter(Boolean).sort((a, b) => a - b);
      assert.equal(new Set(numbers).size, 15);
      return numbers.join(',');
    });
    assert.equal(new Set(signatures).size, 40);
  }
});

test('20 simultaneous players compete for one card, then get distinct cards from the shared pool', async () => {
  const { room, join, now } = setup(Date.now());
  const store = memoryStore();
  const credentials = ['host', ...Array.from({ length: 19 }, (_, i) => 'player-' + i)];
  credentials.slice(1).forEach(name => join(name));
  await store.write(room.code, null, room);
  const pick = (credential, cardId) => updateRoom(store, room.code, (previous, time) => {
    const { player } = applyAction(previous, credential, { action: 'card', cardId, round: 1 }, time);
    return { save: previous, result: player.cardId };
  });

  const same = await Promise.allSettled(credentials.map(credential => pick(credential, 1)));
  assert.equal(same.filter(result => result.status === 'fulfilled').length, 1);
  assert.ok(same.filter(result => result.status === 'rejected').every(result => result.reason.status === 409));
  const remaining = credentials.filter((_, i) => same[i].status === 'rejected');
  const assigned = [1, ...await Promise.all(remaining.map(credential => pick(credential, null)))];
  assert.equal(new Set(assigned).size, 20);
  const saved = JSON.parse(await store.read(room.code));
  assert.equal(view(saved, saved.players[0], now, true).pool.length, 20);
});

test('host draw retries are idempotent and every stone is unique, with card marking preserved', () => {
  const { room, run, join, now } = setup();
  const host = room.players[0];
  const other = join('Dost');
  run('host', 'card', { cardId: 1 });
  run('host', 'card', { cardId: 3 });
  assert.equal(host.cardId, 3);
  run('Dost', 'card', { cardId: 1 });
  run('host', 'color', { color: 'ruby' });
  run('Dost', 'color', { color: 'pine' });
  run('host', 'ready', { ready: true });
  run('Dost', 'ready', { ready: true });
  run('host', 'start', { teamName: 'Kar Ekibi' });
  assert.throws(() => run('Dost', 'draw', { expected: 0 }), { status: 403 });
  assert.throws(() => run('Dost', 'card', { cardId: 2 }), { status: 409 });
  assert.throws(() => run('Dost', 'mark', { number: 90 }), { status: 409 });
  let time = now;
  while (room.drawn.length < 90) {
    const expected = room.drawn.length;
    time += 600;
    run('host', 'draw', { expected }, time);
    run('host', 'draw', { expected }, time);
    assert.equal(room.drawn.length, expected + 1);
  }
  run('host', 'draw', { expected: 90 }, time + 600);
  assert.equal(room.drawn.length, 90);
  assert.equal(new Set(room.drawn).size, 90);
  assert.equal(room.phase, 'playing');
  assert.deepEqual(room.winners, [[], [], []]);
  const number = room.cards[0].rows.flat().find(n => room.drawn.includes(n));
  run('Dost', 'mark', { number }, time);
  run('Dost', 'mark', { number }, time + 2);
  const returning = run('Dost', 'join', { name: 'Başka isim', avatar: 2 }, time + 4000).player;
  assert.equal(returning.id, other.id);
  const display = view(room, returning, time + 4000, true);
  assert.equal(display.card.id, 1);
  assert.deepEqual(display.marks, [number]);
  assert.equal(display.pool, null);
  assert.doesNotMatch(JSON.stringify(display), /credential/);
});

test('a card color is required before ready and only the transition into ready emits a burst', () => {
  const { room, run, now } = setup();
  const host = room.players[0];
  run('host', 'card', { cardId: null });
  assert.equal(view(room, host, now, false).cardColor, null);
  assert.throws(() => run('host', 'ready', { ready: true }), { status: 409 });
  assert.throws(() => run('host', 'color', { color: 'invalid' }), { status: 400 });
  run('host', 'color', { color: 'ruby' });
  assert.equal(view(room, host, now, false).cardColor, 'ruby');
  run('host', 'ready', { ready: true });
  run('host', 'ready', { ready: true });
  assert.deepEqual(room.events.map(event => event.kind), ['ready']);
  run('host', 'color', { color: 'blue' });
  assert.equal(host.ready, false);
  run('host', 'ready', { ready: true });
  const nextCard = room.cards.find(card => card.id !== host.cardId);
  run('host', 'card', { cardId: nextCard.id });
  assert.equal(host.cardColor, null);
  assert.equal(host.ready, false);
});

function claimSetup(now = 100_000) {
  const game = setup(now);
  const { room, join } = game;
  room.players[0].cardId = 1;
  join('guest').cardId = 2;
  room.phase = 'playing';
  room.cards = [
    { id: 1, rows: [[1, 2, 3, 4, 5, 0], [6, 7, 8, 9, 10], [11, 12, 13, 14, 15]] },
    { id: 2, rows: [[1, 2, 3, 4, 5, 0], [6, 7, 8, 9, 10], [11, 12, 13, 14, 16]] },
  ];
  room.drawn = Array.from({ length: 16 }, (_, i) => i + 1);
  return game;
}

test('marks unlock claim buttons and only an explicit valid Tombala claim ends the round', () => {
  const { room, run, now } = claimSetup();
  const host = room.players[0];
  assert.throws(() => run('host', 'claim', { stage: 0 }), { status: 409 });
  for (const number of [1, 2, 3, 4, 5]) run('host', 'mark', { number });
  assert.deepEqual(view(room, host, now, false).claims, [0]);
  assert.deepEqual(room.winners, [[], [], []]);
  assert.throws(() => run('host', 'claim', { stage: 1 }), { status: 409 });
  run('host', 'claim', { stage: 0 });
  run('host', 'claim', { stage: 0 });
  assert.equal(room.events.length, 1);
  for (let number = 6; number <= 15; number++) run('host', 'mark', { number });
  assert.deepEqual(view(room, host, now, false).claims, [1, 2]);
  assert.equal(room.phase, 'playing');
  run('host', 'claim', { stage: 1 });
  run('host', 'claim', { stage: 2 });
  assert.equal(room.phase, 'results');
  assert.deepEqual(room.winners.map(winners => winners.length), [1, 1, 1]);
  assert.equal(room.events.filter(event => event.kind === 'claim').length, 3);
  assert.throws(() => run('guest', 'mark', { number: 1 }), { status: 409 });
  run('host', 'next');
  assert.equal(room.round, 2);
  assert.ok(room.players.every(player => player.cardId === null && player.cardColor === null &&
    !player.ready && player.marks.length === 0));
});

test('simultaneous valid claims award each stage to a single winner', async () => {
  const { room, run } = claimSetup(Date.now());
  for (const player of room.players) {
    const card = room.cards.find(c => c.id === player.cardId);
    for (const number of card.rows.flat().filter(Boolean)) run(player.credential, 'mark', { number });
  }
  const store = memoryStore();
  await store.write(room.code, null, room);
  const claim = (credential, stage) => updateRoom(store, room.code, (previous, now) => {
    const { player, changed } = applyAction(previous, credential, { action: 'claim', round: 1, stage }, now);
    return { save: changed ? previous : undefined, result: player.id };
  });
  for (const stage of [0, 1, 2]) {
    const race = await Promise.allSettled([claim('host', stage), claim('guest', stage)]);
    assert.equal(race.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(race.find(result => result.status === 'rejected').reason.status, 409);
    const saved = JSON.parse(await store.read(room.code));
    assert.deepEqual(saved.winners[stage].map(winner => winner.id), [race.find(result => result.status === 'fulfilled').value]);
  }
  const saved = JSON.parse(await store.read(room.code));
  assert.equal(saved.phase, 'results');
  assert.equal(saved.events.length, 3);
});

test('moderator grace period, reconnection, join order, voluntary transfer and empty-room expiry', () => {
  const { room, run, join, now } = setup();
  const host = room.players[0];
  const first = join('Önce', now + 100);
  const second = join('Sonra', now + 200);
  room.phase = 'playing';
  const duringGrace = now + LEASE + 12_000;
  run('Sonra', 'sync', {}, duringGrace);
  assert.equal(room.hostId, host.id);
  assert.equal(view(room, second, duringGrace, false).hostOnline, false);
  assert.throws(() => run('Sonra', 'draw', { expected: 0 }, duringGrace), { status: 403 });
  const hostBack = duringGrace + 100;
  assert.equal(run('host', 'sync', {}, hostBack).player.id, host.id);
  const due = hostBack + LEASE + TRANSFER_AFTER;
  run('Önce', 'sync', {}, due - 400);
  run('Sonra', 'sync', {}, due - 200);
  assert.equal(room.hostId, host.id);
  run('Sonra', 'sync', {}, due);
  assert.equal(room.hostId, first.id);
  run('Önce', 'transfer', { playerId: second.id }, due + 300);
  assert.equal(room.hostId, second.id);
  assert.equal(expires(room), second.seen + LEASE + EMPTY_TTL);
});

test('reactions allow five fast clicks, ignore excess quietly, and recover when the window clears', () => {
  const { room, run, join, now } = setup();
  const host = room.players[0];
  const guest = join('guest');
  for (let i = 0; i < REACTION_LIMIT; i++) {
    run('host', 'emoji', { emoji: EMOJIS[i].key }, now + i * 20);
  }

  const blockedAt = now + 300;
  const blocked = run('host', 'emoji', { emoji: EMOJIS[5].key }, blockedAt);
  assert.equal(blocked.changed, false);
  assert.equal(room.events.length, REACTION_LIMIT);
  assert.equal(view(room, host, blockedAt, false).reactionWaitMs, REACTION_WINDOW - 300);
  assert.equal(view(room, guest, blockedAt, false).reactionWaitMs, 0);
  run('guest', 'emoji', { emoji: EMOJIS[7].key }, blockedAt);
  assert.equal(room.events.length, REACTION_LIMIT + 1);

  run('host', 'emoji', { emoji: EMOJIS[8].key }, now + REACTION_WINDOW);
  assert.equal(room.events.at(-1).label, EMOJIS[8].key);
  assert.equal(view(room, host, now + REACTION_WINDOW, false).reactionWaitMs, 20);
});

test('the moderator names the team before starting and after a new round can keep or change it', () => {
  const { room, run, join, now } = setup();
  const guest = join('Dost');
  const host = room.players[0];

  run('host', 'card', { cardId: 1 });
  run('Dost', 'card', { cardId: 2 });
  run('host', 'color', { color: 'blue' });
  run('Dost', 'color', { color: 'teal' });
  run('host', 'ready', { ready: true });
  run('host', 'ready', { ready: false });
  assert.equal(view(room, guest, now, false).players[0].ready, false);
  run('host', 'ready', { ready: true });
  run('Dost', 'ready', { ready: true });
  assert.throws(() => run('Dost', 'start', { teamName: 'Kar' }), { status: 403 });
  assert.throws(() => run('host', 'start', { teamName: '   ' }), { status: 400 });
  assert.throws(() => run('host', 'start', { teamName: 'A'.repeat(33) }), { status: 400 });
  assert.equal(room.phase, 'lobby');
  run('host', 'start', { teamName: '  Kar   Ekibi  ' });
  assert.equal(view(room, guest, now, false).teamName, 'Kar Ekibi');
  assert.throws(() => run('host', 'mode', { assisted: true }), { status: 400 });

  room.phase = 'results';
  run('host', 'next');
  assert.equal(view(room, host, now, false).teamName, 'Kar Ekibi');
  assert.ok(room.players.every(player => !player.ready));
});
