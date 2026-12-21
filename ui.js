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
    const foot = c.kat === 'sumber' ? 'Taruh di pesisir' : c.kat === 'jalur' ? 'Sebarkan Sumber ' + polName(c.pol) : c.kat === 'mitigasi' ? 'Lawan: ' + polName(c.pol) : 'Indeks −15';
    return '<button class="card k-' + c.kat + ' ' + (cls || '') + '" style="--c:' + colorOf(c.pol) + '" data-id="' + id + '"' + (extra || '') + '>' +
      '<span class="band">' + ipol(c.pol) + KAT[c.kat] + '</span>' +
      '<span class="art" style="color:' + colorOf(c.pol) + '"><svg viewBox="0 0 64 60" aria-hidden="true">' + ART[c.kat] + '</svg></span>' +
      '<span><span class="nm">' + esc(c.nama) + '</span><span class="ft">' + esc(foot) + '</span></span></button>';
  }

  // ---------- State UI ----------
  const ui = { role: null, host: null, client: null, me: null, view: null, lobby: null, lastSeq: -1, sheet: null, passed: false, overShown: false, prevTurn: null };
  let NAME = ''; try { NAME = localStorage.getItem('s2s-name') || ''; } catch (e) {}
  $('nm').value = NAME;
  if (/^#[A-Za-z]{4}\d$/.test(location.hash)) $('cd').value = location.hash.slice(1).toUpperCase();

  function show(id) {
    ['home', 'lobby', 'game'].forEach(s => $(s).classList.toggle('hidden', s !== id));
    let seen = false; try { seen = !!localStorage.getItem('s2s-how'); } catch (e) {}
    if (id === 'lobby' && !seen) setTimeout(openHow, 300);
  }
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
    const local = l.code === 'LOKAL';
    $('lCode').textContent = l.code || '····'; $('lCode').classList.toggle('hidden', local);
    $('lInfo').textContent = local ? 'Mode latihan: kamu bermain melawan bot di HP ini. Tambah bot sampai 3–5 pemain, lalu mulai.' : 'Bagikan kode ini ke teman. Mereka buka halaman yang sama, isi nama, lalu masukkan kodenya.';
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

  // ---------- Papan lajur: darat → jalur → laut ----------
  const SHORT = { nut: ['Nutrien', 'Eutrofikasi'], log: ['Logam berat', 'Biomagnifikasi'], min: ['Minyak', 'Oil slick'], pla: ['Plastik', 'Mikroplastik'], asm: ['Gas asam', 'Asidifikasi'] };
  const ICON_DM = '<path d="M12 3l10 18H2Z" fill="currentColor"/><path d="M12 10v5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="18" r="1.3" fill="#fff"/>';
  const WAVE = '<svg viewBox="0 0 44 16" aria-hidden="true"><path d="M2 8c5-6 9 6 14 0s9 6 14 0" fill="none" stroke-width="3" stroke-linecap="round"/><path d="M33 3l8 5-8 5" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const initials = n => n.replace(/^Bot\s+/, '').slice(0, 9);
  function boardHTML(v, o) {
    o = o || {};
    const T = o.targets || new Set(), F = o.fresh || new Set(), pd = v.pending;
    let h = '<div class="lanes"><div class="lhead"><span>Polutan</span><span>Sumber di pesisir</span><span>Jalur</span><span>Dampak di laut</span></div>';
    E.POL_KEYS.forEach((pol, i) => {
      const col = colorOf(pol), srcs = v.board.sumber.filter(b => C[b.card].pol === pol), dms = v.board.dampak.filter(d => d.pol === pol);
      const threat = pd && pd.pol === pol;
      let src = srcs.map(b => '<button class="chip' + (T.has(b.uid) ? ' play' : '') + (F.has(b.uid) ? ' fresh' : '') + '" style="--c:' + col + '" data-id="' + b.card + '" data-uid="' + b.uid + '">' + ipol(pol) + '<span class="n">' + esc(C[b.card].nama) + '</span><span class="o">' + esc(initials(nameOf(v, b.by))) + '</span></button>').join('');
      if (threat) src += '<button class="chip" style="--c:' + col + '" data-id="' + pd.jalurCard + '">' + ipol(pol) + '<span class="n">' + esc(C[pd.sumberCard].nama) + ' + ' + esc(C[pd.jalurCard].nama) + '</span></button>';
      if (!src) src = '<span class="none">aman</span>';
      const dmOn = dms.length > 0, dmUid = dmOn ? dms[0].uid : '';
      const dmCls = 'dm' + (dmOn ? ' on' : '') + (dmOn && T.has(dmUid) ? ' play' : '') + (dmOn && F.has(dmUid) ? ' fresh' : '');
      const dmTxt = esc(SHORT[pol][1]) + (dmOn ? '<br>AKTIF' + (dms.length > 1 ? ' ×' + dms.length : '') : threat ? '<br>TERANCAM' : '');
      h += '<div class="lane' + (threat ? ' threat' : '') + '" data-pol="' + pol + '" style="--c:' + col + '">' +
        '<div class="lp">' + ipol(pol) + esc(SHORT[pol][0]) + '</div>' +
        '<div class="src">' + src + '</div>' +
        '<div class="jl">' + WAVE + esc(C['J' + (i + 1) + 'a'].nama) + '</div>' +
        '<button class="' + dmCls + '" data-id="' + E.DAMPAK_BY_POL[pol].id + '"' + (dmOn ? ' data-uid="' + dmUid + '"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + ICON_DM + '</svg>' + dmTxt + '</button></div>';
    });
    return h + '</div>';
  }

  // ---------- Render meja ----------
  function onView(v) {
    const first = !ui.view, prev = ui.view;
    ui.view = v;
    if (first) { show('game'); ui.lastSeq = v.seq; feedPush('Permainan dimulai. Indeks Kesehatan Laut ' + v.index + '. Jaga agar tidak sampai 0!', 'turn'); }
    if (!first) playEvents(v, prev);
    if (!prev || prev.turnNo !== v.turnNo) {
      if (prev && prev.round !== v.round) feedPush('Ronde ' + v.round + ' dari ' + v.rounds + ' dimulai.', 'turn');
      if (v.phase === 'turn') { const p = v.players[v.turn]; feedPush(p.pid === v.me ? 'Giliranmu!' : 'Giliran ' + p.name + '.', 'turn'); }
    }
    renderGame(v, prev);
    ui.lastSeq = v.seq;
    const myTurn = v.phase === 'turn' && v.players[v.turn].pid === v.me;
    const key = v.turnNo + ':' + myTurn;
    if (myTurn && ui.prevTurn !== key && navigator.vibrate) { try { navigator.vibrate(120); } catch (e) {} }
    ui.prevTurn = key;
    // jendela sanggah: popup hanya kalau kamu benar-benar bisa menyanggah
    if (v.phase === 'reaction') handleReaction(v);
    else { if (ui.sheet === 'react') closeSheet(); ui.passed = false; }
    if (v.phase === 'over' && !ui.overShown) { ui.overShown = true; setTimeout(() => openOver(ui.view), 1500); }
  }

  function renderGame(v, prev) {
    $('gRound').textContent = 'Ronde ' + v.round + ' / ' + v.rounds;
    const pct = Math.max(0, Math.min(100, v.index));
    $('gBar').style.width = pct + '%';
    $('gBar').style.background = pct > 60 ? 'linear-gradient(90deg,#2f8f63,#5cbf8a)' : pct > 30 ? 'linear-gradient(90deg,#c98a1c,#e6b24c)' : 'linear-gradient(90deg,#9e2f22,#d9573f)';
    $('gIdx').textContent = 'Indeks Kesehatan Laut ' + v.index + ' / 100';
    $('gGauge').setAttribute('aria-valuenow', v.index);
    if (prev && prev.index !== v.index) { const g = $('gGauge'); g.classList.remove('hit', 'heal'); void g.offsetWidth; g.classList.add(v.index < prev.index ? 'hit' : 'heal'); }
    $('gPlayers').innerHTML = v.players.map((p, i) => '<div class="pl' + (i === v.turn && v.phase !== 'over' ? ' now' : '') + (p.pid === v.me ? ' me' : '') + '"><span class="pm">' + p.pm + '</span><b>' + esc(p.name) + (p.pid === v.me ? ' (kamu)' : '') + '</b><small>poin · ' + p.n + ' kartu</small></div>').join('');
    const moves = myMoves(v);
    const targets = new Set(moves.map(m => m.target).filter(Boolean));
    const fresh = new Set();
    if (prev) { const old = new Set(prev.board.sumber.map(b => b.uid).concat(prev.board.dampak.map(d => d.uid))); v.board.sumber.concat(v.board.dampak).forEach(x => { if (!old.has(x.uid)) fresh.add(x.uid); }); }
    $('gBoard').innerHTML = boardHTML(v, { targets, fresh });
    (ui.flash || []).forEach(([pol, k]) => { const l = $('gBoard').querySelector('.lane[data-pol="' + pol + '"]'); if (l) l.classList.add(k); });
    ui.flash = [];
    const th = $('gBoard').querySelector('.lane.threat'); if (th) th.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const playable = new Set(moves.map(m => m.card).filter(Boolean));
    $('gHand').innerHTML = v.hand.map(id => cardHTML(id, playable.size ? (playable.has(id) ? 'play' : 'dim') : '')).join('') || '<div class="empty">Tanganmu kosong.</div>';
    renderFeed();
    renderPrompt(v, moves);
  }

  function stepsHTML(v) {
    const cur = v.phase === 'reaction' ? 1 : v.stage === 'polusi' ? 0 : 2;
    return '<ol class="steps">' + ['1 Emisi', '2 Kombo', '3 Mitigasi'].map((t, i) => '<li class="' + (i === cur ? 'now' : i < cur ? 'done' : '') + '">' + t + '</li>').join('') + '</ol>';
  }
  function renderPrompt(v, moves) {
    const el = $('gPrompt'), p = v.players[v.turn];
    const tm = v.timer ? '<span class="t" data-until="' + (v.recvAt + v.timer.ms) + '"></span>' : '';
    const set = (cls, msg) => { el.className = 'prompt' + (cls ? ' ' + cls : ''); el.innerHTML = (v.phase === 'over' ? '' : stepsHTML(v)) + '<div class="msg">' + msg + '</div>'; };
    if (v.phase === 'over') { set('', '<span>Permainan selesai.</span><button class="pri" id="bOver">Lihat hasil</button>'); $('bOver').onclick = () => openOver(v); return; }
    if (v.phase === 'reaction') {
      const pd = v.pending, d = E.DAMPAK_BY_POL[pd.pol], who = nameOf(v, pd.by);
      if (pd.by === v.me) { set('wait', '<span><b>Kombo-mu</b> mengancam laut dengan ' + esc(d.nama) + '. Menunggu apakah ada yang menyanggah…</span>' + tm); return; }
      const cards = E.sanggahCards(pseudo(v), v.me), passed = ui.passed || pd.passed[v.me];
      if (cards.length && !passed) { set('', '<span><b>' + esc(who) + '</b> membuat kombo ' + esc(SHORT[pd.pol][0]) + '. Kamu bisa <b>menyanggah</b>!</span>' + tm + '<button class="ok" id="bReopen">Sanggah?</button>'); $('bReopen').onclick = () => openReaction(v, true); return; }
      set('wait', '<span><b>' + esc(who) + '</b> membuat kombo: ' + esc(d.nama) + ' mengancam. ' + (passed ? 'Menunggu pemain lain…' : 'Kamu tidak punya Mitigasi ' + esc(polName(pd.pol)) + ', jadi kamu otomatis melewati.') + '</span>' + tm);
      return;
    }
    if (p.pid !== v.me) { set('wait', '<span>Giliran <b>' + esc(p.name) + '</b>: ' + (v.stage === 'polusi' ? 'sedang memainkan kartu polusi…' : 'boleh memakai Mitigasi…') + '</span>' + tm); return; }
    if (v.stage === 'polusi') {
      const forced = moves.length && moves.every(m => m.t === 'jalur');
      set('', '<span>' + (forced ? 'Kamu punya <b>Jalur</b> yang cocok dengan Sumber di papan, jadi <b>wajib</b> memasangnya. Ketuk kartu yang menyala.' : 'Mainkan 1 kartu yang menyala: <b>Sumber</b> (taruh di pesisir) atau <b>Jalur</b> (sebarkan Sumber yang warnanya sama).') + '</span>' + tm);
    } else {
      const any = moves.length > 0;
      set('', '<span>' + (any ? 'Boleh pakai 1 <b>Mitigasi</b> yang menyala pada lajur yang berkedip, atau langsung selesai.' : 'Tidak ada Mitigasi yang bisa dipakai sekarang.') + '</span>' + tm + '<button class="' + (any ? '' : 'pri') + '" id="bEnd">Selesai</button>');
      $('bEnd').onclick = () => act({ t: 'endTurn' });
    }
  }

  // ---------- Umpan peristiwa (pengganti popup) ----------
  ui.feed = [];
  function feedPush(text, kind) { ui.feed.unshift({ text, kind: kind || '' }); ui.feed.length = Math.min(ui.feed.length, 40); }
  function renderFeed() { $('gFeed').innerHTML = ui.feed.slice(0, 3).map(f => '<div class="ev ' + f.kind + '"><i></i><span>' + esc(f.text) + '</span></div>').join(''); }

  // ---------- Ketuk kartu ----------
  document.addEventListener('click', e => {
    const card = e.target.closest('.card, .chip, .dm'); if (!card || card.classList.contains('big') || card.closest('.demo')) return;
    if (!ui.view || !$('sheet').classList.contains('hidden') || !$('game').contains(card)) return;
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

  function handleReaction(v) {
    const pd = v.pending, key = 'r' + v.turnNo + pd.sumberCard + pd.jalurCard;
    if (pd.by === v.me || pd.passed[v.me] || ui.passed) return;
    const cards = E.sanggahCards(pseudo(v), v.me);
    if (!cards.length) { // tidak bisa menyanggah: lewati otomatis supaya permainan tidak menunggu
      if (ui.autoKey !== key) { ui.autoKey = key; setTimeout(() => { const w = ui.view; if (w && w.phase === 'reaction' && !w.pending.passed[w.me] && !ui.passed) { ui.passed = true; act({ t: 'pass' }); } }, 1800); }
      return;
    }
    if (ui.reactKey !== key) { ui.reactKey = key; openReaction(v); }
  }
  function openReaction(v) {
    const pd = v.pending, d = E.DAMPAK_BY_POL[pd.pol];
    const cards = E.sanggahCards(pseudo(v), v.me);
    const tm = v.timer && v.timer.kind === 'reaction' ? '<span class="count" data-until="' + (v.recvAt + v.timer.ms) + '"></span>' : '';
    openSheet('react',
      '<h2>Kombo! Kamu bisa menyanggah</h2>' +
      '<p style="text-align:center"><b>' + esc(nameOf(v, pd.by)) + '</b> menyebarkan polutan ' + esc(polName(pd.pol)) + ':</p>' +
      '<div class="combo">' + cardHTML(pd.sumberCard, 'mini') + '<span class="op">+</span>' + cardHTML(pd.jalurCard, 'mini') + '<span class="op">=</span>' + cardHTML(d.id, 'mini') + '</div>' +
      '<div class="sci" style="--c:' + colorOf(pd.pol) + '"><b>' + esc(d.nama) + ':</b> ' + esc(d.teks) + '<span class="ref">' + esc(d.ref) + '</span></div>' +
      '<p>Kalau <b>tidak ada</b> yang menyanggah: Indeks −' + v.rules.damage + ' dan Dampak ini aktif (−' + v.rules.persist + ' tiap akhir ronde). Sisa waktu: ' + tm + '</p>' +
      '<div class="acts">' + cards.map(c => '<button class="ok" data-s="' + c + '">Sanggah pakai ' + esc(C[c].nama) + ' (+' + v.rules.pmSanggah + ' poin)</button>').join('') +
      '<button data-pass>Biarkan saja</button></div>', true);
    const inn = $('sheetIn');
    inn.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { ui.passed = true; act({ t: 'sanggah', card: b.dataset.s }); closeSheet(); });
    inn.querySelector('[data-pass]').onclick = () => { ui.passed = true; act({ t: 'pass' }); closeSheet(); if (ui.view) renderPrompt(ui.view, myMoves(ui.view)); };
  }

  // ---------- Peristiwa → umpan + kedipan lajur ----------
  function playEvents(v) {
    ui.flash = ui.flash || [];
    v.events.filter(ev => ev.seq > ui.lastSeq).forEach(ev => {
      const who = ev.by ? (ev.by === v.me ? 'Kamu' : nameOf(v, ev.by)) : '';
      const D = p => E.DAMPAK_BY_POL[p].nama;
      if (ev.kind === 'sumber') feedPush(who + ' menaruh Sumber ' + C[ev.card].nama + ' di pesisir.', '');
      else if (ev.kind === 'combo') { feedPush(who + ' memasang ' + C[ev.jalur].nama + ' ke ' + C[ev.sumber].nama + ': KOMBO! ' + D(ev.pol) + ' mengancam.', 'combo'); }
      else if (ev.kind === 'sanggah') { feedPush(who + ' menyanggah dengan ' + C[ev.card].nama + '. Dampak batal, +' + v.rules.pmSanggah + ' poin.', 'good'); ui.flash.push([ev.pol, 'flash-good']); }
      else if (ev.kind === 'dampak') { feedPush('Tidak ada yang menyanggah: ' + D(ev.pol) + ' terjadi. Indeks −' + v.rules.damage + ' → ' + ev.index + '.', 'bad'); ui.flash.push([ev.pol, 'flash-bad']); }
      else if (ev.kind === 'restorasi') { feedPush(who + ' memulihkan ' + D(ev.pol) + ' dengan ' + C[ev.card].nama + '. Indeks +' + v.rules.restore + ', +' + v.rules.pmRestore + ' poin.', 'good'); ui.flash.push([ev.pol, 'flash-good']); }
      else if (ev.kind === 'pencegahan') { feedPush(who + ' menghentikan sumber ' + polName(ev.pol) + ' dengan ' + C[ev.card].nama + '. +' + v.rules.pmPrevent + ' poin.', 'good'); ui.flash.push([ev.pol, 'flash-good']); }
      else if (ev.kind === 'persist') feedPush('Akhir ronde: ' + ev.n + ' Dampak aktif & ' + ev.m + ' Sumber di pesisir terus mencemari. Indeks −' + ev.loss + '.', 'bad');
      else if (ev.kind === 'over') feedPush(ev.collapse ? 'Indeks mencapai 0. Laut kolaps!' : 'Permainan selesai. Laut bertahan!', ev.collapse ? 'bad' : 'good');
    });
  }

  // ---------- Cara main (tutorial 1 menit) ----------
  function openHow() {
    const r = (ui.view && ui.view.rules) || E.RULES;
    const demo = { board: { sumber: [{ uid: 'x1', card: 'S2', by: 'a' }, { uid: 'x2', card: 'S5', by: 'b' }], dampak: [{ uid: 'x3', pol: 'asm', card: 'D5', by: 'b' }] }, pending: { pol: 'pla', sumberCard: 'S7', jalurCard: 'J4a', by: 'a' }, players: [{ pid: 'a', name: 'Aqila' }, { pid: 'b', name: 'Bima' }] };
    openSheet('help', '<h2>Cara Main 1 Menit</h2>' +
      '<div class="how"><div class="goal"><b>Tujuan:</b> Indeks Kesehatan Laut mulai dari ' + r.startIndex + '. Kalau sampai <b>0</b>, laut kolaps dan <b>semua kalah</b>. Kalau laut bertahan sampai ronde terakhir, pemain dengan <b>poin</b> terbanyak menang.</div>' +
      '<h3>Membaca papan</h3><p>Tiap baris = satu jenis polutan, mengalir dari kiri (darat) ke kanan (laut): <b>Sumber</b> → <b>Jalur</b> → <b>Dampak</b>.</p>' +
      '<div class="demo">' + boardHTML(demo) + '</div>' +
      '<p class="small">Contoh: Nutrien & Minyak punya Sumber di pesisir (belum menyebar). Plastik sedang <b>kombo</b> (berkedip kuning, menunggu sanggahan). Asidifikasi sudah <b>aktif</b> (merah).</p>' +
      '<h3>Giliranmu, 3 langkah</h3>' +
      '<div class="st"><i>1</i><p><b>Emisi (wajib).</b> Mainkan 1 kartu yang menyala: taruh <b>Sumber</b> di pesisir, atau pasang <b>Jalur</b> ke Sumber yang warnanya sama.</p></div>' +
      '<div class="st"><i>2</i><p><b>Kombo.</b> Sumber + Jalur sewarna = polutan menyebar. Pemain lain yang punya <b>Mitigasi</b> sewarna boleh menyanggah (+' + r.pmSanggah + ' poin). Kalau tidak ada: Indeks −' + r.damage + ' dan Dampak jadi aktif. Popup hanya muncul kalau <b>kamu</b> bisa menyanggah.</p></div>' +
      '<div class="st"><i>3</i><p><b>Mitigasi (boleh).</b> Pakai kartu hijau: pulihkan Dampak aktif (Indeks +' + r.restore + ', +' + r.pmRestore + ' poin) atau hentikan Sumber di pesisir (+' + r.pmPrevent + ' poin). Lalu tekan <b>Selesai</b>; kartumu diisi ulang otomatis.</p></div>' +
      '<div class="goal"><b>Akhir ronde:</b> tiap Dampak aktif −' + r.persist + ', tiap Sumber di pesisir −' + r.persistSrc + '. Jadi bersihkan papan sebelum ronde berakhir!</div>' +
      '<p class="small">Bingung kartu apa? Ketuk kartu atau baris mana pun untuk melihat penjelasan sainsnya. Riwayat lengkap ada di tombol <b>Catatan</b>.</p></div>' +
      '<div class="acts"><button class="pri" data-close>Siap main!</button><a href="rulebook.html" target="_blank" rel="noopener" style="text-align:center;font-weight:700">Panduan lengkap</a></div>');
    try { localStorage.setItem('s2s-how', '1'); } catch (e) {}
  }
  $('bHowHome').onclick = openHow; $('bHowLobby').onclick = openHow;

  // ---------- Log & bantuan ----------
  $('bLog').onclick = () => {
    const v = ui.view;
    openSheet('log', '<h2>Catatan permainan</h2><ul class="log">' + v.log.slice().reverse().map(l => '<li class="' + l.kind + '">' + esc(l.text) + '</li>').join('') + '</ul><div class="acts"><button data-close>Tutup</button></div>');
  };
  $('bHelp').onclick = openHow;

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
