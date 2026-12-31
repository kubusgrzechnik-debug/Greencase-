/* Rozumienie poleceń kontrolera: tekst (z mowy lub klawiatury) -> znak wywoławczy + lista komend.
   Obsługuje frazeologię angielską i podstawowe odpowiedniki polskie. Bez dostępu do DOM – działa też w testach. */
(function (G) {
  'use strict';
  const NATO = [['A', 'alfa|alpha|alva|alpho|alphe|al fa'], ['B', 'bravo|brava|bravo\'s'], ['C', 'charlie|charly|charley|czarli'], ['D', 'delta|deltas'], ['E', 'echo|eco|ecco|ekko'], ['F', 'foxtrot|fox trot|foxtrott|foxtrots'], ['G', 'golf|golfe|golfs'], ['H', 'hotel|hotels|hotell'], ['I', 'india'], ['J', 'juliett|juliet|juliette|julliet|dzuliet'], ['K', 'kilo|kilos|keelo|key low|quilo'], ['L', 'lima|leema|lema|limo'], ['M', 'mike|mic|mikes|mick|majk'], ['N', 'november|nowember|listopad'], ['O', 'oscar|oskar'], ['P', 'papa|poppa|papas'], ['Q', 'quebec|kebec|quebeck|kwebek'], ['R', 'romeo|romeos|romio'], ['S', 'sierra|siera|ciara|sierras'], ['T', 'tango|tangos'], ['U', 'uniform|uniforms'], ['V', 'victor|viktor|wiktor'], ['W', 'whiskey|whisky|whiskeys|wiskey'], ['X', 'x ray|xray|x rays|exray|iks rej'], ['Y', 'yankee|yankees|yanki|jankee'], ['Z', 'zulu|zulus|zoolu']];
  const NW = { zero: '0', oh: '0', one: '1', two: '2', three: '3', tree: '3', four: '4', fower: '4', five: '5', fife: '5', six: '6', seven: '7', eight: '8', nine: '9', niner: '9', ninner: '9', nina: '9', 'nine er': '9', liner: '9',
    ten: '1 0', eleven: '1 1', twelve: '1 2', thirteen: '1 3', fourteen: '1 4', fifteen: '1 5', sixteen: '1 6', seventeen: '1 7', eighteen: '1 8', nineteen: '1 9',
    jeden: '1', jedynka: '1', dwa: '2', dwojka: '2', trzy: '3', trojka: '3', cztery: '4', piec: '5', piatka: '5', szesc: '6', siedem: '7', osiem: '8', dziewiec: '9', dziesiec: '1 0', jedenascie: '1 1', dwanascie: '1 2' };
  const TENS = { twenty: '2', thirty: '3', forty: '4', fourty: '4', fifty: '5', sixty: '6', seventy: '7', eighty: '8', ninety: '9', dwadziescia: '2', trzydziesci: '3', czterdziesci: '4', piecdziesiat: '5' };
  const TEL = {   // możliwe zapisy znaków linii w rozpoznawaniu mowy
    RYR: 'ryanair|ryan air|ryan|ryanairs|rya nair|rainier|ryr|rayanair|rayan air|rajaner|rajan er', WZZ: 'wizz air|wizzair|wiz air|wizair|whiz air|whizz air|wizz|wiz|whizz|wzz|with air|wizard|wizz sky|wizer', LOT: 'lot|lots|lott|lod|laut|load|lord|plot|lotu|lat',
    KLM: 'klm|k l m|kay l m|kalem|kelem|royal dutch|ka el em', SAS: 'scandinavian|scandinavia|sas|s a s|scandinavians', NOZ: 'nordic|nordik|noz|norwegian|nor dick', DLH: 'lufthansa|luft hansa|lufthanza|dlh|hansa|loft hansa|lufthansa\'s', FIN: 'finnair|fin air|finn air|finair|fin|finnish air|finer', ICE: 'ice air|iceair|icelandair|ice', ENT: 'enter|enter air|ent|entera|center air', RSX: 'red sea|redsea|rsx|red c|red see'
  };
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
    s = fold2(s); s = s.replace(/[!?;:"()/\\]/g, ' ').replace(/'/g, '').replace(/-/g, ' ').replace(/,/g, ' ').replace(/\.(?!\s*\d)/g, ' ').replace(/(^|[^\d\s])\s*\./g, '$1 ');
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
    for (let i = 0; i < 3; i++) s = s.replace(/(\d|\.|runway|stand|squawk|qnh|heading) (to|too|for|fore|ate|won|free|sex)(?= (?:\d|\.))/g, (m, a, b) => a + ' ' + HM[b]);
    s = s.replace(/\b(runway|stand|squawk) (\d) (to|too|for|fore|ate|won|free)(?= *$| (?:via|runway|cleared|wind|facing|approved|line))/g, (m, a, b, c) => a + ' ' + b + ' ' + HM[c]);
    s = s.replace(/\b(stand|runway) (to|too|for)(?= \d)/g, (m, a, b) => a + ' ' + HM[b]);
    s = s.replace(/(\d) (?:o|oh)(?= \d)/g, '$1 0').replace(/(\d) (?:o|oh)(?= \d)/g, '$1 0');                       // "sixteen o two"
    if (/\btaxi\b|\bholding ?point\b|\bvia\b/.test(s)) { s = s.replace(/\b((?:holding ?)?point) 8 ([1-7])\b(?! \d)/g, '$1 @A $2'); s = s.replace(/\b(via(?: @[A-Z](?: [1-7])?)*)((?: 8 [1-7])+)(?! \d)/g, (m, a, b) => a + b.replace(/ 8 ([1-7])/g, ' @A $1')); }      // "81" zamiast "A1"
    return s.replace(/\s+/g, ' ').trim();
  }
  const fold2 = s => s.replace(/@([A-Z])/g, '\u0001$1').split(/(\u0001[A-Z])/).map(p => p[0] === '\u0001' ? '@' + p[1] : fold(p)).join('');
  const lev = (a, b) => { const m = a.length, n = b.length; let p = Array.from({ length: n + 1 }, (_, i) => i); for (let i = 1; i <= m; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[n]; };

  /* rozpoznanie adresata; list = [{id, al, num}] */
  function findCallsign(s, list) {
    let best = null; const consider = (o) => { if (!best || o.score > best.score) best = o; };
    for (const al in TEL) {
      const mine = list.filter(a => a.al === al); if (!mine.length) continue; const re = new RegExp('\\b(?:' + TEL[al].split('|').sort((a, b) => b.length - a.length).join('|') + ')\\b((?: (?:\\d|to|for|too|ate|won))*)', 'g'); let m;
      while ((m = re.exec(s))) {
        if (al === 'LOT' && /^(lots|load|lord|lat|lod|laut|plot)$/.test(m[0].trim().split(' ')[0]) && !/\d/.test(m[1])) continue; if (al === 'ENT' && !/\d/.test(m[1])) continue; if (al === 'ICE' && m[0].trim() === 'ice') continue;
        if (/(behind|the|landing|departing|following|to|od|za) $/.test(s.slice(0, m.index)) && !/\d/.test(m[1])) continue;
        const dg = m[1].replace(/ (to|too)/g, ' 2').replace(/ for/g, ' 4').replace(/ ate/g, ' 8').replace(/ won/g, ' 1').replace(/\D/g, ''); let cand = [];
        for (const a of mine) {
          let sc = 0, used = dg.length;
          if (dg.startsWith(a.num)) { sc = 1; used = a.num.length; } else if (dg.length >= 2 && a.num.endsWith(dg)) sc = .9; else if (dg.length >= 2 && a.num.endsWith(dg.slice(0, 2)) && dg.length > 3) { sc = .7; used = 2; }
          else if (dg.length) { const d = dg.slice(0, a.num.length), L = lev(d, a.num); if (L === 1 && a.num.length >= 3) { sc = .8; used = d.length; } else if (L === 2 && a.num.length === 4 && mine.length === 1) { sc = .6; used = d.length; } else if (mine.length === 1) { sc = .45; used = Math.min(dg.length, 4); } } else sc = mine.length === 1 ? .7 : .3;
          cand.push([sc, a, used]);
        }
        cand.sort((x, y) => y[0] - x[0]); if (cand[0][0] < .45) { consider({ score: .3, ambiguous: mine.map(a => a.id), from: m.index, to: m.index + m[0].length }); continue; }
        if (cand[1] && cand[1][0] === cand[0][0] && cand[0][0] < 1) { consider({ score: .35, ambiguous: cand.filter(c => c[0] === cand[0][0]).map(c => c[1].id), from: m.index, to: m.index + m[0].length }); continue; }
        // koniec dopasowania po odpowiedniej liczbie cyfr
        let end = m.index + m[0].length - m[1].length, k = 0; const rest = m[1]; for (let i = 0; i < rest.length && k < cand[0][2]; i++) { end++; if (rest[i] !== ' ' && (rest[i + 1] === ' ' || rest[i + 1] === undefined)) k++; }
        consider({ score: cand[0][0] + (m.index < 3 ? .02 : 0), id: cand[0][1].id, from: m.index, to: end });
      }
    }
    if (!best || best.score < .5) for (const a of list) if (a.num.length >= 3) { const t = a.num.split('').join(' '), i = (' ' + s + ' ').indexOf(' ' + t + ' '); if (i >= 0 && !/(qnh|squawk|decimal|\.) $/.test(s.slice(0, i))) consider({ score: .75, id: a.id, from: i, to: i + t.length }); }
    return best;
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
    const sid = (() => { for (const [n, re] of SIDN) if (re.test(s)) return n; return null; })(); const sidTail = s.match(/(\d) @([HB])\b/);
    const sq = s.match(/\b(?:squawk|squak|squawking|squad|skok|squalk|transponder|kod)(?: code)?((?: \d){4})/); const isLand = has(/\bcleared (?:to )?(?:land|landing|touch)|\bland(?:ing)? runway\b|\bzezwalam na ladowanie\b|\bladowanie\b.*\b(?:zezwalam|zgoda)\b|\bzgoda na ladowanie\b/);
    const toff = has(/\bcleared (?:for )?(?:an )?(?:immediate )?(?:the )?takeoff\b|\btakeoff (?:runway \d \d )?(?:approved|clearance)\b|\bcleared (?:for )?(?:runway \d \d )?(?:immediate )?takeoff\b|\bzezwalam na start\b|\bzgoda na start\b(?! ?up)|\bstart zatwierdzony\b|\bmozna startowac\b/) || (/\bcleared\b.*\btakeoff\b/.test(s) && !/\bnot\b|\bafter takeoff\b/.test(s));
    const clrTo = s.match(/\bcleared to (?!land|cross|line|enter|taxi|push|start|the )([a-z]+(?: [a-z]+)?)/);
    if (!isLand && !toff && (clrTo || /\bclearance\b.*\b(?:squawk|departure)\b/.test(s) || (sq && (sid || /\bdeparture\b|\bodlot\b/.test(s))) || (/\bcleared\b/.test(s) && (sid || /\bdeparture\b/.test(s))) || (/\bzezwalam na lot\b|\bzgoda na lot\b/.test(s)))) {
      const al = s.match(/\b(?:climb|initial climb|initially|altitude|maintain|wznos)\b[^@]*?((?:\d ?)+(?:thousand ?|hundred ?)?(?:\d hundred)?)/), fl = s.match(/\bflight level ((?:\d ?){2,3})/);
      push('CLR', { dest: clrTo ? clrTo[1] : null, sid, sidTail: sidTail ? sidTail[1] + sidTail[2] : null, rwy, sq: sq ? num(sq[1]) : null, alt: fl ? { fl: +num(fl[1]) } : al ? { ft: altVal(al[1]) } : null });
    } else if (sq) push('SQUAWK', { sq: num(sq[1]) });
    if (has(/\bsquawk ident\b|\bident\b/)) push('IDENT');
    // wypychanie / uruchomienie
    const pb = has(/\bpushback\b|\bpush\b(?! to talk)|\bwypychani\w*|\bwypychac\b/), su = has(/\bstartup\b|\bstart up\b|\bstart engines?\b|\bengine start\b|\buruchomieni\w*|\bstart (?:is )?approved\b/);
    if ((pb || su) && !toff) {
      let f = null; const fm = s.match(/\b(?:facing|face|nose|dziobem|przodem|tail)(?: to)?(?: the)?(?: na)? (?:runway )?(north ?west|north ?east|south ?east|south ?west|north|south|east|west|2 9|1 1|left|right|polnoc\w*|poludni\w*|wschod\w*|zachod\w*|@[A-Z](?: \d)?)/); const tail = /\btail\b/.test(s);
      if (fm) { const v = fm[1]; const map = { north: ['f_n', 180], northwest: ['f_w', 180], 'north west': ['f_w', 180], west: ['f_w', 180], southwest: ['f_w', 180], 'south west': ['f_w', 180], south: ['f_s', 0], southeast: ['f_e', 0], 'south east': ['f_e', 0], east: ['f_e', 0], northeast: ['f_e', 0], 'north east': ['f_e', 0], '2 9': ['f_29', 0], '1 1': ['f_11', 180], left: ['left', 180], right: ['right', 0] }; let r = map[v]; if (!r) { if (/^polnoc/.test(v)) r = ['f_n', 180]; else if (/^poludn/.test(v)) r = ['f_s', 0]; else if (/^wschod/.test(v)) r = ['f_e', 0]; else if (/^zachod/.test(v)) r = ['f_w', 180]; else if (v[0] === '@') r = [null, /@(N|H|G)/.test(v) || /@A [67]/.test(v) ? 180 : 0]; } if (r) f = { key: r[0], dir: tail ? 180 - r[1] : r[1], tail }; }
      push('PUSH', { push: pb, start: su, f, neg: /\b(not approved|negative|standby|hold)\b/.test(s) });
    }
    // pas
    const cond = s.match(/\b(?:behind|after|za) (?:the )?(landing|departing|arriving|next|ladujacym|startujacym)?\s*((?:@[A-Z]|[a-z0-9 ])*?)(?= lineup| line up| on (?:short|final|\d)|$)/); const lu = has(/\blineup\b|\bline (?:up )?and wait\b|\bzajmij pas\b|\bzajmowac pas\b|\benter runway\b/); const bt = has(/\bbacktrack\b/);
    if (toff) push('TAKEOFF', { rwy, imm: has(/\bimmediate\b|\bnatychmiast\w*/) });
    else if (lu || (bt && !/\btaxi\b/.test(s))) { const via = s.match(/\bvia ((?:@[A-Z](?: \d)? ?)+)/); push('LINEUP', { rwy, bt, via: via ? twyList(via[1]) : null, behind: cond && (cond[1] || /\bbehind\b.*\bbehind\b/.test(s)) ? { kind: /dep|start/.test(cond[1] || '') ? 'dep' : 'land', who: airlineIn(cond[2] || s) } : null }); }
    if (isLand) push('LAND', { rwy, tg: has(/\btouch\b/) });
    else if (has(/\bcontinue(?: the)?(?: your)? approach\b|\bcontinue\b(?=.*\b(?:runway|number|expect|wind)\b)(?!.*taxi)|\bkontynuuj podejscie\b/) && !lu) push('CONTAPP', { rwy, num: (s.match(/\bnumber (\d)/) || [])[1] || null, late: has(/\bexpect late\b/) });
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
    if (has(/\bstandby\b|\bczekaj$|\bprosze czekac\b|\bzaraz wroce\b/) && !C.some(c => c.c === 'PUSH' && !c.neg)) push('STANDBY');
    if (has(/\bsay again\b|\brepeat\b|\bpowtorz\b/)) push('SAYAG');
    if ((m = s.match(/\b(?:information|info|informacja|atis)(?: is| code)? @([A-Z])/))) push('INFO', { l: m[1] });
    if ((m = s.match(/\bqnh(?: is)?((?: \d){3,4})/))) push('QNH', { q: +num(m[1]) });
    if ((m = s.match(/\bwind\b(?: check)?(?: is)?(.*?)(?: degrees)?((?: \d){1,2})(?: knots)/)) || /\bwind\b.*\bcalm\b|\bwiatr\b/.test(s)) push('WIND');
    if ((m = s.match(/\b(?:climb|descend|maintain)(?: to| and maintain)?(?: altitude)?( flight level)? ?((?:\d ?)+(?:thousand ?|hundred ?)?(?:\d hundred)?)(?: feet)?/)) && !C.some(c => c.c === 'CLR')) push('ALT', { up: !/\bdescend\b/.test(s), fl: m[1] ? +num(m[2]) : null, ft: m[1] ? null : altVal(m[2]) });
    if ((m = s.match(/\b(?:heading) ((?:\d ?){2,3})/))) push('HDG', { h: +num(m[1]), side: /\bleft\b/.test(s) ? 'L' : /\bright\b/.test(s) ? 'R' : null }); else if (has(/\brunway heading\b/)) push('HDG', { rwy: true });
    if (has(/\bminimum (?:approach )?speed\b|\bfinal approach speed\b/)) push('SPD', { min: true }); else if ((m = s.match(/\bspeed ((?:\d ?){3})/))) push('SPD', { v: +num(m[1]) });
    if ((m = s.match(/\b(?:report|advise|zglos|call me|let me know)\b(.*)/)) && !C.some(c => c.c === 'FREQ')) push('REPORT', { what: /ready/.test(m[1]) ? 'ready' : /vacat/.test(m[1]) ? 'vacated' : /establish/.test(m[1]) ? 'established' : /final|miles?/.test(m[1]) ? 'final' : 'other' });
    if ((m = s.match(/\bexpect\b(.*)/)) && !C.some(c => /CLR|CONTAPP/.test(c.c))) { const mn = m[1].match(/((?:\d ?){1,2}) minutes?/); push('EXPECT', { min: mn ? +num(mn[1]) : null, stand: (m[1].match(/stand((?: \d){1,2})/) || [])[1] ? num(m[1].match(/stand((?: \d){1,2})/)[1]) : null, rwy: rwyOf(m[1]) }); }
    if (has(/\breturn to (?:the )?(?:stand|gate|apron)\b/) && !C.some(c => c.c === 'TAXI')) push('TAXI', { to: { type: 'stand', id: null }, via: viaM ? twyList(viaM[1]) : [] });
    if (has(/\bradio check\b|\bhow do you read\b|\bjak mnie slyszysz\b/)) push('RADIO');
    if (has(/\bare you ready\b|\bready for (?:departure|pushback|immediate)\b|\bconfirm ready\b|\bgotowy\b/) && !C.length) push('ASKREADY');
    if (has(/\btow\b|\btug\b|\bholownik\b/) && !C.length) push('TOW');
    if (!C.length) { if (has(/\bapproved\b|\bzatwierdzam\b|\bzgoda\b/)) push('APPROVED'); else if (has(/\baffirm\w*\b|\btak\b|\byes\b/)) push('AFFIRM'); else if (neg || has(/\bno\b/)) push('NEG'); else if (has(/\broger\b|\bcopied\b|\bunderstood\b|\bprzyjalem\b/)) push('ROGER'); else if (has(/\bdisregard\b/)) push('DISREG'); else if (has(/\bhello\b|\bgood (?:morning|afternoon|evening|day)\b|\bdzien dobry\b|\bczesc\b|\bdobry wieczor\b/)) push('GREET'); else if (has(/\bbye\b|\bgoodbye\b|\bdo widzenia\b|\bthank/)) push('BYE'); else if (rwy && ctx && ctx.wantsRwy) push('ROGER'); }
    return C;
  }
  function altVal(t) { t = ' ' + t.trim() + ' '; let v = 0; const th = t.match(/((?:\d ?)+) ?thousand/); if (th) { v = +num(th[1]) * 1000; const h = t.slice(t.indexOf('thousand') + 8).match(/(\d) ?hundred/); if (h) v += +h[1] * 100; } else { const h = t.match(/((?:\d ?)+) ?hundred/); v = h ? +num(h[1]) * 100 : +num(t); } return v || null; }
  const AIRW = [['RYR', /\bryan\w*/], ['WZZ', /\bwizz?\w*|\bwhiz\w*/], ['LOT', /\blot\b/], ['KLM', /\bklm\b|\bk l m\b/], ['DLH', /\bluft\w*/], ['SAS', /\bscandinav\w*|\bsas\b/], ['NOZ', /\bnordic\b|\bnorwegian\b/], ['FIN', /\bfin\w*air\b/], ['ICE', /\bice ?\w*air\b/], ['ENT', /\benter\b/], ['RSX', /\bred sea\b/], ['boe', /\bboeing\b|\b7 3 7\b/], ['air', /\bairbus\b|\b3 2 [01]\b/], ['emb', /\bembraer\b|\bejet\b/]];
  function airlineIn(t) { for (const [k, re] of AIRW) if (re.test(t || '')) return k; return null; }

  /* główna funkcja: ctx = {list:[{id,al,num}], selected, waiting:[id]} */
  function parse(raw, ctx) {
    const parts = String(raw).split(/\bbreak[ ,]+break\b|\bbreak\b/i).filter(p => p.trim()); if (parts.length > 1) return parts.map(p => parse1(p, ctx)); return [parse1(raw, ctx)];
  }
  function parse1(raw, ctx) {
    let s = norm(raw); const r = { raw, norm: s, id: null, conf: 0, assumed: false, cmds: [] };
    s = s.replace(/^(?:gdansk|dansk|the)? ?(?:tower|ground|wieza)\b(?= )/, '').trim();
    const cs = findCallsign(s, ctx.list || []); let body = s;
    if (cs && cs.id) { r.id = cs.id; r.conf = cs.score; body = (s.slice(0, cs.from) + ' ' + s.slice(cs.to)).replace(/\s+/g, ' ').trim(); }
    else if (cs && cs.ambiguous) { r.ambiguous = cs.ambiguous; body = (s.slice(0, cs.from) + ' ' + s.slice(cs.to)).replace(/\s+/g, ' ').trim(); const pick = ctx.selected && cs.ambiguous.includes(ctx.selected) ? ctx.selected : (ctx.waiting || []).find(w => cs.ambiguous.includes(w)); if (pick) { r.id = pick; r.conf = .5; r.assumed = true; } }
    if (!r.id) { if (ctx.selected) { r.id = ctx.selected; r.assumed = true; r.conf = .4; } else if (ctx.waiting && ctx.waiting.length === 1) { r.id = ctx.waiting[0]; r.assumed = true; r.conf = .4; } }
    r.body = body; r.cmds = commands(body, ctx); return r;
  }
  G.PARSER = { norm, parse, findCallsign, commands, TEL };
})(typeof globalThis !== 'undefined' ? globalThis : window);
