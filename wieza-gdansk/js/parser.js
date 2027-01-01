/* Rozumienie poleceń kontrolera: tekst (z mowy lub klawiatury) -> znak wywoławczy + lista komend.
   Obsługuje frazeologię angielską i podstawowe odpowiedniki polskie. Bez dostępu do DOM – działa też w testach. */
(function (G) {
  'use strict';
  const NATO = [['A', 'alfa|alpha|alva|alpho|alphe|al fa|alfe|alfy|alfie|alfo|alfom'], ['B', 'bravo|brava|bravo\'s|brawo'], ['C', 'charlie|charly|charley|czarli'], ['D', 'delta|deltas|delte|delty'], ['E', 'echo|eco|ecco|ekko|eko|echa|echem'], ['F', 'foxtrot|fox trot|foxtrott|foxtrots'], ['G', 'golf|golfe|golfs|golfa|golfem|golfie|golfowi'], ['H', 'hotel|hotels|hotell|hotelu|hotelem|hotela'], ['I', 'india|indie|indii|indio|indje|indja'], ['J', 'juliett|juliet|juliette|julliet|dzuliet'], ['K', 'kilo|kilos|keelo|key low|quilo'], ['L', 'lima|leema|lema|limo'], ['M', 'mike|mic|mikes|mick|majk|majka|majkiem|majku|majki|mikea|mikeiem|mikiem'], ['N', 'november|nowember|listopad|novembra|nowembra|novembrem|nowembrem|novembrze|novembru|novemberem'], ['O', 'oscar|oskar'], ['P', 'papa|poppa|papas'], ['Q', 'quebec|kebec|quebeck|kwebek'], ['R', 'romeo|romeos|romio'], ['S', 'sierra|siera|ciara|sierras|sierre|sierry|sierro|sierze|siere|siery|sjera|sjerra'], ['T', 'tango|tangos'], ['U', 'uniform|uniforms'], ['V', 'victor|viktor|wiktor'], ['W', 'whiskey|whisky|whiskeys|wiskey'], ['X', 'x ray|xray|x rays|exray|iks rej'], ['Y', 'yankee|yankees|yanki|jankee'], ['Z', 'zulu|zulus|zoolu|zulusa']];
  const NW = { zero: '0', oh: '0', one: '1', two: '2', three: '3', tree: '3', four: '4', fower: '4', five: '5', fife: '5', six: '6', seven: '7', eight: '8', nine: '9', niner: '9', ninner: '9', nina: '9', 'nine er': '9', liner: '9',
    ten: '1 0', eleven: '1 1', twelve: '1 2', thirteen: '1 3', fourteen: '1 4', fifteen: '1 5', sixteen: '1 6', seventeen: '1 7', eighteen: '1 8', nineteen: '1 9',
    jeden: '1', jedynka: '1', dwa: '2', dwojka: '2', trzy: '3', trojka: '3', cztery: '4', piec: '5', piatka: '5', szesc: '6', siedem: '7', osiem: '8', dziewiec: '9', dziesiec: '1 0', jedenascie: '1 1', dwanascie: '1 2' };
  const TENS = { twenty: '2', thirty: '3', forty: '4', fourty: '4', fifty: '5', sixty: '6', seventy: '7', eighty: '8', ninety: '9', dwadziescia: '2', trzydziesci: '3', czterdziesci: '4', piecdziesiat: '5' };
  const TEL = {   // możliwe zapisy znaków linii w rozpoznawaniu mowy
    RYR: 'ryanair|ryan air|ryan|ryanairs|rya nair|rainier|ryr|rayanair|rayan air|rajaner|rajan er|ryaner|rayaner|rianer|ryan eyre|ryan heir|ryanairze|ryanairem', WZZ: 'wizz air|wizzair|wiz air|wizair|whiz air|whizz air|wizz|wiz|whizz|wzz|with air|wizard|wizz sky|wizer|wizzer|wiser|wizz malta|wizz go|wis air|vis air|viz air|wiz er|wis er|with er|with her|wizz er|wizzairem', LOT: 'lot|lots|lott|lod|laut|load|lord|plot|lotu|lat|a lot|lotem|el o te',
    KLM: 'klm|k l m|kay l m|kalem|kelem|royal dutch|ka el em|kl m|k lm|key lm|kaelem', SAS: 'scandinavian|scandinavia|sas|s a s|scandinavians|skandynawian|skandinavian|skandynejwian', NOZ: 'nordic|nordik|noz|norwegian|nor dick|nordyk|nor shuttle', DLH: 'lufthansa|luft hansa|lufthanza|dlh|hansa|loft hansa|lufthansa\'s|luftansa', FIN: 'finnair|fin air|finn air|finair|fin|finnish air|finer|fin er|thin air|finner', ICE: 'ice air|iceair|icelandair|ice|ais er|ajser|icer|ice er|iceland air|i start|i swear|i sir|eyes air|i sair|nice air', ENT: 'enter air|enterair|enter|ent|entera|center air|enter er', RSX: 'red sea|redsea|rsx|red c|red see|redsee|red si', EXS: 'channex|channel x|chan x|chanex|channels|shannex|channex\'s|chanax|channax|channel ex|jet two|jet2|jettwo|jet to|exs'
  };
  /* polskie liczebniki złożone: "dwieście osiemdziesiąt" -> 280, "tysiąc trzynaście" -> 1013, "sto osiemnaście" -> 118 */
  const PU = { zero: 0, jeden: 1, jedna: 1, jedno: 1, dwa: 2, dwie: 2, trzy: 3, cztery: 4, piec: 5, szesc: 6, siedem: 7, osiem: 8, dziewiec: 9 }, PT = { dziesiec: 10, jedenascie: 11, dwanascie: 12, trzynascie: 13, czternascie: 14, pietnascie: 15, szesnascie: 16, siedemnascie: 17, osiemnascie: 18, dziewietnascie: 19 };
  const PD = { dwadziescia: 20, trzydziesci: 30, czterdziesci: 40, piecdziesiat: 50, szescdziesiat: 60, siedemdziesiat: 70, osiemdziesiat: 80, dziewiecdziesiat: 90 }, PH = { sto: 100, dwiescie: 200, trzysta: 300, czterysta: 400, piecset: 500, szescset: 600, siedemset: 700, osiemset: 800, dziewiecset: 900 };
  const PNW = new RegExp('\\b(?:' + [PU, PT, PD, PH].map(o => Object.keys(o).join('|')).join('|') + '|tysi(?:ac|ace|ecy))(?: (?:' + [PU, PT, PD, PH].map(o => Object.keys(o).join('|')).join('|') + '|tysi(?:ac|ace|ecy)))*\\b', 'g');
  function plNum(run) {
    const w = run.split(' '), out = []; let v = null, lv = 9, th = false; const end = () => { if (v !== null) out.push(String(v)); v = null; lv = 9; th = false; };
    for (const x of w) { if (/^tys/.test(x)) { if (th || (v !== null && v > 99)) end(); v = (v === null ? 1 : v || 1) * 1000; th = true; lv = 4; continue; } const L = x in PH ? 3 : x in PD ? 2 : x in PT ? 1.5 : 1, n = PH[x] || PD[x] || PT[x] || PU[x] || 0; if (v !== null && L < lv && !(lv === 1.5) && n) { v += n; lv = L; } else { end(); v = n; lv = L; } } end(); return out.join(' ');
  }
  const fold = s => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const LETRE = NATO.map(([L, v]) => [L, new RegExp('\\b(?:' + v + ')\\b', 'g')]);

  /* normalizacja: cyfry osobno, litery ICAO jako @X */
  function norm(raw) {
    let s = ' ' + String(raw) + ' '; s = s.replace(/\b(?:i say again|powtarzam)\b/gi, ' ').replace(/\ba([1-7])\b/g, 'A$1');
    s = s.replace(/[’`]/g, "'").replace(/(\d)[  ,](\d{3})(?=\s*(?:feet|ft|foot))/g, '$1$2').replace(/(\d)\s*[,.]\s*(\d)/g, '$1 . $2').replace(/\b(\d+)\s*-\s*er\b/gi, '$1').replace(/(\d)(?:er|r|R)\b/g, '$1');
    s = s.replace(/\b([A-Z]{3})(\d{1,4}[A-Z]{0,2})\b/g, '$1 $2');                         // LOT3832
    s = s.replace(/\b([A-HJ-NRW])\s?([1-7])\b(?!\s*(?:miles|minutes|knots|feet))/g, (m, a, b) => a === 'A' ? ' @A ' + b + ' ' : m);
    s = s.replace(/\b(via|point|punktu|punkt|przez|short of|taxiway|information|info|informacja|droga|drogi)\s+([a-zA-Z])\b/gi, (m, a, b) => a + ' @' + b.toUpperCase() + ' ');
    for (let i = 0; i < 6; i++) s = s.replace(/(@[A-Z](?:\s\d)?\s*(?:,|and|then|i|oraz)?\s+)([A-Za-z])(\d?)(?=[\s,.]|$)/g, (m, a, b, c) => /^(a|i)$/.test(b) && !c ? m : a + '@' + b.toUpperCase() + ' ' + c + ' ');
    s = s.replace(/\b([BCDEFGHJKLMNRW])\b(?=\s*[,.]|\s+@|\s*$)/g, (m, a, off, str) => str[off - 1] === '@' ? m : '@' + a);
    s = fold2(s).replace(PNW, plNum); s = s.replace(/°/g, ' degrees ').replace(/[!?;:"()/\\]/g, ' ').replace(/'/g, '').replace(/-/g, ' ').replace(/,/g, ' ').replace(/\.(?!\s*\d)/g, ' ').replace(/(^|[^\d\s])\s*\./g, '$1 ');
    s = s.replace(/\b[1-7]\d{0,2}\b(?=[a-z])/g, m => m + ' ');
    s = s.replace(/\bq ?n ?h\b|\bq and h\b|\bqueue ?n ?h\b|\bcue and h\b|\bq n age\b|\bkuh?enha\b|\bku en ha\b/g, 'qnh').replace(/\bi ?l ?s\b|\bi l as\b|\beye l s\b/g, 'ils').replace(/\br n p\b/g, 'rnp').replace(/\bv o r\b/g, 'vor').replace(/\ba t i s\b/g, 'atis');
    s = s.replace(/\b(take|tak|tail) ?(off|of)\b/g, 'takeoff').replace(/\bline ?up\b|\blining up\b|\blined up\b/g, 'lineup').replace(/\bpush ?(back|bag|pack|bak)s?\b/g, 'pushback').replace(/\bstart ?(up|ups|ap)\b/g, 'startup').replace(/\bstand ?by\b/g, 'standby').replace(/\bgo(ing)? a ?round\b/g, 'goaround').replace(/\bread ?back\b/g, 'readback').replace(/\bde ?icing\b|\bthe icing\b|\bodladzani\w+/g, 'deicing').replace(/\bback ?track\b/g, 'backtrack').replace(/\bhold(ing)? (short|shot) (of|off)\b/g, 'holdshort').replace(/\bhold(ing)? short\b/g, 'holdshort').replace(/\brun ?way\b|\branway\b|\brunaway\b/g, 'runway').replace(/\bholding (point|0 \. |pt|points|position)\b/g, 'holdingpoint').replace(/\bto taxi\b/g, 'taxi').replace(/\btaxy|\btaksi\b|\btaxing\b|\btaxiing\b|\btexi\b/g, 'taxi').replace(/\bclear(?=\s+(?:to|for|immediate|runway|takeoff|land|touch))/g, 'cleared').replace(/\bstent\b|\bstent\b/g, 'stand');
    for (const [L, re] of LETRE) s = s.replace(re, ' @' + L + ' ');
    s = s.replace(/\b(twenty|thirty|fou?rty|fifty|sixty|seventy|eighty|ninety|dwadziescia|trzydziesci|czterdziesci|piecdziesiat)(\s+(one|two|three|four|five|six|seven|eight|nine|niner|jeden|dwa|trzy|cztery|piec|szesc|siedem|osiem|dziewiec))?\b/g, (m, a, b, c) => ' ' + TENS[a] + ' ' + (c ? NW[c] : '0') + ' ');
    s = s.replace(/\b[a-z]+\b/g, w => Object.prototype.hasOwnProperty.call(NW, w) ? NW[w] : w);
    s = s.replace(/\d+/g, m => ' ' + m.split('').join(' ') + ' ').replace(/\s+/g, ' ');
    s = s.replace(/(\d) (?:decimal|point|dot|przecinek|kropka|comma|desimal|decimals) (?=\d)/g, '$1 . ').replace(/\bdouble (\d)/g, '$1 $1');
    // homofony cyfr w kontekście liczbowym
    const HM = { to: '2', too: '2', two: '2', for: '4', fore: '4', ate: '8', won: '1', free: '3', sex: '6' };
    for (let i = 0; i < 3; i++) s = s.replace(/(\d|\.|runway|stand|squawk|qnh|heading|wind|degrees|maximum) (to|too|for|fore|ate|won|free|sex)(?= (?:\d|\.))/g, (m, a, b) => a + ' ' + HM[b]);
    s = s.replace(/\b(runway|stand|squawk) (\d) (to|too|for|fore|ate|won|free)(?= *$| (?:via|runway|cleared|wind|facing|approved|line))/g, (m, a, b, c) => a + ' ' + b + ' ' + HM[c]);
    s = s.replace(/\b(stand|runway) (to|too|for)(?= \d)/g, (m, a, b) => a + ' ' + HM[b]);
    s = s.replace(/(\d) (?:o|oh)(?= \d)/g, '$1 0').replace(/(\d) (?:o|oh)(?= \d)/g, '$1 0');                       // "sixteen o two"
    if (/\btaxi\b|\bholding ?point\b|\bvia\b/.test(s)) { s = s.replace(/\b((?:holding ?)?point) 8 ([1-7])\b(?! \d)/g, '$1 @A $2'); s = s.replace(/\b(via(?: @[A-Z](?: [1-7])?)*)((?: 8 [1-7])+)(?! \d)/g, (m, a, b) => a + b.replace(/ 8 ([1-7])/g, ' @A $1')); }      // "81" zamiast "A1"
    return s.replace(/\s+/g, ' ').trim();
  }
  const fold2 = s => s.replace(/@([A-Z])/g, '\u0001$1').split(/(\u0001[A-Z])/).map(p => p[0] === '\u0001' ? '@' + p[1] : fold(p)).join('');
  const lev = (a, b) => { const m = a.length, n = b.length; let p = Array.from({ length: n + 1 }, (_, i) => i); for (let i = 1; i <= m; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[n]; };

  /* ---------- rozpoznanie adresata ----------
     Rozpoznawanie mowy często myli nazwy linii ("Wizz Air" -> "with air", "this R", "wister"). Dlatego porównujemy brzmienie słów
     z nazwami linii i jednocześnie numer lotu z samolotami na częstotliwości; wygrywa samolot, do którego pasuje całość. */
  const SPOKEN = { RYR: 'Ryanair', WZZ: 'Wizz Air', LOT: 'LOT', KLM: 'KLM', SAS: 'Scandinavian', NOZ: 'Nordic', DLH: 'Lufthansa', FIN: 'Finnair', ICE: 'Iceair', RSX: 'Red Sea', ENT: 'Enter Air', EXS: 'Channex' };
  const spoken = (al, num) => ((G.FLT && G.FLT.AIRL[al] && G.FLT.AIRL[al].tel) || SPOKEN[al] || al) + (num ? ' ' + num : '');
  // uproszczony zapis brzmienia: spółgłoski w klasach, samogłoski jako jedna
  function phon(t) {
    return fold(t).replace(/[^a-z]/g, '').replace(/^x/, 'z').replace(/sch|sh|sz|tch|cz|ch/g, '5').replace(/ph/g, 'f').replace(/th/g, '8').replace(/dg|dz|dj/g, '5').replace(/ck/g, 'k').replace(/qu?/g, 'k').replace(/x/g, 'ks').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/wh/g, 'w').replace(/v/g, 'w').replace(/gh(?=t)/g, '').replace(/j/g, 'i').replace(/y/g, 'i').replace(/z/g, 's').replace(/[aeiou]+/g, 'a').replace(/(.)\1+/g, '$1');
  }
  const SIM2 = { 's5': .3, 's8': .4, 't8': .2, 'f8': .3, 'ts': .5, 't5': .5, 'dt': .2, 'd8': .3, 'ds': .6, 'fw': .4, 'bp': .2, 'gk': .2, 'lr': .4, 'lw': .45, 'mn': .4, 'w8': .6, 'dw': .6, 'bw': .5, 'pf': .5, 'ft': .6, 'kt': .55, 'hk': .5, 'g5': .4, 'd5': .5, 'rw': .6, 'nr': .7, 'nl': .7, 'fh': .5, 'k5': .5, 'fk': .7, 'pt': .6, 'ln': .7 };
  const sub = (a, b) => a === b ? 0 : a === 'a' || b === 'a' ? 1 : SIM2[a + b] || SIM2[b + a] || .9;
  const gap = c => c === 'a' ? .2 : c === 'h' ? .3 : /[tdnr]/.test(c) ? .5 : .65;
  function pdist(a, b) { let p = [0]; for (let j = 0; j < b.length; j++) p[j + 1] = p[j] + gap(b[j]); for (let i = 0; i < a.length; i++) { const q = [p[0] + gap(a[i])]; for (let j = 0; j < b.length; j++) q[j + 1] = Math.min(p[j] + sub(a[i], b[j]), p[j + 1] + gap(a[i]), q[j] + gap(b[j])); p = q; } return p[b.length]; }
  const plen = p => { let s = 0; for (const c of p) s += c === 'a' ? .35 : 1; return s; }, glen = p => { let s = 0; for (const c of p) s += gap(c); return s; };
  // wzorce brzmienia nazw (także po polsku i z polskim akcentem)
  const SOUND = { RYR: ['ryanair', 'rajaner', 'raianer'], WZZ: ['wizzair', 'wizer', 'wizz'], LOT: ['lot'], KLM: ['kaelem', 'keielem', 'klm'], SAS: ['scandinavian', 'skandynawian', 'sas', 'eseies'], NOZ: ['nordic', 'norwegian', 'norwedzian'], DLH: ['lufthansa', 'lufthanza'], FIN: ['finnair', 'finer'], ICE: ['iceair', 'aiser', 'icelandair'], RSX: ['redsea', 'redsi'], ENT: ['enterair', 'enter'], EXS: ['channex', 'czaneks', 'jettwo'] };
  const VAR = {}; for (const k in SOUND) VAR[k] = SOUND[k].map(phon).map(p => [p, glen(p)]);
  const ALIAS = {}; for (const k in TEL) for (const a of TEL[k].split('|')) ALIAS[a.replace(/[^a-z]/g, '')] = k;
  const nameMemo = new Map();
  function nameCost(al, words) {   // 0 = nazwa brzmi dokładnie tak, 1 = nie pasuje
    const w = words.join('').replace(/air(?:owi|em|a|ze|u)$/, 'air').replace(/^lot(?:owi|em|u)$/, 'lot').replace(/^klmowi$|^klmem$/, 'klm').replace(/^lufthans(?:ie|y|e|a)$/, 'lufthansa'); if (!w) return 1; if (ALIAS[w] === al) return 0; const key = al + w; if (nameMemo.has(key)) return nameMemo.get(key); const p = phon(w); let b = 1; if (p) for (const [v, n] of VAR[al] || []) b = Math.min(b, 1.2 * pdist(p, v) / (n + glen(p))); b = Math.min(1, b + (ALIAS[w] ? .25 : 0)); if (nameMemo.size > 4000) nameMemo.clear(); nameMemo.set(key, b); return b;
  }
  /* cyfry, także zapisane słowem albo słowem podobnym do cyfry */
  const NUMW = { zero: 0, ziro: 0, oh: 0, o: 0, one: 1, won: 1.2, want: 1.3, wan: 1.1, two: 2, to: 2.15, too: 2.15, tu: 2.1, do: 2.25, three: 3, tree: 3, free: 3.15, fee: 3.3, fri: 3.1, v: 3.4, four: 4, for: 4.15, fore: 4.15, fower: 4, five: 5, fife: 5, fine: 5.3, six: 6, sex: 6.2, sicks: 6.1, shix: 6.2, sheets: 6.35, sheet: 6.35, shifts: 6.35, sits: 6.3, seeks: 6.3, seven: 7, eight: 8, ate: 8.15, aid: 8.3, hate: 8.3, nine: 9, niner: 9, nina: 9.1, noi: 9.3, najn: 9, line: 9.4, ten: '10', eleven: '11', twelve: '12', thirteen: '13', fourteen: '14', fifteen: '15', sixteen: '16', seventeen: '17', eighteen: '18', nineteen: '19',
    jeden: 1, jedynka: 1, dwa: 2, dwojka: 2, trzy: 3, trojka: 3, cztery: 4, czworka: 4, piec: 5, piatka: 5, szesc: 6, szostka: 6, siedem: 7, siodemka: 7, osiem: 8, osemka: 8, dziewiec: 9, dziewiatka: 9, dziesiec: '10', jedenascie: '11', dwanascie: '12', trzynascie: '13', czternascie: '14', pietnascie: '15', szesnascie: '16', siedemnascie: '17', osiemnascie: '18', dziewietnascie: '19' };
  const TENW = { twenty: 2, thirty: 3, forty: 4, fourty: 4, fifty: 5, sixty: 6, seventy: 7, eighty: 8, ninety: 9, dwadziescia: 2, trzydziesci: 3, czterdziesci: 4, piecdziesiat: 5, szescdziesiat: 6, siedemdziesiat: 7, osiemdziesiat: 8, dziewiecdziesiat: 9 };
  const FILL = /^(?:and|hundred|thousand|tysiac|tysiace|tysiecy|set|e|er|uh|um|eh|yyy|eee)$/;
  // słowa, na których znak wywoławczy na pewno się kończy
  const STOP = /^(?:runway|cleared|clear|taxi|taxing|taxiing|hold|holding|contact|monitor|push|pushback|start|startup|lineup|continue|goaround|go|wind|qnh|squawk|via|climb|descend|stand|gate|vacate|standby|give|follow|behind|expedite|report|expect|information|heading|speed|tower|ground|approach|good|hello|bye|roger|affirm|affirmative|negative|confirm|say|stop|turn|facing|readback|correct|cancel|return|decimal|feet|knots|degrees|level|flight|altitude|initial|initially|maintain|pas|zezwalam|zgoda|koluj|zajmij|czekaj|zatrzymaj|kontynuuj|ustap|odejdz|przejdz|kontakt|wypychanie|uruchomienie|stanowisko|wiatr|dzien|dobry|witam|prosze|alfa|alpha|bravo|charlie|delta|echo|foxtrot|golf|hotel|india|juliett?|kilo|lima|mike|november|oscar|papa|quebec|romeo|sierra|tango|uniform|victor|whiske?y|xray|yankee|zulu|time|slot time|minutes|miles|report|maximum|visibility|temperature|departure|przez|punktu|wieza)$/;
  const LEAD = /^(?:gdansk|dansk|gdynia|tower|ground|wieza|ok|okay|yes|and|uh|um|er|eh|well|now|hello|hi|good|morning|afternoon|evening|day|dzien|dobry|witam|czesc|station|calling|a|e|the|is|so)$/;
  const NUMCTX = /^(?:squawk|qnh|decimal|runway|heading|stand|gate|level|altitude|speed|point|kod|pas|wind|time|stanowisko|wieza|tower|ground|approach|maximum|minus|in)$/;
  /* litery w znaku wywoławczym (RYR3EM = „Ryanair three echo mike”): słowo z alfabetu ICAO, pojedyncza litera albo zlepek liter po cyfrze */
  const LTR = {}; for (const [L, v] of NATO) for (const x of v.split('|')) if (!x.includes(' ')) LTR[fold(x).replace(/[^a-z]/g, '')] = L; Object.assign(LTR, { dzuliet: 'J', dzuliett: 'J', juniform: 'U', jankes: 'Y', jankie: 'Y', fokstrot: 'F', foks: 'F', siera: 'S', sjera: 'S', kebek: 'Q', eksrej: 'X', iksrej: 'X', wisky: 'W', lyski: 'W', liski: 'W', wiski: 'W', lajma: 'L', marc: 'M', might: 'M', mite: 'M', mik: 'M', gulf: 'G', gold: 'G', hotell: 'H', otel: 'H', motel: 'H', keelo: 'K', killo: 'K', kylo: 'K', ecko: 'E', ego: 'E', ekho: 'E', pappa: 'P', poppa: 'P', tengo: 'T', tanga: 'T', mango: 'T', vector: 'V', wektor: 'V', zoolu: 'Z', lulu: 'Z', delter: 'D', romero: 'R', romio: 'R', novembre: 'N' });
  const LP = {}; for (const [L, v] of NATO) LP[L] = [...new Set(v.split('|').slice(0, 2).map(x => phon(x)))];
  function units(raw) {
    const U = [], re = /[\p{L}']+|\d/gu; let m; const push = (o, m, n) => U.push(Object.assign({ a: m.index, b: m.index + m[0].length, n }, o));
    while ((m = re.exec(raw))) {
      const c = m[0]; if (/\d/.test(c)) { push({ d: c, c: 0 }, m, U.length); continue; } const w = fold(c.replace(/'/g, '')); if (!w) continue; const pu = U[U.length - 1], nextTo = pu && pu.b === m.index && (pu.d !== undefined || pu.L); if (w === 'ray' && pu && (pu.w === 'x' || pu.w === 'iks')) { pu.L = 'X'; pu.b = m.index + c.length; pu.w = 'xray'; continue; } if (/^[a-z]{1,3}$/.test(w) && (nextTo && !/^(?:er|st|nd|rd|th|ft|kt|nm)$/.test(w) || /^[A-Z]{1,3}$/.test(c) && pu && (pu.d !== undefined || pu.L) && !/^(?:qnh|ils|rnp|vor|ctr|vfr|ifr|atc|sid)$/.test(w))) { w.toUpperCase().split('').forEach((L, i) => push(i ? { w: '', L } : { w, L }, { index: m.index + i, 0: c[i] })); continue; } if (LTR[w] && !(w in NUMW)) { push({ w, L: LTR[w] }, m); continue; }
      const v = Object.prototype.hasOwnProperty.call(NUMW, w) ? NUMW[w] : undefined;
      if (typeof v === 'string') { push({ w, d: v[0], c: 0, hd: true }, m); push({ w: '', d: v[1], c: 0 }, m); } else if (v !== undefined) push({ w, d: String(Math.floor(v)), c: +(v % 1).toFixed(2) }, m);
      else if (Object.prototype.hasOwnProperty.call(TENW, w)) { push({ w, d: String(TENW[w]), c: 0, ten: true }, m); } else push({ w }, m);
    }
    for (let i = 0; i < U.length; i++) if (U[i].ten) { const n = U[i + 1]; if (!(n && n.d && n.d !== '0' && !n.hd && n.w)) U.splice(i + 1, 0, { w: '', d: '0', c: 0, a: U[i].a, b: U[i].b }); }
    for (const u of U) { u.p = u.w ? phon(u.w) : ''; if (/^\d$/.test(u.d || '') && !u.w && u.a > 0 && raw[u.a - 1] === '.' && /\d/.test(raw[u.a - 2] || '')) u.dot = true; }
    return U;
  }
  const DW = [['sara', 0], ['wan', 1], ['ta', 2], ['8ra', 3], ['fra', 3], ['far', 4], ['faw', 5], ['saks', 6], ['sawan', 7], ['at', 8], ['nan', 9]];
  const dMemo = new Map();
  const lMemo = new Map();
  function dcost(u, d) {   // jak bardzo jednostka różni się od cyfry (albo litery) d
    if (d > '9') { if (u.L) return u.L === d ? 0 : 1; if (!u.p || (u.d !== undefined && u.c < .1)) return 1; const k = u.p + d; let c = lMemo.get(k); if (c === undefined) { c = 1; for (const p of LP[d]) c = Math.min(c, .3 + pdist(u.p, p) / Math.max(1.5, plen(p)) * .9); lMemo.set(k, c); if (lMemo.size > 4000) lMemo.clear(); } return Math.min(1, c); } if (u.L) return 1;
    if (u.d !== undefined) { if (u.d === d) return u.c; if (!u.w) return 1; } if (!u.p) return 1; const k = u.p + d; let c = dMemo.get(k); if (c === undefined) { c = 1; for (const [p, x] of DW) if (String(x) === d) c = Math.min(c, .3 + pdist(u.p, p) / Math.max(1.5, plen(p)) * .8); dMemo.set(k, c); if (dMemo.size > 4000) dMemo.clear(); } return Math.min(1, c);
  }
  /* koszt dopasowania numeru od jednostki i; part = wypowiedź jeszcze trwa */
  function numMatch(U, i, num, part) {
    const hl = /[A-Z]/.test(num), L = num.length, M = Math.min(U.length - i, L + 4); let best = null; const first = [0]; for (let j = 1; j <= L; j++) first[j] = j <= L - 2 ? .3 + .08 * (j - 1) : .3 + .75 * j; let p = first; let real = 0;
    for (let k = 0; k < M; k++) {
      const u = U[i + k]; if (u.d === undefined && !(hl && u.L) && (STOP.test(u.w) || u.w.length > 9)) break; if (u.d !== undefined || (hl && u.L)) real++; if (hl && u.L && real === 1) break;
      const sk = u.d !== undefined && (!u.w || u.c < .1) ? .85 : FILL.test(u.w) ? .05 : u.d !== undefined ? .5 : .55; const q = [p[0] + sk + (k ? 0 : .2)];
      for (let j = 1; j <= L; j++) q[j] = Math.min(p[j - 1] + dcost(u, num[j - 1]), p[j] + sk, q[j - 1] + .75);
      p = q; let c = p[L]; const nx = U[i + k + 1]; if (nx && !nx.w && nx.d !== undefined && nx.a === u.b && !u.w) c += .3; if (real && (!best || c < best.c - 1e-9)) best = { c, to: i + k + 1 };
      if (part && real && i + k + 1 === U.length) for (let j = 1; j < L; j++) { const cp = p[j] + .06 * (L - j); if (!best || cp < best.c) best = { c: cp, to: i + k + 1 }; }
    }
    return best;
  }
  /* szuka znaku wywoławczego; zwraca {id, score, a, b} (zakres w tekście), {ambiguous} albo null */
  function hear(raw, list, part) {
    const U = units(raw), n = U.length; if (!n || !list.length) return null; const all = []; const als = [...new Set(list.map(a => a.al))]; const low = fold(raw.replace(/ł/g, 'l').replace(/Ł/g, 'L'));
    const lead = i => { for (let k = 0; k < i; k++) if (!(U[k].w && LEAD.test(U[k].w))) return false; return true; }; const w = k => U[k] ? U[k].w || '' : '';
    for (let i = 0; i < n; i++) {
      if (U[i].d !== undefined && !U[i].w && i && U[i - 1].d !== undefined && !U[i - 1].w && U[i - 1].b === U[i].a) continue;           // środek liczby
      if (U[i].d === undefined && STOP.test(w(i))) continue; const pv = w(i - 1), at0 = lead(i);
      const mention = /^(?:behind|the|landing|departing|arriving|following|follow|after|to|za|od|number|traffic)$/.test(pv) && !at0; if (NUMCTX.test(pv) || (NUMCTX.test(w(i - 2)) && /^(?:is|code|the|to|nr|number)$/.test(pv))) continue;
      for (let j = i; j <= Math.min(n, i + 4); j++) {   // [i, j) = nazwa, od j numer
        if (j > i && STOP.test(w(j - 1)) && U[j - 1].d === undefined && !(j === i + 2 && ALIAS[w(i) + w(i + 1)])) break; const nm = []; let dig = 0; for (let k = i; k < j; k++) { if (U[k].w && !(U[k].d !== undefined && U[k].c < .1)) nm.push(U[k].w); else dig++; } if (dig > 3 || (j > i && !nm.length)) continue; const nx = U[j]; if (!nx) continue;
        if (nx.d === undefined && !FILL.test(nx.w) && j > i && !(U[j + 1] && U[j + 1].d !== undefined)) continue; const nc = {}; for (const al of als) nc[al] = nm.length ? Math.min(1, nameCost(al, nm) + dig * .18) : 1;
        for (const a of list) {
          const r = numMatch(U, j, a.num, part); if (!r) continue; const kn = a.num.length < 4 ? 1.2 : 1; const hl = /[A-Z]/.test(a.num), dcnt = U.slice(j, r.to).filter(u => u.d !== undefined || (hl && u.L)).length; if (dcnt < 2 && !part) continue;
          const q = nc[a.al]; if (q > .6 ? !(r.c <= .05 && (dcnt >= 4 || (dcnt >= 3 && (at0 || r.to >= n)))) && !(at0 && r.c <= .3 && dcnt >= 3) : r.c > 1.65 || q > (r.c <= .3 ? .6 : r.c <= .75 ? .5 : r.c <= 1.1 ? .3 : .16)) continue;
          let s = 1 - .2 * r.c * kn - .25 * nc[a.al]; if (mention) s -= .36; else if (!at0) s -= r.to >= n ? .02 : .06; all.push({ s, a, i, j, to: r.to, nc: nc[a.al], c: r.c, whole: dcnt >= a.num.length });
        }
      }
    }
    // sama nazwa linii, bez numeru
    for (let i = 0; i < Math.min(n, 5); i++) for (let j = i + 1; j <= Math.min(n, i + 3); j++) {
      if (U.slice(i, j).some(u => !u.w)) break; const al = ALIAS[U.slice(i, j).map(u => u.w).join('')]; if (!al || !als.includes(al) || !lead(i)) continue; const wd = U.slice(i, j).map(u => u.w).join(' '), nxd = U[j] && U[j].d !== undefined && !(U[j].w && U[j].c);
      if (/^(?:load|lord|lat|lod|laut|plot|lots|slot|ice|enter|with air|fin|finer)$/.test(wd) && !(wd === 'with air' || wd === 'finer')) continue; if (nxd) { continue; } const mine = list.filter(a => a.al === al); if (mine.length === 1) all.push({ s: .7, a: mine[0], i, to: j, nc: 0, c: 0, bare: true }); else all.push({ s: .35, amb: mine.map(a => a.id), i, to: j });
    }
    if (!all.length) return null; all.sort((x, y) => y.s - x.s || x.i - y.i); const b = all[0]; const span = x => ({ a: U[x.i].a, b: U[x.to - 1].b, nb: x.j > x.i ? U[x.j].a : U[x.i].a, whole: !!x.whole, i: x.i }); if (b.amb) return Object.assign({ score: b.s, ambiguous: b.amb }, span(b));
    const per = new Map(); for (const x of all) if (x.a && (!per.has(x.a.id) || per.get(x.a.id).s < x.s)) per.set(x.a.id, x); const o = [...per.values()].filter(x => x.a.id !== b.a.id && Math.abs(x.i - b.i) <= 2 && b.s - x.s < .045);
    if (b.s < .64) return b.nc < .3 && !b.bare ? Object.assign({ score: .3, ambiguous: list.filter(a => a.al === b.a.al).map(a => a.id) }, span(b)) : null;
    if (o.length && b.s < .985) return Object.assign({ score: .35, ambiguous: [b.a.id].concat(o.map(x => x.a.id)) }, span(b)); return Object.assign({ score: Math.min(1, b.s), id: b.a.id, al: b.a.al, num: b.a.num, bare: !!b.bare }, span(b));
  }
  const SIDN = [['DEXIR', /\bde[xk]\w*|\bdegs?\w*r\b|\btexer\b|\bdeck sir\b/], ['IRLUN', /\birl\w*|\bir ?l[ou]+n\b|\bearl\w*|\bear ?l\w+|\birish\b|\bhere ?loon\b|\bear ?loon\b/], ['NIKMI', /\bni[ck]k?\w*|\bnick me\b|\bnik me\b|\bmcme\b/], ['VAPOS', /\bvap\w*|\bwap\w*|\bvappo\w*|\bbap+os\b/], ['VIZAN', /\bvi[sz]+\w*|\bvision\b|\bwi[sz]an\b|\bviz an\b/]];
  const num = m => m.replace(/\D/g, '');

  function rwyOf(s) { const m = s.match(/\b(?:runway|pas|pasa|rwy)(?: in use)?(?: is)? (\d) (\d)\b/); if (m) { const r = m[1] + m[2]; return r; } return null; }
  function twyList(t) { const out = []; const re = /@([A-Z])(?: ([1-7])(?! \d))?/g; let m; while ((m = re.exec(t))) { const n = m[1] === 'A' && m[2] ? 'A' + m[2] : m[1]; if (/^(A\d?|[BCDEFGHJKLMNRW])$/.test(n)) { if (m[1] !== 'A' && m[2]) { out.push(n); out.push('A' + m[2]); } else out.push(n); } } return out.filter((x, i) => x !== out[i - 1]); }

  /* komendy z tekstu po usunięciu znaku wywoławczego */
  function commands(s, ctx) {
    const C = []; const has = re => re.test(s); let m; const push = (c, o) => C.push(Object.assign({ c }, o)); const rwy = rwyOf(s);
    const neg = /\b(negative|negatyw|nie)\b/.test(s); if (/\bstandby for\b/.test(s)) { push('STANDBY'); return C; }
    if (has(/\bcancel (your )?takeoff\b|\bcancel takeoff clearance\b|\babort takeoff\b|\babort\b.*\btakeoff\b|\bprzerwij start\b|\banuluj start\b/)) { push('CANCELTO'); return C; }
    if (has(/\bgoaround\b|\bodejdz\b|\bdrugi krag\b|\bdrugi okrag\b/)) { push('GOAROUND'); }
    if (has(/\bstop immediately\b|\bstop stop\b|\bimmediate stop\b|\bzatrzymaj sie natychmiast\b/)) { push('HOLD', { imm: true }); return C; }
    // zezwolenie ATC
    const sid = (() => { for (const [n, re] of SIDN) if (re.test(s)) return n; return null; })(); const sidTail = s.match(/(\d) @([HB])\b/) || (s.toUpperCase().match(/(?:VAPOS|VIZAN|DEXIR|IRLUN|NIKMI) (\d) ([HB])\b/));
    const sq = s.match(/\b(?:squawk|squak|squawking|squad|skok|squalk|transponder|kod)(?: code)?((?: \d){4}|(?: \d){3}(?! ?\d))/); const isLand = has(/\bcleared (?:to )?(?:land|landing|touch)|\bland(?:ing)? runway\b|\bzezwalam (?:na )?ladowa(?:nie|c)\b|\bladowa(?:nie|c)\b.*\b(?:zezwalam|zgoda)\b|\bzgoda na ladowanie\b|\bmozna ladowac\b/);
    const toff = has(/\bcleared (?:for )?(?:an )?(?:immediate )?(?:the )?takeoff\b|\btakeoff (?:runway \d \d )?(?:approved|clearance)\b|\bcleared (?:for )?(?:runway \d \d )?(?:immediate )?takeoff\b|\bzezwalam (?:na )?(?:natychmiastowy )?start(?:owac)?\b(?! i ladow)|\bstart(?:owac)? zezwalam\b(?! na lad| lad)|\bzgoda na start\b(?! ?up)|\bstart zatwierdzony\b|\bmozna startowac\b/) || (/\bcleared\b.*\btakeoff\b/.test(s) && !/\bnot\b|\bafter takeoff\b/.test(s));
    const clrTo = s.match(/\bcleared to (?!land|cross|line|enter|taxi|push|start|the )([a-z]+(?: [a-z]+)?)/);
    if (!isLand && !toff && (clrTo || /\bclearance\b.*\b(?:squawk|departure)\b/.test(s) || (sq && (sid || /\bdeparture\b|\bodlot\b/.test(s))) || (/\bcleared\b/.test(s) && (sid || /\bdeparture\b/.test(s))) || (/\bzezwalam na lot\b|\bzgoda na lot\b/.test(s)))) {
      const al = s.match(/\b(?:climb|initial climb|initially|altitude|maintain|wznos)\b[^@]*?((?:\d ?)+(?:thousand ?|hundred ?)?(?:\d hundred)?)/), fl = s.match(/\bflight level ((?:\d ?){2,3})/);
      push('CLR', { dest: clrTo ? clrTo[1] : null, sid, sidTail: sidTail ? sidTail[1] + sidTail[2] : null, rwy, sq: sq ? num(sq[1]) : null, alt: fl ? { fl: +num(fl[1]) } : al ? { ft: altVal(al[1]) } : null });
    } else if (sq) push('SQUAWK', { sq: num(sq[1]) });
    if (has(/\bsquawk ident\b|\bident\b/)) push('IDENT');
    // wypychanie / uruchomienie
    const pb = has(/\bpushback\b|\bpush\b(?! to talk)|\bwypychani\w*|\bwypychac\b/), su = has(/\bstartup\b|\bstart up\b|\bstart engines?\b|\bengine start\b|\buruchomieni\w*|\bstart (?:is )?approved\b/);
    if ((pb || su) && !toff) {
      let f = null; const fm = s.match(/\b(?:facing|face|nose|dziobem|przodem|nosem|kierunk\w*|tail)(?: to)?(?: the)?(?: na)? (?:runway )?(north ?west|north ?east|south ?east|south ?west|north|south|east|west|2 9|1 1|left|right|polnoc\w*|poludni\w*|wschod\w*|zachod\w*|@[A-Z](?: \d)?)/); const tail = /\btail\b/.test(s);
      if (fm) { const v = fm[1]; const map = { north: ['f_n', 180], northwest: ['f_w', 180], 'north west': ['f_w', 180], west: ['f_w', 180], southwest: ['f_w', 180], 'south west': ['f_w', 180], south: ['f_s', 0], southeast: ['f_e', 0], 'south east': ['f_e', 0], east: ['f_e', 0], northeast: ['f_e', 0], 'north east': ['f_e', 0], '2 9': ['f_29', 0], '1 1': ['f_11', 180], left: ['left', 180], right: ['right', 0] }; let r = map[v]; if (!r) { if (/^polnoc/.test(v)) r = ['f_n', 180]; else if (/^poludn/.test(v)) r = ['f_s', 0]; else if (/^wschod/.test(v)) r = ['f_e', 0]; else if (/^zachod/.test(v)) r = ['f_w', 180]; else if (v[0] === '@') r = [null, /@(N|H|G)/.test(v) || /@A [67]/.test(v) ? 180 : 0]; } if (r) f = { key: r[0], dir: tail ? 180 - r[1] : r[1], tail }; }
      push('PUSH', { push: pb, start: su, f, neg: /\b(not approved|negative|standby|hold)\b/.test(s) });
    }
    // pas
    const cond = s.match(/\b(?:behind|after|za) (?:the )?(landing|departing|arriving|next|ladujac\w+|startujac\w+)?\s*((?:@[A-Z]|[a-z0-9 ])*?)(?= lineup| line up| on (?:short|final|\d)|$)/); const lu = has(/\blineup\b|\bline (?:up )?and wait\b|\bzajm(?:ij|uj) pas\b|\bzaj(?:ac|mowac) pas\b|\benter runway\b/); const bt = has(/\bbacktrack\b/);
    if (toff) push('TAKEOFF', { rwy, imm: has(/\bimmediate\b|\bnatychmiast\w*/) });
    else if (lu || (bt && !/\btaxi\b/.test(s))) { const via = s.match(/\bvia ((?:@[A-Z](?: \d)? ?)+)/); push('LINEUP', { rwy, bt, via: via ? twyList(via[1]) : null, behind: cond && (cond[1] || /\bbehind\b.*\bbehind\b/.test(s)) ? { kind: /dep|start/.test(cond[1] || '') ? 'dep' : 'land', who: airlineIn(cond[2] || s) } : null }); }
    if (isLand) push('LAND', { rwy, tg: has(/\btouch\b/) });
    else if (has(/\bcontinue(?: the)?(?: your)? approach\b|\bcontinue\b(?=.*\b(?:runway|number|expect|wind)\b)(?!.*taxi)|\bkontynuuj podejscie\b/) && !lu) push('CONTAPP', { rwy, num: (s.match(/\b(?:number|numer)(?: do ladowania)? (\d)/) || [])[1] || null, late: has(/\bexpect late\b/) });
    // kołowanie
    const tx = has(/\btaxi\b|\bkoluj\w*|\bkolowani\w*|\bcontinue (?:via|to|straight|on)\b|\bproceed\b/); const viaM = s.match(/\b(?:via|przez|wia|fire|droga|drogami|along|using)((?:(?: and| then| i| oraz| taxiways?| taxiway)* @[A-Z](?: [1-7](?! \d))?)+)/);
    const stand = s.match(/\b(?:stand|gate|stanowisk\w+|stanowiska nr|position|parking)(?: number)?((?: \d){1,2})\b/), hpM = s.match(/\b(?:holdingpoint|holding|punktu(?: oczekiwania)?|punkt oczekiwania|oczekiwania|point)(?: runway \d \d)?(?: (?:at|on|taxiway))? @([A-Z])(?: ([1-7])(?! \d))?/), short = s.match(/\bholdshort(?: of)?(?: the)?(?: taxiway| runway)? ?((?:\d \d)|(?:@[A-Z](?: [1-7](?! \d))?))?/) || s.match(/\bczekaj przed(?: pasem| droga)? ?((?:\d \d)|(?:@[A-Z](?: [1-7])?))/);
    if (has(/\bcontinue taxi\b|\bkontynuuj kolowanie\b|\bresume taxi\b|\bcontinue taxiing\b|^continue\b(?! approach| climb| descent| descend| on| via| to| straight| present| runway)|^(?:kontynuuj|dalej)\b(?! podejscie)/) && !hpM && !stand && !viaM) push('CONT');
    else if ((tx || (hpM && !lu && !toff && !isLand) || (stand && !pb && !su && !has(/\bvacate\b/) && (viaM || tx))) && !(toff || lu || isLand)) {
      let to = null; const dice = has(/\bdeicing\b/); if (stand) { const id = num(stand[1]).replace(/^0/, ''); to = { type: id === '50' || id === '51' || dice ? 'deice' : 'stand', id }; } else if (hpM) to = { type: 'hold', id: hpM[1] === 'A' && hpM[2] ? 'A' + hpM[2] : hpM[1] }; else if (dice) to = { type: 'deice', id: null }; else if (has(/\bstand\b|\bgate\b|\bstanowisk\w+|\bapron\b/)) to = { type: 'stand', id: null }; else if (rwy) to = { type: 'hold', id: null };
      let via = viaM ? twyList(viaM[1]) : []; if (!viaM && to) { const after = s.match(/\btaxi (?:via )?((?:@[A-Z](?: \d)? ?){2,})/); if (after) via = twyList(after[1]); } if (to && to.type === 'hold' && to.id && via.length && via[via.length - 1] !== to.id && !via.includes(to.id)) { /* punkt na końcu trasy jest domyślny */ }
      push('TAXI', { to, via, rwy: rwyOf(s.replace(/\bholdshort(?: of)?(?: the)? runway \d \d/, '')), short: short && short[1] ? (/^\d/.test(short[1]) ? { type: 'rwy', id: short[1].replace(' ', '') } : { type: 'twy', id: twyList(short[1])[0] }) : null, bt });
    } else if (short && !lu && !toff) push('SHORT', { id: short[1] ? (/^\d/.test(short[1]) ? short[1].replace(' ', '') : twyList(short[1])[0]) : null });
    if (has(/\bhold position\b|\bhold your position\b|\bholdingpoint now\b|\bstop taxi\b|^stop\b|\bstop there\b|\bhold there\b|\bhold present position\b|\bzatrzymaj sie\b|\bczekaj na pozycji\b|\bpozostan na pozycji\b/) && !C.some(c => c.c === 'TAXI')) push('HOLD', {});
    if ((m = s.match(/\b(?:give way|give priority|ustap)(?: to)?(?: the)?(?: pierwszenstwa?)? ?(.*)/))) push('GIVEWAY', { who: airlineIn(m[1]), txt: m[1] });
    else if ((m = s.match(/\bfollow (?:the )?(?!me\b)(.*)/)) && !lu) push('FOLLOW', { who: airlineIn(m[1]), txt: m[1] });
    if (has(/\bvacate\b|\bzwolnij pas\b|\bopusc pas\b|\bzjazd\b|\bzjedz\b/) || (isLand && /\bvia @/.test(s))) { const v = s.match(/\b(?:vacate|zwolnij|opusc|zjazd|zjedz)\b[^@]*((?:@[A-Z](?: \d)? ?)+)/) || s.match(/\bvia ((?:@[A-Z](?: \d)? ?)+)/); push('VACATE', { via: v ? twyList(v[1])[0] : null, side: has(/\bleft\b/) ? 'L' : has(/\bright\b/) ? 'R' : null }); }
    if (has(/\bexpedite\b|\bas soon as possible\b|\bwithout delay\b|\bquickly\b|\bprzyspiesz\b/) && !toff) push('EXPED');
    // zmiana częstotliwości
    if (!/\b(?:contact|monitor|switch|change|call|kontakt|przejdz|lacznosc|hello|good (?:morning|day|afternoon|evening))\b/.test(s) && (m = s.match(/^(?:and |now )?(tower|ground|approach|departure|radar) (?:is |on |now )*(1 [123] \d)/))) push('FREQ', { to: m[1] === 'tower' ? 'TWR' : m[1] === 'ground' ? 'GND' : 'APP', f: null, mon: false });
    if ((m = s.match(/\b(contact|contacts|monitor|switch to|change to|call|przejdz na|przejdz do|lacznosc z|lacznosc|kontakt z|kontakt|skontaktuj sie z)\b(.*)/)) && !/\bdo you\b/.test(s)) {
      const r = m[2]; let to = /\btower|\bwiez/.test(r) ? 'TWR' : /\bground\b|\bziemi/.test(r) ? 'GND' : /\bapproach\b|\bdeparture\b|\bradar\b|\bdirector\b|\bzblizani/.test(r) ? 'APP' : /\bdeicing\b|\bwelcome\b/.test(r) ? 'DEICE' : null; const fq = r.match(/(1 [123] \d) ?\.? ?((?:\d ?){1,3})/); const f = fq ? num(fq[1]) + '.' + num(fq[2]) : null;
      if (!to && f) to = /^118/.test(f) ? 'TWR' : /^131\.3/.test(f) ? 'GND' : /^127|^133/.test(f) ? 'APP' : /^131\.5/.test(f) ? 'DEICE' : null; if (to) push('FREQ', { to, f, mon: m[1] === 'monitor' });
    }
    if (has(/\breadback\b.*\bcorrect\b|\breadback ok\b|\bcorrect readback\b|\bpotwierdzenie poprawne\b|\bpowtorzenie poprawne\b/) || (/^(that is |thats )?correct$/.test(s))) push('RBOK', {});
    if (has(/\bstandby\b|\bczekaj$|\bprosze czekac\b|\bzaraz wroce\b/) && !C.some(c => c.c === 'PUSH' && !c.neg || c.c === 'LINEUP')) push('STANDBY');
    if (has(/\bsay again\b|\brepeat\b|\bpowtorz\b/)) push('SAYAG');
    if ((m = s.match(/\b(?:information|info|informacja|atis)(?: is| code)? @([A-Z])/))) push('INFO', { l: m[1] });
    if ((m = s.match(/\bqnh(?: is)?((?: \d){3,4})/))) push('QNH', { q: +num(m[1]) });
    if ((m = s.match(/\b(?:wind|wiatr)((?: \d){3})(?: (?:degrees|stopni))?((?: \d){1,2})(?: (?:knots|wez\w+))?(?: (?:maximum|porywy)((?: \d){1,2}))?/))) push('WIND', { dir: +num(m[1]), spd: +num(m[2]), gst: m[3] ? +num(m[3]) : null }); else if (/\bwind\b.*\bcalm\b|\bwiatr\b.*\b(?:cisza|spokojny)\b/.test(s)) push('WIND', { calm: true }); else if (/\bwind\b.*\d|\bwiatr\b/.test(s)) push('WIND', {});
    if ((m = s.match(/\b(?:climb|descend|maintain|wznos\w*|znizaj\w*|utrzymuj|poczatkowo)(?: to| and maintain| do)?(?: altitude| wysokosc\w*)?( flight level)? ?((?:\d ?)+(?:thousand ?|hundred ?)?(?:\d hundred)?)(?: feet)?/)) && !C.some(c => c.c === 'CLR')) push('ALT', { up: !/\bdescend\b/.test(s), fl: m[1] ? +num(m[2]) : null, ft: m[1] ? null : altVal(m[2]) });
    if ((m = s.match(/\b(?:heading) ((?:\d ?){2,3})/))) push('HDG', { h: +num(m[1]), side: /\bleft\b/.test(s) ? 'L' : /\bright\b/.test(s) ? 'R' : null }); else if (has(/\brunway heading\b/)) push('HDG', { rwy: true });
    if (has(/\bminimum (?:approach )?speed\b|\bfinal approach speed\b/)) push('SPD', { min: true }); else if ((m = s.match(/\bspeed ((?:\d ?){3})/))) push('SPD', { v: +num(m[1]) });
    if ((m = s.match(/\b(?:report|advise|zglos|call me|let me know)\b(.*)/)) && !C.some(c => c.c === 'FREQ')) push('REPORT', { what: /ready|gotow/.test(m[1]) ? 'ready' : /vacat|zwoln/.test(m[1]) ? 'vacated' : /establish/.test(m[1]) ? 'established' : /final|miles?|prost/.test(m[1]) ? 'final' : 'other' });
    if ((m = s.match(/\bexpect\b(.*)/)) && !C.some(c => /CLR|CONTAPP/.test(c.c))) { const mn = m[1].match(/((?:\d ?){1,2}) minutes?/); push('EXPECT', { min: mn ? +num(mn[1]) : null, stand: (m[1].match(/stand((?: \d){1,2})/) || [])[1] ? num(m[1].match(/stand((?: \d){1,2})/)[1]) : null, rwy: rwyOf(m[1]) }); }
    if (has(/\breturn to (?:the )?(?:stand|gate|apron)\b/) && !C.some(c => c.c === 'TAXI')) push('TAXI', { to: { type: 'stand', id: null }, via: viaM ? twyList(viaM[1]) : [] });
    if (has(/\bradio check\b|\bhow do you read\b|\bjak mnie slyszysz\b/)) push('RADIO');
    if (has(/\bare you ready\b|\bready for (?:departure|pushback|immediate)\b|\bconfirm ready\b|\bgotowy\b/) && !C.length) push('ASKREADY');
    if (has(/\btow\b|\btug\b|\bholownik\b/) && !C.length) push('TOW');
    if (!C.some(c => /^(?:LAND|CONTAPP|GOAROUND|TAKEOFF|LINEUP|GIVEWAY|FOLLOW|TAXI|HOLD|CONT|CLR|PUSH)$/.test(c.c))) { if ((m = s.match(/\b(?:number|numer)(?: do ladowania)? (\d)\b/))) push('SEQ', { n: +m[1] }); else if (has(/\btraffic\b|\bruch\b|\b(?:cessna|piper|diamond|tecnam|robinson|helicopter|light ?aircraft|smiglow\w+|lekki samolot)\b/)) push('TRAFF'); }
    if (!C.length) { if (has(/\bapproved\b|\bzatwierdzam\b|\bzgoda\b/)) push('APPROVED'); else if (has(/\baffirm\w*\b|\btak\b|\byes\b/)) push('AFFIRM'); else if (neg || has(/\bno\b/)) push('NEG'); else if (has(/\broger\b|\bcopied\b|\bunderstood\b|\bprzyjalem\b/)) push('ROGER'); else if (has(/\bdisregard\b/)) push('DISREG'); else if (has(/\bhello\b|\bgood (?:morning|afternoon|evening|day)\b|\bdzien dobry\b|\bczesc\b|\bdobry wieczor\b/)) push('GREET'); else if (has(/\bbye\b|\bgoodbye\b|\bdo widzenia\b|\bthank/)) push('BYE'); else if (rwy && ctx && ctx.wantsRwy) push('ROGER'); }
    return C;
  }
  /* „nie niżej niż 700 stóp” (niski przelot) to dolna granica, a nie polecenie zmiany wysokości */
  function floorAlt(s, C) { const m = s.match(/\b(?:nie (?:nizej|ponizej|mniej)|not (?:below|lower)|at or above|minimum|minimalnie|co najmniej)(?: niz| than)?(?: wysokosci?| altitude)?((?: \d)+(?: (?:thousand|tysi\w+))?(?:(?: \d)+)?(?: (?:hundred|set\w*))?)/); if (!m) return C; const ft = altVal(m[1].replace(/tysi\w+/, 'thousand').replace(/set\w*/, 'hundred')); if (!(ft >= 300 && ft <= 3000)) return C; const i = C.findIndex(c => c.c === 'ALT' && c.ft === ft); if (i >= 0) C.splice(i, 1); if (!C.some(c => c.c === 'ALT' && c.min)) C.push({ c: 'ALT', ft, min: true }); return C; }
  function altVal(t) { t = ' ' + t.trim() + ' '; let v = 0; const th = t.match(/((?:\d ?)+) ?thousand/); if (th) { v = +num(th[1]) * 1000; const h = t.slice(t.indexOf('thousand') + 8).match(/(\d) ?hundred/); if (h) v += +h[1] * 100; } else { const h = t.match(/((?:\d ?)+) ?hundred/); v = h ? +num(h[1]) * 100 : +num(t); } return v || null; }
  /* szczegóły kołowania i wypychania wyjęte z dowolnie zbudowanego zdania (dla nlu.js) */
  function taxiSlots(s, rwy) {
    const viaM = s.match(/\b(?:via|przez|wia|droga|drogami|drogi|along|using|droge)((?:(?: and| then| i| oraz| potem| nastepnie| taxiways?| droge| droga)* @[A-Z](?: [1-7](?! \d))?)+)/), stand = s.match(/\b(?:stand|gate|stanowisk\w+|position|parking|miejsc\w+)(?: number| nr| numer| postojow\w+| position| is| to| jest| bedzie)*((?: \d){1,2})\b(?! \d)/), dice = /\bdeicing\b/.test(s);
    const hpM = s.match(/\b(?:holdingpoint|holding|punktu(?: oczekiwania)?|punkt oczekiwania|oczekiwania|point)(?: (?:runway|pasa|pas) \d \d)?(?: (?:at|on|taxiway))? @([A-Z])(?: ([1-7])(?! \d))?/), short = s.match(/\bholdshort(?: of)?(?: the)?(?: taxiway| runway)? ?((?:\d \d)|(?:@[A-Z](?: [1-7](?! \d))?))?/);
    let to = null; if (stand) { const id = num(stand[1]).replace(/^0/, ''); to = { type: id === '50' || id === '51' || dice ? 'deice' : 'stand', id }; } else if (hpM) to = { type: 'hold', id: hpM[1] === 'A' && hpM[2] ? 'A' + hpM[2] : hpM[1] }; else if (dice) to = { type: 'deice', id: null };
    let via = viaM ? twyList(viaM[1]) : []; if (!viaM) { const q = s.match(/\b(?:taxi|koluj\w*|jedz\w*|kolowac)(?: via)? ((?:@[A-Z](?: \d)? ?){2,})/); if (q) via = twyList(q[1]); } if (to && to.type === 'hold' && to.id) via = via.filter((x, i) => !(x === to.id && i === via.length - 1));
    return { to, via, rwy: rwyOf(s.replace(/\bholdshort(?: of)?(?: the)? runway \d \d/, '')) || rwy || null, short: short && short[1] ? (/^\d/.test(short[1]) ? { type: 'rwy', id: short[1].replace(' ', '') } : { type: 'twy', id: twyList(short[1])[0] }) : null };
  }
  function pushSlots(s) { const c = commands('pushback ' + s.replace(/\b(?:takeoff|standby|hold|negative)\b/g, ' '), {}).find(x => x.c === 'PUSH'); let f = c ? c.f : null; if (!f && /\b(?:na |w strone )?(wschod|zachod|polnoc|poludni)\w*/.test(s)) { const w = s.match(/\b(wschod|zachod|polnoc|poludni)\w*/)[1]; f = { wschod: { key: 'f_e', dir: 0 }, zachod: { key: 'f_w', dir: 180 }, polnoc: { key: 'f_n', dir: 180 }, poludni: { key: 'f_s', dir: 0 } }[w]; } return { f }; }
  const AIRW = [['RYR', /\bryan\w*/], ['WZZ', /\bwizz?\w*|\bwhiz\w*/], ['LOT', /\blot\b/], ['KLM', /\bklm\b|\bk l m\b/], ['DLH', /\bluft\w*/], ['SAS', /\bscandinav\w*|\bsas\b/], ['NOZ', /\bnordic\b|\bnorwegian\b/], ['FIN', /\bfin\w*air\b/], ['ICE', /\bice ?\w*air\b/], ['ENT', /\benter\b/], ['RSX', /\bred sea\b/], ['EXS', /\bchann?ex\b|\bjet ?(?:2|two)\b/], ['boe', /\bbo?eing\w*|\bboing\w*|\b7 3 7\b/], ['air', /\b(?:air|er)bus\w*|\b3 2 [01]\b/], ['emb', /\bembra\w*|\bejet\b/], ['ces', /\bcess?n\w*/], ['pip', /\bpi?paj?per\w*|\bpiper\w*|\bpajper\w*/], ['dia', /\bdiamond\w*/], ['tec', /\btecnam\w*|\bteknam\w*/], ['hel', /\bhelicopter\b|\bsmiglow\w+|\brobinson\w*/], ['lgt', /\blight ?aircraft\b|\blekk\w+ samolot\w*/]];
  function airlineIn(t) { for (const [k, re] of AIRW) if (re.test(t || '')) return k; return null; }

  /* ---------- ruch VFR: znaki rejestracyjne i polska korespondencja ---------- */
  const NLET = {}; for (const [L, v] of NATO) for (const w of v.split('|')) if (!w.includes(' ')) NLET[fold(w)] = L; Object.assign(NLET, { eko: 'E', czarlie: 'C', dzuliet: 'J', dzuliett: 'J', juniform: 'U', jankes: 'Y', foks: 'F', fokstrot: 'F', siera: 'S', kebek: 'Q', rej: 'X', iksrej: 'X', wisky: 'W', lyski: 'W', liski: 'W', liskey: 'W', wiski: 'W', hoteli: 'H', brawo: 'B' });
  const regTxt = n => 'SP-' + n;
  /* znak typu SP-KWT: pełny, trzy ostatnie litery albo S i dwie ostatnie; litery mogą być z alfabetu ICAO albo wpisane */
  function hearReg(raw, list) {
    const U = [], re = /[\p{L}']+/gu; let m; while ((m = re.exec(raw))) { const w = fold(m[0].replace(/'/g, '')); let L = NLET[w] || null; if (w === 'x' && /^\W*ray\b/i.test(raw.slice(m.index + 1))) L = 'X'; if (w === 'ray' && U.length && U[U.length - 1].L === 'X') { U[U.length - 1].b = m.index + m[0].length; continue; } if (!L && w === 'iks') L = 'X'; if (!L && w.length === 1 && !/^[aiouwz]$/.test(w)) L = w.toUpperCase(); if (!L && w === 'sp') L = 'SP'; if (!L && w.length >= 3 && w.length <= 5) { const up = w.toUpperCase(); if (list.some(a => up === a.num || up === 'S' + a.num.slice(1) || up === 'SP' + a.num || up === 'P' + a.num)) L = up; } if (!L && U.length && U[U.length - 1].L === 'SP' && /^[A-Z]{2,4}$/.test(m[0])) L = m[0]; if (!L && !U.length && /^[A-Z]{2}$/.test(m[0]) && list.some(a => [a.num, 'S' + a.num.slice(1)].some(g => lev(m[0], g) === 1))) L = m[0]; U.push({ w, L, a: m.index, b: m.index + m[0].length }); }
    let best = null; for (let i = 0; i < U.length; i++) {
      if (!U[i].L) continue; let str = '', j = i; while (j < U.length && U[j].L && str.length < 6) { str += U[j].L; j++; for (const a of list) for (const f of ['SP' + a.num, a.num, 'S' + a.num.slice(1), 'S' + a.num, 'P' + a.num, a.num.slice(1)]) { if (f.length === 2 && (str !== f || i > 0 || list.some(b => b !== a && b.num.slice(1) === f))) continue; if (Math.abs(f.length - str.length) > 1) continue; const c = lev(str, f); if (c > 1 || (c && f.length < 4 && !(U.slice(0, i).every(u => LEAD.test(u.w)) && list.every(b => b === a || [b.num, 'S' + b.num.slice(1)].every(g => lev(str, g) > 1))))) continue; const at0 = U.slice(0, i).every(u => LEAD.test(u.w)); let sc = 1 - (c ? (f.length >= 5 ? .16 : .3) : 0) - (f.length === 3 ? .04 : f.length === 2 ? .25 : 0) - (at0 ? 0 : j >= U.length ? .02 : .1); if (/^(?:punkt\w*|point|nad|over|przez|via|zgl\w*|do)$/.test((U[i - 1] || {}).w || '') && !at0) sc -= .4; if (!best || sc > best.score + 1e-9 || (sc > best.score - .02 && j - i > best.n)) best = { id: a.id, num: a.num, score: sc, a: U[i].a, b: U[j - 1].b, n: j - i, reg: true, whole: true, form: f.length >= 5 ? 'c' : f === a.num ? 't' : f.length === 4 ? 'c' : f[0] === 'S' ? 's' : 't' }; } }
    } return best && best.score >= .6 ? best : null;
  }
  const PTN = { G: 'GOLF', I: 'INDIA', M: 'MIKE', N: 'NOVEMBER', S: 'SIERRA', X: 'X-RAY', Z: 'ZULU' };
  const BASEV = /^(?:TAXI|HOLD|CONT|LINEUP|FREQ|QNH|INFO|SQUAWK|RBOK|STANDBY|SAYAG|NEG|ROGER|AFFIRM|GREET|BYE|VACATE|WIND|GOAROUND|CANCELTO|EXPED|RADIO|TRAFF|GIVEWAY|FOLLOW|APPROVED|IDENT|ASKREADY|DISREG|PUSH)$/;
  function vfrCommands(s0, ctx) {
    const C = []; let s = ' ' + s0.replace(/\btouch (?:and|end|en|&) go\b|\btacz end gol?\b|\btouchandgo\b/g, 'touchgo') + ' ', m; const push = (c, o) => C.push(Object.assign({ c }, o)), has = re => re.test(s); const pts = t => [...t.matchAll(/@([GIMNSXZ])(?! \d)/g)].map(x => PTN[x[1]]); const sd = t => /\bpraw\w*|\bright\b/.test(t) ? 'R' : /\blew\w*|\bleft\b/.test(t) ? 'L' : null; const rwy = rwyOf(s);
    // "zgłoś ..." wycinamy najpierw, żeby "zgłoś z wiatrem" nie znaczyło "zajmij z wiatrem"
    s = s.replace(/\b(?:zglos|zglaszaj|zglosic|report|advise)\b(.*?)(?=\b(?:pas \d|runway \d|pasa \d|nie wyzej|nie przekracz|qnh|wiatr \d|wind|zezwalam|wysokosc|squawk|transponder|zglos|report|numer|number|zajmij|lew\w* krag|praw\w* krag|cleared)\b| $)/g, (x, t) => { const p = pts(t); push('REPORT', { what: /\bz wiatrem\b|\bdownwind\b/.test(t) ? 'dw' : /\btrzeci\w*|\bbase\b/.test(t) ? 'base' : /\bprost\w+|\bfinal\b|\bpodejsci\w+/.test(t) ? 'final' : /\bwidzeni\w*|\bwidocz\w*|\bin sight\b/.test(t) ? 'sight' : /\bgotow\w*|\bready\b/.test(t) ? 'ready' : /\bopuszcz\w*|\bleaving\b/.test(t) ? 'leave' : /\bzwolni\w*|\bvacat\w*/.test(t) ? 'vacated' : p.length ? 'pt' : 'other', pt: p[0] || null, side: sd(t) }); return ' ; '; });
    const lnd = has(/\bzezwalam (?:na )?(?:ladowac|ladowanie|touchgo|konwojer\w*|konwoje\w*|niskie przejscie|niski przelot|start i ladowanie|ladowanie i start)\b|\bzgoda na (?:ladowanie|touchgo|konwojer\w*)\b|\bladowa(?:nie|c) zezwalam\b|\bcleared (?:to |for )?(?:land|landing|touchgo|low (?:approach|pass))\b|\bmozna ladowac\b/);
    if (lnd) push('LAND', { rwy, tg: has(/\btouchgo\b|\bkonwoj\w*|\bstart i ladowanie\b|\bladowanie i start\b/), low: has(/\bniskie przejscie\b|\bniski przelot\b|\blow (?:approach|pass)\b/), full: has(/\bpeln\w+ zatrzymani\w+|\bfull stop\b/) });
    else if (has(/\bpeln\w+ zatrzymani\w+|\bfull stop\b/)) push('FULLSTOP');
    const tof = !lnd && has(/\bzezwalam (?:na )?(?:natychmiastowy )?start(?:owac)?\b|\bzgoda na start\b|\bstart(?:owac)? zezwalam\b(?! na lad| lad)|\bcleared (?:for )?(?:an )?(?:immediate )?takeoff\b|\bmozna startowac\b/); if (tof) push('TAKEOFF', { rwy, imm: has(/\bnatychmiast\w*|\bimmediate\b/) });
    if (has(/\bzezwalam (?:na )?(?:wlot|przelot|wleciec|wejscie)|\bzgoda na (?:wlot|przelot|wejscie)|\bwlot\b.*\b(?:zatwierdz\w+|zezwalam)|\bcleared to enter\b|\benter control zone\b|\bprzelot zatwierdz\w+/)) push('ENTER', Object.assign({ pts: pts(s), transit: has(/\bprzelot\b|\btransit\b|\bcross\b/) }, rwy ? { rwy } : {}));
    else if (has(/\bpozostan (?:poza|na zewnatrz)\b|\bremain outside\b|\bnie wlatuj\b/)) push('OUTSIDE');
    else if ((m = s.match(/\b(?:oczekuj|czekaj|pozostan|krazcie|krazyc|hold|orbit)\b[^;]*?@([GIMNSXZ])(?! \d)/)) && !/\bpunktu oczekiwania\b/.test(s)) push('HOLDPT', { pt: PTN[m[1]] });
    else { const p = pts(s); if (p.length && has(/\b(?:lec|lot|kurs|kontynuuj|bezposrednio|proceed|direct|wylot|opusc|przez|via|do|na)\b(?: \w+){0,4} @[GIMNSXZ](?! \d)/) && !has(/\bkoluj\w*|\btaxi\b|\bzwolnij\b|\bvacate\b|\binformacj\w+ @/)) push('ROUTE', { pts: p, out: has(/\bwylot\b|\bopusc\b|\bleave\b/) || tof }); }
    if (has(/\borbit\w* (?:w )?(?:left|right|lew\w*|praw\w*)|\b(?:one|jedn\w+|wykonaj|make) (?:one |jedn\w+ )?(?:orbit\w*|okrazeni\w*)|\bkrag w (?:lewo|prawo)\b|\b3 6 0\b(?= (?:w|stopni|degrees|left|right|lewo|prawo))/) && !C.some(c => c.c === 'HOLDPT')) push('ORBIT', { side: sd(s) || 'L' });
    else if (has(/\bjeszcze (?:jeden|1) krag\b|\bkolejny krag\b|\banother circuit\b|\bpozostan w (?:lewym |prawym )?kregu\b/)) push('ANOTHER', { side: sd(s) });
    else if (has(/\bprzedluz\w*|\bwydluz\w*|\bextend\b/)) push('EXTEND'); else if (has(/\bskroc\w*|\bshort (?:circuit|approach)\b/)) push('SHORTEN'); else if (has(/\b(?:wykonaj|zezwalam na|zezwalam|skrec w|robic|mozna) trzeci\w*|\bturn base\b|\btrzeci zakret\b/) && !has(/\bzajmij\b/)) push('TURNBASE');
    else if (!lnd && (m = s.match(/\b(?:zajmij|dolacz\w*|wejdz|wlacz sie|join|wchodz)\b([^;]*)/)) && /\bz wiatrem\b|\bkreg\w+|\bkrag\b|\btrzeci\w*|\bprost\w+|\bdownwind\b|\bbase\b|\bfinal\b|\bcircuit\b|\bstraight\b/.test(m[1])) push('JOIN', { leg: /\btrzeci\w*|\bbase\b/.test(m[1]) ? 'base' : /\bprost\w+|\bfinal\b|\bstraight\b/.test(m[1]) ? 'final' : 'dw', side: sd(m[1]), rwy });
    else if (has(/\bpodejscie z prostej\b|\bstraight in\b/)) push('JOIN', { leg: 'final', side: null, rwy }); else if (!lnd && has(/\bpodchodzic wizualnie\b|\bpodejsci\w+ wizualn\w+|\bvisual approach\b|\bcleared visual\b/)) push('JOIN', { leg: 'auto', side: sd(s), rwy });
    else if (sd(s) && has(/\b(?:lew|praw)\w+ krag\b|\bkrag (?:lew|praw)\w+|\b(?:left|right)(?: hand)? circuit\b|\b(?:lew|praw)\w+ zakret\b|\bpo starcie w (?:lewo|prawo)\b|\b(?:left|right) turn\b/)) push('CIRC', { side: sd(s) });
    if ((m = s.match(/\b(?:nie wyzej(?: niz)?|nie przekraczaj(?: wysokosci)?|not above|maksymalnie|wysokosc(?: nie wieksza niz)?|utrzymuj(?: wysokosc)?|znizaj\w*(?: do)?(?: wysokosci)?|zniza\w*(?: do)?|wznos\w*(?: do)?(?: wysokosci)?|climb(?: to)?|descend(?: to)?|maintain|altitude)((?: \d)+(?: thousand| hundred)?(?:(?: \d)+ hundred)?)(?: stop\w*| feet| lub)/))) push('ALT', { ft: altVal(m[1]), max: /\bnie\b|\bnot above\b|\blub ponizej\b|\bmaksymalnie\b/.test(s) });
    if ((m = s.match(/\b(?:numer|number)(?: do ladowania)? (\d)\b/))) push('NUM', { n: +m[1], who: airlineIn(s), bh: has(/\bza\b|\bbehind\b|\bfollowing\b|\btraffic\b|\bruch\b/) }); if (has(/\bkontynuuj podejscie\b|\bcontinue approach\b/)) push('CONTAPP', { rwy });
    if (has(/\bzmian\w+ czestotliwosci\b|\bfrequency change approved\b/) || (m = s.match(/\b(?:lacznosc|kontakt|przejdz na|przejdz do|contact|skontaktuj sie z)\b[^;]*\b(?:informacj\w+|information|fis)\b/))) push('FREQ', { to: 'FIS' });
    const ground = /\bkoluj\w*|\btaxi\b|\bkolowani\w*/.test(s); for (const c of commands(s.replace(/ ; /g, ' ').trim(), ctx)) { if (!BASEV.test(c.c) || C.some(x => x.c === c.c)) continue; if (c.c === 'TAXI' && !ground || c.c === 'HOLD' && C.some(x => x.c === 'HOLDPT') || c.c === 'CONT' && C.length || c.c === 'GOAROUND' && C.some(x => x.c === 'ORBIT') || c.c === 'STANDBY' && C.some(x => x.c === 'HOLDPT') || WEAK.test(c.c) && c.c !== 'WIND' && C.some(x => !WEAK.test(x.c)) || c.c === 'PUSH' && !/\buruch\w*|\bstart ?up\b/.test(s) || c.c === 'VACATE' && lnd && !/\bvacate\b|\bzwolnij\b|\bopusc pas\b/.test(s)) continue; C.push(c); }
    if (!C.length && has(/\buruch\w*/)) push('PUSH', { start: true });
    return C;
  }

  /* główna funkcja: ctx = {list:[{id,al,num}], selected, waiting:[id]} */
  function parse(raw, ctx) {
    const parts = String(raw).split(/\bbreak[ ,]+break\b|\bbreak\b(?! off)/i).filter(p => p.trim()); if (parts.length > 1) return parts.map(p => parse1(p, ctx)); return [parse1(raw, ctx)];
  }
  /* ---------- naprawa poleceń po brzmieniu ---------- */
  const RAWFIX = [
    [/\b(?:cold|code|hot|halt|hoard|hold(?:ing)?|hole|holt|hall|told|gold|whole|hope|holds)[\s,-]+(?:position|positions|possession|petition)\b/gi, 'hold position'],
    [/\b(?:hoarding|holden|holdin|hording|olding|colding|boarding|holding)[\s,-]+(?:point|points|pointe|paint|pint)\b/gi, 'holding point'],
    [/\bholding point[\s,]+(?:of|off|f|l|elf|half|half a|alva|alf|elfa|alfa|alpha|a|h?alpha)[\s,-]*(?:0\s*)?(one|won|1|two|2|three|3)\b/gi, (m, d) => 'holding point A' + ({ one: 1, won: 1, two: 2, three: 3 }[d.toLowerCase()] || d)],
    [/\b(?:annoy|annoi|anno|danle|runaway|run away|rain way|rainway|run way|ran way|one way|runaways?|runways)[\s,]*(29|11|two nine|two niner|one one)\b/gi, 'runway $1'],
    [/\btaxi(?:ing)?[\s,]+(?:(?:to|too|two|2|the)[\s,]+)?(?:the )?(?:distant|distance|stant|stunt|stent|stan|stance|stands|standard|stamp|tent|test|instant|station|extend|dystans|stend)[\s,.]+(?=\d|one|two|three|four|five|six|to|feet|for)/gi, 'taxi to stand '],
    [/\bclear(?:ed)?[\s,]+(?:the|de|da|do|too|two|2)[\s,]+(?=(?!land|take|line|cross|push|start|taxi|runway|for\b)[\p{L}-]{3,}[\s\S]*(?:hotel|bravo|depart|squawk|runway))/giu, 'cleared to '],
    [/\bcontinu(?:o|ed|es|ing|al|ally|a|er)[\s,]+(taxi|taxis|taxiing)\b/gi, 'continue taxi'], [/\brunway (?:209|2-?9-?9)\b/gi, 'runway 29'], [/\b(runway (?:29|11))\d{1,2}[\s,]+(to land|for take-?off)\b/gi, '$1 cleared $2']
  ];
  RAWFIX.push([/\blight[\s-]+(?:aircraft|air ?craft|plane|airplane)\b/gi, 'lightaircraft']);
  const fixRaw = t => { for (const [re, to] of RAWFIX) t = t.replace(re, to); return t; };
  // A = tylko przylot, D = tylko odlot
  const PHRASES = ['A cleared to land', 'D cleared for take-off', '- hold position', '- continue taxi', 'A continue approach', 'D line up and wait', 'A go around', 'D push-back and start-up approved', 'D start-up approved', 'D push-back approved', '- contact Tower', '- contact Ground', '- contact Approach', 'D taxi to holding point', '- taxi to stand', '- give way to the', 'D readback correct', 'D cancel take-off'].map(x => { const t = x.slice(2), p = phon(t.replace('take-off', 'takeoff')); return { t, p, g: glen(p), dir: x[0] }; });
  /* zamienia najlepiej brzmiący fragment na standardową frazę; używane tylko, gdy z tekstu nie wyszło żadne polecenie */
  const POLT = /[ąćęłńóśźż]|\b(?:zezwalam|wiatr|stopni|numer|przez|punktu|zajmij|prostej|czekaj|pasa|koluj|zglos)\b/i;
  function repair(t, dir) {
    if (POLT.test(t)) return t; const U = units(t), rw = /\brunway (?:29|11|two nine|two niner|one one)\b/i.test(t); let b = null; for (let i = 0; i < U.length; i++) { let w = ''; for (let j = i; j < Math.min(U.length, i + 6); j++) { if (!U[j].w) break; w += U[j].w; const p = phon(w); if (p.length < 4) continue; const g = glen(p); for (const f of PHRASES) { if (dir && f.dir !== '-' && f.dir !== dir) continue; if (/^clear/.test(w) && f.t[0] !== 'c') continue; const c = 1.2 * pdist(p, f.p) / (g + f.g); if (c <= (f.g <= 3.6 ? .2 : dir && f.t === 'cleared to land' ? (rw ? .4 : .36) : rw && dir && f.dir === dir ? .36 : .3) && (!b || c < b.c - 1e-9)) b = { c, t: f.t, a: U[i].a, b: U[j].b }; } } }
    return b ? t.slice(0, b.a) + b.t + t.slice(b.b) : t;
  }
  /* ---------- wiatr i squawk ----------
     To najczęściej przekręcane fragmenty ("when 280 decrease 8 nodes", "scroll 1036"), dlatego szukamy ich po układzie liczb i brzmieniu. */
  const like = (w, l, lim) => { const p = phon(w); if (!p) return false; for (const x of l) { const q = phon(x); if (1.2 * pdist(p, q) / (glen(p) + glen(q)) <= lim) return true; } return false; };
  const WINDL = /^(?:wind|winds|win|when|went|wend|wint|wynd|vind|find|mind|wing|wine|window|windy|weekend|wynn|wyn|weed|wiatr|wiatru|wiater)$/, DEGL = /^(?:degrees?|decreased?|decreases|degrease[ds]?|digress|disagree|agrees?|greece|grease|greens?|deg|stopni|stopnie|stopien|decree|the)$/, KNL = /^(?:knots?|knotts?|notes?|nodes?|nots?|nose|nuts|nights?|lots|knocks?|mots|nods|naughts?|noughts?|nerds|norts|north|kt|kts|kn|wezlow|wezly|wezel|wezla)$/, GUSTL = /^(?:maximum|max|maksimum|maksymalnie|gusting|gusts?|gusty|porywy|porywach|poryw)$/;
  const SQL = /^(?:squawk|squawks|squak|squawking|squad|squat|squid|square|scott|skok|squalk|squawked|swak|quack|skwok|sklok|transponder|kod)$/;
  const isD = u => u && u.d !== undefined && !(u.w && u.c > .45);
  function windRaw(t) {
    const U = units(t.replace(/°/g, ' ')); for (let i = 0; i < U.length; i++) {
      const wl = !!(U[i].w && !isD(U[i]) && (WINDL.test(U[i].w) || like(U[i].w, ['wind', 'wiatr'], .2))); let k = wl ? i + 1 : i; if (wl) while (U[k] && U[k].w && !isD(U[k]) && /^(?:is|check|from|now|jest|z|kierunku)$/.test(U[k].w)) k++; else if (i && isD(U[i - 1])) continue;
      if (!(isD(U[k]) && isD(U[k + 1]) && isD(U[k + 2]))) continue; const dir = U[k].d + U[k + 1].d + U[k + 2].d; if (+dir > 360 || dir[2] !== '0' && dir[2] !== '5' || dir === '000') continue; let j = k + 3, dg = false; while (U[j] && U[j].w && !isD(U[j]) && j < k + 6 && (DEGL.test(U[j].w) || /^(?:at|i|and)$/.test(U[j].w) || like(U[j].w, ['degrees', 'stopni'], .25))) { if (!/^(?:at|i|and|the)$/.test(U[j].w)) dg = true; j++; }
      if (wl && !dg) { let q = j; while (U[q] && U[q].w && !isD(U[q]) && q < j + 3 && !STOP.test(U[q].w)) q++; if (q > j && isD(U[q])) { let z = q; while (isD(U[z]) && z < q + 3) z++; if (z - q < 3 && U[z] && U[z].w && (KNL.test(U[z].w) || GUSTL.test(U[z].w))) j = q; } }     // "wind 280, did list 2 8 notes"
      if (!isD(U[j])) continue; let sp = U[j].d, e = j + 1; if (isD(U[e]) && (U[e + 1] && U[e + 1].w && !isD(U[e + 1]) && (KNL.test(U[e + 1].w) || GUSTL.test(U[e + 1].w)) || !(U[e + 1] && isD(U[e + 1])) && +sp < 7)) { sp += U[e].d; e++; } let kn = false; if (U[e] && U[e].w && !isD(U[e]) && (KNL.test(U[e].w) || like(U[e].w, ['knots', 'wezlow'], .2))) { kn = true; e++; }
      if (wl + dg + kn < 2 || (isD(U[e]) && !kn)) continue; let gs = null, g = e; while (U[g] && U[g].w && /^(?:w|up|to|and|i)$/.test(U[g].w) && g < e + 2 && !GUSTL.test(U[g].w)) g++; if (U[g] && U[g].w && GUSTL.test(U[g].w)) { let q = g + 1; while (U[q] && U[q].w && /^(?:to|do|up)$/.test(U[q].w) && isD(U[q + 1])) q++; if (isD(U[q])) { gs = U[q].d; q++; if (isD(U[q]) && !(U[q + 1] && isD(U[q + 1]))) { gs += U[q].d; q++; } if (U[q] && U[q].w && KNL.test(U[q].w)) q++; e = q; } }
      const pl = /^(?:wiatr|wiatru|wiater)$/.test(U[i].w || '') || /stop/.test((U[k + 3] || {}).w || ''); const n = [pl ? 'wiatr ' : 'wind ', dir, pl ? ' stopni ' : ' degrees ', String(+sp), pl ? (+sp === 1 ? ' węzeł' : +sp % 10 > 1 && +sp % 10 < 5 && (+sp < 10 || +sp > 20) ? ' węzły' : ' węzłów') : ' knots', gs ? (pl ? ', porywy ' + +gs : ' maximum ' + +gs + ' knots') : ''].join('');
      return { t: t.slice(0, U[i].a) + n + t.slice(U[e - 1].b), wind: { dir: +dir, spd: +sp, gst: gs ? +gs : null } };
    } return { t };
  }
  const SQNO = /^(?:runway|pas|pasa|wind|wiatr|qnh|heading|speed|stand|altitude|level|feet|decimal|point|tower|ground|approach|time|degrees|knots|maximum|via|contact|minutes|miles|stopni|przecinek|thousand|to|climb|maintain|slot|wysokosc|cis|cisnienie|information|and|number|flight|departure|above|below|not|wyzej|nizej|niz|ponizej|wysokosci|do|to|kolo)$/;
  function squawkRaw(t, clr) {
    const U = units(t); const code = k => { let c = ''; for (let j = k; j < U.length && isD(U[j]); j++) c += U[j].d; return c; };
    for (const pass of [0, 1, 2]) for (let i = 0; i < U.length; i++) {
      if (!U[i].w || isD(U[i])) continue; let k = i + 1; while (U[k] && U[k].w && !isD(U[k]) && /^(?:code|is|number|kod|on)$/.test(U[k].w)) k++; const c = code(k); if (c.length !== 4 || /[89]/.test(c) || U[k + 4] && /^(?:feet|foot|ft|stop\w*)$/.test(U[k + 4].w || '')) continue; const w = U[i].w;
      if (pass === 0 ? SQL.test(w) : pass === 1 ? !SQNO.test(w) && like(w, ['squawk', 'skwok', 'skok', 'squak'], .34) : clr && !SQNO.test(w) && !STOP.test(w)) return t.slice(0, U[i].a) + (w === 'transponder' ? 'transponder ' : 'squawk ') + c + t.slice(U[k + 3].b);
    }
    if (clr) for (let i = 0; i < U.length; i++) if (/^(?:runway|pas|pasa)$/.test(U[i].w || '')) { const c = code(i + 1); if (/^(?:29|11)[0-7]{4}$/.test(c)) return t.slice(0, U[i].b) + ' ' + c.slice(0, 2) + ', squawk ' + c.slice(2) + t.slice(U[i + 6].b); }     // "runway 29 1036"
    return t;
  }
  const WEAK = /^(?:NEG|ROGER|AFFIRM|GREET|BYE|APPROVED|DISREG|WIND)$/;

  /* nazwy linii w zdaniach o innym ruchu: "behind the landing with air", "give way to the brian air" */
  const TRIG = /^(?:way|behind|after|follow|following|ustap|za)$/, TSKIP = /^(?:to|the|a|landing|departing|arriving|next|company|priority|ladujac\w+|startujac\w+|two|jest)$/, TYPEW = /^(?:boeing|airbus|embraer|ejet|jet|traffic|aircraft|plane|me|samolot|samolotem|ruch)/;
  function mentions(t, als) {
    if (!als.length) return t; const U = units(t); for (let i = 0; i < U.length; i++) {
      if (!U[i].w || !TRIG.test(U[i].w)) continue; let k = i + 1; while (U[k] && U[k].w && TSKIP.test(U[k].w)) k++; if (!U[k] || !U[k].w || TYPEW.test(U[k].w)) continue; let b = null;
      for (let j = k + 1; j <= Math.min(U.length, k + 3); j++) { if (!U[j - 1].w || STOP.test(U[j - 1].w)) break; const w = U.slice(k, j).map(u => u.w); for (const al of als) { const c = nameCost(al, w); if (!b || c < b.c - 1e-9 || (Math.abs(c - b.c) < 1e-9 && j > b.j && c < .05)) b = { c, al, j }; } }
      if (b && b.c <= .3) return t.slice(0, U[k].a) + spoken(b.al) + mentions(t.slice(U[b.j - 1].b), als);
    } return t;
  }
  const names = l => [...new Set((l || []).map(a => a.al))];
  /* napis do pokazania w trakcie mówienia: od razu z właściwą nazwą linii */
  function live(raw, list) { const vf = (list || []).filter(a => a.vfr), g = vf.length && hearReg(raw, vf); if (g) return raw.slice(0, g.a) + regTxt(g.num) + raw.slice(g.b); const h = hear(raw, (list || []).filter(a => !a.vfr), true); if (!h || !h.id || h.score < .72) return raw; const cut = !h.bare && h.whole ? h.b : h.nb; return raw.slice(0, h.a) + spoken(h.al, !h.bare && h.whole ? h.num : '') + (h.bare || h.whole ? '' : ' ') + raw.slice(cut).replace(/^\s+/, x => h.bare || h.whole ? x : ''); }

  const tidy = t => { t = t.replace(/\s+/g, ' ').replace(/ ,/g, ',').trim(); return t.charAt(0).toUpperCase() + t.slice(1); };
  function parse1(raw, ctx) {
    const list = ctx.list || [], als = names(ctx.all && ctx.all.length ? ctx.all : list), t = fixRaw(String(raw).trim()), r = { raw, text: t, norm: '', id: null, conf: 0, assumed: false, cmds: [] };
    const vf = list.filter(a => a.vfr), isV = id => vf.some(a => a.id === id), cmdsOf = b => isV(r.id) ? vfrCommands(b, ctx) : commands(b, ctx); const h = (vf.length && hearReg(t, vf)) || hear(t, vf.length ? list.filter(a => !a.vfr) : list); let L = t, R = '', mid = '';
    if (h) { L = t.slice(0, h.a); R = t.slice(h.b); mid = t.slice(h.a, h.b); }
    L = mentions(L, als); R = mentions(R, als); { const w1 = windRaw(L), w2 = windRaw(R); L = w1.t; R = w2.t; r.wind = w2.wind || w1.wind || null; } R = squawkRaw(R, /\bclear|\bdeparture\b|\bzezwalam na lot\b|\bvia\b.*\brunway\b/i.test(R) && !/\b(?:land|take-?\s?off|taxi)\b/i.test(R)); L = squawkRaw(L, false);
    if (h && h.id) { r.id = h.id; r.conf = h.score; r.form = h.form || null; mid = h.reg ? regTxt(h.num) : spoken(h.al, h.num); if (/^\s*[\p{L}\d]/u.test(R) && !L.trim()) R = ',' + (/^\s/.test(R) ? '' : ' ') + R; }
    else if (h && h.ambiguous) { r.ambiguous = h.ambiguous; const pick = ctx.selected && h.ambiguous.includes(ctx.selected) ? ctx.selected : (ctx.waiting || []).find(w => h.ambiguous.includes(w)); if (pick) { r.id = pick; r.conf = .5; r.assumed = true; } }
    if (!r.id) { if (ctx.selected) { r.id = ctx.selected; r.assumed = true; r.conf = .4; } else if (ctx.waiting && ctx.waiting.length === 1) { r.id = ctx.waiting[0]; r.assumed = true; r.conf = .4; } }
    const body = (x, y) => norm(isV(r.id) ? (x + ' ' + y).replace(/(\S\s+)([GMNSX])(?=\s*(?:,|$)|\s)/g, '$1@$2') : x + ' ' + y).replace(/^(?:(?:gdansk|dansk|the) (?:tower|ground|wieza|graund)|(?:tower|ground|wieza|graund)(?= (?!now\b|on\b|teraz\b|na\b|1 [123]|please|prosze|bye|dziek|do |have|goodbye|thank|is\b)))\b(?= )/, '').trim(); r.body = body(L, R); r.cmds = cmdsOf(r.body);
    if (!r.cmds.some(c => !WEAK.test(c.c)) && (r.id || h) && !isV(r.id)) { const dir = (list.find(x => x.id === r.id) || {}).dir, L2 = L.trim() ? repair(L, dir) : L, R2 = L2 !== L ? R : repair(R, dir); if (L2 !== L || R2 !== R) { const b2 = body(L2, R2), c2 = commands(b2, ctx); if (c2.some(c => !WEAK.test(c.c))) { r.body0 = r.body; r.cmds0 = r.cmds; r.text0 = tidy(L + mid + R); L = L2; R = R2; r.body = b2; r.cmds = c2; r.fixed = true; } } }
    r.text = tidy(L + mid + R); r.norm = norm(r.text); r.text = r.text.replace(/lightaircraft/gi, 'light aircraft'); return r;
  }
  const isPl = t => POLT.test(t) || /\b(?:zezwal|zgod|koluj|kolow|startuj|laduj|ladow|punkt|stopni|wezl|przez|prosze|czekaj|mozesz|zajmij|krag|wiatrem|stanowisk|wiez|pas)\w*/.test(t);
  G.PARSER = { util: { floorAlt, rwyOf, twyList, altVal, airlineIn, taxiSlots, pushSlots, phon, pdist, glen, fold, lev }, isPl, norm, parse, hear, live, spoken, nameCost, repair, commands, vfrCommands, hearReg, windRaw, squawkRaw, plNum, TEL };
})(typeof globalThis !== 'undefined' ? globalThis : window);
