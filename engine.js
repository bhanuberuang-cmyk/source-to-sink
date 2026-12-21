/* Source-to-Sink — mesin aturan (tanpa UI, tanpa jaringan).
   Dipakai oleh halaman game (browser) dan oleh tes/simulasi (Node). */
(function (root) {
  'use strict';

  // ---------- Konstanta aturan (ubah di sini untuk balancing) ----------
  const RULES = {
    startIndex: 70,      // Indeks Kesehatan Laut awal
    maxIndex: 100,
    handSize: { 3: 4, 4: 3, 5: 3 }, // isi tangan sampai N kartu di akhir giliran
    rounds: { 3: 6, 4: 5, 5: 5 }, // jumlah ronde menurut jumlah pemain
    damage: 15,          // kombo yang lolos: Indeks -15
    restore: 20,         // restorasi Dampak aktif: Indeks +20
    persist: 5,          // tiap Dampak aktif: Indeks -5 di akhir ronde
    persistSrc: 3,       // tiap Sumber yang dibiarkan di pesisir: Indeks -3 di akhir ronde
    forceJalur: true,    // Jalur yang cocok wajib dimainkan
    pmSanggah: 3,        // poin mitigasi
    pmRestore: 2,
    pmPrevent: 1,
    minPlayers: 3,
    maxPlayers: 5,
  };

  // ---------- Jenis polutan ----------
  const POL = {
    nut: { nama: 'Nutrien', warna: '#009E73' },
    log: { nama: 'Logam Berat', warna: '#B8478F' },
    min: { nama: 'Minyak', warna: '#3A3A3A' },
    pla: { nama: 'Plastik', warna: '#2B8FD6' },
    asm: { nama: 'Gas Asam', warna: '#E08A00' },
  };
  const POL_KEYS = Object.keys(POL);

  // ---------- 32 kartu ----------
  const SUMBER = [
    ['S1', 'nut', 'Limbah Pertanian', 'Darat', 'Pupuk nitrogen (N) dan fosfor (P) berlebih tercuci hujan dari sawah dan kebun.'],
    ['S2', 'nut', 'Limbah Domestik', 'Darat', 'Air buangan rumah tangga (tinja, deterjen) kaya nutrien dan ber-BOD tinggi.'],
    ['S3', 'log', 'Limbah Elektroplating', 'Darat', 'Industri pelapisan logam membuang kadmium, kromium, dan timbal.'],
    ['S4', 'log', 'Tailing Tambang', 'Darat', 'Sisa pengolahan tambang mengandung merkuri dan logam berat lain.'],
    ['S5', 'min', 'Kebocoran Tanker', 'Laut', 'Kapal tanker yang bocor atau celaka menumpahkan minyak mentah.'],
    ['S6', 'min', 'Tumpahan Bunkering', 'Laut', 'Minyak tumpah saat pengisian bahan bakar kapal di pelabuhan.'],
    ['S7', 'pla', 'Sampah Domestik', 'Darat', 'Plastik sekali pakai yang tidak terkelola terbawa ke sungai dan laut.'],
    ['S8', 'pla', 'Jaring Hantu', 'Laut', 'Alat tangkap yang hilang atau dibuang terus mengapung bertahun-tahun.'],
    ['S9', 'asm', 'Emisi Pabrik', 'Atmosfer', 'Cerobong pabrik dan PLTU batu bara melepas SO₂ dan NOₓ ke udara.'],
    ['S10', 'asm', 'Emisi Kapal', 'Atmosfer', 'Mesin kapal berbahan bakar berat melepas sulfur dan nitrogen oksida.'],
  ];
  const JALUR = {
    nut: ['Limpasan Sungai', 'Hujan mengalirkan zat terlarut dari daratan lewat sungai ke muara dan laut pesisir.'],
    log: ['Sedimentasi Estuari', 'Di muara arus melambat, partikel halus mengendap, dan logam berat ikut menempel padanya.'],
    min: ['Adveksi Arus & Angin', 'Arus permukaan dan angin menghanyutkan apa pun yang mengapung, termasuk minyak.'],
    pla: ['Konvergensi & Gyre', 'Arus raksasa yang berputar (gyre) mengumpulkan benda terapung di pusat pusarannya.'],
    asm: ['Deposisi Basah/Kering', 'Polutan udara jatuh ke laut bersama hujan (basah) atau sebagai debu (kering).'],
  };
  const DAMPAK = {
    nut: ['Eutrofikasi & Zona Mati', 'Nutrien berlebih memicu ledakan alga (algal bloom). Saat alga mati dan membusuk, bakteri menghabiskan oksigen terlarut sehingga ikan mati dan terbentuk zona mati (dead zone).', 'Malone & Newton (2020)'],
    log: ['Biomagnifikasi Logam Berat', 'Logam berat menempel di sedimen muara, masuk ke cacing dan kerang, lalu makin pekat di tiap tingkat rantai makanan hingga ke ikan besar dan manusia.', 'Ali et al. (2019)'],
    min: ['Lapisan Minyak (Oil Slick)', 'Minyak membentuk lapisan tipis yang hanyut terbawa angin dan arus, menghalangi cahaya matahari dan pertukaran oksigen, serta merusak insang ikan dan bulu burung laut. Bagian beratnya menggumpal menjadi tarball.', 'Dong et al. (2022)'],
    pla: ['Mikroplastik di Gyre', 'Plastik menumpuk di zona konvergensi gyre. Sinar UV memecahnya menjadi mikroplastik yang termakan plankton, ikan, dan penyu.', 'Andrady (2011)'],
    asm: ['Asidifikasi Laut', 'SO₂ dan NOₓ dari udara jatuh lewat hujan asam dan menurunkan pH laut, sehingga karang dan kerang sulit membangun cangkang kapur.', 'Doney et al. (2007)'],
  };
  const MITIGASI = {
    nut: ['Lahan Basah Buatan', 'Rawa buatan dan jalur vegetasi di tepi sungai menyerap nitrogen dan fosfor sebelum sampai ke laut.'],
    log: ['IPAL Industri', 'Instalasi pengolahan air limbah mengendapkan logam berat di pabrik sehingga tidak terbuang ke sungai.'],
    min: ['Oil Boom & Skimmer', 'Pelampung pembatas (boom) mengurung tumpahan minyak, lalu skimmer menyedotnya dari permukaan.'],
    pla: ['Penghalang Sampah Sungai', 'Jaring dan pelampung di sungai menangkap sampah plastik sebelum mencapai muara.'],
    asm: ['Scrubber Emisi', 'Penyaring gas buang (scrubber) menangkap SO₂ dari cerobong pabrik dan kapal sebelum lepas ke udara.'],
  };
  const KONVENSI = ['Konvensi Internasional', 'Perjanjian global seperti MARPOL (pencemaran dari kapal), Konvensi Minamata (merkuri), dan Konvensi London (pembuangan limbah ke laut). Berlaku untuk SEMUA jenis polutan.'];

  const CARDS = {};
  SUMBER.forEach(([id, pol, nama, asal, teks]) => { CARDS[id] = { id, kat: 'sumber', pol, nama, asal, teks }; });
  POL_KEYS.forEach((pol, i) => {
    ['a', 'b'].forEach(s => { CARDS['J' + (i + 1) + s] = { id: 'J' + (i + 1) + s, kat: 'jalur', pol, nama: JALUR[pol][0], teks: JALUR[pol][1] }; });
    CARDS['M' + (i + 1)] = { id: 'M' + (i + 1), kat: 'mitigasi', pol, nama: MITIGASI[pol][0], teks: MITIGASI[pol][1] };
    CARDS['D' + (i + 1)] = { id: 'D' + (i + 1), kat: 'dampak', pol, nama: DAMPAK[pol][0], teks: DAMPAK[pol][1], ref: DAMPAK[pol][2] };
  });
  ['M6a', 'M6b'].forEach(id => { CARDS[id] = { id, kat: 'mitigasi', pol: 'all', nama: KONVENSI[0], teks: KONVENSI[1] }; });
  const DAMPAK_BY_POL = {};
  Object.values(CARDS).filter(c => c.kat === 'dampak').forEach(c => { DAMPAK_BY_POL[c.pol] = c; });
  const DECK_IDS = Object.keys(CARDS).filter(id => CARDS[id].kat !== 'dampak'); // 27 kartu dek

  // ---------- Util ----------
  function rngFrom(seed) { // mulberry32
    let a = (seed >>> 0) || 1;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function shuffle(arr, rng) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const matches = (mitCardId, pol) => { const c = CARDS[mitCardId]; return c && c.kat === 'mitigasi' && (c.pol === pol || c.pol === 'all'); };

  // ---------- Setup ----------
  function newGame(players, opts) {
    opts = opts || {};
    const rules = Object.assign({}, RULES, opts.rules || {});
    if (players.length < rules.minPlayers || players.length > rules.maxPlayers) throw new Error('Jumlah pemain harus 3–5');
    const seed = opts.seed != null ? opts.seed : Math.floor(Math.random() * 2 ** 31);
    const s = {
      rules, seed, rngState: seed,
      phase: 'turn', stage: 'polusi', round: 1, turn: 0, uid: 1, seq: 0, turnNo: 0,
      index: rules.startIndex, rounds: typeof rules.rounds === 'object' ? rules.rounds[players.length] : rules.rounds,
      handSize: typeof rules.handSize === 'object' ? rules.handSize[players.length] : rules.handSize,
      players: players.map(p => ({ pid: p.pid, name: p.name, bot: !!p.bot, hand: [], pm: 0, combos: 0, sanggah: 0, restore: 0, prevent: 0 })),
      deck: [], discard: [], board: { sumber: [], dampak: [] },
      pending: null, events: [], log: [], result: null, chain: [],
    };
    s.deck = shuffle(DECK_IDS.slice(), rng(s));
    s.players.forEach(p => { for (let i = 0; i < s.handSize; i++) p.hand.push(draw(s)); });
    addLog(s, 'Permainan dimulai. Indeks Kesehatan Laut: ' + s.index + '.');
    beginTurn(s);
    return s;
  }
  // RNG yang tersimpan di state supaya state bisa diserialisasi
  function rng(s) { return function () { const r = rngFrom(s.rngState)(); s.rngState = Math.floor(r * 2 ** 31) + 1; return r; }; }
  function draw(s) {
    if (!s.deck.length) { if (!s.discard.length) return null; s.deck = shuffle(s.discard, rng(s)); s.discard = []; addLog(s, 'Dek habis — tumpukan buangan dikocok ulang.'); }
    return s.deck.pop();
  }
  function addLog(s, text, kind) { s.log.push({ n: s.log.length + 1, text, kind: kind || 'info' }); if (s.log.length > 200) s.log.shift(); }
  function event(s, ev) { s.seq++; ev.seq = s.seq; s.events.push(ev); if (s.events.length > 30) s.events.shift(); }
  const cur = s => s.players[s.turn];
  const P = (s, pid) => s.players.find(p => p.pid === pid);

  // ---------- Langkah legal ----------
  function polusiMoves(s, pid) {
    const p = P(s, pid), out = [];
    p.hand.forEach(c => {
      const card = CARDS[c];
      if (card.kat === 'sumber') out.push({ t: 'sumber', card: c });
      if (card.kat === 'jalur') s.board.sumber.forEach(b => { if (CARDS[b.card].pol === card.pol) out.push({ t: 'jalur', card: c, target: b.uid }); });
    });
    // Aturan "polutan pasti menyebar": kalau ada Jalur yang cocok, Jalur wajib dimainkan
    if (s.rules.forceJalur && out.some(m => m.t === 'jalur')) return out.filter(m => m.t === 'jalur');
    return out;
  }
  function mitigasiMoves(s, pid) {
    const p = P(s, pid), out = [];
    p.hand.forEach(c => {
      if (CARDS[c].kat !== 'mitigasi') return;
      s.board.dampak.forEach(d => { if (matches(c, d.pol) && !(d.by === pid && d.t === s.turnNo)) out.push({ t: 'mitigasi', card: c, target: d.uid, kind: 'restorasi' }); });
      s.board.sumber.forEach(b => { if (matches(c, CARDS[b.card].pol) && !(b.by === pid && b.t === s.turnNo)) out.push({ t: 'mitigasi', card: c, target: b.uid, kind: 'pencegahan' }); });
    });
    return out;
  }
  function sanggahCards(s, pid) {
    if (!s.pending || s.pending.by === pid) return [];
    return P(s, pid).hand.filter(c => matches(c, s.pending.pol));
  }

  // ---------- Alur giliran ----------
  function beginTurn(s) {
    s.stage = 'polusi'; s.turnNo++;
    const p = cur(s);
    addLog(s, 'Giliran ' + p.name + ' (ronde ' + s.round + ').', 'turn');
    autoAdvance(s);
  }
  function autoAdvance(s) {
    if (s.phase !== 'turn') return;
    const p = cur(s);
    if (s.stage === 'polusi' && polusiMoves(s, p.pid).length === 0) {
      addLog(s, p.name + ' tidak punya kartu polusi yang bisa dimainkan.');
      s.stage = 'mitigasi';
    }
    if (s.stage === 'mitigasi' && mitigasiMoves(s, p.pid).length === 0) endTurn(s);
  }
  function endTurn(s) {
    const p = cur(s);
    while (p.hand.length < s.handSize) { const c = draw(s); if (!c) break; p.hand.push(c); }
    s.turn = (s.turn + 1) % s.players.length;
    if (s.turn === 0) { // ronde selesai
      const n = s.board.dampak.length, m = s.board.sumber.length;
      const loss = n * s.rules.persist + m * s.rules.persistSrc;
      if (loss) {
        s.index = clamp(s.index - loss, 0, s.rules.maxIndex);
        const why = [n ? n + ' Dampak aktif (−' + n * s.rules.persist + ')' : '', m && s.rules.persistSrc ? m + ' Sumber di pesisir (−' + m * s.rules.persistSrc + ')' : ''].filter(Boolean).join(' dan ');
        addLog(s, 'Akhir ronde ' + s.round + ': ' + why + ' terus mencemari laut. Indeks → ' + s.index + '.', 'bad');
        event(s, { kind: 'persist', n, m, loss, index: s.index });
      }
      if (checkCollapse(s)) return;
      if (s.round >= s.rounds) return finish(s);
      s.round++;
    }
    beginTurn(s);
  }
  function checkCollapse(s) {
    if (s.index > 0) return false;
    s.phase = 'over'; s.pending = null;
    s.result = { collapse: true, ranking: ranking(s) };
    addLog(s, 'Indeks Kesehatan Laut mencapai 0. Ekosistem laut kolaps — semua pemain kalah.', 'bad');
    event(s, { kind: 'over', collapse: true });
    return true;
  }
  function ranking(s) {
    return s.players.map(p => ({ pid: p.pid, name: p.name, pm: p.pm, combos: p.combos }))
      .sort((a, b) => b.pm - a.pm || a.combos - b.combos);
  }
  function finish(s) {
    s.phase = 'over'; s.pending = null;
    const r = ranking(s);
    const top = r.filter(x => x.pm === r[0].pm && x.combos === r[0].combos);
    s.result = { collapse: false, ranking: r, winners: top.map(x => x.pid) };
    addLog(s, 'Permainan selesai! Laut selamat dengan Indeks ' + s.index + '. Pemenang: ' + top.map(x => x.name).join(' & ') + ' (' + r[0].pm + ' poin mitigasi).', 'good');
    event(s, { kind: 'over', collapse: false });
  }
  function resolveReaction(s, sanggahBy, card) {
    const pd = s.pending; s.pending = null; s.phase = 'turn';
    const trig = P(s, pd.by);
    s.discard.push(pd.sumberCard, pd.jalurCard);
    if (sanggahBy) {
      const p = P(s, sanggahBy);
      p.hand.splice(p.hand.indexOf(card), 1); s.discard.push(card);
      p.pm += s.rules.pmSanggah; p.sanggah++;
      addLog(s, p.name + ' MENYANGGAH dengan ' + CARDS[card].nama + '! Dampak dicegah. +' + s.rules.pmSanggah + ' poin mitigasi.', 'good');
      event(s, { kind: 'sanggah', pol: pd.pol, by: p.pid, name: p.name, card });
      s.chain.push({ s: pd.sumberCard, j: pd.jalurCard, d: DAMPAK_BY_POL[pd.pol].id, ok: false, m: card });
    } else {
      s.index = clamp(s.index - s.rules.damage, 0, s.rules.maxIndex);
      s.board.dampak.push({ uid: 'd' + (s.uid++), pol: pd.pol, card: DAMPAK_BY_POL[pd.pol].id, by: pd.by, t: s.turnNo });
      trig.combos++;
      addLog(s, 'Tidak ada yang menyanggah. ' + DAMPAK_BY_POL[pd.pol].nama + ' terjadi! Indeks −' + s.rules.damage + ' → ' + s.index + '.', 'bad');
      event(s, { kind: 'dampak', pol: pd.pol, index: s.index });
      s.chain.push({ s: pd.sumberCard, j: pd.jalurCard, d: DAMPAK_BY_POL[pd.pol].id, ok: true });
      if (checkCollapse(s)) return;
    }
    s.stage = 'mitigasi';
    autoAdvance(s);
  }

  // ---------- Terapkan aksi ----------
  // Mengubah state s. Mengembalikan {ok:true} atau {ok:false, error}.
  function apply(s, pid, a) {
    if (s.phase === 'over') return err('Permainan sudah selesai.');
    const p = P(s, pid);
    if (!p) return err('Pemain tidak dikenal.');
    if (s.phase === 'reaction') {
      const pd = s.pending;
      if (a.t === 'sanggah') {
        if (pd.by === pid) return err('Kamu tidak bisa menyanggah kombo yang kamu buat sendiri.');
        if (!p.hand.includes(a.card) || !matches(a.card, pd.pol)) return err('Kartu itu tidak bisa menyanggah dampak ini.');
        resolveReaction(s, pid, a.card); return { ok: true };
      }
      if (a.t === 'pass') {
        pd.passed[pid] = true;
        if (s.players.every(q => q.pid === pd.by || pd.passed[q.pid])) resolveReaction(s, null);
        return { ok: true };
      }
      if (a.t === 'timeout') { resolveReaction(s, null); return { ok: true }; }
      return err('Sedang menunggu sanggahan.');
    }
    if (cur(s).pid !== pid) return err('Bukan giliranmu.');
    const has = c => p.hand.includes(c);
    const take = c => p.hand.splice(p.hand.indexOf(c), 1);
    if (a.t === 'sumber') {
      if (s.stage !== 'polusi') return err('Fase polusi sudah lewat.');
      if (!has(a.card) || CARDS[a.card].kat !== 'sumber') return err('Kartu tidak valid.');
      if (!polusiMoves(s, pid).some(m => m.t === 'sumber')) return err('Kamu punya Jalur yang cocok dengan Sumber di papan, jadi Jalur itu wajib dimainkan.');
      take(a.card);
      s.board.sumber.push({ uid: 'b' + (s.uid++), card: a.card, by: pid, t: s.turnNo });
      addLog(s, p.name + ' memainkan Sumber: ' + CARDS[a.card].nama + ' (' + POL[CARDS[a.card].pol].nama + ').', 'src');
      event(s, { kind: 'sumber', card: a.card, by: pid });
      s.stage = 'mitigasi'; autoAdvance(s); return { ok: true };
    }
    if (a.t === 'jalur') {
      if (s.stage !== 'polusi') return err('Fase polusi sudah lewat.');
      const card = CARDS[a.card];
      const bi = s.board.sumber.findIndex(b => b.uid === a.target);
      if (!has(a.card) || card.kat !== 'jalur' || bi < 0) return err('Kartu atau target tidak valid.');
      const src = s.board.sumber[bi];
      if (CARDS[src.card].pol !== card.pol) return err('Jalur ini tidak cocok dengan Sumber itu.');
      take(a.card); s.board.sumber.splice(bi, 1);
      s.phase = 'reaction';
      s.pending = { pol: card.pol, sumberCard: src.card, jalurCard: a.card, by: pid, passed: {} };
      addLog(s, p.name + ' memasang ' + card.nama + ' pada ' + CARDS[src.card].nama + ' → KOMBO! Ancaman: ' + DAMPAK_BY_POL[card.pol].nama + '.', 'combo');
      event(s, { kind: 'combo', pol: card.pol, sumber: src.card, jalur: a.card, by: pid });
      return { ok: true };
    }
    if (a.t === 'mitigasi') {
      if (s.stage !== 'mitigasi') return err('Mainkan kartu polusi dulu.');
      if (!has(a.card) || CARDS[a.card].kat !== 'mitigasi') return err('Kartu tidak valid.');
      const di = s.board.dampak.findIndex(d => d.uid === a.target);
      if (di >= 0) {
        const d = s.board.dampak[di];
        if (!matches(a.card, d.pol)) return err('Mitigasi ini tidak cocok dengan dampak itu.');
        if (d.by === pid && d.t === s.turnNo) return err('Dampak yang baru kamu picu belum bisa kamu pulihkan sendiri di giliran ini.');
        take(a.card); s.discard.push(a.card); s.board.dampak.splice(di, 1);
        const before = s.index;
        s.index = clamp(s.index + s.rules.restore, 0, s.rules.maxIndex);
        p.pm += s.rules.pmRestore; p.restore++;
        addLog(s, p.name + ' melakukan RESTORASI dengan ' + CARDS[a.card].nama + ': ' + DAMPAK_BY_POL[d.pol].nama + ' dipulihkan. Indeks +' + (s.index - before) + ' → ' + s.index + '. +' + s.rules.pmRestore + ' poin.', 'good');
        event(s, { kind: 'restorasi', pol: d.pol, by: pid, card: a.card });
      } else {
        const bi = s.board.sumber.findIndex(b => b.uid === a.target);
        if (bi < 0) return err('Target tidak valid.');
        const b = s.board.sumber[bi];
        if (!matches(a.card, CARDS[b.card].pol)) return err('Mitigasi ini tidak cocok dengan sumber itu.');
        if (b.by === pid && b.t === s.turnNo) return err('Sumber yang baru kamu taruh tidak bisa kamu cegah sendiri di giliran ini.');
        take(a.card); s.discard.push(a.card, b.card); s.board.sumber.splice(bi, 1);
        p.pm += s.rules.pmPrevent; p.prevent++;
        addLog(s, p.name + ' melakukan PENCEGAHAN dengan ' + CARDS[a.card].nama + ': sumber ' + CARDS[b.card].nama + ' dihentikan sebelum menyebar. +' + s.rules.pmPrevent + ' poin.', 'good');
        event(s, { kind: 'pencegahan', pol: CARDS[b.card].pol, by: pid, card: a.card });
      }
      endTurn(s); return { ok: true };
    }
    if (a.t === 'endTurn') {
      if (s.stage !== 'mitigasi') return err('Mainkan kartu polusi dulu.');
      endTurn(s); return { ok: true };
    }
    return err('Aksi tidak dikenal.');
  }
  function err(e) { return { ok: false, error: e }; }

  // ---------- Bot sederhana ----------
  function botAction(s, pid, r) {
    r = r || Math.random;
    const p = P(s, pid);
    if (s.phase === 'reaction') {
      if (p.pid in s.pending.passed || s.pending.by === pid) return null;
      const cs = sanggahCards(s, pid);
      const spec = cs.find(c => CARDS[c].pol !== 'all');
      if (spec && r() < 0.85) return { t: 'sanggah', card: spec };
      if (cs.length && (s.index <= 40 || r() < 0.35)) return { t: 'sanggah', card: cs[0] };
      return { t: 'pass' };
    }
    if (s.phase !== 'turn' || cur(s).pid !== pid) return null;
    if (s.stage === 'polusi') {
      const ms = polusiMoves(s, pid);
      // Utamakan menaruh Sumber (belum langsung merusak); Jalur hanya jika terpaksa
      const srcs = ms.filter(m => m.t === 'sumber');
      if (srcs.length && r() < 0.85) return srcs[Math.floor(r() * srcs.length)];
      return ms[Math.floor(r() * ms.length)];
    }
    const mm = mitigasiMoves(s, pid);
    const rest = mm.filter(m => m.kind === 'restorasi');
    if (rest.length) return rest.find(m => CARDS[m.card].pol !== 'all') || (s.index <= 50 ? rest[0] : { t: 'endTurn' });
    const prev = mm.filter(m => m.kind === 'pencegahan' && CARDS[m.card].pol !== 'all');
    if (prev.length && r() < 0.6) return prev[0];
    return { t: 'endTurn' };
  }

  // ---------- Tampilan per pemain (sembunyikan kartu lawan) ----------
  function viewFor(s, pid) {
    const v = {
      phase: s.phase, stage: s.stage, turnNo: s.turnNo, handSize: s.handSize, round: s.round, rounds: s.rounds, turn: s.turn, index: s.index, seq: s.seq,
      rules: s.rules, deck: s.deck.length, discard: s.discard.length, board: s.board, log: s.log.slice(-60),
      events: s.events.slice(-10), result: s.result, chain: s.chain,
      players: s.players.map(p => ({ pid: p.pid, name: p.name, bot: p.bot, pm: p.pm, combos: p.combos, n: p.hand.length })),
      me: pid, hand: (P(s, pid) || { hand: [] }).hand.slice(),
      pending: s.pending ? { pol: s.pending.pol, sumberCard: s.pending.sumberCard, jalurCard: s.pending.jalurCard, by: s.pending.by, passed: Object.assign({}, s.pending.passed) } : null,
    };
    return v;
  }

  const api = { RULES, POL, POL_KEYS, CARDS, DECK_IDS, DAMPAK_BY_POL, newGame, apply, botAction, viewFor, polusiMoves, mitigasiMoves, sanggahCards, matches, rngFrom };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.S2S = api;
})(typeof self !== 'undefined' ? self : this);
