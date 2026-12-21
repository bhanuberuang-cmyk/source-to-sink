const E = require('../engine.js'); const assert = require('assert');
const mk = (n = 3, seed = 5) => E.newGame(Array.from({ length: n }, (_, i) => ({ pid: 'p' + i, name: 'P' + i })), { seed });
let t = 0; const it = (name, fn) => { fn(); t++; console.log('ok -', name); };
it('32 kartu, dek 27', () => { assert.equal(Object.keys(E.CARDS).length, 32); assert.equal(E.DECK_IDS.length, 27); });
it('setup', () => { const s = mk(3); assert.equal(s.index, 70); s.players.forEach(p => assert.equal(p.hand.length, 4)); assert.equal(mk(5).players[0].hand.length, 3); });
it('bukan giliran ditolak', () => { const s = mk(); assert.equal(E.apply(s, 'p1', { t: 'endTurn' }).ok, false); });
it('kombo -> lolos -15 -> dampak aktif', () => {
  const s = mk(); s.players[0].hand = ['J1a', 'M2', 'M3', 'S9']; s.board.sumber = [{ uid: 'x', card: 'S1', by: 'p2', t: 0 }]; s.stage = 'polusi';
  assert.equal(E.apply(s, 'p0', { t: 'sumber', card: 'S9' }).ok, false, 'jalur wajib');
  assert.ok(E.apply(s, 'p0', { t: 'jalur', card: 'J1a', target: 'x' }).ok); assert.equal(s.phase, 'reaction');
  assert.equal(E.apply(s, 'p0', { t: 'pass' }).ok, true);
  s.players[1].hand = ['S2']; s.players[2].hand = ['S3'];
  E.apply(s, 'p1', { t: 'pass' }); E.apply(s, 'p2', { t: 'pass' });
  assert.equal(s.index, 55); assert.equal(s.board.dampak.length, 1);
});
it('sanggah membatalkan dampak, pemicu tidak boleh menyanggah', () => {
  const s = mk(); s.players[0].hand = ['J1a', 'M1']; s.players[1].hand = ['M6a']; s.board.sumber = [{ uid: 'x', card: 'S1', by: 'p2', t: 0 }];
  E.apply(s, 'p0', { t: 'jalur', card: 'J1a', target: 'x' });
  assert.equal(E.apply(s, 'p0', { t: 'sanggah', card: 'M1' }).ok, false);
  assert.ok(E.apply(s, 'p1', { t: 'sanggah', card: 'M6a' }).ok);
  assert.equal(s.index, 70); assert.equal(s.players[1].pm, 3); assert.equal(s.phase, 'turn');
});
it('restorasi +20 maksimal 100', () => {
  const s = mk(); s.stage = 'mitigasi'; s.index = 90; s.players[0].hand = ['M3']; s.board.dampak = [{ uid: 'd', pol: 'min', by: 'p1', t: -1 }];
  assert.ok(E.apply(s, 'p0', { t: 'mitigasi', card: 'M3', target: 'd' }).ok); assert.equal(s.index, 100); assert.equal(s.players[0].pm, 2); assert.equal(s.turn, 1);
});
it('kolaps di 0', () => { const s = mk(); s.index = 10; s.players[0].hand = ['J2a']; s.board.sumber = [{ uid: 'x', card: 'S3', by: 'p1', t: 0 }]; s.players[1].hand = []; s.players[2].hand = [];
  E.apply(s, 'p0', { t: 'jalur', card: 'J2a', target: 'x' }); E.apply(s, 'p1', { t: 'pass' }); E.apply(s, 'p2', { t: 'pass' }); assert.equal(s.phase, 'over'); assert.ok(s.result.collapse); });
it('view menyembunyikan tangan lawan', () => { const s = mk(); const v = E.viewFor(s, 'p1'); assert.deepEqual(v.hand, s.players[1].hand); assert.ok(!('hand' in v.players[0])); assert.equal(typeof v.deck, 'number'); });
it('state bisa JSON round-trip & game bot selesai', () => { let s = mk(4, 9); const r = E.rngFrom(1); let k = 0;
  while (s.phase !== 'over' && k++ < 3000) { s = JSON.parse(JSON.stringify(s)); if (s.phase === 'reaction') { for (const p of s.players) { if (s.phase !== 'reaction') break; const a = E.botAction(s, p.pid, r); if (a) assert.ok(E.apply(s, p.pid, a).ok); } } else { const p = s.players[s.turn]; assert.ok(E.apply(s, p.pid, E.botAction(s, p.pid, r)).ok); } }
  assert.equal(s.phase, 'over'); });
console.log(t + ' tes lulus');
