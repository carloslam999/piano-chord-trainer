'use strict';
/* PianoFlow Learn (beta). Plain script, no framework.
   Parts: chord helpers · sound · input (screen, computer keys, MIDI) · step types · song moments (wait mode) · progress · path. */
const L = window.LEARN, COURSE = L.course;
const $ = id => document.getElementById(id);
const SONG_BY_ID = Object.fromEntries(L.songs.map(s => [s.id, s]));
const LESSONS = COURSE.units.flatMap(u => u.lessons.map(l => Object.assign(l, { unit: u })));
const KB_LO = 48, KB_HI = 72;            // C3 to C5 on screen
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- chords ---------- */
const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], '°': [0, 3, 6], '°7': [0, 3, 6, 9], 'ø7': [0, 3, 6, 10], '+': [0, 4, 8], sus4: [0, 5, 7], sus2: [0, 2, 7] };
function pcOfName(n) { let p = LETTER[n[0]]; for (const a of n.slice(1)) p += a === '♯' || a === '#' ? 1 : a === '♭' || a === 'b' ? -1 : 0; return (p + 12) % 12; }
function parseChord(sym) {
  const m = sym.split('/')[0].match(/^([A-G][♯♭#b]?)(.*)$/);
  const root = pcOfName(m[1]), q = m[2];
  const iv = QUAL[q] || (/^m(?!aj)/.test(q) ? (q.includes('7') ? QUAL.m7 : QUAL.m) : q.includes('7') ? QUAL['7'] : q.includes('°') ? QUAL['°'] : QUAL['']);
  const pcs = iv.map(i => (root + i) % 12);
  return { sym, root, pcs, triad: pcs.slice(0, 3) };
}
function simpleChord(sym) {   // same rule as learn_page.py: G7/B -> G, Am7 -> Am
  const m = sym.split('/')[0].match(/^([A-G][♯♭]?)(.*)$/); if (!m) return sym;
  const [, r, q] = m;
  if (/^m(?!aj)/.test(q)) return r + 'm';
  if (/°|dim|ø/.test(q)) return r + '°';
  if (/\+|aug/.test(q)) return r + '+';
  return r;
}
function voicing(sym, shape) {   // root position from the root's C3 octave
  if (shape) return shape;
  const c = parseChord(sym), base = KB_LO + c.root, iv = c.pcs.map(p => (p - c.root + 12) % 12);
  return iv.map(i => base + i);
}
const toneNames = sym => parseChord(sym).pcs.map(p => NAMES[p]).join(' · ');

/* ---------- sound (same synth as the song pages) ---------- */
let ac = null, master, buses = {};
const waves = {};
const TONES = {
  bright: { w1: m => m < 84 ? 'bright' : 'soft', w2: 'soft', mix: .35, det: 4, atk: .006, cut0: f => Math.min(f * 9 + 1800, 14000), cut1: f => Math.max(f * 2.2, 500), sus: 1, vel: 1 },
  warm:   { w1: () => 'warm', w2: 'felt', mix: .5, det: 6, atk: .012, cut0: f => Math.min(f * 4 + 700, 5000), cut1: f => Math.max(f * 1.6, 450), sus: 1.25, vel: .9 },
};
function initAudio() {
  try { iosAudioUnlock(); } catch (e) {}
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  master = ac.createGain(); master.gain.value = 0.9;
  const rev = ac.createConvolver(); rev.buffer = impulse(2.4);
  const wet = ac.createGain(); wet.gain.value = 0.24;
  master.connect(comp); master.connect(rev); rev.connect(wet); wet.connect(comp); comp.connect(ac.destination);
  for (const [k, v] of [['keys', 1], ['mel', .8], ['bass', .7], ['ui', .5]]) { buses[k] = ac.createGain(); buses[k].gain.value = v; buses[k].connect(master); }
  const amps = [1, .62, .32, .2, .12, .07, .045, .03];
  waves.bright = ac.createPeriodicWave(new Float32Array([0, ...amps]), new Float32Array(amps.length + 1));
  waves.soft = ac.createPeriodicWave(new Float32Array([0, 1, .35, .12, .05]), new Float32Array(5));
  waves.warm = ac.createPeriodicWave(new Float32Array([0, 1, .42, .16, .07, .03, .015]), new Float32Array(7));
  waves.felt = ac.createPeriodicWave(new Float32Array([0, 1, .22, .05, .015]), new Float32Array(5));
}
function impulse(sec) {
  const len = ac.sampleRate * sec, buf = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  return buf;
}
/* Returns a voice with release(); dur is the longest it may ring. */
function playNote(m, when, dur, vel, bus, tone) {
  if (!ac) return null;
  const f = 440 * Math.pow(2, (m - 69) / 12), P = TONES[tone || 'bright'];
  const g = ac.createGain(), rel = ac.createGain(), lp = ac.createBiquadFilter();
  lp.type = 'lowpass'; lp.Q.value = 0.3;
  const o1 = ac.createOscillator(), o2 = ac.createOscillator();
  o1.setPeriodicWave(waves[P.w1(m)]); o2.setPeriodicWave(waves[P.w2]);
  o1.frequency.value = f; o2.frequency.value = f; o2.detune.value = P.det;
  const o2g = ac.createGain(); o2g.gain.value = P.mix;
  o1.connect(lp); o2.connect(o2g); o2g.connect(lp); lp.connect(g); g.connect(rel); rel.connect(buses[bus]);
  const tau = Math.max(0.5, Math.min(3.2, 3.6 - (m - 30) * 0.045)) * P.sus, v = vel * P.vel * (m < 48 ? 1.15 : 1);
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(v, when + P.atk); g.gain.setTargetAtTime(v * 0.0001, when + P.atk, tau);
  lp.frequency.setValueAtTime(P.cut0(f), when); lp.frequency.setTargetAtTime(P.cut1(f), when + 0.01, tau * 0.5);
  const end = when + Math.max(dur, 0.08);
  g.gain.setTargetAtTime(0, end, 0.09);
  o1.start(when); o2.start(when); o1.stop(end + 0.7); o2.stop(end + 0.7);
  return { release(at, tc) { try { rel.gain.setTargetAtTime(0, Math.max(at, ac.currentTime), tc); o1.stop(at + tc * 6); o2.stop(at + tc * 6); } catch (e) {} } };
}
function playChord(notes, vel = .3, dur = 1.6, gap = 0) {
  initAudio(); const t = ac.currentTime + 0.03;
  notes.forEach((m, i) => { playNote(m, t + i * gap, dur, vel, 'keys'); flashKey(m, 'is-play', dur * 700); });
}
function tick(when, accent) { if (ac) playNote(accent ? 96 : 91, when, 0.04, accent ? .09 : .05, 'ui', 'warm'); }

/* ---------- input: one stream from screen keys, computer keys and MIDI ---------- */
const held = new Map();     // midi -> voice
let buf = [];               // recent notes for matching: {m, t}
let listener = null;        // the active step's note handler
let kbBase = 48;
function noteOn(m, vel = .8, src = 'key') {
  initAudio();
  if (held.has(m)) noteOff(m, true);
  held.set(m, { v: playNote(m, ac.currentTime + 0.005, 6, 0.18 + vel * 0.2, 'keys'), t0: ac.currentTime, src });
  keyEl(m)?.classList.add('is-down');
  buf.push({ m, t: performance.now() }); if (buf.length > 24) buf.shift();
  if (listener) listener(m);
}
function noteOff(m, quiet) {
  const h = held.get(m); if (!h) return;
  held.delete(m); keyEl(m)?.classList.remove('is-down');
  const minRing = h.src === 'midi' ? 0 : 0.35;           // taps and clicks ring a little, like a real key
  h.v?.release(Math.max(ac.currentTime, h.t0 + minRing), quiet ? 0.03 : 0.12);
}
function recentPcs(n, ms = 2500) {
  const now = performance.now(), out = [];
  for (let i = buf.length - 1; i >= 0 && out.length < n; i--) {
    if (now - buf[i].t > ms) break;
    const pc = buf[i].m % 12; if (!out.includes(pc)) out.push(pc);
  }
  return out;
}
const heldPcs = () => [...new Set([...held.keys()].map(m => m % 12))];
const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));

/* screen keyboard */
const kb = $('kb'), keys = {};
const BLACK = new Set([1, 3, 6, 8, 10]);
function buildKeyboard() {
  const whites = [];
  for (let m = KB_LO; m <= KB_HI; m++) if (!BLACK.has(m % 12)) whites.push(m);
  kb.style.setProperty('--whites', whites.length);
  for (let m = KB_LO; m <= KB_HI; m++) {
    const el = document.createElement('div'), black = BLACK.has(m % 12);
    el.className = 'lr-key ' + (black ? 'lr-black' : 'lr-white'); el.dataset.m = m;
    if (black) el.style.setProperty('--x', whites.indexOf(m - 1) + 1);
    el.innerHTML = `<span class="lr-name">${NAMES[m % 12]}</span><span class="lr-pc"></span>`;
    if (m % 12 === 0) el.classList.add('lr-c');
    kb.appendChild(el); keys[m] = el;
  }
  const pointers = new Map();
  const keyAt = e => { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.lr-key'); return el && kb.contains(el) ? +el.dataset.m : null; };
  kb.addEventListener('pointerdown', e => { e.preventDefault(); const m = keyAt(e); if (m == null) return; pointers.set(e.pointerId, m); noteOn(m, .7, 'touch'); try { kb.setPointerCapture(e.pointerId); } catch (_) {} });
  kb.addEventListener('pointermove', e => { if (!pointers.has(e.pointerId)) return; const m = keyAt(e), was = pointers.get(e.pointerId); if (m != null && m !== was) { noteOff(was); pointers.set(e.pointerId, m); noteOn(m, .6, 'touch'); } });
  const up = e => { if (!pointers.has(e.pointerId)) return; noteOff(pointers.get(e.pointerId)); pointers.delete(e.pointerId); };
  kb.addEventListener('pointerup', up); kb.addEventListener('pointercancel', up);
  kb.addEventListener('contextmenu', e => e.preventDefault());
  labelComputerKeys();
}
const keyEl = m => keys[m];
function flashKey(m, cls, ms) { const el = keys[m]; if (!el) return; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); }
function glow(notes, cls = 'is-target') {
  kb.querySelectorAll('.' + cls).forEach(el => el.classList.remove(cls));
  for (const m of notes || []) keys[m]?.classList.add(cls);
}

/* computer keys: a row of white keys, the row above for black keys */
const CODES = { KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16 };
const CODE_LABEL = { KeyA: 'A', KeyW: 'W', KeyS: 'S', KeyE: 'E', KeyD: 'D', KeyF: 'F', KeyT: 'T', KeyG: 'G', KeyY: 'Y', KeyH: 'H', KeyU: 'U', KeyJ: 'J', KeyK: 'K', KeyO: 'O', KeyL: 'L', KeyP: 'P', Semicolon: ';' };
const downCodes = new Map();
function labelComputerKeys() {
  for (const el of Object.values(keys)) el.querySelector('.lr-pc').textContent = '';
  for (const [code, off] of Object.entries(CODES)) { const el = keys[kbBase + off]; if (el) el.querySelector('.lr-pc').textContent = CODE_LABEL[code]; }
}
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if ((e.code === 'Enter' || e.code === 'Space') && !$('lesson').hidden) {
    const go = $('actions').querySelector('.lr-btn-go'); if (go) { e.preventDefault(); go.click(); }
    return;
  }
  if (e.code === 'Escape' && !$('lesson').hidden) { leaveLesson(); return; }
  if (e.code === 'KeyZ' || e.code === 'KeyX') { kbBase = Math.max(36, Math.min(60, kbBase + (e.code === 'KeyX' ? 12 : -12))); labelComputerKeys(); return; }
  if (!(e.code in CODES) || e.repeat) return;
  e.preventDefault();
  const m = kbBase + CODES[e.code]; downCodes.set(e.code, m); noteOn(m, .75, 'key');
});
document.addEventListener('keyup', e => { if (downCodes.has(e.code)) { noteOff(downCodes.get(e.code)); downCodes.delete(e.code); } });
window.addEventListener('blur', () => { for (const m of [...held.keys()]) noteOff(m, true); downCodes.clear(); });

