/* Silnik symulacji: ruch na ziemi i w powietrzu, zachowanie pilotów, kontrolerzy AI na nieobsadzonych stanowiskach.
   Bez DOM. Czas: sekundy UTC od północy. Położenie: metry w układzie pasa (patrz airport.js). */
(function (G) {
  'use strict';
  const A = G.APT, F = G.FLT, P = G.PHR, WX = G.WX; const KT = 0.514444, NM = 1852, R = Math.PI / 180, hyp = Math.hypot;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)); const pad = (n, k) => String(n).padStart(k || 2, '0');
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const OTHER = { '29': '11', '11': '29' }; const DEFHOLD = { '29': 'A1', '11': 'H' };
  const GSP = d => d > 30 ? 265 : d > 22 ? 240 : d > 16 ? 212 : d > 11 ? 188 : d > 7 ? 172 : d > 4.3 ? 160 : 0;     // prędkość podejścia wg odległości NM

  /* ścieżka z długościami narastającymi i ograniczeniem prędkości na łukach */
  function mkPath(pts, segs, extra) {
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const n = pts.length, v = new Array(n).fill(99);
    for (let i = 1; i < n - 1; i++) { const a1 = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]), a2 = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]), d = Math.abs(A.wrap(a2 - a1)); if (d > 0.012) { const L = (cum[i + 1] - cum[i - 1]) / 2, rad = L / d; v[i] = clamp(Math.sqrt(0.9 * rad), 3.6, 40); } }
    return Object.assign({ pts, cum, v, segs: segs || [], len: cum[n - 1] }, extra);
  }
  function at(p, s) { const c = p.cum; if (s <= 0) return { x: p.pts[0][0], y: p.pts[0][1], a: ang(p, 0), i: 0 }; if (s >= p.len) { const q = p.pts[p.pts.length - 1]; return { x: q[0], y: q[1], a: ang(p, c.length - 2), i: c.length - 2 }; } let lo = 0, hi = c.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= s) lo = m; else hi = m; } const u = (s - c[lo]) / (c[hi] - c[lo] || 1); return { x: p.pts[lo][0] + (p.pts[hi][0] - p.pts[lo][0]) * u, y: p.pts[lo][1] + (p.pts[hi][1] - p.pts[lo][1]) * u, a: ang(p, lo), i: lo }; }
  const ang = (p, i) => { i = clamp(i, 0, p.pts.length - 2); return Math.atan2(p.pts[i + 1][1] - p.pts[i][1], p.pts[i + 1][0] - p.pts[i][0]); };
  function smooth(pts, rad) {     // zaokrąglone zakręty w powietrzu
    if (pts.length < 3) return pts; const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1]; const d1 = hyp(b[0] - a[0], b[1] - a[1]), d2 = hyp(c[0] - b[0], c[1] - b[1]); if (d1 < 1 || d2 < 1) continue; const u = [(b[0] - a[0]) / d1, (b[1] - a[1]) / d1], w = [(c[0] - b[0]) / d2, (c[1] - b[1]) / d2]; const t = Math.acos(clamp(u[0] * w[0] + u[1] * w[1], -1, 1)); if (t < 0.03) { out.push(b); continue; } const T = Math.min(rad * Math.tan(t / 2), d1 * .48, d2 * .48); const n = Math.max(3, Math.ceil(t / 0.12)); const p0 = [b[0] - u[0] * T, b[1] - u[1] * T], p1 = [b[0] + w[0] * T, b[1] + w[1] * T]; for (let k = 0; k <= n; k++) { const q = k / n, r = 1 - q; out.push([r * r * p0[0] + 2 * r * q * b[0] + q * q * p1[0], r * r * p0[1] + 2 * r * q * b[1] + q * q * p1[1]]); } }
    out.push(pts[pts.length - 1]); return out;
  }

  class Sim {
    constructor(o) {
      this.o = Object.assign({ pos: 'GND', start: 7 * 60 + 25, wx: 'real', wxRate: 2, traffic: 1, err: 0, events: true, seed: (Math.random() * 1e9) | 0 }, o); this.rng = mulberry(this.o.seed); this.dow = +this.o.dow || 1 + Math.floor(this.rng() * 7); this.day = [0, 4, 5, 30, 31, 1, 2, 3][this.dow];
      this.t0 = this.t = ((this.o.start - 60 + 1440) % 1440) * 60; this.ac = []; this.q = []; this.log = []; this.alerts = []; this.ev = {}; this.ch = { GND: { busy: 0, last: -9, hold: 0 }, TWR: { busy: 0, last: -9, hold: 0 } }; this.user = { ptt: false };
      this.score = { dep: 0, arr: 0, ga: 0, inc: 0, rbErr: 0, rbCatch: 0, delay: 0, calls: 0, replied: 0, wait: 0 }; this.sub = 0; this.nid = 1; this.lastLand = -1e9; this.lastDep = null; this.dur = null;
      this.wx = new WX.Weather(this.o.wx, this.rng, this.o.wxRate); this.metar = this.wx.metar(Math.floor(this.t / 1800) * 1800, this.day); this.nextMet = (Math.floor(this.t / 1800) + 1) * 1800; this.metHist = [this.metar];
      this.rwy = this.wx.best(); this.setAtis({ letter: String.fromCharCode(65 + Math.floor(this.t / 1800) % 26), rwy: this.rwy, silent: true }); this.buildSchedule(); this.populate();
    }
    on(e, f) { (this.ev[e] = this.ev[e] || []).push(f); return this; }
    emit(e, d) { (this.ev[e] || []).forEach(f => f(d)); }
    has(pos) { return this.o.pos === 'BOTH' || this.o.pos === pos; }
    gf() { return this.o.pos === 'BOTH' ? 'TWR' : 'GND'; }                                       // częstotliwość ruchu naziemnego
    mine(f) { return this.o.pos === 'BOTH' ? f === 'TWR' || f === 'GND' : f === this.o.pos; }
    local(t) { t = (t === undefined ? this.t : t) + 3600; t = ((t % 86400) + 86400) % 86400; return pad(Math.floor(t / 3600)) + ':' + pad(Math.floor(t / 60) % 60); }
    utc(s) { const t = ((this.t % 86400) + 86400) % 86400; return pad(Math.floor(t / 3600)) + ':' + pad(Math.floor(t / 60) % 60) + (s ? ':' + pad(Math.floor(t) % 60) : ''); }
    get(id) { return this.ac.find(a => a.id === id); }
    byCs(cs) { return this.ac.find(a => a.cs === cs); }

    /* ---------- ATIS ---------- */
    setAtis(o) {
      const p = this.atis || {}; const M = this.metar; const rwy = o.rwy || p.rwy || this.rwy; const app = o.app || (rwy === '29' ? (p.rwy === '29' && p.app) || 'ILS' : 'RNP'); const letter = o.letter || String.fromCharCode(65 + (p.letter ? (p.letter.charCodeAt(0) - 64) % 26 : 0));
      const n = { letter, rwy, app: rwy === '11' && app === 'ILS' ? 'RNP' : app, tl: o.tl || WX.tl(M.q), lvp: o.lvp !== undefined ? o.lvp : this.wx.lvp(), deice: o.deice !== undefined ? o.deice : this.wx.icing(), birds: !!(o.birds !== undefined ? o.birds : p.birds), wshear: !!(o.wshear !== undefined ? o.wshear : p.wshear), M, gnd: this.o.pos !== 'BOTH', t: this.t };
      Object.assign(n, WX.atis(n)); this.atis = n; const chg = rwy !== this.rwy; this.rwy = rwy; if (!o.silent) { this.logit('ATIS', 'Na antenie informacja ' + letter + ': pas ' + rwy + ', ' + n.app + ', QNH ' + M.q, 'sys'); this.emit('atis', n); if (chg) this.changeRunway(); } return n;
    }
    atisStale() { return this.atis.M !== this.metar; }
    changeRunway() {
      for (const a of this.ac) {
        if (a.dir === 'A' && a.st === 'INB' && a.dtg > 16 * NM) { a.rwy = this.rwy; const p = this.arrPath(a, this.rwy); const here = [a.x, a.y]; let bi = 0, bd = 1e12; p.pts.forEach((q, i) => { const d = hyp(q[0] - here[0], q[1] - here[1]); const rem = p.len - p.cum[i]; if (rem > 17 * NM && d + rem * .15 < bd) { bd = d + rem * .15; bi = i; } }); a.path = mkPath(smooth([here, ...p.pts.slice(bi)], 2600)); a.s = 0; a.star = A.STAR[this.rwy][F.CITY[a.city][5]][0]; }
        if (a.dir === 'D' && ['GATE', 'CLRREQ'].includes(a.st)) { a.rwy = this.rwy; this.planSid(a); } else if (a.dir === 'D' && ['CLRD', 'PUSHREQ', 'PUSH', 'STARTED', 'TAXIREQ'].includes(a.st)) { a.rwy = this.rwy; this.planSid(a); a.newRwy = true; }
      } this.logit('SYS', 'Zmiana pasa w użyciu na ' + this.rwy + '. Samoloty w podejściu bliżej niż 16 NM kończą na starym pasie.', 'sys');
    }
    planSid(a) { if (a.vfr) return; const s = A.SID[a.rwy][F.CITY[a.city][4]]; a.sid = s[0]; a.sidPts = s[1]; }

    /* ---------- rozkład ---------- */
    buildSchedule() {
      // co dyżur inny dzień tygodnia, inny zestaw lotów i inne opóźnienia; godziny i numery z tablicy lotniska
      const S = this.o.start, k = this.o.traffic || 1, r = this.rng; const late = f => { const x = r(); return f.dir === 'A' ? (x < .1 ? 12 + r() * 25 : x < .3 ? -12 + r() * 6 : -6 + r() * 13) : x < .08 ? 10 + r() * 22 : r() * 5; };
      const mk = f => { const lt = late(f); let d = f.sched - S + lt; if (d < -12) d += 1440; return Object.assign({}, f, { min: d / k, lt }); };
      this.plan = F.makeDay(this.dow, r).map(mk).sort((a, b) => a.min - b.min);
      // przylot -> odlot tym samym samolotem: najpierw powrót w to samo miejsce, potem kolejna rotacja samolotu z bazy w Gdańsku
      const deps = this.plan.filter(f => f.dir === 'D'); const link = (a, d) => { d.from = a.cs; a.to = d.cs; d.type = a.type; if (d.crew.includes(a.voice)) d.voice = a.voice; };
      for (const same of [true, false]) for (const a of this.plan) { if (a.dir !== 'A' || a.to || (!same && !/RYR|WZZ|LOT|ENT/.test(a.al))) continue; const d = deps.find(d => !d.from && d.al === a.al && (!same || d.city === a.city) && d.min - a.min > (same ? 18 : 26) / k && d.min - a.min < (same ? 95 : 75) / k); if (d) link(a, d); }
    }
    populate() { this.spawnTick(true); const mine = this.ac.filter(a => a.dir === 'D').sort((a, b) => a.eobt - b.eobt); let n = 0; for (const a of mine) { const c = a.eobt - 620 - this.rng() * 120; a.callAt = c < this.t + 15 ? this.t + 9 + (n++) * 42 : c; } if (mine.length && this.has('GND') && Math.min(...mine.map(a => a.callAt)) > this.t + 20) mine[0].callAt = this.t + 9; }
    spawnTick(init) {
      for (const f of this.plan) {
        if (f.done) continue; const T = this.t0 + f.min * 60;
        if (f.dir === 'D') { if (f.from && !(init && f.min < 22) && this.plan.some(p => p.cs === f.from && p.min > -12 && !p.gone)) { if (T - this.t < -3600) f.done = true; continue; } if (T - this.t < 3000) { f.done = true; this.newDep(f, Math.max(T, this.t + (init ? 90 : 700))); } }
        else { const land = Math.max(T - 330, this.lastLand + this.gap()); if (land - this.t < 760) { if (init && land - this.t < 40) { f.done = f.gone = true; continue; } f.done = true; this.lastLand = land; this.newArr(f, land); } }
      }
    }
    gap() { return (this.o.traffic >= 3 ? 165 : this.o.traffic >= 2 ? 175 : 190) + Math.round((1 - this.wx.cur.mu) * 70); }
    /* wolne stanowisko w kolejności, w jakiej linia zwykle ich używa; gdy wszystkie zajęte – dowolne wolne */
    freeStand(f, forId) {
      const used = {}; for (const a of this.ac) if (a.stand && a.id !== forId && this.occupies(a)) used[a.stand] = 1; if (!f.pref) f.pref = F.stands(f, this.rng); for (const s of f.pref) if (A.STANDS[s] && !used[s]) return s;
      for (const [a, b] of [[20, 28], [40, 45], [30, 38], [8, 11]]) for (let i = a; i <= b; i++) { const s = String(i); if (A.STANDS[s] && !used[s] && !['31', '34', '37'].includes(s)) return s; } return null;
    }
    /* stanowisko jest zajęte, dopóki samolot faktycznie się od niego nie oddali */
    occupies(a) { if (a.st === 'GONE') return false; if (a.dir === 'A' || ['GATE', 'CLRREQ', 'CLRD', 'PUSHREQ', 'ONSTAND'].includes(a.st)) return true; if (!this.ground(a)) return false; const p = A.STANDS[a.stand].p; return hyp(a.x - p[0], a.y - p[1]) < 125; }
    base(f) {
      const T = F.TYPES[f.type]; return { id: this.nid++, cs: f.cs, al: f.al, num: f.num, flt: f.flt || null, city: f.city, type: f.type, T, voice: f.voice, dir: f.dir, x: 0, y: 0, a: 0, v: 0, alt: 0, f: null, sq: null, info: null, wait: null, waitAt: 0, nag: 0, said: null, lastKeys: null, sig: 0.7 + this.rng() * 0.3, trail: [], hist: [] };
    }
    newDep(f, eobt, reuse) {
      const st = reuse ? reuse.stand : this.freeStand(f); if (!st) { f.done = false; f.min += 5; return; } const a = Object.assign(reuse || this.base(f), { us: null, cs: f.cs, num: f.num, flt: f.flt || null, al: f.al, city: f.city, dir: 'D', st: 'GATE', stand: st, eobt, eobt0: eobt, rwy: this.rwy, wait: null, clr: false, newRwy: false, sq: null, sqAs: null, noSq: false, info: null, offT: 0, deDone: false, deice: false, rdySaid: false, twrIn: false, askApp: false, badRb: null, stby: false, holdN: null, leftStand: false, plan: f, voice: f.voice });
      a.sqk = String([1, 2, 4, 5, 6][Math.floor(this.rng() * 5)]) + [0, 0, 0].map(() => Math.floor(this.rng() * 8)).join(''); const far = { WAW: 210, KRK: 230, CPH: 260, HAM: 280, GOT: 270, BLL: 300, TRF: 340, ARN: 320, POP: 240, TAT: 250 }; a.rfl = far[f.city] || (['STN', 'LTN', 'DUB', 'BRS', 'MAN', 'LPL', 'LBA', 'EDI', 'ABZ', 'KEF', 'AGP', 'OPO', 'BCN', 'HRG', 'RMF', 'PMO', 'CTA', 'FCO', 'MAD', 'AGA', 'ALC', 'TRN', 'TFS', 'SSH', 'MLA', 'NAP', 'PFO', 'ATH', 'MBA', 'ZNZ'].includes(f.city) ? 360 + 10 * Math.floor(this.rng() * 3) : 340); a.rfl = G.FPL.level(f.city, f.type, 'D', f.cs); a.fpl = G.FPL.make(this, a); a.pob = a.fpl.pob; while (this.sqBad(a, a.sqk)) a.sqk = nextSq(a.sqk);
      this.planSid(a); const S = A.STANDS[st]; if (!reuse) { const nose = S.pr && this.rng() < .75 ? 'p' : 'S'; a.nd = nose + st; const p = nose === 'p' ? S.pr : S.p; this.place(a, p[0], p[1], nose === 'p' ? -Math.PI / 2 : S.ang * R); this.ac.push(a); } a.callAt = Math.max(this.t + 20, eobt - 620 - this.rng() * 150); a.f = this.gf(); a.slot = this.o.events && this.rng() < .12 ? eobt + 900 : null; this.emit('ac', a); return a;
    }
    newArr(f, land) {
      const a = this.base(f); a.rwy = this.rwy; a.st = 'INB'; a.f = 'APP'; a.eta = land; a.sta = this.t0 + f.min * 60; a.star = A.STAR[a.rwy][F.CITY[f.city][5]][0]; a.stand = this.freeStand(f, a.id); a.plan = f; a.sq = String(2 + Math.floor(this.rng() * 5)) + [0, 0, 0].map(() => Math.floor(this.rng() * 8)).join(''); a.info = this.rng() < .85 ? this.atis.letter : String.fromCharCode(65 + (this.atis.letter.charCodeAt(0) - 65 + 25) % 26);
      a.path = this.arrPath(a, a.rwy); const need = land - this.t; let d = 2 * NM; while (d < a.path.len - 100 && this.ttg(a, d) < need) d += 200; a.s = a.path.len - d; a.dtg = d; this.airPos(a); if (this.o.events) { const r = this.rng(); if (r < .02) a.evt = 'medical'; else if (r < .028) a.evt = 'hydr'; } while (this.sqBad(a, a.sq)) a.sq = nextSq(a.sq); a.sqAs = a.sq; a.rfl = G.FPL.level(f.city, f.type, 'A', f.cs); a.fpl = G.FPL.make(this, a); a.pob = a.fpl.pob; this.ac.push(a); this.emit('ac', a); return a;
    }
    arrPath(a, rwy) { const nm = A.STAR[rwy][F.CITY[a.city][5]][1].split(' ').map(n => A.FIX[n]); const thr = rwy === '29' ? [2799, 0] : [0, 0]; const pts = nm.concat([thr]); let L = A.plen(pts); if (L < 48 * NM) { const p = pts[0], q = pts[1], d = hyp(p[0] - q[0], p[1] - q[1]), k = (48 * NM - L) / d; pts.unshift([p[0] + (p[0] - q[0]) * k, p[1] + (p[1] - q[1]) * k]); } return mkPath(smooth(pts, 2700)); }
    vapp(a) { return a.T[5] + clamp((this.wx.cur.gst || this.wx.cur.spd) * .15, 0, 6); }
    gspd(a, d) { if (a.vfr) return Math.max(45, 64 - this.wx.comp(a.rwy).head * .5); const n = d / NM; let v = GSP(n); const va = this.vapp(a); if (!v) v = n > 3 ? va + (160 - va) * (n - 3) / 1.3 : va; const h = this.wx.comp(a.rwy).head; return Math.max(60, (n > 5.5 ? v * (a.spK || 1) : v) - h * (n < 12 ? .85 : .3)); }
    spacing() { const q = this.ac.filter(a => a.dir === 'A' && !a.ga && ['INB', 'FINAL'].includes(a.st)).map(a => ({ a, t: this.ttg(a, a.dtg) })).sort((x, y) => x.t - y.t); const need = this.gap() - 12; q.forEach((x, i) => { const p = q[i - 1]; x.a.spK = p && x.t - p.t < need && x.a.dtg > 5.5 * NM ? clamp(1 - (need - (x.t - p.t)) / 260, .8, 1) : 1; }); }
    ttg(a, d) { let t = 0, x = Math.max(0, d); while (x > 0) { const st = Math.min(400, x); t += st / (this.gspd(a, x - st / 2) * KT); x -= st; } return t; }
    gsAlt(rwy, d) { return A.thrElev[rwy] + 50 + d / .3048 * Math.tan(A.gsDeg[rwy] * R); }
    altAt(rwy, d) { const g = this.gsAlt(rwy, d); if (g < 5000) return g; const n = d / NM; return n < 28 ? 5000 : Math.min(12000, 5000 + (n - 28) * 330); }
    airPos(a) { const p = at(a.path, a.s); a.x = p.x; a.y = p.y; a.a = turn(a.a, p.a, a.st === 'INB' && !a.trail.length ? 9 : .25); a.dtg = a.path.len - a.s; if (a.dir === 'A' && !a.ga) a.alt = this.altAt(a.rwy, a.dtg); }
    place(a, x, y, an) { a.x = x; a.y = y; a.a = an; a.rx = x - a.T[2] * Math.cos(an); a.ry = y - a.T[2] * Math.sin(an); }

    /* ---------- kody transpondera ----------
       sqk = wolny kod z puli, który proponuje system; sqAs = kod nadany przez kontrolera; sq = kod, który pilot naprawdę ustawił */
    sqUser(code, but) { return code ? this.ac.find(b => b !== but && !['GONE', 'DEPD'].includes(b.st) && (b.sqAs || b.sqk || b.sq) === code) : null; }
    freeSq(a) { for (let i = 0; i < 80; i++) { const c = String(1 + Math.floor(Math.random() * 6)) + [0, 0, 0].map(() => Math.floor(Math.random() * 8)).join(''); if (c !== '1000' && c !== (a && a.sqAs) && c !== (a && a.sqk) && !this.sqBad(a, c)) return c; } return null; }
    /* dlaczego kodu nie można nadać; null = można */
    sqBad(a, c) {
      if (!/^[0-7]{4}$/.test(c)) return 'Kod ma cztery cyfry, każda od 0 do 7.'; const em = { 7500: 'porwanie', 7600: 'utrata łączności', 7700: 'sytuacja awaryjna' }[c]; if (em) return c + ' to kod alarmowy (' + em + '). Wybierz inny.'; if (c === '7000' && a && !a.vfr) return '7000 to ogólny kod lotów VFR. Wybierz inny.'; if (c === '0000' || c === '2000') return 'Kodu ' + c + ' się nie nadaje. Wybierz inny.';
      const b = c === '7000' || c === '1000' ? null : this.sqUser(c, a); return b ? 'Kod ' + c + ' ma już ' + b.cs + '. Wybierz inny.' : null;
    }
    /* kontroler nadaje kod w systemie: widać go od razu, pilot pozna go z radia. Bez kodu w wywołaniu system bierze wolny z puli */
    setSq(a, code) { code = code || a.sqAs || (this.sqBad(a, a.sqk) ? this.freeSq(a) : a.sqk) || this.freeSq(a); const e = this.sqBad(a, code); if (e) return { err: e }; a.sqAs = a.sqk = code; this.emit('squawk', a); return { code }; }
    /* kod usłyszany od kontrolera: gdy zgubiła się jedna cyfra albo przybyła, a reszta zgadza się z kodem z systemu, liczy się kod z systemu */
    hearSq(a, t) { t = String(t || '').replace(/\D/g, ''); if (/^[0-7]{4}$/.test(t)) return t; const k = a.sqAs || a.sqk; return k && t.length > 2 && t.length !== 4 && PARSER.util.lev(t, k) === 1 ? k : null; }
    /* pilot ustawia usłyszany kod. Gdy miał aktualny kod albo żaden nie był nadany, nowy trafia też do systemu */
    takeSq(a, c) { if (!a.sqAs || a.sq === a.sqAs) { a.sqAs = a.sqk = c; const b = c !== '7000' && c !== '1000' && this.sqUser(c, a); if (b) this.logit('SYS', 'Kod ' + c + ' mają teraz dwa samoloty: ' + a.cs + ' i ' + b.cs + '. Nadaj jednemu z nich inny.', 'sys', a); } a.sq = c; a.noSq = false; this.emit('squawk', a); }

    /* ---------- radio ---------- */
    logit(who, text, kind, a) { const e = { t: this.t, who, text, kind, cs: a && a.cs, id: a && a.id }; this.log.push(e); if (this.log.length > 400) this.log.shift(); this.emit('log', e); return e; }
    st(a, base) { const h = Math.floor(((this.t + 3600) % 86400) / 3600); const g = h < 12 && h >= 4 ? '_m' : h < 18 ? '_a' : '_e'; const k = a.f === 'GND' ? 'gnd' : 'twr'; return k + (base ? '' : this.rng() < .2 ? '_h' : g); }
    say(a, keys, o) { o = o || {}; if (!this.mine(a.f)) { if (o.cb) o.cb(); return; } this.q.push(Object.assign({ a, keys, f: a.f, at: this.t + (o.delay === undefined ? .5 + this.rng() * .7 : o.delay), prio: o.prio || 1, exp: o.exp }, o)); }
    radio(dt) {
      for (const f of ['GND', 'TWR']) {
        const c = this.ch[f]; if (c.cur && this.t >= c.busy) { const x = c.cur; c.cur = null; c.last = this.t; if (x.exp) c.hold = this.t + 6.5; if (x.cb) x.cb(); this.emit('txend', { a: x.a, f }); } if (c.cur || this.user.ptt || this.t < c.last + .45) continue;
        let bi = -1; for (let i = 0; i < this.q.length; i++) { const x = this.q[i]; if (x.f !== f || x.at > this.t) continue; if (x.a.st === 'GONE') { this.q.splice(i--, 1); continue; } if (x.prio < 5 && this.t < c.hold) continue; if (x.prio < 5 && x.a.f !== f) { this.q.splice(i--, 1); continue; } if (bi < 0 || x.prio > this.q[bi].prio) bi = i; }
        if (bi < 0) continue; const x = this.q.splice(bi, 1)[0]; let keys = typeof x.keys === 'function' ? x.keys() : x.keys; if (!x.raw && (!keys || !keys.length)) { if (x.cb) x.cb(); continue; } if (!x.raw) { x.a.lastKeys = keys; x.a.txn = (x.a.txn || 0) + 1; keys = this.human(x.a, keys, x); } const text = x.raw || P.text(keys, x.a.voice); const d = this.dur ? this.dur(keys, x.a, x.raw) : 1 + text.length * .062; c.cur = x; c.busy = this.t + d; x.a.said = text; if (x.wait) { if (x.a.wait !== x.wait) { x.a.wait = x.wait; x.a.waitAt = this.t; x.a.nag = 0; x.a.stby = false; } this.score.calls++; } const e = this.logit(x.a.cs, text, 'rx', x.a); this.emit('tx', { a: x.a, keys, text, raw: x.raw, f, dur: d, entry: e });
      }
    }
    /* Pilot jest człowiekiem: czasem szuka słowa, robi przerwę, zaczyna zdanie od nowa albo pomyli literę ATIS i od razu się poprawi.
       Na ekranie widać dokładnie to, co słychać. o.human: 0 = nigdy, 1 = czasem, 2 = często. */
    human(a, keys, x) {
      const lv = this.o.human === undefined ? 1 : +this.o.human, n = keys.length, r = () => this.hr(); if (!lv || n < 2) return keys; const long = n > 5 ? 1.35 : 1; if (r() > (lv > 1 ? .4 : .11) * long) return keys;
      const DATA = /^(?:st:|info:|rc:|ct:|sid:|sq$|rw\d|via$|ft:|mi:|ty:|hdg|qnh|req|ready|taxi_|est_|hp$|v_(?:st:|info:|mi:|alt:|h$|z:|req|rdy|drog|dopo|dost|pas|sq|q:|prz|zg:|wyl:|owl:|[zp](?:fs|tg|low)|C1|P2|DA|dw|max|min|kon|pelne|nisk|pt:|nad:))/, num = k => /^(?:df?|p|tw|l):/.test(k || ''), CS = /^(?:csf?|v[cst]):/; const at = []; for (let i = 1; i < n; i++) if (DATA.test(keys[i]) && !num(keys[i])) at.push(i);
      const ins = (i, ...k) => keys.slice(0, i).concat(k, keys.slice(i)), one = l => l[Math.floor(r() * l.length)], vf = !!a.vfr; const u = lv > 1 ? r() : (v => v < .8 ? v * .55 : .86 + (v - .8) * .7)(r()), um = () => one(vf ? ['h:uh', 'h:uh', 'h:um'] : ['h:uh', 'h:uh', 'h:um']);
      if (u < .44 && at.length) { const i = one(at); return r() < .3 ? ins(i, um(), 'h:-') : ins(i, um()); }
      if (u < .58 && at.length) return ins(one(at), 'h:-');
      if (lv > 1 && u < .86) { /* zaczyna jeszcze raz: tylko przy ustawieniu „często” */ const c = []; for (let i = 0; i < n; i++) { const t = P.P[keys[i]]; if (t && t[1].length > 11 && !num(keys[i]) && !CS.test(keys[i])) c.push(i); } if (c.length) { const i = r() < .5 ? c[0] : one(c); return r() < .35 ? ins(i, 'c:' + keys[i], um()) : ins(i, 'c:' + keys[i]); } }
      if (u < .92 && x && x.exp) { /* zła litera ATIS i poprawka */ const i = keys.findIndex(k => /^(?:v_)?info:/.test(k)); if (i > 0) { const pre = keys[i].slice(0, -1), L = keys[i].slice(-1), bad = String.fromCharCode(65 + (L.charCodeAt(0) - 65 + 25) % 26); return ins(i, pre + bad, 'h:corr'); } }
      return CS.test(keys[1] || '') && n > 3 ? ins(2, um()) : at.length ? ins(one(at), um()) : keys;
    }
    /* osobny generator, żeby zawahania nie zmieniały przebiegu ruchu */
    hr() { this.hs = ((this.hs || 7919 + this.o.seed % 1e6) * 48271 + 11) % 2147483647; return this.hs / 2147483647; }
    sayText(a, raw) { const f = a.f || a.lastF; if (!f || !this.mine(f)) return; this.q.push({ a, raw, keys: null, f, at: this.t + .4, prio: 9 }); a.nagT = this.t; }
    call(a, keys, wait, o) { this.say(a, keys, Object.assign({ wait, exp: true, prio: 1 }, o)); a.wait = wait; a.waitAt = this.t; a.nag = 0; }
    waiting() { return this.ac.filter(a => a.wait && this.mine(a.f)).sort((x, y) => !!x.stby - !!y.stby || x.waitAt - y.waitAt); }
    idle(f) { const c = this.ch[f]; return !c.cur && !this.q.some(x => x.f === f && x.at <= this.t + 1.5) && this.t > c.hold; }

    /* ---------- krok ---------- */
    step(dt) {
      this.t += dt; this.sub += dt; this.wxAcc = (this.wxAcc || 0) + dt; if (this.wxAcc >= 2) { this.wx.tick(this.wxAcc); this.wxAcc = 0; }
      if (this.t >= this.nextMet) { this.newMetar(false); this.nextMet += 1800; } else if (this.t - (this.lastMet || this.t0) > 600 && this.wx.needSpeci(this.metar)) this.newMetar(true);
      this.radio(dt); for (const a of this.ac) this.move(a, dt); this.slow = (this.slow || 0) + dt; if (this.slow >= 1) { this.slow = 0; this.brain(); this.spawnTick(); this.vfrTick(); this.crossWatch(); this.spacing(); this.runwayWatch(); if (this.o.pos === 'GND' && this.atisStale() && this.t - (this.lastMet || this.t0) > 240) { this.logit('SYS', 'Wieża (AI) aktualizuje ATIS.', 'sys'); this.setAtis({ rwy: this.wx.best() }); } if (!this.has('GND')) this.aiGnd(); if (!this.has('TWR')) this.aiTwr(); this.ac = this.ac.filter(a => a.st !== 'GONE'); }
    }
    newMetar(sp) { const o = this.metar; this.metar = this.wx.metar(this.t, 1 + (this.day - 1 + Math.floor(this.t / 86400)) % 31, sp); this.lastMet = this.t; this.metHist.push(this.metar); if (this.metHist.length > 24) this.metHist.shift(); this.logit('METEO', this.metar.txt, 'wx'); this.emit('metar', { M: this.metar, old: o }); if (this.o.autoAtis) this.setAtis({ rwy: this.wx.best() }); }

    /* ---------- ruch ---------- */
    move(a, dt) {
      const s = a.st; if (s === 'GATE' || s === 'CLRREQ' || s === 'CLRD' || s === 'PUSHREQ' || s === 'ONSTAND' || s === 'GONE') return;
      if (a.vfr && (s === 'VFR' || s === 'FINAL')) return this.vfrFly(a, dt); if (s === 'AIRB' || s === 'DEPD' || a.ga) return this.flyOut(a, dt); if (s === 'INB' || s === 'FINAL') return this.fly(a, dt); if (s === 'TKOF') return this.takeoff(a, dt); if (s === 'PUSH') return this.pushing(a, dt); if (s === 'FLARE') return this.flare(a, dt); this.taxi(a, dt);
    }
    fly(a, dt) { const v = this.gspd(a, a.dtg) * KT; a.v = v; a.s += v * dt; this.airPos(a); if (a.st === 'FINAL' || a.dtg < 12 * NM) this.finalChecks(a); if (a.st !== 'GONE' && !a.ga && a.dtg <= 1) { a.st = 'FLARE'; a.r = 0; a.v = v; a.td = 330 + this.rng() * 150; a.alt = A.thrElev[a.rwy] + 50; } }
    flare(a, dt) { a.r += a.v * dt; a.v = Math.max(a.v - .5 * dt, a.vfr ? 26 : 45); const d = a.rwy === '29' ? -1 : 1, x0 = a.rwy === '29' ? 2799 : 0; a.x = x0 + d * a.r; a.y = 0; a.a = d < 0 ? Math.PI : 0; a.alt = A.thrElev[a.rwy] + 50 * Math.max(0, 1 - a.r / a.td); if (a.r >= a.td) this.touchdown(a); }
    touchdown(a) {
      if (a.vfr && this.vfrTouch(a)) return;
      const mu = this.wx.cur.mu, amax = 2.3 * mu, d = a.rwy === '29' ? -1 : 1; const goals = this.goals(a.stand); let pick = null; const ex = A.EXITS[a.rwy].map(X => { const rx = a.rwy === '29' ? 2799 - X.at : X.at; return { X, rx, dec: rx > a.r + 60 ? (a.v * a.v - X.v * X.v) / (2 * (rx - a.r)) : 99 }; });
      if (a.exitPref) pick = ex.find(e => e.X.n === a.exitPref && e.dec <= amax * 1.15); if (a.exitPref && !pick) this.say(a, ['cs:' + a.cs, 'un_exit'], { prio: 6 }); if (!pick) { const ok = ex.filter(e => e.dec <= amax * .97); pick = ok.find(e => !this.exitBusy(a, e.X.n)) || ok[0] || ex[ex.length - 1]; }
      const E = A.exitPath(a.rwy, pick.X.n, goals, a.pend ? (a.pend.via || []).filter(x => x !== pick.X.n) : []); const pts = [[a.x, 0]].concat(E.path.pts); const L0 = Math.abs(a.x - E.path.pts[0][0]); a.path = mkPath(pts, [{ name: 'RWY', a: 0, b: L0 }].concat(E.path.segs.map(g => ({ name: g.name, a: g.a + L0, b: g.b + L0 })))); a.s = 0; a.st = 'ROLL'; a.alt = A.thrElev[a.rwy]; a.exit = pick.X.n; a.exitAt = L0; a.exitV = pick.X.v; a.dec = Math.max(1.3 * mu, pick.dec * 1.04); a.holdAt = E.hold + L0; a.lim = a.holdAt + a.T[2] + 27; a.rx = a.x - d * a.T[2]; a.ry = 0; a.goal = null; this.score.arr++; a.landT = this.t; this.emit('land', a);
      if (this.wx.cur.surf !== 'dry' && this.rng() < .3) a.ba = this.wx.cur.surf === 'wet' ? 'ba_good' : this.wx.cur.cc <= 2 ? 'ba_poor' : 'ba_med';
    }
    exitBusy(a, n) { const e = A.edges.filter(e => e.name === n); return this.ac.some(b => b !== a && this.ground(b) && !['GATE', 'CLRREQ', 'CLRD', 'PUSHREQ', 'ONSTAND'].includes(b.st) && !(b.st === 'TAXIIN' && b.v > 5) && Math.abs(b.y) > 30 && Math.abs(b.y) < 176 && e.some(k => k.pts.some(p => hyp(p[0] - b.x, p[1] - b.y) < 40))); }
    goals(st) { const S = A.STANDS[st]; if (!S) return []; const g = [['S' + st, S.ang * R]]; if (S.pr) g.push(['p' + st, -Math.PI / 2]); return g; }
    /* ruch po ziemi wzdłuż a.path do granicy a.lim */
    taxi(a, dt) {
      const p = a.path; if (!p) { a.v = 0; return; } if (a.towD > 0) return this.towing(a, dt); let lim = Math.min(p.len, a.lim === undefined || a.lim === null ? p.len : a.lim); const roll = a.st === 'ROLL'; const wet = this.wx.cur.mu; if (a.hold && !roll) lim = Math.min(lim, a.s + a.v * a.v / 2.2 + .1); const blk = roll && a.v > 24 ? null : this.blockAhead(a); a.blk = blk ? blk.id : null; if (blk) lim = Math.min(lim, blk.s);
      let vmax = roll ? (a.back ? 13 : 90) : (a.exp ? 13 : 9.8) * (wet < .8 ? .75 : 1); const i0 = at(p, a.s).i; const dec = roll ? a.dec : 1.1;
      if (!roll) { const seg = p.segs.find(g => a.s >= g.a && a.s < g.b); if (seg && (seg.name === 'M' || seg.name === 'L' || seg.name === 'R' || seg.name === 'N')) vmax = Math.min(vmax, 7.2); else if (seg && (seg.name === 'ST' || seg.name === 'DI')) vmax = Math.min(vmax, 3.8); }
      for (let i = i0; i < p.pts.length && p.cum[i] - a.s < 260; i++) if (p.v[i] < 40 && !(roll && p.cum[i] < a.exitAt + 5)) { const d = Math.max(0, p.cum[i] - a.s); vmax = Math.min(vmax, Math.sqrt(p.v[i] * p.v[i] + 2 * .7 * d)); }
      if (roll) { const d = a.exitAt - a.s; if (d > 0) vmax = Math.sqrt(a.exitV * a.exitV + 2 * a.dec * d); else vmax = Math.min(vmax, Math.max(6, Math.sqrt(36 + 2 * 1.3 * Math.max(0, a.lim - 25 - a.s)))); }
      const dl = Math.max(0, lim - a.s); if (a.vfr) vmax = Math.min(vmax, roll ? Math.max(20, a.v - 1.2 * dt) : 8); vmax = Math.min(vmax, Math.sqrt(2 * dec * .8 * dl)); if (dl < .4) vmax = 0; if (a.v < vmax) a.v = Math.min(vmax, a.v + .55 * dt); else a.v = Math.max(vmax, a.v - Math.max(dec * 1.25, 1.2) * dt); a.s = Math.min(a.s + a.v * dt, lim); const q = at(p, a.s); this.steer(a, q.x, q.y);
      if (roll && a.s > a.holdAt + a.T[2] + 22) this.vacated(a); if (a.st === 'LINEUP' && a.s >= p.len - 1) { a.st = 'LINED'; a.v = 0; a.linedAt = this.t; if (a.backT) this.backOff(a, a.backT === 1 ? null : a.backT); } if (a.st === 'TAXI' && a.dir === 'D' && a.limKind === 'hold' && a.s >= a.lim - 1.5 && a.v < .3) this.atHold(a);
      if (a.st === 'TAXIIN' && a.s >= p.len - .6) this.parked(a); if (a.st === 'TAXI' && a.dgoal === 'deice' && a.s >= p.len - .6) { a.st = 'DEICE'; a.v = 0; a.deT = this.t + 210 + this.rng() * 90; a.deStand = a.dst; } if (a.st === 'TAXI' && a.dgoal === 'return' && a.s >= p.len - .6) { a.st = 'ONSTAND'; a.v = 0; a.parkT = this.t; a.leftStand = false; }
    }
    steer(a, x, y) { a.x = x; a.y = y; if (a.rx === undefined) { a.rx = x - a.T[2]; a.ry = y; } const dx = x - a.rx, dy = y - a.ry, d = hyp(dx, dy) || 1, w = a.T[2]; a.rx = x - dx / d * w; a.ry = y - dy / d * w; a.a = Math.atan2(y - a.ry, x - a.rx); }
    center(a) { const l = a.T[1] * .42 - a.T[2] * .0; return [a.x - Math.cos(a.a) * l * .85, a.y - Math.sin(a.a) * l * .85]; }
    ground(a) { return !['INB', 'FINAL', 'AIRB', 'DEPD', 'GONE', 'FLARE', 'VFR'].includes(a.st) && !a.ga; }
    blockAhead(a) {     // najbliższa przeszkoda na trasie
      const p = a.path, look = 34 + a.v * a.v / 1.6 + 46; let best = null; const pushing = a.st === 'PUSH';
      for (const b of this.ac) {
        if (b === a || !this.ground(b) || b.st === 'TKOF' || b.st === 'ROLL' && b.v > 22) continue; const c = this.center(b); if (hyp(c[0] - a.x, c[1] - a.y) > look + 45) continue; const still = ['GATE', 'CLRREQ', 'CLRD', 'PUSHREQ', 'ONSTAND'].includes(b.st); const rad = still ? 27 : 33;
        for (let d = 8; d < look; d += 8) { const s = a.s + d; if (s > p.len) break; const q = at(p, s); const nose = hyp(q.x - b.x, q.y - b.y), mid = hyp(q.x - c[0], q.y - c[1]), tail = hyp(q.x - (2 * c[0] - b.x), q.y - (2 * c[1] - b.y)); if (Math.min(nose + 6, mid, tail + 6) < rad - 6) { if (b.blk === a.id && b.v < .2 && a.id < b.id && !headOn(a, b)) break; if (b.giveTo === a.id) { if (mid > 26) break; } const lim = Math.max(a.s, s - 26); if (!best || lim < best.s) best = { s: lim, id: b.id }; break; } }
      }
      if (a.giveTo) { const b = this.get(a.giveTo); const far = b ? hyp(b.x - a.x, b.y - a.y) : 1e9; if (!b || !this.ground(b) || far > 700 || this.t - a.giveT > 170 || (b.v < .2 && this.t - a.giveT > 45 && b.blk !== a.id)) { a.giveTo = null; } else { a.giveMin = Math.min(a.giveMin === undefined ? 1e9 : a.giveMin, far); const cr = this.crosses(a, b); if (cr === null) { if (a.autoGive || far > a.giveMin + 45) a.giveTo = null; } else { const l = Math.max(a.s, cr - 48); if (!best || l < best.s) best = { s: l, id: b.id }; } } }
      return best;
    }
    crosses(a, b) { if (!b.path || !a.path) return null; for (let d = 0; d < 320; d += 12) { const q = at(a.path, a.s + d); if (a.s + d > a.path.len) break; for (let e = 0; e < 320; e += 16) { if (b.s + e > b.path.len) break; const w = at(b.path, b.s + e); if (hyp(q.x - w.x, q.y - w.y) < 16) return a.s + d; } } return null; }
    pushing(a, dt) { const p = a.path; if (a.pushDelay > 0) { a.pushDelay -= dt; return; }
      if (a.spin) { const d = A.wrap(a.pushDir - a.a), k = 4 * R * dt; a.a = Math.abs(d) <= k ? a.pushDir : a.a + Math.sign(d || 1) * k; if (a.spinX !== null && a.spinX !== undefined) { const m = a.spinX - a.rx, q = 1.7 * dt; a.rx = Math.abs(m) <= q ? a.spinX : a.rx + Math.sign(m) * q; } a.x = a.rx + a.T[2] * Math.cos(a.a); a.y = a.ry + a.T[2] * Math.sin(a.a); if (a.a === a.pushDir && (a.spinX === null || a.spinX === undefined || a.rx === a.spinX)) { a.spin = false; a.spinX = null; a.st = 'STARTED'; a.readyT = this.t + 12; } return; } if (a.s < 3) for (const b of this.ac) { if (b === a || !this.ground(b) || b.v < .3) continue; for (let d = 30; d < p.len + 40; d += 14) { const q = at(p, Math.min(d, p.len)); if (hyp(q.x - b.x, q.y - b.y) < 62) return; } } const v = 1.55; const dl = p.len - a.s; a.v = Math.min(v, a.v + .25 * dt, Math.sqrt(.6 * dl) + .05); if (a.hold) a.v = 0; a.s += a.v * dt; const q = at(p, a.s); a.rx = q.x; a.ry = q.y; const dx = a.x - q.x, dy = a.y - q.y, d = hyp(dx, dy) || 1; a.x = q.x + dx / d * a.T[2]; a.y = q.y + dy / d * a.T[2]; a.a = Math.atan2(dy, dx); if (dl < .6) { a.st = 'STARTED'; a.path = null; a.s = 0; a.v = 0; a.readyT = this.t + 38 + this.rng() * 35; a.a = a.pushDir; a.x = a.rx + a.T[2] * Math.cos(a.a); a.y = a.ry + a.T[2] * Math.sin(a.a); } a.leftStand = a.s > 40; }
    takeoff(a, dt) {
      const d = a.rwy === '29' ? -1 : 1; if (a.path && a.s < a.path.len - 1) { a.lim = null; this.taxiRoll(a, dt); return; } if (a.spool > 0) { a.spool -= dt; return; } if (a.rej) { a.v = Math.max(0, a.v - 3 * dt); a.x += d * a.v * dt; a.rx = a.x - d * a.T[2]; if (a.v === 0) { a.rej = false; a.st = 'LINED'; a.linedAt = this.t; a.path = null; } return; }
      const vr = a.T[4] * KT; const h = this.wx.comp(a.rwy).head * KT; a.v += a.T[6] * (1 - .28 * a.v / vr) * dt; a.x += d * a.v * dt; a.y = 0; a.a = d < 0 ? Math.PI : 0; a.rx = a.x - d * a.T[2]; a.ry = 0; if (a.v >= vr - h * .7 && a.vfr) return this.vfrAirborne(a); if (a.v >= vr - h * .7) { a.st = 'AIRB'; a.alt = A.elev; a.vs = 0; a.airT = this.t; this.depPath(a); this.score.dep++; this.score.delay += Math.max(0, this.t - a.eobt0 - 780); this.lastDep = { t: this.t, id: a.id, w: a.T[3] }; this.emit('dep', a); }
    }
    taxiRoll(a, dt) { const p = a.path; let vm = 8; const i0 = at(p, a.s).i; for (let i = i0; i < p.pts.length && p.cum[i] - a.s < 120; i++) if (p.v[i] < 40) vm = Math.min(vm, Math.sqrt(p.v[i] * p.v[i] + 1.2 * Math.max(0, p.cum[i] - a.s))); a.v = a.v < vm ? Math.min(vm, a.v + .6 * dt) : Math.max(vm, a.v - 1.2 * dt); a.s = Math.min(p.len, a.s + a.v * dt); const q = at(p, a.s); this.steer(a, q.x, q.y); if (a.s >= p.len - 1) { a.path = null; a.spool = 0; } }
    depPath(a) { const d = a.rwy === '29' ? -1 : 1; const e = [a.rwy === '29' ? -2400 : 5200, 0]; a.path = mkPath(smooth([[a.x, 0], e].concat(a.sidPts.split(' ').map(n => A.FIX[n])), 2300)); a.s = 0; }
    flyOut(a, dt) {
      const ias = a.ga ? (a.alt < 1500 ? 160 : 200) : a.alt < 2000 ? 165 : a.alt < 5000 ? 210 : 250; const tgt = ias * KT * 1.03; a.v += clamp(tgt - a.v, -.6 * dt, .9 * dt); a.s += a.v * dt; const top = a.ga ? (a.altClr || 5000) : a.altClr && a.st === 'AIRB' ? a.altClr : 14000; const vs = a.alt < top ? (a.alt < 2000 ? 2300 : 2000) : 0; a.alt = Math.min(Math.max(top, a.alt), a.alt + vs / 60 * dt); const p = at(a.path, a.s); a.x = p.x; a.y = p.y; a.a = turn(a.a, p.a, .12 * dt * 10); a.dtg = a.path.len - a.s;
      if (a.vec && a.f !== 'TWR') { a.vec = false; if (a.ga && a.replan) a.replan(); else if (a.sidPts) { const L = a.sidPts.split(' ').map(n => A.FIX[n]); a.path = mkPath(smooth([[a.x, a.y], [a.x + Math.cos(a.a) * 1500, a.y + Math.sin(a.a) * 1500], L[L.length - 1]], 2300)); a.s = 0; } }
      if (a.ga) { if (a.dtg < 14 * NM && a.path.fin) { a.ga = false; a.st = 'INB'; a.clrLand = false; a.f = 'APP'; a.gaDone = true; a.called = false; } return; } if (a.s >= a.path.len - 50 || hyp(a.x, a.y) > 62 * NM / 1.7) a.st = 'GONE';
    }
    goAround(a, why) {
      if (a.ga || !['INB', 'FINAL', 'FLARE'].includes(a.st)) return false; const d = a.rwy === '29' ? -1 : 1; this.score.ga++; a.ga = true; a.st = 'FINAL'; a.clrLand = false; a.wait = null; a.vs = 0; const x0 = a.rwy === '29' ? 2799 : 0; const up = [x0 + d * 9 * NM, 0]; const dn = a.rwy === '29' ? ['GD909', 'GD908', 'GD907'] : ['GD809', 'GD808', 'GD807']; const thr = [x0, 0]; let base = 12; const others = this.ac.filter(b => b !== a && b.dir === 'A' && ['INB', 'FINAL'].includes(b.st) && !b.ga);
      const plan = () => { let path, T; for (base = 12; base < 30; base += 1.5) { const k = [x0 - d * base * NM, 0], off = A.FIX[dn[2]][1]; const bx = [x0 - d * (base + 1.5) * NM, off]; path = mkPath(smooth([[a.x, a.y]].concat(a.vecd ? [[a.x + Math.cos(a.a) * 1500, a.y + Math.sin(a.a) * 1500]] : [up, A.FIX[dn[0]]], [bx], [[x0 - d * (base + 1.5) * NM, off * .35]], [k], [thr]), 2500), null, { fin: true }); T = this.t + Math.max(0, path.len - 14 * NM) / (203 * KT) + this.ttg(a, 14 * NM); if (!others.some(b => Math.abs(this.t + this.ttg(b, b.dtg) - T) < this.gap() - 10)) break; }
      a.vecd = false; a.path = path; a.s = 0; a.eta = T; this.lastLand = Math.max(this.lastLand, T); }; plan(); a.replan = plan; if (why) this.say(a, ['ga', why, 'cs:' + a.cs].filter(Boolean), { prio: 9, delay: .2 }); a.appAt = this.t + 45; this.alert('GA', a.cs + ' odchodzi na drugi krąg' + (why === 'ga_rwy' ? ' – ruch na pasie' : why === 'ga_noclr' ? ' – brak zgody na lądowanie' : why === 'ga_vis' ? ' – pas niewidoczny' : why === 'ga_unst' ? ' – niestabilne podejście' : ''), a); return true;
    }

    /* ---------- pas ---------- */
    onRunway(a) { if (a.vfr && a.vf.leg === 'lp' && a.st === 'VFR') return true; if (!this.ground(a) && !(a.st === 'FLARE')) return false; if (a.st === 'FLARE') return true; const y2 = a.y - Math.sin(a.a) * a.T[1] * .9, x2 = a.x - Math.cos(a.a) * a.T[1] * .9; const inn = (x, y) => Math.abs(y) < 78 && x > -90 && x < 2880; if (a.st === 'ROLL') return a.s < a.holdAt + a.T[2] + 18; return ['LINEUP', 'LINED', 'TKOF'].includes(a.st) ? inn(a.x, a.y) || inn(x2, y2) : inn(a.x, a.y); }
    rwyBusy(ex) { return this.ac.filter(a => a.id !== (ex && ex.id) && this.onRunway(a)); }
    rwyAhead(a) { const d = a.rwy === '29' ? -1 : 1, e = a.path && a.path.pts[a.path.pts.length - 1], mx = a.st === 'LINED' || !e ? a.x : e[0]; return this.rwyBusy(a).filter(b => (b.x - mx) * d > -60 || b.st === 'FLARE'); }
    nextArr(ex) { let b = null; for (const a of this.ac) if (a.dir === 'A' && !a.ga && ['INB', 'FINAL', 'FLARE'].includes(a.st) && a !== ex) { const t = a.st === 'FLARE' ? 0 : this.ttg(a, a.dtg); if (!b || t < b.t) b = { a, t, d: a.st === 'FLARE' ? 0 : a.dtg / NM }; } return b; }
    finalChecks(a) {
      const n = a.dtg / NM; if (a.st === 'INB' && !a.called && n < a.callD || (a.callD === undefined && (a.callD = 9 + this.rng() * 2.2, false))) {
        a.called = true; a.st = 'FINAL'; a.f = 'TWR'; const app = a.rwy === '11' ? (this.atis.app === 'VOR' ? 'est_vor11' : 'est_rnp11') : this.atis.app === 'ILS' ? 'est_ils29' : 'est_rnp29'; const tail = this.wx.comp(a.rwy); if (this.mine('TWR')) { const ev = a.evt === 'medical' ? ['medical', 'amb'] : a.evt === 'hydr' ? ['panpan', 'hydr', 'prio'] : []; if (ev.length) this.alert('EVT', a.cs + (a.evt === 'medical' ? ': przypadek medyczny na pokładzie, proszą o karetkę' : ': PAN PAN, awaria hydrauliki, priorytet'), a); this.call(a, () => [this.st(a), 'cs:' + a.cs, app, 'mi:' + clamp(Math.round(a.dtg / NM), 2, 14)].concat(ev), 'LAND', { delay: .5 }); } if (tail.gh < -13) a.tail = true;
      }
      if (a.st !== 'FINAL') return; if (a.tail && n < 7.5 && !a.tailSaid) { a.tailSaid = true; if (this.wx.comp(a.rwy).gh < -11) return this.goAround(a, 'ga_ws'); } if (this.mine('TWR') && !a.clrLand && n < 2.1 && !a.asked) { a.asked = true; this.say(a, ['cs:' + a.cs, 'short', 'conf_land'], { prio: 7, delay: .1, wait: 'LAND', exp: true }); }
      if (n < 1.3 && !a.ws && (this.wx.cur.gst || 0) > 30) { a.ws = true; const r = this.rng(); if (r < .08) return this.goAround(a, r < .03 ? 'ga_ws' : 'ga_unst'); if (r < .3) a.wsRep = r < .18 ? 'ws_rep' : 'turb'; }
      if (n < (a.rwy === '11' ? 1.0 : .25) && !a.minChk) { a.minChk = true; const c = this.wx.cur; const ceil = /BKN|OVC|VV/.test(c.cl) ? c.base : 9999; const rv = c.rvr || c.vis; if (a.rwy === '11' ? ceil < 330 || c.vis < 900 : this.atis.app === 'ILS' ? rv < 80 : ceil < 300 || c.vis < 900) return this.goAround(a, 'ga_vis'); }
      if (n < .32 && !a.clrLand) return this.goAround(a, 'ga_noclr'); if (n < .34) { const b = this.rwyBusy(a).filter(b => !(b.st === 'TKOF' && b.v > 45 && Math.abs(b.x - (a.rwy === '29' ? 2799 : 0)) > 1700)); if (b.length) { this.score.inc++; return this.goAround(a, 'ga_rwy'); } }
    }
    runwayWatch() {
      const n = this.nextArr(); const busy = this.rwyBusy(); let al = null; if (n && n.d < 1.6 && n.a.st !== 'ROLL') { const b = busy.filter(b => b.id !== n.a.id && !(b.st === 'TKOF' && b.v > 30) && b.st !== 'ROLL'); if (b.length) al = 'PAS ZAJĘTY: ' + b[0].cs + ', na prostej ' + n.a.cs + ' ' + n.d.toFixed(1) + ' NM'; } this.rwyAlert = al;
      for (const a of this.ac) { if (!a.blk || !this.ground(a)) { a.blkT = 0; continue; } const b = this.get(a.blk); if (b && b.blk === a.id && headOn(a, b)) { a.blkT = (a.blkT || this.t); if (this.t - a.blkT > 14 && this.t - (a.noseSaid || -1e9) > 90) { a.noseSaid = this.t; b.noseSaid = this.t; this.alert('NOSE', a.cs + ' i ' + b.cs + ' stoją nos w nos. Kliknij samolot i wybierz „Holownik cofa”.', a); { const c = a.vfr ? b : a; if (this.mine(c.f) && !c.vfr) this.say(c, ['cs:' + c.cs, 'nose'], { exp: true, prio: 2 }); } if (!this.has('GND')) this.tow(a.dir === 'A' ? b : a); } } }
    }
    alert(kind, text, a) { const e = { kind, text, id: a && a.id, t: this.t }; this.alerts.push(e); if (this.alerts.length > 40) this.alerts.shift(); this.logit('!', text, 'al', a); this.emit('alert', e); }
    tow(a, dist) { if (!a.path || a.towD > 0) return false; a.towD = Math.min(a.s - 1, dist || 130); if (a.towD < 5) { a.towD = 0; return false; } a.towWait = 18; a.v = 0; a.hold = true; a.giveTo = null; return true; }
    towing(a, dt) { if (a.towWait > 0) { a.towWait -= dt; return; } const d = Math.min(a.towD, 1.6 * dt); a.towD -= d; a.s -= d; a.v = -1.6; const q = at(a.path, a.s), w = a.T[2], r = a.s > w ? at(a.path, a.s - w) : { x: q.x - Math.cos(at(a.path, 0).a) * w, y: q.y - Math.sin(at(a.path, 0).a) * w }; a.x = q.x; a.y = q.y; a.a = Math.atan2(q.y - r.y, q.x - r.x); a.rx = q.x - w * Math.cos(a.a); a.ry = q.y - w * Math.sin(a.a); if (a.towD <= .01) { a.towD = 0; a.v = 0; a.towT = this.t; } }

    crossWatch() {
      const m = this.ac.filter(a => ['TAXI', 'TAXIIN'].includes(a.st) && a.path && !a.towD && (a.v > .2 || a.giveTo)); for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) {
        const a = m[i], b = m[j]; if (a.giveTo === b.id || b.giveTo === a.id || a.hold || b.hold || hyp(a.x - b.x, a.y - b.y) > 620) continue; const ca = this.crosses(a, b); if (ca === null) continue; const cb = this.crosses(b, a); if (cb === null) continue; const da = ca - a.s, db = cb - b.s; if (Math.abs(da - db) > 135 || (da < 20 && db < 20)) continue; let y = da >= db ? a : b; if ((y === a ? da : db) < 62) y = y === a ? b : a; if ((y === a ? da : db) < 56 || y.giveTo) continue; const o = y === a ? b : a; y.giveTo = o.id; y.giveT = this.t; y.giveMin = undefined; y.autoGive = true;
      }
    }

    /* ---------- zachowanie pilotów ---------- */
    vacated(a) {
      if (a.back) { a.back = false; a.st = 'TAXIREQ'; a.rdySaid = false; a.holdN = null; a.limKind = null; a.deStand = null; a.leftStand = true; a.dgoal = null; if (this.mine(a.f)) { if (a.vfr) this.vfrCall(a, [this.vcs(a), 'v_rwv', 'tw:' + a.exit, 'v_reqtx'], 'VTAXI', 'zjechał z pasa, czeka na kołowanie'); else this.call(a, ['cs:' + a.cs, 'vac_via', 'tw:' + a.exit, 'req_taxi'], 'TAXI', { delay: .6 }); } return; }
      if (a.vfr) return this.vfrVacated(a);
      a.st = 'VACD'; a.vacT = this.t; if (a.f === 'TWR' && this.mine('TWR') && !a.vacSaid) { a.vacSaid = true; const x = [a.ba, a.wsRep].filter(Boolean); this.call(a, ['cs:' + a.cs, 'vac_via', 'tw:' + a.exit].concat(x), this.o.pos === 'BOTH' ? 'TAXI' : 'FREQ', { delay: .8 }); } if (a.pend) { const c = a.pend; a.pend = null; this.exec(a, [c], { quiet: true }); }
    }
    parked(a) { if (a.vfr) return this.vfrParked(a); a.st = 'ONSTAND'; a.v = 0; a.path = null; a.parkT = this.t; a.wait = null; const f = this.plan.find(p => p.cs === a.plan.to && !p.done); a.f = null; a.next = f || null; this.emit('park', a); }
    atHold(a) { a.st = 'HOLD'; a.v = 0; a.holdT = this.t; if (a.vfr) return; if (a.f === 'GND' && this.mine('GND')) { if (!a.wait) this.call(a, ['cs:' + a.cs, 'hp', 'tw:' + a.holdN, 'ready_dep'], 'FREQ'); } else if (a.f === 'TWR' && this.mine('TWR') && !a.rdySaid) { a.rdySaid = true; this.call(a, this.o.pos === 'BOTH' || a.twrIn ? ['cs:' + a.cs, 'hp', 'tw:' + a.holdN, 'ready_dep'] : [this.st(a), 'cs:' + a.cs, 'hp', 'tw:' + a.holdN, 'rw' + a.rwy, 'ready_dep'], 'LINEUP'); a.twrIn = true; } }
    brain() {
      for (const a of this.ac) {
        if (a.vfr) { this.vfrBrain(a); continue; }
        const s = a.st;
        if (s === 'GATE' && this.t >= a.callAt) { if (!this.has('GND')) { a.st = 'CLRD'; a.clr = true; a.sq = a.sqAs = a.sqAs || a.sqk; a.readyT = a.eobt - 60; } else if (this.idle(a.f) || this.t - a.callAt > 40) { a.st = 'CLRREQ'; a.deice = this.wx.icing(); a.info = this.atis.letter; const k = [this.st(a), 'cs:' + a.cs]; const b = ['st:' + a.stand, 'info:' + a.info, 'rc:' + a.city]; if (a.deice) b.push('wdeice'); this.call(a, k.concat(b), 'CLR', { delay: .1 }); } }
        else if (s === 'CLRD' && this.t >= a.readyT && !a.wait && this.has('GND')) { if (this.idle(a.f)) { const push = A.STANDS[a.stand].push; a.st = 'PUSHREQ'; const x = a.slot ? ['slot', ...this.hhmm(a.slot)] : []; this.call(a, ['cs:' + a.cs].concat(x, push ? (this.rng() < .4 ? 'ready_push' : 'req_push') : 'req_start', a.noSq && !a.sq ? 'cf_sq' : []), 'PUSH', { delay: .1 }); } }
        else if (s === 'STARTED' && this.t >= a.readyT && !a.wait && this.has('GND')) { if (a.taxiPend) { const c = a.taxiPend; a.taxiPend = null; a.st = 'TAXIREQ'; this.exec(a, [c], { quiet: true }); } else if (this.idle(a.f)) { a.st = 'TAXIREQ'; if (this.o.events && !a.evtD && this.rng() < .012) { a.evtD = true; this.call(a, ['cs:' + a.cs, 'tech', 'ret'], 'RET', { delay: .1 }); this.alert('EVT', a.cs + ': problem techniczny, prosi o powrót na stanowisko', a); } else this.call(a, ['cs:' + a.cs, a.deice ? 'taxi_deice' : this.rng() < .5 ? 'req_taxi' : 'ready_taxi'], 'TAXI', { delay: .1 }); } }
        else if (s === 'DEICE' && this.t >= a.deT) { a.deice = false; a.deDone = true; a.st = 'TAXIREQ'; a.dgoal = null; if (this.has('GND')) this.call(a, ['cs:' + a.cs, 'deice_done'], 'TAXI'); }
        else if (s === 'ONSTAND') { if (a.next && this.t - a.parkT > 900 / this.o.traffic) { const f = a.next; f.done = true; a.next = null; this.newDep(f, Math.max(this.t0 + f.min * 60, a.parkT + 1500 / this.o.traffic), a); } else if (!a.next && this.t - a.parkT > 1500) a.st = 'GONE'; }
        else if (s === 'AIRB' && a.f === 'TWR') { if (a.alt > 1900 && !this.has('TWR')) { a.st = 'DEPD'; a.f = 'APP'; } else if (a.alt > 3400 && !a.askApp) { a.askApp = true; this.call(a, ['cs:' + a.cs, 'passing3', 'conf_app'], 'APP', { prio: 4 }); } else if (a.alt > 7500) { a.st = 'DEPD'; a.f = 'APP'; a.wait = null; } }
        else if (a.ga && a.f === 'TWR' && this.t > a.appAt + 60) { a.f = 'APP'; a.wait = null; }
        if (a.retune && this.t >= a.retune.at) { const r = a.retune; a.retune = null; a.f = r.f; a.wait = null; if (r.f === 'TWR') { if (this.mine('TWR')) { if (a.dir === 'D') { if (a.st === 'HOLD') { a.rdySaid = true; a.twrIn = true; this.call(a, [this.st(a), 'cs:' + a.cs, 'hp', 'tw:' + a.holdN, 'rw' + a.rwy, 'ready_dep'], 'LINEUP'); } else { a.twrIn = true; const hn = a.holdN || DEFHOLD[a.rwy]; this.say(a, [this.st(a), 'cs:' + a.cs, 'app_hp', 'tw:' + hn, 'rw' + a.rwy]); } } } } else if (r.f === 'GND') { if (this.mine('GND')) this.call(a, [this.st(a), 'cs:' + a.cs, 'vac_via', 'tw:' + (a.exit || 'E')], 'TAXI'); } else if (r.f === 'APP') { if (a.st === 'AIRB') a.st = 'DEPD'; } }
        // ponaglenia
        if (a.wait && this.mine(a.f) && !this.q.some(x => x.a === a)) { const w = this.t - Math.max(a.waitAt, a.nagT || 0); const lim = a.stby ? 200 : a.nag ? 110 : a.wait === 'LAND' ? 1e9 : 70; if (w > lim && this.idle(a.f)) { a.nag++; a.nagT = this.t; a.stby = false; this.score.wait++; const k = { CLR: 'rem_clr', PUSH: 'rem_push', TAXI: a.dir === 'A' ? 'rem_taxi' : 'rem_taxi', LINEUP: 'rem_dep', TKOF: 'rem_dep', FREQ: 'rem_inst', APP: 'conf_app', RET: 'rem_inst' }[a.wait] || 'rem_inst'; this.say(a, a.nag > 1 && this.rng() < .3 ? ['cs:' + a.cs, 'howlong'] : ['cs:' + a.cs, k], { exp: true }); } }
        if (a.badRb && this.t > a.badRb.until) { this.score.rbErr++; this.alert('RB', a.cs + ': błędne potwierdzenie (' + a.badRb.txt + ') nie zostało poprawione', a); a.badRb = null; }
        if (a.st === 'VACD' && a.f === 'GND' && !this.mine('GND')) a.wait = null;
      }
    }
    hhmm(t) { const s = pad(Math.floor(t / 3600) % 24) + pad(Math.floor(t / 60) % 60); return P.digits(s); }
    retune(a, f, d) { a.retune = { f, at: this.t + (d || 5 + this.rng() * 5) }; a.f = null; a.wait = null; }

    /* ---------- polecenia kontrolera ---------- */
    ctx() { const o = a => ({ id: a.id, al: a.al, num: a.num, dir: a.dir, vfr: !!a.vfr }), l = this.ac.filter(a => this.mine(a.f) || (a.retune && true)).map(o); return { list: l, all: this.ac.map(o), waiting: this.waiting().map(a => a.id) }; }
    controller(text, sel) {
      const c = this.ctx(); this.score.replied++; let list = G.PARSER.parse(text, { list: c.list, all: c.all, waiting: c.waiting, selected: sel || null }); const out = [];
      for (const ch of ['GND', 'TWR']) this.ch[ch].hold = 0; const say = (r, a) => { const e = this.logit(this.o.pos === 'GND' ? 'GND' : 'TWR', r.text || text, 'me', a); e.raw = r.raw || text; e.cm = (r.cmds || []).map(c => c.c).concat(r.ask ? '?' + r.ask.c : []).join(' '); return e; };
      const onf = new Set(c.list.map(x => x.id)); for (const r of list) {
        const r2 = G.PARSER.parse(r.raw, { list: c.all, waiting: [], selected: null })[0]; const other = r2 && r2.id && !onf.has(r2.id) && !r2.assumed && (!r.id || r.assumed || r2.conf > (r.conf || 0) + .05); if (r.id && !other && G.NLU) { const z = G.NLU.refine(r, this.get(r.id)); r.base = r.cmds; r.cmds = z.cmds; r.ask = z.ask; if (z.text) r.text = z.text; } if (other) say(r2, this.get(r2.id)); else say(r, r.id ? this.get(r.id) : null); if (!r.id || other) { if (other) { const b = this.get(r2.id); this.logit('SYS', b.cs + ' nie jest na Twojej częstotliwości' + (b.f === 'APP' ? ' (ma go zbliżanie).' : b.f ? ' (słucha ' + b.f + ').' : '.'), 'sys', b); out.push(Object.assign(r, { off: true })); continue; } out.push(Object.assign(r, { nobody: true })); continue; }
        const a = this.get(r.id); r.a = a; if (a.vfr && r.form && !r.assumed) a.vf.ab = r.form === 'c' ? a.vf.ab : r.form; const nag = () => { a.nagT = this.t; };
        /* pilot dopytał („potwierdź zgodę na start”), a kontroler odpowiada „tak” albo samą zgodą */
        const Q = a.cfq && this.t - a.cfq.t < 45 ? a.cfq.cmd : a.dir === 'A' && a.asked && !a.clrLand && a.wait === 'LAND' ? { c: 'LAND' } : null; if (Q && (r.ask && r.ask.c === Q.c || r.cmds.length && r.cmds.every(c => /^(?:AFFIRM|ROGER|RBOK|WIND)$/.test(c.c)) && r.cmds.some(c => c.c === 'AFFIRM' || c.c === 'RBOK'))) { a.cfq = null; r.ask = null; r.cmds = [Q].concat(r.cmds.filter(c => c.c === 'WIND')); } else if (a.cfq && r.cmds.length) a.cfq = null;
        if (r.ask && !r.cmds.some(c => !/^(?:WIND|QNH|INFO|ALT|REPORT|CIRC|ROGER|NUM|SEQ|SQUAWK|TRAFF|NOTE|GREET|EXPED)$/.test(c.c))) { a.cfq = { cmd: r.ask, t: this.t }; nag(); const ld = r.ask.c === 'LAND'; this.say(a, a.vfr ? [this.vcs(a), ld ? a.vf.want === 'low' ? 'v_qlow' : 'v_cfld' : 'v_cfto'] : ['cs:' + a.cs, ld ? 'conf_land' : 'cf_to'], { prio: 9, delay: .5, exp: true }); out.push(r); continue; }
        if (!r.cmds.length && a.wait === 'VMSG') r.cmds = [{ c: 'GOAHEAD' }]; if (!r.cmds.length && a.wait === 'VRAD') r.cmds = [{ c: 'READ', n: 5 }];
        if (!r.cmds.length) { out.push(Object.assign(r, { unknown: true })); continue; } if (a.badRb && (r.cmds.some(x => x.c === a.badRb.c) || r.cmds.some(x => x.c === 'NEG'))) { this.score.rbCatch++; a.badRb = null; }
        this.q = this.q.filter(x => !(x.a === a && Array.isArray(x.keys) && x.keys.some(k => k === 'v_say' || k === 'sayag')));   // polecenie już jasne, prośba o powtórzenie niepotrzebna
        this.exec(a, r.cmds); out.push(r);
      } return out;
    }
    /* wykonanie listy komend przez pilota; buduje potwierdzenie */
    exec(a, cmds, o) {
      if (a.vfr) return this.vfrExec(a, cmds, o);
      o = o || {}; if (cmds.some(c => c.c === 'EXPED')) cmds = cmds.filter(c => !(c.c === 'TAXI' && !c.to && !(c.via || []).length && !c.short)); const rb = []; let q = null, silent = true, bye = false; const hasFreq = cmds.some(c => c.c === 'FREQ');
      for (const c of cmds) { const h = this['c_' + c.c]; if (!h) continue; const r = h.call(this, a, c, cmds, o); if (!r) continue; if (r.k) rb.push(...r.k); if (r.q) q = r.q; if (r.k || r.q) silent = false; if (r.bye) bye = true; if (r.stop) break; }
      if (o.ai || o.quiet || silent) return rb; a.nagT = this.t; const f = a.f || (a.retune && a.lastF); const send = keys => this.q.push({ a, keys, f: f || this.gf(), at: this.t + .3 + this.rng() * .6, prio: 9, cb: a.cbRb }); if (q) send(rb.length ? rb.concat('cs:' + a.cs, q) : ['cs:' + a.cs].concat(q)); else if (bye) send(rb.concat('cs:' + a.cs, this.rng() < .5 ? 'bye' : this.rng() < .5 ? 'bye2' : 'tybye')); else send(rb.concat('csf:' + a.cs)); return rb;
    }
    maybeErr(a, c, txt, val) { if (this.o.err && this.rng() < this.o.err && !a.badRb) { a.badRb = { c, txt, until: this.t + 32 }; return true; } return false; }
    /* gdzie pilot jest teraz i o co prosi: odpowiedź na polecenie, którego nie da się jeszcze wykonać */
    where(a) { const s = a.st; if (['GATE', 'CLRREQ', 'CLRD', 'PUSHREQ', 'ONSTAND'].includes(s)) return { k: ['negative', 'ngate'], q: a.dir === 'D' ? [a.clr ? A.STANDS[a.stand].push ? 'req_push' : 'req_start' : 'wclr'] : null }; if (s === 'PUSH') return { k: ['npush'] }; if (s === 'STARTED' || s === 'TAXIREQ') return { k: ['negative'], q: [a.deice && !a.deDone ? 'taxi_deice' : 'req_taxi'] }; if (s === 'TAXI' || s === 'TAXIIN') return { k: ['ntaxi'] }; if (s === 'HOLD') return { k: ['nhold'] }; if (this.ground(a)) return { k: ['ngnd'] }; return { k: [a.dir === 'A' && !a.ga ? 'onfin' : 'nair'] }; }
    c_CLR(a, c) {
      if (a.dir !== 'D') return { q: ['cf_us'] }; if (c.sid) { const s = A.SID[a.rwy][c.sid]; if (s) { a.sid = s[0]; a.sidPts = s[1]; } } if (c.rwy && c.rwy !== a.rwy && A.SID[c.rwy]) { a.rwy = c.rwy; const s = A.SID[a.rwy][c.sid || F.CITY[a.city][4]]; a.sid = s[0]; a.sidPts = s[1]; }
      const heard = this.hearSq(a, c.sq); if (heard) this.takeSq(a, heard); a.clr = true; a.newRwy = false; if (['GATE', 'CLRREQ'].includes(a.st)) { a.st = 'CLRD'; a.wait = null; a.readyT = Math.max(this.t + 35 + this.rng() * 50, a.eobt - 90 - this.rng() * 90); } let sq = a.sq; const k = ['ct:' + a.city, 'sid:' + a.sid, 'rw' + a.rwy]; if (c.alt) { if (c.alt.fl) k.push('climb', 'fl', ...P.digits(c.alt.fl)); else if (c.alt.ft) { k.push('climb', 'alt', ...P.altKeys(c.alt.ft)); } }
      if (!heard) { if (a.sq) return { k }; /* zezwolenie bez kodu: pilot o niego zapyta */ a.noSq = true; return { k, q: ['cf_sq'] }; } if (this.maybeErr(a, 'CLR', 'squawk')) { const i = 1 + Math.floor(this.rng() * 3); sq = sq.slice(0, i) + (+sq[i] + 1) % 8 + sq.slice(i + 1); a.badRb.txt = 'squawk ' + sq + ' zamiast ' + a.sq; a.sq = sq; } k.push('sq', ...P.digits(sq)); return { k };
    }
    c_PUSH(a, c, all) {
      if (a.dir !== 'D') return { q: ['cf_us'] }; if (c.neg) { a.stby = true; return { k: ['standby'] }; } const S = A.STANDS[a.stand]; if (['STARTED', 'TAXIREQ'].includes(a.st) && c.push && c.f && S.push && Math.abs(A.wrap(c.f.dir * R - a.a)) > 1.6) { this.turnAround(a, c.f.dir); return { k: ['rb_pushonly'].concat(P.P[c.f.key] ? [c.f.key] : []) }; } if (['PUSH', 'STARTED', 'TAXI', 'HOLD', 'TAXIREQ'].includes(a.st)) return { k: ['roger'] }; if (!a.clr) { a.clr = true; a.sq = a.sqAs = a.sqAs || a.sqk; } if (!['PUSHREQ', 'CLRD', 'CLRREQ', 'GATE'].includes(a.st)) return { k: ['roger'] }; if (a.st !== 'PUSHREQ' && this.t < (a.readyT || a.eobt) - 60) return { k: ['un_notready', this.rng() < .5 ? 'two_min' : 'five_min'] };
      a.wait = null; if (!S.push) { a.st = 'STARTED'; a.readyT = this.t + 50 + this.rng() * 35; return { k: ['rb_start'] }; } if (c.start && !c.push) return { k: ['rb_start'] };
      let dir = c.f ? c.f.dir : a.rwy === '29' ? 0 : 180; if (S.face !== undefined) dir = S.face; this.startPush(a, dir); const fk = c.f && c.f.key && P.P[c.f.key] ? [c.f.key] : []; return { k: [c.start ? 'rb_push' : 'rb_pushonly'].concat(fk) };
    }
    pushPath(a, dir) { const S = A.STANDS[a.stand], s0 = S.ps || S.p[0], t0 = S.lt, w = a.T[2], d = dir === 0 ? -1 : 1, rad = 26; const pts = [[a.rx, a.ry]]; const bx = S.ang === 90 ? S.p[0] : a.rx - Math.cos(S.ang * R) * (a.ry - t0 - rad) / Math.sin(S.ang * R); if (S.ps && S.ps !== S.p[0]) pts.push([S.p[0] - 4, t0 + 62], [s0 + 6, t0 + 38]); pts.push([S.ps || bx, t0 + rad]); for (let i = 1; i <= 8; i++) { const u = i / 8 * Math.PI / 2; pts.push([(S.ps || bx) + d * rad * (1 - Math.cos(u)), t0 + rad - rad * Math.sin(u)]); } pts.push([(S.ps || bx) + d * (rad + w + 9), t0]); return mkPath(pts.filter((p, i) => !i || hyp(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > .5)); }
    startPush(a, dir) { a.path = this.pushPath(a, dir); a.s = 0; a.v = 0; a.st = 'PUSH'; a.pushDir = dir * R; a.pushDelay = 8 + this.rng() * 10; a.wait = null; a.offT = this.t; }
    /* holownik obraca samolot, który stoi nosem w złą stronę (np. po zmianie pasa) */
    turnAround(a, dir, rx) { a.st = 'PUSH'; a.pushDir = dir * R; a.spin = true; a.spinX = rx === undefined ? null : rx; a.pushDelay = 12; a.v = 0; a.wait = null; }
    whereStart(a) { if (a.st === 'STARTED' || a.st === 'TAXIREQ') { if (a.deDone && a.deStand) return { node: 'S' + a.deStand, ang: -Math.PI / 2 }; if (!A.STANDS[a.stand].push && !a.leftStand) return { node: a.nd || 'S' + a.stand, ang: (a.nd || 'S')[0] === 'p' ? -Math.PI / 2 : A.STANDS[a.stand].ang * R }; } return A.locate([a.x, a.y], a.a); }
    /* ---------- cała droga kołowania do powtórzenia ----------
       Pilot powtarza każdą drogę, którą naprawdę pojedzie. Nazwy bierze z policzonej trasy. */
    fullVia(r, via, end) { const n = []; for (const x of r ? r.names : []) if (x !== 'RWY' && x !== end && x !== n[n.length - 1] && P.P['tw:' + x]) n.push(x); return n.length ? n : r ? [] : (via || []).filter(x => x !== end); }
    /* ---------- kołowanie dokładnie tą drogą, którą podał kontroler ----------
       A.route traktuje podane drogi jako obowiązkowe. refused: drogi, których mimo to nie ma na trasie, bo nie da się na nie wjechać;
       bez tych, które samolot ma już za sobą. */
    refused(a, r, via) { if (!via || !via.length) return []; if (!r) return via; const done = new Set([a.exit]); const p = a.path; if (p && p.segs && ['VACD', 'TAXIIN', 'TAXI', 'HOLD'].includes(a.st)) for (const g of p.segs) if (g.b < a.s + 1) done.add(g.name); /* zjazdy z pasa nie są drogą dalej: gdy padnie ich nazwa, to zwykle przesłyszenie, a pilot i tak powtarza prawdziwą trasę */ return r.miss.filter(x => !/^[B-H]$/.test(x) && !done.has(x) && !r.names.includes(x) && !(x === 'A' && r.names.some(n => /^A\d/.test(n)))); }
    /* polecenie przyszło jeszcze w czasie dobiegu: zjazd od razu na właściwą odnogę, jeśli samolot nie minął rozwidlenia */
    replanExit(a, via) { const X = A.EXITS[a.rwy].find(e => e.n === a.exit); if (a.st !== 'ROLL' || !X || !a.path || a.back || a.s > a.exitAt + A.chain(X.path).len - 3) return; const E = A.exitPath(a.rwy, X.n, this.goals(a.stand), (via || []).filter(x => x !== X.n)), L0 = a.exitAt, s = a.s; a.path = mkPath([a.path.pts[0]].concat(E.path.pts), [{ name: 'RWY', a: 0, b: L0 }].concat(E.path.segs.map(g => ({ name: g.name, a: g.a + L0, b: g.b + L0 })))); a.s = s; a.holdAt = E.hold + L0; a.lim = a.holdAt + a.T[2] + 27; }
    /* najlepsza trasa z miejsca s do jednego z celów [[węzeł, kierunek]]. Gdyby kolejność dróg wymuszała pętlę, a bez niej da się przejechać wszystkimi podanymi, wybiera prostszą. */
    follow(s, goals, via) {
      if (!s) return null; const best = v => { let b = null; for (const g of goals) { const r = A.route(s, g[0], v, { endAng: g[1] }); if (r && (!b || r.cost < b.cost)) b = r; } return b; }, twice = (r, v) => r.names.some((x, i) => r.names.indexOf(x) !== i && v.filter(y => y === x).length < 2), has = (r, v) => v.every(x => r.names.includes(x) || (x === 'A' && r.names.some(n => /^A\d/.test(n))));
      let b = best(via || []); if (b && via && via.length > 1 && twice(b, via)) for (let i = 0; i < via.length; i++) { const v = via.filter((x, j) => j !== i), r = best(v); if (r && !twice(r, v) && has(r, via) && r.len < b.len - 100) { r.miss = []; b = r; } } return b;
    }
    /* samolot na płycie, przy którym jest jeszcze holownik: gdy podana droga prowadzi w drugą stronę, holownik ustawi go nosem we właściwym kierunku */
    canTug(a) { return a.dir === 'D' && ['PUSH', 'STARTED', 'TAXIREQ'].includes(a.st) && !a.leftStand && !a.deDone && !!(A.STANDS[a.stand] || {}).push; }
    taxiPlan(a, goals, via) {
      const s = this.startOf(a); let r = this.follow(s, goals, via), turn = null; const odd = z => z ? this.refused(a, z, via).length * 10 + z.off.length + 3 * z.names.filter((x, i) => x !== 'RWY' && z.names.indexOf(x) !== i && via.filter(y => y === x).length < 2).length : 99, o1 = odd(r);
      if (via.length && o1 > 1 && this.canTug(a)) { /* nosem w drugą stronę; w razie potrzeby holownik przestawia samolot kawałek wzdłuż drogi, żeby zmieścił się w zakręt */
        const roll = a.st === 'PUSH' && !a.spin && a.path, dir = Math.cos(a.st === 'PUSH' ? a.pushDir : a.a) > 0 ? 180 : 0, e = roll ? a.path.pts[a.path.pts.length - 1] : [a.rx, a.ry], L = []; if (roll && this.straight(a)) { const p = this.pushPath(a, dir), q = p.pts[p.pts.length - 1]; L.push([{ dir, re: true }, A.locate([q[0], q[1]], dir * R)]); }
        for (const dx of [0, 15, -15, 30, -30, 45, -45, 60, -60, 75, -75, 90, -90]) L.push([{ dir, rx: e[0] + dx }, A.locate([e[0] + dx + a.T[2] * Math.cos(dir * R), e[1]], dir * R)]);
        let o = o1 - 1; for (const [t, q] of L) { if (!q) continue; const z = this.follow(q, goals, via), k = odd(z); if (k < o) { o = k; r = z; turn = t; } } }
      else if (r && r.off.length > 2) { /* w ruchu: zamiast objeżdżać pół lotniska innymi drogami pilot mówi, że tak nie pojedzie */ const d = this.follow(s, goals, []); if (d && d.len < r.len - 400) { d.miss = via.slice(); r = d; } }
      return { r, turn, no: this.refused(a, r, via) };
    }
    /* zmiana kierunku wypychania, dopóki samolot jedzie jeszcze prosto do tyłu */
    straight(a) { return a.st === 'PUSH' && !a.spin && !!a.path && a.ry > A.STANDS[a.stand].lt + 29; }
    rePush(a, dir) { if (!this.straight(a)) return false; const d = a.pushDelay; a.path = this.pushPath(a, dir); a.s = 0; a.pushDir = dir * R; a.pushDelay = d; return true; }
    /* skąd zacznie kołować: z miejsca po wypchnięciu albo ze zjazdu z pasa */
    startOf(a) { if (a.st === 'PUSH' && a.path) { const e = a.path.pts[a.path.pts.length - 1]; return A.locate([e[0], e[1]], a.pushDir); } return this.whereStart(a); }
    exitStart(a) { const E = A.EXITS[a.rwy], n = a.exit || a.exitPref || (a.rwy === '29' ? 'E' : 'D'), X = E.find(e => e.n === n) || E[0]; return { node: X.path[X.path.length - 1], ang: X.ang * R }; }
    bestTo(s, st, via) { return this.follow(s, this.goals(st), via || []); }
    c_TAXI(a, c, all, o) {
      const via = (c.via || []).filter(v => !(c.to && c.to.type === 'hold' && c.to.id === v)); let way = null, no = []; const un = () => { a.rno = no; return no.length ? ['unable', 'via'].concat(no.map(x => 'tw:' + x)) : []; }; const vk = () => { const l = way || via; a.rt = l.slice(); return l.length ? ['via'].concat(l.map(v => 'tw:' + v)) : []; }; const sh = () => c.short ? (c.short.type === 'rwy' ? ['hsh' + (A.DEP[c.short.id] ? c.short.id : a.rwy)] : c.short.id ? ['hsh', 'tw:' + c.short.id] : []) : [];
      if (a.dir === 'A' || (c.to && c.to.type === 'stand' && a.dir === 'D')) {
        let st = c.to && c.to.type === 'stand' && c.to.id ? c.to.id : a.stand; if (a.dir === 'D') { if (!['STARTED', 'TAXIREQ', 'TAXI', 'HOLD'].includes(a.st)) return this.where(a); st = a.stand; }
        if (!A.STANDS[st] || A.STANDS[st].deice) return { q: ['cf_stand'] }; if (['INB', 'FINAL', 'FLARE', 'ROLL'].includes(a.st)) { a.pend = c; a.stand = st; /* pierwsza droga na liście to zjazd z pasa */ if (via[0] && via[0] !== a.exit && A.EXITS[a.rwy].some(e => e.n === via[0])) { const z = this.c_VACATE(a, { via: via[0] }); if (z && z.k[0] === 'un_exit') a.exitPref = null; } this.replanExit(a, via); const r = this.bestTo(this.exitStart(a), st, via); no = r ? r.miss.filter(x => !/^[B-H]$/.test(x) && !r.names.includes(x) && !(x === 'A' && r.names.some(n => /^A\d/.test(n)))) : []; way = this.fullVia(r, via); if (a.exitPref && way[0] !== a.exitPref && via[0] === a.exitPref) way.unshift(a.exitPref); return { k: un().concat('taxi_to', 'st:' + st, vk()) }; } if (!['VACD', 'TAXIIN', 'STARTED', 'TAXIREQ', 'TAXI', 'HOLD'].includes(a.st)) return this.where(a);
        const occ = this.ac.find(b => b !== a && b.stand === st && !b.leftStand && ['GATE', 'CLRREQ', 'CLRD', 'PUSHREQ', 'ONSTAND', 'PUSH'].includes(b.st)); if (occ && !o.ai) return { q: ['cf_stand'] };
        const s0 = A.locate([a.x, a.y], a.a); let best = this.follow(s0, this.goals(st), via); if (a.st === 'VACD' && via.length && a.exit) { /* stoi już za rozwidleniem, na innej odnodze niż podana: skręca ciaśniej na właściwą */ const odd = z => z ? this.refused(a, z, via).length * 10 + z.off.length : 99, o1 = odd(best); if (o1 > 0) { const f = this.follow(this.exitStart(a), this.goals(st), via); if (odd(f) < o1) { const m = A.merge([a.x, a.y], a.a, f, 35, 210); if (m) best = m; } } } if (!best) return { k: ['un_route'], q: ['cf_route'] }; no = this.refused(a, best, via);
        if (best.pts.length < 2 || best.len < 4) { a.st = 'ONSTAND'; a.path = null; a.v = 0; a.wait = null; a.parkT = this.t; a.leftStand = false; return { k: ['roger', 'onstand', 'st:' + st] }; }
        a.stand = st; a.path = mkPath(best.pts, best.segs); a.s = 0; a.lim = null; a.limKind = null; a.hold = false; a.wait = null; a.st = a.dir === 'A' ? 'TAXIIN' : 'TAXI'; a.dgoal = a.dir === 'D' ? 'return' : null; way = this.fullVia(best, via); if (c.short) this.applyShort(a, c.short); return { k: un().concat('taxi_to', 'st:' + st, vk(), sh()) };
      }
      if (['GATE', 'CLRREQ', 'CLRD', 'PUSHREQ'].includes(a.st)) { if (A.STANDS[a.stand].push) return { k: ['un_notready'], q: ['req_push'] }; if (!a.clr) { a.clr = true; a.sq = a.sqAs = a.sqAs || a.sqk; } a.st = 'STARTED'; a.readyT = this.t + 45; a.taxiPend = c; a.wait = null; return { k: ['rb_start'] }; } if (a.st === 'PUSH' || (a.st === 'STARTED' && this.t < a.readyT - 4 && !o.ai)) { a.taxiPend = c; const h = c.to && c.to.type === 'hold' && c.to.id || DEFHOLD[a.rwy]; const dn = c.to && c.to.type === 'deice' ? 'S' + (c.to.id === '51' ? '51' : '50') : (A.DEP[a.rwy][h] || A.DEP[a.rwy][DEFHOLD[a.rwy]]).node, z = this.taxiPlan(a, [[dn]], via); no = z.no; way = this.fullVia(z.r, via, h); const t = z.turn && !(z.turn.re && this.rePush(a, z.turn.dir)); if (z.turn) this.tugNote(a, z.turn.dir); return { k: un().concat(c.to && c.to.type === 'deice' ? ['to_deice' + (c.to.id === '51' ? '51' : '50')] : ['taxi_hp', 'tw:' + h, 'rw' + a.rwy], vk(), sh(), t ? ['turn1'] : []) }; }
      if (!['STARTED', 'TAXIREQ', 'TAXI', 'HOLD'].includes(a.st)) return this.where(a); if (c.rwy && c.rwy !== a.rwy && A.DEP[c.rwy]) { a.rwy = c.rwy; this.planSid(a); }
      if (c.to && c.to.type === 'deice') { const id = c.to.id === '51' ? '51' : c.to.id === '50' ? '50' : this.deiceFree(); const z = this.taxiPlan(a, [['S' + id]], via), r = z.r; if (!r) return { k: ['un_route'], q: ['cf_route'] }; no = z.no; if (z.turn) { this.turnAround(a, z.turn.dir, z.turn.rx); this.tugNote(a, z.turn.dir); a.taxiPend = c; way = this.fullVia(r, via); return { k: un().concat('to_deice' + id, vk(), 'turn1') }; } a.path = mkPath(r.pts, r.segs); a.s = 0; a.lim = null; a.limKind = null; a.st = 'TAXI'; a.dgoal = 'deice'; a.dst = id; a.wait = null; a.hold = false; a.leftStand = true; a.offT = a.offT || this.t; way = this.fullVia(r, via); return { k: un().concat('to_deice' + id, vk()) }; }
      if (a.deice && !a.deDone && !o.ai) return { k: ['negative'], q: ['taxi_deice'] };
      let h = c.to && c.to.type === 'hold' ? c.to.id : null; if (h && !A.DEP[a.rwy][h]) { if (A.HOLDS[h] || /^A\d?$/.test(h)) { const alt = h === 'A' ? DEFHOLD[a.rwy] : null; if (alt) h = alt; else if (h !== 'A2' || !A.DEP[a.rwy].A1) return { q: ['cf_hp'] }; } else return { q: ['cf_hp'] }; } if (!h) h = DEFHOLD[a.rwy]; const tgt = h === 'A2' ? 'A1' : h; const z = this.taxiPlan(a, [[A.DEP[a.rwy][tgt].node]], via), r = z.r; if (!r) return { k: ['un_route'], q: ['cf_route'] }; no = z.no; if (z.turn) { this.turnAround(a, z.turn.dir, z.turn.rx); this.tugNote(a, z.turn.dir); a.taxiPend = c; way = this.fullVia(r, via, h); return { k: un().concat('taxi_hp', 'tw:' + h, 'rw' + a.rwy, vk(), sh(), 'turn1') }; }
      let hn = h; if (this.maybeErr(a, 'TAXI', 'punkt')) { const alt = Object.keys(A.DEP[a.rwy]).find(x => x !== h); if (alt) { hn = alt; a.badRb.txt = 'punkt ' + alt + ' zamiast ' + h; } else a.badRb = null; }
      a.path = mkPath(r.pts, r.segs); a.s = 0; a.holdN = h; a.lim = A.project(r.pts, A.HOLDS[h]).at - 2; a.limKind = 'hold'; a.st = 'TAXI'; a.dgoal = null; a.hold = false; a.wait = null; a.rdySaid = false; a.leftStand = true; a.offT = a.offT || this.t; way = this.fullVia(r, via, h); if (c.short) this.applyShort(a, c.short); return { k: un().concat('taxi_hp', 'tw:' + hn, 'rw' + a.rwy, vk(), sh()) };
    }
    tugNote(a, dir) { if (this.mine(a.f)) this.logit('SYS', a.cs + ': podana droga prowadzi na ' + (dir === 180 ? 'zachód' : 'wschód') + ', holownik ustawia samolot nosem w tę stronę.', 'sys'); }
    toNode(a, node, via) { const s = this.whereStart(a); if (!s) return null; return A.route(s, node, via) || (via.length ? A.route(s, node, []) : null); }
    hasRoute(a) { return !!this.toNode(a, A.DEP[a.rwy][DEFHOLD[a.rwy]].node, []); }
    deiceFree() { const u = this.ac.filter(b => b.st === 'DEICE' || b.dgoal === 'deice').map(b => b.deStand || b.dst); return u.includes('50') && !u.includes('51') ? '51' : '50'; }
    applyShort(a, sh) { if (!sh || sh.type === 'rwy' || !sh.id) return; const seg = a.path.segs.find(g => g.name === sh.id && g.b > a.s + 5); let s = null; if (seg) s = seg.a - 38; else { for (let d = a.s; d < a.path.len; d += 6) { const q = at(a.path, d); if (A.edges.some(e => e.name === sh.id && e.pts.some(p => hyp(p[0] - q.x, p[1] - q.y) < 9))) { s = d - 40; break; } } } if (s !== null) { a.lim2 = a.lim; a.kind2 = a.limKind; a.lim = Math.max(a.s + 2, s); a.limKind = 'short'; } }
    c_SHORT(a, c) { if (c.id && /^\d/.test(c.id)) { return { k: ['hsh' + (A.DEP[c.id] ? c.id : a.rwy)] }; } if (a.path && c.id) this.applyShort(a, { type: 'twy', id: c.id }); else a.hold = true; return { k: c.id ? ['hsh', 'tw:' + c.id] : ['holdpos'] }; }
    c_HOLD(a, c) { if (a.st === 'TKOF') return this.c_CANCELTO(a, c); if (['TAXI', 'TAXIIN', 'PUSH', 'LINEUP'].includes(a.st)) a.hold = true; a.stby = true; a.nagT = this.t; return { k: [c.imm ? 'stopping' : 'holdpos'] }; }
    c_CONT(a) { if (a.st === 'FINAL' || a.st === 'INB') return this.c_CONTAPP(a, {}); if (a.st === 'HOLD' || a.st === 'LINED') return { k: ['holdpos'] }; const held = a.hold; a.hold = false; a.stby = false; a.giveTo = null; if (a.limKind === 'short' && !(held && a.lim - a.s > 4)) { a.lim = a.lim2; a.limKind = a.kind2; } if (a.st === 'VACD') return this.c_TAXI(a, { via: [], to: null }, [], {}); if (['STARTED', 'TAXIREQ'].includes(a.st)) return this.c_TAXI(a, { via: [], to: null }, [], {}); return { k: ['conttaxi'] }; }
    near(a, who) { let b = null; for (const x of this.ac) { if (x === a || !this.ground(x) || ['GATE', 'CLRREQ', 'CLRD', 'PUSHREQ', 'ONSTAND'].includes(x.st)) continue; if (who && x.al !== who && x.T[8] !== who && !(who === 'lgt' && x.vfr)) continue; const d = hyp(x.x - a.x, x.y - a.y); if (d < 900 && (!b || d < b.d)) b = { x, d }; } return b && b.x; }
    whoKey(b) { return b && F.AIRL[b.al] ? F.AIRL[b.al].key : 't_tfc'; }
    who(b) { return b.vfr ? { ces: 'Cessna', pip: 'Piper', dia: 'Diamond', hel: 'helicopter' }[b.T[8]] || 'light aircraft' : F.AIRL[b.al].tel; }
    c_GIVEWAY(a, c) { const b = this.near(a, c.who) || this.near(a); if (!b) return { k: ['notraf'] }; a.giveTo = b.id; a.giveT = this.t; a.giveMin = undefined; if (a.hold) a.hold = false; return { k: ['giveway', this.whoKey(b)] }; }
    c_FOLLOW(a, c) { const b = this.near(a, c.who) || this.near(a); if (!b) return { k: ['notraf'] }; a.giveTo = b.id; a.giveT = this.t; a.hold = false; return { k: ['follow', this.whoKey(b)] }; }
    canLine(a) { return a.dir === 'D' && ['HOLD', 'TAXI'].includes(a.st) && a.path && a.limKind === 'hold'; }
    toRunway(a, bt) { const d = a.rwy === '29' ? -1 : 1; const p = a.path; const end = p.pts[p.pts.length - 1]; let pts = p.pts.slice(); if (bt && a.rwy === '11') { const c = A.chain(['h63', 'r196', 'r152']); const i = p.pts.findIndex(q => hyp(q[0] - 255, q[1] - 63) < 1); pts = p.pts.slice(0, i + 1).concat(c.pts.slice(1), A.TURNPAD.slice(1), [[200, 0]]); } else pts.push([end[0] + d * 42, 0]); const s = a.s; a.path = mkPath(pts, p.segs.concat([{ name: 'RWY', a: p.len, b: p.len + 60 }])); a.s = s; a.lim = null; a.limKind = null; a.hold = false; }
    c_LINEUP(a, c) {
      if (a.st === 'LINEUP' || a.st === 'LINED') return { k: ['luaw' + a.rwy] }; if (!this.canLine(a)) return this.where(a); if (c.rwy && c.rwy !== a.rwy) return { q: ['cf_rwy'] }; const n = this.nextArr(); if (c.behind) { let b = null; for (const x of this.ac) if (x.dir === 'A' && ['INB', 'FINAL', 'FLARE', 'ROLL'].includes(x.st) && !x.ga && (!c.behind.who || x.al === c.behind.who || x.T[8] === c.behind.who || (c.behind.who === 'lgt' && x.vfr)) && x.dtg < 14 * NM) { const t = x.st === 'FLARE' ? -1 : x.st === 'ROLL' ? (c.behind.who ? -1 : 4200) : x.dtg; if (!b || t < b.t) b = { x, t }; } if (c.behind.kind === 'dep') { const y = this.ac.find(x => ['LINEUP', 'LINED', 'TKOF'].includes(x.st)); if (y) b = { x: y }; } if (!b) return { k: ['notraf'] }; a.cond = { id: b.x.id, kind: c.behind.kind }; a.wait = null; a.stby = true; return { k: [c.behind.kind === 'dep' ? 'beh_dep' : 'beh_land', this.whoKey(b.x), 'lub' + a.rwy] }; }
      if (n && n.d < 1.4 && n.a.st !== 'ROLL') { return { k: ['unable', 't_tfc', 'short'] }; } this.lineup(a, c.bt); return { k: [c.bt && a.rwy === '11' ? 'bktrk' : 'luaw' + a.rwy] };
    }
    lineup(a, bt) { this.toRunway(a, bt); a.st = 'LINEUP'; a.wait = null; a.cond = null; a.wait2 = this.t; }
    c_TAKEOFF(a, c) {
      if (c.rwy && c.rwy !== a.rwy) return { q: ['cf_rwy'] }; if (a.st === 'TKOF') return { k: ['roger'] }; const n = this.nextArr(), ahead = this.rwyAhead(a); if (!['LINED', 'LINEUP'].includes(a.st) && !this.canLine(a)) return this.where(a);
      if (ahead.length && !ahead.every(b => b.st === 'TKOF' && b.v > 65)) { this.score.inc++; this.alert('RWY', 'Zgoda na start przy zajętym pasie: ' + ahead[0].cs, a); return { k: ['unable', 'ga_rwy'] }; } if (n && n.d < (a.st === 'LINED' ? .9 : 1.9) && n.a.rwy === a.rwy) return { k: ['unable', 't_tfc', 'short'] };
      { const g = this.depGap(a); if (g.left > 0) this.alert('SEP', (g.wake ? 'Ślad aerodynamiczny: lekki samolot potrzebuje 2 minut za cięższym' : 'Mały odstęp za poprzednim startem') + ' (minęło ' + Math.round(this.t - this.lastDep.t) + ' s)', a); } if (a.st !== 'LINED' && a.st !== 'LINEUP') this.toRunway(a, false); const lined = a.st === 'LINED'; a.st = 'TKOF'; a.wait = null; a.cond = null; a.spool = lined ? (c.imm ? 1 : 4 + this.rng() * 3) : 0; if (lined) a.path = null; a.v = a.v || 0; return { k: [(c.imm ? 'cito' : 'cto') + a.rwy] };
    }
    c_CANCELTO(a) { if (a.st === 'TKOF') { if (a.v < 46) { if (a.path) { a.path.lenStop = 1; a.st = 'LINEUP'; } else a.rej = true; a.wait = 'TKOF'; a.waitAt = this.t; return { k: ['stopping'] }; } return { k: ['unable', 'airborne'] }; } a.stby = true; return { k: ['cancel_to'] }; }
    c_LAND(a, c) { if (a.dir !== 'A') return this.ground(a) ? this.where(a) : { q: ['cf_us'] }; if (!['INB', 'FINAL', 'FLARE'].includes(a.st) || a.ga) return { k: ['roger'] }; if (c.rwy && c.rwy !== a.rwy) return { q: ['cf_rwy'] }; a.clrLand = true; a.wait = null; return { k: ['ctl' + a.rwy] }; }
    c_CONTAPP(a, c) { if (a.dir !== 'A') return null; a.wait = null; a.cont = true; const k = [c.rwy ? 'cont' + a.rwy : 'cont']; if (c.num === '2') k.push('num2'); return { k }; }
    c_GOAROUND(a) { if (a.dir === 'A' && ['INB', 'FINAL', 'FLARE'].includes(a.st) && !a.ga) { this.goAround(a, null); return { k: ['ga'] }; } return { k: ['roger'] }; }
    /* samolot stojący na pasie zjeżdża z niego zamiast startować */
    backOff(a, via) {
      if (a.st === 'LINEUP') { a.backT = via || 1; return null; } const d = a.rwy === '29' ? -1 : 1, l = A.EXITS[a.rwy].filter(X => (X.at - a.x) * d > 90).sort((x, y) => (x.at - y.at) * d), X = l.find(x => x.n === via) || l[0]; if (!X) return null; const E = A.exitPath(a.rwy, X.n, this.goals(a.stand)), L0 = Math.abs(a.x - E.path.pts[0][0]);
      a.path = mkPath([[a.x, 0]].concat(E.path.pts), [{ name: 'RWY', a: 0, b: L0 }].concat(E.path.segs.map(g => ({ name: g.name, a: g.a + L0, b: g.b + L0 })))); a.s = 0; a.v = 0; a.st = 'ROLL'; a.back = true; a.backT = null; a.exit = X.n; a.exitAt = L0; a.exitV = 7; a.dec = .6; a.holdAt = E.hold + L0; a.lim = a.holdAt + a.T[2] + 27; a.rx = a.x - d * a.T[2]; a.ry = 0; a.wait = null; a.cond = null; a.hold = false; a.goal = null; return X.n;
    }
    c_VACATE(a, c) { if (['LINED', 'LINEUP'].includes(a.st)) { const x = this.backOff(a, c.via); return { k: x ? ['wvac', 'tw:' + x] : ['wilco'] }; } if (a.dir !== 'A') return null; if (['VACD', 'TAXIIN'].includes(a.st)) return { k: ['vac'] }; if (c.via && A.EXITS[a.rwy].some(e => e.n === c.via)) { a.exitPref = c.via; if (a.st === 'ROLL') { const X = A.EXITS[a.rwy].find(e => e.n === c.via), rx = Math.abs(X.at - a.x); const d = a.rwy === '29' ? a.x - X.at : X.at - a.x; if (d < 60 || (a.v * a.v - X.v * X.v) / (2 * d) > 2.6 * this.wx.cur.mu) return { k: ['un_exit'] }; if (X.n !== a.exit) { const E = A.exitPath(a.rwy, X.n, this.goals(a.stand)); const L0 = rx; a.path = mkPath([[a.x, 0]].concat(E.path.pts), [{ name: 'RWY', a: 0, b: L0 }].concat(E.path.segs.map(g => ({ name: g.name, a: g.a + L0, b: g.b + L0 })))); a.s = 0; a.exit = X.n; a.exitAt = L0; a.exitV = X.v; a.dec = Math.max(1.2, (a.v * a.v - X.v * X.v) / (2 * d)); a.holdAt = E.hold + L0; a.lim = a.holdAt + a.T[2] + 27; } } return { k: ['wvac', 'tw:' + c.via] }; } return { k: ['wilco'] }; }
    c_EXPED(a) { a.exp = true; return { k: ['exped'] }; }
    c_FREQ(a, c) {
      const f = c.to; a.lastF = a.f; if (f === 'DEICE') return { k: ['f_dice'], bye: true }; if (f === 'APP') { if (!(a.st === 'AIRB' || a.ga || a.st === 'DEPD')) { if (a.dir === 'D') { a.wait = null; return { k: ['roger'] }; } } this.retune(a, 'APP'); if (a.st === 'AIRB') a.st = 'DEPD'; return { k: ['f_app'], bye: true }; }
      if (f === 'TWR') { if (this.o.pos === 'BOTH') { a.wait = null; return { k: ['f_twr'] }; } this.retune(a, 'TWR'); return { k: ['f_twr'], bye: true }; } if (['INB', 'FINAL', 'FLARE', 'ROLL'].includes(a.st)) { a.afterVac = 'GND'; a.vacSaid = true; const chk = () => { if (['VACD', 'TAXIIN'].includes(a.st)) this.retune(a, 'GND', 3); else if (a.st !== 'GONE' && !a.ga) a.afterChk = chk; }; a.afterChk = chk; return { k: ['f_gnd'], bye: true }; } if (this.o.pos === 'BOTH') { a.wait = null; return { k: ['f_gnd'] }; } this.retune(a, 'GND'); return { k: ['f_gnd'], bye: true };
    }
    c_INFO(a, c, all) { a.info = c.l; const k = ['info:' + c.l, 'copied']; return { k }; }
    c_QNH(a, c, all) { return { k: ['qnh'].concat(P.digits(c.q)) }; }
    c_SQUAWK(a, c) { const s = this.hearSq(a, c.sq); if (!s) return { q: ['cf_sq'] }; this.takeSq(a, s); return { k: ['sq'].concat(P.digits(s)) }; }
    c_IDENT(a) { a.ident = this.t + 18; return { k: ['ident'] }; }
    c_ALT(a, c) { const ft = c.ft || c.fl * 100; if (ft && (a.dir === 'D' || a.ga)) a.altClr = ft; return { k: [c.up === false ? 'descend' : 'climb'].concat(c.fl ? ['fl', ...P.digits(c.fl)] : ft ? ['alt', ...P.altKeys(ft)] : []) }; }
    vector(a, h) { if (!a.path || !(a.st === 'AIRB' || a.ga)) return; const m = A.hdgToAng(h), c = Math.cos(a.a), n = Math.sin(a.a), p1 = [a.x + c * 1500, a.y + n * 1500]; a.path = mkPath(smooth([[a.x, a.y], p1, [p1[0] + Math.cos(m) * 40 * NM, p1[1] + Math.sin(m) * 40 * NM]], 2100)); a.s = 0; a.vec = a.vecd = true; }
    c_HDG(a, c) { if (c.h && !c.rwy) this.vector(a, c.h); return { k: c.rwy ? ['rwyhdg'] : [c.side === 'L' ? 'left' : c.side === 'R' ? 'right' : 'hdg', c.side ? 'hdg' : null, ...P.digits(pad(c.h, 3)), 'degrees'].filter(Boolean) }; }
    c_SPD(a, c) { return { k: c.min ? ['minspd'] : ['spd', ...P.digits(c.v), 'knots'] }; }
    /* odstęp między startami: lekki za cięższym 2 minuty (ślad aerodynamiczny), lekki za lekkim krócej */
    depGap(a) { const d = this.lastDep; if (!d || d.id === a.id) return { left: 0 }; const l = a.T[3] === 'L', pl = d.w === 'L', need = l ? (pl ? 18 : 112) : pl ? 48 : 55; return { left: Math.max(0, need - (this.t - d.t)), wake: l && !pl }; }
    gapTxt(a) { const g = this.depGap(a); return g.left > 1 ? (g.wake ? 'ślad aerodynamiczny za cięższym samolotem, poczekaj ' : 'mały odstęp za poprzednim startem, poczekaj ') + Math.ceil(g.left) + ' s' : null; }
    c_SEQ(a, c) { return a.dir === 'A' && ['INB', 'FINAL'].includes(a.st) ? this.c_CONTAPP(a, { num: String(c.n) }) : { k: ['roger'] }; }
    c_TRAFF(a) { return { k: [this.wx.cur.vis >= 5000 && this.rng() < .75 ? 'traf' : 'notraf'] }; }
    c_REPORT(a, c) { a.rep = c.what; if (c.what === 'ready') a.stby = true; return { k: ['wilco'] }; }
    c_EXPECT(a, c) { a.stby = true; a.nagT = this.t; if (a.wait === 'CLR') return { k: ['wclr'] }; if (c.stand && A.STANDS[c.stand] && a.dir === 'A') { a.stand = c.stand; return { k: ['expect', 'st:' + c.stand] }; } return { k: ['roger'] }; }
    c_STANDBY(a) { a.stby = true; a.nagT = this.t; return { k: ['standby'] }; }
    c_SAYAG(a) { return a.lastKeys ? { k: a.lastKeys.filter(k => !/^cs/.test(k)) } : null; }
    c_RBOK(a) { a.badRb = null; return this.rng() < .25 ? { k: ['thanks'] } : null; }
    c_RADIO(a) { return { k: ['five'] }; }
    /* pytania kontrolera */
    c_ASK(a, c) {
      const D = n => P.digits(n), air = !this.ground(a), d = clamp(Math.round(a.dtg / NM), 1, 14); switch (c.what) {
        case 'alt': return air ? { k: ['alt', ...P.altKeys(Math.max(100, Math.round(a.alt / 100) * 100))] } : { k: ['ngnd'] };
        case 'pos': if (a.st === 'HOLD') return { k: ['hp', 'tw:' + a.holdN] }; if (['LINEUP', 'LINED', 'TKOF', 'ROLL'].includes(a.st)) return { k: ['onrwy'] }; if (a.st === 'FINAL' || a.st === 'INB') return { k: d > 1 ? ['mi:' + d, 'onfin'] : ['short'] }; if (a.st === 'AIRB' || a.ga) return { k: ['airborne', 'alt', ...P.altKeys(Math.max(100, Math.round(a.alt / 100) * 100))] }; if (a.st === 'VACD') return { k: ['vac_via', 'tw:' + (a.exit || 'E')] }; if (a.st === 'PUSH') return { k: ['npush'] }; if (a.st === 'TAXI' || a.st === 'TAXIIN') { const s = a.path && a.path.segs.find(g => a.s >= g.a && a.s < g.b); return { k: s && P.P['tw:' + s.name] ? ['txing', 'tw:' + s.name] : ['txing'] }; } return { k: ['onstand', 'st:' + a.stand] };
        case 'pob': return { k: D(a.pob).concat('pobon') };
        case 'fuel': return { k: D(Math.max(40, Math.round(((a.fpl ? a.fpl.end - (a.dir === 'A' ? a.fpl.eet : 0) : 180) - (a.airT ? (this.t - a.airT) / 60 : 0)) / 5) * 5)).concat('minutes') }; case 'type': return P.P['ty:' + a.type] ? { k: ['ty:' + a.type] } : { k: ['copied'] }; case 'spd': return { k: ['spd', ...D(Math.round((air ? a.v / KT : a.v / KT) / 10) * 10), 'knots'] }; case 'stand': return { k: ['st:' + a.stand] }; case 'sq': return a.sq ? { k: ['sq', ...D(a.sq)] } : a.clr ? { q: ['cf_sq'] } : { k: ['negative', 'wclr'] }; case 'qnh': return { k: ['qnh', ...D(this.atis.M.q)] }; case 'info': return { k: a.info ? c.l && c.l !== a.info ? ['negative', 'info:' + a.info] : ['affirm', 'info:' + a.info] : ['negative'] };
        case 'rwy': return { k: [air && a.dtg < Math.min(9, this.wx.cur.vis / NM) * NM ? 'rwys' : 'ga_vis'] }; case 'traf': return { k: [this.wx.cur.vis >= 5000 && this.rng() < .8 ? 'traf' : 'notraf'] }; case 'slot': return a.slot ? { k: ['slot', ...this.hhmm(a.slot)] } : { k: ['negative'] }; case 'dest': return a.dir === 'D' ? { k: ['rc:' + a.city] } : this.again(a); case 'from': if (a.dir === 'A') { this.sayText(a, 'We are coming from ' + F.city(a.city) + ', ' + F.spoken(a.cs) + '.'); return { stop: true }; } return { k: ['onstand', 'st:' + a.stand] }; default: return this.again(a); }
    }
    /* powtórzenie prośby: „go ahead”, „say intentions” */
    again(a) { const S = A.STANDS[a.stand] || {}; const k = { CLR: ['st:' + a.stand, 'info:' + a.info, 'rc:' + a.city], PUSH: [S.push ? 'req_push' : 'req_start'], TAXI: a.dir === 'A' ? ['vac', 'req_taxi'] : [a.deice && !a.deDone ? 'taxi_deice' : 'req_taxi'], LINEUP: ['hp', 'tw:' + a.holdN, 'ready_dep'], TKOF: ['ready_dep'], LAND: d(this, a), FREQ: ['rem_inst'], APP: ['conf_app'], RET: ['ret'] }[a.wait]; return k ? { k } : { k: [a.dir === 'D' ? 'ready_dep' : 'roger'] }; function d(s, a) { const n = clamp(Math.round(a.dtg / NM), 1, 14); return n > 1 ? ['mi:' + n, 'onfin'] : ['short', 'conf_land']; } }
    c_GOAHEAD(a) { return a.wait === 'PUSH' ? this.c_PUSH(a, { push: true, start: true }, []) : this.again(a); }
    c_APPROVED(a) { if (a.wait === 'PUSH') return this.c_PUSH(a, { push: true, start: true }, []); if (a.wait === 'TAXI') return this.c_TAXI(a, { via: [] }, [], {}); if (a.wait === 'RET') return this.c_TAXI(a, { to: { type: 'stand', id: a.stand }, via: [] }, [], {}); return { k: ['thanks'] }; }
    c_AFFIRM(a) { if (a.wait === 'APP' || (a.askApp && a.st === 'AIRB')) { this.retune(a, 'APP'); a.st = 'DEPD'; return { k: ['f_app'], bye: true }; } return { k: ['roger'] }; }
    c_NEG(a) { a.stby = true; return { k: ['copied', 'standby'] }; }
    c_ROGER(a) { if (a.evt && a.wait === 'LAND') a.nagT = this.t; return null; }
    c_NOTE(a) { a.nagT = this.t; return { k: ['roger'] }; }
    c_GREET(a) { return { k: ['hello'] }; }
    c_BYE() { return null; }
    c_DISREG() { return { k: ['roger'] }; }
    c_ASKREADY(a) { if (a.dir === 'A' || a.st === 'AIRB') return { k: ['affirm'] }; const ok = ['HOLD', 'LINED', 'PUSHREQ', 'TAXIREQ', 'CLRREQ'].includes(a.st); return { k: ok ? ['affirm', 'rdy'] : ['negative', 'one_min'] }; }
    c_TOW(a) { this.tow(a); return { k: ['roger'] }; }

    /* ---------- kontrolerzy AI ---------- */
    pathAhead(a) { const out = []; if (!a.path) return out; for (let s = a.s; s <= a.path.len; s += 22) { const q = at(a.path, s); out.push([q.x, q.y, q.a]); if (a.limKind === 'hold' && s > a.lim) break; } return out; }
    conflict(a, pts) { for (const b of this.ac) { if (b === a || !this.ground(b)) continue; const ask = b.st === 'STARTED' || b.st === 'TAXIREQ'; if (ask && !b.offT) continue; if (b.st === 'PUSH' || ask) { const e = b.st === 'PUSH' && b.path ? b.path.pts[b.path.pts.length - 1] : null; if (pts.some(p => hyp(p[0] - b.x, p[1] - b.y) < 42 || (e && hyp(p[0] - e[0], p[1] - e[1]) < 42))) return b; continue; } if (!['TAXI', 'TAXIIN'].includes(b.st)) continue; const q = this.pathAhead(b); for (const u of pts) for (const w of q) if (hyp(u[0] - w[0], u[1] - w[1]) < 14 && Math.abs(A.wrap(u[2] - w[2])) > 2) return b; } return null; }
    pushBlocked(a, dir) { return !!this.pushBlockedBy(a, dir); }
    pushBlockedBy(a, dir) { const p = this.pushPath(a, dir).pts, e = p[p.length - 1]; return this.ac.find(b => b !== a && ['TAXI', 'TAXIIN'].includes(b.st) && b.path && this.pathAhead(b).some(q => hyp(q[0] - e[0], q[1] - e[1]) < 45 || p.some(w => hyp(q[0] - w[0], q[1] - w[1]) < 30))); }
    tryTaxi(a, cmd) { const keep = Object.assign({}, a), old = a.path; this.c_TAXI(a, cmd, [], { ai: true }); if (['TAXI', 'TAXIIN'].includes(a.st) && a.path !== old && !this.conflict(a, this.pathAhead(a))) return true; for (const k of Object.keys(a)) if (!(k in keep)) delete a[k]; Object.assign(a, keep); return false; }
    aiGnd() {
      for (const a of this.ac) {
        if (a.vfr) { if (a.hold && a.towT && !a.towD && this.t - a.towT > 35) { a.hold = false; a.towT = 0; } continue; }
        if (a.hold && a.towT && !a.towD && this.t - a.towT > 35) { a.hold = false; a.towT = 0; }
        if (a.dir === 'D') {
          if (a.st === 'CLRD' && this.t >= Math.max(a.readyT || 0, a.eobt - 60)) { const S = A.STANDS[a.stand]; if (!S.push) { a.st = 'STARTED'; a.readyT = this.t + 60; } else if (!this.ac.some(b => b !== a && ['PUSH', 'STARTED'].includes(b.st) && b.stand && A.STANDS[b.stand].lt === S.lt && Math.abs(A.STANDS[b.stand].p[0] - S.p[0]) < 170)) { const d = S.face !== undefined ? S.face : a.rwy === '29' ? 0 : 180; if (!this.pushBlocked(a, d)) this.startPush(a, d); } }
          else if (['STARTED', 'TAXIREQ'].includes(a.st) && this.t >= a.readyT && (this.aiT || 0) < this.t) { const ic = this.wx.icing() && !a.deDone; if (!this.hasRoute(a)) this.turnAround(a, Math.cos(a.a) > 0 ? 180 : 0); else if (this.tryTaxi(a, ic ? { to: { type: 'deice', id: this.deiceFree() }, via: [] } : { to: { type: 'hold', id: DEFHOLD[a.rwy] }, via: [] })) this.aiT = this.t + 6; }
          else if ((a.st === 'HOLD' || (a.st === 'TAXI' && a.limKind === 'hold' && a.lim - a.s < 260)) && a.f === 'GND') this.retune(a, 'TWR', 3);
        } else if (a.st === 'VACD' && a.f === 'GND' && this.t - a.vacT > 6) this.tryTaxi(a, { to: { type: 'stand', id: a.stand }, via: [] });
        if (a.st === 'VACD' && a.f === 'TWR' && !this.has('TWR')) a.f = 'GND';
      }
    }
    aiTwr() {
      const busy = this.rwyBusy(), n = this.nextArr(); for (const a of this.ac) { if (a.dir === 'A' && a.st === 'FINAL' && !a.clrLand && !a.ga && a.dtg < 5 * NM && !busy.some(b => b !== a && b.st !== 'TKOF')) a.clrLand = true; if (a.vfr) continue; if (a.st === 'VACD' && a.f === 'TWR') this.retune(a, 'GND', 4); if (a.st === 'ROLL' && a.f === 'TWR' && this.mine('GND') && !a.afterChk && a.v < 24) { const chk = () => { if (['VACD', 'TAXIIN'].includes(a.st)) this.retune(a, 'GND', 3); else if (a.st !== 'GONE') a.afterChk = chk; }; a.afterChk = chk; } }
      const h = this.ac.filter(a => a.st === 'HOLD' && a.f === 'TWR').sort((x, y) => x.holdT - y.holdT)[0], L = this.ac.find(a => ['LINEUP', 'LINED'].includes(a.st)); const clear = !busy.filter(b => b !== L).length && !(this.lastDep && this.t - this.lastDep.t < 80) && !(h && this.depGap(h).left) && !(L && this.depGap(L).left); if (L) { if (L.st === 'LINED' && clear && (!n || n.t > 62)) this.c_TAKEOFF(L, {}); return; } if (h && this.t - h.holdT > 5) { const opp = n && n.a.rwy !== h.rwy; if (clear && (!n || n.t > (opp ? 330 : 118))) this.c_TAKEOFF(h, {}); else if (!opp && (!n || n.t > 72 + Math.max(48, busy.some(b => b.st === 'TKOF') ? 112 : this.lastDep ? 82 - (this.t - this.lastDep.t) : 0, busy.some(b => b.st === 'ROLL') ? 60 : 0)) && busy.every(b => (b.st === 'ROLL' && b.v < 32) || (b.st === 'TKOF' && b.v > 30))) this.lineup(h); }
    }
    /* podpowiedzi: następne sensowne polecenia dla samolotu */
    windTxt() { const w = this.wx.inst, g = this.wx.cur.gst; return w.spd < 1.5 ? 'wind calm' : 'wind ' + pad(Math.round(w.dir / 10) * 10 || 360, 3) + ' degrees ' + Math.round(w.spd) + ' knots' + (g > this.wx.cur.spd + 9 ? ' maximum ' + Math.round(g) + ' knots' : ''); }
    routeWarn(a, r) { if (!r) return 'brak drogi w tym kierunku, obróć samolot holownikiem'; const p = mkPath(r.pts), pts = []; for (let s = 0; s <= p.len; s += 22) { const q = at(p, s); pts.push([q.x, q.y, q.a]); } const b = this.conflict(a, pts); return b ? 'z naprzeciwka ' + b.cs : null; }
    suggest(a) {
      if (a.vfr) return this.vfrSuggest(a);
      const c = F.spoken(a.cs), wd = this.windTxt(), o = []; const add = (pl, en, warn) => o.push({ pl, en: c + ', ' + en, warn: warn || null }); const viaOf = r => r ? r.names.filter(n => n !== 'RWY') : []; if (!this.mine(a.f)) return o; if (a.sqAs && a.sq !== a.sqAs && !a.badRb && !['GATE', 'CLRREQ', 'ONSTAND'].includes(a.st)) add(a.sq ? 'Nowy kod transpondera' : 'Podaj kod transpondera', 'squawk ' + a.sqAs); else if (a.noSq && !a.sq) add('Podaj kod transpondera', 'squawk ' + a.sqk);
      if (a.dir === 'D') {
        const S = A.STANDS[a.stand]; const h = DEFHOLD[a.rwy]; let rw = null; const route = () => { let s; if (['STARTED', 'TAXIREQ', 'TAXI', 'HOLD'].includes(a.st)) s = this.whereStart(a); const r = s && A.route(s, A.DEP[a.rwy][h].node, []); if (s) rw = this.routeWarn(a, r); const v = viaOf(r).filter(x => x !== h); return 'taxi to holding point ' + h + ' runway ' + a.rwy + (v.length ? ' via ' + v.join(', ') : ''); };
        if (['GATE', 'CLRREQ'].includes(a.st)) { add('Zezwolenie na lot', 'cleared to ' + F.city(a.city) + ', ' + a.sid.replace(/(\d)/, ' $1') + ' departure, runway ' + a.rwy + ', squawk ' + (a.sqAs || a.sqk)); add('Proszę czekać', 'standby'); }
        if (a.newRwy && ['CLRD', 'PUSHREQ', 'STARTED', 'TAXIREQ', 'PUSH'].includes(a.st)) add('Nowy odlot po zmianie pasa', 're-cleared ' + F.city(a.city) + ', ' + a.sid.replace(/(\d)/, ' $1') + ' departure, runway ' + a.rwy + ', squawk ' + (a.sqAs || a.sqk)); if (a.st === 'CLRD') add('Potwierdzenie poprawne', 'readback correct'); if (a.st === 'PUSHREQ') { const f = S.face !== undefined ? S.face : a.rwy === '29' ? 0 : 180; const pw = S.push && this.pushBlockedBy(a, f); add(S.push ? 'Wypychanie i uruchomienie' : 'Uruchomienie silników', S.push ? 'push-back and start-up approved, facing ' + (f ? 'west' : 'east') : 'start-up approved', pw ? 'przejeżdża tędy ' + pw.cs : null); add('Proszę czekać', 'standby'); }
        if (a.st === 'STARTED' || a.st === 'TAXIREQ' || a.st === 'PUSH') { if (a.wait === 'RET') add('Powrót na stanowisko', 'taxi to stand ' + a.stand); else if (a.deice && !a.deDone) add('Kołowanie do odladzania', 'taxi to de-icing stand ' + this.deiceFree()); else { const t = route(); add('Kołowanie do pasa ' + a.rwy, t, rw); if (rw && /holownik/.test(rw)) add('Holownik obraca', 'push-back approved, facing ' + (Math.cos(a.a) > 0 ? 'west' : 'east')); } }
        if (a.st === 'TAXI') { if (a.hold) add('Kontynuuj kołowanie', 'continue taxi'); else add('Zatrzymaj się', 'hold position'); if (a.f === 'GND') add('Przekaż do wieży', 'contact Tower 118.105'); const b = this.near(a); if (b) add('Ustąp: ' + b.cs, 'give way to the ' + this.who(b)); if (a.f === 'TWR') { add('Start z marszu', wd + ', runway ' + a.rwy + ' cleared for take-off'); add('Zajmij pas', 'line up and wait runway ' + a.rwy); } if (a.noseSaid || a.blk) add('Holownik cofa', 'tow truck will push you back, tug'); }
        if (a.st === 'HOLD') { if (a.f === 'GND') add('Przekaż do wieży', 'contact Tower 118.105'); else { const n = this.nextArr(); const L = this.ac.find(b => b !== a && b.rwy === a.rwy && (['LINEUP', 'LINED'].includes(b.st) || (b.st === 'TKOF' && b.v < 35))); const cl = !this.rwyBusy(a).length && (!n || n.t > 100); if (L) { add('Zajmij pas za startującym', 'behind the departing ' + this.who(L) + ', line up and wait runway ' + a.rwy + ' behind'); add('Czekaj', 'hold position'); } else if (cl) { add('Zgoda na start', wd + ', runway ' + a.rwy + ' cleared for take-off', this.gapTxt(a)); add('Zajmij pas i czekaj', 'line up and wait runway ' + a.rwy); } else if (n && n.d < 5) { add('Zajmij pas za lądującym', 'behind the landing ' + this.who(n.a) + ', line up and wait runway ' + a.rwy + ' behind'); add('Czekaj', 'hold position'); } else { add('Zajmij pas i czekaj', 'line up and wait runway ' + a.rwy); add('Czekaj', 'hold position'); } } }
        if (a.st === 'LINEUP' || a.st === 'LINED') { const h2 = this.rwyAhead(a).filter(b => !(b.st === 'TKOF' && b.v > 65)), n = this.nextArr(); add('Zgoda na start', wd + ', runway ' + a.rwy + ' cleared for take-off', h2.length ? 'pas zajęty, jest na nim ' + h2[0].cs : n && n.d < 2.2 ? 'za blisko ląduje ' + n.a.cs : this.gapTxt(a)); if (h2.length || (n && n.d < 4)) add('Czekaj', 'hold position'); } if (a.st === 'TKOF') add('Przerwij start', 'cancel take-off, I say again cancel take-off'); if (a.st === 'AIRB') add('Przekaż do zbliżania', 'contact Approach 127.280');
      } else {
        if (['INB', 'FINAL'].includes(a.st) && a.f === 'TWR' && !a.ga) { const b = this.rwyBusy(a); const ah = this.ac.filter(x => x !== a && x.dir === 'A' && x.st === 'FINAL' && !x.ga && x.dtg < a.dtg).length; if (!a.clrLand) add('Zgoda na lądowanie', wd + ', runway ' + a.rwy + ' cleared to land', b.length ? 'pas zajęty, jest na nim ' + b[0].cs : ah ? 'przed nim ląduje jeszcze inny samolot' : null); if (!a.clrLand) add('Kontynuuj podejście', 'continue approach runway ' + a.rwy + ', ' + wd); add('Zjazd przez E', 'vacate via ' + (a.rwy === '29' ? 'Echo' : 'Delta')); add('Drugi krąg', 'go around'); if (this.atis.letter !== a.info) add('Nowy ATIS', 'information ' + P.LET[this.atis.letter.charCodeAt(0) - 65] + ' now current, QNH ' + this.atis.M.q); }
        if (a.ga) { add('Procedura i wysokość', 'climb to altitude 5000 feet'); add('Przekaż do zbliżania', 'contact Approach 127.280'); } if (a.st === 'ROLL' || a.st === 'VACD') { if (this.o.pos === 'TWR') add('Przekaż na ziemię', 'contact Ground 131.330'); else { const s = a.st === 'VACD' && A.locate([a.x, a.y], a.a); let r = null; if (s) for (const g of this.goals(a.stand)) { const q = A.route(s, g[0], [], { endAng: g[1] }); if (q && (!r || q.cost < r.cost)) r = q; } const v = viaOf(r); add('Kołowanie na stanowisko ' + a.stand, 'taxi to stand ' + a.stand + (v.length ? ' via ' + v.join(', ') : ''), s ? this.routeWarn(a, r) : null); } add('Przyspiesz', 'expedite vacating'); }
        if (a.st === 'TAXIIN') { if (a.hold) add('Kontynuuj kołowanie', 'continue taxi'); else add('Zatrzymaj się', 'hold position'); const b = this.near(a); if (b) add('Ustąp: ' + b.cs, 'give way to the ' + this.who(b)); if (a.noseSaid || a.blk) add('Holownik cofa', 'tow truck will push you back, tug'); }
      } return o;
    }
  }
  const nextSq = c => String((parseInt(c, 8) + 9) % 4096).replace(/\d+/, n => (+n).toString(8).padStart(4, '0')).replace(/^0/, '1');
  const turn = (a, b, k) => { const d = A.wrap(b - a); return a + clamp(d, -k, k); };
  const headOn = (a, b) => Math.abs(A.wrap(a.a - b.a)) > 2.2;
  // warunkowe zajęcie pasa i przełączenia po zjeździe sprawdzane w każdej sekundzie
  const brain0 = Sim.prototype.brain; Sim.prototype.brain = function () {
    brain0.call(this); for (const a of this.ac) {
      if (a.afterChk) { const f = a.afterChk; a.afterChk = null; f(); }
      if (a.cond && a.st === 'HOLD') { const b = this.get(a.cond.id); const ok = !b || b.st === 'GONE' || b.ga || (a.cond.kind === 'dep' ? b.st === 'AIRB' || (b.st === 'TKOF' && b.v > 35) : ['ROLL', 'VACD', 'TAXIIN', 'ONSTAND'].includes(b.st) && (b.x - a.path.pts[a.path.pts.length - 1][0]) * (a.rwy === '29' ? -1 : 1) > 60); if (ok) this.lineup(a); }
      if (a.st === 'LINED' && !a.wait && a.linedAt && this.t - a.linedAt > 45 && this.mine(a.f)) { a.wait = 'TKOF'; a.waitAt = this.t; a.nagT = this.t; }
      if (this.t - (a.trT || 0) > 3) { a.trT = this.t; a.trail.push([a.x, a.y]); if (a.trail.length > 14) a.trail.shift(); }
    }
  };
  G.SIM = { Sim, mkPath, at, NM, KT };
})(typeof globalThis !== 'undefined' ? globalThis : window);
