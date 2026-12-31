/* Pogoda: scenariusze, płynna zmiana warunków, METAR / SPECI, ATIS (tekst + klucze głosu). */
(function (G) {
  'use strict';
  // [minuta, kierunek, prędkość kt, porywy, widzialność m, zjawiska, zachmurzenie, podstawa ft, temp, punkt rosy, QNH]
  const SC = {
    real: { n: 'Dziś 31.12 – prawdziwy METAR', d: 'Start z depeszy EPGD z 31.12.2026, 06:00 UTC. Potem deszcz, front i skręt wiatru na zachód.', k: [[0, 200, 7, 0, 10000, '-RA', 'BKN', 1100, 5, 5, 996], [45, 210, 9, 0, 8000, '-RA', 'BKN', 900, 5, 5, 995.3], [85, 220, 11, 0, 4500, 'RA BR', 'OVC', 700, 5, 5, 994.6], [125, 245, 14, 25, 6000, 'RA', 'BKN', 900, 4, 3, 995.4], [165, 270, 16, 27, 10000, '-SHRA', 'BKN', 1800, 4, 1, 997.5], [225, 285, 14, 0, 10000, '', 'SCT', 2800, 3, 0, 1000], [300, 295, 11, 0, 10000, '-SHSN', 'BKN', 2200, 1, -1, 1003.5], [360, 310, 8, 0, 10000, '', 'FEW', 3000, -1, -4, 1007]] },
    west: { n: 'Silny zachodni wiatr', d: 'Porywy do 38 kt, uskok wiatru na podejściu, pas 29.', k: [[0, 280, 21, 33, 10000, '-SHRA', 'BKN', 1900, 7, 3, 992], [40, 270, 24, 38, 7000, 'SHRA', 'BKN', 1500, 6, 3, 991], [90, 290, 22, 35, 10000, '', 'SCT', 2600, 6, 1, 994], [180, 300, 16, 26, 10000, '', 'SCT', 3200, 5, 0, 999]] },
    east: { n: 'Wschodni wiatr – pas 11', d: 'Wiatr od morza, starty i lądowania na 11, podejście RNP.', k: [[0, 90, 12, 0, 10000, '', 'SCT', 2400, 4, 0, 1024], [60, 100, 14, 0, 9000, '', 'BKN', 1700, 3, 1, 1023], [130, 110, 10, 0, 6000, 'HZ', 'BKN', 1300, 3, 1, 1022], [200, 80, 6, 0, 10000, '', 'FEW', 3000, 2, -1, 1022]] },
    snow: { n: 'Zima – śnieg i odladzanie', d: 'Opad śniegu, słabsze hamowanie, samoloty proszą o odladzanie na płycie 5.', k: [[0, 330, 10, 0, 3500, '-SN', 'BKN', 1100, -2, -3, 1003], [30, 340, 12, 0, 1800, 'SN', 'OVC', 700, -2, -3, 1002], [65, 350, 13, 22, 1000, 'SN', 'OVC', 400, -3, -4, 1002], [105, 10, 9, 0, 3000, '-SN', 'BKN', 1200, -4, -5, 1004], [160, 20, 6, 0, 9000, '-SHSN', 'SCT', 2000, -6, -8, 1008], [220, 40, 4, 0, 10000, '', 'FEW', 3000, -9, -11, 1012]] },
    fog: { n: 'Mgła – procedury LVP', d: 'RVR spada poniżej 550 m, ILS kategorii III na pasie 29.', k: [[0, 60, 3, 0, 1500, 'BR', 'BKN', 400, 3, 3, 1018], [18, 50, 2, 0, 500, 'FG', 'VV', 200, 3, 3, 1018], [45, 40, 2, 0, 200, 'FG', 'VV', 100, 2, 2, 1018], [100, 30, 3, 0, 350, 'FG', 'VV', 100, 2, 2, 1018], [140, 20, 4, 0, 1200, 'BR', 'BKN', 300, 3, 3, 1018], [200, 350, 6, 0, 5000, 'BR', 'SCT', 900, 4, 3, 1019], [260, 340, 7, 0, 10000, '', 'FEW', 2500, 5, 2, 1020]] },
    cavok: { n: 'CAVOK – spokojny dzień', d: 'Bezchmurnie, słaby wiatr. Dobre na pierwszy raz.', k: [[0, 310, 6, 0, 10000, '', '', 0, 9, 1, 1027], [90, 290, 8, 0, 10000, '', '', 0, 11, 1, 1026], [200, 270, 9, 0, 10000, '', 'FEW', 4500, 11, 2, 1024]] },
    storm: { n: 'Letnia burza', d: 'Burza przechodzi przez lotnisko: nagły wiatr, ulewa, zmiana pasa.', k: [[0, 140, 7, 0, 10000, '', 'SCT', 3500, 26, 17, 1009], [25, 130, 9, 0, 10000, '', 'BKNCB', 3000, 26, 18, 1008], [45, 240, 18, 32, 5000, 'TSRA', 'BKNCB', 2000, 21, 18, 1010], [60, 270, 24, 42, 2000, '+TSRA', 'BKNCB', 1200, 18, 17, 1012], [85, 280, 12, 0, 8000, '-RA', 'BKN', 2200, 17, 15, 1012], [130, 290, 7, 0, 10000, '', 'SCT', 4000, 18, 14, 1013]] }
  };
  const lerp = (a, b, u) => a + (b - a) * u, ang = (a, b, u) => { let d = ((b - a + 540) % 360) - 180; return (a + d * u + 360) % 360; };
  const p2 = n => String(n).padStart(2, '0'), p3 = n => String(n).padStart(3, '0'), p4 = n => String(n).padStart(4, '0');

  class Weather {
    constructor(id, rng, rate) { this.id = SC[id] ? id : 'real'; this.r = rng || Math.random; this.rate = rate || 1; this.m = 0; this.nz = { d: 0, s: 0, g: 0, v: 0, c: 0 }; this.snow = 0; this.wet = 0; this.cur = null; this.inst = { dir: 0, spd: 0 }; this.tick(0); this.settle(); }
    settle() { const c = this.cur; if (/RA|DZ/.test(c.wx)) this.wet = 1; if (/SN/.test(c.wx)) this.snow = 0.35; this.tick(0); }
    at(m) {
      const K = SC[this.id].k; let i = 0; const end = K[K.length - 1][0]; if (m >= end) { const e = K[K.length - 1]; return { dir: e[1], spd: e[2], gst: e[3], vis: e[4], wx: e[5], cl: e[6], base: e[7], t: e[8], td: e[9], q: e[10] }; }
      while (i < K.length - 2 && K[i + 1][0] <= m) i++; const a = K[i], b = K[i + 1], u = Math.max(0, Math.min(1, (m - a[0]) / (b[0] - a[0]))), h = u < 0.5 ? a : b;
      return { dir: ang(a[1], b[1], u), spd: lerp(a[2], b[2], u), gst: h[3] ? lerp(a[3] || a[2] * 1.4, b[3] || b[2] * 1.4, u) : 0, vis: Math.exp(lerp(Math.log(a[4]), Math.log(b[4]), u)), wx: h[5], cl: h[6], base: a[7] && b[7] ? lerp(a[7], b[7], u) : h[7], t: lerp(a[8], b[8], u), td: lerp(a[9], b[9], u), q: lerp(a[10], b[10], u) };
    }
    tick(dt) {      // dt w sekundach symulacji
      this.m += dt / 60 * this.rate; const z = this.nz, r = this.r, k = Math.sqrt(Math.max(dt, 0) / 60);
      const ou = (n, th, sg) => { z[n] += -z[n] * Math.min(1, th * dt / 60) + sg * k * (r() + r() + r() - 1.5); }; ou('d', .12, 7); ou('s', .15, 1.0); ou('g', .2, 1.3); ou('v', .1, .05); ou('c', .1, .05);
      const c = this.at(this.m); c.dir = (c.dir + z.d + 360) % 360; c.spd = Math.max(0, c.spd + z.s); c.gst = c.gst ? Math.max(c.spd + 9, c.gst + z.g) : 0; if (c.vis < 9500) c.vis = Math.min(9900, Math.max(50, c.vis * Math.exp(z.v))); if (c.base) c.base = Math.max(50, c.base * Math.exp(z.c)); if (c.td > c.t) c.td = c.t;
      const h = dt / 3600 * this.rate; if (/RA|DZ/.test(c.wx)) this.wet = Math.min(1, this.wet + h * 8); else this.wet = Math.max(0, this.wet - h * 1.4); if (/SN|SG/.test(c.wx)) this.snow = Math.min(1, this.snow + h * (/-SN|SHSN/.test(c.wx) ? .5 : 1.1)); else this.snow = Math.max(0, this.snow - h * (c.t > 1 ? 2 : .35));
      c.rvr = c.vis < 1500 ? Math.round(Math.min(2000, c.vis < 400 ? c.vis * 1.7 : c.vis * 1.45) / 50) * 50 : null;
      c.surf = this.snow > .3 ? 'snow' : this.wet > .3 ? 'wet' : 'dry'; c.cc = c.surf === 'snow' ? (this.snow > .7 ? 2 : 3) : c.surf === 'wet' ? 5 : 6; c.mu = c.surf === 'snow' ? (this.snow > .7 ? .55 : .68) : c.surf === 'wet' ? .85 : 1;
      this.cur = c; const f = Math.sin(Date.now ? this.m * 9.1 / Math.max(this.rate, .01) : 0) * .5 + (r() - .5) * .6; const gp = c.gst ? c.gst - c.spd : c.spd * .18; this.inst.spd = Math.max(0, lerp(this.inst.spd || c.spd, c.spd + f * gp, dt ? Math.min(1, dt / 3) : 1)); this.inst.dir = ang(this.inst.dir || c.dir, c.dir + f * (c.spd < 6 ? 25 : 10), dt ? Math.min(1, dt / 4) : 1);
      return c;
    }
    comp(rwy, w) { w = w || this.cur; const h = (w.dir - (rwy === '29' ? 293 : 113)) * Math.PI / 180; return { head: w.spd * Math.cos(h), cross: Math.abs(w.spd * Math.sin(h)), gh: (w.gst || w.spd) * Math.cos(h), gx: Math.abs((w.gst || w.spd) * Math.sin(h)) }; }
    best() { const a = this.comp('29'), c = this.cur; if ((c.rvr && c.rvr < 1200) || (c.cl === 'VV') || (c.cl !== 'FEW' && c.cl !== 'SCT' && c.base && c.base < 400)) return a.gh < -10 ? '11' : '29'; return a.gh < -5 ? '11' : '29'; }
    lvp() { const c = this.cur; return !!((c.rvr && c.rvr < 550) || (/BKN|OVC|VV/.test(c.cl) && c.base && c.base <= 200)); }
    icing() { const c = this.cur; return c.t <= 3 && (/SN|FZ|SG/.test(c.wx) || (c.t <= 0 && this.snow > .15)); }
    /* depesza METAR: obiekt z wartościami zaokrąglonymi jak w depeszy */
    metar(tUtc, day, speci) {
      const c = this.cur, hh = Math.floor(tUtc / 3600) % 24, mm = Math.floor(tUtc / 60) % 60; const M = { time: p2(hh) + p2(mm), day: p2(day), speci: !!speci };
      let spd = Math.round(c.spd), dir = Math.round(c.dir / 10) * 10 % 360 || 360, g = c.gst && c.gst - c.spd >= 9.5 ? Math.round(c.gst) : 0; let w; if (spd < 1) { w = '00000KT'; dir = 0; spd = 0; } else if (spd < 3) { w = 'VRB' + p2(spd) + 'KT'; dir = 'VRB'; } else w = p3(dir) + p2(spd) + (g ? 'G' + p2(g) : '') + 'KT';
      let vis = c.vis; vis = vis >= 9950 ? 9999 : vis >= 5000 ? Math.floor(vis / 1000) * 1000 : vis >= 800 ? Math.floor(vis / 100) * 100 : Math.floor(vis / 50) * 50; let wx = c.wx; if (vis >= 5000) wx = wx.replace(/ ?BR/, ''); 
      const base = c.base ? Math.max(1, Math.round(c.base / 100)) : 0, cb = /CB/.test(c.cl), am = c.cl.replace('CB', ''); let cl = am ? am + p3(base) + (cb ? 'CB' : '') : ''; if (!cl) cl = 'NSC'; const cavok = vis === 9999 && !wx && (!am || (c.base >= 5000 && !cb)) || (vis === 9999 && !wx && !am);
      const t = Math.round(c.t), td = Math.min(t, Math.round(c.td)), q = Math.floor(c.q + 1e-6); const tt = n => (n < 0 ? 'M' : '') + p2(Math.abs(n)); const rvr = c.rvr && vis < 1500 ? c.rvr : null;
      const nx = this.at(this.m + 60 * this.rate); let trend = 'NOSIG'; if (nx.vis < 3000 && vis >= 3500) trend = 'TEMPO ' + p4(Math.round(nx.vis / 100) * 100) + ' ' + (nx.wx || 'BR').split(' ')[0]; else if (nx.gst && !g && nx.gst > 24) trend = 'TEMPO ' + p3(Math.round(nx.dir / 10) * 10 || 360) + p2(Math.round(nx.spd)) + 'G' + p2(Math.round(nx.gst)) + 'KT'; else if (vis < 3000 && nx.vis > 5000) trend = 'BECMG ' + (nx.vis > 9500 ? '9999' : p4(Math.floor(nx.vis / 1000) * 1000));
      Object.assign(M, { dir, spd, g, vis, wx, am, base: base * 100, cb, t, td, q, rvr, cavok, trend, cc: c.cc, surf: c.surf, raw: { dir: c.dir, spd: c.spd, gst: c.gst } });
      M.txt = (speci ? 'SPECI ' : 'METAR ') + 'EPGD ' + M.day + M.time + 'Z ' + w + ' ' + (cavok ? 'CAVOK' : p4(vis) + (rvr ? ' R29/' + p4(Math.min(2000, rvr)) + (rvr >= 2000 ? '' : 'N') : '') + (wx ? ' ' + wx : '') + ' ' + cl) + ' ' + tt(t) + '/' + tt(td) + ' Q' + p4(q) + ' ' + trend; M.short = M.txt.replace(/^(METAR|SPECI) EPGD \d+Z /, '');
      return M;
    }
    /* czy warunki zmieniły się na tyle, by wydać SPECI */
    needSpeci(M) { if (!M) return false; const c = this.cur, th = [150, 350, 550, 800, 1500, 3000, 5000], z = v => th.filter(x => v < x).length; if (z(c.vis) !== z(M.vis === 9999 ? 10000 : M.vis) && Math.abs(Math.log(c.vis / Math.max(50, M.vis))) > .18) return true; if (M.dir !== 'VRB' && c.spd >= 10 && Math.abs(((c.dir - M.dir + 540) % 360) - 180) >= 60) return true; if (Math.abs(c.spd - M.spd) >= 10) return true; if (c.gst && !M.g && c.gst - c.spd >= 11) return true; if (/TS/.test(c.wx) !== /TS/.test(M.wx)) return true; return false; }
  }
  const tl = q => q >= 1032 ? 70 : q >= 995 ? 80 : q >= 959 ? 90 : 100;      // TA 6500 ft, najniższy poziom z zapasem 1000 ft
  const WXW = { RA: 'rain', SN: 'snow', DZ: 'drizzle', RASN: 'rain and snow', SHRA: 'rain showers', SHSN: 'snow showers', TSRA: 'thunderstorm with rain', FZRA: 'freezing rain', FZDZ: 'freezing drizzle', BR: 'mist', FG: 'fog', FZFG: 'freezing fog', HZ: 'haze', SG: 'snow grains', BLSN: 'blowing snow' };
  const AM = { FEW: ['few', 'few'], SCT: ['sct', 'scattered'], BKN: ['bkn', 'broken'], OVC: ['ovc', 'overcast'] };
  /* ATIS: o = {letter, rwy, app:'ILS'|'RNP'|'VOR', tl, lvp, deice, birds, wshear, gnd:true, M} */
  function atis(o) {
    const M = o.M, K = [], T = []; const P = G.PHR; const dg = (n, w, fin) => { const s = w ? String(n).padStart(w, '0') : String(n); s.split('').forEach((c, i) => K.push((fin && i === s.length - 1 ? 'df:' : 'd:') + c)); return s.split('').map(c => P.DIG[+c]).join(' '); };
    const L = P.LET[o.letter.charCodeAt(0) - 65];
    K.push('hello', 'l:' + o.letter); T.push('This is Gdansk airport information ' + L); K.push('met', ...M.time.split('').map(c => 'd:' + c), 'utc'); T.push('Met report time ' + M.time);
    const cat3 = o.app === 'ILS' && o.lvp; if (o.rwy === '29') { if (cat3) { K.push('exp_cat29'); T.push('Expect ILS category three approach runway 29'); } else { K.push('exp_' + o.app.toLowerCase() + '29'); T.push('Expect ' + o.app + ' approach runway 29'); } } else { const a = o.app === 'ILS' ? 'RNP' : o.app; K.push('exp_' + a.toLowerCase() + '11'); T.push('Expect ' + a + ' approach runway 11'); }
    K.push('riu' + o.rwy); T.push('Runway in use ' + o.rwy); K.push('tl'); dg(o.tl, 2, 1); T.push('Transition level ' + o.tl); if (o.lvp) { K.push('lvp'); T.push('Low visibility procedures in operation'); }
    if (M.surf === 'wet') { K.push('rwywet'); T.push('Runway surface wet'); } else if (M.surf === 'snow') { K.push('rwysn'); T.push('Runway partly covered with snow, braking action medium'); }
    if (M.dir === 0) { K.push('windcalm'); T.push('Wind calm'); } else if (M.dir === 'VRB') { K.push('vrb'); dg(M.spd); K.push('kt'); T.push('Wind variable ' + M.spd + ' knots'); } else { K.push('wind'); dg(M.dir, 3); K.push('deg'); dg(M.spd); if (M.g) { K.push('ktc', 'gust'); dg(M.g); } K.push('kt'); T.push('Wind ' + p3(M.dir) + ' degrees ' + M.spd + ' knots' + (M.g ? ' gusting ' + M.g + ' knots' : '')); }
    if (M.cavok) { K.push('cavok'); T.push('CAVOK'); } else {
      if (M.vis === 9999) { K.push('vis10'); T.push('Visibility 10 kilometers or more'); } else if (M.vis >= 5000) { K.push('vis'); dg(M.vis / 1000); K.push('km'); T.push('Visibility ' + M.vis / 1000 + ' kilometers'); } else { K.push('vis'); const v = M.vis; if (v >= 1000) { dg(Math.floor(v / 1000)); K.push('thousand'); } if (v % 1000) { if (v % 100) dg(v % 1000); else { dg((v % 1000) / 100); K.push('hundred'); } } K.push('metres'); T.push('Visibility ' + v + ' meters'); }
      if (M.rvr) { K.push('rvr29'); dg(M.rvr); K.push('metres'); T.push('RVR runway 29 ' + M.rvr + ' meters'); }
      if (M.wx) M.wx.split(' ').forEach(w => { const m = w.match(/^([+-]?)(\w+)$/); if (!m || !WXW[m[2]]) return; if (m[1]) K.push(m[1] === '-' ? 'light' : 'heavy'); K.push(m[2]); T.push((m[1] ? (m[1] === '-' ? 'light ' : 'heavy ') : '') + WXW[m[2]]); });
      const ft = b => { if (b >= 1000) { dg(Math.floor(b / 1000)); K.push('thousand'); } if (b % 1000) { dg((b % 1000) / 100); K.push('hundred'); } }; if (M.am === 'VV') { K.push('vv'); ft(M.base); K.push('feet'); T.push('Vertical visibility ' + M.base + ' feet'); } else if (M.am) { K.push('cloud', AM[M.am][0]); if (M.cb) K.push('cb'); ft(M.base); K.push('feet'); T.push('Clouds ' + AM[M.am][1] + (M.cb ? ' cumulonimbus' : '') + ' ' + M.base + ' feet'); } else { K.push('nsc'); T.push('No significant clouds'); }
    }
    K.push('temp'); if (M.t < 0) K.push('minus'); dg(Math.abs(M.t)); K.push('dew'); if (M.td < 0) K.push('minus'); dg(Math.abs(M.td), 0, 1); T.push('Temperature ' + (M.t < 0 ? 'minus ' : '') + Math.abs(M.t) + ', dew point ' + (M.td < 0 ? 'minus ' : '') + Math.abs(M.td));
    K.push('qnh'); dg(M.q, M.q < 1000 ? 3 : 4); K.push('hpa'); T.push('QNH ' + M.q + ' hectopascals'); if (M.trend === 'NOSIG') { K.push('nosig'); T.push('No significant change'); } else T.push('Trend ' + M.trend);
    if (o.wshear) { K.push('wshear'); T.push('Caution, wind shear reported on final'); } if (o.birds) { K.push('birds'); T.push('Caution, bird activity in the vicinity of the airport'); } if (o.deice) { K.push('deice'); T.push('De-icing available on apron 5'); }
    if (o.gnd !== undefined) { K.push(o.gnd ? 'startup' : 'startup_t'); T.push('For start-up contact ' + (o.gnd ? 'Ground on 131.330' : 'Tower on 118.105')); }
    K.push('ack', 'l:' + o.letter, 'out'); T.push('Acknowledge receipt of information ' + L + ' on first contact'); return { text: T.map(t => t[0].toUpperCase() + t.slice(1)).join('. ') + '.', keys: K };
  }
  G.WX = { SC, Weather, atis, tl };
})(typeof globalThis !== 'undefined' ? globalThis : window);
