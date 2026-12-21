/* Source-to-Sink — mesin aturan (tanpa UI, tanpa jaringan).
   Versi kooperatif: semua pemain adalah Penjaga Laut. Kartu polusi (Sumber & Jalur)
   dimainkan otomatis oleh "Bot Krisis". Pemain menang atau kalah bersama.
   Dipakai oleh halaman game (browser) dan oleh tes/simulasi (Node). */
(function (root) {
  'use strict';

  // ---------- Konstanta aturan (ubah di sini untuk balancing) ----------
  const RULES = {
    startIndex: 60,      // Indeks Kesehatan Laut awal
    maxIndex: 100,
    handSize: { 3: 3, 4: 3, 5: 2 }, // isi tangan sampai N kartu di akhir giliran
    rounds: { 3: 6, 4: 6, 5: 4 },   // jumlah ronde menurut jumlah pemain
    damage: 15,          // ancaman yang lolos menjadi Dampak: Indeks -15
    restore: 15,         // restorasi Dampak aktif: Indeks +15
    persist: 5,          // tiap Dampak aktif: Indeks -5 di akhir ronde
    persistSrc: 3,       // tiap Sumber yang dibiarkan di pesisir: Indeks -3 di akhir ronde
    mitCopies: 3,        // salinan tiap kartu Mitigasi khusus di Dek Penjaga
    rate: [1, 2, 2, 3, 3, 3], // kartu krisis yang dibuka tiap giliran, per ronde (makin lama makin berat)
    star3: 45,           // Indeks akhir untuk 3 bintang
    star2: 25,           // Indeks akhir untuk 2 bintang
    pjCegat: 3,          // poin jasa (untuk rekap, bukan penentu menang)
    pjRestore: 2,
    pjPrevent: 1,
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

  // ---------- Peran (satu spesialis per jenis polutan) ----------
  const ROLES = {
    nut: ['Penyuluh Pertanian', 'Mengajarkan pemupukan tepat dosis dan menjaga sempadan sungai.'],
    log: ['Insinyur Lingkungan', 'Merancang dan mengawasi instalasi pengolahan limbah industri.'],
    min: ['Nelayan Siaga', 'Pertama melihat tumpahan di laut dan sigap membentangkan oil boom.'],
    pla: ['Komunitas Pesisir', 'Menggerakkan bank sampah dan aksi bersih pantai.'],
    asm: ['Pengawas Emisi', 'Pemerintah yang menegakkan baku mutu emisi pabrik dan kapal.'],
  };

  const CARDS = {};
  SUMBER.forEach(([id, pol, nama, asal, teks]) => { CARDS[id] = { id, kat: 'sumber', pol, nama, asal, teks }; });
  POL_KEYS.forEach((pol, i) => {
    ['a', 'b'].forEach(s => { CARDS['J' + (i + 1) + s] = { id: 'J' + (i + 1) + s, kat: 'jalur', pol, nama: JALUR[pol][0], teks: JALUR[pol][1] }; });
    ['a', 'b', 'c', 'd'].forEach(s => { CARDS['M' + (i + 1) + s] = { id: 'M' + (i + 1) + s, kat: 'mitigasi', pol, nama: MITIGASI[pol][0], teks: MITIGASI[pol][1] }; });
    CARDS['D' + (i + 1)] = { id: 'D' + (i + 1), kat: 'dampak', pol, nama: DAMPAK[pol][0], teks: DAMPAK[pol][1], ref: DAMPAK[pol][2] };
    CARDS['R' + (i + 1)] = { id: 'R' + (i + 1), kat: 'peran', pol, nama: ROLES[pol][0], teks: ROLES[pol][1] };
  });
  ['M6a', 'M6b'].forEach(id => { CARDS[id] = { id, kat: 'mitigasi', pol: 'all', nama: KONVENSI[0], teks: KONVENSI[1] }; });
  const DAMPAK_BY_POL = {}, ROLE_BY_POL = {};
  Object.values(CARDS).forEach(c => { if (c.kat === 'dampak') DAMPAK_BY_POL[c.pol] = c; if (c.kat === 'peran') ROLE_BY_POL[c.pol] = c; });
  const KRISIS_IDS = Object.keys(CARDS).filter(id => CARDS[id].kat === 'sumber' || CARDS[id].kat === 'jalur'); // 20 kartu
  function penjagaIds(rules) { // Dek Penjaga: Mitigasi khusus × mitCopies + 2 Konvensi
    const out = [];
    POL_KEYS.forEach((pol, i) => ['a', 'b', 'c', 'd'].slice(0, rules.mitCopies).forEach(s => out.push('M' + (i + 1) + s)));
    return out.concat(['M6a', 'M6b']);
  }

  // ---------- Util ----------
  function rngFrom(seed) { // mulberry32
    let a = (seed >>> 0) || 1;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function shuffle(arr, rng) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  // kartu Mitigasi cocok untuk polutan pol bila sejenis atau Konvensi Internasional
  function matches(cardId, pol) { const c = CARDS[cardId]; return !!c && c.kat === 'mitigasi' && (c.pol === pol || c.pol === 'all'); }
  // yang boleh mencegat: pemain yang sedang giliran, ATAU spesialis polutan itu (kemampuan peran: Siaga)
  function eligible(s, p, pol) { return p === s.players[s.turn] || p.role === pol; }

  // ---------- Setup ----------
  function newGame(players, opts) {
    opts = opts || {};
    const rules = Object.assign({}, RULES, opts.rules || {});
    if (players.length < rules.minPlayers || players.length > rules.maxPlayers) throw new Error('Jumlah pemain harus 3–5');
    const seed = opts.seed != null ? opts.seed : Math.floor(Math.random() * 2 ** 31);
    const n = players.length;
    const s = {
      rules, seed, rngState: seed,
      phase: 'krisis', round: 1, turn: 0, uid: 1, seq: 0, turnNo: 1, played: false, revealLeft: 0,
      index: rules.startIndex, rounds: typeof rules.rounds === 'object' ? rules.rounds[n] : rules.rounds,
      handSize: typeof rules.handSize === 'object' ? rules.handSize[n] : rules.handSize,
      players: [], scenario: null, lastKrisis: null,
      krisis: [], krisisDiscard: [], deck: [], discard: [], board: { sumber: [], dampak: [], jalur: [] },
      pending: null, events: [], log: [], result: null, chain: [],
    };
    const roles = shuffle(POL_KEYS.slice(), rng(s));
    s.players = players.map((p, i) => ({ pid: p.pid, name: p.name, bot: !!p.bot, role: roles[i], hand: [], pj: 0, cegat: 0, restore: 0, prevent: 0 }));
    s.krisis = shuffle(KRISIS_IDS.slice(), rng(s));
    s.deck = shuffle(penjagaIds(rules), rng(s));
    // skenario: satu jenis polutan sedang krisis, Sumber-nya sudah ada di pesisir sejak awal
    s.scenario = POL_KEYS[Math.floor(rng(s)() * POL_KEYS.length)];
    const first = s.krisis.find(id => CARDS[id].kat === 'sumber' && CARDS[id].pol === s.scenario);
    s.krisis.splice(s.krisis.indexOf(first), 1);
    s.board.sumber.push({ uid: 'b' + (s.uid++), card: first, t: 0 });
    s.players.forEach(p => { for (let i = 0; i < s.handSize; i++) p.hand.push(draw(s)); });
    addLog(s, 'Skenario: Krisis ' + POL[s.scenario].nama + '. ' + CARDS[first].nama + ' sudah mencemari pesisir. Indeks Kesehatan Laut: ' + s.index + '.', 'bad');
    addLog(s, 'Giliran ' + s.players[0].name + ' (ronde 1).', 'turn');
    s.revealLeft = rateOf(s);
    return s;
  }
  // RNG yang tersimpan di state supaya state bisa diserialisasi
  function rng(s) { return function () { const r = rngFrom(s.rngState)(); s.rngState = Math.floor(r * 2 ** 31) + 1; return r; }; }
  function draw(s) {
    if (!s.deck.length) { if (!s.discard.length) return null; s.deck = shuffle(s.discard, rng(s)); s.discard = []; addLog(s, 'Dek Penjaga habis: tumpukan buangan dikocok ulang.'); }
    return s.deck.pop();
  }
  function drawKrisis(s) {
    if (!s.krisis.length) { if (!s.krisisDiscard.length) return null; s.krisis = shuffle(s.krisisDiscard, rng(s)); s.krisisDiscard = []; addLog(s, 'Dek Krisis habis: kartu krisis bekas dikocok ulang.'); }
    return s.krisis.pop();
  }
  function addLog(s, text, kind) { s.log.push({ n: s.log.length + 1, text, kind: kind || 'info' }); if (s.log.length > 200) s.log.shift(); }
  function event(s, ev) { s.seq++; ev.seq = s.seq; s.events.push(ev); if (s.events.length > 30) s.events.shift(); }
  const cur = s => s.players[s.turn];
  const rateOf = s => { const r = s.rules.rate; return Array.isArray(r) ? r[Math.min(s.round - 1, r.length - 1)] : r; };
  // setelah satu kartu krisis selesai: buka kartu berikutnya atau serahkan ke pemain
  function afterReveal(s) { if (s.phase === 'over') return; s.revealLeft--; s.phase = s.revealLeft > 0 ? 'krisis' : 'turn'; }
  const P = (s, pid) => s.players.find(p => p.pid === pid);

  // ---------- Langkah legal ----------
  function mitigasiMoves(s, pid) {
    const p = P(s, pid), out = [];
    if (!p || s.phase !== 'turn' || cur(s) !== p || s.played) return out;
    new Set(p.hand).forEach(c => {
      s.board.dampak.forEach(d => { if (matches(c, d.pol)) out.push({ t: 'mitigasi', card: c, target: d.uid, kind: 'restorasi' }); });
      s.board.sumber.forEach(b => { if (matches(c, CARDS[b.card].pol)) out.push({ t: 'mitigasi', card: c, target: b.uid, kind: 'pencegahan' }); });
    });
    return out;
  }
  function cegatCards(s, pid) {
    const p = P(s, pid);
    if (!p || s.phase !== 'reaction' || s.pending.passed[pid] || !eligible(s, p, s.pending.pol)) return [];
    return [...new Set(p.hand.filter(c => matches(c, s.pending.pol)))];
  }

  // ---------- Akhir giliran / ronde ----------
  function nextTurn(s) {
    s.played = false;
    s.turn++;
    if (s.turn >= s.players.length) {
      s.turn = 0;
      s.board.jalur.forEach(j => s.krisisDiscard.push(j.card)); s.board.jalur = [];
      const n = s.board.dampak.length, m = s.board.sumber.length;
      const loss = n * s.rules.persist + m * s.rules.persistSrc;
      if (loss > 0) {
        s.index = clamp(s.index - loss, 0, s.rules.maxIndex);
        const why = [n ? n + ' Dampak aktif' : '', m ? m + ' Sumber di pesisir' : ''].filter(Boolean).join(' dan ');
        addLog(s, 'Akhir ronde ' + s.round + ': ' + why + ' terus mencemari laut. Indeks −' + loss + ' → ' + s.index + '.', 'bad');
        event(s, { kind: 'persist', n, m, loss, index: s.index });
        if (s.index <= 0) return collapse(s);
      }
      if (s.round >= s.rounds) return finish(s);
      s.round++;
    }
    s.turnNo++;
    s.phase = 'krisis';
    s.revealLeft = rateOf(s);
    addLog(s, 'Giliran ' + cur(s).name + ' (ronde ' + s.round + ').', 'turn');
  }
  function ranking(s) { return s.players.map(p => ({ pid: p.pid, name: p.name, role: p.role, pj: p.pj, cegat: p.cegat, restore: p.restore, prevent: p.prevent })).sort((a, b) => b.pj - a.pj); }
  function collapse(s) {
    s.phase = 'over';
    s.result = { collapse: true, stars: 0, ranking: ranking(s) };
    addLog(s, 'Indeks Kesehatan Laut mencapai 0. Ekosistem laut kolaps: tim Penjaga kalah.', 'bad');
    event(s, { kind: 'over', collapse: true });
  }
  function finish(s) {
    s.phase = 'over';
    const stars = s.index >= s.rules.star3 ? 3 : s.index >= s.rules.star2 ? 2 : 1;
    s.result = { collapse: false, stars, ranking: ranking(s) };
    addLog(s, 'Permainan selesai! Laut selamat dengan Indeks ' + s.index + ' (' + stars + ' bintang). Tim Penjaga menang.', 'good');
    event(s, { kind: 'over', collapse: false, stars });
  }
  function resolveDampak(s) {
    const pd = s.pending;
    s.index = clamp(s.index - s.rules.damage, 0, s.rules.maxIndex);
    s.board.dampak.push({ uid: 'd' + (s.uid++), pol: pd.pol, card: DAMPAK_BY_POL[pd.pol].id, t: s.turnNo });
    s.krisisDiscard.push(pd.sumberCard, pd.jalurCard);
    s.chain.push({ s: pd.sumberCard, j: pd.jalurCard, d: DAMPAK_BY_POL[pd.pol].id, ok: true });
    addLog(s, 'Tidak ada yang mencegat. ' + DAMPAK_BY_POL[pd.pol].nama + ' terjadi! Indeks −' + s.rules.damage + ' → ' + s.index + '.', 'bad');
    event(s, { kind: 'dampak', pol: pd.pol, index: s.index });
    s.pending = null;
    if (s.index <= 0) return collapse(s);
    afterReveal(s);
  }

  // Sumber + Jalur bertemu: ancaman Dampak, pemain boleh mencegat
  function threat(s, srcCard, jalurCard) {
    const pol = CARDS[jalurCard].pol;
    const can = s.players.filter(q => eligible(s, q, pol) && q.hand.some(h => matches(h, pol))).map(q => q.pid);
    s.pending = { pol, sumberCard: srcCard, jalurCard, passed: {}, can };
    addLog(s, 'ANCAMAN: ' + DAMPAK_BY_POL[pol].nama + '! Ada yang bisa mencegat?', 'combo');
    event(s, { kind: 'combo', pol, sumber: srcCard, jalur: jalurCard, k: s.revealNo, of: rateOf(s) });
    s.phase = 'reaction';
    if (!can.length) resolveDampak(s);
    return { ok: true };
  }

  // ---------- Terapkan aksi ----------
  // a.t: reveal (host) | cegat {card} | pass | timeout (host) | mitigasi {card,target} | endTurn
  function apply(s, pid, a) {
    if (s.phase === 'over') return { ok: false, error: 'Permainan sudah selesai.' };
    if (!a || typeof a.t !== 'string') return { ok: false, error: 'Aksi tidak dikenal.' };
    const p = pid ? P(s, pid) : null;
    const take = c => { const i = p.hand.indexOf(c); if (i < 0) return false; p.hand.splice(i, 1); return true; };

    if (a.t === 'reveal') {
      if (s.phase !== 'krisis') return { ok: false, error: 'Bukan saatnya membuka kartu krisis.' };
      s.revealNo = rateOf(s) - s.revealLeft + 1;
      const id = drawKrisis(s); s.lastKrisis = id;
      if (!id) { s.revealLeft = 1; afterReveal(s); return { ok: true }; }
      const c = CARDS[id];
      if (c.kat === 'sumber') {
        const ji = s.board.jalur.findIndex(j => j.pol === c.pol);
        if (ji >= 0) { // jalurnya sedang aktif: polutan langsung menyebar
          const j = s.board.jalur.splice(ji, 1)[0];
          addLog(s, 'Bot Krisis membuka Sumber: ' + c.nama + '. ' + CARDS[j.card].nama + ' sedang aktif, polutan langsung menyebar!', 'combo');
          return threat(s, id, j.card);
        }
        s.board.sumber.push({ uid: 'b' + (s.uid++), card: id, t: s.turnNo });
        addLog(s, 'Bot Krisis membuka Sumber: ' + c.nama + ' (' + POL[c.pol].nama + ') mencemari pesisir.', 'src');
        event(s, { kind: 'krisisSumber', card: id, pol: c.pol, k: s.revealNo, of: rateOf(s) });
        afterReveal(s);
        return { ok: true };
      }
      const bi = s.board.sumber.findIndex(b => CARDS[b.card].pol === c.pol);
      if (bi < 0) { // belum ada muatan: jalur aktif sampai akhir ronde
        s.board.jalur.push({ uid: 'j' + (s.uid++), card: id, pol: c.pol });
        addLog(s, 'Bot Krisis membuka Jalur: ' + c.nama + ' aktif sampai akhir ronde. Sumber ' + POL[c.pol].nama + ' yang muncul akan langsung menyebar.', 'src');
        event(s, { kind: 'krisisJalur', card: id, pol: c.pol, k: s.revealNo, of: rateOf(s) });
        afterReveal(s);
        return { ok: true };
      }
      const src = s.board.sumber.splice(bi, 1)[0];
      addLog(s, 'Bot Krisis membuka Jalur: ' + c.nama + ' menyebarkan ' + CARDS[src.card].nama + '.', 'combo');
      return threat(s, src.card, id);
    }

    if (a.t === 'timeout') {
      if (s.phase !== 'reaction') return { ok: false, error: 'Tidak ada ancaman.' };
      resolveDampak(s); return { ok: true };
    }

    if (!p) return { ok: false, error: 'Pemain tidak dikenal.' };

    if (a.t === 'cegat' || a.t === 'pass') {
      if (s.phase !== 'reaction') return { ok: false, error: 'Tidak ada ancaman yang bisa dicegat.' };
      const pd = s.pending;
      if (pd.passed[pid]) return { ok: false, error: 'Kamu sudah memilih.' };
      if (a.t === 'pass') {
        pd.passed[pid] = true;
        if (pd.can.every(q => pd.passed[q])) resolveDampak(s);
        return { ok: true };
      }
      if (!eligible(s, p, pd.pol)) return { ok: false, error: 'Hanya pemain yang sedang giliran atau spesialis ' + POL[pd.pol].nama + ' yang boleh mencegat.' };
      if (!p.hand.includes(a.card) || !matches(a.card, pd.pol)) return { ok: false, error: 'Kartu itu tidak bisa mencegat ancaman ini.' };
      take(a.card); s.discard.push(a.card);
      p.pj += s.rules.pjCegat; p.cegat++;
      s.krisisDiscard.push(pd.sumberCard, pd.jalurCard);
      s.chain.push({ s: pd.sumberCard, j: pd.jalurCard, d: DAMPAK_BY_POL[pd.pol].id, ok: false, m: a.card, by: pid });
      addLog(s, p.name + ' MENCEGAT dengan ' + CARDS[a.card].nama + '! ' + DAMPAK_BY_POL[pd.pol].nama + ' tidak terjadi.', 'good');
      event(s, { kind: 'cegat', pol: pd.pol, by: pid, card: a.card });
      s.pending = null; afterReveal(s);
      return { ok: true };
    }

    if (s.phase !== 'turn' || cur(s).pid !== pid) return { ok: false, error: 'Bukan giliranmu.' };

    if (a.t === 'mitigasi') {
      if (s.played) return { ok: false, error: 'Kamu sudah memakai 1 Mitigasi giliran ini.' };
      if (!p.hand.includes(a.card)) return { ok: false, error: 'Kartu tidak ada di tanganmu.' };
      const di = s.board.dampak.findIndex(d => d.uid === a.target);
      if (di >= 0) {
        const d = s.board.dampak[di];
        if (!matches(a.card, d.pol)) return { ok: false, error: 'Mitigasi tidak cocok.' };
        take(a.card); s.discard.push(a.card); s.board.dampak.splice(di, 1);
        const before = s.index; s.index = clamp(s.index + s.rules.restore, 0, s.rules.maxIndex);
        p.pj += s.rules.pjRestore; p.restore++; s.played = true;
        addLog(s, p.name + ' melakukan RESTORASI dengan ' + CARDS[a.card].nama + ': ' + DAMPAK_BY_POL[d.pol].nama + ' dipulihkan. Indeks +' + (s.index - before) + ' → ' + s.index + '.', 'good');
        event(s, { kind: 'restorasi', pol: d.pol, by: pid, card: a.card });
        return { ok: true };
      }
      const bi = s.board.sumber.findIndex(b => b.uid === a.target);
      if (bi >= 0) {
        const b = s.board.sumber[bi];
        if (!matches(a.card, CARDS[b.card].pol)) return { ok: false, error: 'Mitigasi tidak cocok.' };
        take(a.card); s.discard.push(a.card); s.krisisDiscard.push(b.card); s.board.sumber.splice(bi, 1);
        p.pj += s.rules.pjPrevent; p.prevent++; s.played = true;
        addLog(s, p.name + ' melakukan PENCEGAHAN dengan ' + CARDS[a.card].nama + ': ' + CARDS[b.card].nama + ' dihentikan sebelum menyebar.', 'good');
        event(s, { kind: 'pencegahan', pol: CARDS[b.card].pol, by: pid, card: a.card });
        return { ok: true };
      }
      return { ok: false, error: 'Target tidak ditemukan.' };
    }

    if (a.t === 'endTurn') {
      while (p.hand.length < s.handSize) { const c = draw(s); if (!c) break; p.hand.push(c); }
      nextTurn(s);
      return { ok: true };
    }
    return { ok: false, error: 'Aksi tidak dikenal.' };
  }

  // ---------- Bot (rekan setim) ----------
  function botAction(s, pid) {
    if (s.phase === 'krisis') return { t: 'reveal' };
    if (s.phase === 'reaction') { const c = cegatCards(s, pid); return c.length ? { t: 'cegat', card: c[0] } : (s.pending.passed[pid] ? null : { t: 'pass' }); }
    if (s.phase !== 'turn' || cur(s).pid !== pid) return null;
    const mv = mitigasiMoves(s, pid);
    const p = P(s, pid);
    // utamakan restorasi, simpan Konvensi Internasional untuk mencegat
    const score = m => (m.kind === 'restorasi' ? 10 : 6) - (CARDS[m.card].pol === 'all' ? 3 : 0);
    if (mv.length) return mv.sort((x, y) => score(y) - score(x))[0];
    return { t: 'endTurn' };
  }

  // ---------- Tampilan per pemain (sembunyikan kartu orang lain) ----------
  function viewFor(s, pid) {
    const me = P(s, pid);
    return {
      phase: s.phase, turnNo: s.turnNo, handSize: s.handSize, round: s.round, rounds: s.rounds, turn: s.turn, index: s.index, seq: s.seq,
      rules: s.rules, rate: rateOf(s), revealLeft: s.revealLeft, deck: s.deck.length, krisisLeft: s.krisis.length, scenario: s.scenario, lastKrisis: s.lastKrisis, played: s.played,
      board: s.board, log: s.log.slice(-60), events: s.events.slice(-10), result: s.result, chain: s.chain,
      players: s.players.map(p => ({ pid: p.pid, name: p.name, bot: p.bot, role: p.role, pj: p.pj, n: p.hand.length })),
      me: pid, role: me ? me.role : null, hand: me ? me.hand.slice() : [],
      pending: s.pending ? { pol: s.pending.pol, sumberCard: s.pending.sumberCard, jalurCard: s.pending.jalurCard, passed: Object.assign({}, s.pending.passed), can: s.pending.can.slice() } : null,
    };
  }

  const api = { RULES, POL, POL_KEYS, CARDS, KRISIS_IDS, ROLES, ROLE_BY_POL, DAMPAK_BY_POL, penjagaIds, eligible, newGame, apply, botAction, viewFor, mitigasiMoves, cegatCards, matches, rngFrom };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.S2S = api;
})(typeof self !== 'undefined' ? self : this);
