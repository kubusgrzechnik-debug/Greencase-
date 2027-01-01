/* Ruch VFR: kręgi nadlotniskowe, wyloty, przyloty i przeloty przez punkty CTR (AIP AD 2 EPGD). Piloci mówią po polsku.
   Położenie w układzie pasa: u = metry od progu wzdłuż kierunku lądowania, w = metry w bok od osi. */
(function (G) {
  'use strict';
  const A = G.APT, F = G.FLT, P = G.PHR, S = G.SIM, Sim = S.Sim, KT = .514444, NM = 1852, R = Math.PI / 180, hyp = Math.hypot, FT = .3048; const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), pad = (n, k) => String(n).padStart(k || 2, '0');
  Object.assign(F.TYPES, { C152: [10.2, 7.3, 1.5, 'L', 55, 58, 1.5, 'Cessna 152', 'ces'], C172: [11, 8.3, 1.7, 'L', 56, 62, 1.5, 'Cessna 172', 'ces'], P28A: [10.8, 7.3, 2, 'L', 60, 64, 1.5, 'Piper PA-28', 'pip'], DA40: [11.9, 8.1, 1.7, 'L', 60, 68, 1.6, 'Diamond DA40', 'dia'], P208: [9, 6.9, 1.7, 'L', 52, 58, 1.6, 'Tecnam P2008', 'tec'], R44: [10.1, 11.7, 2, 'L', 50, 60, 1.6, 'śmigłowiec Robinson R44', 'hel'] });
  F.CITY.VFR = ['ZZZZ', 'VFR', 'lot VFR', 'VFR', 'VAPOS', 'OGDAV'];
  const PTS = Object.keys(A.VFR), GEN = { GOLF: 'Golf', INDIA: 'India', MIKE: 'Mike', NOVEMBER: 'November', SIERRA: 'Sierra', 'X-RAY': 'X-ray', ZULU: 'Zulu' };
  // znaki rejestracyjne są wymyślone, typy popularne w polskich aeroklubach
  const FLEET = [['KWT', 'C172'], ['GOR', 'P28A'], ['TUR', 'C152'], ['KPI', 'DA40'], ['OLA', 'C172'], ['DWA', 'P28A'], ['AGU', 'P208'], ['TOP', 'C152'], ['ROL', 'C172'], ['EWA', 'P208'], ['KRO', 'DA40'], ['GUT', 'C152'], ['KWZ', 'C172'], ['ZAG', 'P28A'], ['SEL', 'C152'], ['MEL', 'DA40'], ['PAW', 'C172'], ['TKA', 'P208'], ['WOL', 'P28A'], ['IGA', 'P208']], VN = 3, voiceOf = n => 'vp' + [1, 2, 3, 3][Math.max(0, FLEET.findIndex(f => f[0] === n)) % 4];
  /* ---------- frazy pilota: klucz, napis, wymowa dla syntezatora ---------- */
  const V = {}; const ph = (k, t, s) => { V[k] = [t, s || t]; };
  `dd|dzień dobry,
dw|dobry wieczór,
gnd|Gdańsk Ground,|Gdańsk graund,
twr|Gdańsk Wieża,
C152|Cessna 152,|cesna sto pięćdziesiąt dwa,
C172|Cessna 172,|cesna sto siedemdziesiąt dwa,
P28A|Piper 28,|pajper dwadzieścia osiem,
DA40|Diamond 40,|dajmond czterdzieści,
P208|Tecnam,|teknam,
R44|śmigłowiec Robinson,|śmigłowiec robinson,
circ|lot VFR po kręgu,|lot fał ef er po kręgu,
vfr|lot VFR,|lot fał ef er,
reqst|proszę o uruchamianie i kołowanie,
reqst2|proszę o uruchamianie,
reqtx|proszę o kołowanie,
rdtx|gotowy do kołowania,
reqent|proszę o zgodę na wlot do CTR,|proszę o zgodę na wlot do ce te er,
reqen2|proszę o zezwolenie na wlot do CTR,|proszę o zezwolenie na wlot do ce te er,
reqtra|proszę o zgodę na przelot przez CTR,|proszę o zgodę na przelot przez ce te er,
zam|zamiary:|zamiary,
zfs|zamiary: lądowanie z pełnym zatrzymaniem,|zamiary, lądowanie z pełnym zatrzymaniem,
ztg|zamiary: konwojer, potem pełne lądowanie,|zamiary, konwojer, potem pełne lądowanie,
ztg2|zamiary: dwa konwojery i pełne lądowanie,|zamiary, dwa konwojery i pełne lądowanie,
zlow|zamiary: niski przelot nad pasem,|zamiary, niski przelot nad pasem,
ztra|zamiary: przelot bez lądowania,|zamiary, przelot bez lądowania,
pfs|w planie lądowanie z pełnym zatrzymaniem,
ptg|w planie konwojer, potem pełne lądowanie,
ptg2|w planie dwa konwojery i pełne lądowanie,
plow|w planie niski przelot nad pasem,
ptra|bez lądowania,
toland|do lądowania,
rdy|gotowy do odlotu,
rbst|zezwalasz uruchamiać,
rbst2|uruchamiam,
rbent|zezwalasz na wlot do CTR,|zezwalasz na wlot do ce te er,
rbtra|zezwalasz na przelot przez CTR,|zezwalasz na przelot przez ce te er,
max|nie wyżej niż
min|nie niżej niż
lc|lewy krąg,
rc|prawy krąg,
dwL|z wiatrem, lewy krąg,|z wiatrem lewy krąg,
dwR|z wiatrem, prawy krąg,|z wiatrem prawy krąg,
itg|będzie konwojer,
ifs|do pełnego zatrzymania,
ilow|do niskiego przelotu,
base|trzeci zakręt,
fin|na prostej,
pros|prosta,
kpros|krótka prosta,
dpros|długa prosta,
wdw|zgłoszę z wiatrem,
wbase|zgłoszę trzeci zakręt,
wfin|zgłoszę prostą,
wrdy|zgłoszę gotowość,
wsight|zgłoszę pas w polu widzenia,
wleave|zgłoszę opuszczenie CTR,|zgłoszę opuszczenie ce te er,
wvacd|zgłoszę zwolnienie pasa,
wother|zgłoszę,
rsight|widzę pas,
lub|za lądującym zajmuję pas i czekam,
lubd|za startującym zajmuję pas i czekam,
lub:boe|za lądującym Boeingiem zajmuję pas i czekam za nim,|za lądującym boingiem zajmuję pas i czekam za nim,
lub:air|za lądującym Airbusem zajmuję pas i czekam za nim,|za lądującym erbusem zajmuję pas i czekam za nim,
lub:emb|za lądującym Embraerem zajmuję pas i czekam za nim,|za lądującym embrajerem zajmuję pas i czekam za nim,
lub:ces|za lądującą Cessną zajmuję pas i czekam za nią,|za lądującą cesną zajmuję pas i czekam za nią,
ext|wydłużam z wiatrem,
tb|wykonuję trzeci zakręt,
sh|skracam krąg,
orbL|krążę w lewo,
orbR|krążę w prawo,
oned|krąg wykonany,
again|jeszcze jeden krąg,
jdwL|dołączam z wiatrem, lewy krąg,|dołączam z wiatrem lewy krąg,
jdwR|dołączam z wiatrem, prawy krąg,|dołączam z wiatrem prawy krąg,
jbase|dołączam do trzeciego,
jfin|podejście z prostej,
app|podchodzę z widocznością,
cont|kontynuuję podejście,
ga|przechodzę na drugi krąg,
n1|numer 1,|numer jeden,
n2|numer 2,|numer dwa,
n3|numer 3,|numer trzy,
boe|za Boeingiem,|za boingiem,
air|za Airbusem,|za erbusem,
emb|za Embraerem,|za embrajerem,
ces|za Cessną,|za cesną,
tfc|za poprzedzającym,
sight|widzę ruch,
sq|squawk|skłok,
s7|squawk 7000,|skłok siedem tysięcy,
vac|pas zwolniony,
wvac|zwolnię pas przez
rwv|pas zwolniony przez
fgnd|Ground 131.330,|graund sto trzydzieści jeden przecinek trzysta trzydzieści,
ftwr|Wieża 118.105,|wieża sto osiemnaście przecinek sto pięć,
ffis|Informacja 127.150,|informacja sto dwadzieścia siedem przecinek sto pięćdziesiąt,
ffree|zmiana częstotliwości,
bye|do widzenia.
bye2|do usłyszenia.
leave|opuszczam CTR,|opuszczam ce te er,
hold|zatrzymuję się,
tcont|kontynuuję kołowanie,
stby|czekam,
rog|przyjąłem,
wil|tak będzie,
neg|negatyw,
una|nie mogę wykonać,
say|proszę powtórzyć.
qrwy|proszę potwierdzić pas.
qland|proszę o zgodę na lądowanie,
qlow|proszę o zgodę na niski przelot,
qent|czekam przed CTR, proszę o zgodę na wlot,|czekam przed ce te er, proszę o zgodę na wlot,
qinst|proszę o dalsze instrukcje,
park|na stanowisku, dziękuję, do widzenia.
out|pozostaję poza CTR,|pozostaję poza ce te er,
tkc|przerywam start,
exp|przyspieszam,
thx|dziękuję,
via|przez
droga|drogą
drogi|drogami
busy|ruch na pasie,
wit|witam,
pob1|jedna osoba na pokładzie,
pob2|dwie osoby na pokładzie,
pob3|trzy osoby na pokładzie,
pob4|cztery osoby na pokładzie,
fuel2|paliwa na dwie godziny,
fuel3|paliwa na trzy godziny,
fuel4|paliwa na cztery godziny,
h|wysokość
loc|lot lokalny,
spd|prędkość dziewięćdziesiąt węzłów,
kon|konwojer,
pelne|pełne lądowanie,
nisk|niski przelot,
aflow|po niskim przelocie,
run|wykonam próbę silnika i zgłoszę gotowość,
rdr|po próbie silnika, gotowy do odlotu,
airb|w powietrzu,
thx2|dziękuję bardzo,
coop|dziękuję za współpracę,
nara|dzięki, do usłyszenia.
mil|miłego dnia, do widzenia.
chf|zmieniam częstotliwość,
rbvfr|zezwalasz na lot VFR,|zezwalasz na lot fał ef er,
wlat|wlatuję w CTR,|wlatuję w ce te er,
cfto|proszę potwierdzić zgodę na start.
cfld|proszę potwierdzić zgodę na lądowanie.
cfhp|proszę potwierdzić punkt oczekiwania.
cfst|proszę potwierdzić numer stanowiska.
cfrt|proszę potwierdzić trasę kołowania.
cfme|proszę potwierdzić, czy to do mnie.
aff|potwierdzam,
ngate|jestem jeszcze na stanowisku,
ntaxi|jestem jeszcze w trakcie kołowania,
nhold|jestem jeszcze przed pasem,
ngnd|jestem jeszcze na ziemi,
ftx|najpierw proszę o kołowanie,
inair|jestem w powietrzu,
inctr|jestem już w CTR,|jestem już w ce te er,
eng|silnik już pracuje,
nrdy|jeszcze niegotowy, potrzebuję minuty,
wclr|czekam na zgodę,
contw|kontynuuję z wiatrem,
nosee|nie widzę, obserwuję,
norw|jeszcze nie widzę pasa,
rdio|słyszę dobrze, pięć na pięć,
aftd|po starcie
aftl|po lądowaniu
onrw|na pasie,
mtx|kołuję do pasa,
incirc|w kręgu nadlotniskowym,
runon|jeszcze próba silnika, potrzebuję minuty,
txr|kołuję,
wtz|wyłączam silnik,
hsr|zatrzymam się przed pasem,
hst|zatrzymam się przed
rchk118|próba radia 118.105,|próba radia sto osiemnaście przecinek sto pięć,
rchk131|próba radia 131.330,|próba radia sto trzydzieści jeden przecinek trzysta trzydzieści,
rchk|próba radia,
rchk2|proszę o próbę radia,
rchk3|jeszcze raz próba radia,
hr5|słyszę również na pięć,
hr5b|również na pięć,
hr5c|słyszę na pięć,
mik|przyjąłem, poprawiam mikrofon,
reqclr|proszę o zezwolenie na lot VFR,|proszę o zezwolenie na lot fał ef er,
reqclr2|proszę o zgodę na lot VFR w CTR,|proszę o zgodę na lot fał ef er w ce te er,
reqclr3|proszę o zezwolenie na lot,
zcirc|zamiary: kręgi nadlotniskowe,|zamiary, kręgi nadlotniskowe,
zcirc2|po kręgu nadlotniskowym,
rbclr|zezwalasz na lot VFR w CTR,|zezwalasz na lot fał ef er w ce te er,
rbcirc|zezwalasz na loty po kręgu,
qclr|czekam na zezwolenie na lot,
undr|nie mogę kołować drogą`.split('\n').forEach(l => { const [k, t, s] = l.split('|'); ph('v_' + k, t, s); });
  for (const r of ['29', '11']) { const w = r === '29' ? 'dwa dziewięć' : 'jeden jeden'; for (const [k, t] of [['to', 'zezwalasz startować,'], ['ld', 'zezwalasz lądować,'], ['tg', 'zezwalasz konwojer,'], ['lo', 'zezwalasz na niski przelot,']]) ph('v_' + k + r, 'pas ' + r + ', ' + t, 'pas ' + w + ', ' + t); ph('v_lu' + r, 'zajmuję pas ' + r + ' i czekam,', 'zajmuję pas ' + w + ' i czekam,'); ph('v_pas' + r, 'pas ' + r + ',', 'pas ' + w + ','); ph('v_prz' + r, 'przed pasem ' + r + ',', 'przed pasem ' + w + ','); }
  const SAY = { GOLF: 'golf', INDIA: 'india', MIKE: 'majk', NOVEMBER: 'nowember', SIERRA: 'siera', 'X-RAY': 'iks rej', ZULU: 'zulu' }; for (const p of PTS) { const n = GEN[p], s = SAY[p]; ph('v_nad:' + p, 'nad punktem ' + n + ',', 'nad punktem ' + s + ','); ph('v_prz:' + p, 'przez punkt ' + n + ',', 'przez punkt ' + s + ','); ph('v_do:' + p, 'do punktu ' + n + ',', 'do punktu ' + s + ','); ph('v_pt:' + p, 'punkt ' + n + ',', 'punkt ' + s + ','); ph('v_zg:' + p, 'zgłoszę punkt ' + n + ',', 'zgłoszę punkt ' + s + ','); ph('v_oc:' + p, 'oczekuję nad punktem ' + n + ',', 'oczekuję nad punktem ' + s + ','); ph('v_prd:' + p, 'przed punktem ' + n + ',', 'przed punktem ' + s + ','); ph('v_lec:' + p, 'lecę do punktu ' + n + ',', 'lecę do punktu ' + s + ','); ph('v_owl:' + p, 'i wylot przez punkt ' + n + ',', 'i wylot przez punkt ' + s + ','); ph('v_wyl:' + p, 'wylot przez punkt ' + n + ',', 'wylot przez punkt ' + s + ','); ph('v_lvp:' + p, 'opuszczam CTR przez punkt ' + n + ',', 'opuszczam ce te er przez punkt ' + s + ','); }
  const HUN = ['', 'sto', 'dwieście', 'trzysta', 'czterysta', 'pięćset', 'sześćset', 'siedemset', 'osiemset', 'dziewięćset'], ALTS = []; for (let f = 500; f <= 3000; f += 100) ALTS.push(f); for (const f of ALTS) ph('v_alt:' + f, f + ' stóp,', (['', 'tysiąc ', 'dwa tysiące ', 'trzy tysiące '][Math.floor(f / 1000)] + HUN[f % 1000 / 100]).trim() + ' stóp,');
  const MIL = ['', 'jedna mila', 'dwie mile', 'trzy mile', 'cztery mile', 'pięć mil', 'sześć mil', 'siedem mil', 'osiem mil', 'dziewięć mil', 'dziesięć mil', 'jedenaście mil', 'dwanaście mil']; for (let i = 1; i <= 12; i++) ph('v_mi:' + i, MIL[i].replace(/^\S+/, i), MIL[i]);
  const DIR8 = { N: 'na północ', NE: 'na północny wschód', E: 'na wschód', SE: 'na południowy wschód', S: 'na południe', SW: 'na południowy zachód', W: 'na zachód', NW: 'na północny zachód' }; for (const d in DIR8) ph('v_dir:' + d, DIR8[d] + ' od lotniska,');
  /* skąd i dokąd latają małe samoloty z okolicy (lotniska aeroklubowe wokół Gdańska) */
  const FLD = { EL: ['z Elbląga', 'do Elbląga'], JA: ['z Jastarni', 'do Jastarni'], SL: ['ze Słupska', 'do Słupska'], BY: ['z Bydgoszczy', 'do Bydgoszczy'], TO: ['z Torunia', 'do Torunia'], PR: ['z Pruszcza Gdańskiego', 'do Pruszcza Gdańskiego'], GR: ['z Grudziądza', 'do Grudziądza'], OL: ['z Olsztyna', 'do Olsztyna'] }; for (const k in FLD) { ph('v_z:' + k, FLD[k][0] + ','); ph('v_dolt:' + k, FLD[k][1] + ','); }
  const NEAR = { GOLF: ['EL', 'JA'], MIKE: ['JA'], INDIA: ['SL'], ZULU: ['BY', 'TO'], 'X-RAY': ['PR', 'EL', 'GR', 'OL', 'TO'] };
  for (const [n, s] of [['60', 'sześćdziesiąt'], ['61', 'sześćdziesiąt jeden'], ['62', 'sześćdziesiąt dwa'], ['80', 'osiemdziesiąt'], ['81', 'osiemdziesiąt jeden']]) { ph('v_st:' + n, 'stanowisko ' + n + ',', 'stanowisko ' + s + ','); ph('v_txst:' + n, 'kołuję na stanowisko ' + n + ',', 'kołuję na stanowisko ' + s + ','); ph('v_dost:' + n, 'na stanowisko ' + n + ',', 'na stanowisko ' + s + ','); }
  const PLN = 'alfa brawo czarli delta eko fokstrot golf hotel india dżuliet kilo lima majk nowember oskar papa kebek romeo siera tango juniform wiktor łiski iks-rej janki zulu'.split(' '), PLD = 'zero jeden dwa trzy cztery pięć sześć siedem osiem dziewięć'.split(' ');
  for (const [h, s] of [['A1', 'alfa jeden'], ['B', 'brawo'], ['C', 'czarli'], ['H', 'hotel'], ['A', 'alfa'], ['A2', 'alfa dwa']]) { ph('v_hp:' + h, 'kołuję do punktu oczekiwania ' + h + ',', 'kołuję do punktu oczekiwania ' + s + ','); ph('v_at:' + h, 'punkt oczekiwania ' + h + ',', 'punkt oczekiwania ' + s + ','); ph('v_dopo:' + h, 'do punktu oczekiwania ' + h + ',', 'do punktu oczekiwania ' + s + ','); }
  for (let i = 0; i < 26; i++) ph('v_info:' + String.fromCharCode(65 + i), 'informacja ' + P.LET[i] + ',', 'informacja ' + PLN[i] + ',');
  /* ciśnienie: od tysiąca w górę parami („dziesięć trzynaście”), tak jak w podręczniku ULC */
  const J20 = ['', 'jeden', 'dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem', 'osiem', 'dziewięć', 'dziesięć', 'jedenaście', 'dwanaście', 'trzynaście', 'czternaście', 'piętnaście', 'szesnaście', 'siedemnaście', 'osiemnaście', 'dziewiętnaście'], DZ = ['', '', 'dwadzieścia', 'trzydzieści', 'czterdzieści', 'pięćdziesiąt', 'sześćdziesiąt', 'siedemdziesiąt', 'osiemdziesiąt', 'dziewięćdziesiąt']; const n99 = n => n < 20 ? J20[n] : (DZ[Math.floor(n / 10)] + ' ' + J20[n % 10]).trim();
  for (let q = 972; q <= 1046; q++) ph('v_q:' + q, 'QNH ' + q + ',', 'ku en ha ' + (q < 1000 ? 'dziewięćset ' + n99(q - 900) : 'dziesięć ' + (q < 1010 ? 'zero ' + (J20[q - 1000] || 'zero') : n99(q - 1000))) + ',');
  for (const k in V) P.P[k] = V[k];
  /* zestawienia nagrane w całości */
  { const say = k => V[k][1].replace(/,$/, ''); for (let i = 1; i <= 7; i++) for (const p of ['GOLF', 'INDIA', 'MIKE', 'X-RAY', 'ZULU']) P.join(['v_mi:' + i, 'v_prd:' + p], say('v_mi:' + i) + ' ' + say('v_prd:' + p) + ','); for (const f of [1000, 1200, 1300, 1500, 1700, 2000]) { P.join(['v_max', 'v_alt:' + f], 'nie wyżej niż ' + say('v_alt:' + f) + ','); P.join(['v_h', 'v_alt:' + f], 'wysokość ' + say('v_alt:' + f) + ','); } for (const f of [500, 600, 700, 800, 900, 1000]) P.join(['v_min', 'v_alt:' + f], 'nie niżej niż ' + say('v_alt:' + f) + ','); for (const r of ['29', '11']) for (const h of r === '29' ? ['A1', 'A2', 'B', 'C'] : ['H']) P.join(['v_dopo:' + h, 'v_prz' + r], say('v_dopo:' + h) + ' ' + say('v_prz' + r) + ','); }
  const qk = q => V['v_q:' + q] ? ['v_q:' + q] : P.digits(q);
  G.VPH = { V, PLN, PLD, FLEET, voiceOf, VN };

  /* ---------- geometria ---------- */
  const dirOf = r => r === '29' ? -1 : 1, thr = r => r === '29' ? 2799 : 0; const sgn = (r, side) => side === 'L' ? dirOf(r) : -dirOf(r); const W = 1950;
  /* typ w narzędniku: „za lądującą Cessną … za nią” */
  const INS = { ces: ['Cessną', 'ą', 'nią'], pip: ['Piperem', 'ym', 'nim'], dia: ['Diamondem', 'ym', 'nim'], tec: ['Tecnamem', 'ym', 'nim'], hel: ['śmigłowcem', 'ym', 'nim'], boe: ['Boeingiem', 'ym', 'nim'], air: ['Airbusem', 'ym', 'nim'], emb: ['Embraerem', 'ym', 'nim'] }, ins = a => INS[a.T[8]] || ['samolotem', 'ym', 'nim'];
  const xy = (r, side, u, w) => [thr(r) + dirOf(r) * u, sgn(r, side) * w], uw = (a, side) => [(a.x - thr(a.rwy)) * dirOf(a.rwy), a.y * sgn(a.rwy, side)];
  const AIR = a => a.st === 'VFR' || (a.st === 'FINAL' && a.vfr); const altKey = f => 'v_alt:' + clamp(Math.round(f / 100) * 100, 500, 3000), one = (r, l) => l[Math.floor(r() * l.length)];

  const M = {
    vfrOk() { const c = this.wx.cur, h = ((this.t + 3600) % 86400) / 3600; const ceil = /BKN|OVC|VV/.test(c.cl) ? c.base : 9999; return h > 6.8 && h < 21 && ceil >= 850 && c.vis >= 4500 && c.spd < 20 && (c.gst || 0) < 27 && !/TS|\\+/.test(c.wx); },
    vfrAlt() { const c = this.wx.cur; const ceil = /BKN|OVC|VV/.test(c.cl) ? c.base : 9999; return ceil < 1150 ? 1300 : 1500; },
    vfrTick() {
      if (!this.o.vfr) return; /* pierwszy lot wcześnie tylko wtedy, gdy dyżur zaczyna się cicho */ if (this.vfNext === undefined) { const quiet = this.has('GND') ? !this.ac.some(a => a.dir === 'D' && ['GATE', 'CLRREQ'].includes(a.st) && a.callAt < this.t + 170) : (t => !this.ac.some(a => a.dir === 'A' ? ['INB', 'FINAL'].includes(a.st) && this.ttg(a, a.dtg) < t : ['TAXI', 'HOLD', 'PUSH', 'STARTED', 'TAXIREQ'].includes(a.st)))(this.rng() < .55 ? 460 : 600); this.vfQuiet = quiet; this.vfNext = this.t + (quiet ? 20 + this.rng() * 40 : 90 + this.rng() * 660) / Math.sqrt(this.o.traffic || 1); } if (this.t < this.vfNext) return; const live = this.ac.filter(a => a.vfr && a.st !== 'GONE'); const max = this.o.traffic >= 2 ? 3 : 2;
      if (live.length >= max || !this.vfrOk()) { this.vfNext = this.t + 90; return; } this.vfNext = this.t + (660 + this.rng() * 1020) / Math.sqrt(this.o.traffic || 1); const r = this.rng(), gnd = this.o.pos === 'GND'; const kind = this.vfQuiet ? (this.has('GND') ? (r < .5 ? 'circ' : 'out') : r < .45 ? 'in' : r < .75 ? 'low' : 'tra') : r < (gnd ? .45 : .3) ? 'circ' : r < (gnd ? .75 : .5) ? 'out' : r < (gnd ? 1.01 : .7) ? 'in' : r < .87 ? 'low' : 'tra'; this.vfQuiet = false; this.vfrNew(kind);
    },
    vfrNew(kind, o) {
      o = o || {}; const free = FLEET.filter(f => !this.ac.some(a => a.num === f[0] && a.st !== 'GONE') && !(this.vfUsed || []).includes(f[0])); if (free.length < 4) this.vfUsed = []; let [num, type] = free[Math.floor(this.rng() * free.length)] || FLEET[0]; if (kind === 'tra' && this.rng() < .5) type = 'R44'; (this.vfUsed = this.vfUsed || []).push(num); const f = { cs: 'SP-' + num, al: 'VFR', num, city: 'VFR', type, voice: voiceOf(num), dir: 'D' };
      const a = this.base(f); Object.assign(a, { vfr: true, rwy: this.rwy, sid: 'VFR', star: 'VFR', sidPts: '', sq: '7000', eobt: this.t + 600, eobt0: this.t + 1e6, rfl: 'A' + pad(this.vfrAlt() / 100, 3), clr: false, info: this.rng() < .85 ? this.atis.letter : String.fromCharCode(65 + (this.atis.letter.charCodeAt(0) - 40) % 26), callAt: this.t + 4, trail: [] });
      const rg = this.rng; a.vf = { two: rg() < .6, runup: rg() < .38, pob: 1 + Math.floor(rg() * (/C152|P208/.test(type) ? 2 : 4)), fuel: 2 + Math.floor(rg() * 3), fld: null, ab: null, req: null, kind, leg: null, side: 'L', alt: this.vfrAlt(), want: kind === 'circ' ? 'tg' : 'fs', n: kind === 'circ' ? 1 + Math.floor(this.rng() * 3) : 0, rep: {}, pts: [], clr: null, bu: -1700, /* rad: true = poprosi o próbę radia, 1 = czeka na odpowiedź, 2 = już po niej; fc = ma zezwolenie na lot */ rad: (kind === 'circ' || kind === 'out') && rg() < .42, fc: !(kind === 'circ' || kind === 'out') || !this.has('GND') && rg() < .25 };
      if (kind === 'circ' || kind === 'out') { const l = ['61', '60', '62', '81', '80'].filter(s => !this.ac.some(b => b !== a && b.stand === s && this.occupies(b))); if (!l.length) return null; a.stand = l[Math.floor(this.rng() * Math.min(3, l.length))]; a.nd = null; const Z = A.STANDS[a.stand]; this.place(a, Z.p[0], Z.p[1], Z.ang * R); a.st = 'GATE'; a.f = this.gf(); if (kind === 'out') { const s = this.rng() < .5 ? ['SIERRA', this.rng() < .5 ? 'X-RAY' : 'ZULU'] : ['NOVEMBER', ['MIKE', 'INDIA', 'GOLF'][Math.floor(this.rng() * 3)]]; a.vf.pts = o.pts || s; const l = NEAR[a.vf.pts[a.vf.pts.length - 1]]; if (l && this.rng() < .6) a.vf.fld = one(this.rng, l); } }
      else {
        const e = o.from || ['MIKE', 'INDIA', 'GOLF', 'X-RAY', 'ZULU'][Math.floor(this.rng() * 5)], q = A.VFR[e], c = [1000, 0], d = hyp(q[0] - c[0], q[1] - c[1]), k = (a.vf.two ? 5900 : 4200) / d; a.x = q[0] + (q[0] - c[0]) * k; a.y = q[1] + (q[1] - c[1]) * k; a.a = Math.atan2(q[1] - a.y, q[0] - a.x); a.st = 'VFR'; a.dir = 'A'; a.v = 48; a.alt = a.vf.alt; a.f = 'TWR'; a.stand = ['61', '60', '62', '81', '80'].find(s => !this.ac.some(b => b !== a && b.stand === s && this.occupies(b))) || '61'; a.dtg = 9 * NM; a.vf.from = e; a.vf.leg = 'pt'; a.vf.pt = e; a.vf.ask = true; a.vf.north = q[1] > 0; a.vf.fld = one(this.rng, NEAR[e]); if (kind === 'in' && this.rng() < .35) { a.vf.want = 'tg'; a.vf.n = 1 + Math.floor(this.rng() * 2); }
        if (kind === 'tra') { a.vf.want = null; const across = q[1] > 0 ? ['NOVEMBER', 'SIERRA', this.rng() < .5 ? 'X-RAY' : 'ZULU'] : ['SIERRA', 'NOVEMBER', this.rng() < .5 ? 'MIKE' : 'INDIA']; a.vf.plan = across; } else a.vf.plan = [q[1] > 0 ? 'NOVEMBER' : 'SIERRA'];
        /* niski przelot nad pasem i wylot przez inny punkt, bez lądowania */
        if (kind === 'low') { a.vf.want = 'low'; const N = ['MIKE', 'INDIA', 'GOLF'], S2 = ['X-RAY', 'ZULU'], over = this.rng() < .6, l = (q[1] > 0) === over ? S2 : N; a.vf.exit = o.exit || one(this.rng, l.filter(x => x !== e)); }
      }
      if (!a.vf.fc) a.sqk = this.freeSq(a); a.fpl = G.FPL.make(this, a); this.ac.push(a); this.emit('ac', a); return a;
    },
    /* wywołanie przez radio; w = czego pilot oczekuje (krótki opis do listy) */
    vfrCall(a, keys, wait, w, o) { a.vw = w || ''; if (!this.mine(a.f)) { a.wait = wait; a.waitAt = this.t; return; } this.call(a, keys, wait, Object.assign({ delay: .3 }, o)); if (!wait) a.wait = null; a.stby = false; },
    /* znak w takiej postaci, jakiej użył kontroler: pełny, trzy ostatnie litery albo S i dwie ostatnie */
    vcs(a) { const b = a.vf.ab; return (b === 's' ? 'vs:' : b === 't' ? 'vt:' : 'vc:') + a.num; },
    vfrHi(a) { const h = ((this.t + 3600) % 86400) / 3600; return [a.f === 'GND' ? 'v_gnd' : 'v_twr', 'vc:' + a.num, h >= 18 ? 'v_dw' : 'v_dd']; },

    /* ---------- decyzje pilota, raz na sekundę ---------- */
    vfrBrain(a) {
      const v = a.vf, s = a.st; const mineG = this.has('GND'), mineT = this.has('TWR');
      if (s === 'GATE' && this.t >= a.callAt) { if (!mineG) { if (v.rad === true && mineT) { if (!a.wait && this.idle('TWR')) { a.f = 'TWR'; this.vfrRad(a); } } else if (v.rad !== 1) { a.f = this.gf(); a.st = 'STARTED'; a.readyT = this.t + 20; a.wait = null; } } else if (v.rad === true) { if (!a.wait && (this.idle(a.f) || this.t - a.callAt > 40)) this.vfrRad(a); } else if (v.fc && v.called && !a.wait && this.t >= (v.next || 0) && this.idle(a.f)) { v.req = this.rng() < .35 ? 'st' : 'sttx'; this.vfrCall(a, [this.vcs(a), v.req === 'st' ? 'v_reqst2' : 'v_reqst'], 'VTAXI', v.req === 'st' ? 'prosi o uruchomienie' : 'prosi o uruchomienie i kołowanie'); } else if (!a.wait && !v.called && v.rad !== 1 && (this.idle(a.f) || this.t - a.callAt > 40)) { v.called = true; if (v.two) this.vfrCall(a, this.vfrHi(a), 'VMSG', 'zgłasza się, odpowiedz „słucham”'); else this.vfrMsg(a, true); } }
      else if (s === 'STARTED' && this.t >= a.readyT) { if (a.taxiPend) { const c = a.taxiPend; a.taxiPend = null; a.st = 'TAXIREQ'; this.c_TAXI(a, c, [], { ai: true }); } else if (mineG && !a.wait && this.idle(a.f)) { a.st = 'TAXIREQ'; this.vfrCall(a, [this.vcs(a), 'v_rdtx'], 'VTAXI', 'gotowy do kołowania'); } else if (!mineG && (this.aiT || 0) < this.t) { a.st = 'TAXIREQ'; if (this.tryTaxi(a, { to: { type: 'hold', id: a.rwy === '29' ? 'A1' : 'H' }, via: [] })) this.aiT = this.t + 6; else a.st = 'STARTED'; } }
      else if (s === 'TAXIREQ' && !mineG && (this.aiT || 0) < this.t) { if (this.tryTaxi(a, { to: { type: 'hold', id: a.rwy === '29' ? 'A1' : 'H' }, via: [] })) this.aiT = this.t + 6; }
      else if ((s === 'HOLD' || (s === 'TAXI' && a.limKind === 'hold' && a.lim - a.s < 120)) && a.f === 'GND' && !mineG) this.vfrTune(a, 'TWR');
      else if (s === 'HOLD' && v.runup === true && (a.f === 'GND' ? mineG : mineT) && !a.rdySaid && !v.flown) { if (this.idle(a.f)) { v.runup = 1; v.runAt = this.t + 40 + this.rng() * 30; this.vfrCall(a, (a.f === 'TWR' && this.o.pos !== 'BOTH' && !a.twrIn ? this.vfrHi(a) : [this.vcs(a)]).concat('v_at:' + (V['v_at:' + a.holdN] ? a.holdN : 'A'), 'v_run'), null, 'robi próbę silnika'); a.twrIn = a.f === 'TWR' || a.twrIn; } }
      else if (s === 'HOLD' && v.runup === 1 && this.t < v.runAt && !a.rdySaid) { /* trwa próba silnika */ }
      else if (s === 'HOLD' && a.f === 'GND' && mineG && !a.rdySaid && this.idle('GND')) { a.rdySaid = true; this.vfrCall(a, [this.vcs(a), 'v_at:' + (V['v_at:' + a.holdN] ? a.holdN : 'A'), v.runup === 1 ? 'v_rdr' : 'v_rdy'].concat(v.fc ? [] : 'v_reqclr3'), v.fc ? 'VFREQ' : 'VCLR', v.fc ? 'jest przy pasie, przekaż do wieży' : 'przy pasie, prosi o zezwolenie na lot'); }
      else if (s === 'HOLD' && a.f === 'TWR' && mineT && !a.rdySaid && this.idle('TWR')) { a.rdySaid = true; this.vfrCall(a, (this.o.pos === 'BOTH' || a.twrIn ? [this.vcs(a)] : this.vfrHi(a)).concat('v_at:' + (V['v_at:' + a.holdN] ? a.holdN : 'A'), v.runup === 1 ? 'v_rdr' : 'v_rdy', !v.fc ? [this.rng() < .5 ? 'v_reqclr3' : 'v_reqclr'].concat(this.vfrVia(a)) : v.runup === 1 ? [] : v.kind === 'circ' ? 'v_circ' : 'v_prz:' + v.pts[0]).flat(), 'VTKOF', v.fc ? 'gotowy do odlotu' : 'gotowy do odlotu, prosi o zezwolenie na lot'); a.twrIn = true; }
      else if (s === 'LINED' && mineT && !a.wait && a.linedAt && this.t - a.linedAt > 60) { a.wait = 'VTKOF'; a.vw = 'czeka na pasie'; a.waitAt = this.t; }
      else if (s === 'VACD' && a.f === 'TWR' && !mineT && this.t - a.vacT > 3) this.vfrTune(a, 'GND'); else if (s === 'VACD' && a.f === 'GND' && !mineG && this.t - a.vacT > 6) this.tryTaxi(a, { to: { type: 'stand', id: a.stand }, via: [] });
      else if (s === 'ONSTAND') { if (this.t - a.parkT > 600) a.st = 'GONE'; }
      if (a.st === 'HOLD' && a.cond) { const b = this.get(a.cond.id); if (!b || b.st === 'GONE' || b.ga || (a.cond.kind === 'dep' ? b.st === 'AIRB' || (b.st === 'TKOF' && b.v > 35) : ['ROLL', 'VACD', 'TAXIIN', 'ONSTAND'].includes(b.st) && (b.x - a.x) * dirOf(a.rwy) > 60)) this.lineup(a); }
      if (AIR(a)) this.vfrAirBrain(a);
      // ponaglenie, gdy kontroler milczy
      if (a.wait && this.mine(a.f) && !this.q.some(x => x.a === a)) { const w = this.t - Math.max(a.waitAt, a.nagT || 0), lim = a.stby ? 170 : a.wait === 'VMSG' ? 16 : a.wait === 'VRAD' ? 24 : a.nag ? 90 : AIR(a) ? 45 : 65; if (w > lim && this.idle(a.f) && a.wait === 'VRAD' && a.nag > 1) { /* nikt nie odpowiada: pilot zgłasza się z właściwą sprawą */ v.rad = 2; a.wait = null; a.nag = 0; a.callAt = this.t + 4; } else if (w > lim && this.idle(a.f)) { a.nag = (a.nag || 0) + 1; a.nagT = this.t; a.stby = false; const k = { VTAXI: [v.req === 'st' ? 'v_reqst2' : 'v_reqtx'], VMSG: null, VRAD: ['v_rchk3'], VCLR: [a.nag % 2 ? 'v_qclr' : 'v_reqclr3'], VTKOF: ['v_rdy'], VENTER: ['v_qent'], VPT: ['v_nad:' + (v.hold || v.pt || 'SIERRA'), 'v_qinst'], VDW: v.ext ? ['v_contw', 'v_qinst'] : null, VLAND: null, VLEAVE: ['v_leave', 'v_ffis'], VVAC: ['v_vac', 'v_qinst'], VFREQ: ['v_rdy'] }[a.wait]; if (a.wait === 'VMSG') { if (a.nag > 1) this.vfrMsg(a, true); else this.say(a, this.vfrHi(a), { exp: true, wait: 'VMSG' }); } else if (k) this.say(a, [this.vcs(a)].concat(k), { exp: true, wait: a.wait }); } }
    },
    /* treść zgłoszenia: kto, gdzie, jak wysoko, co wie i czego chce; hi = razem z wywołaniem stacji */
    vfrMsg(a, hi) {
      const v = a.vf, r = this.rng, K = hi ? this.vfrHi(a) : [this.vcs(a)], q = (p, ...k) => { if (r() < p) K.push(...k); }; a.nag = 0; K.push('v_' + a.type);
      if (!AIR(a)) { /* na ziemi: najpierw zezwolenie na lot, potem uruchomienie i kołowanie */ K.push('v_st:' + a.stand, 'v_info:' + a.info, this.vfrReq(a), ...this.vfrVia(a)); if (v.kind !== 'circ') K.push(altKey(v.alt)); if (!hi) q(.5, 'v_pob' + v.pob); return this.vfrCall(a, K, 'VCLR', 'prosi o zezwolenie na lot', { delay: hi ? .3 : .6 }); }
      const p = A.VFR[v.from], d = Math.round(hyp(a.x - p[0], a.y - p[1]) / NM); if (!hi) q(.35, 'v_z:' + v.fld); if (d >= 1 && d <= 12) K.push('v_mi:' + d, 'v_prd:' + v.from); else K.push('v_pt:' + v.from); K.push(...(r() < .4 ? ['v_h', altKey(a.alt)] : [altKey(a.alt)])); if (!hi && v.kind !== 'low') q(.3, 'v_pob' + v.pob); K.push('v_info:' + a.info);
      K.push(...this.vfrWant(a, true)); if (v.kind === 'low' && !hi) q(.25, 'v_pob' + v.pob);
      this.vfrCall(a, K, 'VENTER', v.kind === 'tra' ? 'prosi o przelot przez CTR' : 'prosi o wlot do CTR: ' + { fs: 'lądowanie', tg: 'konwojer', low: 'niski przelot' }[v.want || 'fs'], { delay: hi ? .3 : .6 });
    },
    /* próba radia przed właściwą prośbą (ULC Doc 9432, pkt 2.8.4) */
    vfrRad(a) { const v = a.vf, r = this.rng; v.rad = 1; this.vfrCall(a, this.vfrHi(a).slice(0, r() < .3 ? 3 : 2).concat(r() < .7 ? (a.f === 'GND' ? 'v_rchk131' : 'v_rchk118') : r() < .5 ? 'v_rchk' : 'v_rchk2'), 'VRAD', 'prosi o próbę radia'); },
    vfrReq(a) { const x = this.rng(); void a; return x < .5 ? 'v_reqclr' : x < .85 ? 'v_reqclr2' : 'v_reqclr3'; },
    /* co pilot chce wykonać: kręgi albo wylot przez punkt */
    vfrVia(a) { const v = a.vf, x = v.pts[v.pts.length - 1] || v.pt || 'SIERRA'; return v.kind === 'circ' ? [this.rng() < .5 ? 'v_zcirc' : 'v_zcirc2'] : v.fld && this.rng() < .6 ? ['v_dolt:' + v.fld, 'v_prz:' + x] : [this.rng() < .5 ? 'v_wyl:' + x : 'v_prz:' + x]; },
    /* prośba o wlot razem z zamiarami: ask = z prośbą, inaczej same zamiary */
    vfrWant(a, ask) {
      const v = a.vf, x = this.rng() < .55 ? 'z' : 'p', out = v.plan && v.plan.length ? v.plan[v.plan.length - 1] : v.pt || 'SIERRA', K = []; if (v.kind === 'tra') return ask ? ['v_reqtra', 'v_prz:' + (v.plan[0] || out), 'v_do:' + out] : ['v_ztra', 'v_wyl:' + out];
      if (ask) { K.push(this.rng() < .75 ? 'v_reqent' : 'v_reqen2'); if (v.from && this.rng() < .5) K.push('v_prz:' + v.from); } if (v.want === 'low') K.push('v_' + x + 'low', 'v_owl:' + v.exit); else K.push('v_' + x + (v.want === 'tg' ? (v.n > 1 ? 'tg2' : 'tg') : 'fs')); return K;
    },
    /* odpowiedzi na pytania kontrolera */
    vfrAnswer(a, w, l) {
      const v = a.vf, air = AIR(a), [u] = uw(a, v.side || 'L'); switch (w) {
        case 'alt': return air ? ['v_h', altKey(a.alt)] : ['v_ngnd'];
        case 'pos': { if (!air) return ['TAXI', 'TAXIIN'].includes(a.st) ? [v.done ? 'v_txr' : 'v_mtx'] : a.st === 'HOLD' ? ['v_at:' + (V['v_at:' + a.holdN] ? a.holdN : 'A')] : ['LINEUP', 'LINED', 'TKOF', 'ROLL', 'FLARE'].includes(a.st) ? ['v_onrw'] : a.st === 'VACD' ? ['v_rwv', 'tw:' + (a.exit || 'E')] : ['v_st:' + a.stand]; if (v.leg === 'ho') return ['v_nad:' + v.hold, altKey(a.alt)]; if (v.leg === 'dw') return ['v_dw' + v.side, 'v_pas' + a.rwy]; if (v.leg === 'ba') return ['v_base', 'v_pas' + a.rwy]; if (v.leg === 'fi') return ['v_fin', 'v_pas' + a.rwy]; if (['up', 'xw'].includes(v.leg)) return ['v_airb', 'v_incirc'];
          const dx = a.x - 1400, d = clamp(Math.round(hyp(dx, a.y) / NM), 1, 12), h = (G.APT.angToHdg(Math.atan2(a.y, dx)) + 360) % 360; const k = ['v_mi:' + d, 'v_dir:' + ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(h / 45) % 8], 'v_h', altKey(a.alt)]; return v.leg === 'pt' && v.pt ? k.concat('v_lec:' + v.pt) : k; }
        case 'pob': return ['v_pob' + v.pob]; case 'fuel': return ['v_fuel' + v.fuel]; case 'type': return ['v_' + a.type]; case 'spd': return air ? ['v_spd'] : ['v_ngnd']; case 'sq': return a.sq === '7000' || !a.sq ? ['v_s7'] : ['v_sq', ...P.digits(a.sq)]; case 'qnh': return qk(this.atis.M.q); case 'stand': return ['v_st:' + a.stand]; case 'info': { if (l && l === a.info) return ['v_aff', 'v_info:' + l]; return ['v_info:' + a.info]; }
        case 'from': return v.fld && v.kind !== 'out' ? ['v_z:' + v.fld] : ['v_loc']; case 'dest': return v.kind === 'circ' ? ['v_circ'] : v.kind === 'out' ? (v.fld ? ['v_dolt:' + v.fld] : ['v_prz:' + (v.pts[v.pts.length - 1] || v.pt || 'SIERRA')]) : v.kind === 'tra' ? ['v_do:' + (v.plan[v.plan.length - 1] || v.pt)] : v.kind === 'low' ? ['v_wyl:' + v.exit] : ['v_toland'];
        case 'traf': return this.wx.cur.vis >= 5000 && this.rng() < .85 ? ['v_sight'] : ['v_nosee']; case 'rwy': return air && (['dw', 'ba', 'fi', 'up', 'xw'].includes(v.leg) || this.wx.cur.vis >= 6000) ? ['v_rsight'] : ['v_norw']; case 'slot': return ['v_neg'];
        default: return v.kind === 'circ' ? ['v_circ', v.want === 'tg' ? 'v_kon' : 'v_pelne'] : v.kind === 'out' ? (v.lowDone ? ['v_wyl:' + (v.pts[v.pts.length - 1] || v.pt || 'SIERRA')] : ['v_vfr', 'v_prz:' + (v.pts[v.pts.length - 1] || v.pt || 'SIERRA')]) : this.vfrWant(a, v.ask); }
      void u;
    },
    /* powtórzenie prośby, gdy kontroler mówi „słucham” */
    vfrAsk(a) { const v = a.vf; if (a.wait === 'VMSG' || (a.wait === 'VENTER' || a.wait === 'VCLR' && a.st === 'GATE') && !v.told) { this.vfrMsg(a, false); v.told = true; return null; } if (a.wait === 'VCLR') return [this.vfrReq(a), ...this.vfrVia(a)]; if (a.wait === 'VRAD') return ['v_rchk']; return { VTAXI: a.st === 'GATE' ? [v.req === 'st' ? 'v_reqst2' : 'v_reqst'] : ['v_rdtx'], VTKOF: ['v_rdy'], VENTER: a.wait === 'VENTER' ? this.vfrWant(a, true) : null, VPT: ['v_nad:' + (v.hold || v.pt || 'SIERRA'), 'v_qinst'], VDW: ['v_dw' + v.side, v.want === 'low' ? 'v_ilow' : v.want === 'tg' ? 'v_kon' : 'v_pelne'], VLAND: [v.want === 'low' ? 'v_qlow' : 'v_qland'], VLEAVE: ['v_leave'], VVAC: ['v_vac', 'v_reqtx'], VFREQ: ['v_rdy'] }[a.wait] || ['v_rog']; },
    vfrAirBrain(a) {
      const v = a.vf, ai = !this.has('TWR');
      if (v.ask && !v.called && (ai || this.idle('TWR'))) { v.called = true; if (ai) { v.ask = false; v.ent = true; this.vfrNext(a); } else if (v.two) this.vfrCall(a, this.vfrHi(a), 'VMSG', 'zgłasza się, odpowiedz „słucham”'); else this.vfrMsg(a, true); }
      if (ai && v.leg === 'dw' && !v.orb) { /* mały samolot nie skręca przed liniowym: wydłuża z wiatrem, a gdy to za długo trwa, robi krąg w miejscu */ const [u] = uw(a, v.side); if (u < 300) { const tv = (Math.max(0, u + 1700) + W + Math.max(1700, -u)) / 35.5, td = tv + (v.want === 'fs' ? 75 : 45); let bad = false; for (const b of this.ac) { if (b === a || b.vfr || b.ga) continue; if (b.dir === 'A' && ['INB', 'FINAL'].includes(b.st)) { const t = this.ttg(b, b.dtg); if (t > tv - 50 && t < td + 55) bad = true; } } v.ext = bad; if (bad && u < -4200) { v.orb = { side: v.side === 'L' ? 'R' : 'L', left: 2 * Math.PI }; } } }
      if (ai && v.leg === 'ho' && this.t - (v.hoT || 0) > 20) this.vfrNext(a); if (ai && v.leg === 'ex') { if (a.wait) a.wait = null; a.f = 'FIS'; }
      if (ai && a.st === 'FINAL' && !a.clrLand && a.dtg < 1500 && !this.rwyBusy(a).length) { a.clrLand = true; v.clr = v.want || 'fs'; if (v.clr === 'low') v.lowAlt = 700; }
      // za blisko samolotu rejsowego na prostej
      if (a.st === 'FINAL') for (const b of this.ac) if (!b.vfr && b.dir === 'A' && b.st === 'FINAL' && !b.ga && b.dtg > a.dtg && b.dtg - a.dtg < 1.2 * NM && this.t - (v.sepT || -999) > 60) { v.sepT = this.t; this.score.inc++; this.alert('SEP', 'Za mała separacja na podejściu: ' + b.cs + ' dogania ' + a.cs, a); this.goAround(b, 'ga_rwy'); break; }
    },
    /* następny odcinek po zgodzie: dolot do punktu, włączenie do kręgu albo wylot */
    vfrNext(a) {
      const v = a.vf; v.hold = null; a.wait = null; if ((v.kind === 'in' || v.kind === 'low') && (!v.plan.length || v.leg === 'ho')) return this.vfrJoin(a, { leg: 'dw' }); if (v.plan && v.plan.length) { v.pt = v.plan.shift(); v.leg = 'pt'; return; } if (v.kind === 'out' && v.pts.length) { v.pt = v.pts.shift(); v.leg = 'pt'; return; } if (v.kind === 'in' || v.kind === 'low') this.vfrJoin(a, { leg: 'dw' }); else v.leg = 'ex';
    },
    /* po niskim przelocie: wylot przez punkt, o który pilot prosił albo który podał kontroler */
    vfrAfterLow(a) { const v = a.vf, x = v.exit || 'SIERRA', g = ['NOVEMBER', 'SIERRA'].includes(x) ? null : A.VFR[x][1] > 0 ? 'NOVEMBER' : 'SIERRA'; v.kind = 'out'; v.want = null; v.lowDone = true; v.pts = (g ? [g] : []).concat(x); v.rep = {}; v.lim = null; a.dir = 'D'; a.wait = null; this.vfrNext(a); if (this.mine('TWR')) this.vfrCall(a, [this.vcs(a), 'v_aflow', 'v_wyl:' + x], null, 'wylatuje przez punkt ' + GEN[x]); },
    vfrJoin(a, c) { const v = a.vf; v.side = c.side || (a.y * dirOf(a.rwy) > 0 ? 'L' : 'R'); v.ask = false; v.ent = true; v.hold = null; v.orb = null; v.bu = -1700; v.ext = false; if (!v.want) v.want = 'fs'; v.kind = v.kind === 'tra' || v.kind === 'out' ? 'in' : v.kind; a.dir = 'A'; const leg = c.leg === 'auto' ? 'dw' : c.leg; if (leg === 'final') { const [u] = uw(a, v.side); v.bu = Math.min(-2600, u - 900); v.leg = 'jf'; } else if (leg === 'base') v.leg = 'jb'; else { v.leg = 'jd'; } v.dwSaid = false; v.finSaid = false; },
    vfrGoAround(a, busy) { const v = a.vf; a.st = 'VFR'; a.clrLand = false; v.clr = null; v.leg = 'up'; v.dwSaid = v.finSaid = false; v.bu = -1700; v.ext = false; a.wait = null; this.score.ga++; this.alert('GA', a.cs + ' odchodzi na drugi krąg' + (busy ? ' – ruch na pasie' : ' – brak zgody na lądowanie'), a); this.say(a, busy ? [this.vcs(a), 'v_ga', 'v_busy'] : [this.vcs(a), 'v_ga'], { prio: 9, delay: .1 }); },

    /* ---------- lot ---------- */
    vfrEta(b) {
      const v = b.vf, [u, w] = uw(b, v.side), aw = Math.abs(w), base = Math.max(1700, -v.bu); switch (v.leg) {
        case 'lp': return 0; case 'fi': return Math.max(0, -u) / 33; case 'ba': return aw / 38 + base / 33; case 'dw': return Math.max(0, u + base) / 45 + (W / 39) + Math.max(base, -u) / 33; case 'xw': return Math.max(0, W - aw) / 40 + (u + base) / 45 + W / 39 + base / 33; case 'up': return Math.max(0, 2500 - u) / 37 + W / 40 + (2500 + base) / 45 + W / 39 + base / 33;
        case 'jd': { const e = xy(b.rwy, v.side, 1900, W); return hyp(b.x - e[0], b.y - e[1]) / 48 + (1900 + base) / 45 + W / 39 + base / 33; } case 'jb': { const e = xy(b.rwy, v.side, -1700, W); return hyp(b.x - e[0], b.y - e[1]) / 48 + W / 39 + 1700 / 33; } case 'jf': { const e = xy(b.rwy, v.side, v.bu, 0); return hyp(b.x - e[0], b.y - e[1]) / 48 + base / 33; } }
      return 9e9;
    },
    /* kto ląduje bezpośrednio przed a: { a, t (s do progu), my } */
    vfrLead(a) {
      const my = this.vfrEta(a); let q = null; for (const b of this.ac) { if (b === a || b.rwy !== a.rwy || b.dir !== 'A' || b.ga) continue; let t; if (b.st === 'FLARE') t = 0; else if (b.vfr) { if (!AIR(b) || (b.st !== 'VFR' && b.st !== 'FINAL') || b.vf.kind === 'tra') continue; t = this.vfrEta(b); } else if (b.st === 'FINAL' || b.st === 'INB') t = this.ttg(b, b.dtg); else continue; if (t > my || t > 900) continue; if (!q || t > q.t) q = { a: b, t, my }; } return q;
    },
    /* pilot w kręgu sam pilnuje odstępu od poprzedniego samolotu: dopóki jest za blisko, leci dalej z wiatrem */
    vfrWait(a) {
      const v = a.vf, u = uw(a, v.side)[0], me = W / 39 + Math.max(1700, -u) / 33; for (const b of this.ac) {
        if (b === a || b.rwy !== a.rwy || b.ga) continue; if (b.vfr) { let t = null; if (AIR(b) && (b.vf.leg === 'ba' || b.vf.leg === 'fi')) t = this.vfrEta(b); else if (b.st === 'FLARE' || (b.st === 'TKOF' && b.vf.flown && b.v < 28)) t = 0; if (t !== null && t < me + 25 && me < t + (b.vf.clr === 'tg' || (!b.vf.clr && b.vf.want === 'tg') || b.st === 'TKOF' ? 48 : 95)) return b; }
        else if (v.num > 1 && b.dir === 'A' && ['INB', 'FINAL', 'FLARE'].includes(b.st)) { const t = b.st === 'FLARE' ? 0 : this.ttg(b, b.dtg); if (t < me + 100 && me < t + 85) return b; }
      } return null;
    },
    vfrFly(a, dt) {
      const v = a.vf, L = this.wx.comp ? 1 : 1; let tx, ty, spd = 46, alt = v.alt, rate = 700; const om = 4.6 * R, r = a.v / om; const line = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], d = hyp(dx, dy) || 1, s = ((a.x - p[0]) * dx + (a.y - p[1]) * dy) / d; const k = s + 620; tx = p[0] + dx / d * k; ty = p[1] + dy / d * k; return d - s; }; const pt = (u, w) => xy(a.rwy, v.side, u, w); void L;
      if (v.orb) { const d = om * .82 * dt * (v.orb.side === 'L' ? 1 : -1); a.a += d; v.orb.left -= Math.abs(d); if (v.orb.left <= 0) { v.orb = null; } }
      else {
        const [u, w] = uw(a, v.side); switch (v.leg) {
          case 'up': { spd = 37; const end = v.kind === 'out' ? 1500 : 2500; const rest = line(pt(0, 0), pt(end, 0)); if (rest < r + 40 && a.alt > A.elev + 420) { if (v.kind === 'out') { this.vfrNext(a); a.dir = 'D'; } else v.leg = 'xw'; v.xu = u + r; } break; }
          case 'xw': { spd = 40; if (line(pt(v.xu, 0), pt(v.xu, W)) < r + 20) v.leg = 'dw'; break; }
          /* niski przelot: równo nad pasem do końca, potem wznoszenie i wylot */
          case 'lp': { spd = 46; alt = v.lowAlt || 700; rate = 600; line(pt(-500, 0), pt(6000, 0)); if (u > 2350) { if (v.kind === 'low') this.vfrAfterLow(a); else { v.leg = 'up'; v.n--; } } break; }
          case 'jd': { const e = pt(1900, W); tx = e[0]; ty = e[1]; if (hyp(a.x - e[0], a.y - e[1]) < r + 150) v.leg = 'dw'; break; }
          case 'jb': { const e = pt(-1700, W * .9); tx = e[0]; ty = e[1]; if (hyp(a.x - e[0], a.y - e[1]) < r + 150) v.leg = 'ba'; break; }
          case 'jf': { const e = pt(v.bu, 0); tx = e[0]; ty = e[1]; if (hyp(a.x - e[0], a.y - e[1]) < r + 250) v.leg = 'fi'; break; }
          case 'dw': { const goal = v.ext ? -99999 : v.now ? Math.max(v.bu, u - r - 60) : v.bu; if (v.now && u < 900) { v.bu = Math.min(-900, u - r - 60); v.now = false; } line(pt(3000, W), pt(-3000, W)); if (!v.dwSaid && u < 1500) { v.dwSaid = true; if (v.n <= 0 && v.kind === 'circ') v.want = 'fs'; if (this.mine('TWR')) this.vfrCall(a, [this.vcs(a), 'v_dw' + v.side, 'v_pas' + a.rwy, v.want === 'low' ? (this.rng() < .6 ? 'v_nisk' : 'v_ilow') : v.want === 'tg' ? (this.rng() < .6 ? 'v_kon' : 'v_itg') : this.rng() < .6 ? 'v_pelne' : 'v_ifs'], 'VDW', 'z wiatrem, ' + (v.want === 'low' ? 'do niskiego przelotu' : v.want === 'tg' ? 'do konwojera' : 'do lądowania')); } if (v.ext && u < -8500 && !v.far) { v.far = true; a.wait = 'VDW'; a.waitAt = this.t - 40; } if (u - r <= goal && !v.ext && (v.obey || u < -9000 || !this.vfrWait(a))) { v.obey = false; v.num = 1; if (u < v.bu - 200) v.bu = u - r; v.leg = 'ba'; if (a.wait === 'VDW') a.wait = null; if (v.rep.base && this.mine('TWR')) { v.rep.base = false; this.say(a, [this.vcs(a), 'v_base', 'v_pas' + a.rwy], { exp: true }); } } break; }
          case 'ba': { spd = 38; alt = A.elev + 560; rate = 480; if (line(pt(v.bu, W), pt(v.bu, 0)) < r + 10) { v.leg = 'fi'; } break; }
          case 'fi': { spd = 33; a.dtg = Math.max(0, -u); line(pt(-9000, 0), pt(0, 0)); alt = A.thrElev[a.rwy] + 45 + a.dtg / FT * Math.tan(3.6 * R); rate = 900; if (v.clr === 'low') alt = Math.max(alt, v.lowAlt || 700); if (a.st !== 'FINAL' && Math.abs(w) < 420) { a.st = 'FINAL'; a.dir = 'A'; } if (a.st === 'FINAL' && !v.finSaid && Math.abs(w) < 150) { v.finSaid = true; if (this.mine('TWR') && (!a.clrLand || v.rep.final)) this.vfrCall(a, [this.vcs(a), a.dtg > 2600 ? 'v_dpros' : a.dtg < 1100 ? 'v_kpros' : 'v_pros', 'v_pas' + a.rwy].concat(a.clrLand ? [] : [v.want === 'low' ? (this.rng() < .6 ? 'v_nisk' : 'v_ilow') : v.want === 'tg' ? (this.rng() < .6 ? 'v_kon' : 'v_itg') : this.rng() < .6 ? 'v_pelne' : 'v_ifs']), a.clrLand ? null : 'VLAND', 'na prostej, czeka na zgodę', { prio: 3 }); }
            if (a.dtg < 520 && a.st === 'FINAL') { const b = this.rwyBusy(a).filter(b => !(b.st === 'TKOF' && b.v > 40) && !(b.vfr && (b.x - thr(a.rwy)) * dirOf(a.rwy) > 600)); if (!a.clrLand) return this.vfrGoAround(a, false); if (b.length) { this.score.inc++; return this.vfrGoAround(a, true); } }
            if (u >= -6) { if (v.clr === 'low') { v.leg = 'lp'; a.st = 'VFR'; a.clrLand = false; v.clr = null; v.dwSaid = v.finSaid = false; v.bu = -1700; } else { a.st = 'FLARE'; a.r = Math.max(0, u); a.td = 260 + this.rng() * 160; if (v.clr === 'fs') a.td += a.rwy === '29' ? 560 : 60; a.alt = A.thrElev[a.rwy] + 45; return; } } break; }
          case 'pt': { const q = A.VFR[v.pt]; tx = q[0]; ty = q[1]; spd = 49; if (hyp(a.x - tx, a.y - ty) < 420) this.vfrOver(a); break; }
          case 'ho': { const q = A.VFR[v.hold]; spd = 46; const an = Math.atan2(a.y - q[1], a.x - q[0]) + .75, rr = 760; tx = q[0] + Math.cos(an) * rr; ty = q[1] + Math.sin(an) * rr; break; }
          default: { const c = [1200, 0], q = [a.x - c[0], a.y - c[1]], d = hyp(q[0], q[1]) || 1; tx = a.x + q[0] / d * 3000; ty = a.y + q[1] / d * 3000; spd = 50; if (d > 21000 || (a.f === 'FIS' && d > 15500)) a.st = 'GONE'; } }
        if (tx !== undefined) { const d = A.wrap(Math.atan2(ty - a.y, tx - a.x) - a.a); a.a = A.wrap(a.a + clamp(d, -om * dt, om * dt)); }
      }
      a.v += clamp(spd - a.v, -1.1 * dt, 1.1 * dt); a.x += Math.cos(a.a) * a.v * dt; a.y += Math.sin(a.a) * a.v * dt; const dz = clamp(alt - a.alt, -rate / 60 * dt, 760 / 60 * dt); a.alt += dz; if (a.st !== 'FINAL') a.dtg = v.leg === 'ba' ? 1700 + Math.abs(a.y) : a.dir === 'A' ? 5 * NM : 0;
    },
    /* nad punktem */
    vfrOver(a) {
      const v = a.vf, p = v.pt; const more = (v.kind === 'out' ? v.pts : v.plan || []); if (v.ask) { v.leg = 'ho'; v.hold = p; v.hoT = this.t; return; }
      if (v.kind === 'out' && !v.pts.length || v.kind === 'tra' && !more.length) { v.leg = 'ex'; this.vfrCall(a, [this.vcs(a)].concat(this.rng() < .6 ? ['v_lvp:' + p] : ['v_pt:' + p, 'v_leave'], this.rng() < .4 ? 'v_coop' : []), 'VLEAVE', 'opuszcza CTR'); return; }
      if (v.lim && v.lim !== p && more.length) { v.pt = more.shift(); return; }
      if (v.kind === 'out' && v.rep.pt !== p) { v.pt = v.pts.shift(); return; }
      if (v.rep.pt === p && v.kind === 'out') { this.vfrCall(a, [this.vcs(a), 'v_nad:' + p], null, ''); v.pt = v.pts.shift(); return; }
      v.leg = 'ho'; v.hold = p; v.hoT = this.t; if (!v.silentHold) this.vfrCall(a, [this.vcs(a), 'v_nad:' + p, altKey(v.alt)], 'VPT', 'nad punktem ' + GEN[p] + ', czeka na instrukcje'); v.silentHold = false;
    },
    vfrAirborne(a) { const v = a.vf; a.st = 'VFR'; a.alt = A.elev + 5; a.vs = 0; a.airT = this.t; this.score.dep++; this.lastDep = { t: this.t, id: a.id, w: 'L' }; v.leg = 'up'; v.dwSaid = v.finSaid = false; v.clr = null; v.bu = -1700; v.ext = false; v.now = false; a.clrLand = false; a.wait = null; a.path = null; if (v.kind === 'circ') a.dir = 'A'; if (v.kind === 'out' && !v.flown && this.mine('TWR') && this.rng() < .3) this.say(a, [this.vcs(a), 'v_airb'], { delay: 5 + this.rng() * 4 }); if (v.flown) v.n--; v.flown = true; this.emit('dep', a); },
    vfrTouch(a) { const v = a.vf; if (v.clr === 'tg' || (v.clr !== 'fs' && v.want === 'tg')) { this.score.arr++; a.st = 'TKOF'; a.path = null; a.spool = 0; a.v = Math.min(a.v, 27); a.y = 0; a.rx = a.x - dirOf(a.rwy) * a.T[2]; a.ry = 0; a.alt = A.thrElev[a.rwy]; a.clrLand = false; this.emit('land', a); return true; } return false; },
    vfrVacated(a) { a.st = 'VACD'; a.vacT = this.t; a.vf.done = true; if (a.f === 'TWR' && this.mine('TWR')) this.vfrCall(a, [this.vcs(a), 'v_rwv', 'tw:' + a.exit], 'VVAC', this.o.pos === 'BOTH' ? 'zwolnił pas, czeka na kołowanie' : 'zwolnił pas'); if (a.pend) { const c = a.pend; a.pend = null; this.c_TAXI(a, c, [], { ai: true }); a.wait = null; } },
    vfrParked(a) { a.st = 'ONSTAND'; a.v = 0; a.path = null; a.parkT = this.t; a.wait = null; if (this.mine(a.f)) this.say(a, this.rng() < .5 ? [this.vcs(a), 'v_park'] : ['v_st:' + a.stand, 'v_wtz', this.vcs(a), this.rng() < .5 ? 'v_mil' : 'v_nara'], { delay: 1 }); const f = a.f; setTimeout(() => 0, 0); a.lastF = f; },
    vfrTune(a, f) { a.wait = null; a.lastF = a.f; a.f = f; a.stby = false; if (!this.mine(f)) return; if (f === 'TWR') { a.rdySaid = false; a.twrIn = false; } else if (f === 'GND' && ['VACD', 'TAXIIN'].includes(a.st)) this.vfrCall(a, this.vfrHi(a).concat('v_vac', 'v_reqtx'), 'VTAXI', 'zwolnił pas, prosi o kołowanie', { delay: 3 + this.rng() * 3 }); },

    /* ---------- polecenia kontrolera ---------- */
    vfrExec(a, cmds, o) {
      const ORD = { READ: -2, VCLR: -1, TAKEOFF: 0, LAND: 0, ENTER: 1, JOIN: 1, HOLDPT: 1, TAXI: 1, EXTEND: 1, TURNBASE: 1, ORBIT: 1, LINEUP: 1, PUSH: 1, ALT: 3, RWYINFO: 3.5, QNH: 4, INFO: 4, SQUAWK: 5, REPORT: 6, FREQ: 9 }; const E0 = cmds.find(c => c.c === 'ENTER'), land0 = cmds.some(c => c.c === 'LAND'), od = x => x.c === 'ALT' && x.min ? .5 : x.c === 'ENTER' && land0 ? -1 : ORD[x.c] === undefined ? 2 : ORD[x.c]; cmds = cmds.concat(E0 && E0.rwy && !land0 && !cmds.some(c => c.c === 'JOIN') ? [{ c: 'RWYINFO', rwy: E0.rwy }] : []).sort((x, y) => od(x) - od(y));
      o = o || {}; const v = a.vf, k = []; let q = null, silent = true, bye = false; const add = (...x) => { k.push(...x.filter(Boolean)); silent = false; }, has = c => cmds.some(x => x.c === c), air = AIR(a); const inCirc = ['up', 'xw', 'dw', 'ba', 'fi', 'jd', 'jb', 'jf', 'lp'].includes(v.leg); const lim = cmds.find(c => c.c === 'REPORT' && c.what === 'pt'), mineOk = this.mine(a.f);
      if (!o.ai) this.q = this.q.filter(x => !(x.a === a && x.prio < 5));     // odpowiedź przyszła, zanim pilot zdążył zawołać
      const badRwy = c => c.rwy && c.rwy !== a.rwy; const setWait = () => { a.wait = null; a.nag = 0; a.stby = false; }; const keep = a.wait; /* cała droga kołowania: „drogami M, A5, A4” */ const droga = l => l.length ? [l.length > 1 ? 'v_drogi' : 'v_droga', ...l.map(x => 'tw:' + x)] : [];
      /* dlaczego czegoś nie da się teraz zrobić: pilot mówi, gdzie jest, i przypomina, o co prosi */
      const where = () => air ? ['v_inair'] : a.st === 'GATE' || a.st === 'ONSTAND' ? ['v_ngate', 'v_ftx'] : a.st === 'STARTED' || a.st === 'TAXIREQ' ? [v.done ? 'v_ngnd' : 'v_ftx'] : a.st === 'TAXI' ? ['v_ntaxi'] : a.st === 'HOLD' ? ['v_nhold'] : ['v_ngnd'];
      if (a.wait === 'VMSG' && !o.ai) { const ask = cmds.every(c => /^(?:GOAHEAD|GREET|ROGER|AFFIRM|APPROVED|RADIO|TRAFF|BYE|INFO|QNH|WIND|ASK)$/.test(c.c)) && !cmds.some(c => c.c === 'ASK' && !/^(?:int|pos|type)$/.test(c.what)); if (ask) { this.vfrMsg(a, false); v.told = true; return k; } }
      const gnd = !air && !v.done && !v.flown && ['GATE', 'STARTED', 'TAXIREQ', 'TAXI', 'HOLD', 'LINEUP', 'LINED'].includes(a.st);
      /* próba radia: każda inna odpowiedź też znaczy, że kontroler słyszy */
      if (a.wait === 'VRAD' && !o.ai && !has('READ') && !has('STANDBY') && !has('HOLD')) { v.rad = 2; a.wait = null; if (cmds.every(c => /^(?:GOAHEAD|GREET|ROGER|AFFIRM|APPROVED|RADIO|TRAFF|INFO|QNH|WIND|ASK)$/.test(c.c))) { if (!this.has('GND')) { add('v_thx'); } else { v.called = v.told = true; this.vfrMsg(a, false); return k; } } else v.called = true; }
      /* zezwolenie na lot powiedziane inaczej: samo „zezwalam”, zgoda na wlot albo zezwolenie jak dla lotu rejsowego */
      if (gnd && !v.fc && !o.ai) { const i = cmds.find(c => c.c === 'ENTER' || c.c === 'CLR'); if (!has('VCLR') && (i || a.wait === 'VCLR' && cmds.some(c => c.c === 'APPROVED' || c.c === 'AFFIRM'))) cmds = [{ c: 'VCLR', pts: i && i.pts || [] }].concat(cmds.filter(c => !/^(?:ENTER|CLR|APPROVED|AFFIRM)$/.test(c.c)), i && i.sq ? { c: 'SQUAWK', sq: i.sq } : [], i && i.alt && i.alt.ft ? { c: 'ALT', ft: i.alt.ft, max: true } : []); if (has('TAKEOFF') && !has('VCLR')) v.fc = true; }
      for (const c of cmds) switch (c.c) {
        case 'READ': { if (a.wait !== 'VRAD') { add('v_thx'); break; } setWait(); if (c.n < 4 && !v.rad3) { v.rad3 = true; v.rad = true; a.callAt = this.t + 14 + this.rng() * 8; add('v_mik'); break; } v.rad = 2; if (has('GOAHEAD') && this.has('GND')) { v.called = v.told = true; this.vfrMsg(a, false); return k; } a.callAt = this.t + 9 + this.rng() * 26; add(one(this.rng, ['v_hr5', 'v_hr5b', 'v_hr5c']), this.rng() < .45 ? 'v_thx' : null); break; }
        case 'VCLR': { if (v.fc) { add('v_rog'); break; } v.fc = true; a.clr = true; if (a.wait === 'VCLR') { setWait(); if (a.st === 'HOLD' && a.f === 'GND') a.rdySaid = false; } const p = (c.pts || []).slice(); if (p.length) { v.kind = 'out'; const last = v.pts[v.pts.length - 1]; v.pts = p.includes(last) || p.length > 1 ? p : ['SIERRA', 'NOVEMBER'].includes(p[0]) ? [p[0]].concat(last && last !== p[0] && A.VFR[last][1] * A.VFR[p[0]][1] > 0 ? [last] : []) : p; } add(v.kind === 'circ' ? 'v_rbcirc' : this.rng() < .6 ? 'v_rbvfr' : 'v_rbclr', p.length ? 'v_wyl:' + p[p.length - 1] : null);
          if (a.st === 'GATE' && !has('PUSH') && !has('TAXI')) { if (this.rng() < .5) { a.st = 'STARTED'; a.readyT = this.t + 45 + this.rng() * 40; } else v.next = this.t + 16 + this.rng() * 26; } break; }
        case 'PUSH': if (['GATE', 'ONSTAND'].includes(a.st)) { a.st = 'STARTED'; a.readyT = this.t + 45 + this.rng() * 25; setWait(); add(this.rng() < .6 ? 'v_rbst' : 'v_rbst2'); } else add(air ? 'v_inair' : 'v_eng'); break;
        case 'TAXI': {
          if (air || ['FLARE', 'ROLL', 'TKOF'].includes(a.st)) { if (c.to && c.to.type === 'stand' && a.dir === 'A') { a.pend = { to: { type: 'stand', id: A.STANDS[c.to.id] ? c.to.id : a.stand }, via: c.via || [] }; if (a.pend.to.id) a.stand = a.pend.to.id; this.replanExit(a, a.pend.via); const sid = V['v_txst:' + c.to.id] ? c.to.id : a.stand, l = this.fullVia(this.bestTo(this.exitStart(a), sid, c.via || []), c.via || []); add('v_aftl', ...(l.length ? droga(l).concat('v_dost:' + sid) : ['v_txst:' + sid])); } else add(...(a.st === 'FLARE' || a.st === 'ROLL' ? ['v_wil'] : where())); break; }
          const st = v.done || (c.to && c.to.type === 'stand'); if (st) { if (c.to && c.to.type === 'stand' && c.to.id && !A.STANDS[c.to.id]) { q = 'v_cfst'; break; } const id = c.to && c.to.id && A.STANDS[c.to.id] && A.STANDS[c.to.id].ga ? c.to.id : a.stand; const d0 = a.dir; a.dir = 'A'; if (['HOLD', 'TAXI', 'STARTED', 'TAXIREQ'].includes(a.st)) a.st = 'VACD'; const r = this.c_TAXI(a, { to: { type: 'stand', id }, via: c.via || [], short: c.short }, [], { ai: true }); if (a.st !== 'TAXIIN' && a.st !== 'ONSTAND') { a.dir = d0; q = 'v_cfrt'; break; } void r; setWait(); v.done = true; const l = a.st === 'ONSTAND' ? [] : a.rt || []; if (a.st !== 'ONSTAND' && a.rno && a.rno.length) add('v_undr', ...a.rno.map(x => 'tw:' + x)); add(...(l.length ? droga(l).concat('v_dost:' + a.stand) : ['v_txst:' + a.stand])); }
          else { const h = c.to && c.to.type === 'hold' && c.to.id && (A.DEP[a.rwy][c.to.id] || (c.to.id === 'A2' && A.DEP[a.rwy].A1)) ? c.to.id : null, bad = c.to && c.to.type === 'hold' && c.to.id && !h && c.to.id !== 'A'; if (bad) { q = 'v_cfhp'; break; } const cc = { to: { type: 'hold', id: h }, via: c.via || [], rwy: c.rwy, short: c.short }; if (a.st === 'GATE' || (a.st === 'STARTED' && this.t < a.readyT - 3)) { if (a.st === 'GATE') a.readyT = this.t + 35 + this.rng() * 20; a.st = 'STARTED'; a.taxiPend = cc; if (c.rwy && A.DEP[c.rwy]) a.rwy = c.rwy; const s = this.whereStart(a), d = (A.DEP[a.rwy][h === 'A2' ? 'A1' : h] || A.DEP[a.rwy][a.rwy === '29' ? 'A1' : 'H']).node; const rr = this.follow(s, [[d]], c.via || []); a.rno = this.refused(a, rr, c.via); a.rt = this.fullVia(rr, c.via, h || (a.rwy === '29' ? 'A1' : 'H')); } else { if (a.st === 'STARTED') a.st = 'TAXIREQ'; const was = a.path; this.c_TAXI(a, cc, [], { ai: true }); if (a.path === was) { q = 'v_cfrt'; break; } } setWait(); if (a.rno && a.rno.length) add('v_undr', ...a.rno.map(x => 'tw:' + x)); const hn = h || (a.rwy === '29' ? 'A1' : 'H'); const hk = V['v_hp:' + hn] ? hn : 'A'; add(...(a.rt && a.rt.length ? droga(a.rt).concat('v_dopo:' + hk, 'v_prz' + a.rwy) : ['v_hp:' + hk, 'v_prz' + a.rwy])); }
          break; }
        case 'HOLD': if (['TAXI', 'TAXIIN', 'LINEUP'].includes(a.st)) { a.hold = true; a.stby = true; add('v_hold'); } else if (a.st === 'TKOF') { this.c_CANCELTO(a); a.wait = null; add('v_tkc'); } else { a.stby = true; add('v_stby'); } break;
        case 'CONT': a.hold = false; a.stby = false; if (a.limKind === 'short') { a.lim = a.lim2; a.limKind = a.kind2; } add(air ? 'v_rog' : 'v_tcont'); break;
        case 'LINEUP': { if (['LINEUP', 'LINED'].includes(a.st)) { add('v_lu' + a.rwy); break; } if (!this.canLine(a)) { add(...where()); break; } if (badRwy(c)) { q = 'v_qrwy'; break; } if (v.runup === 1 && this.t < v.runAt && a.st === 'HOLD') { v.runAt = Math.min(v.runAt, this.t + 22); add('v_runon'); break; } const r = this.c_LINEUP(a, c); if (a.cond) { a.stby = false; const t = (this.get(a.cond.id) || {}).T; add(a.cond.kind === 'dep' ? 'v_lubd' : t && V['v_lub:' + t[8]] ? 'v_lub:' + t[8] : 'v_lub'); a.wait = null; } else if (a.st === 'LINEUP') { setWait(); add('v_lu' + a.rwy); } else add('v_una', 'v_busy'); void r; break; }
        case 'TAKEOFF': { if (badRwy(c)) { q = 'v_qrwy'; break; } if (a.st === 'TKOF') { add('v_rog'); break; } if (!['LINED', 'LINEUP'].includes(a.st) && !this.canLine(a)) { add(...where()); break; } if (v.runup === 1 && this.t < v.runAt && a.st === 'HOLD') { v.runAt = Math.min(v.runAt, this.t + 22); add('v_runon'); break; } this.c_TAKEOFF(a, c); if (a.st === 'TKOF') { setWait(); add('v_to' + a.rwy); } else add('v_una', 'v_busy'); break; }
        case 'CIRC': v.side = c.side; if (inCirc && v.leg !== 'up') this.vfrJoin(a, { leg: 'dw', side: c.side }); add(air || has('TAKEOFF') ? null : 'v_aftd', c.side === 'L' ? 'v_lc' : 'v_rc'); break;
        case 'ENTER': { if (!air) { add('v_ngnd'); break; } if (!v.ask && v.ent && v.kind !== 'tra') { add('v_inctr', ...this.vfrAnswer(a, 'pos')); if (a.wait === 'VPT') add('v_qinst'); break; } v.ent = true; v.ask = false; v.ent1 = true; setWait(); const p = (c.pts || []).filter(x => x !== v.from); if (lim && !p.includes(lim.pt)) p.push(lim.pt); if (p.length) { if (v.kind === 'tra') { const rest = v.plan.slice(v.plan.indexOf(p[p.length - 1]) + 1); v.plan = p.concat(v.plan.includes(p[p.length - 1]) ? rest : v.plan.filter(x => !p.includes(x))); } else v.plan = p.slice(); } this.vfrNext(a); if (v.kind === 'tra') v.lim = lim ? lim.pt : null; else v.lim = null; add(v.kind === 'tra' ? 'v_rbtra' : 'v_rbent'); if ((c.pts || []).includes(v.from)) add('v_prz:' + v.from); break; }
        case 'OUTSIDE': v.leg = 'ho'; v.hold = v.from || 'MIKE'; v.ask = true; v.called = true; a.stby = true; a.nagT = this.t; add('v_out'); break;
        case 'ROUTE': { const p = c.pts.slice(); if (!p.length) break; /* przed niskim przelotem to punkt wylotu, a nie zmiana kierunku teraz */ if (air && v.kind === 'low' && (c.out || inCirc || has('LAND') || has('ENTER'))) { const x = p[p.length - 1]; if (!(has('ENTER') && v.plan.includes(x) && !c.out)) { v.exit = x; if (!k.some(y => /^v_(?:owl|wyl)/.test(y))) add('v_wyl:' + x); } break; } if (!air) { v.kind = v.kind === 'circ' ? 'out' : v.kind; const last = v.pts[v.pts.length - 1]; v.pts = p.includes(last) || p.length > 1 ? p : ['SIERRA', 'NOVEMBER'].includes(p[0]) ? [p[0]].concat(last && last !== p[0] && A.VFR[last][1] * A.VFR[p[0]][1] > 0 ? [last] : []) : p; add('v_wyl:' + p[p.length - 1]); break; } setWait(); if (c.out && v.kind !== 'in') { v.kind = 'out'; } if (v.kind === 'out') { v.pt = p.shift(); v.pts = p; } else { v.pt = p.shift(); v.plan = v.kind === 'tra' ? p.concat((v.plan || []).slice((v.plan || []).indexOf(v.pt) + 1)) : p; } v.leg = 'pt'; v.hold = null; a.st = 'VFR'; add('v_do:' + v.pt); break; }
        case 'HOLDPT': setWait(); v.pt = c.pt; if (air) { if (v.leg === 'ho' && v.hold === c.pt) v.hoT = this.t; else { v.leg = 'pt'; v.plan = v.plan || []; v.silentHold = true; v.lim = c.pt; if (v.ask) v.ask = false; } if (v.kind === 'out') v.kind = 'tra'; a.wait = 'VPT'; a.vw = 'krąży nad punktem ' + GEN[c.pt]; a.waitAt = a.nagT = this.t; a.stby = true; } add('v_oc:' + c.pt); break;
        case 'JOIN': if (!air) { if (c.side) v.side = c.side; add('v_aftd', v.side === 'R' ? 'v_rc' : 'v_lc'); break; } if (badRwy(c)) { q = 'v_qrwy'; break; } setWait(); a.st = 'VFR'; this.vfrJoin(a, c); add(c.leg === 'auto' ? 'v_app' : c.leg === 'final' ? 'v_jfin' : c.leg === 'base' ? 'v_jbase' : 'v_jdw' + v.side, 'v_pas' + a.rwy); break;
        case 'REPORT': { const w = c.what; if (w === 'pt') { v.rep.pt = c.pt; if (air && !has('ENTER') && !inCirc && v.leg !== 'ex' && !has('ROUTE')) { v.pt = c.pt; v.leg = 'pt'; v.hold = null; v.ask = false; } setWait(); add('v_zg:' + c.pt); } else { v.rep[w] = true; if (w !== 'sight') a.wait = a.wait === 'VENTER' && !has('ENTER') ? a.wait : null; else { add('v_rsight'); break; } if (w === 'dw' && air && v.leg === 'ho') this.vfrJoin(a, { leg: 'dw', side: c.side }); if (w === 'final' && air && v.leg === 'ho') this.vfrJoin(a, { leg: 'dw' }); if (w === 'ready') a.stby = true; if ((w === 'dw' || w === 'base' || w === 'final') && v.leg === 'dw' && w !== 'dw') a.nag = 0; if (!has('JOIN') || w !== 'dw') add('v_' + ({ dw: 'wdw', base: 'wbase', final: 'wfin', ready: 'wrdy', leave: 'wleave', vacated: 'wvacd' }[w] || 'wother')); } break; }
        case 'ORBIT': if (!air) { add(...where()); break; } v.orb = { side: c.side, left: 2 * Math.PI }; if (a.st === 'FINAL') a.st = 'VFR'; setWait(); add(c.side === 'L' ? 'v_orbL' : 'v_orbR'); break;
        case 'ANOTHER': if (v.kind === 'low' || v.want === 'low') v.want = null; v.kind = 'circ'; v.n = Math.max(1, v.n + 1); v.want = 'tg'; if (v.leg === 'fi' || v.leg === 'ba') { a.st = 'VFR'; v.leg = 'up'; a.clrLand = false; v.clr = null; v.dwSaid = v.finSaid = false; v.bu = -1700; } setWait(); add('v_again'); break;
        case 'EXTEND': if (!air) { add(...where()); break; } v.ext = true; v.far = false; setWait(); add('v_ext'); break; case 'SHORTEN': v.now = true; v.obey = true; v.ext = false; setWait(); add('v_sh'); break; case 'TURNBASE': if (!air) { add(...where()); break; } v.ext = false; v.now = true; v.obey = true; setWait(); add('v_tb'); break;
        case 'LAND': { if (badRwy(c)) { q = 'v_qrwy'; break; } if (!air && a.st !== 'FLARE') { add(a.st === 'ROLL' || v.done ? 'v_ngnd' : where()[0]); break; } if (!inCirc) this.vfrJoin(a, { leg: 'auto' }); v.clr = c.low ? 'low' : c.tg ? 'tg' : 'fs'; if (c.low) { const m = cmds.find(x => x.c === 'ALT' && x.min); v.lowAlt = clamp(m ? m.ft : 700, 550, 1500); if (v.kind !== 'low' && v.want !== 'low' && v.n < 1) v.n = 1; } else if (v.kind === 'low') v.kind = c.tg ? 'circ' : 'in'; if (c.tg) { v.want = 'tg'; if (v.n < 1) v.n = 1; if (v.kind === 'in') v.kind = 'circ'; } else if (!c.low) v.want = 'fs'; v.ext = false; a.clrLand = true; setWait(); add('v_' + (c.low ? 'lo' : c.tg ? 'tg' : 'ld') + a.rwy); break; }
        case 'FULLSTOP': v.want = 'fs'; if (v.kind === 'low') v.kind = 'in'; if (v.clr && v.clr !== 'fs') v.clr = 'fs'; add('v_ifs'); break;
        case 'GOAROUND': if (inCirc && air) { a.st = 'VFR'; a.clrLand = false; v.clr = null; v.leg = 'up'; v.orb = null; v.dwSaid = v.finSaid = false; v.bu = -1700; v.ext = false; setWait(); add('v_ga'); } else add(air ? 'v_rog' : where()[0]); break;
        case 'TRAFF': add(this.wx.cur.vis >= 5000 && this.rng() < .85 ? 'v_sight' : 'v_nosee'); break; case 'CONTAPP': if (!air) { add('v_rog'); break; } setWait(); add('v_cont'); if (c.late) add('v_wclr'); break; case 'NUM': setWait(); if (c.n > 1 && (c.who || c.bh)) v.num = c.n; add('v_n' + clamp(c.n, 1, 3), c.n > 1 && (c.who || c.bh) ? 'v_' + ({ boe: 'boe', air: 'air', emb: 'emb', ces: 'ces', RYR: 'boe', WZZ: 'air', LOT: 'emb', KLM: 'emb' }[c.who] || 'tfc') : null, c.n > 1 && (c.who || c.bh) ? 'v_sight' : null); break;
        case 'ALT': if (c.ft && c.min) { add('v_min', altKey(c.ft)); break; } if (c.ft) { v.alt = clamp(c.ft, 700, 3000); add(c.max ? 'v_max' : null, altKey(c.ft)); } break;
        case 'RWYINFO': if (c.rwy === a.rwy) add('v_pas' + c.rwy); else q = 'v_qrwy'; break; case 'QNH': add(...qk(c.q)); break; case 'SQUAWK': { const s = this.hearSq(a, c.sq); if (!s) { q = 'v_say'; break; } this.takeSq(a, s); add(...(s === '7000' ? ['v_s7'] : ['v_sq', ...P.digits(s)])); break; } case 'INFO': a.info = c.l; add('v_info:' + c.l); break; case 'IDENT': a.ident = this.t + 18; add('v_wil'); break;
        case 'FREQ': { if (c.to === 'FIS' || c.to === 'APP') { if (air && !inCirc) { v.leg = v.kind === 'in' ? v.leg : 'ex'; a.wait = null; a.lastF = a.f; a.retuneT = 1; this.q.push({ a, keys: this.rng() < .5 ? ['v_ffis', this.vcs(a), 'v_bye2'] : this.rng() < .5 ? ['v_chf', 'v_thx', this.vcs(a), 'v_nara'] : ['v_ffis', 'v_coop', this.vcs(a), 'v_mil'], f: a.f, at: this.t + .6, prio: 9, cb: () => { a.f = 'FIS'; } }); return k; } add('v_rog'); break; } if (this.o.pos === 'BOTH') { a.wait = null; add(c.to === 'GND' ? 'v_fgnd' : 'v_ftwr'); break; } if (c.to === 'GND' && air) { add('v_wvacd', 'v_fgnd'); break; } const to = c.to; if (to !== 'GND' && to !== 'TWR') break; add(to === 'GND' ? 'v_fgnd' : 'v_ftwr'); bye = true; a.lastF = a.f; const fr = a.f; const keys = k.concat(this.vcs(a), this.rng() < .6 ? 'v_bye' : 'v_bye2'); a.wait = null; this.q.push({ a, keys, f: fr, at: this.t + .6 + this.rng() * .7, prio: 9, cb: () => this.vfrTune(a, to) }); return k; }
        case 'VACATE': if (['LINED', 'LINEUP'].includes(a.st)) { const x = this.backOff(a, c.via); add(...(x ? ['v_wvac', 'tw:' + x] : ['v_wil'])); setWait(); break; } if (c.via && A.EXITS[a.rwy].some(e => e.n === c.via)) a.exitPref = c.via; add(...(c.via ? ['v_wvac', 'tw:' + c.via] : ['v_wil'])); break; case 'EXPED': a.exp = true; add('v_exp'); break; case 'CANCELTO': this.c_CANCELTO(a); if (a.wait) a.wait = 'VTKOF'; add('v_tkc'); break;
        case 'STANDBY': a.stby = true; a.nagT = this.t; add('v_stby'); break; case 'SHORT': if (c.id && !/^\d/.test(c.id)) { this.c_SHORT(a, c); add('v_hst', 'tw:' + c.id); } else add('v_hsr'); break; case 'EXPECT': a.stby = true; a.nagT = this.t; add('v_rog', 'v_wclr'); break; case 'SPD': add('v_wil'); break; case 'SEQ': if (c.n > 1) a.stby = true; add('v_n' + clamp(c.n, 1, 3)); break;
        case 'ASK': add(...this.vfrAnswer(a, c.what, c.l)); a.nagT = this.t; break; case 'GOAHEAD': { const z = this.vfrAsk(a); if (!z) return k; add(...z); break; } case 'AFFIRM': break; case 'SAYAG': if (a.lastKeys) add(...a.lastKeys.filter(x => !/^v[cs]:/.test(x))); break; case 'GIVEWAY': case 'FOLLOW': { const b = this.near(a, c.who) || this.near(a); if (b) { a.giveTo = b.id; a.giveT = this.t; a.giveMin = undefined; a.hold = false; } add('v_wil'); break; }
        case 'APPROVED': if (a.wait === 'VCLR') break; if (a.wait === 'VTAXI') { cmds.push({ c: 'TAXI', to: null, via: [] }); } else if (a.wait === 'VENTER') cmds.push({ c: 'ENTER', pts: [] }); else add('v_thx'); break; case 'NEG': a.stby = true; a.nagT = this.t; add('v_rog', 'v_stby'); break; case 'NOTE': add('v_rog'); a.nagT = this.t; break; case 'GREET': add(((this.t + 3600) % 86400) / 3600 >= 18 ? 'v_dw' : 'v_dd'); break; case 'ASKREADY': add(...(a.st === 'GATE' ? ['v_aff', 'v_reqst2'] : v.runup === 1 && this.t < v.runAt && a.st === 'HOLD' ? ['v_runon'] : a.st === 'STARTED' && this.t < a.readyT ? ['v_nrdy'] : a.st === 'TAXI' ? ['v_ntaxi'] : a.st === 'STARTED' || a.st === 'TAXIREQ' ? ['v_rdtx'] : ['v_aff', 'v_rdy'])); break; case 'RADIO': add('v_rdio'); break; case 'ROGER': break; case 'WIND': if (cmds.length === 1) add('v_rog'); break; default: break;
      }
      if (gnd && !v.fc && !o.ai && !q && v.called && (has('PUSH') || has('TAXI')) && mineOk) { k.push('v_qclr'); a.wait = 'VCLR'; a.vw = 'czeka na zezwolenie na lot'; a.waitAt = a.nagT = this.t; }
      if (has('RBOK') && cmds.length === 1 || silent && !q || o.ai) return k; a.nagT = this.t; const send = keys => this.q.push({ a, keys, f: a.f, at: this.t + .3 + this.rng() * .6, prio: 9 }); if (q) send((k.length ? k : []).concat(this.vcs(a), q)); else send(k.concat(this.vcs(a))); void bye; void keep; return k;
    },

    /* ---------- podpowiedzi po polsku ---------- */
    windPl() { const w = this.wx.inst, g = this.wx.cur.gst, s = Math.round(w.spd); const f = n => n + (n === 1 ? ' węzeł' : n % 10 > 1 && n % 10 < 5 && (n < 10 || n > 20) ? ' węzły' : ' węzłów'); return w.spd < 1.5 ? 'wiatr cisza' : 'wiatr ' + pad(Math.round(w.dir / 10) * 10 || 360, 3) + ' stopni ' + f(s) + (g > this.wx.cur.spd + 9 ? ', porywy ' + Math.round(g) : ''); },
    vfrSuggest(a) {
      const v = a.vf, o = [], c = a.cs, r = a.rwy, wd = this.windPl(), qn = 'QNH ' + this.atis.M.q; if (!this.mine(a.f)) return o; const add = (pl, t, w) => o.push({ pl, en: c + ', ' + t, warn: w || null }); const n = this.nextArr(), traf = n && !n.a.vfr ? ins(n.a)[0] : null, ld = n ? ins(n.a) : null; const h = r === '29' ? 'A1' : 'H';
      const via = () => { const s = this.whereStart(a), q = s && A.route(s, A.DEP[r][h].node, []); const l = this.fullVia(q, [], h); return l.length ? (l.length > 1 ? 'drogami ' : 'drogą ') + l.join(', ') + ' ' : ''; };
      const lowT = w0 => add('Zgoda na niski przelot', wd + ', pas ' + r + ', zezwalam na niski przelot, nie niżej niż 700 stóp' + (v.exit ? ', potem wylot przez punkt ' + GEN[v.exit] : ''), w0); const side = v.side === 'L' ? 'lewy' : 'prawy', geo = a.y * dirOf(r) > 0 ? 'lewy' : 'prawy';
      if (a.wait === 'VMSG') { add('Odpowiedz pilotowi', (a.f === 'GND' ? 'Gdańsk Ground' : 'Gdańsk Wieża') + ', ' + (((this.t + 3600) % 86400) / 3600 >= 18 ? 'dobry wieczór' : 'dzień dobry')); add('Proszę czekać', 'proszę czekać'); return o; } if (a.sqAs && a.sq !== a.sqAs) add(a.sqAs === '7000' ? 'Kod ogólny VFR' : 'Podaj kod transpondera', 'squawk ' + a.sqAs);
      if (a.wait === 'VRAD') { o.length = 0; const me = a.f === 'GND' ? 'Gdańsk Ground' : 'Gdańsk Wieża'; add('Odpowiedz na próbę radia', me + ', słyszę na 5'); add('Słabo go słychać', me + ', słyszę na 3, sprawdź mikrofon'); return o; }
      if (!v.fc && !v.done && !v.flown && (a.wait === 'VCLR' || a.st === 'HOLD' && a.f === 'TWR')) { o.length = 0; const x = v.pts[v.pts.length - 1]; add('Zezwolenie na lot', 'zezwalam na lot VFR ' + (v.kind === 'circ' ? 'po kręgu' : 'w CTR, wylot przez punkt ' + GEN[x]) + ', nie wyżej niż ' + v.alt + ' stóp, squawk ' + (a.sqAs || a.sqk || '7000') + ', ' + qn); if (a.wait === 'VCLR' && a.st !== 'HOLD') { add('Proszę czekać', 'proszę czekać na zezwolenie'); if (a.st === 'GATE') return o; } }
      if (['GATE', 'STARTED', 'TAXIREQ'].includes(a.st) && !v.done) { if (a.st !== 'GATE' || v.called) { if (a.st === 'GATE') { const s0 = a.st; a.st = 'STARTED'; const t = via(); a.st = s0; const su = () => add('Uruchomienie silnika', 'zezwalam uruchamiać, ' + qn); if (v.req === 'st') su(); add('Kołowanie do pasa ' + r, 'kołuj ' + t + 'do punktu oczekiwania ' + h + ' przed pasem ' + r + ', ' + qn); if (v.req !== 'st') su(); } else add('Kołowanie do pasa ' + r, 'kołuj ' + via() + 'do punktu oczekiwania ' + h + ' przed pasem ' + r + ', ' + qn); add('Proszę czekać', 'proszę czekać'); } return o; }
      if (a.st === 'TAXI') { if (a.hold) add('Kontynuuj kołowanie', 'kontynuuj kołowanie'); else add('Zatrzymaj się', 'zatrzymaj się'); if (a.f === 'GND') add('Przekaż do wieży', 'łączność Wieża 118.105'); }
      if (a.st === 'HOLD' || a.st === 'LINED' || a.st === 'LINEUP' || (a.st === 'TAXI' && a.f === 'TWR')) { if (a.f === 'GND') add('Przekaż do wieży', 'łączność Wieża 118.105'); else { const busy = this.rwyAhead(a).filter(b => !(b.st === 'TKOF' && b.v > 65)), w = busy.length ? 'pas zajęty, jest na nim ' + busy[0].cs : n && n.d < 2.4 ? 'za blisko ląduje ' + n.a.cs : this.gapTxt(a); const pre = v.kind === 'out' ? 'wylot przez punkt ' + GEN[v.pts[0]] + ', nie wyżej niż ' + v.alt + ' stóp, ' : 'po starcie ' + side + ' krąg, '; add('Zgoda na start', pre + wd + ', pas ' + r + ', zezwalam startować', w); if (a.st === 'HOLD') { if (w && n && n.d < 5) add('Zajmij pas za lądującym', 'za lądując' + ld[1] + ' ' + ld[0] + ' zajmij pas ' + r + ' i czekaj za ' + ld[2]); else add('Zajmij pas i czekaj', 'zajmij pas ' + r + ' i czekaj', busy.length ? w : null); add('Czekaj', 'proszę czekać'); } } }
      if (a.st === 'TKOF') add('Przerwij start', 'anuluj start, zatrzymaj się');
      if (AIR(a)) {
        if (v.ask) { const p = v.plan[0], sq0 = a.sqAs && a.sq !== a.sqAs ? 'squawk ' + a.sqAs + ', ' : ''; if (sq0) o.pop(); add(v.kind === 'tra' ? 'Zgoda na przelot' : v.kind === 'low' ? 'Zgoda na wlot i niski przelot' : 'Zgoda na wlot', sq0 + (v.kind === 'tra' ? 'zezwalam na przelot przez CTR do punktu ' + GEN[v.plan[v.plan.length - 1]] : 'zezwalam na wlot do CTR') + ', nie wyżej niż ' + v.alt + ' stóp, pas ' + r + ', ' + qn + ', zgłoś punkt ' + GEN[p]); add('Czekaj przed CTR', 'pozostań poza CTR, oczekuj nad punktem ' + GEN[v.from]); }
        else if (v.leg === 'pt' || v.leg === 'ho') { const p = v.hold || v.pt; if (v.kind === 'tra') { if (v.plan.length) add('Dalej do ' + GEN[v.plan[0]], 'kontynuuj do punktu ' + GEN[v.plan[0]] + (v.plan.length > 1 ? ', zgłoś nad punktem ' + GEN[v.plan[0]] : ', zgłoś opuszczenie strefy'), v.hold && A.VFR[v.plan[0]][1] * A.VFR[p][1] < 0 && ((n && n.d < 4) || this.rwyBusy().some(b => b.st === 'TKOF')) ? 'przeleci nad pasem, a jest tam ruch' : null); } else if (v.kind === 'in' || v.kind === 'low') { add('Dołącz do kręgu', 'dołącz do kręgu, ' + geo + ' z wiatrem pas ' + r + ', zgłoś z wiatrem'); if (v.kind === 'low') add('Od razu na prostą', 'wykonaj podejście z prostej pas ' + r + ', zgłoś długą prostą'); else add('Podejście z widocznością', 'zezwalam na podejście z widocznością pas ' + r + ', zgłoś prostą'); } if (v.kind === 'out' && v.lowDone) add('Zgłoś opuszczenie CTR', 'opuść CTR przez punkt ' + GEN[v.exit || p] + ', nie wyżej niż ' + v.alt + ' stóp, zgłoś opuszczenie CTR'); if (v.kind !== 'out') add('Oczekuj nad ' + GEN[p], 'oczekuj nad punktem ' + GEN[p]); }
        else if (v.leg === 'ex') add('Zmiana częstotliwości', 'zmiana częstotliwości zatwierdzona, do usłyszenia');
        else if (v.leg === 'fi' || v.leg === 'ba') { const b = this.rwyBusy(a), w = b.length ? 'pas zajęty, jest na nim ' + b[0].cs : null; if (!a.clrLand) { if (v.want === 'low') lowT(w); if (v.want === 'tg') add('Zgoda na konwojer', wd + ', pas ' + r + ', zezwalam konwojer', w); add('Zgoda na lądowanie', wd + ', pas ' + r + ', zezwalam lądować', w); } add('Drugi krąg', 'przejdź na drugi krąg'); }
        else if (v.leg === 'dw' || v.leg === 'jd') {
          const [u] = uw(a, v.side), tv = (Math.max(0, u + 1700) + W + Math.max(1700, -u)) / 35, cf = this.ac.find(b => b !== a && !b.vfr && b.dir === 'A' && b.rwy === r && ['INB', 'FINAL'].includes(b.st) && !b.ga && this.ttg(b, b.dtg) > tv - 95 && this.ttg(b, b.dtg) < tv + 100), q = this.vfrLead(a), sq = cf || (q && q.my - q.t < 170 ? q.a : null); const where = b => !b.vfr || b.st === 'FINAL' ? ' na prostej' : ['dw', 'jd', 'xw'].includes(b.vf.leg) ? ' z wiatrem' : '', w = cf ? 'na prostej jest ' + cf.cs + ', ' + (cf.dtg / NM).toFixed(0) + ' NM' : null;
          if (v.ext) add('Trzeci zakręt', 'zezwalam na trzeci zakręt, zgłoś prostą', w); else { if (!(v.num > 1)) add('Zgłoś prostą', (sq ? 'numer 2 za ' + ins(sq)[0] + where(sq) : 'numer 1') + ', zgłoś prostą pas ' + r); if (!sq && !a.clrLand) { if (v.want === 'low') lowT(); else add(v.want === 'tg' ? 'Zgoda na konwojer' : 'Zgoda na lądowanie', wd + ', pas ' + r + (v.want === 'tg' ? ', zezwalam konwojer' : ', zezwalam lądować')); } add('Wydłuż z wiatrem', 'wydłuż z wiatrem' + (cf ? ', numer 2 za ' + ins(cf)[0] + ' na prostej' : '')); }
          add('Krąż w miejscu', 'krąż w ' + (v.side === 'L' ? 'prawo' : 'lewo') + ', zgłoś ponownie z wiatrem');
        }
        else if (v.leg === 'lp') add('Wylot po przelocie', 'po przelocie wylot przez punkt ' + GEN[v.exit || 'SIERRA'] + ', nie wyżej niż ' + v.alt + ' stóp'); else if (v.leg === 'up' || v.leg === 'xw') { add('Zgłoś z wiatrem', 'zgłoś z wiatrem'); }
      }
      if (['ROLL', 'VACD'].includes(a.st)) { if (this.o.pos === 'TWR') add('Przekaż na ziemię', 'łączność Ground 131.330'); else { const s = a.st === 'VACD' && A.locate([a.x, a.y], a.a); let q = null; if (s) for (const g of this.goals(a.stand)) { const z = A.route(s, g[0], [], { endAng: g[1] }); if (z && (!q || z.cost < q.cost)) q = z; } const l = this.fullVia(q, []); add('Kołowanie na stanowisko ' + a.stand, 'kołuj ' + (l.length ? (l.length > 1 ? 'drogami ' : 'drogą ') + l.join(', ') + ' ' : '') + 'na stanowisko ' + a.stand); } }
      if (a.st === 'TAXIIN') { if (a.hold) add('Kontynuuj kołowanie', 'kontynuuj kołowanie'); else add('Zatrzymaj się', 'zatrzymaj się'); } return o;
    },
    /* opis stanu do paska */
    vfrTxt(a) { const v = a.vf, h = Math.round(a.alt / 100) * 100 + ' ft'; const leg = { lp: 'niski przelot nad pasem', up: 'wznosi się po starcie', xw: 'drugi zakręt', dw: v.ext ? 'wydłuża z wiatrem' : 'z wiatrem', ba: 'trzeci zakręt', fi: 'na prostej', jd: 'dolatuje do kręgu', jb: 'dolatuje do trzeciego', jf: 'dolatuje do prostej', pt: 'leci do punktu ' + (GEN[v.pt] || ''), ho: 'krąży nad punktem ' + (GEN[v.hold] || ''), ex: 'opuszcza CTR' }[v.leg]; if (AIR(a)) return (v.orb ? 'wykonuje krąg' : leg) + ', ' + h + (a.clrLand ? ', ma zgodę' : v.ask ? ', czeka na zgodę na wlot' : ''); return null; },
    vfrPlan(a) { const v = a.vf; return v.kind === 'circ' ? 'kręgi' + (v.n > 0 ? ', jeszcze ' + v.n : '') : v.kind === 'out' ? 'wylot przez ' + (v.pts.concat(v.leg === 'pt' ? [v.pt] : []).map(p => GEN[p]).filter((x, i, l) => l.indexOf(x) === i).join(', ') || 'CTR') : v.kind === 'low' ? 'niski przelot nad pasem, wylot przez ' + GEN[v.exit || 'SIERRA'] : v.kind === 'in' ? 'przylot od ' + GEN[v.from || 'MIKE'] : 'przelot przez CTR'; }
  };
  Object.assign(Sim.prototype, M); G.VFRX = { GEN, AIR, FLEET, xy, uw };
})(typeof globalThis !== 'undefined' ? globalThis : window);
