/* Słuchanie w przeglądarce: mikrofon -> model Vosk ze słownikiem radiowym z ear.js. Dźwięk nie opuszcza urządzenia.
   Mikrofon jest otwarty przez cały dyżur, więc pierwsze słowo po wciśnięciu przycisku nie ginie. */
(function (G) {
  'use strict';
  const touch = !!(G.matchMedia && matchMedia('(pointer:coarse)').matches);   // telefon: mniejsza próbka zdań, żeby układanie słownika nie zacinało ekranu
  const VER = G.MODEL_VER || G.ASSET_VER || '', L = { state: 'off', models: {}, recs: {}, sig: {}, at: {}, mic: null, pct: 0, onState: null, ctx: null, level: 0 };
  L.can = () => !!(G.WebAssembly && G.Worker && G.indexedDB && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (G.AudioContext || G.webkitAudioContext)) && G.MODELS !== false && !!G.MODELS;
  const set = (s, t) => { L.state = s; L.note = t || ''; if (L.onState) L.onState(s, t); };
  let lib = null; const script = () => lib || (lib = new Promise((ok, no) => { if (G.Vosk) return ok(); const s = document.createElement('script'); s.src = G.MODELS + 'vosk.js' + VER; s.onload = () => G.Vosk ? ok() : no(new Error('vosk')); s.onerror = () => { lib = null; no(new Error('vosk.js')); }; document.head.append(s); }));
  /* model pobiera się raz (około 7 MB), potem jest w pamięci przeglądarki */
  L.load = function (lang) {
    if (L.models[lang]) return L.models[lang].p; const m = L.models[lang] = { ok: false }; if (L.state === 'off') set('load'); m.p = script().then(() => G.Vosk.createModel(new URL(G.MODELS + lang + '.tar.gz' + VER, location.href).href)).then(x => { m.m = x; m.ok = true; if (lang === (L.main || 'en')) set('ready'); else if (L.onState) L.onState(L.state); return true; }).catch(e => { m.err = e; delete L.models[lang]; L.fails = (L.fails || 0) + 1; if (lang === (L.main || 'en')) set('fail', String(e && e.message || e)); return false; }); return m.p;
  };
  L.ready = lang => !!(L.models[lang] && L.models[lang].ok);

  /* ---------- mikrofon ---------- */
  const WORK = 'class T extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0}process(i){const c=i[0]&&i[0][0];if(c){for(let k=0;k<c.length;k++){this.b[this.n++]=c[k];if(this.n===2048){this.port.postMessage(this.b.slice(0));this.n=0}}}return true}}registerProcessor("tap",T)';
  L.open = function () {
    if (L.mic) return L.mic.p; const m = L.mic = { ring: [], ok: false }; m.p = (async () => {
      m.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); const C = G.AudioContext || G.webkitAudioContext; if (G.AU) G.AU.init(); m.ctx = G.AU && G.AU.ctx || new C(); if (m.ctx.state !== 'running') await m.ctx.resume().catch(() => {}); m.sr = m.ctx.sampleRate; const src = m.src = m.ctx.createMediaStreamSource(m.stream), z = m.ctx.createGain(); z.gain.value = 0; z.connect(m.ctx.destination);
      const got = f => { let p = 0; for (let i = 0; i < f.length; i += 4) p += f[i] * f[i]; L.level = Math.sqrt(p / f.length * 4); if (m.on) m.on(f); else { m.ring.push(f); if (m.ring.length > Math.ceil(.42 * m.sr / 2048)) m.ring.shift(); } };
      try { const u = URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' })); await m.ctx.audioWorklet.addModule(u); URL.revokeObjectURL(u); m.node = new AudioWorkletNode(m.ctx, 'tap', { numberOfInputs: 1, numberOfOutputs: 1 }); m.node.port.onmessage = e => got(e.data); } catch (e) { m.node = m.ctx.createScriptProcessor(2048, 1, 1); m.node.onaudioprocess = e2 => got(new Float32Array(e2.inputBuffer.getChannelData(0))); }
      src.connect(m.node); m.node.connect(z); m.ok = true; for (const t of m.stream.getAudioTracks()) t.onended = () => { L.close(); }; return true;
    })().catch(e => { L.mic = null; throw e; }); return m.p;
  };
  L.close = function () { const m = L.mic; if (!m) return; L.mic = null; try { m.src.disconnect(); m.node.disconnect(); m.stream.getTracks().forEach(t => t.stop()); } catch (e) {} };

  /* ---------- rozpoznawanie ---------- */
  const mk = (lang, ctx) => { const m = L.models[lang].m, r = new m.KaldiRecognizer(L.mic ? L.mic.sr : 48000, JSON.stringify(G.EAR.corpus(ctx, lang, touch ? 1300 : 2000))); const x = { r, lang, seg: [], part: '', words: [], sr: L.mic ? L.mic.sr : 48000 }; r.setWords(true); r.on('result', e => { const q = e.result || {}; if (q.text) { x.seg.push(q.text); x.words.push(...(q.result || [])); } x.part = ''; if (x.want) { x.want = false; x.done(); } else if (x.live) x.live(); }); r.on('partialresult', e => { x.part = (e.result || {}).partial || ''; if (x.live) x.live(); }); return x; };
  const kill = x => { if (x) try { x.r.remove(); } catch (e) {} };
  /* słownik dla aktualnych samolotów przygotowany zawczasu; wołane co chwilę z pętli ekranu */
  L.prepare = function (ctx, langs, spare) {
    L.ctx = ctx; L.langs = langs; L.spare = spare || null; if (L.busy || !L.mic || !L.mic.ok) return; const now = performance.now(); for (const g of langs) { if (!L.ready(g)) continue; const s = JSON.stringify([ctx.list.map(a => a.al + a.num + a.dir + (a.sq || '') + (a.stand || '')), ctx.rwy, ctx.qnh, ctx.letter, Math.round(ctx.wind.dir / 20), Math.round(ctx.wind.spd / 4)]); const c = L.recs[g]; if (c && L.sig[g] === s) continue; if (c && !c.used && now - (L.at[g] || 0) < 5000) continue; L.recs[g] = mk(g, ctx); L.sig[g] = s; L.at[g] = now; kill(c); }
  };
  L.begin = function (live) {
    const m = L.mic; if (!m || !m.ok || L.busy) return false; const langs = (L.langs || ['en']).filter(L.ready); if (!langs.length) return false; const act = []; for (const g of langs) { let x = L.recs[g]; if (!x || x.used || x.sr !== m.sr) { kill(x); x = mk(g, L.ctx || { list: [], rwy: '29', qnh: 1013, wind: { dir: 280, spd: 8 } }); L.recs[g] = x; } x.used = true; act.push(x); } L.busy = act; L.n = 0; L.peak = 0; L.buf = L.spare && L.ready(L.spare) && !langs.includes(L.spare) ? [] : null;
    const text = x => (x.seg.join(' ') + ' ' + x.part).trim(); let shown = ''; for (const x of act) x.live = () => { const h = act.length > 1 && act.find(y => y.lang === L.hint && text(y)), b = act.length > 1 ? h || act.slice().sort((p, q) => text(q).split(' ').length - text(p).split(' ').length)[0] : x; const t = G.EAR.pretty(text(b)); if (t && t !== shown) { shown = t; live(t); } };
    const feed = f => { L.n += f.length; if (L.level > L.peak) L.peak = L.level; if (L.buf) L.buf.push(f.slice(0)); act.forEach((x, i) => { try { x.r.acceptWaveformFloat(i < act.length - 1 ? f.slice(0) : f, m.sr); } catch (e) {} }); }; for (const f of m.ring.splice(0)) feed(f); m.on = feed; return true;
  };
  /* po puszczeniu przycisku słucha jeszcze, dopóki trwa ostatnie słowo (najkrócej 0,28 s, najdłużej 1 s) */
  const tail = () => new Promise(r => { const t0 = performance.now(); let q = 0; const f = () => { const t = performance.now() - t0; q = L.level < Math.max(.004, L.peak * .16) ? q + 50 : 0; if (t > 1000 || (t > 280 && q >= 150)) r(); else setTimeout(f, 50); }; f(); });
  /* końcowy wynik jednego rozpoznawania: { lang, raw, text, conf, unk, n } */
  const final = x => new Promise(res => { const tm = setTimeout(() => fin(), 5000); const fin = () => { clearTimeout(tm); const raw = x.seg.join(' ') || x.part, w = x.words.length ? x.words : raw.split(' ').map(q => ({ word: q, conf: .5 })); const unk = w.filter(q => q.word === '[unk]').length, ok = w.filter(q => q.word !== '[unk]'); const conf = ok.length ? ok.reduce((a, q) => a + (q.conf === undefined ? .5 : q.conf), 0) / ok.length : 0; res({ lang: x.lang, raw, text: G.EAR.pretty(raw), conf, unk, n: ok.length }); }; x.done = fin; x.want = true; try { x.r.retrieveFinalResult(); } catch (e) { fin(); } });
  /* zwraca [{lang, text, conf, unk}] od najlepszego; judge(text) pozwala dodać punkty za sensowne polecenie.
     Gdy urządzenie nie nadąża z dwoma językami naraz, słucha w jednym; gdy wynik jest niepewny albo nic z niego nie wynika, to samo nagranie sprawdza jeszcze w drugim. */
  L.end = async function (judge) {
    const act = L.busy, m = L.mic; if (!act) return []; await tail(); if (m) m.on = null; const J = o => { o.sense = judge && o.text ? judge(o.text, o.lang) : 0; o.score = (o.text ? o.conf : -1) - .08 * o.unk + o.sense; return o; }; const t0 = performance.now(), out = (await Promise.all(act.map(final))).map(J); L.lag = performance.now() - t0; if (act.length > 1) { L.late = L.lag > 1500 ? (L.late || 0) + 1 : 0; if (L.late > 1) L.slow = true; }
    for (const x of act) { x.live = null; } const buf = L.buf; L.buf = null; if (buf && judge && m && L.busy === act && L.peak > .004 && !out.some(o => o.text && o.sense >= .55 && o.conf >= .93)) { try { const x = mk(L.spare, L.ctx); for (const f of buf) x.r.acceptWaveformFloat(f, m.sr); out.push(J(await final(x))); kill(x); } catch (e) {} }
    L.busy = null; return out.sort((a, b) => b.score - a.score);
  };
  L.cancel = function () { const m = L.mic; if (m) m.on = null; L.busy = null; L.buf = null; };
  G.LISTEN = L;
})(window);
