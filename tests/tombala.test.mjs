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

test('only manual marks award cinko and Tombala, with ties on the same draw', () => {
  const { room, run, join, now } = setup();
  const other = join('Birlikte');
  room.players[0].cardId = 1;
  other.cardId = 2;
  room.phase = 'playing';
  const firstTwoRows = [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10]];
  room.cards = [
    { id: 1, rows: [...firstTwoRows, [11, 12, 13, 14, 90]] },
    { id: 2, rows: [...firstTwoRows, [11, 16, 17, 18, 90]] },
  ];
  room.drawn = Array.from({ length: 89 }, (_, i) => i + 1);
  const mark = (credential, numbers, at = now) => {
    for (const number of numbers) run(credential, 'mark', { number }, at);
  };
  mark('host', firstTwoRows[0].slice(0, 4));
  assert.deepEqual(room.winners, [[], [], []]);
  mark('host', [5]);
  assert.equal(room.winners[0][0].name, 'Ayberk');
  assert.deepEqual(room.winners[1], []);
  mark('host', firstTwoRows[1]);
  assert.equal(room.winners[1][0].name, 'Ayberk');
  mark('host', [11, 12, 13, 14]);
  assert.throws(() => mark('host', [90]), { status: 409 });
  run('host', 'draw', { expected: 89 }, now);
  assert.equal(room.phase, 'playing');
  assert.deepEqual(room.winners[2], []);
  assert.equal(view(room, other, now, false).marks.length, 0);

  mark('Birlikte', [...firstTwoRows.flat(), 11, 16, 17, 18, 90], now + 100);
  assert.equal(room.phase, 'results');
  assert.deepEqual(room.winners[2].map(p => p.name), ['Birlikte']);
  mark('host', [90], now + 150);
  mark('host', [90], now + 150);
  assert.deepEqual(room.winners.map(group => group.map(p => p.name)), [
    ['Ayberk'], ['Ayberk'], ['Birlikte', 'Ayberk'],
  ]);
  run('host', 'draw', { expected: 89 }, now + 600);
  assert.equal(room.drawn.length, 90);
  assert.equal(room.events.length, 4);
  const newcomer = join('İzleyici', now + 800);
  assert.equal(newcomer.cardId, null);
  run('İzleyici', 'emoji', { emoji: EMOJIS[0].key }, now + 900);
  assert.equal(room.events.at(-1).player.id, newcomer.id);
  run('host', 'next', {}, now + 1000);
  assert.equal(room.round, 2);
  assert.deepEqual(room.winnerDraws, [null, null, null]);
  assert.equal(room.players.length, 3);
  assert.equal(room.cards.length, 40);
  assert.ok(room.players.every(player => player.cardId === null && !player.ready && player.marks.length === 0));
  assert.throws(() => run('host', 'draw', { round: 1, expected: 0 }), { status: 409 });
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
