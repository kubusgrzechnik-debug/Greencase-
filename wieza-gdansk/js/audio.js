/* Dźwięk: paczki głosów pilotów (IMA ADPCM 8 kHz), składanie wypowiedzi, radio VHF z tłem kabiny, ATIS, sygnały. */
(function (G) {
  'use strict';
  const P = G.PHR; const FS = 8000, GAP = .03; const VER = G.ASSET_VER || '';   // numer wersji plików na stronie hostowanej
  const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767], IDX = [-1, -1, -1, -1, 2, 4, 6, 8];
  const AU = { ctx: null, out: null, packs: {}, vol: .9, real: 1, voices: true, tts: null, loading: 0, playing: null, atis: null };
  const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

  AU.init = function () { if (!AU.ctx) { const C = G.AudioContext || G.webkitAudioContext; if (!C) return false; try { AU.ctx = new C({ latencyHint: 'interactive' }); } catch (e) { return false; } AU.out = AU.ctx.createGain(); AU.out.gain.value = AU.vol; const cmp = AU.ctx.createDynamicsCompressor(); cmp.threshold.value = -16; cmp.ratio.value = 4; AU.out.connect(cmp); cmp.connect(AU.ctx.destination); } if (AU.ctx.state !== 'running') AU.ctx.resume().catch(() => {}); return true; };
  AU.setVol = v => { AU.vol = v; if (AU.out) AU.out.gain.value = v; };

  /* paczki głosów pobierane dopiero wtedy, gdy są potrzebne */
  AU.load = function (id) { const p = AU.packs[id]; if (p) return p.pr; const q = AU.packs[id] = { ok: false }; AU.loading++; q.pr = Promise.all([fetch('voices/' + id + '.json' + VER).then(r => { if (!r.ok) throw 0; return r.json(); }), fetch('voices/' + id + '.wav' + VER).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })]).then(([j, b]) => { q.off = j.off; q.c = j.c; q.b = new Uint8Array(b); q.ok = true; return q; }).catch(() => { q.fail = true; setTimeout(() => { if (AU.packs[id] === q) delete AU.packs[id]; }, 20000); return null; }).finally(() => { AU.loading--; if (AU.onload) AU.onload(); }); return q.pr; };
  const pack = id => { const p = AU.packs[id]; return p && p.ok ? p : null; };

  /* klucze frazeologii -> klipy dostępne w paczce. Najpierw szuka zestawień nagranych w całości, potem pojedynczych fraz. */
  function clips(p, keys, rnd) {
    const out = [], two = k => rnd && p.c[k + '~2'] && rnd() < .5 ? k + '~2' : k, put = k => { if (p.c[k]) { out.push(two(k)); return true; } return false; }; keys = keys.filter(k => typeof k === 'string');
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i], last = i === keys.length - 1; let m; const J = P.J && P.J[k]; if (J) { let best = null; for (const l of J) if ((!best || l.length > best.length) && p.c['j:' + l.join('+')] && l.every((x, j) => keys[i + j] === x)) best = l; if (best) { out.push('j:' + best.join('+')); i += best.length - 1; continue; } }
      if (k === 'h:-' || k === 'h:br') { out.push(k); continue; } if (/^c:/.test(k)) { if (p.c[k.slice(2)]) out.push(k); continue; } if (/^h:/.test(k) && !p.c[k]) continue;
      if ((m = k.match(/^(v[cst]):(\w+)$/))) { if (last && put(m[1] + 'f:' + m[2]) || put(k)) continue; (m[1] === 'vc' ? 'SP' + m[2] : m[1] === 'vt' ? m[2] : 'S' + m[2].slice(1)).split('').forEach(c => put('l:' + c)); continue; }
      if (put(k)) continue;
      if ((m = k.match(/^(csf?):([A-Z]{3})(\w+)$/))) { if (put((m[1] === 'cs' ? 'csf:' : 'cs:') + m[2] + m[3])) continue; const al = G.FLT.AIRL[m[2]]; if (al) put(al.key); const t = m[3]; for (let j = 0; j < t.length; j++) { if (/^\d\d/.test(t.slice(j)) && put('p:' + t.slice(j, j + 2))) { j++; continue; } put((/\d/.test(t[j]) ? 'd:' : 'l:') + t[j]); } continue; }
      if ((m = k.match(/^p:(\d)(\d)$/))) { put('d:' + m[1]); put('d:' + m[2]); continue; } if ((m = k.match(/^ft:(\d+)$/))) { const f = +m[1]; if (f >= 1000) { String(Math.floor(f / 1000)).split('').forEach(c => put('d:' + c)); put('thousand'); } if (f % 1000) { put('d:' + f % 1000 / 100); put('hundred'); } put('feet'); continue; } if ((m = k.match(/^v_q:(\d+)$/))) { put('v_qnh'); m[1].split('').forEach(c => put('d:' + c)); continue; }
      if (/^t_/.test(k) && put('t_tfc')) continue; if (/^v_lub:/.test(k) && put('v_lub')) continue; if (/^d:/.test(k)) put('df' + k.slice(1)); else if (/^df:/.test(k)) put('d' + k.slice(2));
    } return out;
  }
  function decode(p, k, o, at) { const [a, n] = p.c[k]; let pr = 0, ix = 0; const b = p.b, s0 = p.off + a; for (let i = 0; i < n; i++) { const by = b[s0 + i]; for (let h = 0; h < 2; h++) { const c = h ? by >> 4 : by & 15, s = STEP[ix]; let d = s >> 3; if (c & 4) d += s; if (c & 2) d += s >> 1; if (c & 1) d += s >> 2; pr = c & 8 ? Math.max(-32768, pr - d) : Math.min(32767, pr + d); ix = Math.max(0, Math.min(88, ix + IDX[c & 7])); o[at++] = pr / 32768; } } return at; }
  function assemble(p, ks) { let n = 0; for (const k of ks) n += p.c[k][1] * 2 + (FS * GAP | 0); const x = new Float32Array(n); let at = 0; for (const k of ks) at = decode(p, k, x, at) + (FS * GAP | 0); return x; }

  /* ---------- tempo mowy ----------
     Nagrania mają normalne tempo pilota; „wolno” i „szybko” zmieniają je bez zmiany wysokości głosu. */
  const GOAL = { s: .87, n: 1, f: 1.17 }; AU.tempo = 'n'; const isD = k => /^(?:df?|p):/.test(k || ''), isH = k => /^h:/.test(k || '');
  const gapOf = (k, nx) => FS * (isD(k) && isD(nx) ? .012 : .045) | 0;
  /* gdzie w nagraniu zaczyna się i kończy głos: [początek, koniec] w próbkach */
  function edges(p, k) { const E = p.e || (p.e = {}); if (E[k]) return E[k]; const n = p.c[k][1] * 2, x = new Float32Array(n), w = 40; decode(p, k, x, 0); const m = []; let pk = 0; for (let i = 0; i < n; i += w) { let s = 0; const e = Math.min(n, i + w); for (let j = i; j < e; j++) s += x[j] * x[j]; s = Math.sqrt(s / (e - i)); m.push(s); if (s > pk) pk = s; } const th = Math.max(.003, pk * .022); let a = 0, b = m.length - 1; while (a < b && m[a] < th) a++; while (b > a && m[b] < th) b--; return E[k] = [Math.max(0, a * w - 80), Math.min(n, (b + 1) * w + 160)]; }
  function tight(p, ks) { let n = 0; ks.forEach((k, i) => { const e = edges(p, k); n += e[1] - e[0] + gapOf(k, ks[i + 1]); }); const x = new Float32Array(n); let at = 0; ks.forEach((k, i) => { const e = edges(p, k), y = new Float32Array(p.c[k][1] * 2); decode(p, k, y, 0); x.set(y.subarray(e[0], e[1]), at); at += e[1] - e[0] + gapOf(k, ks[i + 1]); }); return x; }
  /* skraca nagranie k razy, zostawiając wysokość głosu: kolejne kawałki po 50 ms są nakładane tam, gdzie najlepiej do siebie pasują (WSOLA) */
  function squeeze(x, k) {
    if (Math.abs(k - 1) < .012) return x; const N = 400, H = 200, S = 100, n = Math.floor((x.length - N - S) / (H * k)); if (n < 3) return x; const y = new Float32Array(n * H + N), win = new Float32Array(N); for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * (i + .5) / N); let p = 0;
    const fit = (t, c, st) => { let s = 0, e = 1e-6; for (let i = 0; i < N; i += st) { const v = x[c + i]; s += x[t + i] * v; e += v * v; } return s / Math.sqrt(e); };
    for (let f = 0; f < n; f++) { let q = Math.round(f * H * k); if (f) { const t = p + H, hi = Math.min(x.length - N, q + S); let best = -1e9, bq = Math.min(q, x.length - N); if (t + N <= x.length) { for (let c = Math.max(0, q - S); c <= hi; c += 3) { const s = fit(t, c, 3); if (s > best) { best = s; bq = c; } } const c0 = bq; best = -1e9; for (let c = Math.max(0, c0 - 2); c <= Math.min(x.length - N, c0 + 2); c++) { const s = fit(t, c, 1); if (s > best) { best = s; bq = c; } } } q = bq; } for (let i = 0; i < N; i++) y[f * H + i] += x[q + i] * (f || i >= H ? win[i] : 1); p = q; } return y;
  }
  const fast = () => GOAL[AU.tempo] || 1;
  /* generator losowy powtarzalny dla danej wypowiedzi: długość i dźwięk liczone osobno wychodzą takie same */
  const rng = h => { let t = h >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ t >>> 15, 1 | t); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; }; };
  /* fragment nagrania do pierwszego przycichnięcia: pilot zaczyna i przerywa */
  function partial(y) { const n = y.length, w = 80; let best = 1e9, at = n * .45 | 0; for (let i = n * .3 | 0; i < n * .62; i += w) { let e = 0; for (let j = i; j < i + w && j < n; j++) e += y[j] * y[j]; if (e < best) { best = e; at = i + w / 2 | 0; } } const z = y.slice(0, Math.min(at, FS * .55 | 0)); for (let i = 0; i < 120 && i < z.length; i++) z[z.length - 1 - i] *= i / 120; return z; }
  const breath = (n, r, g) => { const x = new Float32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { const w = r() * 2 - 1; a = a * .55 + w * .45; b = b * .9 + a * .1; x[i] = (a - b) * Math.sin(Math.PI * Math.pow(i / n, .7)) * g; } return x; };
  /* Wypowiedź bez radia: nagrania złożone z odstępami jak w żywej mowie (raz krótszymi, raz dłuższymi), z zawahaniami, oddechem
     i lekko pływającą wysokością głosu, żeby dwa takie same meldunki nie brzmiały identycznie. */
  function speech(p, ks, id, r) {
    r = r || Math.random; const live = AU.real > 0, seg = []; let n = 0, run = 0; const add = x => { if (x.length) { seg.push([n, x]); n += x.length; } }, gap = s => { n += Math.max(0, FS * s | 0); };
    ks.forEach((k, i) => {
      const nx = ks[i + 1]; if (k === 'h:-') { gap(.14 + r() * .2); run = 0; return; } const cut = /^c:/.test(k), key = cut ? k.slice(2) : k; if (k === 'h:br') { add(breath(FS * (.2 + r() * .14) | 0, r, .05)); gap(.03); return; }
      if (live && run > 3.1 && !isD(k) && r() < .6) { gap(.03); add(breath(FS * (.16 + r() * .14) | 0, r, .03 + r() * .025)); gap(.02); run = 0; }
      const e = edges(p, key), y = new Float32Array(p.c[key][1] * 2); decode(p, key, y, 0); let x = y.subarray(e[0], e[1]); if (cut) x = partial(x); const g = live ? (isH(k) ? .62 : .88 + r() * .24) : 1; if (g !== 1) { x = Float32Array.from(x); for (let j = 0; j < x.length; j++) x[j] *= g; } add(x); run += x.length / FS;
      if (nx) gap(cut ? .05 + r() * .1 : isH(k) ? .04 + r() * .1 : isD(k) && isD(nx) ? .006 + r() * .014 : live ? .026 + Math.pow(r(), 2) * .06 : .04);
    });
    let x = new Float32Array(n); for (const [at, y] of seg) x.set(y.length + at > n ? y.subarray(0, n - at) : y, at);
    x = squeeze(x, fast()); if (!live || x.length < 800) return x; const pace = .982 + r() * .045;
    /* intonacja: wolne falowanie i opadanie pod koniec */
    const L = x.length, f1 = .35 + r() * .5, p1 = r() * 6.28, f2 = 1.1 + r() * 1.2, p2 = r() * 6.28, am = .006 + r() * .01, fall = .012 + r() * .022, out = new Float32Array(L * 1.06 | 0); let q = 0, m = 0; for (; m < out.length && q < L - 2; m++) { const t = q / FS, i = q | 0, u = q - i; out[m] = x[i] + (x[i + 1] - x[i]) * u; q += pace + am * Math.sin(6.28 * f1 * t + p1) + am * .5 * Math.sin(6.28 * f2 * t + p2) + fall * (.5 - q / L); } return out.subarray(0, m);
  }
  const rate = cs => .935 + (hash(cs + 'r') % 131) / 1000;      // każdy pilot ma trochę inną wysokość głosu
  /* gotowa wypowiedź; ostatnia jest zapamiętana, bo najpierw symulator pyta o długość, a zaraz potem ją odtwarza */
  let memo = null; const cook = (a, keys) => { const p = pack(a.voice); if (!p) return null; const id = a.cs + (a.txn || 0) + '|' + keys.join(' ') + '|' + AU.tempo + AU.real; if (memo && memo.id === id) return memo; const r = rng(hash(id)), ks = clips(p, keys, r); if (!ks.length) return null; return memo = { id, x: speech(p, ks, a.voice, r), r }; };
  AU.dur = function (keys, a, raw) { if (raw) return .7 + raw.length * { s: .068, n: .059, f: .052 }[AU.tempo]; const c = cook(a, keys); return c ? c.x.length / FS / rate(a.cs) + .2 : 1 + P.text(keys).length * .055 / fast(); };

  function biquad(x, t, f, q) { const w = 2 * Math.PI * f / FS, c = Math.cos(w), al = Math.sin(w) / (2 * q); let b0, b1, b2; const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al; if (t === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; } else { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; } let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = (b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; } }
  /* ---------- radio ----------
     Mikrofon w zestawie słuchawkowym, tło kabiny (szum klimatyzacji, silnik tłokowy, wirnik), nadajnik AM z przesterowaniem, szum i trzaski na trasie,
     krótkie zaniki, urwany początek przy za późno wciśniętym przycisku, a na końcu trzask i szum przed zadziałaniem blokady.
     AU.real: 0 = czyste, 1 = zwykłe, 2 = mocne. Każdy samolot ma swoje stałe brzmienie. */
  const PROP = { C152: [82, 4], C172: [80, 4], P28A: [84, 4], DA40: [76, 4], P208: [90, 4], R44: [135, 6] };
  function radio(x, sig, a, r) {
    r = r || Math.random; const lv = AU.real, h = hash(a ? a.cs + 'mic' : 'x'), u = k => ((h >>> k) % 97) / 97; const pre = FS * (.05 + r() * .05) | 0, tail = FS * (lv ? .13 + r() * .07 : .11) | 0, n = x.length + pre + tail, y = new Float32Array(n); y.set(x, pre);
    biquad(y, 'hp', 290 + u(0) * 120, .8); biquad(y, 'hp', 220, .7); if (lv) peak(y, 1500 + u(3) * 1300, 1.1, 1.6 + u(7) * 2.2); biquad(y, 'lp', 2500 + u(5) * 700, .8); let pk = .01; { const z = []; for (let i = 0; i < n; i += 40) z.push(Math.abs(y[i])); z.sort((p, q) => p - q); pk = Math.max(.01, z[z.length * .985 | 0] * 1.35); }
    const g = 1 / pk, drive = lv ? 1.7 + u(9) * (lv > 1 ? 3 : 1.5) : 1.7, far = clampN((1 - sig) * 1.6 + (a && a.vfr ? .12 : 0), 0, 1), nz = [.004, .034 + far * .05, .07 + far * .09][lv], T = n - tail;
    /* tło kabiny */
    const E = a && PROP[a.type], bg = lv ? (E ? .075 : .034) * (lv > 1 ? 1.6 : 1) * (.7 + u(11) * .7) : 0, f0 = E ? E[0] * (a.st === 'GATE' || a.st === 'ONSTAND' ? .45 : ['TAXI', 'TAXIIN', 'HOLD', 'VACD', 'STARTED', 'TAXIREQ'].includes(a.st) ? .55 : 1) * (.96 + u(13) * .08) : 0; let ph = r() * 6.28, hm = 0, hl = 0;
    /* zaniki: kilkadziesiąt milisekund ciszy albo szumu w środku słowa */
    const drop = []; if (lv) { const q = lv > 1 ? .2 + far * .25 : .012 + far * .05; let t = pre + FS * (.5 + r() * 1.5) | 0; while (t < T - FS * .3) { if (r() < q) drop.push([t, t + FS * (.015 + r() * (lv > 1 ? .065 : .02)) | 0]); t += FS * (.6 + r() * 2.4) | 0; } } const deep = lv > 1 ? .15 : .5;
    const late = lv && r() < (lv > 1 ? .2 : .03) ? FS * (.02 + r() * (lv > 1 ? .07 : .025)) | 0 : 0; let n1 = 0, n2 = 0, fl = 0, di = 0, dg = 1, pop = 0; const agc0 = lv ? .35 + r() * .4 : 0, flut = lv > 1 ? .04 + far * .15 : .012 + far * .03, fw = 5 + r() * 9, fp = r() * 6.28;
    for (let i = 0; i < n; i++) {
      const w = r() * 2 - 1; n1 = n1 * .42 + w * .58; n2 = n2 * .93 + w * .07; fl += .0006 * (r() - .5); fl *= .9995; let b = 0;
      if (bg) { hl = hl * .86 + w * .14; hm = hl - n2 * .5; b = hm * 1.5; if (E) { ph += 6.283 * f0 / FS * (1 + fl * 3); b = b * .55 + (Math.sin(ph * 4) * .42 + Math.sin(ph * 5 + 1) * .34 + Math.sin(ph * 7 + 2) * .26 + Math.sin(ph * 10) * .16 + Math.sin(ph * 13 + .5) * .1) * (.75 + .25 * Math.sin(ph)); if (E[1] === 6) b *= .55 + .45 * Math.max(0, Math.sin(6.283 * 13.5 * i / FS)); } b *= bg; }
      if (di < drop.length && i >= drop[di][0]) { dg += ((i < drop[di][1] ? deep : 1) - dg) * .06; if (i > drop[di][1] + 200) di++; } else dg += (1 - dg) * .03;
      const on = i >= pre * .6 && i < T, sp = i < pre + late ? 0 : y[i] * g, k = (1 + agc0 * Math.exp(-i / 900)) * (1 + fl * 2 + flut * Math.sin(6.283 * fw * i / FS + fp) * Math.sin(6.283 * .7 * i / FS)); let v = on ? Math.tanh((sp + b) * drive * k) * .66 * dg + n1 * nz * (1 + (1 - dg) * 5) : 0;
      if (lv && on && r() < (lv > 1 ? .0005 : .00008) * (1 + far * 3)) pop = (r() - .5) * (lv > 1 ? .5 + far : .35); if (pop) { v += pop; pop *= -.55; if (Math.abs(pop) < .01) pop = 0; }
      if (i < pre * .6) v = n1 * (i < 46 ? .3 : .09) * (lv ? 1 : .4); const e = n - i; if (e <= tail) v = n1 * (e > tail - 60 ? .42 : .17 * Math.min(1, e / (tail * .25))) * (lv ? 1 : .55); y[i] = Math.max(-.98, Math.min(.98, v));
    } biquad(y, 'lp', 3300, .7); return y;
  }
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  function peak(x, f, q, db) { const A = Math.pow(10, db / 40), w = 6.283185 * f / FS, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al / A, b0 = (1 + al * A) / a0, b1 = -2 * c / a0, b2 = (1 - al * A) / a0, a1 = -2 * c / a0, a2 = (1 - al / A) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], o = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; x[i] = o; } }
  function play(x, r, gain, end) { if (!AU.ctx) return null; const b = AU.ctx.createBuffer(1, x.length, FS); b.copyToChannel ? b.copyToChannel(x, 0) : b.getChannelData(0).set(x); const s = AU.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = r || 1; const g = AU.ctx.createGain(); g.gain.value = gain === undefined ? 1 : gain; s.connect(g); g.connect(AU.out); if (end) s.onended = end; s.start(); s.gainNode = g; return s; }

  /* wypowiedź pilota */
  AU.say = function (a, keys, raw) {
    if (!AU.voices || !AU.ctx) return; if (raw) return speakFree(raw, a); const t0 = performance.now(); const go = p => { if (!p || performance.now() - t0 > 2600) return; const c = cook(a, keys); if (!c) return; const x = radio(c.x, a.sig || .85, a, rng(hash(c.id + 'r'))); AU.stopPilot(); AU.playing = play(x, rate(a.cs), .95, () => { AU.playing = null; }); };
    const p = pack(a.voice); if (p) go(p); else AU.load(a.voice).then(go);
  };
  AU.stopPilot = () => { if (AU.playing) { try { AU.playing.stop(); } catch (e) {} AU.playing = null; } if (G.speechSynthesis) try { G.speechSynthesis.cancel(); } catch (e) {} };
  function speakFree(t, a) { const say = t.replace(/\b([A-Z]{3})(\d\w*)\b/g, (m, al, n) => ((G.FLT.AIRL[al] || {}).tel || al) + ' ' + n.split('').map(c => /[A-Z]/.test(c) ? P.LET[c.charCodeAt(0) - 65] : c).join(' ')).replace(new RegExp('\\b(' + Object.values(G.FLT.AIRL).map(a => a.tel).join('|') + ') (\\d{1,4}[A-Z]{0,2})\\b', 'g'), (m, al, n) => al + ' ' + n.split('').map(c => /[A-Z]/.test(c) ? P.LET[c.charCodeAt(0) - 65] : c).join(' ')); if (AU.tts) { const v = ['buttery', 'airy', 'glassy', 'rounded'][hash(a.cs) % 4]; AU.tts.speak(say, { voice: v, rate: { s: 1.15, n: 1.3, f: 1.45 }[AU.tempo], language: 'en' }).catch(() => synth(say, a)); } else synth(say, a); }
  function synth(t, a) { const S = G.speechSynthesis; if (!S || !G.SpeechSynthesisUtterance) return; const vs = S.getVoices().filter(v => /^en/i.test(v.lang)); const u = new SpeechSynthesisUtterance(t); if (vs.length) u.voice = vs[hash(a.cs) % vs.length]; u.lang = 'en-GB'; u.rate = { s: 1.15, n: 1.3, f: 1.45 }[AU.tempo]; u.volume = AU.vol; try { S.speak(u); } catch (e) {} }

  /* ATIS w pętli */
  AU.playAtis = function (keys, onstate) { AU.stopAtis(); if (!AU.init()) return; const st = AU.atis = { on: true, cb: onstate }; if (onstate) onstate(true); AU.load('atis').then(p => { if (!st.on) return; if (!p) { AU.stopAtis(); return; } const ks = keys.filter(k => p.c[k]); const x = assemble(p, ks); biquad(x, 'hp', 220, .7); biquad(x, 'lp', 3300, .8); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * 1.5) * .7 + (Math.random() - .5) * .006; const loop = () => { if (st.on) st.src = play(x, 1.02, .8, () => { if (st.on) st.tm = setTimeout(loop, 1800); }); }; loop(); }); };
  AU.stopAtis = function () { const s = AU.atis; if (!s) return; s.on = false; clearTimeout(s.tm); if (s.src) try { s.src.stop(); } catch (e) {} AU.atis = null; if (s.cb) s.cb(false); };

  /* sygnały stanowiska */
  AU.beep = function (k) { if (!AU.ctx) return; const t = AU.ctx.currentTime; const T = { ptt: [[1150, 0, .035, .05]], off: [[620, 0, .04, .05]], call: [[880, 0, .06, .05]], metar: [[1320, 0, .09, .07], [1760, .1, .12, .06]], alert: [[980, 0, .14, .13], [740, .16, .14, .13], [980, .32, .14, .13]], warn: [[660, 0, .12, .1], [660, .18, .12, .1]] }[k]; if (!T) return; for (const [f, d, l, g] of T) { const o = AU.ctx.createOscillator(), n = AU.ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; n.gain.setValueAtTime(0, t + d); n.gain.linearRampToValueAtTime(g, t + d + .008); n.gain.setValueAtTime(g, t + d + l); n.gain.linearRampToValueAtTime(0, t + d + l + .03); o.connect(n); n.connect(AU.out); o.start(t + d); o.stop(t + d + l + .05); } };
  AU._t = { clips, assemble, radio, pack, edges, tight, squeeze, speech, fast, rate, rng, cook, hash, GOAL }; G.AU = AU;
})(typeof globalThis !== 'undefined' ? globalThis : window);