/* MIDI keyboards (Chrome, Edge, Opera, Firefox with permission) */
let midiAccess = null;
function connectMidi(quiet) {
  if (!navigator.requestMIDIAccess) { if (!quiet) alert('This browser cannot talk to MIDI keyboards. Try Chrome or Edge.'); return; }
  navigator.requestMIDIAccess().then(acc => {
    midiAccess = acc; save(P.midi = 1);
    const attach = () => { let n = 0; acc.inputs.forEach(inp => { inp.onmidimessage = onMidi; n++; }); updateMidiChip(n); };
    acc.onstatechange = attach; attach();
  }).catch(() => { if (!quiet) alert('MIDI access was not allowed.'); });
}
function onMidi(ev) {
  const [st, d1, d2] = ev.data, cmd = st & 0xf0;
  if (cmd === 0x90 && d2 > 0) noteOn(d1, d2 / 127, 'midi');
  else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) noteOff(d1);
}
function updateMidiChip(n) {
  $('midiChip').hidden = !n; $('midiChip').title = n ? 'MIDI keyboard connected' : '';
  $('midiBtn').textContent = n ? 'connected ✓' : 'connect';
}

/* ---------- progress (this browser only) ---------- */
const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return today(d); };
let P = { v: 1, done: {}, streak: { day: '', count: 0 }, names: false, midi: 0 };
try { const s = JSON.parse(localStorage.getItem('pct-learn') || 'null'); if (s && s.v === 1) P = Object.assign(P, s); } catch (e) {}
function save() { try { localStorage.setItem('pct-learn', JSON.stringify(P)); } catch (e) {} }
const streakNow = () => (P.streak.day === today() || P.streak.day === yesterday()) ? P.streak.count : 0;
function learnedChords(done = P.done) {
  const s = new Set();
  for (const l of LESSONS) if (done[l.id]) for (const c of l.teaches) s.add(simpleChord(c));
  return s;
}
const playableSongs = (learned = learnedChords()) => learned.size ? L.songs.filter(s => s.chords.every(c => learned.has(c))) : [];
const nextLesson = () => LESSONS.find(l => !P.done[l.id]);

