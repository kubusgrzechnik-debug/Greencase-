/* Mikrofon kontrolera: przycisk nadawania (PTT).
   Kolejność: dyktowanie Claude (w artefakcie) -> własne rozpoznawanie radiowe z listen.js -> rozpoznawanie mowy przeglądarki -> samo pole tekstowe. */
(function (G) {
  'use strict';
  const SP = { kind: null, d: null, on: false, lang: 'en', auto: null, state: '', onPartial: null, onText: null, onState: null, judge: null };
  const set = (s, t) => { SP.state = s; if (SP.onState) SP.onState(s, t); };
  const SR = G.SpeechRecognition || G.webkitSpeechRecognition, E = G.LISTEN, touch = G.matchMedia && matchMedia('(pointer:coarse)').matches;
  const code = () => (SP.auto || SP.lang) === 'pl' ? 'pl-PL' : 'en-GB';
  SP.init = async function (use) {
    SP.kind = null; set('check'); let done = false; const fall = () => { if (done) return; done = true; if (SR) { SP.kind = 'sr'; set('ready'); } else if (!(E && E.can())) set('none'); ear(); }; const tm = setTimeout(fall, 6000);
    try { const d = use && await use('dictation'); clearTimeout(tm); if (!d) fall(); if (d) { done = true; SP.d = d; if (!SP.on) { SP.kind = 'claude'; set('ready'); } d.onPartial(({ text }) => { if (SP.on && SP.kind === 'claude') { SP.part = text; if (SP.onPartial) SP.onPartial(join(SP.fin, text)); } }); d.onFinal(({ text }) => { if (SP.live) { SP.fin = join(SP.fin, text); SP.part = ''; if (SP.onPartial) SP.onPartial(SP.fin); } }); d.onState(({ state, reason }) => { if (SP.kind !== 'claude') return; if (reason === 'not_granted') { SP.live = false; fail(reason); } else if (state === 'idle' && SP.on && reason && reason !== 'stopped') SP.end(); }); } } catch (e) { fall(); }
  };
  /* rozpoznawanie radiowe pobiera się w tle; dopóki nie jest gotowe, działa rozpoznawanie przeglądarki */
  function ear() { if (!E || !E.can()) return; E.main = SP.lang; E.langs = [SP.lang]; E.load(SP.lang).then(ok => { if (ok) { if (!SP.on && SP.state !== 'denied') { SP.kind = 'ear'; set('ready'); } else SP.next = 'ear'; } else if (!SP.kind) set('none'); }); if (!SP.kind) set('load'); }
  SP.useEar = () => { if (E && E.can() && E.ready(SP.lang) && !SP.on && SP.kind !== 'claude' && SP.state !== 'denied') { SP.kind = 'ear'; return true; } return false; };
  SP.setLang = l => { SP.lang = l; if (SP.kind === 'claude' || !E || !E.can()) return; if (E.ready(l)) SP.useEar(); else { if (SR) SP.kind = 'sr'; ear(); } };
  /* otwarcie mikrofonu po kliknięciu, żeby pierwsze polecenie nie przepadło */
  SP.warm = () => { if (SP.kind === 'claude' || !E || !E.can() || E.fails > 1) return Promise.resolve(false); return E.open().then(() => true).catch(e => { if (/NotAllowed|Security/.test(e && e.name)) { SP.kind = null; set('denied'); } else if (SP.kind === 'ear') SP.kind = SR ? 'sr' : null; return false; }); };
  const join = (a, b) => ((a || '') + ' ' + (b || '')).replace(/\s+/g, ' ').trim();
  /* Android powtarza w kolejnych wynikach cały wcześniejszy tekst: zostaje tylko najdłuższa wersja */
  function tidy(l) { const o = []; for (const x of l) { const t = x.trim(), p = o[o.length - 1]; if (!t) continue; if (p && t.toLowerCase().startsWith(p.toLowerCase())) o[o.length - 1] = t; else o.push(t); } return o.join(' '); }
  /* po odmowie przy samym dotknięciu można spróbować raz jeszcze ze zwykłego stuknięcia */
  SP.again = () => { if (!SR || SP.kind || SP.state !== 'denied') return false; SP.kind = 'sr'; return true; };
  function fail(r) { const c = typeof r === 'string' ? r : (r && (r.code || r.error || r.name)) || ''; if (SP.kind === 'claude' && SR && !/not_granted|dismissed/.test(c)) { SP.kind = 'sr'; set('ready'); return; } SP.on = false; if (/not_granted|not-allowed|NotAllowed|service-not-allowed/.test(c)) { SP.kind = null; set('denied'); } else if (/no-speech|aborted|dismissed/.test(c)) set('ready'); else if (/network/.test(c)) set('error', 'Rozpoznawanie mowy nie ma połączenia z siecią.'); else set('error', 'Mikrofon nie odpowiada (' + (c || 'błąd') + ').'); }
  /* rozpoznawanie przeglądarki; quiet = tylko druga opinia obok rozpoznawania radiowego */
  function srStart(quiet) {
    const o = { fin: '', alts: null, done: false, fin2: null }; const r = o.r = new SR(); r.lang = code(); r.interimResults = !quiet; r.continuous = true; r.maxAlternatives = 4; let seg = [], base = ''; r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) seg[i] = Array.from(e.results[i]).map(a => a.transcript); const alt = k => join(base, tidy(seg.map(s => s && (s[k] || s[0]) || ''))); o.fin = alt(0); o.alts = [0, 1, 2, 3].map(alt); if (!quiet) { SP.fin = o.fin; SP.alts = o.alts; if (SP.onPartial) SP.onPartial(o.fin); } }; r.onerror = e => { if (!quiet && e.error !== 'no-speech' && e.error !== 'aborted') { SP.live = false; fail(e.error); } }; r.onend = () => { o.done = true; if (o.fin2) o.fin2(); else if (SP.on && SP.live) { base = o.fin; seg = []; try { o.done = false; r.start(); } catch (e) { o.done = true; } } }; r.start(); return o;
  }
  const srStop = (o, ms) => new Promise(res => { let ok = false; const f = () => { if (!ok) { ok = true; res(); } }; if (o.done) return f(); o.fin2 = f; try { o.r.stop(); } catch (e) { f(); } setTimeout(f, ms); });
  SP.begin = function () {
    if (SP.on) return false; if (SP.next && !SP.on) { SP.kind = SP.next; SP.next = null; } if (!SP.kind) return false; SP.on = true; SP.live = true; SP.fin = ''; SP.part = ''; SP.alts = null; SP.mode = SP.kind; SP.o2 = null;
    if (SP.kind === 'claude') { set('listen'); try { const r = SP.d.start({ language: code() }); if (r && r.catch) r.catch(e => { SP.live = false; fail(e); }); } catch (e) { SP.live = false; fail(e); return false; } return true; }
    if (SP.kind === 'ear') {
      if (SP.auto === 'pl' && !E.ready('pl') && SR) SP.mode = 'sr'; else {
        const go = () => { if (!SP.on) return; if (!E.begin(t => { if (SP.on && SP.onPartial) SP.onPartial(t); })) { SP.on = false; SP.live = false; if (SR) { SP.kind = 'sr'; set('ready'); } else set('error', 'Mikrofon nie odpowiada.'); return; } set('listen'); if (SR && !touch && SP.second !== false) try { SP.o2 = srStart(true); } catch (e) { SP.o2 = null; } };
        if (E.mic && E.mic.ok) { go(); return SP.on; } set('open'); SP.warm().then(ok => { if (ok) go(); else if (SP.on) { SP.on = false; SP.live = false; if (SP.kind) set('ready'); } }); return true;
      }
    }
    set('listen'); try { SP.o = srStart(false); } catch (e) { SP.live = false; fail(e); return false; } return true;
  };
  SP.end = async function () {
    if (!SP.on) return; SP.on = false; if (SP.state === 'open') { SP.live = false; set('ready'); return; } set('wait'); const give = (t, l) => { SP.live = false; if (SP.kind) set('ready'); if (SP.onText) SP.onText(t, l && l.length ? l : [t]); };
    if (SP.mode === 'claude') { try { await Promise.race([SP.d.stop(), new Promise(r => setTimeout(r, 6000))]); } catch (e) {} const t = join(SP.fin, SP.part); return give(t, [t]); }
    if (SP.mode === 'ear') {
      const o2 = SP.o2; if (o2) { SP.live = false; try { o2.r.stop(); } catch (e) {} } let l = []; try { l = await E.end(SP.judge); } catch (e) {} const b = l[0], good = b && b.text && b.conf > .55 && (!SP.judge || SP.judge(b.text, b.lang) >= .8); const T = l.map(x => x.text).filter(Boolean); SP.last = l;
      if (!good && o2) { await srStop(o2, 1500); if (o2.alts) T.push(...o2.alts.filter(Boolean)); } else if (o2) try { o2.r.abort(); } catch (e) {} return give(T[0] || '', good ? [T[0]] : T);
    }
    const o = SP.o; if (o) await srStop(o, 3500); give(SP.fin, SP.alts);
  };
  SP.cancel = function () { if (!SP.on) return; SP.on = false; SP.live = false; try { if (SP.mode === 'claude') SP.d.stop(); else if (SP.mode === 'ear') { E.cancel(); if (SP.o2) SP.o2.r.abort(); } else if (SP.o) SP.o.r.abort(); } catch (e) {} set('ready'); };
  G.SP = SP;
})(window);
