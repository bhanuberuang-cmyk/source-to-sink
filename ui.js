/* Source-to-Sink — antarmuka */
{
  const E = window.S2S, N = window.S2SNet;
  const $ = id => document.getElementById(id);
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const C = E.CARDS, POL = E.POL;
  const KAT = { sumber: 'Sumber', jalur: 'Jalur', mitigasi: 'Mitigasi', dampak: 'Dampak', peran: 'Peran' };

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
    peran: '<circle cx="32" cy="15" r="10" fill="currentColor"/><path d="M12 58c0-16 9-26 20-26s20 10 20 26Z" fill="currentColor" opacity=".9"/><path d="M32 36l5 8-5 10-5-10Z" fill="#fff"/>',
    dampak: '<path d="M32 4l28 52H4Z" fill="currentColor" opacity=".9"/><path d="M32 22v16" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="47" r="3.5" fill="#fff"/>',
  };
  // Bot Krisis: monster gumpalan minyak dan asap bermata kuning
  const BOT_SVG = '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="#8b8f9c" opacity=".55"><circle cx="20" cy="9" r="5"/><circle cx="28" cy="5" r="4"/><circle cx="44" cy="8" r="5"/></g>' +
    '<path d="M9 40C9 23 19 11 32 11s23 12 23 29c0 6-2 10-5 12 0 5-4 6-5 2-2 5-6 5-7 0-2 4-6 4-7 0-3 4-7 3-7-1-3 2-6-1-6-5-3-2-6-4-6-8Z" fill="#17161f"/>' +
    '<ellipse cx="22" cy="20" rx="6" ry="3" fill="#fff" opacity=".12" transform="rotate(-25 22 20)"/>' +
    '<path d="M16 23l11 5M48 23l-11 5" stroke="#e6b24c" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="24" cy="32" r="5" fill="#e6b24c"/><circle cx="40" cy="32" r="5" fill="#e6b24c"/><circle cx="25" cy="33" r="2" fill="#17161f"/><circle cx="39" cy="33" r="2" fill="#17161f"/>' +
    '<path d="M23 44l4 3 5-3 5 3 4-3" fill="none" stroke="#e6b24c" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  const ipol = p => '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON_POL[p] + '</svg>';
  const colorOf = p => p === 'all' ? '#1f7a5c' : POL[p].warna;
  const polName = p => p === 'all' ? 'Semua polutan' : POL[p].nama;

  function cardHTML(id, cls, extra) {
    const c = C[id]; if (!c) return '';
    const foot = c.kat === 'sumber' ? 'Kartu krisis · pesisir' : c.kat === 'jalur' ? 'Kartu krisis · sebarkan' : c.kat === 'mitigasi' ? 'Lawan: ' + polName(c.pol) : c.kat === 'peran' ? 'Spesialis ' + polName(c.pol) : 'Indeks −' + E.RULES.damage;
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
  const SFX = window.SFX || { play() {}, setMuted() {}, isMuted: () => true };
  function act(a) { if (a.t === 'mitigasi' || a.t === 'cegat') SFX.play('play'); if (ui.role === 'host') ui.host.act(ui.me, a); else ui.client.act(a); }
  // suara klik untuk semua tombol & kartu yang diketuk
  document.addEventListener('pointerdown', e => { if (e.target.closest('button, .card, .chip, .dm, .jl, a, #kx')) SFX.play('tap'); }, true);
  function syncSnd() { const b = $('bSnd'); if (!b) return; const m = SFX.isMuted(); b.classList.toggle('off', m); b.setAttribute('aria-label', m ? 'Nyalakan suara' : 'Matikan suara'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>' + (m ? '<path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' : '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>') + '</svg>'; }
  if ($('bSnd')) $('bSnd').onclick = () => { SFX.setMuted(!SFX.isMuted()); syncSnd(); };
  syncSnd();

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
    $('lInfo').textContent = local ? 'Mode latihan: kamu dan bot satu tim Penjaga Laut melawan Bot Krisis. Tambah bot sampai 3–5 pemain, lalu mulai.' : 'Bagikan kode ini ke teman. Semua pemain satu tim Penjaga Laut melawan Bot Krisis.';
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
  // state tiruan dari view, supaya fungsi aturan di engine bisa dipakai di sisi pemain
  function pseudo(v) {
    return { phase: v.phase, turn: v.turn, played: v.played, board: v.board, rules: v.rules, pending: v.pending,
      players: v.players.map(p => Object.assign({}, p, { hand: p.pid === v.me ? v.hand : [] })) };
  }
  const myTurn = v => v.phase === 'turn' && v.players[v.turn].pid === v.me;
  function myMoves(v) { return myTurn(v) ? E.mitigasiMoves(pseudo(v), v.me) : []; }
  const nameOf = (v, pid) => (v.players.find(p => p.pid === pid) || { name: '?' }).name;
  const roleName = pol => E.ROLE_BY_POL[pol].nama;
  function targetLabel(v, uid) {
    const b = v.board.sumber.find(x => x.uid === uid); if (b) return C[b.card].nama + ' (Sumber di pesisir)';
    const d = v.board.dampak.find(x => x.uid === uid); if (d) return C[d.card].nama;
    return uid;
  }

  // ---------- Papan lajur: darat → jalur → laut ----------
  const SHORT = { nut: ['Nutrien', 'Eutrofikasi'], log: ['Logam berat', 'Biomagnifikasi'], min: ['Minyak', 'Oil slick'], pla: ['Plastik', 'Mikroplastik'], asm: ['Gas asam', 'Asidifikasi'] };
  const ICON_DM = '<path d="M12 3l10 18H2Z" fill="currentColor"/><path d="M12 10v5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="18" r="1.3" fill="#fff"/>';
  const WAVE = '<svg viewBox="0 0 44 16" aria-hidden="true"><path d="M2 8c5-6 9 6 14 0s9 6 14 0" fill="none" stroke-width="3" stroke-linecap="round"/><path d="M33 3l8 5-8 5" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function boardHTML(v, o) {
    o = o || {};
    const T = o.targets || new Set(), F = o.fresh || new Set(), pd = v.pending, jal = v.board.jalur || [];
    let h = '<div class="lanes"><div class="lhead"><span>Polutan</span><span>Sumber di pesisir</span><span>Jalur</span><span>Dampak</span></div>';
    E.POL_KEYS.forEach((pol, i) => {
      const col = colorOf(pol), srcs = v.board.sumber.filter(b => C[b.card].pol === pol), dms = v.board.dampak.filter(d => d.pol === pol);
      const threat = pd && pd.pol === pol, jOn = jal.find(j => j.pol === pol);
      let src = srcs.map(b => '<button class="chip' + (T.has(b.uid) ? ' play' : '') + (F.has(b.uid) ? ' fresh' : '') + '" style="--c:' + col + '" data-id="' + b.card + '" data-uid="' + b.uid + '">' + ipol(pol) + '<span class="n">' + esc(C[b.card].nama) + '</span></button>').join('');
      if (threat) src += '<button class="chip" style="--c:' + col + '" data-id="' + pd.jalurCard + '">' + ipol(pol) + '<span class="n">' + esc(C[pd.sumberCard].nama) + ' + ' + esc(C[pd.jalurCard].nama) + '</span></button>';
      if (!src) src = '<span class="none">aman</span>';
      const dmOn = dms.length > 0, dmUid = dmOn ? dms[0].uid : '';
      const dmCls = 'dm' + (dmOn ? ' on' : '') + (dmOn && T.has(dmUid) ? ' play' : '') + (dmOn && F.has(dmUid) ? ' fresh' : '');
      const dmTxt = esc(SHORT[pol][1]) + (dmOn ? '<br>AKTIF' + (dms.length > 1 ? ' ×' + dms.length : '') : threat ? '<br>TERANCAM' : '');
      const jlTxt = esc(C['J' + (i + 1) + 'a'].nama) + (jOn ? '<em>AKTIF</em>' : '');
      h += '<div class="lane' + (threat ? ' threat' : '') + (o.scenario === pol ? ' scen' : '') + '" data-pol="' + pol + '" style="--c:' + col + '">' +
        '<div class="lp">' + ipol(pol) + esc(SHORT[pol][0]) + '</div>' +
        '<div class="src">' + src + '</div>' +
        '<button class="jl' + (jOn ? ' on' : '') + '" data-id="' + (jOn ? jOn.card : 'J' + (i + 1) + 'a') + '">' + WAVE + jlTxt + '</button>' +
        '<button class="' + dmCls + '" data-id="' + E.DAMPAK_BY_POL[pol].id + '"' + (dmOn ? ' data-uid="' + dmUid + '"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + ICON_DM + '</svg>' + dmTxt + '</button></div>';
    });
    return h + '</div>';
  }

  // ---------- Render meja ----------
  function onView(v) {
    const first = !ui.view, prev = ui.view;
    ui.view = v;
    if (first) {
      show('game'); ui.lastSeq = v.seq;
      feedPush('Tim Penjaga siap. Indeks Kesehatan Laut ' + v.index + '. Krisis awal: ' + polName(v.scenario) + ' sudah mencemari pesisir.', 'turn');
      if (v.role) setTimeout(() => { if (ui.view && ui.view.phase !== 'over' && !ui.sheet) openRole(ui.view); }, 400);
    }
    if (v.phase !== 'over' && (!prev || prev.turnNo !== v.turnNo)) ui.turnItem = { kind: 'turn', pid: v.players[v.turn].pid, round: v.round, rate: v.rate };
    if (!first) playEvents(v, prev); else if (ui.turnItem) { kxPush(ui.turnItem); ui.turnItem = null; }
    if (!prev || prev.turnNo !== v.turnNo) {
      if (prev && prev.round !== v.round) feedPush('Ronde ' + v.round + ' dari ' + v.rounds + ': Bot Krisis kini membuka ' + v.rate + ' kartu tiap giliran.', 'turn');
      if (v.phase !== 'over') { const p = v.players[v.turn]; feedPush(p.pid === v.me ? 'Giliranmu! Bot Krisis membuka kartu dulu.' : 'Giliran ' + p.name + '.', 'turn'); }
    }
    renderGame(v, prev);
    ui.lastSeq = v.seq;
    const mine = myTurn(v);
    const key = v.turnNo + ':' + mine;
    if (mine && ui.prevTurn !== key && navigator.vibrate) { try { navigator.vibrate(120); } catch (e) {} }
    ui.prevTurn = key;
    // jendela cegat: popup hanya untuk pemain yang boleh DAN bisa mencegat
    if (v.phase === 'reaction') handleReaction(v);
    else { if (ui.sheet === 'react') closeSheet(); ui.passed = false; }
    if (v.phase === 'over') { ui.kq = []; clearTimeout(ui.kxT); ui.kxCur = null; kxIdle(); }
    else if (!ui.kxCur) kxIdle();
    if (v.phase === 'over' && !ui.overShown) { ui.overShown = true; setTimeout(() => { SFX.play(v.result && v.result.collapse ? 'lose' : 'win'); openOver(ui.view); }, 1500); }
  }

  function renderGame(v, prev) {
    $('gRound').textContent = 'Ronde ' + v.round + '/' + v.rounds + ' · ' + v.rate + ' kartu krisis';
    const pct = Math.max(0, Math.min(100, v.index));
    $('gBar').style.width = pct + '%';
    $('gBar').style.background = pct > 60 ? 'linear-gradient(90deg,#2f8f63,#5cbf8a)' : pct > 30 ? 'linear-gradient(90deg,#c98a1c,#e6b24c)' : 'linear-gradient(90deg,#9e2f22,#d9573f)';
    $('gIdx').textContent = 'Indeks Kesehatan Laut ' + v.index + ' / 100';
    $('gGauge').setAttribute('aria-valuenow', v.index);
    if (prev && prev.index !== v.index) { const g = $('gGauge'); g.classList.remove('hit', 'heal'); void g.offsetWidth; g.classList.add(v.index < prev.index ? 'hit' : 'heal'); }
    $('gPlayers').innerHTML = '<button class="pl foe' + (v.phase === 'krisis' ? ' now' : '') + '" data-foe="1"><span class="rl">' + BOT_SVG + '</span><b>Bot Krisis</b><small>lawan · dek ' + v.krisisLeft + ' kartu</small></button>' + v.players.map((p, i) => '<button class="pl' + (i === v.turn && v.phase !== 'over' ? ' now' : '') + (p.pid === v.me ? ' me' : '') + '" data-role="' + p.role + '" style="--c:' + colorOf(p.role) + '">' +
      '<span class="rl">' + ipol(p.role) + '</span><b>' + esc(p.name) + (p.pid === v.me ? ' (kamu)' : '') + '</b><small>' + esc(roleName(p.role)) + ' · ' + p.pj + ' PJ</small></button>').join('');
    const moves = myMoves(v);
    const targets = new Set(moves.map(m => m.target).filter(Boolean));
    const fresh = new Set();
    if (prev) { const old = new Set(prev.board.sumber.map(b => b.uid).concat(prev.board.dampak.map(d => d.uid))); v.board.sumber.concat(v.board.dampak).forEach(x => { if (!old.has(x.uid)) fresh.add(x.uid); }); }
    $('gBoard').innerHTML = boardHTML(v, { targets, fresh, scenario: v.scenario });
    (ui.flash || []).forEach(([pol, k]) => { const l = $('gBoard').querySelector('.lane[data-pol="' + pol + '"]'); if (l) l.classList.add(k); });
    ui.flash = [];
    const th = $('gBoard').querySelector('.lane.threat'); if (th) th.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const playable = new Set(moves.map(m => m.card).filter(Boolean));
    $('gHand').innerHTML = v.hand.map(id => cardHTML(id, playable.size ? (playable.has(id) ? 'play' : 'dim') : '')).join('') || '<div class="empty">Tanganmu kosong.</div>';
    renderFeed();
    renderPrompt(v, moves);
    $('game').classList.toggle('myturn', v.phase !== 'over' && v.players[v.turn].pid === v.me);
    const P = $('gPlayers'), nowEl = P.querySelector('.pl.now:not(.foe)') || P.querySelector('.pl.now');
    if (nowEl && (nowEl.offsetLeft < P.scrollLeft || nowEl.offsetLeft + nowEl.offsetWidth > P.scrollLeft + P.clientWidth)) P.scrollTo({ left: nowEl.offsetLeft - 12, behavior: 'smooth' });
  }

  function stepsHTML(v) {
    const cur = v.phase === 'krisis' ? 0 : v.phase === 'reaction' ? 1 : 2;
    return '<ol class="steps">' + ['1 Krisis', '2 Cegat', '3 Aksi'].map((t, i) => '<li class="' + (i === cur ? 'now' : i < cur ? 'done' : '') + '">' + t + '</li>').join('') + '</ol>';
  }
  function renderPrompt(v, moves) {
    const el = $('gPrompt'), p = v.players[v.turn], meNow = p.pid === v.me;
    const tm = v.timer ? '<span class="t" data-until="' + (v.recvAt + v.timer.ms) + '"></span>' : '';
    const set = (cls, msg) => { el.className = 'prompt' + (cls ? ' ' + cls : ''); el.innerHTML = (v.phase === 'over' ? '' : '<div class="ph"><span class="who' + (meNow ? ' me' : '') + '">' + (meNow ? 'Giliranmu' : 'Giliran ' + esc(p.name)) + '</span>' + stepsHTML(v) + '</div>') + '<div class="msg">' + msg + '</div>'; };
    if (v.phase === 'over') { set('', '<span>Permainan selesai.</span><button class="pri" id="bOver">Lihat hasil</button>'); $('bOver').onclick = () => openOver(v); return; }
    if (v.phase === 'krisis') {
      set('wait', '<span>Tunggu, <b>Bot Krisis</b> membuka kartu (' + (v.rate - v.revealLeft + 1) + ' dari ' + v.rate + ')…</span>');
      return;
    }
    if (v.phase === 'reaction') {
      const pd = v.pending, d = E.DAMPAK_BY_POL[pd.pol];
      const cards = E.cegatCards(pseudo(v), v.me), passed = ui.passed || pd.passed[v.me];
      if (cards.length && !passed) { set('', '<span><b>ANCAMAN ' + esc(SHORT[pd.pol][1]) + '!</b> Kamu bisa <b>mencegat</b>.</span>' + tm + '<button class="ok" id="bReopen">Cegat?</button>'); $('bReopen').onclick = () => openReaction(v); return; }
      const waiting = pd.can.filter(q => !pd.passed[q]).map(q => q === v.me ? 'kamu' : esc(nameOf(v, q)));
      set('wait', '<span>' + (waiting.length ? 'Menunggu <b>' + waiting.join(', ') + '</b> memutuskan cegat…' : 'Ancaman ' + esc(SHORT[pd.pol][1]) + '…') + '</span>' + tm);
      return;
    }
    if (!meNow) { set('wait', '<span><b>' + esc(p.name) + '</b> sedang memilih Mitigasi…</span>' + tm); return; }
    let msg;
    if (v.played) msg = 'Sudah beraksi. Tekan <b>Selesai</b>.';
    else if (moves.length) msg = 'Ketuk kartu yang <b>menyala</b> untuk beraksi, atau <b>Selesai</b>.';
    else msg = 'Tak ada kartu yang cocok. Simpan untuk mencegat, lalu <b>Selesai</b>.';
    set('', '<span>' + msg + '</span>' + tm + '<button class="' + (moves.length && !v.played ? '' : 'pri') + '" id="bEnd">Selesai</button>');
    $('bEnd').onclick = () => act({ t: 'endTurn' });
  }

  // ---------- Umpan peristiwa (pengganti popup) ----------
  ui.feed = [];
  function feedPush(text, kind) { ui.feed.unshift({ text, kind: kind || '' }); ui.feed.length = Math.min(ui.feed.length, 40); }
  function renderFeed() { if (!$('gFeed')) return; $('gFeed').innerHTML = ui.feed.slice(0, 3).map(f => '<div class="ev ' + f.kind + '"><i></i><span>' + esc(f.text) + '</span></div>').join(''); }

  // ---------- Ketuk kartu / pemain ----------
  document.addEventListener('click', e => {
    if (!ui.view || !$('sheet').classList.contains('hidden')) return;
    if (e.target.closest('.pl[data-foe]')) { openFoe(); return; }
    const pl = e.target.closest('.pl[data-role]');
    if (pl && $('game').contains(pl)) { openRoleInfo(pl.dataset.role); return; }
    const card = e.target.closest('.card, .chip, .dm, .jl'); if (!card || card.classList.contains('big') || card.closest('.demo')) return;
    if (!$('game').contains(card)) return;
    openCard(card.dataset.id, card.dataset.uid);
  });
  function openCard(id, uid) {
    const v = ui.view, c = C[id];
    const moves = myMoves(v).filter(m => uid ? m.target === uid : m.card === id);
    let acts = '';
    moves.forEach((m, i) => {
      const label = (m.kind === 'restorasi' ? 'Restorasi (Indeks +' + v.rules.restore + ')' : 'Pencegahan (hentikan Sumber)') + (uid ? ' pakai ' + C[m.card].nama : ': ' + targetLabel(v, m.target));
      acts += '<button class="ok" data-m="' + i + '">' + esc(label) + '</button>';
    });
    const sci = '<div class="sci" style="--c:' + colorOf(c.pol) + '">' + esc(c.teks) + (c.ref ? '<span class="ref">' + esc(c.ref) + '</span>' : '') + '</div>';
    openSheet('card', cardHTML(id, 'big') + sci + hintFor(c) + '<div class="acts">' + acts + '<button data-close>Tutup</button></div>');
    $('sheetIn').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const m = moves[+b.dataset.m]; closeSheet(); act({ t: 'mitigasi', card: m.card, target: m.target }); });
  }
  const mitOf = pol => C['M' + (E.POL_KEYS.indexOf(pol) + 1) + 'a'];
  function hintFor(c) {
    const r = ui.view.rules, d = c.pol !== 'all' ? E.DAMPAK_BY_POL[c.pol] : null;
    if (c.kat === 'sumber') return '<p class="small">Kartu krisis (dibuka Bot Krisis). Kalau Jalur <b>' + esc(C['J' + (E.POL_KEYS.indexOf(c.pol) + 1) + 'a'].nama) + '</b> muncul, menjadi ancaman ' + esc(d.nama) + '. Hentikan lebih dulu dengan <b>' + esc(mitOf(c.pol).nama) + '</b> (Pencegahan). Selama di pesisir: Indeks −' + r.persistSrc + ' tiap akhir ronde.</p>';
    if (c.kat === 'jalur') return '<p class="small">Kartu krisis. Menyebarkan Sumber <b>' + esc(polName(c.pol)) + '</b> menjadi ' + esc(d.nama) + '. Kalau belum ada Sumber, Jalur ini <b>aktif</b> sampai akhir ronde dan Sumber sewarna yang muncul langsung menyebar.</p>';
    if (c.kat === 'mitigasi') return '<p class="small"><b>Cegat</b> ancaman ' + esc(polName(c.pol)) + ' (+' + r.pjCegat + ' PJ; saat giliranmu, atau kapan pun kalau kamu spesialisnya), <b>Restorasi</b> Dampak aktif (Indeks +' + r.restore + ', +' + r.pjRestore + ' PJ), atau <b>Pencegahan</b> Sumber di pesisir (+' + r.pjPrevent + ' PJ).</p>';
    if (c.kat === 'dampak') return '<p class="small">Terjadi kalau ancaman tidak dicegat: Indeks −' + r.damage + ', lalu −' + r.persist + ' tiap akhir ronde selama aktif. Pulihkan dengan <b>' + esc(mitOf(c.pol).nama) + '</b> atau Konvensi Internasional.</p>';
    if (c.kat === 'peran') return roleAbility(c.pol);
    return '';
  }
  const roleAbility = pol => '<p class="small"><b>Kemampuan Siaga:</b> boleh mencegat ancaman <b>' + esc(polName(pol)) + '</b> kapan pun, walau bukan giliranmu. Pemain lain hanya boleh mencegat saat gilirannya sendiri.</p>';

  // ---------- Panggung: satu baris tetap di antara papan dan tombol, menceritakan langkah demi langkah ----------
  // Tidak pernah menutupi kartu/tombol. Antrean supaya urutan kejadian terbaca: giliran → kartu krisis → hasil → aksi.
  ui.kq = []; ui.kxT = null; ui.kxCur = null;
  const roleAv = pol => '<span class="rav" style="--c:' + colorOf(pol) + '">' + ipol(pol) + '</span>';
  const botAv = '<span class="rav foe">' + BOT_SVG + '</span>';
  function kxPush(it) { ui.kq.push(it); if (ui.kq.length > 5) ui.kq.splice(0, ui.kq.length - 5); if (!ui.kxCur) kxNext(); }
  function kxNext() {
    clearTimeout(ui.kxT); const it = ui.kq.shift(); ui.kxCur = it || null;
    if (!it) return kxIdle();
    renderKx(it); kxSound(it);
    // tempo santai: tiap kartu tampil cukup lama untuk dibaca (ketuk panggung untuk lanjut lebih cepat)
    const base = it.kind === 'combo' ? (it.result ? 3800 : 3400) : it.kind === 'turn' ? 2400 : 3000;
    ui.kxT = setTimeout(kxNext, ui.kq.length ? Math.min(base, 1800) : base); // kalau antrean menumpuk, percepat
  }
  function kxSound(it) {
    const later = (n, ms) => setTimeout(() => SFX.play(n), ms);
    if (it.kind === 'sumber') { SFX.play('flip'); later('sumber', 200); }
    else if (it.kind === 'jalur') { SFX.play('flip'); later('jalur', 200); }
    else if (it.kind === 'combo') { SFX.play('flip'); later('alarm', 260); if (it.result) later(it.result.ok ? 'up' : 'down', 1100); }
    else if (it.kind === 'turn') { if (ui.view && it.pid === ui.view.me) SFX.play('turn'); }
    else if (it.kind === 'act') SFX.play('up');
    else if (it.kind === 'persist') SFX.play('down');
  }
  function kxIdle() { const v = ui.view; if (!v) return; renderKx({ kind: 'idle' }); }
  $('kx').onclick = () => { if (ui.kxCur) kxNext(); };
  function kxResult(pol, result) {
    const list = [ui.kxCur].concat(ui.kq).filter(x => x && x.kind === 'combo' && x.pol === pol && !x.result);
    const it = list[list.length - 1]; if (!it) return;
    it.result = result;
    if (it === ui.kxCur) { renderKx(it); SFX.play(result.ok ? 'up' : 'down'); clearTimeout(ui.kxT); ui.kxT = setTimeout(kxNext, 2800); }
  }
  function renderKx(it) {
    const v = ui.view, el = $('kx'); if (!v) return;
    const cur = v.players[v.turn], curName = cur.pid === v.me ? 'kamu' : cur.name;
    let av = botAv, title = 'Bot Krisis', sub = '', cards = '', msg = '', cls = 'foe';
    const k = it.k ? 'kartu ' + it.k + ' dari ' + it.of : '';
    if (it.kind === 'idle') {
      if (v.phase === 'over') { cls = ''; av = ''; title = 'Permainan selesai'; msg = 'Tekan <b>Lihat hasil</b>.'; }
      else if (v.phase === 'krisis') { sub = 'membuka kartu untuk giliran ' + curName; cards = '<div class="kback"><span>' + BOT_SVG + '</span></div>'; msg = 'Mengocok dek… (' + (v.rate - v.revealLeft + 1) + ' dari ' + v.rate + ')'; }
      else if (v.phase === 'reaction') {
        const pd = v.pending; cls = 'bad'; title = 'Ancaman ' + SHORT[pd.pol][1] + '!';
        cards = cardHTML(pd.sumberCard, 'tiny') + '<i>+</i>' + cardHTML(pd.jalurCard, 'tiny') + '<i>=</i>' + cardHTML(E.DAMPAK_BY_POL[pd.pol].id, 'tiny');
        msg = 'Menunggu pencegat: ' + esc(curName) + ' atau ' + esc(roleName(pd.pol)) + '.';
      } else {
        av = roleAv(cur.role); cls = cur.pid === v.me ? 'mine' : 'turn';
        title = cur.pid === v.me ? 'Giliranmu' : 'Giliran ' + cur.name; sub = roleName(cur.role);
        msg = cur.pid === v.me ? (v.played ? 'Tekan <b>Selesai</b> di bawah.' : 'Pakai 1 Mitigasi yang menyala, atau tekan <b>Selesai</b>.') : 'Sedang memilih Mitigasi…';
      }
    } else if (it.kind === 'turn') {
      const p = v.players.find(x => x.pid === it.pid) || cur, mine = p.pid === v.me;
      av = roleAv(p.role); cls = mine ? 'mine big' : 'turn big';
      title = mine ? 'Giliranmu!' : 'Giliran ' + p.name; sub = 'Ronde ' + it.round + ' · ' + roleName(p.role);
      msg = 'Bot Krisis membuka ' + it.rate + ' kartu dulu, lalu ' + (mine ? 'kamu' : esc(p.name)) + ' beraksi.';
    } else if (it.kind === 'sumber') {
      sub = k; cls = 'foe warn'; cards = cardHTML(it.card, 'tiny flip');
      msg = '<b>' + esc(C[it.card].nama) + '</b> mencemari pesisir (lajur ' + esc(SHORT[it.pol][0]) + ').';
    } else if (it.kind === 'jalur') {
      sub = k; cls = 'foe warn'; cards = cardHTML(it.card, 'tiny flip');
      msg = '<b>' + esc(C[it.card].nama) + '</b> AKTIF sampai akhir ronde. Sumber ' + esc(SHORT[it.pol][0]) + ' berikutnya langsung menyebar!';
    } else if (it.kind === 'combo') {
      const res = it.result; sub = k;
      cls = res ? (res.ok ? 'good' : 'bad') : 'bad';
      cards = cardHTML(it.sumber, 'tiny') + '<i>+</i>' + cardHTML(it.jalur, 'tiny' + (it.shown ? '' : ' flip')) + '<i>=</i>' + cardHTML(E.DAMPAK_BY_POL[it.pol].id, 'tiny' + (res && res.ok ? ' x' : ''));
      title = 'Ancaman ' + SHORT[it.pol][1] + '!';
      if (!res) msg = 'Boleh dicegat: ' + esc(curName) + ' atau ' + esc(roleName(it.pol)) + '.';
      else if (res.ok) { av = res.role ? roleAv(res.role) : av; title = 'Dicegat!'; msg = '<b>' + esc(res.who) + '</b> memakai ' + esc(C[res.card].nama) + '. Dampak batal.'; }
      else { title = 'Tidak dicegat'; msg = '<b>' + esc(E.DAMPAK_BY_POL[it.pol].nama) + '</b> terjadi. Indeks −' + v.rules.damage + '.'; }
      it.shown = true;
    } else if (it.kind === 'act') {
      av = roleAv(it.role); cls = 'good'; title = it.who; sub = it.restore ? 'Restorasi' : 'Pencegahan';
      cards = cardHTML(it.card, 'tiny flip');
      msg = it.restore ? esc(E.DAMPAK_BY_POL[it.pol].nama) + ' dipulihkan. <b>Indeks +' + v.rules.restore + '</b>.' : 'Sumber ' + esc(SHORT[it.pol][0]) + ' dihentikan sebelum menyebar.';
    } else if (it.kind === 'persist') {
      cls = 'bad'; title = 'Akhir ronde'; sub = 'polusi yang dibiarkan';
      msg = [it.n ? it.n + ' Dampak aktif' : '', it.m ? it.m + ' Sumber di pesisir' : ''].filter(Boolean).join(' & ') + ' terus mencemari. <b>Indeks −' + it.loss + '</b>.';
    }
    el.className = 'stage ' + cls + (it.kind !== 'idle' ? ' live' : '');
    el.innerHTML = '<div class="sh"><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + (it.kind !== 'idle' && ui.kq.length ? '<em>+' + ui.kq.length + '</em>' : '') + '</div>' +
      '<div class="sb">' + av + (cards ? '<div class="kx-cards">' + cards + '</div>' : '') + '<p>' + msg + '</p></div>';
  }
  function openFoe() {
    const v = ui.view, r = v.rules, rate = Array.isArray(r.rate) ? r.rate : [r.rate];
    openSheet('card', '<h2>Bot Krisis</h2><div class="foe-big">' + BOT_SVG + '</div>' +
      '<div class="sci" style="--c:var(--bad)">Lawan tim kalian. Setiap giliran ia membuka kartu dari <b>Dek Krisis</b> (Sumber dan Jalur pencemaran): ' + rate.map((n, i) => 'ronde ' + (i + 1) + ': ' + n).join(', ') + ' kartu per giliran. Sisa dek: ' + v.krisisLeft + ' kartu.</div>' +
      '<p class="small">Sumber + Jalur sejenis = ancaman. Cegat dengan Mitigasi yang cocok sebelum menjadi Dampak.</p><div class="acts"><button data-close>Tutup</button></div>');
  }

  // ---------- Peran ----------
  function openRole(v) {
    const R = E.ROLE_BY_POL[v.role];
    openSheet('role', '<h2>Peranmu</h2>' + cardHTML(R.id, 'big') +
      '<div class="sci" style="--c:' + colorOf(v.role) + '"><b>' + esc(R.nama) + ':</b> ' + esc(R.teks) + '</div>' + roleAbility(v.role) +
      '<div class="how"><div class="goal"><b>Kalian satu tim.</b> Krisis awal: <b>' + esc(polName(v.scenario)) + '</b>. Jaga Indeks di atas 0 sampai akhir ronde ' + v.rounds + '. Bicarakan bersama siapa memegang Mitigasi apa!</div></div>' +
      '<div class="acts"><button class="pri" data-close>Siap jaga laut!</button></div>', true);
  }
  function openRoleInfo(pol) {
    const R = E.ROLE_BY_POL[pol], holders = ui.view.players.filter(p => p.role === pol).map(p => p.pid === ui.view.me ? 'kamu' : p.name);
    openSheet('card', cardHTML(R.id, 'big') + '<div class="sci" style="--c:' + colorOf(pol) + '">' + esc(R.teks) + '</div>' + roleAbility(pol) +
      '<p class="small">Dipegang oleh: <b>' + esc(holders.join(', ')) + '</b>.</p><div class="acts"><button data-close>Tutup</button></div>');
  }

  // ---------- Lembar (sheet) ----------
  function openSheet(mode, html, center) { ui.sheet = mode; $('sheetIn').innerHTML = html; $('sheet').className = 'sheet' + (center ? ' center' : ''); $('sheetIn').scrollTop = 0; }
  function closeSheet() { ui.sheet = null; $('sheet').className = 'sheet hidden'; }
  $('sheet').addEventListener('click', e => { if (e.target.closest('[data-close]') || (e.target === $('sheet') && ui.sheet !== 'react')) closeSheet(); });

  function handleReaction(v) {
    const pd = v.pending, key = 'r' + v.turnNo + pd.sumberCard + pd.jalurCard;
    if (!pd.can.includes(v.me) || pd.passed[v.me] || ui.passed) return;
    const cards = E.cegatCards(pseudo(v), v.me);
    if (!cards.length) { if (ui.autoKey !== key) { ui.autoKey = key; ui.passed = true; act({ t: 'pass' }); } return; }
    if (ui.reactKey !== key) { ui.reactKey = key; if (ui.sheet && ui.sheet !== 'react') closeSheet(); openReaction(v); }
  }
  function openReaction(v) {
    const pd = v.pending, d = E.DAMPAK_BY_POL[pd.pol];
    const cards = E.cegatCards(pseudo(v), v.me);
    const why = v.players[v.turn].pid === v.me ? 'Ini giliranmu, jadi kamu boleh mencegat.' : 'Kamu <b>' + esc(roleName(pd.pol)) + '</b>: spesialis yang boleh mencegat walau bukan giliranmu.';
    const tm = v.timer && v.timer.kind === 'reaction' ? '<span class="count" data-until="' + (v.recvAt + v.timer.ms) + '"></span>' : '';
    openSheet('react',
      '<h2>Ancaman! Cegat sekarang?</h2>' +
      '<p style="text-align:center">Bot Krisis menyebarkan polutan ' + esc(polName(pd.pol)) + ':</p>' +
      '<div class="combo">' + cardHTML(pd.sumberCard, 'mini') + '<span class="op">+</span>' + cardHTML(pd.jalurCard, 'mini') + '<span class="op">=</span>' + cardHTML(d.id, 'mini') + '</div>' +
      '<div class="sci" style="--c:' + colorOf(pd.pol) + '"><b>' + esc(d.nama) + ':</b> ' + esc(d.teks) + '<span class="ref">' + esc(d.ref) + '</span></div>' +
      '<p>' + why + ' Kalau <b>tidak dicegat</b>: Indeks −' + v.rules.damage + ' dan Dampak ini aktif (−' + v.rules.persist + ' tiap akhir ronde). Sisa waktu: ' + tm + '</p>' +
      '<div class="acts">' + cards.filter((c, i) => cards.findIndex(x => C[x].nama === C[c].nama) === i).map(c => '<button class="ok" data-s="' + c + '">Cegat pakai ' + esc(C[c].nama) + ' (+' + v.rules.pjCegat + ' PJ)</button>').join('') +
      '<button data-pass>Biarkan saja</button></div>', true);
    const inn = $('sheetIn');
    inn.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { ui.passed = true; act({ t: 'cegat', card: b.dataset.s }); closeSheet(); });
    inn.querySelector('[data-pass]').onclick = () => { ui.passed = true; act({ t: 'pass' }); closeSheet(); if (ui.view) renderPrompt(ui.view, myMoves(ui.view)); };
  }

  // ---------- Peristiwa → umpan + kedipan lajur ----------
  function playEvents(v) {
    ui.flash = ui.flash || [];
    const evs = v.events.filter(ev => ev.seq > ui.lastSeq);
    // urutan: kejadian akhir giliran lalu (persist) → banner giliran baru → kartu krisis giliran baru
    let banner = ui.turnItem; ui.turnItem = null;
    evs.forEach(ev => {
      if (banner && /^krisis|^combo/.test(ev.kind)) { kxPush(banner); banner = null; }
      const who = ev.by ? (ev.by === v.me ? 'Kamu' : nameOf(v, ev.by)) : '';
      const D = p => E.DAMPAK_BY_POL[p].nama;
      if (ev.kind === 'krisisSumber') { feedPush('Bot Krisis: ' + C[ev.card].nama + ' mencemari pesisir.', ''); kxPush({ kind: 'sumber', card: ev.card, pol: ev.pol, k: ev.k, of: ev.of }); ui.flash.push([ev.pol, 'flash-warn']); }
      else if (ev.kind === 'krisisJalur') { feedPush('Bot Krisis: ' + C[ev.card].nama + ' AKTIF sampai akhir ronde. Sumber ' + polName(ev.pol) + ' berikutnya langsung menyebar!', 'combo'); kxPush({ kind: 'jalur', card: ev.card, pol: ev.pol, k: ev.k, of: ev.of }); ui.flash.push([ev.pol, 'flash-warn']); }
      else if (ev.kind === 'combo') { feedPush('ANCAMAN! ' + C[ev.sumber].nama + ' + ' + C[ev.jalur].nama + ' → ' + D(ev.pol) + '.', 'combo'); kxPush({ kind: 'combo', sumber: ev.sumber, jalur: ev.jalur, pol: ev.pol, k: ev.k, of: ev.of }); ui.flash.push([ev.pol, 'flash-bad']); }
      if (ev.kind === 'cegat') kxResult(ev.pol, { ok: true, who, card: ev.card, role: (v.players.find(x => x.pid === ev.by) || {}).role });
      if (ev.kind === 'dampak') kxResult(ev.pol, { ok: false });
      if (ev.kind === 'cegat') { feedPush(who + ' mencegat dengan ' + C[ev.card].nama + '. ' + D(ev.pol) + ' batal! +' + v.rules.pjCegat + ' PJ.', 'good'); ui.flash.push([ev.pol, 'flash-good']); }
      else if (ev.kind === 'dampak') { feedPush('Tidak dicegat: ' + D(ev.pol) + ' terjadi. Indeks −' + v.rules.damage + ' → ' + ev.index + '.', 'bad'); ui.flash.push([ev.pol, 'flash-bad']); }
      else if (ev.kind === 'restorasi') { feedPush(who + ' memulihkan ' + D(ev.pol) + ' dengan ' + C[ev.card].nama + '. Indeks +' + v.rules.restore + '.', 'good'); ui.flash.push([ev.pol, 'flash-good']); }
      else if (ev.kind === 'pencegahan') { feedPush(who + ' menghentikan Sumber ' + polName(ev.pol) + ' dengan ' + C[ev.card].nama + ' sebelum menyebar.', 'good'); ui.flash.push([ev.pol, 'flash-good']); }
      else if (ev.kind === 'persist') feedPush('Akhir ronde: ' + [ev.n ? ev.n + ' Dampak aktif' : '', ev.m ? ev.m + ' Sumber di pesisir' : ''].filter(Boolean).join(' & ') + ' terus mencemari. Indeks −' + ev.loss + '.', 'bad');
      if (ev.kind === 'restorasi' || ev.kind === 'pencegahan') { const p = v.players.find(x => x.pid === ev.by); kxPush({ kind: 'act', who: p ? (p.pid === v.me ? 'Kamu' : p.name) : who, role: p ? p.role : ev.pol, card: ev.card, pol: ev.pol, restore: ev.kind === 'restorasi' }); }
      if (ev.kind === 'persist') kxPush({ kind: 'persist', n: ev.n, m: ev.m, loss: ev.loss });
      if (ev.kind === 'over') feedPush(ev.collapse ? 'Indeks mencapai 0. Laut kolaps!' : 'Laut selamat! Tim Penjaga menang.', ev.collapse ? 'bad' : 'good');
    });
    if (banner) kxPush(banner);
  }

  // ---------- Cara main (tutorial 1 menit) ----------
  function openHow() {
    const r = (ui.view && ui.view.rules) || E.RULES;
    const demo = { board: { sumber: [{ uid: 'x1', card: 'S2' }, { uid: 'x2', card: 'S3' }], jalur: [{ uid: 'x4', card: 'J4a', pol: 'pla' }], dampak: [{ uid: 'x3', pol: 'asm', card: 'D5' }] }, pending: { pol: 'min', sumberCard: 'S5', jalurCard: 'J3a' }, players: [] };
    const rate = Array.isArray(r.rate) ? r.rate : [r.rate];
    openSheet('help', '<h2>Cara Main 1 Menit</h2>' +
      '<div class="how"><div class="goal"><b>Kalian satu tim Penjaga Laut.</b> <b>Bot Krisis</b> terus membuka kartu pencemaran. Jaga Indeks Kesehatan Laut (mulai ' + r.startIndex + ') tetap di atas <b>0</b> sampai ronde terakhir. Semua menang bersama, atau semua kalah bersama.</div>' +
      '<h3>Membaca papan</h3><p>Tiap baris = satu jenis polutan, mengalir dari darat ke laut: <b>Sumber</b> → <b>Jalur</b> → <b>Dampak</b>.</p>' +
      '<div class="demo">' + boardHTML(demo) + '</div>' +
      '<p class="small">Contoh: Nutrien & Logam punya Sumber di pesisir. Jalur Plastik sedang <b>aktif</b>. Minyak sedang <b>terancam</b> (berkedip). Asidifikasi sudah <b>terjadi</b> (merah).</p>' +
      '<h3>Tiap giliran, 3 langkah</h3>' +
      '<div class="st"><i>1</i><p><b>Krisis (otomatis).</b> <b>Bot Krisis</b> (monster minyak di bagian bawah layar) membuka ' + rate[0] + '–' + Math.max.apply(null, rate) + ' kartu, makin banyak tiap ronde. Kartunya muncul besar satu per satu. <b>Sumber</b> ditaruh di pesisir. <b>Jalur</b> menyebarkan Sumber yang warnanya sama; kalau belum ada Sumbernya, Jalur menyala <b>aktif</b> sampai akhir ronde.</p></div>' +
      '<div class="st"><i>2</i><p><b>Cegat.</b> Sumber + Jalur sewarna = <b>ancaman</b>. Yang boleh mencegat: pemain yang sedang giliran, atau <b>spesialis</b> polutan itu (lihat peranmu). Pakai Mitigasi sewarna atau Konvensi: ancaman batal (+' + r.pjCegat + ' PJ). Kalau tidak dicegat: Indeks −' + r.damage + ' dan Dampak aktif. Popup hanya muncul kalau <b>kamu</b> bisa mencegat.</p></div>' +
      '<div class="st"><i>3</i><p><b>Aksimu (boleh).</b> Pakai 1 Mitigasi: <b>Restorasi</b> Dampak aktif (Indeks +' + r.restore + ') atau <b>Pencegahan</b> Sumber di pesisir sebelum menyebar. Lalu tekan <b>Selesai</b>; kartumu diisi ulang.</p></div>' +
      '<div class="goal"><b>Akhir ronde:</b> tiap Dampak aktif −' + r.persist + ', tiap Sumber di pesisir −' + r.persistSrc + ', Jalur aktif dibuang. <b>Akhir permainan:</b> Indeks ≥' + r.star3 + ' = ★★★, ≥' + r.star2 + ' = ★★, di atas 0 = ★.</div>' +
      '<p class="small"><b>PJ (Poin Jaga)</b> hanya catatan kontribusi, bukan penentu menang. Ketuk kartu, baris, atau nama pemain untuk penjelasannya. Riwayat lengkap ada di <b>Catatan</b>.</p></div>' +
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
    const stars = n => '<div class="stars">' + [1, 2, 3].map(i => '<span class="' + (i <= n ? 'on' : '') + '">★</span>').join('') + '</div>';
    const head = r.collapse
      ? '<h2>Laut kolaps!</h2>' + stars(0) + '<p>Indeks Kesehatan Laut mencapai 0. Tim Penjaga kalah bersama. Coba lagi: hentikan Sumber sebelum Jalurnya muncul, dan simpan Mitigasi untuk mencegat.</p>'
      : '<h2>Laut selamat!</h2>' + stars(r.stars) + '<p>Tim Penjaga menang dengan Indeks <b>' + v.index + '</b>.</p>';
    const rows = r.ranking.map(p => '<tr><td>' + esc(p.name) + (p.pid === v.me ? ' (kamu)' : '') + '<br><small>' + esc(roleName(p.role)) + '</small></td><td>' + p.cegat + '</td><td>' + p.restore + '</td><td>' + p.prevent + '</td><td><b>' + p.pj + '</b></td></tr>').join('');
    const chain = v.chain.map(x => '<div>' + esc(C[x.s].nama) + ' → ' + esc(C[x.j].nama) + ' → ' + (x.ok ? '<b style="color:var(--bad)">' + esc(C[x.d].nama) + '</b>' : '<s>' + esc(C[x.d].nama) + '</s> <b style="color:var(--good)">dicegat ' + esc(nameOf(v, x.by)) + ' (' + esc(C[x.m].nama) + ')</b>') + '</div>').join('') || '<div>Tidak ada ancaman yang terbentuk.</div>';
    openSheet('over', head + '<h3 style="width:100%">Kontribusi tim</h3><table class="rank"><tr><th>Penjaga</th><th>Cegat</th><th>Pulih</th><th>Cegah</th><th>PJ</th></tr>' + rows + '</table>' +
      '<h3 style="width:100%">Jejak source-to-sink permainan ini</h3><div class="chain">' + chain + '</div>' +
      '<div class="acts"><button class="pri" id="bAgain">Main lagi</button><button data-close>Lihat meja</button></div>', true);
    $('bAgain').onclick = () => { if (ui.client) ui.client.leave(); if (ui.host) ui.host.close(); location.reload(); };
  }

  // ---------- Hitung mundur ----------
  setInterval(() => {
    document.querySelectorAll('[data-until]').forEach(el => { const s = Math.max(0, Math.ceil((+el.dataset.until - Date.now()) / 1000)); el.textContent = s + ' dtk'; });
  }, 250);
}
