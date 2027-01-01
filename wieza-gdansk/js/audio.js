/* Dźwięk: paczki głosów pilotów (IMA ADPCM 8 kHz), sklejanie wypowiedzi, efekt radia VHF, ATIS, sygnały. */
(function (G) {
  'use strict';
  const P = G.PHR; const FS = 8000, GAP = .03; const VER = G.ASSET_VER || '';   // numer wersji plików na stronie hostowanej
  const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767], IDX = [-1, -1, -1, -1, 2, 4, 6, 8];
  const AU = { ctx: null, out: null, packs: {}, vol: .9, noise: 1, voices: true, tts: null, loading: 0, playing: null, atis: null };
  const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

  AU.init = function () { if (!AU.ctx) { const C = G.AudioContext || G.webkitAudioContext; if (!C) return false; try { AU.ctx = new C({ latencyHint: 'interactive' }); } catch (e) { return false; } AU.out = AU.ctx.createGain(); AU.out.gain.value = AU.vol; const cmp = AU.ctx.createDynamicsCompressor(); cmp.threshold.value = -16; cmp.ratio.value = 4; AU.out.connect(cmp); cmp.connect(AU.ctx.destination); } if (AU.ctx.state !== 'running') AU.ctx.resume().catch(() => {}); return true; };
  AU.setVol = v => { AU.vol = v; if (AU.out) AU.out.gain.value = v; };

  /* paczki głosów pobierane dopiero wtedy, gdy są potrzebne */
  AU.load = function (id) { const p = AU.packs[id]; if (p) return p.pr; const q = AU.packs[id] = { ok: false }; AU.loading++; q.pr = Promise.all([fetch('voices/' + id + '.json' + VER).then(r => { if (!r.ok) throw 0; return r.json(); }), fetch('voices/' + id + '.wav' + VER).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })]).then(([j, b]) => { q.off = j.off; q.c = j.c; q.b = new Uint8Array(b); q.ok = true; return q; }).catch(() => { q.fail = true; setTimeout(() => { if (AU.packs[id] === q) delete AU.packs[id]; }, 20000); return null; }).finally(() => { AU.loading--; if (AU.onload) AU.onload(); }); return q.pr; };
  const pack = id => { const p = AU.packs[id]; return p && p.ok ? p : null; };

  /* klucze frazeologii -> klipy dostępne w paczce */
  function clips(p, keys) {
    const out = []; for (const k of keys) {
      if (typeof k !== 'string') continue; if (p.c[k]) { out.push(k); continue; } let m;
      if ((m = k.match(/^v([cst]):(\w+)$/))) { (m[1] === 'c' ? 'SP' + m[2] : m[1] === 't' ? m[2] : 'S' + m[2].slice(1)).split('').forEach(c => { if (p.c['l:' + c]) out.push('l:' + c); }); continue; }
      if ((m = k.match(/^(csf?):([A-Z]{3})(\w+)$/))) { const alt = (m[1] === 'cs' ? 'csf:' : 'cs:') + m[2] + m[3]; if (p.c[alt]) { out.push(alt); continue; } const al = G.FLT.AIRL[m[2]]; if (al && p.c[al.key]) out.push(al.key); m[3].split('').forEach(c => { const d = /\d/.test(c) ? 'd:' + c : 'l:' + c; if (p.c[d]) out.push(d); }); continue; }
      if (/^t_/.test(k) && p.c.t_tfc) { out.push('t_tfc'); continue; }
      if (/^d:/.test(k) && p.c['df' + k.slice(1)]) out.push('df' + k.slice(1)); else if (/^df:/.test(k) && p.c['d' + k.slice(2)]) out.push('d' + k.slice(2));
    } return out;
  }
  function decode(p, k, o, at) { const [a, n] = p.c[k]; let pr = 0, ix = 0; const b = p.b, s0 = p.off + a; for (let i = 0; i < n; i++) { const by = b[s0 + i]; for (let h = 0; h < 2; h++) { const c = h ? by >> 4 : by & 15, s = STEP[ix]; let d = s >> 3; if (c & 4) d += s; if (c & 2) d += s >> 1; if (c & 1) d += s >> 2; pr = c & 8 ? Math.max(-32768, pr - d) : Math.min(32767, pr + d); ix = Math.max(0, Math.min(88, ix + IDX[c & 7])); o[at++] = pr / 32768; } } return at; }
  function assemble(p, ks) { let n = 0; for (const k of ks) n += p.c[k][1] * 2 + (FS * GAP | 0); const x = new Float32Array(n); let at = 0; for (const k of ks) at = decode(p, k, x, at) + (FS * GAP | 0); return x; }

  /* ---------- tempo mowy ----------
     Cisza na brzegach nagrań jest obcinana, a cała wypowiedź skracana bez zmiany wysokości głosu.
     Wolniejsze głosy przyspieszają bardziej, więc wszyscy piloci mówią podobnie szybko. */
  /* słowa na minutę w nagraniach każdego głosu (build/t_tempo.js); polskie słowa są dłuższe, więc głosy VFR mają własną średnią */
  const WPM = { ca1: 254, da1: 210, de1: 224, en1: 230, en2: 204, fi1: 173, hu1: 227, hu2: 224, ie1: 198, ie2: 238, ie3: 224, ie4: 193, ni1: 211, nl1: 216, nl2: 196, no1: 218, pl1: 184, pl2: 207, pl3: 190, ro1: 207, sc1: 202, us1: 232, vp1: 163, vp2: 174, vp3: 193, za1: 210 };
  const GOAL = { s: 0, n: 1.17, f: 1.36 }; AU.tempo = 'n'; const isD = k => /^df?:/.test(k || '');
  const gapOf = (k, nx) => FS * (isD(k) && isD(nx) ? .012 : .045) | 0;
  /* gdzie w nagraniu zaczyna się i kończy głos: [początek, koniec] w próbkach */
  function edges(p, k) { const E = p.e || (p.e = {}); if (E[k]) return E[k]; const n = p.c[k][1] * 2, x = new Float32Array(n), w = 40; decode(p, k, x, 0); const m = []; let pk = 0; for (let i = 0; i < n; i += w) { let s = 0; const e = Math.min(n, i + w); for (let j = i; j < e; j++) s += x[j] * x[j]; s = Math.sqrt(s / (e - i)); m.push(s); if (s > pk) pk = s; } const th = Math.max(.003, pk * .022); let a = 0, b = m.length - 1; while (a < b && m[a] < th) a++; while (b > a && m[b] < th) b--; return E[k] = [Math.max(0, a * w - 80), Math.min(n, (b + 1) * w + 160)]; }
  function tight(p, ks) { let n = 0; ks.forEach((k, i) => { const e = edges(p, k); n += e[1] - e[0] + gapOf(k, ks[i + 1]); }); const x = new Float32Array(n); let at = 0; ks.forEach((k, i) => { const e = edges(p, k), y = new Float32Array(p.c[k][1] * 2); decode(p, k, y, 0); x.set(y.subarray(e[0], e[1]), at); at += e[1] - e[0] + gapOf(k, ks[i + 1]); }); return x; }
  /* skraca nagranie k razy, zostawiając wysokość głosu: kolejne kawałki po 50 ms są nakładane tam, gdzie najlepiej do siebie pasują (WSOLA) */
  function squeeze(x, k) {
    if (!(k > 1.015)) return x; const N = 400, H = 200, S = 100, n = Math.floor((x.length - N - S) / (H * k)); if (n < 3) return x; const y = new Float32Array(n * H + N), win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * (i + .5) / N); let p = 0;
    const fit = (t, c, st) => { let s = 0, e = 1e-6; for (let i = 0; i < N; i += st) { const v = x[c + i]; s += x[t + i] * v; e += v * v; } return s / Math.sqrt(e); };
    for (let f = 0; f < n; f++) { let q = Math.round(f * H * k); if (f) { const t = p + H, hi = Math.min(x.length - N, q + S); let best = -1e9, bq = Math.min(q, x.length - N); if (t + N <= x.length) { for (let c = Math.max(0, q - S); c <= hi; c += 3) { const s = fit(t, c, 3); if (s > best) { best = s; bq = c; } } const c0 = bq; best = -1e9; for (let c = Math.max(0, c0 - 2); c <= Math.min(x.length - N, c0 + 2); c++) { const s = fit(t, c, 1); if (s > best) { best = s; bq = c; } } } q = bq; } for (let i = 0; i < N; i++) y[f * H + i] += x[q + i] * (f || i >= H ? win[i] : 1); p = q; } return y;
  }
  const fast = id => { const g = GOAL[AU.tempo], m = /^vp/.test(id) ? 176 : 210; return g ? Math.max(1.05, Math.min(g + .15, g * Math.pow(m / (WPM[id] || m), .7))) : 1; };
  /* wypowiedź pilota gotowa do efektu radia */
  const speech = (p, ks, id) => AU.tempo === 's' ? assemble(p, ks) : squeeze(tight(p, ks), fast(id));
  const rate = cs => .965 + (hash(cs) % 90) / 1000;
  AU.dur = function (keys, a, raw) { if (raw) return .7 + raw.length * { s: .068, n: .059, f: .052 }[AU.tempo]; const p = pack(a.voice); if (!p) return 1 + P.text(keys).length * .062; let n = 0; const ks = clips(p, keys); if (AU.tempo === 's') for (const k of ks) n += p.c[k][1] * 2 / FS + GAP; else { ks.forEach((k, i) => { const e = edges(p, k); n += e[1] - e[0] + gapOf(k, ks[i + 1]); }); n /= FS * fast(a.voice); } return n / rate(a.cs) + (AU.tempo === 's' ? .3 : .22); };

  function biquad(x, t, f, q) { const w = 2 * Math.PI * f / FS, c = Math.cos(w), al = Math.sin(w) / (2 * q); let b0, b1, b2; const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al; if (t === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; } else { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; } let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = (b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; } }
  /* pasmo VHF, przesterowanie, szum nośnej i trzask blokady szumów */
  function radio(x, sig) {
    const pre = FS * .07 | 0, tail = FS * .11 | 0, y = new Float32Array(x.length + pre + tail); y.set(x, pre); biquad(y, 'hp', 300, .8); biquad(y, 'hp', 220, .7); biquad(y, 'lp', 3100, .85); let pk = .01; for (let i = 0; i < y.length; i++) { const v = Math.abs(y[i]); if (v > pk) pk = v; }
    const g = 1 / pk, nz = AU.noise * (.005 + (1 - sig) * .035); let n1 = 0, f = 0; for (let i = 0; i < y.length; i++) { f += .0004 * (Math.random() - .5); f *= .9995; n1 = n1 * .45 + (Math.random() * 2 - 1) * .55; let v = Math.tanh(y[i] * g * 1.9) * .68 * (1 + f * 2) + n1 * nz; if (i < 60) v += n1 * .16 * AU.noise; const e = y.length - i; if (e < tail) v = n1 * (e > tail - 420 ? .11 : .11 * e / tail) * AU.noise + (e > tail - 90 ? v * .5 : 0); y[i] = v; } return y;
  }
  function play(x, r, gain, end) { if (!AU.ctx) return null; const b = AU.ctx.createBuffer(1, x.length, FS); b.copyToChannel ? b.copyToChannel(x, 0) : b.getChannelData(0).set(x); const s = AU.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = r || 1; const g = AU.ctx.createGain(); g.gain.value = gain === undefined ? 1 : gain; s.connect(g); g.connect(AU.out); if (end) s.onended = end; s.start(); s.gainNode = g; return s; }

  /* wypowiedź pilota */
  AU.say = function (a, keys, raw) {
    if (!AU.voices || !AU.ctx) return; if (raw) return speakFree(raw, a); const t0 = performance.now(); const go = p => { if (!p || performance.now() - t0 > 2600) return; const ks = clips(p, keys); if (!ks.length) return; const x = radio(speech(p, ks, a.voice), a.sig || .85); AU.stopPilot(); AU.playing = play(x, rate(a.cs), .95, () => { AU.playing = null; }); };
    const p = pack(a.voice); if (p) go(p); else AU.load(a.voice).then(go);
  };
  AU.stopPilot = () => { if (AU.playing) { try { AU.playing.stop(); } catch (e) {} AU.playing = null; } if (G.speechSynthesis) try { G.speechSynthesis.cancel(); } catch (e) {} };
  function speakFree(t, a) { const say = t.replace(/\b([A-Z]{3})(\d\w*)\b/g, (m, al, n) => ((G.FLT.AIRL[al] || {}).tel || al) + ' ' + n.split('').join(' ')).replace(new RegExp('\\b(' + Object.values(G.FLT.AIRL).map(a => a.tel).join('|') + ') (\\d{2,4})\\b', 'g'), (m, al, n) => al + ' ' + n.split('').join(' ')); if (AU.tts) { const v = ['buttery', 'airy', 'glassy', 'rounded'][hash(a.cs) % 4]; AU.tts.speak(say, { voice: v, rate: { s: 1.15, n: 1.3, f: 1.45 }[AU.tempo], language: 'en' }).catch(() => synth(say, a)); } else synth(say, a); }
  function synth(t, a) { const S = G.speechSynthesis; if (!S || !G.SpeechSynthesisUtterance) return; const vs = S.getVoices().filter(v => /^en/i.test(v.lang)); const u = new SpeechSynthesisUtterance(t); if (vs.length) u.voice = vs[hash(a.cs) % vs.length]; u.lang = 'en-GB'; u.rate = { s: 1.15, n: 1.3, f: 1.45 }[AU.tempo]; u.volume = AU.vol; try { S.speak(u); } catch (e) {} }

  /* ATIS w pętli */
  AU.playAtis = function (keys, onstate) { AU.stopAtis(); if (!AU.init()) return; const st = AU.atis = { on: true, cb: onstate }; if (onstate) onstate(true); AU.load('atis').then(p => { if (!st.on) return; if (!p) { AU.stopAtis(); return; } const ks = keys.filter(k => p.c[k]); const x = assemble(p, ks); biquad(x, 'hp', 220, .7); biquad(x, 'lp', 3300, .8); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * 1.5) * .7 + (Math.random() - .5) * .006; const loop = () => { if (st.on) st.src = play(x, 1.02, .8, () => { if (st.on) st.tm = setTimeout(loop, 1800); }); }; loop(); }); };
  AU.stopAtis = function () { const s = AU.atis; if (!s) return; s.on = false; clearTimeout(s.tm); if (s.src) try { s.src.stop(); } catch (e) {} AU.atis = null; if (s.cb) s.cb(false); };

  /* sygnały stanowiska */
  AU.beep = function (k) { if (!AU.ctx) return; const t = AU.ctx.currentTime; const T = { ptt: [[1150, 0, .035, .05]], off: [[620, 0, .04, .05]], call: [[880, 0, .06, .05]], metar: [[1320, 0, .09, .07], [1760, .1, .12, .06]], alert: [[980, 0, .14, .13], [740, .16, .14, .13], [980, .32, .14, .13]], warn: [[660, 0, .12, .1], [660, .18, .12, .1]] }[k]; if (!T) return; for (const [f, d, l, g] of T) { const o = AU.ctx.createOscillator(), n = AU.ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; n.gain.setValueAtTime(0, t + d); n.gain.linearRampToValueAtTime(g, t + d + .008); n.gain.setValueAtTime(g, t + d + l); n.gain.linearRampToValueAtTime(0, t + d + l + .03); o.connect(n); n.connect(AU.out); o.start(t + d); o.stop(t + d + l + .05); } };
  AU._t = { clips, assemble, radio, pack, edges, tight, squeeze, speech, fast, rate, WPM, GOAL }; G.AU = AU;
})(typeof globalThis !== 'undefined' ? globalThis : window);
