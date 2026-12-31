/* Mikrofon kontrolera: przycisk nadawania (PTT). Kolejność: dyktowanie Claude -> rozpoznawanie mowy przeglądarki -> samo pole tekstowe. */
(function (G) {
  'use strict';
  const SP = { kind: null, d: null, on: false, lang: 'en', state: '', onPartial: null, onText: null, onState: null };
  const set = (s, t) => { SP.state = s; if (SP.onState) SP.onState(s, t); };
  const SR = G.SpeechRecognition || G.webkitSpeechRecognition;
  const code = () => SP.lang === 'pl' ? 'pl-PL' : 'en-GB';
  SP.init = async function (use) {
    SP.kind = null; set('check'); let done = false; const fall = () => { if (done) return; done = true; if (SR) { SP.kind = 'sr'; set('ready'); } else set('none'); }; const tm = setTimeout(fall, 6000);
    try { const d = use && await use('dictation'); clearTimeout(tm); if (!d) fall(); if (d) { done = true; SP.d = d; if (!SP.on) { SP.kind = 'claude'; set('ready'); } d.onPartial(({ text }) => { if (SP.on && SP.kind === 'claude') { SP.part = text; if (SP.onPartial) SP.onPartial(join(SP.fin, text)); } }); d.onFinal(({ text }) => { if (SP.live) { SP.fin = join(SP.fin, text); SP.part = ''; if (SP.onPartial) SP.onPartial(SP.fin); } }); d.onState(({ state, reason }) => { if (SP.kind !== 'claude') return; if (reason === 'not_granted') { SP.live = false; fail(reason); } else if (state === 'idle' && SP.on && reason && reason !== 'stopped') SP.end(); }); } } catch (e) { fall(); }
  };
  const join = (a, b) => ((a || '') + ' ' + (b || '')).replace(/\s+/g, ' ').trim();
  /* Android powtarza w kolejnych wynikach cały wcześniejszy tekst: zostaje tylko najdłuższa wersja */
  function tidy(l) { const o = []; for (const x of l) { const t = x.trim(), p = o[o.length - 1]; if (!t) continue; if (p && t.toLowerCase().startsWith(p.toLowerCase())) o[o.length - 1] = t; else o.push(t); } return o.join(' '); }
  /* po odmowie przy samym dotknięciu można spróbować raz jeszcze ze zwykłego stuknięcia */
  SP.again = () => { if (!SR || SP.kind || SP.state !== 'denied') return false; SP.kind = 'sr'; return true; };
  function fail(r) { const c = typeof r === 'string' ? r : (r && (r.code || r.error || r.name)) || ''; if (SP.kind === 'claude' && SR && !/not_granted|dismissed/.test(c)) { SP.kind = 'sr'; set('ready'); return; } SP.on = false; if (/not_granted|not-allowed|NotAllowed|service-not-allowed/.test(c)) { SP.kind = null; set('denied'); } else if (/no-speech|aborted|dismissed/.test(c)) set('ready'); else if (/network/.test(c)) set('error', 'Rozpoznawanie mowy nie ma połączenia z siecią.'); else set('error', 'Mikrofon nie odpowiada (' + (c || 'błąd') + ').'); }
  SP.begin = function () {
    if (SP.on || !SP.kind) return false; SP.on = true; SP.live = true; SP.fin = ''; SP.part = ''; SP.alts = null; set('listen');
    if (SP.kind === 'claude') { try { const r = SP.d.start({ language: code() }); if (r && r.catch) r.catch(e => { SP.live = false; fail(e); }); } catch (e) { SP.live = false; fail(e); return false; } return true; }
    try { const r = SP.r = new SR(); r.lang = code(); r.interimResults = true; r.continuous = true; r.maxAlternatives = 4; let seg = [], base = ''; r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) seg[i] = Array.from(e.results[i]).map(a => a.transcript); const alt = k => join(base, tidy(seg.map(s => s && (s[k] || s[0]) || ''))); SP.fin = alt(0); SP.alts = [0, 1, 2, 3].map(alt); if (SP.onPartial) SP.onPartial(SP.fin); }; r.onerror = e => { SP.err = e.error; if (e.error !== 'no-speech' && e.error !== 'aborted') { SP.live = false; fail(e.error); } }; r.onend = () => { r.done = true; if (r.fin) r.fin(); else if (SP.on && SP.live) { base = SP.fin; seg = []; try { r.done = false; r.start(); } catch (e) { r.done = true; } } }; r.start(); } catch (e) { SP.live = false; fail(e); return false; } return true;
  };
  SP.end = async function () {
    if (!SP.on) return; SP.on = false; set('wait');
    if (SP.kind === 'claude') { try { await Promise.race([SP.d.stop(), new Promise(r => setTimeout(r, 6000))]); } catch (e) {} SP.live = false; const t = join(SP.fin, SP.part); set('ready'); if (SP.onText) SP.onText(t, [t]); return; }
    const r = SP.r; if (r) { await new Promise(res => { let ok = false; const f = () => { if (!ok) { ok = true; res(); } }; if (r.done) return f(); r.fin = f; try { r.stop(); } catch (e) { f(); } setTimeout(f, 3500); }); } SP.live = false; if (SP.kind) set('ready'); const t = SP.fin; if (SP.onText) SP.onText(t, SP.alts && SP.alts.length ? SP.alts : [t]);
  };
  SP.cancel = function () { if (!SP.on) return; SP.on = false; SP.live = false; try { if (SP.kind === 'claude') SP.d.stop(); else if (SP.r) SP.r.abort(); } catch (e) {} set('ready'); };
  G.SP = SP;
})(window);
