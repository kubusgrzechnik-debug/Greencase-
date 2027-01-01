/* EPGD – geometria lotniska w układzie pasa startowego.
   Oś s biegnie od progu 11 do progu 29 (kurs geogr. 112,94°), oś t w stronę terminalu (północ).
   Jednostka: metr. Punkty osi dróg kołowania, miejsca oczekiwania i stanowiska: współrzędne z AIP Polska, AD 2 EPGD. */
(function (G) {
  'use strict';
  const LAT0 = 54 + 22 / 60 + 51.84 / 3600, LON0 = 18 + 27 / 60 + 7.38 / 3600;      // próg 11
  const BRG = 112.93856;                                                            // kurs osi +s
  const KY = 111304.4, KX = 64995.6;                                                // m / stopień dla 54,38°N
  const SB = Math.sin(BRG * Math.PI / 180), CB = Math.cos(BRG * Math.PI / 180);
  const D2R = Math.PI / 180;

  const ll = (lat, lon) => { const x = (lon - LON0) * KX, y = (lat - LAT0) * KY; return [x * SB + y * CB, -x * CB + y * SB]; };
  const dms = (a, b) => {   // '542637.3','0181201.9'
    const la = +a.slice(0, 2) + +a.slice(2, 4) / 60 + +a.slice(4) / 3600, lo = +b.slice(0, 3) + +b.slice(3, 5) / 60 + +b.slice(5) / 3600;
    return ll(la, lo);
  };
  const angToHdg = a => ((BRG - a / D2R) % 360 + 360) % 360;                        // kąt matematyczny (rad) -> kurs geogr.
  const hdgToAng = h => (BRG - h) * D2R;

  /* ---------- węzły ---------- */
  const N = {
    a314: [314, 183], a329: [329, 183], a453: [453, 183], a568: [568, 183], a827: [827, 183], a852: [852, 183], a923: [923, 183], a1032: [1032, 183], a1081: [1081, 183],
    a1107: [1107, 183], a1157: [1157, 183], a1259: [1259, 183], a1670: [1670, 183], a1853: [1853, 183], a2317: [2317, 183], a2422: [2422, 183], a2545: [2545, 183], a2585: [2585, 183],
    a2666: [2666, 183], a2752: [2752, 183], a2811: [2811, 118],
    h63: [255, 63], h123: [255, 123], g382: [382, 71], g311: [311, 112],
    e1076: [1076, 77], x: [1056.6, 88.2], e1010: [1010, 115], e924: [924, 164.6], e908: [908, 174],
    f1032: [1032, 74], f1102: [1102, 114.4], f1185: [1185, 162.6], l166: [1132, 166],
    d1618: [1618, 71.7], d1688: [1688, 112], d1771: [1771, 160],
    c60: [2371, 60], c131: [2371, 131], b64: [2727, 64], b124: [2727, 124], j221: [2811, 221],
    n242: [511, 242], n286: [511, 286], m480: [480, 315], m541: [541, 315], m844: [844, 315], m900: [900, 315], m287: [875, 287], m249: [875, 249], m231: [875, 231],
    q878: [878, 227], q902: [902, 227], q1107: [1107, 227], l206: [1132, 206], l253: [1132, 253], l276: [1132, 276], l1197: [1197, 332], l1389: [1389, 332], l1431: [1431, 341],
    w201: [2565, 201], w234: [2565, 234],
    r0: [0, 0], r152: [152, 0], r196: [196, 0], r318: [318, 0], r650: [650, 0], r759: [759, 0], r1357: [1357, 0], r2311: [2311, 0], r2431: [2431, 0], r2664: [2664, 0], r2696: [2696, 0], r2799: [2799, 0]
  };
  /* ---------- krawędzie: [od, do, nazwa] prosta; [.., kąt0, kąt1, 'L'|'R'] łuk; [.., [[s,t]...]] łamana ---------- */
  const EDEF = [
    ['a314', 'a329', 'A7'], ['a329', 'a453', 'A7'], ['a453', 'a568', 'A6'], ['a568', 'a827', 'A6'], ['a827', 'a852', 'A6'], ['a852', 'a923', 'A5'], ['a923', 'a1032', 'A5'],
    ['a1032', 'a1081', 'A5'], ['a1081', 'a1107', 'A5'], ['a1107', 'a1157', 'A4'], ['a1157', 'a1259', 'A4'], ['a1259', 'a1670', 'A4'], ['a1670', 'a1853', 'A3'], ['a1853', 'a2317', 'A3'],
    ['a2317', 'a2422', 'A2'], ['a2422', 'a2545', 'A2'], ['a2545', 'a2585', 'A2'], ['a2585', 'a2666', 'A2'], ['a2666', 'a2752', 'A1'],
    ['h63', 'h123', 'H'], ['h123', 'a314', 'H', 90, 0, 'R'], ['r318', 'h63', 'H', 180, 90, 'R'], ['r196', 'h63', 'H', 0, 90, 'L'],
    ['r650', 'g382', 'G', 180, 150, 'R'], ['g382', 'g311', 'G'], ['g311', 'a329', 'G', 150, 0, 'R'],
    ['r1357', 'e1076', 'E', 180, 150, 'R'], ['e1076', 'x', 'E'], ['x', 'e1010', 'E'], ['e1010', 'e924', 'E'], ['e924', 'a852', 'E', 150, 180, 'L'], ['e924', 'e908', 'E'], ['e908', 'm231', 'M', 150, 90, 'R'],
    ['a1032', 'e1010', 'E', 180, 330, 'L'],
    ['r759', 'f1032', 'F', 0, 30, 'L'], ['f1032', 'x', 'F'], ['x', 'f1102', 'F'], ['f1102', 'f1185', 'F'], ['f1185', 'a1259', 'F', 30, 0, 'R'], ['a1081', 'f1102', 'F', 0, -150, 'R'],
    ['f1102', 'l166', 'F', 30, 90, 'L'], ['l166', 'l206', 'L'],
    ['r1357', 'd1618', 'D', 0, 30, 'L'], ['d1618', 'd1688', 'D'], ['d1688', 'a1670', 'D', 30, 180, 'L'], ['d1688', 'd1771', 'D'], ['d1771', 'a1853', 'D', 30, 0, 'R'],
    ['r2311', 'c60', 'C', 0, 90, 'L'], ['r2431', 'c60', 'C', 180, 90, 'R'], ['c60', 'c131', 'C'], ['c131', 'a2317', 'C', 90, 180, 'L'], ['c131', 'a2422', 'C', 90, 0, 'R'],
    ['r2664', 'b64', 'B', 0, 90, 'L'], ['b64', 'b124', 'B'], ['b124', 'a2666', 'B', 90, 180, 'L'],
    ['r2696', 'a2811', 'A1', 0, 90, 'L'], ['a2811', 'a2752', 'A1', 90, 180, 'L'], ['a2811', 'j221', 'J'], ['a2752', 'j221', 'J', 0, 90, 'L'],
    ['a453', 'n242', 'N', 0, 90, 'L'], ['a568', 'n242', 'N', 180, 90, 'R'], ['n242', 'n286', 'N'], ['n286', 'm541', 'N', 90, 0, 'R'],
    ['m480', 'm541', 'M'], ['m541', 'm844', 'M'], ['m844', 'm900', 'M'], ['m844', 'm287', 'M', 0, -90, 'R'], ['m287', 'm249', 'M'], ['m249', 'm231', 'M'], ['m231', 'a923', 'M', -90, 0, 'L'], ['m231', 'a827', 'M', -90, 180, 'R'],
    ['m249', 'q902', 'R', -90, 0, 'L'], ['a827', 'q902', 'R', [[845, 187], [863, 200], [880, 217], [892, 225]]], ['q902', 'a923', 'R', [[888, 222], [882, 211], [887, 199], [901, 188]]],
    ['e908', 'q902', 'R', [[896, 182], [887, 193], [882, 205], [883, 217], [891, 225]]], ['q878', 'q902', 'R'], ['q902', 'q1107', 'R'], ['q1107', 'l253', 'R', 0, 90, 'L'], ['q1107', 'l206', 'R', 0, -90, 'R'],
    ['a1157', 'l206', 'L', 180, 90, 'R'], ['a1107', 'l206', 'L', 0, 90, 'L'], ['l206', 'l253', 'L'], ['l253', 'l276', 'L'], ['l276', 'l1197', 'L', 90, 0, 'R'], ['l1197', 'l1389', 'L'], ['l1389', 'l1431', 'L'],
    ['a2545', 'w201', 'W', 0, 90, 'L'], ['a2585', 'w201', 'W', 180, 90, 'R'], ['w201', 'w234', 'W'],
    ['r0', 'r152', 'RWY'], ['r152', 'r196', 'RWY'], ['r196', 'r318', 'RWY'], ['r318', 'r650', 'RWY'], ['r650', 'r759', 'RWY'], ['r759', 'r1357', 'RWY'], ['r1357', 'r2311', 'RWY'], ['r2311', 'r2431', 'RWY'], ['r2431', 'r2664', 'RWY'], ['r2664', 'r2696', 'RWY'], ['r2696', 'r2799', 'RWY']
  ];
  /* tor do pętli do zawracania przy progu 11 */
  const TURNPAD = [[152, 0], [129, 7], [100, 24], [71, 41], [50, 47], [13, 47], [-7, 40], [-16, 17], [-7, -6], [13, -12], [40, -12], [66, -10], [99, -1], [152, 0]];

  /* ---------- stanowiska ---------- */
  const STANDS = {};
  const addSt = (id, s, t, o) => { STANDS[id] = Object.assign({ id, p: [s, t], ang: 90, apn: 3, push: true, size: 'C' }, o); };
  [['20', 881], ['21', 840], ['22', 799], ['23', 758], ['24', 716], ['25', 671], ['26', 626], ['27', 581], ['28', 536]].forEach(a => addSt(a[0], a[1], 381, { line: 'M', lt: 315, bridge: true }));
  [['40', 820], ['41', 765], ['42', 720], ['43', 665], ['44', 620], ['45', 564]].forEach(a => addSt(a[0], a[1], 274, { line: 'A6', lt: 183, out: 315, outLine: 'M', push: false }));
  [['8', 1075], ['9', 1030], ['10', 985], ['11', 940]].forEach(a => addSt(a[0], a[1], 330, { line: 'R', lt: 227, apn: 2 }));
  [['12', 1052], ['13', 963]].forEach(a => addSt(a[0], a[1], 334, { line: 'A5', lt: 183, apn: 2, size: 'E' }));
  [['30', 1403], ['32', 1364], ['33', 1318], ['35', 1276], ['36', 1226], ['38', 1181]].forEach(a => addSt(a[0], a[1], 281, { line: 'A4', lt: 183, out: 332, outLine: 'L', push: false, apn: 1 }));
  [['31', 1383], ['34', 1300], ['37', 1202]].forEach(a => addSt(a[0], a[1], 289, { line: 'A4', lt: 183, apn: 1, size: 'E' }));
  [['3', 1294, 400], ['4', 1243, 400], ['5', 1190, 401], ['6', 1152, 386], ['7', 1116, 367]].forEach(a => addSt(a[0], a[1], a[2], { line: 'L', lt: 332, ang: 115, apn: 1 }));
  STANDS['20'].ps = 844; ['3', '4', '5', '6', '7'].forEach(k => { STANDS[k].face = 180; });
  addSt('50', 1768, 253, { apn: 5, deice: true, ang: -90, push: false }); addSt('51', 1859, 247, { apn: 5, deice: true, ang: -90, push: false });
  addSt('60', 2887, 236, { apn: 6, ga: true, ang: 90, push: false }); addSt('61', 2925, 236, { apn: 6, ga: true, ang: 90, push: false }); addSt('62', 2964, 235, { apn: 6, ga: true, ang: 90, push: false });
  addSt('80', 2539, 257, { apn: 8, ga: true, ang: 118, push: false }); addSt('81', 2595, 259, { apn: 8, ga: true, ang: 28, push: false });

  /* ---------- budowa krawędzi ---------- */
  const hyp = Math.hypot;
  function arc(p0, a0, p1, a1, turn) {
    a0 *= D2R; a1 *= D2R; let da = a1 - a0;
    if (turn === 'L') while (da <= 1e-6) da += 2 * Math.PI; else while (da >= -1e-6) da -= 2 * Math.PI;
    const nL = a => [-Math.sin(a), Math.cos(a)], sg = da > 0 ? 1 : -1, n0 = nL(a0), n1 = nL(a1);
    const v = [sg * (n0[0] - n1[0]), sg * (n0[1] - n1[1])], d0 = [Math.cos(a0), Math.sin(a0)], d1 = [Math.cos(a1), Math.sin(a1)], q = [p1[0] - p0[0], p1[1] - p0[1]];
    const solve = d => { const det = v[0] * d[1] - v[1] * d[0]; return [(q[0] * d[1] - q[1] * d[0]) / det, (v[0] * q[1] - v[1] * q[0]) / det]; };
    let [R, a] = solve(d0), b = 0; if (a < -0.01) { [R, b] = solve(d1); a = 0; }
    const pts = [p0.slice()];
    if (R <= 0 || a < -1 || b < -1 || !isFinite(R)) {                               // awaryjnie krzywa Beziera
      const k = hyp(q[0], q[1]) * 0.45;
      for (let i = 1; i <= 14; i++) { const u = i / 14, w = 1 - u; pts.push([0, 1].map(j => w * w * w * p0[j] + 3 * w * w * u * (p0[j] + k * d0[j]) + 3 * w * u * u * (p1[j] - k * d1[j]) + u * u * u * p1[j])); }
      return pts;
    }
    const s0 = [p0[0] + a * d0[0], p0[1] + a * d0[1]]; if (a > 1) pts.push(s0);
    const n = Math.max(3, Math.ceil(Math.abs(da) / (6 * D2R)), Math.ceil(Math.abs(da) * R / 22));
    for (let i = 1; i <= n; i++) { const an = a0 + da * i / n, nn = nL(an); pts.push([s0[0] + sg * R * (n0[0] - nn[0]), s0[1] + sg * R * (n0[1] - nn[1])]); }
    if (b > 1) pts.push(p1.slice()); else pts[pts.length - 1] = p1.slice();
    return pts;
  }
  const edges = []; const adj = {};
  const plen = pts => { let L = 0; for (let i = 1; i < pts.length; i++) L += hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
  const link = (a, b, name, pts, o) => { const e = Object.assign({ i: edges.length, a, b, name, pts, len: plen(pts) }, o); edges.push(e); (adj[a] = adj[a] || []).push([e, 1]); (adj[b] = adj[b] || []).push([e, -1]); return e; };
  // punkty podziału prostych (wjazdy na stanowiska)
  const splits = {}; const Rst = 28;
  const lineOf = { M: ['m480', 'm900'], R: ['q878', 'q1107'], L: ['l1197', 'l1431'] };
  function splitNode(line, s, t) {
    const id = line[0].toLowerCase() + 'S' + Math.round(s * 10); if (!N[id]) { N[id] = [s, t]; (splits[line[0] === 'A' ? 'A' : line] = splits[line[0] === 'A' ? 'A' : line] || []).push(id); } return id;
  }
  const extra = [];     // krawędzie stanowisk
  for (const id in STANDS) {
    const S = STANDS[id]; if (S.deice || S.ga) continue; const [s, t] = S.p, n = 'S' + id; N[n] = S.p;
    if (S.ang === 90) {
      const c = 'c' + id; N[c] = [s, S.lt + Rst];
      if (S.out) { S.pr = [s, S.out === 315 ? 237 : 246]; N['p' + id] = S.pr; extra.push([c, 'p' + id, 'ST', null], ['p' + id, n, 'ST', null]); } else extra.push([c, n, 'ST', null]);
      const lo = { M: 541, A6: 330, A5: 860, A4: 1107, R: 905 }[S.line] || -1e9, hi = { M: 844, A6: 900, A5: 1150, A4: 1650, R: 1105 }[S.line] || 1e9;
      if (s - Rst >= lo) extra.push([splitNode(S.line, s - Rst, S.lt), c, 'ST', 0, 90, 'L']);
      if (s + Rst <= hi) extra.push([splitNode(S.line, s + Rst, S.lt), c, 'ST', 180, 90, 'R']);
      if (S.out) {
        const o = 'o' + id; N[o] = [s, S.out - Rst]; extra.push([n, o, 'ST', null]);
        if (id === '38') { extra.push([o, 'l1197', 'ST', 90, 0, 'R']); extra.push([o, 'l276', 'ST', [[1180, 311], [1174, 317], [1165, 318], [1154, 314], [1143, 305], [1135, 292]]]); continue; }
        if (s - Rst >= (S.out === 315 ? 541 : 1197)) extra.push([o, splitNode(S.outLine, s - Rst, S.out), 'ST', 90, 180, 'L']);
        if (s + Rst <= (S.out === 315 ? 844 : 1389)) extra.push([o, splitNode(S.outLine, s + Rst, S.out), 'ST', 90, 0, 'R']);
        else if (id === '40') extra.push([o, 'm844', 'ST', 90, 0, 'R']);
      }
    } else {                                                                         // 3..7, ukośne, z drogi L
      const d = [Math.cos(S.ang * D2R), Math.sin(S.ang * D2R)], k = (t - S.lt) / d[1], F = [s - k * d[0], S.lt];
      if (id === '7') { extra.push(['l276', n, 'ST', [[1135, 292], [1139, 306], [1136, 323], [1128, 341]]]); continue; }
      if (id === '5') extra.push(['l276', n, 'ST', [[1139, 297], [1153, 314], [1174, 326], [1197, 331], [1211, 339], [1215, 351], [1208, 364]]]);
      if (id === '6') extra.push(['l276', n, 'ST', [[1138, 296], [1150, 311], [1165, 321], [1175, 330], [1177, 342], [1170, 353]]]);
      const T2 = Rst * Math.tan(65 * D2R / 2), c2 = 'c' + id; N[c2] = [F[0] + T2 * d[0], F[1] + T2 * d[1]]; extra.push([c2, n, 'ST', null]);
      extra.push([id === '6' ? 'l1197' : splitNode('L', F[0] + T2, S.lt), c2, 'ST', 180, 115, 'R']);
      if (id === '3' || id === '4') { const T1 = Rst * Math.tan(115 * D2R / 2), c1 = 'd' + id; N[c1] = [F[0] + T1 * d[0], F[1] + T1 * d[1]]; extra.push([splitNode('L', F[0] - T1, S.lt), c1, 'ST', 0, 115, 'L']); extra.push([c1, n, 'ST', null]); }
    }
  }
  extra.push(['m287', 'S21', 'ST', [[873, 302], [862, 319], [848, 334], [841, 349]]], ['m287', 'S20', 'ST', null], ['m844', 'S20', 'ST', 0, 86, 'L']);
  // odladzanie (płyta 5), GA
  N.S50 = STANDS['50'].p; N.S51 = STANDS['51'].p; N.S80 = STANDS['80'].p; N.S81 = STANDS['81'].p; N.S60 = STANDS['60'].p; N.S61 = STANDS['61'].p; N.S62 = STANDS['62'].p;
  splitNode('A', 1640, 183); splitNode('A', 1905, 183); splitNode('A', 1760, 183); splitNode('A', 1965, 183);
  N.k207a = [2877, 208]; N.k207b = [2915, 207]; N.k207c = [2954, 207]; N.x80 = [2559, 249]; N.x81 = [2571, 249];
  extra.push(
    ['aS16400', 'S50', 'DI', [[1655, 187], [1672, 201], [1690, 224], [1708, 248], [1727, 265], [1745, 273], [1759, 271], [1766, 263]], { one: 1 }],
    ['S50', 'aS19050', 'DI', [[1770, 240], [1775, 226], [1786, 210], [1803, 197], [1826, 188], [1856, 184]], { one: 1 }],
    ['aS17600', 'S51', 'DI', [[1775, 187], [1789, 201], [1803, 222], [1818, 246], [1833, 263], [1846, 267], [1856, 259]], { one: 1 }],
    ['S51', 'aS19650', 'DI', [[1862, 234], [1868, 219], [1880, 203], [1898, 191], [1925, 185]], { one: 1 }],
    ['j221', 'k207a', 'K', [[2814, 226], [2825, 229], [2844, 229], [2856, 222], [2863, 213], [2869, 209]]], ['k207a', 'k207b', 'K', null], ['k207b', 'k207c', 'K', null],
    ['k207a', 'S60', 'ST', [[2883, 210], [2887, 218]]], ['k207b', 'S61', 'ST', [[2921, 209], [2925, 218]]], ['k207c', 'S62', 'ST', [[2960, 209], [2964, 217]]],
    ['S60', 'k207a', 'ST', [[2888, 243], [2894, 247], [2901, 244], [2904, 235], [2901, 222], [2893, 212]], { one: 1 }], ['S61', 'k207b', 'ST', [[2926, 243], [2932, 247], [2939, 244], [2942, 235], [2939, 222], [2931, 211]], { one: 1 }], ['S62', 'k207c', 'ST', [[2965, 242], [2971, 246], [2978, 243], [2981, 234], [2978, 221], [2970, 211]], { one: 1 }],
    ['w234', 'S80', 'ST', [[2562, 243], [2552, 251]]], ['w234', 'S81', 'ST', [[2568, 243], [2579, 252]]],
    ['S80', 'w234', 'ST', [[2537, 263], [2539, 270], [2546, 273], [2554, 268], [2560, 256], [2564, 245]], { one: 1 }], ['S81', 'w234', 'ST', [[2602, 264], [2602, 271], [2595, 275], [2584, 271], [2574, 258], [2567, 245]], { one: 1 }]
  );
  // podział prostych linii w punktach wjazdów
  const isAline = p => Math.abs(p[1] - 183) < 0.6;
  for (const d of EDEF) {
    const [a, b, name] = d, pa = N[a], pb = N[b];
    if (d.length === 3) {
      let mids = [];
      const pool = isAline(pa) && isAline(pb) ? splits.A : name === 'M' && pa[1] === 315 && pb[1] === 315 ? splits.M : name === 'R' && pa[1] === 227 && pb[1] === 227 ? splits.R : name === 'L' && pa[1] === 332 && pb[1] === 332 ? splits.L : null;
      if (pool) mids = pool.filter(id => N[id][0] > Math.min(pa[0], pb[0]) + 0.05 && N[id][0] < Math.max(pa[0], pb[0]) - 0.05).sort((x, y) => N[x][0] - N[y][0]);
      if (pa[0] > pb[0]) mids.reverse();
      let prev = a; for (const m of mids.concat(b)) { if (hyp(N[prev][0] - N[m][0], N[prev][1] - N[m][1]) < 0.06) { N[m] = N[prev]; } link(prev, m, name, [N[prev], N[m]]); prev = m; }
    } else if (Array.isArray(d[3])) link(a, b, name, [pa, ...d[3], pb]);
    else link(a, b, name, arc(pa, d[3], pb, d[4], d[5]));
  }
  for (const d of extra) {
    const pa = N[d[0]], pb = N[d[1]];
    if (d[3] === null || d[3] === undefined) link(d[0], d[1], d[2], [pa, pb], { st: 1 });
    else if (Array.isArray(d[3])) link(d[0], d[1], d[2], [pa, ...d[3], pb], Object.assign({ st: 1 }, d[4]));
    else link(d[0], d[1], d[2], arc(pa, d[3], pb, d[4], d[5]), { st: 1 });
  }
  const dirAt = (e, dir, end) => {                                                  // kąt na początku/końcu krawędzi przy jeździe w kierunku dir
    const p = e.pts, n = p.length; let u, v;
    if (dir > 0) [u, v] = end ? [p[n - 2], p[n - 1]] : [p[0], p[1]]; else[u, v] = end ? [p[1], p[0]] : [p[n - 1], p[n - 2]];
    return Math.atan2(v[1] - u[1], v[0] - u[0]);
  };
  for (const e of edges) { e.d = { '1': [dirAt(e, 1, 0), dirAt(e, 1, 1)], '-1': [dirAt(e, -1, 0), dirAt(e, -1, 1)] }; }
  const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a <= -Math.PI) a += 2 * Math.PI; return a; };

  /* ---------- miejsca oczekiwania (AIP AD 2.23) ---------- */
  const HOLDS = { A1: [2808, 96], B: [2727, 93], J: [2811, 213], A2: [2666, 183], C: [2371, 95], D: [1672, 103], F: [1109, 120], E: [1002, 119], G: [327, 103], H: [255, 93] };
  const RWYHOLD = { A1: 1, B: 1, C: 1, D: 1, E: 1, F: 1, G: 1, H: 1 };
  const DEP = {   // punkt wejścia na pas do startu
    '29': { A1: { node: 'r2696', tora: 2800 }, B: { node: 'r2664', tora: 2738 }, C: { node: 'r2311', tora: 2388 } },
    '11': { H: { node: 'r318', tora: 2561 } }
  };
  const EXITS = {  // zjazdy po lądowaniu: miejsce zjazdu z osi pasa, prędkość, węzły do miejsca oczekiwania i kierunek wyjścia
    '29': [{ n: 'E', at: 1357, v: 27, path: ['r1357', 'e1076', 'x', 'e1010'], ang: 150 }, { n: 'G', at: 650, v: 25, path: ['r650', 'g382', 'g311'], ang: 150 }, { n: 'H', at: 318, v: 8, path: ['r318', 'h63', 'h123'], ang: 90 }],
    '11': [{ n: 'F', at: 759, v: 27, path: ['r759', 'f1032', 'x', 'f1102'], ang: 30 }, { n: 'D', at: 1357, v: 27, path: ['r1357', 'd1618', 'd1688'], ang: 30 }, { n: 'C', at: 2311, v: 8, path: ['r2311', 'c60', 'c131'], ang: 90 }, { n: 'B', at: 2664, v: 8, path: ['r2664', 'b64', 'b124'], ang: 90 }, { n: 'A1', at: 2696, v: 9, path: ['r2696', 'a2811'], ang: 90 }]
  };

  /* ---------- wyszukiwanie trasy ---------- */
  function edgeBetween(a, b, name) { let best = null; for (const [e, d] of adj[a] || []) { if ((d > 0 ? e.b : e.a) === b && (!name || e.name === name)) if (!best || e.len < best[0].len) best = [e, d]; } return best; }
  function locate(p, ang) {       // najbliższa krawędź zgodna z kierunkiem
    let best = null; const near = new Map();
    for (const e of edges) {
      const q = e.pts; let acc = 0;
      for (let i = 1; i < q.length; i++) {
        const ax = q[i - 1][0], ay = q[i - 1][1], bx = q[i][0] - ax, by = q[i][1] - ay, L2 = bx * bx + by * by, L = Math.sqrt(L2);
        let u = L2 ? ((p[0] - ax) * bx + (p[1] - ay) * by) / L2 : 0; u = Math.max(0, Math.min(1, u));
        const dx = p[0] - ax - u * bx, dy = p[1] - ay - u * by, dd = hyp(dx, dy); let da = wrap(Math.atan2(by, bx) - ang), dir = 1; if (Math.abs(da) > Math.PI / 2) { dir = -1; da = wrap(da + Math.PI); }
        if (e.one && dir < 0) { acc += L; continue; }
        const c = dd + Math.abs(da) * 22; if (dd < 14 && Math.abs(da) < 0.7) { if (!best || c < best.c) best = { c, e, dir, at: acc + u * L }; if (dd < 4 && Math.abs(da) < .3 && (!near.has(e) || c < near.get(e).c)) near.set(e, { c, e, dir, at: acc + u * L }); } acc += L;
      }
    }
    if (best) best.alts = [...near.values()].filter(x => x.e !== best.e && x.c < best.c + 6); return best;
  }
  const slice = (pts, a, b) => {  // fragment łamanej między długościami a..b
    const out = []; let acc = 0; for (let i = 1; i < pts.length; i++) {
      const L = hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const f = u => [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u];
      if (acc + L >= a && !out.length) out.push(f(L ? (a - acc) / L : 0)); if (out.length) { if (acc + L >= b) { out.push(f(L ? (b - acc) / L : 1)); return out; } out.push(pts[i]); } acc += L;
    } return out;
  };
  /* start: {e,dir,at} lub {node, ang}; cel: nazwa węzła; via: lista nazw dróg; opts.endAng – wymagany kierunek na końcu.
     Drogi z via są obowiązkowe: trasa omija którąś tylko wtedy, gdy nie da się nią przejechać (wynik: miss – lista pominiętych). */
  const SKIP = 1e5;
  function route(start, goal, via, opts) {
    if (start && start.alts && start.alts.length) { const one = s => route(Object.assign({}, s, { alts: null }), goal, via, opts); let b = one(start); if (!b || (via || []).length) for (const s of start.alts) { const r = one(s); if (r && (!b || r.cost + (s.c - start.c) * 8 < b.cost - .5)) b = r; } return b; }
    opts = opts || {}; via = (via || []).slice(); const avoid = opts.avoid || {};
    const Rgoal = /^S(8|9|10|11)$/.test(goal); const K = via.length; const best = new Map(); const pq = []; const push = o => { let i = pq.length; pq.push(o); while (i > 0) { const p = (i - 1) >> 1; if (pq[p].c <= pq[i].c) break;[pq[p], pq[i]] = [pq[i], pq[p]]; i = p; } };
    const pop = () => { const r = pq[0], l = pq.pop(); if (pq.length) { pq[0] = l; let i = 0; for (; ;) { let m = i, a = 2 * i + 1, b = a + 1; if (a < pq.length && pq[a].c < pq[m].c) m = a; if (b < pq.length && pq[b].c < pq[m].c) m = b; if (m === i) break;[pq[m], pq[i]] = [pq[i], pq[m]]; i = m; } } return r; };
    const match = (nm, v) => nm === v || (v.length === 1 && v === 'A' && nm[0] === 'A' && nm.length === 2);
    /* możliwości po wjechaniu na krawędź: [ile dróg z listy już za nami, kara] */
    const stepK = (k, e, pv) => { if (!K) return [[0, 0]]; const nm = e.name; if (nm === 'ST' || nm === 'DI') return [[k, 0]]; if (k < K && match(nm, via[k])) return [[k + 1, 0]]; if (k > 0 && match(nm, via[k - 1])) return [[k, 0]]; const o = [[k, e.len * 1.5 + (pv && pv.name === nm ? 0 : 150)]]; for (let j = k + 1; j < K; j++) if (match(nm, via[j])) { o.push([j + 1, SKIP * (j - k)]); break; } return o; };
    const firsts = start.e ? (() => { const L = start.dir > 0 ? start.e.len - start.at : start.at; const node = start.dir > 0 ? start.e.b : start.e.a; return stepK(0, start.e, start.e).map(([k, pen]) => ({ c: L + (pen >= SKIP ? pen : 0), node, ang: start.e.d[start.dir][1], k, prev: null, e: start.e, dir: start.dir, head: true })); })() : [{ c: 0, node: start.node, ang: start.ang, k: 0, prev: null, head: true }];
    firsts.forEach(push); let fin = null, it = 0;
    while (pq.length && it++ < 20000) {
      const s = pop(); const key = s.node + '|' + (s.e ? s.e.i * s.dir : 'x') + '|' + s.k; if (best.has(key)) continue; best.set(key, 1);
      if (s.node === goal && (opts.endAng === undefined || Math.abs(wrap(s.ang - opts.endAng)) < 0.8)) { const miss = K - s.k; if (!fin || s.c + miss * SKIP < fin.c2) fin = Object.assign({ c2: s.c + miss * SKIP }, s); if (miss === 0) break; continue; }
      if (fin && s.c > fin.c2) break;
      for (const [e, d] of adj[s.node] || []) {
        if (s.e === e && !s.head) continue; if (e.one && d < 0) continue; if (e.name === 'RWY' && !opts.rwy) continue; if (avoid[e.name]) continue;
        const nx = d > 0 ? e.b : e.a; if (nx !== goal && !opts.rwy && /^r\d/.test(nx)) continue; /* droga kołowania nigdy nie prowadzi przez pas */ if (e.st && nx !== goal && (nx[0] === 'S' || nx[0] === 'p') && nx.slice(1) !== goal.slice(1)) { if (!(start.node && nx.slice(1) === start.node.slice(1))) continue; }
        const da = s.ang === undefined || s.ang === null ? 0 : Math.abs(wrap(e.d[d][0] - s.ang)); if (da > 0.62) continue;
        const nm = e.name, dirPen = (opts.edgeCost ? opts.edgeCost(e, d) : 0) + (nm === 'R' && !Rgoal && !via.includes('R') ? e.len * 0.7 : 0);
        for (const [k, pen] of stepK(s.k, e, s.e)) push({ c: s.c + e.len + pen + (nm === 'DI' ? 900 : 0) + dirPen, node: nx, ang: e.d[d][1], k, prev: s, e, dir: d });
      }
    }
    if (!fin) return null;
    const seq = []; for (let s = fin; s; s = s.prev) if (s.e) seq.unshift(s);
    /* miss: które z podanych dróg trasa pominęła; off: drogi spoza listy, którymi musi dojechać do następnej podanej */
    const miss = [], off = []; { let k = 0, w = []; const nm0 = start.e ? start.e.name : ''; for (const s of seq) { const nm = s.e.name; if (s.k > k + 1) miss.push(...via.slice(k, s.k - 1)); if (s.k > k) { off.push(...w); w = []; } else if (nm !== 'ST' && nm !== 'DI' && !(k > 0 && match(nm, via[k - 1])) && !(!off.length && !w.length && nm === nm0) && w[w.length - 1] !== nm) w.push(nm); k = s.k; } miss.push(...via.slice(k)); }
    const pts = [], segs = []; let L = 0;
    for (const s of seq) {
      let q = s.e.pts; if (s.head && start.e) q = start.dir > 0 ? slice(q, start.at, s.e.len) : slice(q, 0, start.at); if (s.dir < 0) q = q.slice().reverse();
      const l0 = L; for (let i = 0; i < q.length; i++) { if (pts.length) { const a = pts[pts.length - 1], d = hyp(q[i][0] - a[0], q[i][1] - a[1]); if (d < 0.02) continue; L += d; } pts.push(q[i]); }
      if (L > l0) { const pr = segs[segs.length - 1]; if (pr && pr.name === s.e.name) pr.b = L; else segs.push({ name: s.e.name, a: l0, b: L }); }
    }
    return { pts, segs, len: L, cost: fin.c2, missed: miss.length, miss, off, names: segs.map(x => x.name).filter((x, i, a) => x !== 'ST' && x !== 'DI' && x !== a[i - 1]) };
  }
  /* ---------- ciasny zakręt na inną drogę tuż za rozwidleniem ----------
     Najkrótsza droga z położenia p (kierunek t) do q (kierunek u) przy promieniu skrętu r: łuk, prosta, łuk (Dubins). */
  function dubins(p, t, q, u, r) {
    const M2 = 2 * Math.PI, m = a => ((a % M2) + M2) % M2, dx = q[0] - p[0], dy = q[1] - p[1], D = hyp(dx, dy) / r, th = m(Math.atan2(dy, dx)), a = m(t - th), b = m(u - th), sa = Math.sin(a), sb = Math.sin(b), ca = Math.cos(a), cb = Math.cos(b), cab = Math.cos(a - b); let best = null;
    const put = (ty, x, y, z) => { if (!isFinite(x + y + z)) return; const L = (x + y + z) * r; if (!best || L < best.L) best = { L, ty, seg: [x, y, z] }; }; let k;
    k = 2 + D * D - 2 * cab + 2 * D * (sa - sb); if (k >= 0) { const g = Math.atan2(cb - ca, D + sa - sb); put('LSL', m(-a + g), Math.sqrt(k), m(b - g)); } k = 2 + D * D - 2 * cab + 2 * D * (sb - sa); if (k >= 0) { const g = Math.atan2(ca - cb, D - sa + sb); put('RSR', m(a - g), Math.sqrt(k), m(-b + g)); }
    k = -2 + D * D + 2 * cab + 2 * D * (sa + sb); if (k >= 0) { const w = Math.sqrt(k), g = Math.atan2(-ca - cb, D + sa + sb) - Math.atan2(-2, w); put('LSR', m(-a + g), w, m(-m(b) + g)); } k = D * D - 2 + 2 * cab - 2 * D * (sa + sb); if (k >= 0) { const w = Math.sqrt(k), g = Math.atan2(ca + cb, D - sa - sb) - Math.atan2(2, w); put('RSL', m(a - g), w, m(b - g)); }
    if (!best) return null; const pts = [p.slice()]; let x = p[0], y = p[1], h = t; best.seg.forEach((l, i) => { const c = best.ty[i], n = Math.max(1, Math.ceil(l * r / 3)); for (let j = 0; j < n; j++) { const e = l / n; if (c === 'S') { x += Math.cos(h) * e * r; y += Math.sin(h) * e * r; } else { const g = c === 'L' ? 1 : -1, h2 = h + g * e; x += g * r * (Math.sin(h2) - Math.sin(h)); y -= g * r * (Math.cos(h2) - Math.cos(h)); h = h2; } if (l * r > .05) pts.push([x, y]); } }); best.pts = pts; return best;
  }
  const offLine = p => { let b = 1e9; for (const e of edges) { if (e.name === 'RWY') continue; const q = e.pts; for (let i = 1; i < q.length; i++) { const ax = q[i - 1][0], ay = q[i - 1][1], bx = q[i][0] - ax, by = q[i][1] - ay, L2 = bx * bx + by * by || 1e-9; let u = ((p[0] - ax) * bx + (p[1] - ay) * by) / L2; u = Math.max(0, Math.min(1, u)); const d = hyp(p[0] - ax - u * bx, p[1] - ay - u * by); if (d < b) b = d; } } return b; };
  /* wjazd na trasę r z boku: z położenia p, kierunek t. Zwraca trasę zaczynającą się w p albo null, gdy nie da się zmieścić na nawierzchni. */
  function merge(p, t, r, from, to) {
    let acc = 0, best = null; for (let i = 1; i < r.pts.length && acc < to; i++) { const a = r.pts[i - 1], b = r.pts[i], L = hyp(b[0] - a[0], b[1] - a[1]), h = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let u = 0; u < L; u += 5) { const at = acc + u; if (at < from || at > to) continue; const q = [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L]; const z = dubins(p, t, q, h, 19); if (!z || z.L > 130 || (best && z.L + at * .3 >= best.c)) continue; if (z.pts.some(w => offLine(w) > 17 || w[1] < 86)) continue; best = { c: z.L + at * .3, z, at, i }; } acc += L; }
    if (!best) return null; const tail = slice(r.pts, best.at, r.len), k = best.z.L, pts = best.z.pts.slice(0, -1).concat(tail), nm = (r.segs.find(g => best.at >= g.a && best.at < g.b) || r.segs[0]).name; const segs = [{ name: 'ST', a: 0, b: k }]; for (const g of r.segs) if (g.b > best.at) segs.push({ name: g.name, a: Math.max(0, g.a - best.at) + k, b: g.b - best.at + k }); void nm; return Object.assign({}, r, { pts, segs, len: r.len - best.at + k });
  }
  /* tor o punktach kontrolnych wzdłuż ścieżki */
  function project(pts, p) { let acc = 0, best = null; for (let i = 1; i < pts.length; i++) { const ax = pts[i - 1][0], ay = pts[i - 1][1], bx = pts[i][0] - ax, by = pts[i][1] - ay, L2 = bx * bx + by * by || 1e-9, L = Math.sqrt(L2); let u = ((p[0] - ax) * bx + (p[1] - ay) * by) / L2; u = Math.max(0, Math.min(1, u)); const d = hyp(p[0] - ax - u * bx, p[1] - ay - u * by); if (!best || d < best.d - 0.01) best = { d, at: acc + u * L }; acc += L; } return best; }
  function chain(nodes) {   // ścieżka przez kolejne węzły
    const pts = [], segs = []; let L = 0; for (let i = 1; i < nodes.length; i++) {
      const f = edgeBetween(nodes[i - 1], nodes[i]); if (!f) throw new Error('brak krawędzi ' + nodes[i - 1] + '-' + nodes[i]); const [e, d] = f; let q = d > 0 ? e.pts : e.pts.slice().reverse(); const l0 = L;
      for (const p of q) { if (pts.length) { const a = pts[pts.length - 1], dd = hyp(p[0] - a[0], p[1] - a[1]); if (dd < 0.02) continue; L += dd; } pts.push(p); } segs.push({ name: e.name, a: l0, b: L });
    } return { pts, segs, len: L };
  }

  /* zjazd z pasa w stronę stanowiska; zwraca ścieżkę od osi pasa i położenie miejsca oczekiwania */
  function exitPath(rwy, name, goalNodes, via) {
    const X = EXITS[rwy].find(e => e.n === name); const c = chain(X.path); const hp = project(c.pts, HOLDS[name]); let best = null;
    for (const g of goalNodes || []) { const r = route({ node: X.path[X.path.length - 1], ang: X.ang * D2R }, g[0], via, { endAng: g[1] }); if (r && (!best || r.cost < best.cost)) best = r; }
    if (!best) { const last = X.path[X.path.length - 1]; const opt = (adj[last] || []).map(([e, d]) => [e, d, Math.abs(wrap(e.d[d][0] - X.ang * D2R))]).filter(o => o[2] < 0.5 && !o[0].st).sort((a, b) => a[2] - b[2])[0]; if (opt) best = { pts: opt[1] > 0 ? opt[0].pts : opt[0].pts.slice().reverse(), segs: [{ name: opt[0].name, a: 0, b: opt[0].len }], len: opt[0].len }; }
    const join = joinPath(c, best); let hs = project(join.pts, HOLDS[name]).at; if (hs > c.len + 30) hs = hp.at; return { path: join, hold: hs, at: X.at, v: X.v, n: name };
  }
  function joinPath(a, b) { if (!b) return a; const pts = a.pts.slice(); for (const p of b.pts) { const q = pts[pts.length - 1]; if (hyp(p[0] - q[0], p[1] - q[1]) > 0.02) pts.push(p); } return { pts, segs: a.segs.concat(b.segs.map(s => ({ name: s.name, a: s.a + a.len, b: s.b + a.len }))), len: a.len + b.len }; }

  /* ---------- rysunek ---------- */
  const MAP = {
    field: [[-430, -70], [-330, 60], [-60, 150], [150, 260], [380, 330], [430, 430], [470, 540], [900, 580], [1250, 610], [1700, 650], [1790, 560], [1980, 420], [2300, 370], [2500, 380], [3230, 372], [3300, 330], [3330, 200], [3470, 60], [3420, -110], [2900, -185], [1500, -215], [100, -190], [-300, -150]],
    rwy: [[-60, -30], [2860, -30], [2860, 30], [-60, 30]],
    pad11: [[-28, 28], [-26, 62], [62, 62], [118, 42], [180, 28]],
    aprons: {
      '3': [[572, 180], [542, 186], [522, 202], [509, 233], [495, 276], [467, 281], [467, 348], [482, 353], [482, 411], [494, 412], [905, 412], [920, 410], [920, 359], [934, 361], [934, 180]],
      '2': [[920, 180], [920, 360], [1059, 356], [1075, 364], [1148, 400], [1148, 180]],
      '1': [[1130, 180], [1130, 392], [1216, 432], [1224, 416], [1426, 416], [1425, 303], [1422, 210], [1430, 198], [1455, 190], [1470, 180]],
      '5': [[1640, 180], [1646, 206], [1659, 214], [1690, 257], [1721, 307], [1915, 307], [1915, 246], [1911, 240], [1913, 226], [1921, 209], [1938, 200], [1955, 180]],
      '8': [[2556, 206], [2556, 240], [2533, 242], [2535, 282], [2634, 282], [2636, 242], [2583, 241], [2575, 229], [2574, 206]],
      '6': [[2851, 203], [2850, 217], [2837, 217], [2841, 236], [2823, 283], [3032, 272], [3043, 270], [3042, 202]],
      '7': [[2798, 266], [2799, 330], [2846, 330], [2851, 304], [2868, 298], [2888, 300], [2930, 311], [2932, 332], [3079, 330], [3078, 280], [3046, 274], [3032, 272], [2823, 283]]
    },
    bld: [['TERMINAL T2', [[494, 414], [493, 451], [581, 451], [581, 460], [673, 460], [673, 496], [906, 496], [906, 414]]],
    ['TERMINAL T1', [[925, 365], [926, 386], [937, 401], [975, 407], [1006, 405], [1052, 401], [1056, 385], [1068, 378], [1067, 365], [1032, 364], [1031, 352], [998, 351], [998, 362], [973, 361]]],
    ['', [[897, 394], [897, 414], [903, 414], [903, 400], [934, 400], [934, 394]]],
    ['CARGO', [[1139, 490], [1139, 499], [1189, 527], [1234, 501], [1234, 488], [1220, 486], [1188, 502], [1152, 483]]], ['', [[1234, 474], [1233, 488], [1244, 521], [1256, 513], [1246, 487], [1245, 471]]],
    ['', [[1252, 491], [1254, 501], [1263, 509], [1319, 476], [1317, 464], [1307, 459]]], ['', [[1318, 453], [1318, 478], [1424, 478], [1424, 453]]],
    ['HANGAR', [[1350, 363], [1350, 418], [1402, 418], [1402, 363]]], ['HANGAR', [[1484, 314], [1484, 368], [1543, 368], [1543, 314]]],
    ['TAR/MSSR', [[464, 358], [460, 370], [462, 384], [454, 388], [454, 396], [469, 400], [474, 394], [476, 366]]],
    ['HANGAR GA', [[2535, 282], [2535, 322], [2634, 322], [2634, 282]]], ['METEO', [[2700, 312], [2700, 323], [2738, 323], [2738, 312]]], ['HANGAR', [[2743, 291], [2743, 329], [2784, 329], [2784, 291]]],
    ['LPR', [[2887, 314], [2888, 329], [2906, 329], [2906, 314]]], ['', [[2961, 298], [2959, 317], [2986, 318], [2986, 298]]],
    ['STRAŻ GRANICZNA', [[3078, 280], [3079, 329], [3115, 329], [3155, 321], [3154, 310], [3130, 311], [3130, 288], [3113, 288], [3112, 279]]],
    ['LSP', [[1444, 490], [1448, 509], [1487, 486], [1521, 503], [1521, 482], [1485, 467]]], ['', [[1490, 559], [1494, 570], [1544, 545], [1540, 533]]], ['', [[1574, 468], [1568, 511], [1601, 519], [1612, 505], [1671, 531], [1679, 503], [1602, 491], [1595, 470]]],
    ['WIEŻA', [[1593, 563], [1598, 582], [1614, 597], [1637, 609], [1651, 597], [1643, 577], [1621, 559]]]],
    tower: [1625, 581],
    bridges: [506, 552, 597, 642, 687, 728, 770, 811, 852, 894].map(s => [[s, 414], [s - 1.5, 392]]),
    twyLabels: [['A1', 2783, 158], ['A2', 2470, 183], ['A3', 2080, 183], ['A4', 1470, 183], ['A5', 985, 183], ['A6', 690, 183], ['A7', 390, 183], ['B', 2727, 110], ['C', 2371, 112], ['D', 1722, 131], ['E', 975, 135], ['E', 1190, 30], ['F', 1160, 148], ['F', 905, 25], ['G', 360, 84], ['H', 255, 78], ['J', 2811, 196], ['K', 2950, 200], ['L', 1310, 332], ['M', 690, 315], ['N', 511, 264], ['R', 1010, 227], ['W', 2565, 218]],
    apnLabels: [['APN 3', 700, 345], ['APN 2', 1003, 290], ['APN 1', 1260, 372], ['APN 5', 1835, 288], ['APN 6', 2990, 250], ['APN 7', 3010, 312], ['APN 8', 2600, 271]]
  };

  /* ---------- punkty nawigacyjne i procedury (AIP, AIRAC 19 MAR 2026) ---------- */
  const F = {}; const fx = (n, a, b) => { F[n] = dms(a, b); };
  [['DEXIR', '541327.0', '0172656.0'], ['NIKMI', '541204.7', '0190842.3'], ['VAPOS', '544743.0', '0174936.0'], ['IRLUN', '534502.1', '0183653.5'], ['VIZAN', '543900.0', '0173852.0'],
  ['GD511', '542534.6', '0181605.4'], ['GD512', '542058.5', '0181247.0'], ['GD513', '541851.0', '0182126.5'], ['GD514', '542016.9', '0183605.9'], ['GD521', '543540.4', '0180522.7'], ['GD531', '540741.7', '0182146.7'], ['GD532', '535020.7', '0183322.6'], ['GD541', '542632.0', '0181210.3'], ['GD542', '542102.9', '0180814.4'], ['GD543', '541716.6', '0175000.0'], ['GD551', '541659.4', '0181529.6'],
  ['EVNOB', '541553.9', '0181104.7'], ['GD421', '541932.6', '0184030.5'], ['GD422', '542859.7', '0184713.4'], ['GD423', '543814.7', '0180824.9'], ['GD432', '540822.8', '0190259.9'], ['GD444', '541457.2', '0183709.9'], ['GD446', '535622.6', '0183659.4'], ['GD451', '541536.0', '0181935.1'], ['UGNUR', '543622.2', '0181622.8'],
  ['GD903', '541502.5', '0185826.7'], ['GD904', '541303.6', '0190615.8'], ['GD906', '540828.9', '0190252.9'], ['GD907', '541027.5', '0185504.6'], ['GD908', '541225.7', '0184715.5'], ['GD909', '541423.3', '0183925.6'], ['GD911', '541311.8', '0182711.3'], ['GD912', '541131.7', '0181024.3'], ['GD921', '541937.3', '0190149.6'], ['GD922', '542135.8', '0185359.1'], ['GD923', '542333.9', '0184607.9'], ['GD924', '542531.5', '0183815.9'], ['GD926', '544027.6', '0180952.4'], ['GD931', '540947.9', '0183605.6'], ['GD932', '540715.4', '0184614.2'], ['GD933', '535625.8', '0184542.8'],
  ['KOSEX', '540734.4', '0173210.3'], ['OGDAV', '544807.0', '0175953.5'], ['OSLOG', '534556.9', '0184512.6'], ['RATOR', '535749.2', '0175249.6'],
  ['GD803', '542902.0', '0180149.2'], ['GD804', '543056.2', '0175354.2'], ['GD806', '542619.2', '0175038.4'], ['GD807', '542425.2', '0175832.7'], ['GD808', '542230.6', '0180626.9'], ['GD809', '542034.3', '0181424.7'], ['GD811', '541136.6', '0180643.3'], ['GD821', '543338.4', '0180506.8'], ['GD822', '543143.2', '0181301.7'], ['GD823', '544012.5', '0180949.5'], ['GD831', '542311.0', '0184739.5'], ['GD832', '542657.2', '0183228.4'], ['GD841', '535855.4', '0182523.9'], ['GD842', '541125.8', '0181452.1']].forEach(a => fx(...a));
  const SID = {
    '29': { DEXIR: ['DEXIR3H', 'GD541 GD542 GD543 DEXIR'], IRLUN: ['IRLUN3H', 'GD541 GD542 GD551 GD531 GD532 IRLUN'], NIKMI: ['NIKMI2H', 'GD511 GD512 GD513 GD514 NIKMI'], VAPOS: ['VAPOS2H', 'GD511 GD521 VAPOS'], VIZAN: ['VIZAN2H', 'GD511 VIZAN'] },
    '11': { DEXIR: ['DEXIR3B', 'GD421 GD444 GD451 EVNOB DEXIR'], IRLUN: ['IRLUN3B', 'GD421 GD444 GD446 IRLUN'], NIKMI: ['NIKMI3B', 'GD421 GD432 NIKMI'], VAPOS: ['VAPOS3B', 'GD421 GD422 UGNUR GD423 VAPOS'], VIZAN: ['VIZAN2B', 'GD421 GD422 UGNUR VIZAN'] }
  };
  const STAR = {
    '29': { IRLUN: ['IRLUN5T', 'IRLUN GD933 GD932 GD931 GD909 GD908 GD907 GD906 GD904 GD903'], KOSEX: ['KOSEX5T', 'KOSEX GD912 GD911 GD909 GD908 GD907 GD906 GD904 GD903'], NIKMI: ['NIKMI4T', 'NIKMI GD903'], OGDAV: ['OGDAV5T', 'OGDAV GD926 GD924 GD923 GD922 GD921 GD903'], OSLOG: ['OSLOG5T', 'OSLOG GD933 GD932 GD931 GD909 GD908 GD907 GD906 GD904 GD903'], RATOR: ['RATOR5T', 'RATOR GD912 GD911 GD909 GD908 GD907 GD906 GD904 GD903'] },
    '11': { IRLUN: ['IRLUN5R', 'IRLUN GD841 GD842 EVNOB GD809 GD808 GD807 GD806 GD804 GD803'], KOSEX: ['KOSEX5R', 'KOSEX GD811 EVNOB GD809 GD808 GD807 GD806 GD804 GD803'], NIKMI: ['NIKMI5R', 'NIKMI GD831 GD832 GD822 GD821 GD803'], OGDAV: ['OGDAV5R', 'OGDAV GD823 UGNUR GD822 GD821 GD803'], OSLOG: ['OSLOG5R', 'OSLOG GD841 GD842 EVNOB GD809 GD808 GD807 GD806 GD804 GD803'], RATOR: ['RATOR5R', 'RATOR GD811 EVNOB GD809 GD808 GD807 GD806 GD804 GD803'] }
  };
  const CTR = [['542900', '0181307'], ['542747', '0182002'], ['542313', '0183826'], ['542013', '0184529'], ['541849', '0184430'], ['541706', '0184318'], ['541725', '0183712'], ['541644', '0183030'], ['541956', '0181115'], ['542424', '0180947']].map(a => dms(a[0], a[1]));
  const VFR = { GOLF: dms('542228', '0184644'), INDIA: dms('542816', '0181835'), MIKE: dms('542641', '0183240'), NOVEMBER: dms('542442', '0182906'), SIERRA: dms('542042', '0182606'), 'X-RAY': dms('541634', '0182922'), ZULU: dms('541930', '0181101') };
  // linia brzegowa Zatoki Gdańskiej – uproszczona, tylko tło radaru
  const COAST = [[54.836, 18.06], [54.832, 18.20], [54.833, 18.32], [54.803, 18.42], [54.755, 18.53], [54.700, 18.66], [54.640, 18.77], [54.598, 18.815], [54.612, 18.775], [54.665, 18.665], [54.715, 18.555], [54.755, 18.455], [54.758, 18.415], [54.722, 18.405], [54.690, 18.445], [54.655, 18.475], [54.632, 18.512], [54.600, 18.495], [54.560, 18.555], [54.520, 18.560], [54.485, 18.565], [54.445, 18.573], [54.415, 18.615], [54.408, 18.660], [54.375, 18.760], [54.352, 18.900], [54.348, 19.020], [54.362, 19.200], [54.385, 19.420]].map(a => ll(a[0], a[1]));

  G.APT = {
    icao: 'EPGD', BRG, D2R, L: 2799, W: 45, elev: 489, thrElev: { '11': 451, '29': 489 }, TA: 6500, gsDeg: { '29': 3.0, '11': 3.5 },
    FREQ: { GND: '131.330', TWR: '118.105', APP: '127.280', ATIS: '129.630', DEICE: '131.505', DIR: '133.660' },
    N, edges, adj, STANDS, HOLDS, RWYHOLD, DEP, EXITS, TURNPAD, MAP, FIX: F, SID, STAR, CTR, VFR, COAST,
    ll, dms, angToHdg, hdgToAng, wrap, arc, locate, route, project, chain, edgeBetween, slice, plen, exitPath, joinPath, dubins, offLine, merge
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
