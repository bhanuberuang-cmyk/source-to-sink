// Simulasi Monte Carlo: semua pemain bot (bermain kooperatif). node test/sim.js [N] [rulesJSON]
const E = require('../engine.js');
const N = +process.argv[2] || 3000;
const rules = process.argv[3] ? JSON.parse(process.argv[3]) : {};
for (const n of [3, 4, 5]) {
  let col = 0, idx = 0, dmp = 0, cegat = 0, prev = 0, rest = 0, minIdx = 0, stars = [0, 0, 0, 0];
  for (let g = 0; g < N; g++) {
    const s = E.newGame(Array.from({ length: n }, (_, i) => ({ pid: 'p' + i, name: 'B' + i, bot: true })), { seed: g + 1, rules });
    let safety = 0, lo = s.index;
    while (s.phase !== 'over' && safety++ < 5000) {
      if (s.phase === 'krisis') E.apply(s, null, { t: 'reveal' });
      else if (s.phase === 'reaction') { for (const p of s.players) { if (s.phase !== 'reaction') break; const a = E.botAction(s, p.pid); if (a) { const r = E.apply(s, p.pid, a); if (!r.ok) throw new Error(r.error); } } }
      else { const p = s.players[s.turn]; const a = E.botAction(s, p.pid); const r = E.apply(s, p.pid, a); if (!r.ok) throw new Error(r.error + JSON.stringify(a)); }
      lo = Math.min(lo, s.index);
    }
    if (safety >= 5000) throw new Error('loop');
    minIdx += lo; stars[s.result.stars]++;
    if (s.result.collapse) col++; else idx += s.index;
    dmp += s.chain.filter(c => c.ok).length; s.players.forEach(p => { cegat += p.cegat; prev += p.prevent; rest += p.restore; });
  }
  const ok = N - col, pc = x => (100 * x / N).toFixed(0) + '%';
  console.log(`${n}p: kolaps ${pc(col)} | bintang 1/2/3: ${pc(stars[1])}/${pc(stars[2])}/${pc(stars[3])} | indeks akhir ${(idx / ok).toFixed(0)} | terendah ${(minIdx / N).toFixed(0)} | dampak/game ${(dmp / N).toFixed(1)} | cegat ${(cegat / N).toFixed(1)} cegah ${(prev / N).toFixed(1)} restorasi ${(rest / N).toFixed(1)}`);
}
