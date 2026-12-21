/* Source-to-Sink — efek suara (disintesis dengan WebAudio, tanpa berkas audio) */
(function (root) {
  let ctx = null, master = null, noiseBuf = null;
  let muted = false;
  try { muted = localStorage.getItem('s2s-mute') === '1'; } catch (e) {}

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; }
    const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  // iPhone: tombol silent membisukan audio web. Minta sesi "playback" supaya tetap bunyi seperti video.
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let silentEl = null;
  function iosPlayback() {
    try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch (e) {}
    if (!IOS || muted) return;
    // iOS lama: putar audio HTML senyap (berulang) agar kategori audio menjadi playback
    if (!silentEl) {
      const n = 800, buf = new ArrayBuffer(44 + n), v = new DataView(buf), w = (o, t) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
      w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
      for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
      silentEl = document.createElement('audio');
      silentEl.setAttribute('x-webkit-airplay', 'deny'); silentEl.preload = 'auto'; silentEl.loop = true;
      silentEl.src = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
    }
    const pr = silentEl.play(); if (pr) pr.catch(() => {});
  }
  // Audio baru boleh bunyi setelah sentuhan. iOS hanya menghitung touchend/click, Chrome Android pointerup/click.
  function unlock() {
    const c = ensure(); if (!c) return;
    iosPlayback();
    if (c.state !== 'running') c.resume().catch(() => {});
    // "pemanasan": buffer senyap 1 sampel, wajib di iOS lama agar konteks benar-benar terbuka
    try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch (e) {}
  }
  ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown'].forEach(t => root.addEventListener(t, unlock, { capture: true, passive: true }));
  // kembali dari aplikasi lain / layar terkunci: iOS menangguhkan audio
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (silentEl) silentEl.pause(); }
    else if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); if (silentEl && !muted) silentEl.play().catch(() => {}); }
  });

  // nada sederhana: frekuensi (bisa meluncur), bentuk gelombang, waktu mulai, durasi, volume
  function tone(f, o) {
    o = o || {};
    const t = ctx.currentTime + (o.at || 0), dur = o.dur || 0.15, vol = o.vol == null ? 0.3 : o.vol;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (o.atk || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  // desis (kertas/angin): derau disaring band-pass yang frekuensinya bergeser
  function noise(o) {
    o = o || {};
    const t = ctx.currentTime + (o.at || 0), dur = o.dur || 0.2;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = o.q || 1.2;
    bp.frequency.setValueAtTime(o.f || 1200, t);
    if (o.to) bp.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.35, t + (o.atk || 0.02));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.05);
  }

  const SOUNDS = {
    // ketukan tombol/menu
    tap() { tone(1400, { type: 'triangle', dur: 0.05, vol: 0.12 }); tone(900, { type: 'sine', dur: 0.04, vol: 0.08, at: 0.012 }); },
    // kartu dibalik: kibasan kertas + "tak"
    flip() { noise({ f: 900, to: 3800, dur: 0.18, vol: 0.28, q: 0.9 }); tone(520, { type: 'triangle', to: 260, dur: 0.07, vol: 0.18, at: 0.16 }); },
    // kartu Sumber jatuh di pesisir: dentum rendah
    sumber() { tone(150, { type: 'sine', to: 55, dur: 0.32, vol: 0.5, at: 0.05 }); noise({ f: 300, dur: 0.12, vol: 0.15, at: 0.05 }); },
    // kartu Jalur: arus/angin mengalir
    jalur() { noise({ f: 400, to: 2200, dur: 0.55, vol: 0.22, q: 2, atk: 0.15, at: 0.05 }); tone(330, { type: 'sine', to: 440, dur: 0.4, vol: 0.08, at: 0.1 }); },
    // ancaman: alarm dua nada
    alarm() { [0, 0.2, 0.4].forEach((a, i) => tone(i % 2 ? 620 : 880, { type: 'square', dur: 0.16, vol: 0.12, at: a })); },
    // poin naik (cegat/restorasi/pencegahan): arpeggio naik
    up() { [523, 659, 784, 1047].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.22, vol: 0.2, at: i * 0.07 })); tone(2093, { type: 'sine', dur: 0.4, vol: 0.06, at: 0.28 }); },
    // poin turun (dampak/akhir ronde): luncuran turun
    down() { tone(420, { type: 'sawtooth', to: 110, dur: 0.55, vol: 0.14 }); tone(210, { type: 'sine', to: 70, dur: 0.6, vol: 0.25, at: 0.03 }); },
    // giliranmu: ding dua nada
    turn() { tone(880, { type: 'sine', dur: 0.35, vol: 0.22 }); tone(1320, { type: 'sine', dur: 0.5, vol: 0.18, at: 0.12 }); },
    // kartu dimainkan dari tangan
    play() { noise({ f: 2500, to: 700, dur: 0.12, vol: 0.25, q: 0.8 }); tone(300, { type: 'triangle', to: 180, dur: 0.1, vol: 0.2, at: 0.08 }); },
    // menang: fanfare
    win() { [[523, 0], [659, 0.15], [784, 0.3], [1047, 0.45], [784, 0.65], [1047, 0.8]].forEach(([f, a], i) => tone(f, { type: 'triangle', dur: i === 5 ? 0.8 : 0.2, vol: 0.24, at: a })); tone(262, { type: 'sine', dur: 1.4, vol: 0.18, at: 0.45 }); },
    // kalah: tiga nada turun lalu dengung
    lose() { [[392, 0], [330, 0.3], [262, 0.6]].forEach(([f, a]) => tone(f, { type: 'triangle', dur: 0.35, vol: 0.22, at: a })); tone(196, { type: 'sawtooth', to: 98, dur: 1.4, vol: 0.12, at: 0.9 }); }
  };

  function play(name) {
    if (muted || !SOUNDS[name]) return;
    if (!ensure()) return;
    const go = () => { try { SOUNDS[name](); } catch (e) {} };
    if (ctx.state === 'running') go();
    else ctx.resume().then(() => { if (ctx.state === 'running') go(); }).catch(() => {});
  }
  function setMuted(m) {
    muted = !!m;
    try { localStorage.setItem('s2s-mute', muted ? '1' : '0'); } catch (e) {}
    if (muted) { if (silentEl) silentEl.pause(); }
    else { unlock(); play('turn'); }
  }
  root.SFX = { play, setMuted, isMuted: () => muted, state: () => (ctx ? ctx.state : 'belum') };
})(typeof window !== 'undefined' ? window : globalThis);
