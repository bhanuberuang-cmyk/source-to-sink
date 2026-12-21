const E = require('../engine.js'); const assert = require('assert');
const mk = (n = 3, seed = 5) => E.newGame(Array.from({ length: n }, (_, i) => ({ pid: 'p' + i, name: 'P' + i })), { seed });
let t = 0; const it = (name, fn) => { fn(); t++; console.log('ok -', name); };
const S = (s, card) => ({ uid: 'x' + Math.random(), card, t: 0 });
it('komponen: 20 kartu krisis, 17 penjaga, 5 dampak, 5 peran', () => {
  assert.equal(E.KRISIS_IDS.length, 20); assert.equal(E.penjagaIds(E.RULES).length, 17);
  assert.equal(Object.values(E.CARDS).filter(c => c.kat === 'dampak').length, 5); assert.equal(Object.values(E.CARDS).filter(c => c.kat === 'peran').length, 5);
});
it('setup: peran unik, skenario punya Sumber di pesisir, tangan terisi', () => {
  const s = mk(4); assert.equal(s.index, 60); assert.equal(new Set(s.players.map(p => p.role)).size, 4);
  assert.equal(s.board.sumber.length, 1); assert.equal(E.CARDS[s.board.sumber[0].card].pol, s.scenario);
  s.players.forEach(p => assert.equal(p.hand.length, 3)); assert.equal(mk(5).players[0].hand.length, 2); assert.equal(s.phase, 'krisis');
});
it('pemain tidak bisa bertindak sebelum kartu krisis dibuka', () => { const s = mk(); assert.equal(E.apply(s, 'p0', { t: 'endTurn' }).ok, false); });
it('Sumber dibuka -> ke pesisir', () => { const s = mk(); s.board.sumber = []; s.krisis.push('S3'); s.revealLeft = 1; E.apply(s, null, { t: 'reveal' }); assert.equal(s.board.sumber[0].card, 'S3'); assert.equal(s.phase, 'turn'); });
it('Jalur tanpa Sumber -> aktif; Sumber berikutnya langsung menyebar', () => {
  const s = mk(); s.board.sumber = []; s.players.forEach(p => p.hand = []); s.krisis.push('S4', 'J2a'); s.revealLeft = 2;
  E.apply(s, null, { t: 'reveal' }); assert.equal(s.board.jalur.length, 1); assert.equal(s.phase, 'krisis');
  E.apply(s, null, { t: 'reveal' }); assert.equal(s.board.dampak.length, 1, 'tak ada yang bisa mencegat -> dampak'); assert.equal(s.index, 45); assert.equal(s.board.jalur.length, 0);
});
it('hanya pemain aktif atau spesialis yang boleh mencegat', () => {
  const s = mk(3); s.board.sumber = [S(s, 'S1')]; s.players.forEach(p => p.hand = ['M1a']); s.players[0].role = 'log'; s.players[1].role = 'nut'; s.players[2].role = 'min';
  s.krisis.push('J1a'); s.revealLeft = 1; E.apply(s, null, { t: 'reveal' }); assert.equal(s.phase, 'reaction');
  assert.deepEqual(s.pending.can.sort(), ['p0', 'p1']);
  assert.equal(E.apply(s, 'p2', { t: 'cegat', card: 'M1a' }).ok, false);
  assert.ok(E.apply(s, 'p1', { t: 'cegat', card: 'M1a' }).ok); assert.equal(s.index, 60); assert.equal(s.players[1].pj, 3); assert.equal(s.phase, 'turn');
});
it('semua yang berhak melewati -> dampak', () => {
  const s = mk(3); s.board.sumber = [S(s, 'S5')]; s.players.forEach(p => p.hand = ['M3a']); s.players.forEach((p, i) => p.role = ['nut', 'log', 'pla'][i]);
  s.krisis.push('J3b'); s.revealLeft = 1; E.apply(s, null, { t: 'reveal' }); assert.deepEqual(s.pending.can, ['p0']);
  E.apply(s, 'p0', { t: 'pass' }); assert.equal(s.board.dampak.length, 1); assert.equal(s.index, 45);
});
it('restorasi +15 dan hanya 1 mitigasi per giliran', () => {
  const s = mk(); s.phase = 'turn'; s.index = 50; s.players[0].hand = ['M3a', 'M6a']; s.board.dampak = [{ uid: 'd', pol: 'min', t: -1 }]; s.board.sumber = [S(s, 'S7')];
  assert.ok(E.apply(s, 'p0', { t: 'mitigasi', card: 'M3a', target: 'd' }).ok); assert.equal(s.index, 65); assert.equal(s.players[0].pj, 2);
  assert.equal(E.apply(s, 'p0', { t: 'mitigasi', card: 'M6a', target: s.board.sumber[0].uid }).ok, false);
  assert.ok(E.apply(s, 'p0', { t: 'endTurn' }).ok); assert.equal(s.turn, 1); assert.equal(s.players[0].hand.length, 3);
});
it('akhir ronde: -5 per Dampak, -3 per Sumber; kolaps di 0', () => {
  const s = mk(3); s.phase = 'turn'; s.turn = 2; s.index = 10; s.board.dampak = [{ uid: 'd', pol: 'min', t: 0 }]; s.board.sumber = [S(s, 'S1'), S(s, 'S2')];
  E.apply(s, 'p2', { t: 'endTurn' }); assert.equal(s.phase, 'over'); assert.ok(s.result.collapse);
  const u = mk(3); u.phase = 'turn'; u.turn = 2; u.board.sumber = [S(u, 'S1')]; E.apply(u, 'p2', { t: 'endTurn' }); assert.equal(u.index, 57); assert.equal(u.round, 2); assert.equal(u.phase, 'krisis');
});
it('menang bersama setelah ronde terakhir, ada bintang', () => { const s = mk(3); s.phase = 'turn'; s.turn = 2; s.round = s.rounds; s.board.sumber = []; s.index = 50; E.apply(s, 'p2', { t: 'endTurn' }); assert.equal(s.phase, 'over'); assert.equal(s.result.collapse, false); assert.equal(s.result.stars, 3); });
it('view menyembunyikan tangan orang lain', () => { const s = mk(); const v = E.viewFor(s, 'p1'); assert.deepEqual(v.hand, s.players[1].hand); assert.ok(!('hand' in v.players[0])); assert.equal(v.role, s.players[1].role); });
it('state bisa JSON round-trip & game bot selesai', () => { let s = mk(4, 9); let k = 0;
  while (s.phase !== 'over' && k++ < 3000) { s = JSON.parse(JSON.stringify(s));
    if (s.phase === 'krisis') assert.ok(E.apply(s, null, { t: 'reveal' }).ok);
    else if (s.phase === 'reaction') { for (const p of s.players) { if (s.phase !== 'reaction') break; const a = E.botAction(s, p.pid); if (a) assert.ok(E.apply(s, p.pid, a).ok); } }
    else { const p = s.players[s.turn]; assert.ok(E.apply(s, p.pid, E.botAction(s, p.pid)).ok); } }
  assert.equal(s.phase, 'over'); });
console.log(t + ' tes lulus');