/* ---------- little celebrations ---------- */
const PRAISE = ['Nice!', 'That\'s it!', 'Lovely.', 'Spot on!', 'Yes!', 'Beautiful.', 'Nailed it.'];
const praise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];
function burst(fromEl, n = 9) {
  if (reduceMotion) return;
  const r = (fromEl || $('stage')).getBoundingClientRect(), box = $('burst');
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span'); s.textContent = '♪♫★♩'[i % 4];
    s.style.left = (r.left + r.width / 2) + 'px'; s.style.top = (r.top + r.height / 2) + 'px';
    s.style.setProperty('--dx', (Math.cos(i / n * 6.28) * (60 + Math.random() * 60)) + 'px');
    s.style.setProperty('--dy', (Math.sin(i / n * 6.28) * (50 + Math.random() * 40) - 30) + 'px');
    s.style.color = ['var(--sun)', 'var(--cobalt)', 'var(--mint)', 'var(--coral)'][i % 4];
    box.appendChild(s); setTimeout(() => s.remove(), 900);
  }
}

/* ---------- lessons ---------- */
let lesson = null, stepIdx = 0, results = [], combo = 0, cleanup = [];
function startLesson(id) {
  initAudio();
  lesson = LESSONS.find(l => l.id === id); stepIdx = 0; results = []; combo = 0;
  $('home').hidden = true; $('done').hidden = true; $('lesson').hidden = false;
  document.body.classList.add('in-lesson');
  window.scrollTo(0, 0);
  renderStep();
}
function leaveLesson() {
  runCleanup(); lesson = null; listener = null; glow([]); glow([], 'is-alt');
  $('lesson').hidden = true; $('done').hidden = true; $('home').hidden = false;
  document.body.classList.remove('in-lesson');
  renderHome();
}
function runCleanup() { cleanup.forEach(f => f()); cleanup = []; }
function setCombo(n) { combo = n; const el = $('combo'); el.hidden = n < 2; el.textContent = `🔥 ×${n}`; if (n >= 2 && !reduceMotion) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } }
function renderStep() {
  runCleanup(); listener = null; buf = [];
  glow([]); glow([], 'is-alt');
  const st = lesson.steps[stepIdx];
  $('progressFill').style.width = (stepIdx / lesson.steps.length * 100) + '%';
  $('stepTitle').textContent = st.title || ''; $('stepText').textContent = st.text || '';
  $('visual').innerHTML = ''; $('actions').innerHTML = ''; $('feedback').textContent = ''; $('feedback').className = 'lr-feedback';
  $('stage').classList.remove('enter'); void $('stage').offsetWidth; $('stage').classList.add('enter');
  $('lane').hidden = st.t !== 'song';
  STEPS[st.t](st);
}
function stepDone(clean, msg, wait) {
  listener = null;
  if (clean !== null) results.push(!!clean);
  const fb = $('feedback'); fb.textContent = msg || praise(); fb.className = 'lr-feedback good';
  burst($('visual'));
  const go = nextStep;
  if (wait) { $('actions').innerHTML = ''; button('Continue', go, true); }
  else { const t = setTimeout(go, 1000); cleanup.push(() => clearTimeout(t)); }
}
function nextStep() { stepIdx++; if (stepIdx >= lesson.steps.length) finishLesson(); else renderStep(); }
function button(label, fn, primary, parent = $('actions')) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'lr-btn' + (primary ? ' lr-btn-go' : ''); b.textContent = label;
  b.onclick = fn; parent.appendChild(b); return b;
}
function chordCard(sym, showTones = true) {
  const d = document.createElement('div'); d.className = 'lr-card';
  d.innerHTML = `<b>${sym}</b>${showTones ? `<small>${toneNames(sym)}</small>` : '<small>&nbsp;</small>'}`;
  $('visual').appendChild(d); return d;
}
function miss(text) { const fb = $('feedback'); fb.textContent = text; fb.className = 'lr-feedback soft'; }

