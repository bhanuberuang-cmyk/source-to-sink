/* Source-to-Sink — jaringan.
   Model: HP pembuat room = HOST (menjalankan mesin aturan). Pemain lain = CLIENT.
   Semua pesan lewat broker MQTT publik (WebSocket), jadi tidak perlu server sendiri. */
(function (root) {
  'use strict';
  const E = root.S2S;

  const BROKERS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://test.mosquitto.org:8081/mqtt',
  ];
  const TOPIC = code => 's2s-kel8/v1/' + code;
  const TIMES = { krisis: 4000, reaction: 15000, turn: 90000, bot: 3800, botReact: [3000, 5000] }; // tempo santai: jeda ~4 dtk antarkartu supaya tiap langkah sempat dipikirkan

  const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
  function newRoomCode(brokerIdx) { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; return Array.from(crypto.getRandomValues(new Uint8Array(4)), b => L[b % L.length]).join('') + brokerIdx; }
  function brokerOf(code) { const o = overrideBroker(); if (o) return o; const d = +String(code).slice(-1); return BROKERS[d] || BROKERS[0]; }
  function overrideBroker() { try { return new URLSearchParams(location.search).get('broker'); } catch (e) { return null; } }

  // ---------- Koneksi MQTT ----------
  function connect(url, opts) {
    return new Promise((resolve, reject) => {
      const c = root.mqtt.connect(url, Object.assign({ clean: true, connectTimeout: 7000, reconnectPeriod: 2000, keepalive: 30, clientId: 's2s_' + rid(10) }, opts || {}));
      const to = setTimeout(() => { c.end(true); reject(new Error('Tidak bisa terhubung ke ' + url)); }, 8000);
      c.once('connect', () => { clearTimeout(to); resolve(c); });
      c.once('error', e => { clearTimeout(to); c.end(true); reject(e); });
    });
  }
  async function connectAny(willTopic) {
    const o = overrideBroker();
    const list = o ? [[o, 9]] : BROKERS.map((u, i) => [u, i]);
    let last;
    for (const [url, i] of list) {
      try { const c = await connect(url); return { c, idx: i }; } catch (e) { last = e; }
    }
    throw last || new Error('Tidak ada broker yang bisa dihubungi');
  }

  // ---------- HOST ----------
  // opts: { name, pid, local:boolean, onLobby(lobby), onView(view), onStatus(text) }
  class Host {
    constructor(opts) {
      this.o = opts; this.pid = opts.pid; this.code = null; this.c = null;
      this.lobby = { players: [{ pid: opts.pid, name: opts.name, bot: false, host: true }], started: false };
      this.secrets = {}; this.s = null; this.timers = {}; this.timerInfo = null;
    }
    async open() {
      if (this.o.local) { this.code = 'LOKAL'; this.emitLobby(); return; }
      const { c, idx } = await connectAny();
      this.code = newRoomCode(idx === 9 ? 0 : idx);
      this.base = TOPIC(this.code);
      c.end(true);
      this.c = await connect(brokerOf(this.code), { will: { topic: this.base + '/host', payload: 'off', retain: true, qos: 1 } });
      this.c.on('message', (t, m) => this.onMsg(t, m));
      this.c.on('connect', () => { this.c.publish(this.base + '/host', 'on', { retain: true, qos: 1 }); this.emitLobby(); if (this.s) this.broadcast(); });
      this.c.on('offline', () => this.o.onStatus && this.o.onStatus('Koneksi terputus, mencoba lagi…'));
      this.c.on('reconnect', () => this.o.onStatus && this.o.onStatus('Menyambung ulang…'));
      await new Promise(r => this.c.subscribe(this.base + '/up', { qos: 1 }, r));
      this.c.publish(this.base + '/host', 'on', { retain: true, qos: 1 });
      this.emitLobby();
    }
    pub(sub, obj) { if (this.c) this.c.publish(this.base + '/' + sub, JSON.stringify(obj), { retain: true, qos: 1 }); }
    emitLobby() { const l = { code: this.code, players: this.lobby.players, started: this.lobby.started, t: Date.now() }; this.o.onLobby && this.o.onLobby(l); this.pub('lobby', l); }
    onMsg(topic, buf) {
      let m; try { m = JSON.parse(buf.toString()); } catch (e) { return; }
      if (!m || typeof m.pid !== 'string' || m.pid.length > 24) return;
      if (m.type === 'join') {
        const name = String(m.name || 'Pemain').slice(0, 16);
        const known = this.lobby.players.find(p => p.pid === m.pid);
        if (known) { if (this.secrets[m.pid] !== m.secret) return; this.emitLobby(); if (this.s) this.sendView(m.pid); return; }
        if (this.lobby.started || this.lobby.players.length >= 5) { this.pub('reject/' + m.pid, { why: this.lobby.started ? 'Permainan sudah dimulai.' : 'Room penuh (maks. 5 pemain).' }); return; }
        this.secrets[m.pid] = m.secret;
        this.lobby.players.push({ pid: m.pid, name, bot: false });
        this.emitLobby();
      } else if (m.type === 'leave') {
        if (this.secrets[m.pid] !== m.secret || this.lobby.started) return;
        this.lobby.players = this.lobby.players.filter(p => p.pid !== m.pid); this.emitLobby();
      } else if (m.type === 'act') {
        if (this.secrets[m.pid] !== m.secret || !m.a || m.a.t === 'reveal' || m.a.t === 'timeout') return; // aksi Bot Krisis hanya dari host
        this.act(m.pid, m.a);
      }
    }
    addBot() {
      if (this.lobby.started || this.lobby.players.length >= 5) return;
      const names = ['Bot Pari', 'Bot Penyu', 'Bot Lumba', 'Bot Kerapu', 'Bot Teri'];
      const used = new Set(this.lobby.players.map(p => p.name));
      this.lobby.players.push({ pid: 'bot' + rid(6), name: names.find(n => !used.has(n)) || 'Bot', bot: true });
      this.emitLobby();
    }
    removePlayer(pid) { if (this.lobby.started || pid === this.pid) return; this.lobby.players = this.lobby.players.filter(p => p.pid !== pid); this.emitLobby(); }
    start() {
      const n = this.lobby.players.length;
      if (n < 3 || n > 5) return 'Butuh 3–5 pemain (boleh ditambah bot).';
      const order = this.lobby.players.slice();
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      this.s = E.newGame(order);
      this.lobby.started = true; this.emitLobby();
      this.after();
      return null;
    }
    act(pid, a) {
      if (!this.s || !a || typeof a !== 'object') return { ok: false, error: 'Belum mulai' };
      const res = E.apply(this.s, pid, a);
      if (!res.ok) { if (pid) this.sendError(pid, res.error); return res; }
      this.after(); return res;
    }
    sendError(pid, error) {
      if (pid === this.pid) this.o.onError && this.o.onError(error); else this.pub('err/' + pid, { error, t: Date.now() });
    }
    // Setelah setiap perubahan: kirim tampilan, atur timer & langkah bot
    after() {
      const s = this.s;
      Object.values(this.timers).forEach(clearTimeout); this.timers = {};
      this.timerInfo = null;
      try { localStorage.setItem('s2s-host-' + this.code, JSON.stringify({ s, lobby: this.lobby, secrets: this.secrets, t: Date.now() })); } catch (e) {}
      if (s.phase === 'krisis') { // Bot Krisis membuka kartu dengan jeda supaya terbaca
        this.timers.krisis = setTimeout(() => this.act(null, { t: 'reveal' }), TIMES.krisis);
      } else if (s.phase === 'reaction') {
        const until = Date.now() + TIMES.reaction;
        this.timerInfo = { kind: 'reaction', until };
        this.timers.react = setTimeout(() => this.act(null, { t: 'timeout' }), TIMES.reaction);
        s.players.filter(p => p.bot && s.pending.can.includes(p.pid)).forEach((p, i) => {
          const [a, b] = TIMES.botReact;
          this.timers['b' + i] = setTimeout(() => { if (s.phase !== 'reaction') return; const x = E.botAction(s, p.pid); if (x) this.act(p.pid, x); }, a + Math.random() * (b - a));
        });
      } else if (s.phase === 'turn') {
        const p = s.players[s.turn];
        if (p.bot) this.timers.bot = setTimeout(() => { const x = E.botAction(s, p.pid); if (x) this.act(p.pid, x); }, TIMES.bot);
        else {
          const until = Date.now() + TIMES.turn;
          this.timerInfo = { kind: 'turn', until, pid: p.pid };
          this.timers.turn = setTimeout(() => { // waktu habis: dimainkan otomatis
            let k = 0; while (k++ < 6 && s.phase === 'turn' && s.players[s.turn] === p) { const x = E.botAction(s, p.pid); if (!x || !E.apply(s, p.pid, x).ok) break; }
            this.after();
          }, TIMES.turn);
        }
      }
      this.broadcast();
    }
    broadcast() { this.lobby.players.forEach(p => { if (!p.bot) this.sendView(p.pid); }); }
    sendView(pid) {
      const v = E.viewFor(this.s, pid);
      v.code = this.code;
      if (this.timerInfo) v.timer = { kind: this.timerInfo.kind, ms: Math.max(0, this.timerInfo.until - Date.now()), pid: this.timerInfo.pid };
      if (pid === this.pid) { v.recvAt = Date.now(); this.o.onView && this.o.onView(v); }
      else this.pub('v/' + pid, v);
    }
    close() { Object.values(this.timers).forEach(clearTimeout); if (this.c) { this.c.publish(this.base + '/host', 'off', { retain: true, qos: 1 }); this.c.end(); } }
  }

  // ---------- CLIENT ----------
  // opts: { code, name, onLobby, onView, onError, onStatus, onReject }
  class Client {
    constructor(opts) {
      this.o = opts; this.code = opts.code.toUpperCase(); this.base = TOPIC(this.code);
      let ids = null; try { ids = JSON.parse(localStorage.getItem('s2s-id-' + this.code)); } catch (e) {}
      this.pid = (ids && ids.pid) || rid(10); this.secret = (ids && ids.secret) || rid(12);
      try { localStorage.setItem('s2s-id-' + this.code, JSON.stringify({ pid: this.pid, secret: this.secret })); } catch (e) {}
    }
    async open() {
      this.c = await connect(brokerOf(this.code));
      const b = this.base;
      this.c.on('message', (t, buf) => {
        const txt = buf.toString();
        if (t === b + '/host') { this.o.onStatus && this.o.onStatus(txt === 'off' ? 'Host terputus. Tunggu host membuka game lagi.' : ''); return; }
        let m; try { m = JSON.parse(txt); } catch (e) { return; }
        if (t === b + '/lobby') this.o.onLobby && this.o.onLobby(m);
        else if (t === b + '/v/' + this.pid) { m.recvAt = Date.now(); this.o.onView && this.o.onView(m); }
        else if (t === b + '/err/' + this.pid) this.o.onError && this.o.onError(m.error);
        else if (t === b + '/reject/' + this.pid) this.o.onReject && this.o.onReject(m.why);
      });
      const join = () => this.send({ type: 'join', name: this.o.name });
      this.c.on('connect', () => { this.o.onStatus && this.o.onStatus(''); join(); });
      this.c.on('offline', () => this.o.onStatus && this.o.onStatus('Koneksi terputus, mencoba lagi…'));
      await new Promise(r => this.c.subscribe([b + '/lobby', b + '/host', b + '/v/' + this.pid, b + '/err/' + this.pid, b + '/reject/' + this.pid], { qos: 1 }, r));
      join();
    }
    send(m) { m.pid = this.pid; m.secret = this.secret; this.c.publish(this.base + '/up', JSON.stringify(m), { qos: 1 }); }
    act(a) { this.send({ type: 'act', a }); }
    leave() { try { this.send({ type: 'leave' }); this.c.end(); } catch (e) {} }
  }

  root.S2SNet = { Host, Client, rid, BROKERS, TIMES };
})(typeof self !== 'undefined' ? self : this);
