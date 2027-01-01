/* Frazeologia pilotów: klucz -> [tekst na ekranie, tekst mówiony]. Z tych kluczy budowane są wszystkie wypowiedzi na radiu. */
(function (G) {
  'use strict';
  const P = {};
  const add = s => s.trim().split('\n').forEach(l => { const [k, d, v] = l.split('|').map(x => x.trim()); P[k] = [d, v || d]; });
  add(`
gnd|Gdansk Ground,
twr|Gdansk Tower,
gnd_m|Gdansk Ground, good morning,
gnd_a|Gdansk Ground, good afternoon,
gnd_e|Gdansk Ground, good evening,
gnd_h|Gdansk Ground, hello,
twr_m|Gdansk Tower, good morning,
twr_a|Gdansk Tower, good afternoon,
twr_e|Gdansk Tower, good evening,
twr_h|Gdansk Tower, hello,
bye|goodbye.
bye2|bye bye.
bye3|good day.
tybye|thank you, goodbye.
req_clr|request clearance,
req_push|request push-back and start-up.
req_start|request start-up.
ready_push|fully ready, request push-back and start-up.
req_taxi|request taxi.
ready_taxi|ready for taxi.
ready_dep|ready for departure.
hp|holding point
app_hp|approaching holding point
wdeice|and request de-icing.
taxi_deice|request taxi for de-icing.
deice_done|de-icing complete, request taxi.
req_wind|request wind check.
rb_push|push-back and start-up approved,
rb_pushonly|push-back approved,
rb_start|start-up approved,
f_e|facing east,
f_w|facing west,
f_n|facing north,
f_s|facing south,
f_29|facing runway 29,|facing runway two niner,
f_11|facing runway 11,|facing runway one one,
taxi_hp|taxi to holding point
taxi_via|taxi via
taxi_to|taxi to
via|via
hsh|hold short of
hsh29|holding short of runway 29,|holding short of runway two niner,
hsh11|holding short of runway 11,|holding short of runway one one,
holdpos|holding position,
conttaxi|continue taxi,
giveway|giving way to the
follow|following the
luaw29|line up and wait, runway 29,|line up and wait, runway two niner,
luaw11|line up and wait, runway 11,|line up and wait, runway one one,
lub29|line up and wait runway 29, behind,|line up and wait runway two niner, behind,
lub11|line up and wait runway 11, behind,|line up and wait runway one one, behind,
beh_land|behind the landing
beh_dep|behind the departing
bktrk|backtrack, line up and wait, runway 11,|backtrack, line up and wait, runway one one,
cto29|cleared for take-off, runway 29,|cleared for take-off, runway two niner,
cto11|cleared for take-off, runway 11,|cleared for take-off, runway one one,
cito29|cleared for immediate take-off, runway 29,|cleared for immediate take-off, runway two niner,
cito11|cleared for immediate take-off, runway 11,|cleared for immediate take-off, runway one one,
ctl29|cleared to land, runway 29,|cleared to land, runway two niner,
ctl11|cleared to land, runway 11,|cleared to land, runway one one,
cont29|continue approach, runway 29,|continue approach, runway two niner,
cont11|continue approach, runway 11,|continue approach, runway one one,
cont|continue approach,
num2|number two,
ga|going around,
ga_unst|unstable approach,
ga_rwy|traffic on the runway,
ga_vis|runway not in sight,
ga_ws|wind shear,
ga_noclr|no landing clearance,
missed|standard missed approach,
vac|runway vacated,
vac_via|runway vacated via
wvac|will vacate via
exped|expediting,
stopping|stopping,
cancel_to|cancel take-off, holding position,
f_twr|Tower on 118.105,|Tower on one one eight decimal one zero five,
f_gnd|Ground on 131.330,|Ground on one three one decimal three three zero,
f_app|Approach on 127.280,|Approach on one two seven decimal two eight zero,
f_dice|De-icing on 131.505,|de-icing on one three one decimal five zero five,
est_ils29|established ILS runway 29,|established I L S runway two niner,
est_rnp29|established RNP runway 29,|established R N P runway two niner,
est_rnp11|established RNP runway 11,|established R N P runway one one,
est_vor11|established VOR runway 11,|established V O R runway one one,
short|short final,
conf_land|confirm cleared to land?
passing3|passing three thousand feet,
conf_app|confirm contact Approach?
airborne|airborne,
roger|roger,
wilco|wilco,
affirm|affirm,
negative|negative,
standby|standing by,
copied|copied,
thanks|thank you,
unable|unable,
sorry|sorry,
sayag|say again, please?
sayagf|say again for
correct|correction,
one_min|we need one more minute,
two_min|we need two more minutes,
five_min|we need five more minutes,
rem_clr|still waiting for our clearance.
rem_push|still ready for push-back.
rem_taxi|still waiting for taxi.
rem_dep|still ready for departure.
rem_inst|any instructions for us?
nose|we are nose to nose with traffic, request instructions.
blocked|we are stopped behind traffic,
onstand|on stand,
ret|request return to the stand.
tech|we have a technical problem,
pax|we are waiting for the last passengers,
tug|we are waiting for the push-back truck,
medical|we have a medical case on board,
amb|request ambulance on arrival,
prio|request priority landing,
mayday|mayday, mayday, mayday,
panpan|pan pan, pan pan, pan pan,
engfail|engine failure,
bird|we had a bird strike,
smoke|smoke in the cockpit,
fuel|we are short of fuel,
hydr|hydraulic failure,
fire|request fire service,
reqret|request immediate return,
ws_rep|wind shear on final, plus minus fifteen knots,
turb|moderate turbulence on final,
ba_good|braking action good,
ba_med|braking action medium,
ba_poor|braking action poor,
slot|we have a slot at
early|any chance for an earlier departure?
howlong|how long is the delay?
traf|traffic in sight,
notraf|negative contact, looking out,
cf_rwy|confirm runway in use?
cf_hp|confirm holding point?
cf_sq|confirm squawk?
cf_qnh|confirm QNH?|confirm Q N H?
cf_stand|confirm stand number?
cf_route|confirm taxi route?
un_route|unable that taxi route,
un_exit|unable to vacate there,
un_notready|we are not ready yet,
climb|climb
descend|descend
maintain|maintain
rwyhdg|runway heading,
hdg|heading
left|left
right|right
alt|altitude
fl|flight level
feet|feet,
knots|knots,
degrees|degrees,
minutes|minutes,
spd|speed
minspd|minimum approach speed,
decimal|decimal
hundred|hundred
thousand|thousand
qnh|QNH|Q N H
sq|squawk
ident|ident,
rw29|runway 29,|runway two niner,
rw11|runway 11,|runway one one,
ils|ILS approach,|I L S approach,
expect|expecting
delay|delay,
to_deice50|taxi to de-icing stand 50,|taxi to de-icing stand five zero,
to_deice51|taxi to de-icing stand 51,|taxi to de-icing stand five one,
report|will report
estab|established,
rdy|ready,
hello|hello,
yes|yes,
no|no,
okay|okay,
welcome|you're welcome,
sofar|everything is normal,
ny|happy new year!
weather|the weather is not good,
because|because
wait|we can wait,
cf_to|confirm cleared for take-off?
cf_lu|confirm line up and wait?
cf_us|confirm that was for us?
ngate|we are still at the stand,
npush|we are still pushing back,
ntaxi|we are still taxiing,
nhold|we are still holding short,
ngnd|we are still on the ground,
nair|we are airborne,
onfin|on final,
onrwy|on the runway,
txing|taxiing,
pobon|persons on board,
fuelon|fuel for three hours,
rwys|runway in sight,
five|reading you five,
wclr|standing by for clearance,
ty:B738|Boeing 737-800,|Boeing seven three seven eight hundred,
ty:B38M|Boeing 737 MAX 8,|Boeing seven three seven max eight,
ty:A319|Airbus A319,|Airbus A three one nine,
ty:A320|Airbus A320,|Airbus A three two zero,
ty:A20N|Airbus A320neo,|Airbus A three two zero neo,
ty:A321|Airbus A321,|Airbus A three two one,
ty:A21N|Airbus A321neo,|Airbus A three two one neo,
ty:E75S|Embraer 175,|Embraer one seven five,
ty:E190|Embraer 190,|Embraer one nine zero,
ty:E195|Embraer 195,|Embraer one nine five,
ty:E295|Embraer 195-E2,|Embraer one nine five E two,
ty:CRJ9|CRJ-900,|C R J nine hundred,
ty:AT76|ATR 72,|A T R seven two,
faster|we will do our best,
lookout|looking out for traffic,
crew|we are waiting for the crew,
bags|we are still loading bags,
ready_two|ready in two minutes,
ready_five|ready in five minutes,
number|how do you read?
t_ryr|Ryanair,
t_wzz|Wizz Air,
t_lot|LOT,|Lot,
t_klm|KLM,|K L M,
t_dlh|Lufthansa,
t_sas|Scandinavian,
t_noz|Nordic,
t_fin|Finnair,
t_ice|Iceair,|Ice air,
t_ent|Enter Air,
t_exs|Channex,|Channex,
t_rsx|Red Sea,
t_boe|Boeing,
t_air|Airbus,
t_emb|Embraer,
t_tfc|traffic,
sid:DEXIR3H|DEXIR 3H departure,|Dexir three hotel departure,
sid:IRLUN3H|IRLUN 3H departure,|Irloon three hotel departure,
sid:NIKMI2H|NIKMI 2H departure,|Nikmee two hotel departure,
sid:VAPOS2H|VAPOS 2H departure,|Vappos two hotel departure,
sid:VIZAN2H|VIZAN 2H departure,|Vizzan two hotel departure,
sid:DEXIR3B|DEXIR 3B departure,|Dexir three bravo departure,
sid:IRLUN3B|IRLUN 3B departure,|Irloon three bravo departure,
sid:NIKMI3B|NIKMI 3B departure,|Nikmee three bravo departure,
sid:VAPOS3B|VAPOS 3B departure,|Vappos three bravo departure,
sid:VIZAN2B|VIZAN 2B departure,|Vizzan two bravo departure,
`);
  const LET = 'Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu'.split(' ');
  const DIG = 'zero one two three four five six seven eight niner'.split(' ');
  LET.forEach((w, i) => { const L = String.fromCharCode(65 + i); P['l:' + L] = [L, w + ',']; P['info:' + L] = ['information ' + L + ',', 'information ' + w + ',']; });
  DIG.forEach((w, i) => { P['d:' + i] = ['' + i, w + ',']; P['df:' + i] = ['' + i, w + '.']; });
  for (let i = 1; i <= 7; i++) P['tw:A' + i] = ['A' + i + ',', 'Alfa ' + DIG[i] + ','];
  'B C D E F G H J K L M N R W'.split(' ').forEach(L => { P['tw:' + L] = [L + ',', LET[L.charCodeAt(0) - 65] + ',']; });
  const spell = n => String(n).split('').map(c => DIG[+c]).join(' ');
  '3 4 5 6 7 8 9 10 11 12 13 20 21 22 23 24 25 26 27 28 30 31 32 33 34 35 36 37 38 40 41 42 43 44 45 50 51 60 61 62 80 81'.split(' ').forEach(n => { P['st:' + n] = ['stand ' + n + ',', 'stand ' + spell(n) + ',']; });
  for (let i = 2; i <= 14; i++) P['mi:' + i] = [i + ' miles,', (i < 10 ? DIG[i] : ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen'][i - 10]) + ' miles,'];

  const isDyn = k => /^(cs|csf|rc|ct|to):/.test(k);
  const FL = () => G.FLT;
  // tekst wypowiedzi
  function text(keys) {
    let out = ''; let prevDigit = false;
    keys.forEach((k, i) => {
      let t, digit = false; const last = i === keys.length - 1;
      if (typeof k === 'object') t = k.t;
      else if (k.startsWith('cs:') || k.startsWith('csf:')) t = FL().spoken(k.slice(k.indexOf(':') + 1)) + (last ? '.' : ',');
      else if (k.startsWith('vc:')) t = 'SP-' + k.slice(3) + ',';
      else if (k.startsWith('vs:')) t = 'S-' + k.slice(4) + ',';
      else if (k.startsWith('vt:')) t = k.slice(3) + ',';
      else if (k.startsWith('rc:')) t = 'request clearance to ' + FL().city(k.slice(3)) + ',';
      else if (k.startsWith('ct:')) t = 'cleared to ' + FL().city(k.slice(3)) + ',';
      else if (k.startsWith('d:') || k.startsWith('df:')) { t = P[k][0]; digit = true; }
      else t = P[k] ? P[k][0] : k;
      if (last) t = t.replace(/,$/, '.'); if (last && !/[.?!]$/.test(t)) t += '.';
      out += (out && !(digit && prevDigit) ? ' ' : '') + t; prevDigit = digit;
      if (prevDigit && !last) { const n = keys[i + 1]; if (!(typeof n === 'string' && /^df?:/.test(n)) && !/^(feet|knots|degrees|minutes|hundred|thousand|decimal)$/.test(n)) out += ','; }
    });
    out = out.replace(/\s+([,.?!])/g, '$1').replace(/,,/g, ',').replace(/(\d+),? thousand,? (\d),? hundred,? feet/g, (m, a, b) => a + b + '00 feet').replace(/(\d+),? thousand,? feet/g, '$1000 feet').trim(); return out.charAt(0).toUpperCase() + out.slice(1);
  }
  const digits = (n, fin) => String(n).split('').filter(c => /\d/.test(c)).map((c, i, a) => (fin && i === a.length - 1 ? 'df:' : 'd:') + c);
  const altKeys = ft => { if (ft >= 1000 && ft % 1000 === 0) { const th = ft / 1000; return digits(th).concat('thousand', 'feet'); } if (ft >= 1000 && ft % 100 === 0) return digits(Math.floor(ft / 1000)).concat('thousand', digits((ft % 1000) / 100), 'hundred', 'feet'); return digits(ft).concat('feet'); };
  G.PHR = { P, LET, DIG, text, digits, spell, altKeys, isDyn };
})(typeof globalThis !== 'undefined' ? globalThis : window);