/* A chord answer checker: counts a miss once per wrong attempt, then lets the learner try again. */
function chordWatcher(sym, onRight, onMiss) {
  const target = parseChord(sym).pcs;
  let failed = false, timer = 0;
  return m => {
    const pc = m % 12;
    clearTimeout(timer); timer = setTimeout(() => { failed = false; }, 1400);
    if (!target.includes(pc)) {
      flashKey(m, 'is-miss', 500);
      if (!failed) { failed = true; onMiss(); }
      buf = []; return;
    }
    if (sameSet(recentPcs(target.length), target)) { buf = []; failed = false; clearTimeout(timer); onRight(); }
  };
}

const STEPS = {
  info(st) {
    if (st.notes) glow(st.notes, 'is-show');
    if (st.alt) glow(st.alt, 'is-alt');
    if (st.play) {
      const hear = () => { playChord(st.notes); if (st.then) { const t = setTimeout(() => { glow(st.then, 'is-show'); playChord(st.then); setTimeout(() => glow(st.notes, 'is-show'), 1400); }, 1300); cleanup.push(() => clearTimeout(t)); } };
      button('▶ Hear it', hear); setTimeout(hear, 350);
    }
    button('Continue', nextStep, true);
  },
  free(st) {
    let n = 0; const meter = document.createElement('div'); meter.className = 'lr-dots';
    meter.innerHTML = '<i></i>'.repeat(st.count); $('visual').appendChild(meter);
    listener = () => { meter.children[n]?.classList.add('on'); if (++n >= st.count) stepDone(null, 'Lovely sound.'); };
  },
  note(st) {
    const pc = pcOfName(st.pc), card = document.createElement('div'); card.className = 'lr-card';
    card.innerHTML = `<b>${st.pc}</b><small>one key</small>`; $('visual').appendChild(card);
    const targets = Object.keys(keys).map(Number).filter(m => m % 12 === pc);
    if (st.hint) glow(targets.slice(0, 1));
    let misses = 0, failed = false;
    listener = m => {
      if (m % 12 === pc) { flashKey(m, 'is-good', 600); stepDone(misses === 0); return; }
      flashKey(m, 'is-miss', 500);
      if (!failed) { misses++; failed = true; setTimeout(() => { failed = false; }, 900); }
      miss(misses >= 2 ? `Look for the glowing key.` : `That was ${NAMES[m % 12]}. Try again.`);
      if (misses >= 2) glow(targets);
    };
  },
  meet(st) { chordStep(st, true); },
  find(st) { chordStep(st, false); },
  ear(st) {
    const v = voicing(st.answer), card = document.createElement('div'); card.className = 'lr-card lr-ear';
    card.innerHTML = '<b>?</b><small>listen</small>'; $('visual').appendChild(card);
    const hear = () => playChord(v, .3, 1.6, 0.02);
    const choices = document.createElement('div'); choices.className = 'lr-choices'; $('visual').appendChild(choices);
    let misses = 0;
    for (const c of st.choices) {
      const b = button(c, () => {
        if (c === st.answer) { b.classList.add('right'); card.innerHTML = `<b>${c}</b><small>${toneNames(c)}</small>`; glow(v, 'is-show'); stepDone(misses === 0); choices.querySelectorAll('button').forEach(x => x.disabled = true); }
        else { misses++; b.classList.add('wrong'); b.disabled = true; playChord(voicing(c), .26, 1.2); miss(`That one is ${c}. Listen again and compare.`); setCombo(0); }
      }, false, choices);
      b.classList.add('lr-choice');
    }
    button('▶ Play again', hear);
    const t = setTimeout(hear, 400); cleanup.push(() => clearTimeout(t));
  },
  switch(st) {
    const strip = document.createElement('div'); strip.className = 'lr-strip';
    strip.innerHTML = st.seq.map(c => `<span>${c}</span>`).join(''); $('visual').appendChild(strip);
    let i = 0, misses = 0, here = 0;
    const metro = metronome(76); cleanup.push(metro);
    const arm = () => {
      [...strip.children].forEach((el, j) => el.className = j < i ? 'ok' : j === i ? 'now' : '');
      here = 0; glow([]);
      listener = chordWatcher(st.seq[i], () => {
        voicing(st.seq[i]).forEach(m => flashKey(m, 'is-good', 400));
        setCombo(combo + 1); i++;
        if (i >= st.seq.length) { [...strip.children].forEach(el => el.className = 'ok'); stepDone(misses === 0, combo >= 4 ? `${combo} in a row!` : praise()); }
        else arm();
      }, () => {
        misses++; here++; setCombo(0);
        miss(here >= 2 ? `Here's ${st.seq[i]}: ${toneNames(st.seq[i])}.` : `Not quite. ${st.seq[i]} is ${toneNames(st.seq[i])}.`);
        if (here >= 2) glow(voicing(st.seq[i]));
      });
    };
    arm();
  },
  song(st) { songStep(st); },
};
function chordStep(st, isMeet) {
  const v = voicing(st.chord, st.shape);
  chordCard(st.chord, isMeet || true);
  if (isMeet) glow(v);
  let misses = 0;
  button('▶ Hear it', () => playChord(v, .3, 1.6));
  if (!isMeet) button('Show me', () => { glow(v); misses = Math.max(misses, 1); });
  if (isMeet) { const t = setTimeout(() => playChord(v, .26, 1.4), 350); cleanup.push(() => clearTimeout(t)); }
  listener = chordWatcher(st.chord, () => {
    v.forEach(m => flashKey(m, 'is-good', 600)); setCombo(misses ? 0 : combo + 1);
    stepDone(misses === 0);
  }, () => {
    misses++; setCombo(0);
    miss(misses >= 2 ? `Here's a hint: play the glowing keys.` : `Not quite. ${st.chord} is ${toneNames(st.chord)}.`);
    if (misses >= 2) glow(v);
  });
}
function metronome(bpm) {
  initAudio(); let next = ac.currentTime + 0.1, n = 0;
  const id = setInterval(() => { while (next < ac.currentTime + 0.2) { tick(next, n % 4 === 0); next += 60 / bpm; n++; } }, 50);
  return () => clearInterval(id);
}

