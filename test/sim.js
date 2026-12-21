// Simulasi Monte Carlo: semua pemain bot. node test/sim.js [N] [rulesJSON]
const E = require('../engine.js');
const N = +process.argv[2] || 3000;
const rules = process.argv[3] ? JSON.parse(process.argv[3]) : {};
for (const n of [3, 4, 5]) {
  let col = 0, idx = 0, combos = 0, sang = 0, turns = 0, minIdx = 0, tie = 0, spread = 0;
  for (let g = 0; g < N; g++) {
    const r = E.rngFrom(g * 7919 + n);
    const s = E.newGame(Array.from({ length: n }, (_, i) => ({ pid: 'p' + i, name: 'B' + i, bot: true })), { seed: g + 1, rules });
    let safety = 0, lo = s.index;
    while (s.phase !== 'over' && safety++ < 5000) {
      if (s.phase === 'reaction') {
        for (const p of s.players) { if (s.phase !== 'reaction') break; const a = E.botAction(s, p.pid, r); if (a) { const res = E.apply(s, p.pid, a); if (!res.ok) throw new Error(res.error); } }
      } else {
        const p = s.players[s.turn]; const a = E.botAction(s, p.pid, r);
        const res = E.apply(s, p.pid, a); if (!res.ok) throw new Error(res.error + JSON.stringify(a));
      }
      lo = Math.min(lo, s.index);
    }
    if (safety >= 5000) throw new Error('loop');
    turns += s.turnNo; minIdx += lo;
    if (s.result.collapse) col++; else { idx += s.index; const rk = s.result.ranking; if (rk[0].pm === rk[1].pm) tie++; spread += rk[0].pm - rk[rk.length - 1].pm; }
    s.players.forEach(p => { combos += p.combos; sang += p.sanggah; });
  }
  const ok = N - col;
  console.log(`${n}p: kolaps ${(100 * col / N).toFixed(1)}% | indeks akhir rata2 ${(idx / ok).toFixed(0)} | indeks terendah rata2 ${(minIdx / N).toFixed(0)} | dampak lolos/game ${(combos / N).toFixed(1)} | sanggah/game ${(sang / N).toFixed(1)} | giliran ${(turns / N).toFixed(1)} | seri ${(100 * tie / ok).toFixed(0)}% | selisih PM ${(spread / ok).toFixed(1)}`);
}
