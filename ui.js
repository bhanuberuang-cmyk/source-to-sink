/* Source-to-Sink — antarmuka */
{
  const E = window.S2S, N = window.S2SNet;
  const $ = id => document.getElementById(id);
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const C = E.CARDS, POL = E.POL;
  const KAT = { sumber: 'Sumber', jalur: 'Jalur', mitigasi: 'Mitigasi', dampak: 'Dampak' };

  // ---------- Ikon (SVG sederhana) ----------
  const ICON_POL = {
    nut: '<path d="M12 21C5 17 4 9 12 3c8 6 7 14 0 18Z" fill="currentColor"/><path d="M12 6v14" stroke="#fff" stroke-width="1.6"/>',
    log: '<path d="M12 2l8.5 5v10L12 22l-8.5-5V7Z" fill="currentColor"/><text x="12" y="15.5" font-size="8" font-weight="800" text-anchor="middle" fill="#fff" font-family="sans-serif">Hg</text>',
    min: '<path d="M12 2C8 8 5 11.5 5 15a7 7 0 0 0 14 0c0-3.5-3-7-7-13Z" fill="currentColor"/>',
    pla: '<path d="M10 2h4v3l2 3v13H8V8l2-3Z" fill="currentColor"/><path d="M8 12h8" stroke="#fff" stroke-width="1.6"/>',
    asm: '<path d="M7 14a4.5 4.5 0 0 1 .8-8.9A6 6 0 0 1 19 8a3 3 0 0 1-1 6Z" fill="currentColor"/><path d="M8 17l-1.5 4M12 17l-1.5 4M16 17l-1.5 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    all: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  };
  const ART = {
    sumber: '<rect x="8" y="30" width="44" height="26" fill="currentColor" opacity=".9"/><rect x="40" y="10" width="8" height="22" fill="currentColor"/><path d="M8 30l11-8v8l11-8v8l10-8" fill="currentColor"/><g fill="currentColor" opacity=".35"><circle cx="46" cy="6" r="4"/><circle cx="53" cy="3" r="3"/></g>',
    jalur: '<path d="M4 18c10-8 18 8 28 0s18 8 28 0" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M4 34c10-8 18 8 28 0s14 6 22 2" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity=".6"/><path d="M48 42l10-6-11-4" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="M4 50c10-6 18 6 28 0" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" opacity=".3"/>',
    mitigasi: '<path d="M32 4l22 8v16c0 14-10 24-22 30C20 52 10 42 10 28V12Z" fill="currentColor" opacity=".9"/><path d="M22 31l7 7 14-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    dampak: '<path d="M32 4l28 52H4Z" fill="currentColor" opacity=".9"/><path d="M32 22v16" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="47" r="3.5" fill="#fff"/>',
  };
  const ipol = p => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON_POL[p] + '</svg>';
  const colorOf = p => p === 'all' ? '#1f7a5c' : POL[p].warna;
  const polName = p => p === 'all' ? 'Semua polutan' : POL[p].nama;

  function cardHTML(id, cls, extra) {
    const c = C[id]; if (!c) return '';
    const foot = c.kat === 'sumber' ? 'Asal: ' + c.asal : c.kat === 'jalur' ? 'Membawa: ' + polName(c.pol) : c.kat === 'mitigasi' ? 'Menangani: ' + polName(c.pol) : 'Indeks −15';
    return '<button class="card k-' + c.kat + ' ' + (cls || '') + '" style="--c:' + colorOf(c.pol) + '" data-id="' + id + '"' + (extra || '') + '>' +
      '<span class="band">' + ipol(c.pol) + KAT[c.kat] + ' · ' + esc(polName(c.pol)) + '</span>' +
      '<span class="art" style="color:' + colorOf(c.pol) + '"><svg viewBox="0 0 64 60" aria-hidden="true">' + ART[c.kat] + '</svg></span>' +
      '<span><span class="nm">' + esc(c.nama) + '</span><span class="ft">' + esc(foot) + '</span></span></button>';
  }

  // ---------- State UI ----------
  const ui = { role: null, host: null, client: null, me: null, view: null, lobby: null, lastSeq: -1, sheet: null, passed: false, overShown: false, prevTurn: null };
  let NAME = ''; try { NAME = localStorage.getItem('s2s-name') || ''; } catch (e) {}
  $('nm').value = NAME;
  if (/^#[A-Za-z]{4}\d$/.test(location.hash)) $('cd').value = location.hash.slice(1).toUpperCase();

  function show(id) { ['home', 'lobby', 'game'].forEach(s => $(s).classList.toggle('hidden', s !== id)); }
  function homeErr(t) { $('homeErr').textContent = t; $('homeErr').classList.toggle('hidden', !t); }
  function needName() {
    const n = $('nm').value.trim();
    if (!n) { homeErr('Isi nama kamu dulu ya.'); $('nm').focus(); return null; }
    try { localStorage.setItem('s2s-name', n); } catch (e) {}
    return n.slice(0, 16);
  }
  let toastT;
  function toast(text, kind) { const t = $('toast'); t.textContent = text; t.className = 'toast ' + (kind || ''); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), 3800); }
  function status(t) { $('status').textContent = t; $('status').classList.toggle('hidden', !t); }
  function act(a) { if (ui.role === 'host') ui.host.act(ui.me, a); else ui.client.act(a); }

  const hostCallbacks = () => ({ onLobby: renderLobby, onView: onView, onError: e => toast(e, 'bad'), onStatus: status });

  // ---------- Beranda ----------
  $('bCreate').onclick = async () => {
    const name = needName(); if (!name) return;
    homeErr(''); $('bCreate').disabled = true; $('bCreate').textContent = 'Membuat room…';
    ui.me = N.rid(10); ui.role = 'host';
    ui.host = new N.Host(Object.assign({ name, pid: ui.me }, hostCallbacks()));
    try { await ui.host.open(); show('lobby'); }
    catch (e) { homeErr('Gagal terhubung ke server permainan. Cek internet lalu coba lagi. (' + e.message + ')'); ui.role = null; }
    $('bCreate').disabled = false; $('bCreate').textContent = 'Buat Room';
  };
  $('bBot').onclick = async () => {
    const name = needName(); if (!name) return;
    ui.me = N.rid(10); ui.role = 'host';
    ui.host = new N.Host(Object.assign({ name, pid: ui.me, local: true }, hostCallbacks()));
    await ui.host.open(); ui.host.addBot(); ui.host.addBot(); show('lobby');
  };
  $('bJoin').onclick = async () => {
    const name = needName(); if (!name) return;
    const code = $('cd').value.trim().toUpperCase();
    if (!/^[A-Z]{4}\d$/.test(code)) { homeErr('Kode room terdiri dari 4 huruf + 1 angka, mis. PAUS0.'); return; }
    homeErr(''); $('bJoin').disabled = true; $('bJoin').textContent = '…';
    ui.role = 'client';
    ui.client = new N.Client({ code, name, onLobby: renderLobby, onView, onError: e => toast(e, 'bad'), onStatus: status, onReject: why => { show('home'); homeErr(why); } });
    ui.me = ui.client.pid;
    try { await ui.client.open(); show('lobby'); $('lCode').textContent = code; }
    catch (e) { homeErr('Gagal terhubung. Cek kode dan internet. (' + e.message + ')'); ui.role = null; }
    $('bJoin').disabled = false; $('bJoin').textContent = 'Gabung';
  };

  // ---------- Lobi ----------
  function renderLobby(l) {
    ui.lobby = l;
    if (l.started && ui.view) return;
    const isHost = ui.role === 'host';
    $('lCode').textContent = l.code || '····';
    $('bShare').classList.toggle('hidden', !isHost || l.code === 'LOKAL');
    $('lPlayers').innerHTML = l.players.map(p => '<li><span>' + esc(p.name) + (p.pid === ui.me ? ' (kamu)' : '') + '</span>' +
      (p.host ? '<i class="tag">host</i>' : '') + (p.bot ? '<i class="tag">bot</i>' : '') +
      (isHost && !p.host && !l.started ? '<button data-kick="' + esc(p.pid) + '" aria-label="Keluarkan">✕</button>' : '') + '</li>').join('');
    $('lHost').classList.toggle('hidden', !isHost); $('lWait').classList.toggle('hidden', isHost);
    const n = l.players.length;
    $('bStart').disabled = n < 3; $('bAddBot').disabled = n >= 5;
    $('lHint').textContent = n < 3 ? 'Minimal 3 pemain. Tambahkan bot kalau teman belum cukup.' : n + ' pemain siap. Maksimal 5.';
    if (!l.players.some(p => p.pid === ui.me) && ui.role === 'client' && !l.started) $('lWait').textContent = 'Mendaftarkan kamu ke room…';
    else if (ui.role === 'client') $('lWait').textContent = l.started ? 'Permainan sudah dimulai.' : 'Menunggu host memulai permainan…';
  }
  $('lPlayers').onclick = e => { const b = e.target.closest('[data-kick]'); if (b) ui.host.removePlayer(b.dataset.kick); };
  $('bAddBot').onclick = () => ui.host.addBot();
  $('bStart').onclick = () => { const e = ui.host.start(); if (e) toast(e, 'bad'); };
  $('bShare').onclick = async () => {
    const link = location.origin + location.pathname + location.search + '#' + ui.lobby.code;
    try { await navigator.clipboard.writeText('Ayo main Source-to-Sink! Buka ' + link + ' lalu masukkan kode ' + ui.lobby.code); toast('Link undangan disalin. Tempel di grup chat!', 'good'); }
    catch (e) { toast('Bagikan link ini: ' + link); }
  };
  $('bLeave').onclick = () => { if (ui.client) ui.client.leave(); if (ui.host) ui.host.close(); location.hash = ''; location.reload(); };

  // ---------- Langkah legal untuk saya ----------
  function pseudo(v) { return { board: v.board, rules: v.rules, turnNo: v.turnNo, pending: v.pending, players: [{ pid: v.me, hand: v.hand }] }; }
  function myMoves(v) {
    const mine = v.phase === 'turn' && v.players[v.turn].pid === v.me;
    if (!mine) return [];
    return v.stage === 'polusi' ? E.polusiMoves(pseudo(v), v.me) : E.mitigasiMoves(pseudo(v), v.me);
  }
  const nameOf = (v, pid) => (v.players.find(p => p.pid === pid) || { name: '?' }).name;
  function targetLabel(v, uid) {
    const b = v.board.sumber.find(x => x.uid === uid); if (b) return C[b.card].nama + ' (dari ' + nameOf(v, b.by) + ')';
    const d = v.board.dampak.find(x => x.uid === uid); if (d) return C[d.card].nama;
    return uid;
  }

  // ---------- Render meja ----------
  function onView(v) {
    const first = !ui.view;
    ui.view = v;
    if (first) { show('game'); ui.lastSeq = v.seq; }
    renderGame(v);
    if (!first) playEvents(v);
    ui.lastSeq = v.seq;
    // notifikasi giliran
    const myTurn = v.phase === 'turn' && v.players[v.turn].pid === v.me;
    const key = v.turnNo + ':' + myTurn;
    if (myTurn && ui.prevTurn !== key && navigator.vibrate) { try { navigator.vibrate(120); } catch (e) {} }
    ui.prevTurn = key;
    // jendela sanggah
    if (v.phase === 'reaction') openReaction(v);
    else if (ui.sheet === 'react') closeSheet();
    else if (ui.sheet === 'reactHidden') ui.sheet = null;
    if (v.phase !== 'reaction') ui.passed = false;
    if (v.phase === 'over' && !ui.overShown) { ui.overShown = true; setTimeout(() => openOver(ui.view), 900); }
  }

  function renderGame(v) {
    $('gRound').textContent = 'Ronde ' + v.round + '/' + v.rounds;
    $('gDeck').textContent = 'Dek ' + v.deck;
    const pct = Math.max(0, Math.min(100, v.index));
    $('gBar').style.width = pct + '%';
    $('gBar').style.background = pct > 60 ? 'linear-gradient(90deg,#1f9d6b,#4cc38a)' : pct > 30 ? 'linear-gradient(90deg,#d58b00,#f0b429)' : 'linear-gradient(90deg,#b3261e,#e5534b)';
    $('gIdx').textContent = 'Indeks Kesehatan Laut ' + v.index + '/100';
    $('gGauge').setAttribute('aria-valuenow', v.index);
    $('gPlayers').innerHTML = v.players.map((p, i) => '<div class="pl' + (i === v.turn && v.phase !== 'over' ? ' now' : '') + '"><b>' + esc(p.name) + (p.pid === v.me ? ' (kamu)' : '') + '</b>' +
      p.pm + ' poin · ' + p.n + ' kartu' + (p.bot ? ' · bot' : '') + '</div>').join('');
    const moves = myMoves(v);
    const targets = new Set(moves.map(m => m.target).filter(Boolean));
    $('gSrc').innerHTML = v.board.sumber.length ? v.board.sumber.map(b => cardHTML(b.card, 'mini' + (targets.has(b.uid) ? ' play' : ''), ' data-uid="' + b.uid + '"').replace('</button>', '<span class="owner">' + esc(nameOf(v, b.by)) + '</span></button>')).join('') : '<div class="empty">Belum ada sumber pencemar. Laut masih aman… untuk sekarang.</div>';
    $('gHarm').innerHTML = v.board.dampak.length ? v.board.dampak.map(d => cardHTML(d.card, 'mini' + (targets.has(d.uid) ? ' play' : ''), ' data-uid="' + d.uid + '"')).join('') : '<div class="empty">Tidak ada dampak aktif.</div>';
    const playable = new Set(moves.map(m => m.card).filter(Boolean));
    $('gHand').innerHTML = v.hand.map(id => cardHTML(id, playable.size ? (playable.has(id) ? 'play' : 'dim') : '')).join('') || '<div class="empty">Tanganmu kosong.</div>';
    renderPrompt(v, moves);
  }

  function renderPrompt(v, moves) {
    const el = $('gPrompt'), p = v.players[v.turn];
    const tm = v.timer && v.timer.kind === 'turn' ? '<span class="t" data-until="' + (v.recvAt + v.timer.ms) + '"></span>' : '';
    el.className = 'prompt';
    if (v.phase === 'over') { el.innerHTML = '<span>Permainan selesai.</span><button class="pri" id="bOver">Lihat hasil</button>'; $('bOver').onclick = () => openOver(v); return; }
    if (v.phase === 'reaction') { el.className = 'prompt wait'; el.innerHTML = '<span>KOMBO! Menunggu sanggahan…</span><button id="bReopen">Lihat</button>'; $('bReopen').onclick = () => openReaction(v, true); return; }
    if (p.pid !== v.me) { el.className = 'prompt wait'; el.innerHTML = '<span>Giliran <b>' + esc(p.name) + '</b>' + (v.stage === 'polusi' ? ' (fase emisi)' : ' (fase mitigasi)') + '…</span>' + tm; return; }
    if (v.stage === 'polusi') {
      const forced = moves.length && moves.every(m => m.t === 'jalur');
      el.innerHTML = '<span>Giliranmu! ' + (forced ? 'Ada Sumber yang cocok dengan Jalur di tanganmu, jadi kamu <b>wajib</b> memasang Jalur itu (polutan pasti menyebar).' : 'Mainkan 1 kartu polusi: taruh <b>Sumber</b> di pesisir atau pasang <b>Jalur</b> ke Sumber yang cocok.') + ' Ketuk kartu yang menyala.</span>' + tm;
    } else {
      el.innerHTML = '<span>Fase mitigasi: mainkan 1 <b>Mitigasi</b> yang menyala, atau akhiri giliran.</span>' + tm + '<button class="ok" id="bEnd">Akhiri giliran</button>';
      $('bEnd').onclick = () => act({ t: 'endTurn' });
    }
  }

  // ---------- Ketuk kartu ----------
  document.addEventListener('click', e => {
    const card = e.target.closest('.card'); if (!card || card.classList.contains('big')) return;
    if (!ui.view || !$('sheet').classList.contains('hidden')) return;
    openCard(card.dataset.id, card.dataset.uid);
  });
  function openCard(id, uid) {
    const v = ui.view, c = C[id];
    const moves = myMoves(v).filter(m => uid ? m.target === uid : m.card === id);
    let acts = '';
    moves.forEach((m, i) => {
      let label;
      if (m.t === 'sumber') label = 'Taruh di Zona Pesisir';
      else if (m.t === 'jalur') label = uid ? 'Pasang ' + C[m.card].nama : 'Pasang ke: ' + targetLabel(v, m.target);
      else label = (m.kind === 'restorasi' ? 'Restorasi (Indeks +' + v.rules.restore + ')' : 'Pencegahan (hentikan sumber)') + (uid ? ' pakai ' + C[m.card].nama : ': ' + targetLabel(v, m.target));
      acts += '<button class="' + (m.t === 'mitigasi' ? 'ok' : 'pri') + '" data-m="' + i + '">' + esc(label) + '</button>';
    });
    const sci = c.kat === 'dampak' ? '<div class="sci" style="--c:' + colorOf(c.pol) + '">' + esc(c.teks) + '<span class="ref">' + esc(c.ref) + '</span></div>' : '<div class="sci" style="--c:' + colorOf(c.pol) + '">' + esc(c.teks) + '</div>';
    openSheet('card', cardHTML(id, 'big') + sci + hintFor(c) + '<div class="acts">' + acts + '<button data-close>Tutup</button></div>');
    $('sheetIn').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const m = moves[+b.dataset.m]; closeSheet(); act({ t: m.t, card: m.card, target: m.target }); });
  }
  function hintFor(c) {
    const d = c.pol !== 'all' ? E.DAMPAK_BY_POL[c.pol] : null;
    if (c.kat === 'sumber') return '<p class="small">Kombo: <b>' + esc(c.nama) + '</b> + <b>' + esc(C['J' + (E.POL_KEYS.indexOf(c.pol) + 1) + 'a'].nama) + '</b> → ' + esc(d.nama) + '.</p>';
    if (c.kat === 'jalur') return '<p class="small">Cocok dengan Sumber <b>' + esc(polName(c.pol)) + '</b>. Hasilnya: ' + esc(d.nama) + '.</p>';
    if (c.kat === 'mitigasi') return '<p class="small">Pakai untuk <b>Sanggah</b> (saat ada kombo, +' + ui.view.rules.pmSanggah + ' poin), <b>Restorasi</b> Dampak aktif (Indeks +' + ui.view.rules.restore + ', +' + ui.view.rules.pmRestore + ' poin), atau <b>Pencegahan</b> Sumber di pesisir (+' + ui.view.rules.pmPrevent + ' poin).</p>';
    return '';
  }

  // ---------- Lembar (sheet) ----------
  function openSheet(mode, html, center) { ui.sheet = mode; $('sheetIn').innerHTML = html; $('sheet').className = 'sheet' + (center ? ' center' : ''); $('sheetIn').scrollTop = 0; }
  function closeSheet() { ui.sheet = null; $('sheet').className = 'sheet hidden'; }
  $('sheet').addEventListener('click', e => { if (e.target.closest('[data-close]') || (e.target === $('sheet') && ui.sheet !== 'react')) closeSheet(); });

  function openReaction(v, force) {
    const pd = v.pending, d = E.DAMPAK_BY_POL[pd.pol];
    const key = 'react' + v.seq + JSON.stringify(pd.passed);
    if (ui.sheet === 'react' && ui.reactKey === key && !force) return;
    if (ui.sheet === 'reactHidden' && !force) return;
    ui.reactKey = key;
    const mine = pd.by === v.me, passed = ui.passed || pd.passed[v.me];
    const cards = mine ? [] : E.sanggahCards(pseudo(v), v.me);
    const tm = v.timer && v.timer.kind === 'reaction' ? '<span class="count" data-until="' + (v.recvAt + v.timer.ms) + '"></span>' : '';
    let acts;
    if (mine) acts = '<p><b>Kamu</b> membuat kombo ini. Menunggu apakah ada yang menyanggah… ' + tm + '</p>';
    else if (passed) acts = '<p>Kamu memilih membiarkan. Menunggu pemain lain… ' + tm + '</p>';
    else acts = '<p>' + (cards.length ? 'Kamu bisa <b>MENYANGGAH</b> dengan kartu Mitigasi! ' : 'Kamu tidak punya Mitigasi yang cocok. ') + tm + '</p>' +
      cards.map(c => '<button class="ok" data-s="' + c + '">SANGGAH pakai ' + esc(C[c].nama) + ' (+' + v.rules.pmSanggah + ' poin)</button>').join('') +
      '<button data-pass>' + (cards.length ? 'Biarkan saja' : 'Oke, lanjut') + '</button>';
    openSheet('react',
      '<h2>KOMBO! ' + esc(nameOf(v, pd.by)) + ' menyebarkan polutan</h2>' +
      '<div class="combo">' + cardHTML(pd.sumberCard, 'mini') + '<span class="op">+</span>' + cardHTML(pd.jalurCard, 'mini') + '<span class="op">→</span>' + cardHTML(d.id, 'mini') + '</div>' +
      '<div class="sci" style="--c:' + colorOf(pd.pol) + '"><b>' + esc(d.nama) + ':</b> ' + esc(d.teks) + '<span class="ref">' + esc(d.ref) + '</span></div>' +
      '<p class="small">Jika tidak ada yang menyanggah dengan Mitigasi <b>' + esc(polName(pd.pol)) + '</b> atau <b>Konvensi Internasional</b>, Indeks Kesehatan Laut turun ' + v.rules.damage + ' dan kartu Dampak tetap aktif di laut.</p>' +
      '<div class="acts">' + acts + '<button data-hide class="ghost" style="color:var(--ink);background:#d7ecef">Lihat meja</button></div>', true);
    const inn = $('sheetIn');
    inn.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { act({ t: 'sanggah', card: b.dataset.s }); closeSheet(); ui.sheet = 'reactHidden'; });
    const pb = inn.querySelector('[data-pass]'); if (pb) pb.onclick = () => { ui.passed = true; act({ t: 'pass' }); openReaction(ui.view, true); };
    inn.querySelector('[data-hide]').onclick = () => { closeSheet(); ui.sheet = 'reactHidden'; };
  }

  // ---------- Peristiwa (toast) ----------
  function playEvents(v) {
    v.events.filter(ev => ev.seq > ui.lastSeq).forEach(ev => {
      const who = ev.by ? nameOf(v, ev.by) : '';
      if (ev.kind === 'dampak') toast(E.DAMPAK_BY_POL[ev.pol].nama + ' terjadi! Indeks −' + v.rules.damage + ' → ' + ev.index, 'bad');
      else if (ev.kind === 'sanggah') toast(who + ' menyanggah dengan ' + C[ev.card].nama + '. Laut selamat!', 'good');
      else if (ev.kind === 'restorasi') toast(who + ' memulihkan ' + E.DAMPAK_BY_POL[ev.pol].nama + ' dengan ' + C[ev.card].nama + '. Indeks +' + v.rules.restore, 'good');
      else if (ev.kind === 'pencegahan') toast(who + ' menghentikan sumber ' + polName(ev.pol) + ' sebelum menyebar.', 'good');
      else if (ev.kind === 'persist') toast('Akhir ronde: polusi yang dibiarkan mengurangi Indeks −' + ev.loss, 'bad');
      else if (ev.kind === 'sumber' && ev.by !== v.me) toast(who + ' menaruh ' + C[ev.card].nama + ' di pesisir.');
    });
  }

  // ---------- Log & bantuan ----------
  $('bLog').onclick = () => {
    const v = ui.view;
    openSheet('log', '<h2>Catatan permainan</h2><ul class="log">' + v.log.slice().reverse().map(l => '<li class="' + l.kind + '">' + esc(l.text) + '</li>').join('') + '</ul><div class="acts"><button data-close>Tutup</button></div>');
  };
  $('bHelp').onclick = () => {
    const r = ui.view.rules;
    openSheet('help', '<h2>Cara main singkat</h2><div class="sci"><ol style="margin:0;padding-left:20px">' +
      '<li><b>Fase emisi:</b> taruh 1 kartu <b>Sumber</b> di Zona Pesisir, atau pasang 1 kartu <b>Jalur</b> ke Sumber yang warnanya sama. Kalau bisa memasang Jalur, kamu wajib memasangnya.</li>' +
      '<li><b>Kombo</b> (Sumber + Jalur cocok) mengancam laut. Pemain lain boleh <b>menyanggah</b> dengan Mitigasi yang cocok (+' + r.pmSanggah + ' poin). Kalau tidak, Indeks −' + r.damage + ' dan Dampak tetap aktif.</li>' +
      '<li><b>Fase mitigasi:</b> boleh mainkan 1 Mitigasi: <b>Restorasi</b> Dampak aktif (Indeks +' + r.restore + ', +' + r.pmRestore + ' poin) atau <b>Pencegahan</b> Sumber di pesisir (+' + r.pmPrevent + ' poin).</li>' +
      '<li>Akhir ronde: tiap Dampak aktif −' + r.persist + ', tiap Sumber di pesisir −' + r.persistSrc + '.</li>' +
      '<li>Indeks 0 = semua kalah. Kalau laut bertahan sampai ronde terakhir, poin mitigasi terbanyak menang.</li></ol></div>' +
      '<p><a href="rulebook.html" target="_blank" rel="noopener">Buka rulebook lengkap</a></p><div class="acts"><button data-close>Tutup</button></div>');
  };

  // ---------- Akhir permainan ----------
  function openOver(v) {
    const r = v.result; if (!r) return;
    $('toast').classList.add('hidden');
    const head = r.collapse ? '<h2>Laut kolaps!</h2><p>Indeks Kesehatan Laut mencapai 0. Semua pemain kalah: tanpa laut yang sehat, tidak ada yang menang.</p>'
      : '<h2>' + (r.winners.includes(v.me) ? 'Kamu menang!' : esc(r.winners.map(p => nameOf(v, p)).join(' & ')) + ' menang!') + '</h2><p>Laut bertahan dengan Indeks <b>' + v.index + '</b>.</p>';
    const rows = r.ranking.map((p, i) => '<tr><td>' + (i + 1) + '. ' + esc(p.name) + '</td><td>' + p.combos + '</td><td><b>' + p.pm + '</b></td></tr>').join('');
    const chain = v.chain.map(x => '<div>' + esc(C[x.s].nama) + ' → ' + esc(C[x.j].nama) + ' → ' + (x.ok ? '<b style="color:var(--bad)">' + esc(C[x.d].nama) + '</b>' : '<s>' + esc(C[x.d].nama) + '</s> <b style="color:var(--good)">dicegah ' + esc(C[x.m].nama) + '</b>') + '</div>').join('') || '<div>Tidak ada kombo yang terbentuk.</div>';
    openSheet('over', head + '<table class="rank"><tr><th>Pemain</th><th>Dampak dipicu</th><th>Poin</th></tr>' + rows + '</table>' +
      '<h3 style="width:100%">Jejak source-to-sink permainan ini</h3><div class="chain">' + chain + '</div>' +
      '<div class="acts"><button class="pri" id="bAgain">Main lagi</button><button data-close>Lihat meja</button></div>', true);
    $('bAgain').onclick = () => { if (ui.client) ui.client.leave(); if (ui.host) ui.host.close(); location.reload(); };
  }

  // ---------- Hitung mundur ----------
  setInterval(() => {
    document.querySelectorAll('[data-until]').forEach(el => { const s = Math.max(0, Math.ceil((+el.dataset.until - Date.now()) / 1000)); el.textContent = s + ' dtk'; });
  }, 250);
}