/* ---------- song moments: the melody plays, you play the chords, and the music waits for you ---------- */
const lane = $('lane');
function songStep(st) {
  const S = SONG_BY_ID[st.song];
  const bars = S.bars.filter(b => b[0] >= st.from && b[0] <= st.to);
  const t0 = bars[0][1], t1 = bars[bars.length - 1][1] + bars[bars.length - 1][2];
  const beat = S.bl, ups = Math.max(70, Math.min(170, S.tempo * 0.85)) / 60;   // time units per second
  const hits = [];
  for (const [n, start, , chords] of bars) chords.forEach(([sym, off, len], j) => {
    const prev = hits[hits.length - 1];
    if (j > 0 && prev && prev.sym === sym) { prev.len += len; return; }   // same chord later in the bar: keep holding
    const c = parseChord(sym);
    hits.push({ t: start + off, len, sym, name: sym.split('/')[0], need: c.triad, ok: c.pcs, v: voicing(sym), done: false, onTime: false, bar: n });
  });
  const notes = S.rh.filter(n => n[0] >= t0 - 1e-6 && n[0] < t1 - 1e-6);
  const tops = notes.map(n => Math.max(...n[2])).sort((a, b) => a - b), mid = tops[Math.floor(tops.length / 2)] || 60;
  let shift = 0; while (mid + shift > 69) shift -= 12; while (mid + shift < 52) shift += 12;   // for drawing only; the sound stays where it is
  const head = document.createElement('div'); head.className = 'lr-songhead';
  head.innerHTML = `<span class="lr-songtitle">♪ ${S.title}</span><span id="songCount">0 / ${hits.length}</span>`;
  $('visual').appendChild(head);
  const card = chordCard(hits[0].name, true); card.classList.add('lr-small');
  let t = t0 - beat * (S.beats || 4), hi = 0, ni = 0, holding = false, holdStart = 0, last = performance.now(), raf = 0, nextTick = t, running = false, finished = false;
  const ctx = lane.getContext('2d');
  const countEl = () => $('songCount');
  function sizeLane() { const r = lane.getBoundingClientRect(), dpr = devicePixelRatio || 1; lane.width = r.width * dpr; lane.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  sizeLane(); addEventListener('resize', sizeLane); cleanup.push(() => removeEventListener('resize', sizeLane));
  const keyX = m => { const el = keys[m]; if (!el) return null; const kr = kb.getBoundingClientRect(), r = el.getBoundingClientRect(); return [r.left - kr.left, r.width]; };
  function hitNow(h) {
    h.done = true; h.onTime = !holding || performance.now() - holdStart < 400;
    hi++; countEl().textContent = `${hits.filter(x => x.done).length} / ${hits.length}`;
    if (ac) playNote(36 + parseChord(h.sym).root, ac.currentTime + 0.01, Math.min(h.len / ups, 2.5), .26, 'bass', 'warm');
    h.v.forEach(m => flashKey(m, 'is-good', 350));
    if (h.onTime) { setCombo(combo + 1); if (combo % 4 === 0) burst(lane, 6); }
    holding = false; last = performance.now();
    const nx = hits[hi]; card.innerHTML = nx ? `<b>${nx.name}</b><small>next · ${toneNames(nx.sym)}</small>` : '<b>♪</b><small>listen to the end</small>';
    glow(nx ? nx.v : []);
  }
  const pending = () => hits[hi];
  const inWindow = h => h && t >= h.t - beat * 1.5;
  listener = m => {
    const h = pending(); if (!h || !running) return;
    if (!h.ok.includes(m % 12)) { flashKey(m, 'is-miss', 400); return; }
    if (!inWindow(h)) return;
    const got = recentPcs(h.ok.length, 1800).filter(p => h.ok.includes(p));
    if (h.need.every(p => got.includes(p)) || h.need.every(p => heldPcs().includes(p))) { buf = []; hitNow(h); }
  };
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const h = pending();
    if (running && !holding) {
      t += dt * ups;
      if (h && !h.done && inWindow(h) && h.need.every(p => heldPcs().includes(p)) && hits[hi - 1]?.sym === h.sym) hitNow(h);   // still holding the same chord
      else if (h && t >= h.t) { t = h.t; holding = true; holdStart = performance.now(); setCombo(0); }
    }
    const limit = pending() ? pending().t : Infinity;
    if (ac && running) {
      while (nextTick < t0 && nextTick < t + 0.12 * ups) { tick(ac.currentTime + Math.max(0, (nextTick - t) / ups), Math.abs((nextTick - t0) % (beat * (S.beats || 4))) < 1e-6); nextTick += beat; }
      while (ni < notes.length && notes[ni][0] < Math.min(t + 0.12 * ups, limit - 1e-6)) {
        const n = notes[ni++], when = ac.currentTime + Math.max(0, (n[0] - t) / ups);
        for (const m of n[2]) playNote(m, when, n[1] / ups, .2, 'mel', 'warm');
      }
    }
    draw();
    if (running && !pending() && t >= t1 - 1e-6 && !finished) { finished = true; finish(); return; }
    raf = requestAnimationFrame(frame);
  }
  function draw() {
    const W = lane.width / (devicePixelRatio || 1), H = lane.height / (devicePixelRatio || 1), ppu = H / (beat * (S.beats || 4) * 1.6), line = H - 6;
    ctx.clearRect(0, 0, W, H);
    const css = getComputedStyle(document.documentElement), col = n => css.getPropertyValue(n).trim();
    ctx.strokeStyle = col('--grid'); ctx.lineWidth = 1;
    for (let bt = Math.ceil(t / beat) * beat; (bt - t) * ppu < H; bt += beat) { const y = line - (bt - t) * ppu; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    for (const n of notes) {   // the tune, as thin gold ticks
      const y = line - (n[0] - t) * ppu; if (y < -40 || y - n[1] * ppu > H) continue;
      for (const m of n[2]) { const k = keyX(m + shift); if (!k) continue; ctx.fillStyle = col('--melody'); ctx.globalAlpha = .55; ctx.fillRect(k[0] + k[1] * .3, y - n[1] * ppu + 2, k[1] * .4, Math.max(3, n[1] * ppu - 4)); }
    }
    ctx.globalAlpha = 1;
    for (const h of hits) {
      const y = line - (h.t - t) * ppu, hh = Math.max(14, h.len * ppu - 4); if (y < -10 || y - hh > H) continue;
      const xs = h.v.map(keyX).filter(Boolean); if (!xs.length) continue;
      const x0 = Math.min(...xs.map(k => k[0])), x1 = Math.max(...xs.map(k => k[0] + k[1]));
      ctx.fillStyle = h.done ? col('--mint') : col('--roll-chord'); ctx.globalAlpha = h.done ? .5 : .95;
      roundRect(ctx, x0 + 2, y - hh, x1 - x0 - 4, hh, 8); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff'; ctx.font = '700 15px "Bricolage Grotesque", system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(h.name, (x0 + x1) / 2, y - Math.min(hh, 30) / 2 + 5);
    }
    ctx.fillStyle = col('--sun'); ctx.fillRect(0, line, W, 4);
    const msg = holding ? `Waiting for ${pending().name}… take your time` : !running ? 'Press Start, then play each chord as it lands' : '';
    if (msg) {
      ctx.font = '700 14px "Instrument Sans", system-ui, sans-serif'; ctx.textAlign = 'center';
      const w = Math.min(W - 16, ctx.measureText(msg).width + 28), y = H * .42;
      ctx.fillStyle = 'rgba(0,0,0,.6)'; roundRect(ctx, (W - w) / 2, y - 17, w, 30, 15); ctx.fill();
      ctx.fillStyle = holding ? col('--sun') : '#fff'; ctx.fillText(msg, W / 2, y + 3);
    }
  }
  function finish() {
    const on = hits.filter(h => h.onTime).length;
    listener = null; glow([]);
    stepDone(on / hits.length >= 0.7, `${on} of ${hits.length} chords right on time. ${on === hits.length ? 'Perfect flow!' : 'Lovely playing.'}`, true);
    if (S.file) { const a = document.createElement('a'); a.className = 'lr-btn'; a.href = S.file; a.textContent = 'Open the full song →'; $('actions').prepend(a); }
  }
  window.__learn.song = { get t() { return t; }, get holding() { return holding; }, get hi() { return hi; }, hits };
  const startBtn = button('Start', () => { initAudio(); startBtn.remove(); running = true; last = performance.now(); nextTick = t; glow(hits[0].v); }, true);
  glow(hits[0].v);
  raf = requestAnimationFrame(frame);
  cleanup.push(() => { cancelAnimationFrame(raf); running = false; });
}
function roundRect(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

/* ---------- end of a lesson ---------- */
function finishLesson() {
  runCleanup(); listener = null; glow([]);
  const checked = results.length, clean = results.filter(Boolean).length;
  const ratio = checked ? clean / checked : 1, stars = ratio >= .9 ? 3 : ratio >= .6 ? 2 : 1;
  const before = new Set(playableSongs().map(s => s.id));
  P.done[lesson.id] = Math.max(P.done[lesson.id] || 0, stars);
  if (P.streak.day !== today()) P.streak = { day: today(), count: streakNow() + 1 };
  save();
  const fresh = playableSongs().filter(s => !before.has(s.id));
  $('lesson').hidden = true; $('done').hidden = false;
  $('doneStars').innerHTML = [1, 2, 3].map(i => `<span class="${i <= stars ? 'on' : ''}" style="--i:${i}">★</span>`).join('');
  $('doneStars').setAttribute('aria-label', `${stars} of 3 stars`);
  $('doneTitle').textContent = stars === 3 ? 'Flawless!' : stars === 2 ? 'Lesson complete!' : 'You did it!';
  $('doneText').textContent = (checked ? `${clean} of ${checked} on the first try. ` : '') + `🔥 ${streakNow()} day streak.`;
  $('doneUnlock').innerHTML = fresh.length ? `<p><b>New song${fresh.length > 1 ? 's' : ''} unlocked</b></p>` + fresh.map(s => `<a class="lr-song" href="${s.file}">♪ ${s.title}</a>`).join('') : '';
  const nx = nextLesson();
  $('nextBtn').hidden = !nx; if (nx) { $('nextBtn').textContent = `Next: ${nx.title}`; $('nextBtn').onclick = () => startLesson(nx.id); }
  burst($('doneStars'), 14);
  document.body.classList.remove('in-lesson');
}
$('homeBtn').onclick = leaveLesson;
$('closeBtn').onclick = leaveLesson;

/* ---------- the path ---------- */
function renderHome() {
  const nx = nextLesson(), stars = Object.values(P.done).reduce((a, b) => a + b, 0);
  $('streakN').textContent = streakNow(); $('starN').textContent = stars;
  const go = $('continueBtn');
  go.textContent = !Object.keys(P.done).length ? 'Start your first lesson' : nx ? `Continue: ${nx.title}` : 'Practise again';
  go.onclick = () => startLesson((nx || LESSONS[LESSONS.length - 1]).id);
  const songs = playableSongs();
  $('unlocked').innerHTML = songs.length
    ? `<p class="lr-unlocked-h">You can play <b>${songs.length} song${songs.length > 1 ? 's' : ''}</b> now</p>` + songs.slice(0, 8).map(s => `<a class="lr-song" href="${s.file}">♪ ${s.title}</a>`).join('') + (songs.length > 8 ? `<span class="lr-more-songs">and ${songs.length - 8} more</span>` : '')
    : `<p class="lr-unlocked-h">Songs you can play show up here.</p><p class="lr-small-print">Finish <b>The C chord</b> to unlock your first one.</p>`;
  const path = $('path'); path.innerHTML = '';
  COURSE.units.forEach((u, ui) => {
    const li = document.createElement('li'); li.className = `lr-unit c-${u.color}`;
    li.innerHTML = `<div class="lr-unit-h"><span class="lr-emoji">${u.emoji}</span><div><small>Unit ${ui + 1}</small><h3>${u.title}</h3></div></div><div class="lr-nodes"></div>`;
    u.lessons.forEach((l, j) => {
      const b = document.createElement('button'); b.type = 'button';
      const s = P.done[l.id] || 0, isNext = nx && nx.id === l.id;
      b.className = 'lr-node' + (s ? ' done' : '') + (isNext ? ' next' : '');
      b.style.setProperty('--j', j);
      b.innerHTML = `<span class="lr-node-dot">${s ? '★'.repeat(s) + '<i>' + '★'.repeat(3 - s) + '</i>' : isNext ? '▶' : j + 1}</span><span class="lr-node-t">${l.title}${l.teaches.length ? `<small>${l.teaches.join(' · ')}</small>` : ''}</span>`;
      b.onclick = () => startLesson(l.id);
      li.querySelector('.lr-nodes').appendChild(b);
    });
    path.appendChild(li);
  });
  for (const s of COURSE.soon) {
    const li = document.createElement('li'); li.className = 'lr-unit soon';
    li.innerHTML = `<div class="lr-unit-h"><span class="lr-emoji">${s.emoji}</span><div><small>Coming soon</small><h3>${s.title}</h3></div></div><p class="lr-soon">${s.chords}. Unlocks ${s.songs}.</p>`;
    path.appendChild(li);
  }
}

/* ---------- header bits ---------- */
{ const btn = $('themeBtn'), sync = () => { const dark = document.documentElement.dataset.theme === 'dark'; btn.textContent = dark ? '☀ Light' : '☾ Dark'; btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'); };
  btn.onclick = () => { const dark = document.documentElement.dataset.theme !== 'dark'; if (dark) document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme;
    try { localStorage.setItem('pct-theme', dark ? 'dark' : 'light'); } catch (e) {} sync(); };
  sync(); }
{ const more = $('moreBtn'), menu = $('moreMenu');
  more.onclick = e => { e.stopPropagation(); menu.hidden = !menu.hidden; more.setAttribute('aria-expanded', String(!menu.hidden)); };
  document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target)) { menu.hidden = true; more.setAttribute('aria-expanded', 'false'); } });
  $('fbLink').href = L.feedback;
  $('optNames').checked = !!P.names; document.body.classList.toggle('show-names', !!P.names);
  $('optNames').onchange = e => { P.names = e.target.checked; document.body.classList.toggle('show-names', P.names); save(); };
  $('resetBtn').onclick = () => { if (confirm('Clear your stars, streak and finished lessons in this browser?')) { P = { v: 1, done: {}, streak: { day: '', count: 0 }, names: P.names, midi: P.midi }; save(); menu.hidden = true; renderHome(); } };
}
$('midiBtn').onclick = () => connectMidi(false);
if (!navigator.requestMIDIAccess) $('midiBtn').outerHTML = '<span>connect (not in this browser)</span>';
else if (P.midi) connectMidi(true);
if (matchMedia('(hover: hover) and (pointer: fine)').matches) document.body.classList.add('has-keys');

buildKeyboard();
renderHome();
window.__learn = { noteOn, noteOff, startLesson, get state() { return { lesson: lesson?.id, stepIdx, results: [...results], combo }; }, P: () => P };
