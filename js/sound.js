/* 聲音：data.js 的聲音有 src（audio/s1.mp3）就播後龍實地錄音，沒有就用 Web Audio 即時合成的示意音效。
 * 錄音用 tools/import-audio.ps1 轉檔＋接上；錄音載入失敗會自動改播合成音。
 * 兩種播放：play()＝一次只播一段；mix()＝混音台，多段同時播、各自音量。 */
(function () {
  let ctx = null, master = null, analyser = null;
  const ch = {};          // 正在播的聲道 id → { out, nodes, timers, audio }
  let solo = null;        // play() 播的那一段 id
  const bufs = {};

  function init() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.9;
      analyser = ctx.createAnalyser(); analyser.fftSize = 256;
      master.connect(analyser); analyser.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function noiseBuf(type) {
    if (bufs[type]) return bufs[type];
    const len = ctx.sampleRate * 3, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return (bufs[type] = b);
  }
  function noise(type) { const s = ctx.createBufferSource(); s.buffer = noiseBuf(type); s.loop = true; s.loopStart = Math.random(); return s; }
  function lfo(freq, depth, target, offset) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq; g.gain.value = depth; o.connect(g); g.connect(target);
    if (offset !== undefined) target.value = offset;
    o.start(); return o;
  }
  function loopTimer(fn, ms) { const t = { id: 0 }; const run = () => { const next = fn(); t.id = setTimeout(run, typeof next === 'number' ? next : (typeof ms === 'function' ? ms() : ms)); }; run(); return t; }

  /* ---- 一次性的聲音（遊戲也會用） ---- */
  function crackAt(out, t) {
    const n = noise('white'), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    hp.type = 'highpass'; hp.frequency.value = 1800; n.connect(hp); hp.connect(g); g.connect(out);
    g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07); n.start(t); n.stop(t + 0.1);
    const n2 = noise('white'), bp = ctx.createBiquadFilter(), g2 = ctx.createGain();
    bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.8; n2.connect(bp); bp.connect(g2); g2.connect(out);
    g2.gain.setValueAtTime(0.001, t + 0.04); g2.gain.linearRampToValueAtTime(0.5, t + 0.08); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    n2.start(t + 0.04); n2.stop(t + 0.5);
    const o = ctx.createOscillator(), g3 = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.15);
    o.connect(g3); g3.connect(out); g3.gain.setValueAtTime(0.7, t + 0.02); g3.gain.exponentialRampToValueAtTime(0.001, t + 0.2); o.start(t); o.stop(t + 0.25);
  }
  // 拍瓜：f＝音高、d＝餘韻長短。熟瓜低沉有回音；生瓜高又短；過熟悶悶的
  function knockAt(out, t, f = 200, d = 0.22, thud = 0.5) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.72, t + d * 0.8);
    o.connect(g); g.connect(out); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(1, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.start(t); o.stop(t + d + 0.05);
    const n = noise('white'), lp = ctx.createBiquadFilter(), ng = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = 900;
    n.connect(lp); lp.connect(ng); ng.connect(out); ng.gain.setValueAtTime(thud, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.04); n.start(t); n.stop(t + 0.06);
  }

  /* ---- 會循環的聲景 ---- */
  const synths = {
    wind(out) {
      const n = noise('white'), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      bp.type = 'bandpass'; bp.Q.value = 1.2;
      n.connect(bp); bp.connect(g); g.connect(out); n.start();
      const l1 = lfo(0.11, 350, bp.frequency, 650), l2 = lfo(0.07, 0.25, g.gain, 0.45);
      const n2 = noise('brown'), g2 = ctx.createGain(); g2.gain.value = 0.35; n2.connect(g2); g2.connect(out); n2.start();
      return { nodes: [n, l1, l2, n2], timers: [] };
    },
    waves(out) {
      const n = noise('white'), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 700; g.gain.value = 0.02;
      n.connect(lp); lp.connect(g); g.connect(out); n.start();
      const tm = loopTimer(() => {
        const t = ctx.currentTime, p = 5 + Math.random() * 2.5;
        g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(Math.max(0.02, g.gain.value), t);
        g.gain.linearRampToValueAtTime(0.75, t + p * 0.42); g.gain.exponentialRampToValueAtTime(0.03, t + p);
        lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1600, t + p * 0.45); lp.frequency.linearRampToValueAtTime(450, t + p);
        return p * 1000;
      });
      return { nodes: [n], timers: [tm] };
    },
    crack(out) { return { nodes: [], timers: [loopTimer(() => { crackAt(out, ctx.currentTime + 0.05); }, () => 1600 + Math.random() * 1400)] }; },
    cicada(out) {
      const n = noise('white'), bp = ctx.createBiquadFilter(), am = ctx.createGain(), g = ctx.createGain();
      bp.type = 'bandpass'; bp.frequency.value = 4800; bp.Q.value = 6;
      n.connect(bp); bp.connect(am); am.connect(g); g.connect(out); n.start();
      const l1 = lfo(38, 0.5, am.gain, 0.5), l2 = lfo(0.15, 0.35, g.gain, 0.55);
      const n2 = noise('white'), bp2 = ctx.createBiquadFilter(), g2 = ctx.createGain();
      bp2.type = 'bandpass'; bp2.frequency.value = 6200; bp2.Q.value = 9; n2.connect(bp2); bp2.connect(g2); g2.connect(out); n2.start();
      const l3 = lfo(0.09, 0.25, g2.gain, 0.3);
      return { nodes: [n, l1, l2, n2, l3], timers: [] };
    },
    train(out) {
      const n = noise('brown'), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 260; g.gain.value = 0.9; n.connect(lp); lp.connect(g); g.connect(out); n.start();
      const clack = (t) => {
        const c = noise('white'), bp = ctx.createBiquadFilter(), cg = ctx.createGain();
        bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = 3; c.connect(bp); bp.connect(cg); cg.connect(out);
        cg.gain.setValueAtTime(0.9, t); cg.gain.exponentialRampToValueAtTime(0.001, t + 0.05); c.start(t); c.stop(t + 0.08);
      };
      return { nodes: [n], timers: [loopTimer(() => { const t = ctx.currentTime + 0.05; clack(t); clack(t + 0.16); }, 900)] };
    },
    knock(out) {
      return { nodes: [], timers: [loopTimer(() => { const t = ctx.currentTime + 0.05; knockAt(out, t); knockAt(out, t + 0.32); knockAt(out, t + 0.5); }, 2200)] };
    }
  };

  // 實地錄音：整段下載解碼後無縫循環（檔案頭尾已在轉檔時交叉淡化）
  const recs = {};
  function loadRec(src) {
    if (!recs[src]) {
      recs[src] = fetch(src).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(ab => new Promise((ok, no) => ctx.decodeAudioData(ab, ok, no)));
      recs[src].catch(() => { delete recs[src]; });
    }
    return recs[src];
  }
  function startCh(sound, vol) {
    init();
    const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, ctx.currentTime);
    out.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol), ctx.currentTime + 0.5); out.connect(master);
    const c = { out, nodes: [], timers: [], start: performance.now() };
    const synth = () => { const y = synths[sound.synth](out); c.nodes.push(...y.nodes); c.timers.push(...y.timers); };
    if (sound.src) {
      loadRec(sound.src).then(buf => {
        if (ch[sound.id] !== c) return;            // 載入前就被停掉了
        const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(out); s.start(); c.nodes.push(s);
      }).catch(() => { if (ch[sound.id] === c) synth(); });   // 載不到（離線又沒快取）→ 改播合成音
    } else synth();
    ch[sound.id] = c;
  }
  function stopCh(id) {
    const c = ch[id]; if (!c) return; delete ch[id];
    c.timers.forEach(t => clearTimeout(t.id));
    const t = ctx.currentTime; c.out.gain.cancelScheduledValues(t); c.out.gain.setValueAtTime(Math.max(0.0001, c.out.gain.value), t); c.out.gain.linearRampToValueAtTime(0.0001, t + 0.25);
    setTimeout(() => { c.nodes.forEach(n => { try { n.stop(); } catch (e) {} }); c.out.disconnect(); }, 300);
  }
  function stopAll() { Object.keys(ch).forEach(stopCh); solo = null; }

  function oneShot(fn) { init(); const g = ctx.createGain(); g.connect(master); fn(g, ctx.currentTime + 0.03); setTimeout(() => g.disconnect(), 2000); }

  window.MNSound = {
    play(sound) { stopAll(); startCh(sound, 1); solo = sound.id; },
    stop: stopAll,
    playing: () => solo && ch[solo] ? solo : null,
    // 混音台
    mix(sound, vol) {
      if (solo) { stopCh(solo); solo = null; }
      if (vol <= 0.001) { stopCh(sound.id); return; }
      if (!ch[sound.id]) startCh(sound, vol);
      else { const g = ch[sound.id].out.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(vol, t, 0.08); }
    },
    mixing: () => Object.keys(ch),
    freq() { if (!analyser) return null; const a = new Uint8Array(analyser.frequencyBinCount); analyser.getByteFrequencyData(a); return a; },
    knock: (f, d, thud) => oneShot((g, t) => knockAt(g, t, f, d, thud)),
    crack: () => oneShot((g, t) => crackAt(g, t)),
    ding(ok) { oneShot((g, t) => {
      const notes = ok ? [660, 880, 1320] : [330, 247];
      notes.forEach((f, i) => { const o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; o.connect(e); e.connect(g);
        const s = t + i * 0.11; e.gain.setValueAtTime(0.0001, s); e.gain.linearRampToValueAtTime(0.3, s + 0.01); e.gain.exponentialRampToValueAtTime(0.001, s + 0.35); o.start(s); o.stop(s + 0.4); });
    }); },
    postmark() { // 蓋郵戳：硬木章敲在桌上「叩」，短而亮，拿起來一聲輕輕的「喀」
      oneShot((g, t) => {
        g.gain.value = 0.55; knockAt(g, t, 235, 0.09, 0.4); knockAt(g, t, 920, 0.045, 0.2);
        const n = noise('white'), bp = ctx.createBiquadFilter(), e = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = 3400; bp.Q.value = 0.9;
        n.connect(bp); bp.connect(e); e.connect(g); e.gain.setValueAtTime(1.3, t); e.gain.exponentialRampToValueAtTime(0.001, t + 0.035); n.start(t); n.stop(t + 0.09);
        const u = t + 0.15, m = noise('white'), hp = ctx.createBiquadFilter(), q = ctx.createGain(); hp.type = 'bandpass'; hp.frequency.value = 4200; hp.Q.value = 2;
        m.connect(hp); hp.connect(q); q.connect(g); q.gain.setValueAtTime(0.4, u); q.gain.exponentialRampToValueAtTime(0.001, u + 0.035); m.start(u); m.stop(u + 0.05);
      });
    },
    beep() { // 蓋章「咚」＋叮
      oneShot((g, t) => {
        const o = ctx.createOscillator(), e = ctx.createGain();
        o.frequency.setValueAtTime(320, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.18); o.connect(e); e.connect(g);
        e.gain.setValueAtTime(0.8, t); e.gain.exponentialRampToValueAtTime(0.001, t + 0.25); o.start(t); o.stop(t + 0.3);
        const o2 = ctx.createOscillator(), e2 = ctx.createGain(); o2.type = 'triangle'; o2.frequency.setValueAtTime(880, t + 0.2); o2.frequency.setValueAtTime(1320, t + 0.32);
        o2.connect(e2); e2.connect(g); e2.gain.setValueAtTime(0.0001, t + 0.2); e2.gain.linearRampToValueAtTime(0.25, t + 0.22); e2.gain.exponentialRampToValueAtTime(0.001, t + 0.6); o2.start(t + 0.2); o2.stop(t + 0.65);
      });
    }
  };
})();
