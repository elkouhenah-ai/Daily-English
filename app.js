/* Daily English by AEK — application (PWA, sans dépendance) */
(function () {
'use strict';
const UNITS = window.DE_UNITS, LEVELS = window.DE_LEVELS, PLACE = window.DE_PLACEMENT;
const UMAP = {}; UNITS.forEach(u => UMAP[u.id] = u);
const LESSONS = ['Vocabulaire', 'Grammaire', 'Situation', 'Dictée & oral'];
const SKILLS = { vocab: 'Vocabulaire', grammar: 'Grammaire', listening: 'Compréhension orale', reading: 'Compréhension écrite', writing: 'Écriture & dictée', speaking: 'Expression orale' };
const GOALS = [[15, 'Léger', '≈ 5 min'], [30, 'Régulier', '≈ 10 min'], [50, 'Sérieux', '≈ 15 min'], [80, 'Intensif', '≈ 25 min']];
const DAY = 864e5, IV = [0, 1, 3, 7, 16, 35, 90], KEY = 'daily-english-v1', VERSION = '1.2';
const $app = document.getElementById('app');

/* ---------- utilitaires ---------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const dkey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const startOfDay = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const ICON = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
  slow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="13" r="7"/><path d="M12 13V9M9 2h6"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11h-2z"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
  path: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 19V5a2 2 0 0 1 2-2h12v14H6a2 2 0 0 0-2 2zm0 0a2 2 0 0 0 2 2h12M8 7h6"/></svg>',
  review: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/></svg>',
  stats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>',
  set: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>'
};

/* ---------- données ---------- */
let data = load();
function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.profiles)) return d; } catch (e) {} return { profiles: [], cur: null }; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }
const cur = () => data.profiles.find(p => p.id === data.cur) || null;
function touch(p) { p = p || cur(); if (!p) return; p.updatedAt = Date.now(); save(); schedulePush(); }
function newProfile(name) {
  return { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, level: null, tested: false, goal: 30, accent: 'en-GB', slow: false, biz: false,
    days: {}, done: {}, srs: {}, skills: {}, created: Date.now(), updatedAt: Date.now() };
}
const xpDay = (p, k = dkey()) => (p.days[k] && p.days[k].xp) || 0;
const totalXP = p => Object.values(p.days || {}).reduce((a, d) => a + (d.xp || 0), 0);
function streak(p) { let d = new Date(), n = 0; if (!xpDay(p, dkey(d))) d = addDays(d, -1); while (xpDay(p, dkey(d)) > 0) { n++; d = addDays(d, -1); } return n; }
function bestStreak(p) {
  const ks = Object.keys(p.days || {}).filter(k => p.days[k].xp > 0).sort(); let best = 0, run = 0, prev = null;
  ks.forEach(k => { const t = new Date(k + 'T12:00:00'); run = prev && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1; prev = t; best = Math.max(best, run); });
  return best;
}
function addXP(p, n, lessons) { const k = dkey(); p.days[k] = p.days[k] || { xp: 0, l: 0 }; p.days[k].xp += n; p.days[k].l += lessons || 0; }
function recSkill(p, s, ok) { if (!s) return; const x = p.skills[s] = p.skills[s] || { ok: 0, n: 0 }; x.n++; if (ok) x.ok++; }
const lessonsDone = p => Object.values(p.done || {}).reduce((a, d) => a + d.filter(x => x != null).length, 0);
function levelProgress(p, li) { const us = UNITS.filter(u => u.level === LEVELS[li].id); let d = 0; us.forEach(u => (p.done[u.id] || []).forEach(x => { if (x != null) d++; })); return Math.round(d / (us.length * 4) * 100); }

/* ---------- répétition espacée (boîtes de Leitner) ---------- */
const itemOk = id => { const [u, c] = id.split(':'); const U = UMAP[u]; if (!U || !c) return false; const i = +c.slice(1); return c[0] === 'v' ? i < U.v.length : c[0] === 'g' ? i < U.g.q.length : c[0] === 's' ? i < U.s.length : false; };
function srsAdd(p, id) { if (id && !p.srs[id]) p.srs[id] = { b: 1, d: startOfDay(Date.now() + DAY) }; }
function srsWrong(p, id) { if (id) p.srs[id] = { b: 0, d: Date.now() }; }
function srsRight(p, id) { if (!id) return; const b = Math.min(6, ((p.srs[id] || {}).b || 0) + 1); p.srs[id] = { b, d: startOfDay(Date.now() + IV[b] * DAY) }; }
const due = p => Object.keys(p.srs).filter(id => p.srs[id].d <= Date.now() && itemOk(id)).sort((a, b) => p.srs[a].d - p.srs[b].d);
const wordsLearned = p => Object.keys(p.srs).filter(id => id.includes(':v') && p.srs[id].b >= 1).length;
const wordsMastered = p => Object.keys(p.srs).filter(id => id.includes(':v') && p.srs[id].b >= 4).length;

/* ---------- audio : synthèse vocale ---------- */
const hasTTS = 'speechSynthesis' in window; let voices = [];
function loadV() { try { voices = speechSynthesis.getVoices() || []; } catch (e) {} }
if (hasTTS) { loadV(); try { speechSynthesis.onvoiceschanged = loadV; } catch (e) {} }
function voicesFor(acc) {
  const l = acc.toLowerCase(); let v = voices.filter(x => (x.lang || '').replace('_', '-').toLowerCase() === l);
  if (!v.length) v = voices.filter(x => (x.lang || '').toLowerCase().startsWith('en'));
  const sc = x => (/google|natural|premium|enhanced|neural|siri/i.test(x.name) ? 2 : 0) + (/daniel|serena|kate|arthur|samantha|alex|aaron|nicky/i.test(x.name) ? 1 : 0);
  return v.slice().sort((a, b) => sc(b) - sc(a));
}
function utter(text, o = {}) {
  const p = cur(), acc = p ? p.accent : 'en-GB', vs = voicesFor(acc), u = new SpeechSynthesisUtterance(text);
  const v = vs.length ? vs[(o.vi || 0) % vs.length] : null; if (v) u.voice = v; u.lang = v ? v.lang : acc;
  u.rate = o.slow ? 0.6 : (p && p.slow ? 0.8 : 0.95); if (o.vi && vs.length < 2) u.pitch = o.vi % 2 ? 0.8 : 1.15;
  return u;
}
function speak(text, slow) { if (!hasTTS || !text) return; try { speechSynthesis.cancel(); speechSynthesis.speak(utter(text, { slow })); } catch (e) {} }
function speakLines(lines, slow) {
  if (!hasTTS) return; try {
    speechSynthesis.cancel(); const who = {}; let n = 0;
    lines.forEach(l => { const m = l.match(/^([A-C]):\s*(.*)$/); const w = m ? m[1] : 'A'; if (!(w in who)) who[w] = n++; speechSynthesis.speak(utter(m ? m[2] : l, { slow, vi: who[w] })); });
  } catch (e) {}
}
const stopAudio = () => { try { hasTTS && speechSynthesis.cancel(); } catch (e) {} };

/* ---------- reconnaissance vocale ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function listenOnce(lang, cb) {
  let done = false; const r = new SR(); const fire = (a, b) => { r._done = true; cb(a, b); }; r.lang = lang; r.interimResults = false; r.maxAlternatives = 3;
  r.onresult = e => { if (done) return; done = true; fire(null, Array.from(e.results[0]).map(a => a.transcript)); };
  r.onerror = e => { if (!done) { done = true; fire(e.error || 'error'); } };
  r.onend = () => { if (!done) { done = true; fire('no-speech'); } };
  try { r.start(); } catch (e) { done = true; fire('error'); } return r;
}

/* ---------- comparaison mot à mot (dictée, oral, saisie) ---------- */
const SMALL = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function n2w(n) { if (n < 20) return SMALL[n]; if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + SMALL[n % 10] : ''); if (n < 1000) return SMALL[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + n2w(n % 100) : ''); if (n < 1e6) return n2w(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + n2w(n % 1000) : ''); return String(n); }
const CONTR = { "i'm": ['i', 'am'], "can't": ['can', 'not'], cannot: ['can', 'not'], "won't": ['will', 'not'], "let's": ['let', 'us'], "shan't": ['shall', 'not'] };
function expand(t) {
  if (CONTR[t]) return CONTR[t]; let m;
  if ((m = t.match(/^(\w+)n't$/))) return [m[1], 'not'];
  if ((m = t.match(/^(\w+)'re$/))) return [m[1], 'are'];
  if ((m = t.match(/^(\w+)'ve$/))) return [m[1], 'have'];
  if ((m = t.match(/^(\w+)'ll$/))) return [m[1], 'will'];
  if ((m = t.match(/^(\w+)'d$/))) return [m[1], 'would'];
  if ((m = t.match(/^(it|he|she|that|there|what|where|who|here|how)'s$/))) return [m[1], 'is'];
  return [t];
}
function sub(w) {
  w = String(w).toLowerCase().replace(/[’‘`]/g, "'").replace(/e-mail/g, 'email').replace(/(\d),(\d{3})/g, '$1$2').replace(/%/g, ' percent').replace(/[-–—]/g, ' ');
  return w.split(/\s+/).flatMap(t => {
    t = t.replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '').replace(/^'+|'+$/g, ''); if (!t) return [];
    if (/^\d+$/.test(t)) return n2w(+t).split(' ');
    return expand(t);
  });
}
const norm = s => sub(s).join(' ');
function align(target, input) {
  const tw = target.split(/\s+/).filter(Boolean), T = []; tw.forEach((w, i) => sub(w).forEach(s => T.push({ s, i })));
  const I = sub(input), n = T.length, m = I.length, dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let a = n - 1; a >= 0; a--) for (let b = m - 1; b >= 0; b--) dp[a][b] = T[a].s === I[b] ? dp[a + 1][b + 1] + 1 : Math.max(dp[a + 1][b], dp[a][b + 1]);
  const hit = new Array(n).fill(false); let a = 0, b = 0;
  while (a < n && b < m) { if (T[a].s === I[b]) { hit[a] = true; a++; b++; } else if (dp[a + 1][b] >= dp[a][b + 1]) a++; else b++; }
  const words = tw.map((w, i) => ({ w, ok: T.every((t, k) => t.i !== i || hit[k]) }));
  const got = hit.filter(Boolean).length;
  return { words, got, n, m, strict: n ? got / Math.max(n, m) : 1, recall: n ? got / n : 1 };
}
const wordsHTML = r => '<div class="words">' + r.words.map(x => `<span class="${x.ok ? 'w-ok' : 'w-ko'}">${esc(x.w)}</span>`).join(' ') + '</div>';

/* ---------- construction des exercices ---------- */
const vp = (u, i) => { const [en, fr, ex] = u.v[i].split('|'); return { en, fr, ex }; };
const gp = (u, i) => { const p = u.g.q[i].split('|'); return { q: p[0], a: p[1], opts: p.slice(1) }; };
const fill = (q, a) => q.replace(/\s*\([^)]*\)\s*$/, '').replace('___', a).replace(/ '(?=[a-z])/g, "'");
const qp = s => { const p = s.split('|'); return { q: p[0], a: p[1], opts: p.slice(1) }; };
function vocabPool(u, i, key) {
  const own = u.v.map((_, j) => vp(u, j)).filter((_, j) => j !== i).map(o => o[key]);
  return own;
}
function exVocab(u, i, type) {
  const w = vp(u, i), id = u.id + ':v' + i;
  if (type === 'en2fr') return { t: 'mcq', skill: 'vocab', id, q: `Que signifie <b class="en">${esc(w.en)}</b> ?`, say: w.en, options: shuffle([w.fr, ...pick(vocabPool(u, i, 'fr'), 3)]), answer: w.fr, after: w.ex };
  if (type === 'fr2en') return { t: 'mcq', skill: 'vocab', id, q: `Comment dit-on « ${esc(w.fr)} » en anglais ?`, options: shuffle([w.en, ...pick(vocabPool(u, i, 'en'), 3)]), answer: w.en, after: w.ex };
  if (type === 'listen') return { t: 'mcq', skill: 'listening', id, q: 'Quel mot ou expression entendez-vous ?', audio: w.en, auto: 1, options: shuffle([w.en, ...pick(vocabPool(u, i, 'en'), 3)]), answer: w.en, after: w.ex };
  return { t: 'type', skill: 'writing', id, q: `Écrivez en anglais : « ${esc(w.fr)} »`, answer: w.en, hint: `Commence par « ${w.en[0]} » · ${w.en.length} caractères`, after: w.ex };
}
function exGrammar(u, i) { const g = gp(u, i); return { t: 'mcq', skill: 'grammar', id: u.id + ':g' + i, q: 'Complétez la phrase :', sent: g.q, options: shuffle(g.opts), answer: g.a, after: fill(g.q, g.a) }; }
function exOrder(sentence, skill, id) {
  const toks = sentence.replace(/[.?!]+$/, '').split(/\s+/); let sh = shuffle(toks.map((_, i) => i)); let k = 0;
  while (toks.length > 1 && sh.every((x, i) => toks[x] === toks[i]) && k++ < 10) sh = shuffle(sh);
  return { t: 'order', skill, id, q: 'Remettez les mots dans l’ordre :', toks, sh, answer: toks.join(' '), after: sentence };
}
function exComp(u, s, skill) { const c = qp(s); return { t: 'mcq', skill, q: c.q, en: 1, options: shuffle(c.opts), answer: c.a, unit: u.id }; }
function buildLesson(u, L) {
  const it = [];
  if (L === 0) {
    it.push({ t: 'info', kind: 'vocab', unit: u.id });
    const types = shuffle(['en2fr', 'en2fr', 'fr2en', 'fr2en', 'listen', 'listen', 'type', 'type']);
    shuffle([...u.v.keys()]).forEach((i, k) => it.push(exVocab(u, i, types[k])));
  } else if (L === 1) {
    it.push({ t: 'info', kind: 'rule', unit: u.id });
    shuffle([...u.g.q.keys()]).forEach(i => it.push(exGrammar(u, i)));
    pick([...u.g.q.keys()], 2).forEach(i => { const g = gp(u, i); it.push(exOrder(fill(g.q, g.a), 'grammar', null)); });
  } else if (L === 2) {
    it.push({ t: 'info', kind: 'dialog', unit: u.id });
    u.d.q.forEach(s => it.push(exComp(u, s, 'listening')));
    it.push({ t: 'info', kind: 'reading', unit: u.id });
    u.r.q.forEach(s => it.push(exComp(u, s, 'reading')));
  } else {
    u.s.forEach((s, i) => it.push({ t: 'dict', skill: 'writing', id: u.id + ':s' + i, sentence: s }));
    u.s.forEach(s => it.push({ t: 'speak', skill: 'speaking', sentence: s }));
  }
  return it;
}
function exFromId(id, k) {
  const [uid, c] = id.split(':'), u = UMAP[uid], i = +c.slice(1);
  if (c[0] === 'v') return exVocab(u, i, ['en2fr', 'fr2en', 'listen', 'type'][k % 4]);
  if (c[0] === 'g') return exGrammar(u, i);
  return k % 2 ? Object.assign(exOrder(u.s[i], 'writing', id), {}) : { t: 'dict', skill: 'writing', id, sentence: u.s[i] };
}
function nextLesson(p) {
  const lv = LEVELS[p.level || 0].id; let us = UNITS.filter(u => u.level === lv);
  if (p.biz) us = [...us.filter(u => u.biz), ...us.filter(u => !u.biz)];
  for (const u of us) { const d = p.done[u.id] || []; for (let L = 0; L < 4; L++) if (d[L] == null) return { u, L }; }
  return null;
}

/* ---------- état de l'interface ---------- */
const st = { screen: 'home', tab: null, bizOnly: false, sess: null, ans: null, toast: null, showText: false, plres: null, editName: false };
function go(screen) { stopAudio(); st.picked = []; st.srMsg = ''; st.rec = null; st.screen = screen; render(); window.scrollTo(0, 0); }
function toast(m) { st.toast = m; render(); clearTimeout(toast.t); toast.t = setTimeout(() => { st.toast = null; render(); }, 2200); }

/* ---------- séances ---------- */
function startLesson(uid, L) {
  const u = UMAP[uid]; if (!u) return;
  st.sess = { kind: 'lesson', unit: uid, L, title: `${u.t} · ${LESSONS[L]}`, items: buildLesson(u, L), i: 0, ok: 0, n: 0, xp: 0 };
  st.ans = null; st.showText = false; go('session'); autoPlay();
}
function startReview(free) {
  const p = cur(); let ids = due(p).slice(0, 15);
  if (free) ids = pick(Object.keys(p.srs).filter(itemOk), 12);
  if (!ids.length) { toast(free ? 'Terminez d’abord une leçon.' : 'Rien à réviser pour le moment.'); return; }
  st.sess = { kind: 'review', title: free ? 'Révision libre' : 'Révision du jour', items: ids.map((id, k) => exFromId(id, k + Math.floor(Math.random() * 4))), i: 0, ok: 0, n: 0, xp: 0 };
  st.ans = null; go('session'); autoPlay();
}
function startPlacement() {
  st.sess = { kind: 'placement', title: 'Test de niveau', lvl: 1, hist: [], used: new Set(), total: 15, i: 0, items: [] };
  st.sess.items.push(placeItem()); st.ans = null; go('session'); autoPlay();
}
function placeItem() {
  const s = st.sess; let lv = s.lvl, cand = [];
  for (let d = 0; d < 5 && !cand.length; d++) [lv - d, lv + d].forEach(L => { if (!cand.length) cand = PLACE.map((p, k) => k).filter(k => PLACE[k][0] === L && !s.used.has(k)); });
  const k = cand[Math.floor(Math.random() * cand.length)]; s.used.add(k); const p = PLACE[k], c = qp(p[1]);
  const ex = { t: 'mcq', lvl: p[0], options: shuffle(c.opts), answer: c.a };
  if (p[2]) Object.assign(ex, { q: c.q, en: 1, audio: p[2], auto: 1 });
  else if (c.q.includes('___')) Object.assign(ex, { q: 'Complétez la phrase :', sent: c.q });
  else ex.q = c.q;
  return ex;
}
const curEx = () => st.sess && st.sess.items[st.sess.i];
function autoPlay() { const ex = curEx(); if (!ex || st.ans) return; if (ex.auto) speak(ex.audio); else if (ex.t === 'dict') speak(ex.sentence); }
function grade(ok, extra) {
  const s = st.sess, ex = curEx(), p = cur(); st.ans = Object.assign(st.ans || {}, { done: 1, ok }, extra || {});
  if (s.kind === 'placement') { s.hist.push({ lvl: ex.lvl, ok }); s.lvl = ok ? Math.min(4, s.lvl + 1) : Math.max(0, s.lvl - 1); render(); return; }
  if (!ex.retry) {
    s.n++; if (ok) { s.ok++; s.xp += 2; }
    recSkill(p, ex.skill, ok);
    if (ex.id) { if (!ok) srsWrong(p, ex.id); else if (s.kind === 'review') srsRight(p, ex.id); else srsAdd(p, ex.id); }
    if (!ok && ['mcq', 'type', 'order'].includes(ex.t)) s.items.push(Object.assign({}, ex, { retry: 1, options: ex.options && shuffle(ex.options) }));
    save();
  }
  if (ok && ex.after) speak(ex.after);
  render();
}
function next() {
  const s = st.sess; stopAudio(); st.ans = null; st.showText = false; st.picked = []; st.srMsg = ''; st.rec = null;
  if (s.kind === 'placement') {
    if (s.hist.length >= s.total) return finishPlacement();
    s.items.push(placeItem()); s.i++; render(); autoPlay(); window.scrollTo(0, 0); return;
  }
  s.i++; if (s.i >= s.items.length) return finish();
  render(); autoPlay(); window.scrollTo(0, 0);
}
function finish() {
  const s = st.sess, p = cur(); const pct = s.n ? Math.round(s.ok / s.n * 100) : 100;
  let bonus = 5; if (s.n && s.ok === s.n) bonus += 5;
  if (s.kind === 'lesson') { const d = p.done[s.unit] = p.done[s.unit] || [null, null, null, null]; d[s.L] = Math.max(d[s.L] || 0, pct); }
  const before = xpDay(p); addXP(p, s.xp + bonus, s.kind === 'lesson' ? 1 : 0); touch(p);
  st.result = { pct, xp: s.xp + bonus, goalHit: before < p.goal && xpDay(p) >= p.goal, kind: s.kind, unit: s.unit, L: s.L };
  st.sess = null; go('done');
}
function finishPlacement() {
  const h = st.sess.hist.slice(5); const avg = h.reduce((a, x) => a + x.lvl, 0) / h.length;
  const per = [0, 1, 2, 3, 4].map(l => { const x = st.sess.hist.filter(y => y.lvl === l); return { n: x.length, ok: x.filter(y => y.ok).length }; });
  let lvl = Math.floor(avg + 1e-9); if (st.sess.hist.slice(-3).every(x => x.ok && x.lvl === 4)) lvl = 4;
  st.plres = { lvl: Math.max(0, Math.min(4, lvl)), per }; st.sess = null; go('plres');
}
function quit() {
  if (st.sess && st.sess.kind !== 'placement' && st.sess.n > 0 && !confirm('Quitter la séance ? La progression de cette leçon ne sera pas enregistrée.')) return;
  st.sess = null; go('home');
}

/* ---------- rendu ---------- */
function render() {
  const p = cur();
  const free = ['welcome', 'signup', 'login', 'guest'];
  if (!data.profiles.length && !free.includes(st.screen)) st.screen = 'welcome';
  else if (data.profiles.length && !p && !free.includes(st.screen) && st.screen !== 'pick') st.screen = 'pick';
  else if (p && p.level == null && !['start', 'session', 'plres', 'pick', ...free].includes(st.screen)) st.screen = 'start';
  const V = { welcome, signup: signupScreen, login: loginScreen, guest: guestScreen, pick: pickScreen, start, home, path, review, stats, settings, session, done, plres }[st.screen] || home;
  const nav = ['home', 'path', 'review', 'stats', 'settings'].includes(st.screen);
  $app.className = nav ? '' : 'full';
  $app.innerHTML = V(p) + (nav ? navBar(p) : '') + (st.toast ? `<div class="toast">${esc(st.toast)}</div>` : '');
  const f = $app.querySelector('[autofocus]'); if (f && !st.ans) try { f.focus({ preventScroll: true }); } catch (e) {}
}
const foot = () => `<p class="foot">Daily English by AEK · v${VERSION}<br>Développé par AEK</p>`;
function topBar(p, title) { return `<div class="top"><div><div class="brand">Daily <span>English</span></div>${title ? `<h1 style="margin-top:6px">${title}</h1>` : ''}</div><button class="avatar" data-a="nav" data-v="settings" aria-label="Profil">${esc((p.name || '?')[0].toUpperCase())}</button></div>`; }
function navBar(p) {
  const n = due(p).length, b = (v, ic, t) => `<button class="${st.screen === v ? 'on' : ''}" data-a="nav" data-v="${v}">${ICON[ic]}${t}${v === 'review' && n ? `<span class="dot">${n > 99 ? '99+' : n}</span>` : ''}</button>`;
  return `<nav class="nav"><div>${b('home', 'home', 'Accueil')}${b('path', 'path', 'Parcours')}${b('review', 'review', 'Révision')}${b('stats', 'stats', 'Progrès')}${b('settings', 'set', 'Profil')}</div></nav>`;
}
function welcome() {
  return `<div class="hero"><img class="logo" src="icons/icon-192.png" alt=""><h1>Daily English</h1><p class="muted">by AEK</p>
  <p style="margin-top:14px">L’anglais au quotidien, du niveau <b>A1</b> au niveau <b>C1</b>, avec un parcours <b>Business English</b>.</p></div>
  <div class="card"><h2>Votre compte</h2><p class="small muted">Créez un compte gratuit pour sauvegarder votre progression et la retrouver sur tous vos appareils (Android, iPhone, iPad, ordinateur).</p>
  ${accountsReady() ? `<button class="btn wide" style="margin-top:12px" data-a="gosignup">Créer un compte</button><button class="btn ghost wide" style="margin-top:8px" data-a="gologin">J’ai déjà un compte</button>` : `<p class="err">${accountsMsg()}</p>`}
  <button class="btn line wide" style="margin-top:8px" data-a="goguest">Continuer sans compte</button>
  <p class="small muted" style="margin-top:8px">Sans compte, la progression reste uniquement sur cet appareil.</p></div>${foot()}`;
}
const accountsReady = () => sync.on;
const accountsMsg = () => !FB_CONFIG ? 'Les comptes seront disponibles très prochainement.' : 'Connexion au service de comptes impossible (vérifiez votre connexion Internet).';
const backBtn = () => `<button class="x" data-a="back" aria-label="Retour">‹</button>`;
function signupScreen() {
  const g = st.linkGuest && data.profiles.find(p => p.id === st.linkGuest);
  return `<div class="top">${backBtn()}<div class="brand">Daily <span>English</span></div><span style="width:38px"></span></div><h1>Créer un compte</h1>
  ${g ? `<p class="small muted">La progression de <b>${esc(g.name)}</b> (${totalXP(g)} XP) sera enregistrée dans ce compte.</p>` : '<p class="small muted">Gratuit, sans publicité. Vos données ne sont visibles que par vous.</p>'}
  <div class="card" style="margin-top:12px"><form class="form" data-f="signup"><label>Prénom</label><input class="field" id="su-name" maxlength="30" autocomplete="given-name" value="${esc(g ? g.name : '')}" required>
  <label>E-mail</label><input class="field" id="su-mail" type="email" autocomplete="email" autocapitalize="off" required>
  <label>Mot de passe (6 caractères minimum)</label><input class="field" id="su-pw" type="password" autocomplete="new-password" minlength="6" required>
  ${sync.err ? `<p class="err">${esc(sync.err)}</p>` : ''}<button class="btn wide" style="margin-top:14px" type="submit"${sync.busy ? ' disabled' : ''}>${sync.busy ? 'Création du compte…' : 'Créer mon compte'}</button></form></div>
  <button class="btn line wide" data-a="gologin">J’ai déjà un compte</button>`;
}
function loginScreen() {
  return `<div class="top">${backBtn()}<div class="brand">Daily <span>English</span></div><span style="width:38px"></span></div><h1>Se connecter</h1>
  <div class="card" style="margin-top:12px"><form class="form" data-f="login"><label>E-mail</label><input class="field" id="l-mail" type="email" autocomplete="username" autocapitalize="off" value="${esc(st.mail || '')}" required>
  <label>Mot de passe</label><input class="field" id="l-pw" type="password" autocomplete="current-password" required>
  ${sync.err ? `<p class="err">${esc(sync.err)}</p>` : ''}${sync.info ? `<p class="small" style="color:var(--ok)">${esc(sync.info)}</p>` : ''}
  <button class="btn wide" style="margin-top:14px" type="submit"${sync.busy ? ' disabled' : ''}>${sync.busy ? 'Connexion…' : 'Se connecter'}</button></form>
  <button class="btn line sm" style="margin-top:10px" data-a="forgot">Mot de passe oublié ?</button></div>
  <button class="btn line wide" data-a="gosignup">Créer un compte</button>`;
}
function guestScreen() {
  return `<div class="top">${backBtn()}<div class="brand">Daily <span>English</span></div><span style="width:38px"></span></div><h1>Profil sans compte</h1>
  <p class="small muted">La progression restera sur cet appareil. Vous pourrez créer un compte plus tard pour la sauvegarder.</p>
  <div class="card" style="margin-top:12px"><form class="form" data-f="create"><label>Prénom</label><input class="field" id="nm" maxlength="30" autocomplete="given-name" required autofocus>
  <button class="btn wide" style="margin-top:14px" type="submit">Commencer</button></form></div>`;
}
function pickScreen() {
  return `<div class="hero"><img class="logo" src="icons/icon-192.png" alt=""><h1>Qui apprend aujourd’hui ?</h1></div><div class="card list">
  ${data.profiles.map(p => `<div class="it"><div class="avatar">${esc(p.name[0].toUpperCase())}</div><div class="grow"><b>${esc(p.name)}</b><div class="small muted">${p.uid ? '☁️ ' + esc(p.email || 'compte') : 'Sans compte (cet appareil)'} · ${p.level != null ? 'Niveau ' + LEVELS[p.level].id : 'niveau à définir'}</div></div><button class="btn sm" data-a="use" data-v="${p.id}">Choisir</button></div>`).join('')}
  </div>${sync.user ? '' : `<button class="btn wide" data-a="gologin">Se connecter à un compte</button><button class="btn ghost wide" style="margin-top:8px" data-a="gosignup">Créer un compte</button>`}
  <button class="btn line wide" style="margin-top:8px" data-a="goguest">+ Profil sans compte</button>${foot()}`;
}
function start(p) {
  return `<div class="top"><div class="brand">Daily <span>English</span></div></div><h1>Bienvenue ${esc(p.name)} 👋</h1>
  <p class="muted">Pour vous proposer le bon parcours, commençons par votre niveau.</p>
  <div class="card"><h2>Test de niveau adaptatif</h2><p class="muted small">15 questions (grammaire, vocabulaire, écoute). La difficulté s’adapte à vos réponses. Environ 5 minutes.</p>
  <button class="btn wide" style="margin-top:8px" data-a="placement">Passer le test</button></div>
  <div class="card"><h2>Ou choisissez votre niveau</h2><p class="muted small" style="margin-bottom:10px">Vous pourrez le changer à tout moment.</p>${levelButtons('setlevel')}</div>`;
}
const levelButtons = a => LEVELS.map((l, i) => `<button class="lvl" data-a="${a}" data-v="${i}"><b class="code">${l.id}</b><div><b>${l.name}</b><div class="small muted">${l.desc}</div></div></button>`).join('');
function home(p) {
  const g = Math.min(100, Math.round(xpDay(p) / p.goal * 100)), nx = nextLesson(p), n = due(p).length, s = streak(p), h = new Date().getHours();
  const hello = h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
  let cont;
  if (nx) cont = `<div class="card"><div class="row"><span class="badge lv">${nx.u.level}</span>${nx.u.biz ? '<span class="badge biz">Business</span>' : ''}</div>
    <h2 style="margin-top:8px">${esc(nx.u.t)}</h2><p class="muted small">${esc(nx.u.en)} · Leçon ${nx.L + 1}/4 : ${LESSONS[nx.L]}</p>
    <button class="btn wide" style="margin-top:10px" data-a="lesson" data-u="${nx.u.id}" data-l="${nx.L}">Continuer</button></div>`;
  else cont = `<div class="card"><h2>Niveau ${LEVELS[p.level].id} terminé 🎉</h2><p class="muted small">Toutes les leçons de ce niveau sont faites.</p>
    ${p.level < 4 ? `<button class="btn wide" style="margin-top:10px" data-a="setlevel" data-v="${p.level + 1}">Passer au niveau ${LEVELS[p.level + 1].id}</button>` : '<p>Vous avez terminé le parcours C1. Continuez avec la révision quotidienne.</p>'}</div>`;
  return `${topBar(p)}<h1>${hello} ${esc(p.name)}</h1><p class="muted" style="margin-bottom:14px">Niveau ${LEVELS[p.level].id} · ${LEVELS[p.level].name}</p>
  <div class="card"><div class="row"><div class="ring" style="--p:${g}"><div><b>${xpDay(p)}</b><small>/ ${p.goal} XP</small></div></div>
  <div class="grow"><h3>${g >= 100 ? 'Objectif du jour atteint ✔' : 'Objectif du jour'}</h3><p class="small muted">${g >= 100 ? 'Bravo, votre série est préservée.' : `Encore ${p.goal - xpDay(p)} XP, environ ${Math.max(1, Math.ceil((p.goal - xpDay(p)) / 20))} leçon(s).`}</p>
  <p style="margin-top:6px"><span class="badge" style="background:var(--gold-soft);color:var(--gold)">🔥 ${s} jour${s > 1 ? 's' : ''} de suite</span></p></div></div></div>
  ${cont}
  <div class="card"><div class="row"><div class="grow"><h3>Révision intelligente</h3><p class="small muted">${n ? `${n} élément${n > 1 ? 's' : ''} à revoir aujourd’hui (erreurs et mots appris).` : 'Rien à revoir pour le moment.'}</p></div>
  <button class="btn ${n ? '' : 'ghost'} sm" data-a="review"${n ? '' : ' disabled'}>Réviser</button></div></div>
  ${!p.uid && accountsReady() && totalXP(p) > 0 ? `<div class="card" style="border-color:var(--accent)"><div class="row"><div class="grow"><h3>Sauvegardez votre progression</h3><p class="small muted">Créez un compte gratuit pour ne rien perdre et continuer sur vos autres appareils.</p></div><button class="btn sm" data-a="savegrogress">Créer un compte</button></div></div>` : ''}
  ${!p.tested ? `<div class="card"><div class="row"><div class="grow"><h3>Test de niveau</h3><p class="small muted">Vérifiez votre niveau en 5 minutes.</p></div><button class="btn ghost sm" data-a="placement">Faire le test</button></div></div>` : ''}
  <div class="kpi"><div><b>${wordsLearned(p)}</b><span>mots appris</span></div><div><b>${lessonsDone(p)}</b><span>leçons faites</span></div><div><b>${levelProgress(p, p.level)}%</b><span>du niveau ${LEVELS[p.level].id}</span></div></div>
  ${foot()}`;
}
function path(p) {
  const li = st.tab == null ? p.level : st.tab, L = LEVELS[li]; let us = UNITS.filter(u => u.level === L.id); if (st.bizOnly) us = us.filter(u => u.biz);
  return `${topBar(p, 'Parcours')}<div class="tabs">${LEVELS.map((l, i) => `<button class="tab ${i === li ? 'on' : ''}" data-a="tab" data-v="${i}">${l.id}</button>`).join('')}</div>
  <div class="card"><h2>${L.id} · ${L.name}</h2><p class="small muted">${L.desc}</p><div class="bar ok" style="margin-top:10px"><i style="width:${levelProgress(p, li)}%"></i></div>
  <div class="row" style="margin-top:12px"><span class="grow small">Unités Business uniquement</span><button class="switch ${st.bizOnly ? 'on' : ''}" data-a="bizonly" aria-label="Business uniquement"></button></div>
  ${li !== p.level ? `<button class="btn line sm" style="margin-top:10px" data-a="setlevel" data-v="${li}">Définir ${L.id} comme mon niveau</button>` : ''}</div>
  ${us.map((u, k) => { const d = p.done[u.id] || []; return `<div class="card unit"><div class="row"><span class="small muted">Unité ${UNITS.filter(x => x.level === L.id).indexOf(u) + 1}</span>${u.biz ? '<span class="badge biz">Business</span>' : ''}</div>
    <h3>${esc(u.t)}</h3><p class="small muted">${esc(u.en)}</p><div class="lessons">${LESSONS.map((t, i) => `<button class="les ${d[i] != null ? 'done' : ''}" data-a="lesson" data-u="${u.id}" data-l="${i}"><span class="n">${d[i] != null ? '✓' : i + 1}</span>${t}${d[i] != null ? `<span class="sc">${d[i]}%</span>` : ''}</button>`).join('')}</div></div>`; }).join('')}
  ${foot()}`;
}
function review(p) {
  const n = due(p).length, total = Object.keys(p.srs).length, boxes = [0, 0, 0, 0];
  Object.values(p.srs).forEach(s => { boxes[s.b <= 0 ? 0 : s.b <= 2 ? 1 : s.b <= 4 ? 2 : 3]++; });
  return `${topBar(p, 'Révision')}<div class="card center"><div class="big">${n}</div><p class="muted">élément${n > 1 ? 's' : ''} à revoir aujourd’hui</p>
  <button class="btn wide" style="margin-top:10px" data-a="review"${n ? '' : ' disabled'}>Commencer la révision</button>
  <button class="btn ghost wide" style="margin-top:8px" data-a="freereview"${total ? '' : ' disabled'}>Révision libre</button></div>
  <div class="card"><h3>Comment ça marche ?</h3><p class="small muted">Chaque mot, règle ou phrase étudié revient au bon moment : une erreur le fait revenir aujourd’hui ; une bonne réponse l’espace (1, 3, 7, 16, 35 puis 90 jours). C’est la méthode de répétition espacée.</p></div>
  <div class="card"><h3>Votre mémoire (${total} éléments)</h3>${[['À revoir (erreurs)', boxes[0], 'var(--ko)'], ['En cours d’apprentissage', boxes[1], 'var(--gold)'], ['Bien connus', boxes[2], 'var(--accent)'], ['Maîtrisés', boxes[3], 'var(--ok)']].map(x => `<div style="margin-top:10px"><div class="row small"><span class="grow">${x[0]}</span><b>${x[1]}</b></div><div class="bar"><i style="width:${total ? x[1] / total * 100 : 0}%;background:${x[2]}"></i></div></div>`).join('')}</div>${foot()}`;
}
function stats(p) {
  const days = [...Array(7)].map((_, i) => addDays(new Date(), i - 6)), vals = days.map(d => xpDay(p, dkey(d))), mx = Math.max(p.goal, ...vals) * 1.1;
  const J = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
  return `${topBar(p, 'Progrès')}<div class="kpi" style="margin-bottom:12px"><div><b>🔥 ${streak(p)}</b><span>série actuelle</span></div><div><b>${bestStreak(p)}</b><span>meilleure série</span></div><div><b>${totalXP(p)}</b><span>XP au total</span></div>
  <div><b>${wordsLearned(p)}</b><span>mots appris</span></div><div><b>${wordsMastered(p)}</b><span>mots maîtrisés</span></div><div><b>${lessonsDone(p)}</b><span>leçons</span></div></div>
  <div class="card"><h3>7 derniers jours</h3><div class="chart"><div class="goal" style="bottom:${p.goal / mx * 130 * 0.82 + 20}px"></div>${vals.map((v, i) => `<div class="c ${v >= p.goal ? 'met' : ''}"><small class="small muted">${v || ''}</small><i style="height:${v / mx * 82}%"></i><span>${J[days[i].getDay()]}</span></div>`).join('')}</div><p class="small muted" style="margin-top:6px">Pointillés : objectif de ${p.goal} XP par jour.</p></div>
  <div class="card"><h3>Précision par compétence</h3>${Object.keys(SKILLS).map(k => { const s = p.skills[k] || { ok: 0, n: 0 }, v = s.n ? Math.round(s.ok / s.n * 100) : 0; return `<div style="margin-top:12px"><div class="row small"><span class="grow">${SKILLS[k]}</span><b>${s.n ? v + '%' : '—'}</b><span class="muted">${s.n} rép.</span></div><div class="bar"><i style="width:${v}%"></i></div></div>`; }).join('')}</div>
  <div class="card"><h3>Progression par niveau</h3>${LEVELS.map((l, i) => `<div style="margin-top:12px"><div class="row small"><span class="grow"><b>${l.id}</b> ${l.name}</span><b>${levelProgress(p, i)}%</b></div><div class="bar ok"><i style="width:${levelProgress(p, i)}%"></i></div></div>`).join('')}</div>${foot()}`;
}
function settings(p) {
  return `${topBar(p, 'Profil')}<div class="card"><div class="row"><div class="avatar">${esc(p.name[0].toUpperCase())}</div><div class="grow">${st.editName ? `<form data-f="rename" class="row"><input class="field" id="rn" value="${esc(p.name)}" maxlength="30" autofocus><button class="btn sm" type="submit">OK</button></form>` : `<b>${esc(p.name)}</b><div class="small muted">Niveau ${LEVELS[p.level].id} · ${totalXP(p)} XP</div>`}</div>${st.editName ? '' : '<button class="btn ghost sm" data-a="editname">Renommer</button>'}</div>
  <div class="acts"><button class="btn ghost sm" data-a="switch">Changer de profil</button></div></div>
  <div class="card"><h3>Niveau</h3><select class="field" data-c="level" style="margin-top:8px">${LEVELS.map((l, i) => `<option value="${i}" ${i === p.level ? 'selected' : ''}>${l.id} · ${l.name}</option>`).join('')}</select>
  <div class="acts"><button class="btn line sm" data-a="placement">Refaire le test de niveau</button></div></div>
  <div class="card"><h3>Voix et prononciation</h3><p class="small muted">Accent</p><div class="seg">${[['en-GB', '🇬🇧 Britannique'], ['en-US', '🇺🇸 Américain']].map(a => `<button class="${p.accent === a[0] ? 'on' : ''}" data-a="accent" data-v="${a[0]}">${a[1]}</button>`).join('')}</div>
  <p class="small muted" style="margin-top:12px">Vitesse par défaut</p><div class="seg"><button class="${!p.slow ? 'on' : ''}" data-a="slow" data-v="0">Normale</button><button class="${p.slow ? 'on' : ''}" data-a="slow" data-v="1">Plus lente</button></div>
  <div class="acts"><button class="btn ghost sm" data-a="testvoice">▶ Tester la voix</button></div>
  ${hasTTS ? '' : '<p class="err">La synthèse vocale n’est pas disponible sur ce navigateur.</p>'}
  <p class="small muted" style="margin-top:8px">Astuce : chaque audio a un bouton « lent ». Les voix dépendent de l’appareil (iPhone : Réglages › Accessibilité › Contenu énoncé › Voix pour en ajouter).</p></div>
  <div class="card"><h3>Objectif quotidien</h3><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:8px">${GOALS.map(g => `<button class="lvl" style="margin:0" data-a="goal" data-v="${g[0]}"><div><b>${g[1]}</b><div class="small muted">${g[0]} XP · ${g[2]}</div></div>${p.goal === g[0] ? '<span style="margin-left:auto;color:var(--accent)">✔</span>' : ''}</button>`).join('')}</div>
  <div class="row" style="margin-top:14px"><div class="grow"><b>Priorité Business English</b><div class="small muted">Les unités business passent en premier dans « Continuer ».</div></div><button class="switch ${p.biz ? 'on' : ''}" data-a="biz" aria-label="Priorité business"></button></div></div>
  ${accountCard(p)}
  <div class="card"><h3>Données</h3><div class="acts"><button class="btn danger sm" data-a="resetprog">Remettre à zéro la progression</button>${p.uid ? '<button class="btn danger sm" data-a="delaccount">Supprimer mon compte</button>' : '<button class="btn danger sm" data-a="delprof">Supprimer ce profil</button>'}</div></div>${foot()}`;
}
function sessHead(s) {
  const tot = s.kind === 'placement' ? s.total : s.items.length, done = s.kind === 'placement' ? s.hist.length : s.i;
  return `<div class="shead"><button class="x" data-a="quit" aria-label="Quitter">×</button><div class="prog"><i style="width:${Math.round(done / tot * 100)}%"></i></div><span class="small muted">${Math.min(done + 1, tot)}/${tot}</span></div>`;
}
const playBtns = (text, a = 'say') => `<div class="audio"><button class="play" data-a="${a}" data-t="${esc(text)}" aria-label="Écouter">${ICON.play}</button><button class="play slow" data-a="${a}" data-t="${esc(text)}" data-slow="1" aria-label="Écouter lentement">${ICON.slow}</button></div>`;
const sayMini = t => `<button class="mini" data-a="say" data-t="${esc(t)}" aria-label="Écouter">🔊</button>`;
function session() {
  const s = st.sess, ex = curEx(); if (!s || !ex) return home(cur());
  let h = sessHead(s) + `<p class="small muted" style="margin:-8px 0 6px">${esc(s.title)}${ex.retry ? ' · deuxième essai' : ''}</p>`;
  const u = ex.unit && UMAP[ex.unit];
  if (ex.t === 'info') {
    if (ex.kind === 'vocab') h += `<h1>Nouveaux mots</h1><p class="muted small">Écoutez et lisez chaque mot, puis passez aux exercices.</p><div class="card" style="margin-top:12px">${u.v.map((x, i) => { const w = vp(u, i); return `<div class="vl"><button class="mini" data-a="say" data-t="${esc(w.en)}">🔊</button><div class="grow"><b class="en">${esc(w.en)}</b> — ${esc(w.fr)}<div class="small muted">${esc(w.ex)} ${sayMini(w.ex)}</div></div></div>`; }).join('')}</div>`;
    if (ex.kind === 'rule') h += `<h1>${esc(u.g.t)}</h1><div class="card rule" style="margin-top:12px">${u.g.x}</div><p class="small muted">Touchez 🔊 dans les exercices pour entendre les phrases.</p>`;
    if (ex.kind === 'dialog') h += dialogBlock(u, true);
    if (ex.kind === 'reading') h += `<h1>Lecture : ${esc(u.r.t)}</h1><div class="card" style="margin-top:12px;font-size:1.05rem">${esc(u.r.x)}</div><div class="acts" style="margin-top:-4px">${sayMini(u.r.x)}<span class="small muted">écouter le texte</span></div>`;
    return h + `<div class="check"><div><button class="btn wide" data-a="next">Continuer</button></div></div>`;
  }
  if (ex.t === 'mcq') {
    if (ex.unit && ex.skill === 'listening') h += `<div class="acts" style="margin:0 0 6px"><button class="btn ghost sm" data-a="dialog">▶ Réécouter le dialogue</button><button class="btn ghost sm" data-a="dialogslow">Lentement</button></div>`;
    if (ex.unit && ex.skill === 'reading') h += `<div class="card small" style="background:var(--soft)">${esc(u.r.x)}</div>`;
    h += `<div class="q">${ex.en ? esc(ex.q) : ex.q}${ex.say ? ' ' + sayMini(ex.say) : ''}</div>`;
    if (ex.audio) h += playBtns(ex.audio);
    if (ex.sent) h += `<div class="sent">${esc(ex.sent).replace('___', '<span class="gap"></span>')}</div>`;
    h += `<div class="opts">${ex.options.map((o, i) => { let c = ''; if (st.ans) { if (o === ex.answer) c = 'good'; else if (st.ans.pick === i) c = 'bad'; } return `<button class="opt ${c}" data-a="opt" data-v="${i}"${st.ans ? ' disabled' : ''}>${esc(o)}</button>`; }).join('')}</div>`;
  }
  if (ex.t === 'type') h += `<div class="q">${ex.q}</div><input class="field" id="ty" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Votre réponse en anglais" ${st.ans ? 'disabled' : 'autofocus'} value="${esc(st.ans ? st.ans.val : '')}" data-enter="check"><p class="small muted" style="margin-top:8px">${esc(ex.hint)}</p>`;
  if (ex.t === 'order') {
    const picked = (st.ans && st.ans.picked) || st.picked || [];
    h += `<div class="q">${ex.q}</div><div class="tok">${picked.map((k, j) => `<button class="chip" data-a="unpick" data-v="${j}"${st.ans ? ' disabled' : ''}>${esc(ex.toks[k])}</button>`).join('')}</div>
    <div class="tok pool">${ex.sh.map(k => `<button class="chip ${picked.includes(k) ? 'used' : ''}" data-a="pickw" data-v="${k}"${st.ans ? ' disabled' : ''}>${esc(ex.toks[k])}</button>`).join('')}</div>`;
  }
  if (ex.t === 'dict') h += `<div class="q">Dictée : écrivez la phrase entendue</div>${playBtns(ex.sentence)}<textarea class="field" id="dc" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="Tapez ce que vous entendez…" ${st.ans ? 'disabled' : ''}>${esc(st.ans ? st.ans.val : '')}</textarea><p class="small muted" style="margin-top:6px">Majuscules et ponctuation ne comptent pas. Écoutez autant de fois que nécessaire.</p>`;
  if (ex.t === 'speak') {
    h += `<div class="q">Prononciation : écoutez puis répétez</div><div class="sent">${esc(ex.sentence)}</div>${playBtns(ex.sentence)}`;
    if (!st.ans) h += SR && !st.srFail ? `<div class="center" style="margin:10px 0"><button class="play" style="width:76px;height:76px;margin:0 auto;${st.rec ? 'background:var(--ko)' : ''}" data-a="rec" aria-label="Parler">${ICON.mic}</button><p class="small muted">${st.rec ? 'Je vous écoute… parlez maintenant.' : 'Touchez le micro et lisez la phrase.'}</p>${st.srMsg ? `<p class="err">${esc(st.srMsg)}</p>` : ''}</div>`
      : `<p class="small muted">Répétez la phrase à voix haute${SR ? '' : ' (reconnaissance vocale non disponible sur ce navigateur)'}, puis évaluez-vous :</p><div class="acts"><button class="btn ok" data-a="self" data-v="1">Je l’ai bien dite</button><button class="btn ghost" data-a="self" data-v="0">À retravailler</button></div>`;
  }
  if (!st.ans) {
    if (['type', 'dict'].includes(ex.t)) h += `<div class="check"><div><button class="btn wide" data-a="check">Vérifier</button></div></div>`;
    if (ex.t === 'order') h += `<div class="check"><div><button class="btn wide" data-a="check"${((st.picked || []).length === ex.toks.length) ? '' : ' disabled'}>Vérifier</button></div></div>`;
    if (ex.t === 'speak' && SR && !st.srFail) h += `<div class="check"><div><button class="btn ghost wide" data-a="skipspeak">Je ne peux pas parler maintenant</button></div></div>`;
  } else h += feedback(ex);
  return h + '<div style="height:170px"></div>';
}
function dialogBlock(u, intro) {
  return `<h1>Situation : ${esc(u.d.t)}</h1><p class="muted small">Écoutez d’abord sans lire, puis affichez le texte si besoin.</p>
  <div class="acts"><button class="btn" data-a="dialog">▶ Écouter le dialogue</button><button class="btn ghost" data-a="dialogslow">Lentement</button><button class="btn line" data-a="showtext">${st.showText ? 'Masquer' : 'Afficher'} le texte</button></div>
  <div class="card ${st.showText ? '' : 'blur'}" style="margin-top:12px">${u.d.l.map(l => { const m = l.match(/^([A-C]):\s*(.*)$/); return `<div class="dl ${m[1]}"><b>${m[1] === 'A' ? 'Speaker A' : m[1] === 'B' ? 'Speaker B' : 'Speaker C'}</b><span>${esc(m[2])}</span> ${st.showText ? sayMini(m[2]) : ''}</div>`; }).join('')}</div>`;
}
function feedback(ex) {
  const a = st.ans, ok = a.ok; let body = '';
  if (ex.t === 'dict' || ex.t === 'speak') body = `${a.res ? wordsHTML(a.res) : ''}${a.res ? `<p class="small">${a.res.got}/${a.res.n} mots${ex.t === 'speak' && a.heard ? ` · entendu : « ${esc(a.heard)} »` : ''}</p>` : ''}${ex.t === 'dict' && !ok ? `<p class="small">Phrase correcte : <b>${esc(ex.sentence)}</b> ${sayMini(ex.sentence)}</p>` : ''}`;
  else if (!ok && ex.t !== 'mcq') body = `<p>Bonne réponse : <b>${esc(ex.answer)}</b></p>`;
  else if (!ok) body = `<p>Bonne réponse : <b>${esc(ex.answer)}</b></p>`;
  if (ex.after) body += `<p class="small">${esc(ex.after)} ${sayMini(ex.after)}</p>`;
  const title = ok ? pick(['Excellent !', 'Correct !', 'Très bien !', 'Parfait !'], 1)[0] : (ex.t === 'dict' || ex.t === 'speak') && a.res && a.res.recall >= .6 ? 'Presque !' : 'Pas tout à fait';
  return `<div class="fb ${ok ? 'okk' : 'kok'}"><div><h3>${st.sess.kind === 'placement' ? 'Réponse enregistrée' : title}</h3>${st.sess.kind === 'placement' ? '' : body}<button class="btn wide ${ok ? 'ok' : ''}" style="margin-top:10px" data-a="next">Continuer</button></div></div>`;
}
function done(p) {
  const r = st.result || {}, nx = nextLesson(p);
  return `<div class="hero"><div class="big">${r.pct}%</div><p class="muted">de bonnes réponses</p><h1 style="margin-top:14px">${r.kind === 'review' ? 'Révision terminée' : 'Leçon terminée'}</h1></div>
  <div class="kpi" style="margin:16px 0"><div><b>+${r.xp}</b><span>XP gagnés</span></div><div><b>${xpDay(p)}/${p.goal}</b><span>objectif du jour</span></div><div><b>🔥 ${streak(p)}</b><span>série</span></div></div>
  ${r.goalHit ? '<div class="card center"><h3>🎯 Objectif du jour atteint !</h3><p class="small muted">Revenez demain pour prolonger votre série.</p></div>' : ''}
  ${r.pct < 70 && r.kind === 'lesson' ? '<div class="card"><p class="small">Les erreurs ont été ajoutées à votre <b>révision</b> : elles reviendront pour être consolidées.</p></div>' : ''}
  <div class="acts">${nx ? `<button class="btn wide" data-a="lesson" data-u="${nx.u.id}" data-l="${nx.L}">Leçon suivante : ${esc(nx.u.t)} · ${LESSONS[nx.L]}</button>` : ''}
  ${r.kind === 'lesson' ? `<button class="btn ghost wide" data-a="lesson" data-u="${r.unit}" data-l="${r.L}">Recommencer cette leçon</button>` : ''}
  <button class="btn line wide" data-a="nav" data-v="home">Retour à l’accueil</button></div>`;
}
function plres(p) {
  const r = st.plres, L = LEVELS[r.lvl];
  return `<div class="hero"><p class="muted">Votre niveau estimé</p><div class="big" style="font-size:4rem">${L.id}</div><h1 style="margin-top:8px">${L.name}</h1><p class="muted">${L.desc}</p></div>
  <div class="card"><h3>Détail des réponses</h3>${r.per.map((x, i) => x.n ? `<div class="row small" style="margin-top:8px"><b style="width:34px">${LEVELS[i].id}</b><div class="grow bar"><i style="width:${x.ok / x.n * 100}%"></i></div><span>${x.ok}/${x.n}</span></div>` : '').join('')}
  <p class="small muted" style="margin-top:10px">Le test donne une estimation : si le niveau vous semble trop facile ou trop difficile, changez-le à tout moment dans Profil.</p></div>
  <button class="btn wide" data-a="acceptlvl" data-v="${r.lvl}">Commencer au niveau ${L.id}</button>
  <div class="card" style="margin-top:12px"><h3>Choisir un autre niveau</h3><div style="margin-top:8px">${levelButtons('acceptlvl')}</div></div>`;
}

/* ---------- actions ---------- */
function checkAnswer() {
  const ex = curEx(); if (!ex || st.ans) return;
  if (ex.t === 'type') { const v = (document.getElementById('ty') || {}).value || ''; if (!v.trim()) return; st.ans = { val: v }; grade(norm(v) === norm(ex.answer)); }
  else if (ex.t === 'dict') { const v = (document.getElementById('dc') || {}).value || ''; if (!v.trim()) return; const res = align(ex.sentence, v); st.ans = { val: v }; grade(res.strict >= 0.999, { res }); }
  else if (ex.t === 'order') { const pk = st.picked || []; st.ans = { picked: pk }; grade(pk.map(k => ex.toks[k]).join(' ') === ex.answer); st.picked = []; }
}
function onSpeech(err, alts) {
  st.rec = null; const ex = curEx(); if (!ex || ex.t !== 'speak' || st.ans) return;
  if (err) { if (err === 'not-allowed' || err === 'service-not-allowed' || err === 'audio-capture') { st.srFail = true; st.srMsg = ''; } else st.srMsg = err === 'no-speech' ? 'Je n’ai rien entendu. Réessayez en parlant plus près du micro.' : 'Reconnaissance indisponible. Réessayez.'; render(); return; }
  let best = null; alts.forEach(t => { const r = align(ex.sentence, t); if (!best || r.recall > best.res.recall) best = { res: r, t }; });
  st.srMsg = ''; st.ans = { heard: best.t }; grade(best.res.recall >= 0.75, { res: best.res, heard: best.t });
}
function act(a, el) {
  const p = cur(), v = el.dataset.v;
  switch (a) {
    case 'nav': if (v === 'path') st.tab = null; return go(v);
    case 'use': data.cur = v; save(); return go('home');
    case 'goguest': return go('guest');
    case 'gosignup': sync.err = ''; st.linkGuest = st.screen === 'pick' || st.screen === 'welcome' ? null : st.linkGuest; return go('signup');
    case 'gologin': sync.err = ''; sync.info = ''; return go('login');
    case 'savegrogress': sync.err = ''; st.linkGuest = p.id; return go('signup');
    case 'back': sync.err = ''; sync.info = ''; st.linkGuest = null; return go(cur() ? 'settings' : data.profiles.length ? 'pick' : 'welcome');
    case 'forgot': return forgot();
    case 'delaccount': return deleteAccount();
    case 'switch': data.cur = null; save(); return go('pick');
    case 'placement': return startPlacement();
    case 'setlevel': case 'acceptlvl': p.level = +v; if (a === 'acceptlvl') p.tested = true; st.tab = null; touch(p); toast('Niveau ' + LEVELS[+v].id + ' sélectionné'); return go('home');
    case 'lesson': return startLesson(el.dataset.u, +el.dataset.l);
    case 'review': return startReview(false);
    case 'freereview': return startReview(true);
    case 'tab': st.tab = +v; return render();
    case 'bizonly': st.bizOnly = !st.bizOnly; return render();
    case 'quit': stopAudio(); return quit();
    case 'next': return next();
    case 'say': return speak(el.dataset.t, !!el.dataset.slow);
    case 'dialog': case 'dialogslow': { const ex = curEx(); const u = UMAP[ex.unit]; return speakLines(u.d.l, a === 'dialogslow'); }
    case 'showtext': st.showText = !st.showText; return render();
    case 'opt': { const ex = curEx(); if (st.ans) return; st.ans = { pick: +v }; return grade(ex.options[+v] === ex.answer); }
    case 'check': return checkAnswer();
    case 'pickw': { st.picked = st.picked || []; if (!st.picked.includes(+v)) st.picked.push(+v); return render(); }
    case 'unpick': { st.picked.splice(+v, 1); return render(); }
    case 'rec': { if (st.rec) { try { st.rec.stop(); } catch (e) {} return; } stopAudio(); st.srMsg = ''; const r = listenOnce(p.accent, onSpeech); st.rec = r._done ? null : r; return render(); }
    case 'skipspeak': st.srFail = true; return render();
    case 'self': st.ans = {}; return grade(v === '1');
    case 'accent': p.accent = v; touch(p); render(); return speak(v === 'en-GB' ? 'Hello, this is the British voice.' : 'Hi, this is the American voice.');
    case 'slow': p.slow = v === '1'; touch(p); return render();
    case 'testvoice': return speak('Welcome to Daily English. Let’s practise together every day.');
    case 'goal': p.goal = +v; touch(p); return render();
    case 'biz': p.biz = !p.biz; touch(p); return render();
    case 'editname': st.editName = true; return render();
    case 'resetprog': if (confirm('Effacer toute la progression de ' + p.name + ' ? (XP, leçons, révisions)')) { Object.assign(p, { days: {}, done: {}, srs: {}, skills: {} }); touch(p); toast('Progression remise à zéro'); } return;
    case 'delprof': if (confirm('Supprimer définitivement le profil ' + p.name + ' ?')) { data.profiles = data.profiles.filter(x => x.id !== p.id); data.cur = null; save(); go(data.profiles.length ? 'pick' : 'welcome'); } return;
    case 'logout': return logout();
  }
}
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; act(el.dataset.a, el); });
document.addEventListener('change', e => { const el = e.target; if (el.dataset.c === 'level') { const p = cur(); p.level = +el.value; touch(p); toast('Niveau ' + LEVELS[p.level].id + ' sélectionné'); } });
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return; const el = e.target;
  if (el.id === 'ty') { e.preventDefault(); checkAnswer(); }
  else if (el.id === 'dc' && !e.shiftKey) { e.preventDefault(); checkAnswer(); }
  else if (st.screen === 'session' && st.ans && el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') { e.preventDefault(); next(); }
});
document.addEventListener('submit', e => {
  const f = e.target; e.preventDefault();
  if (f.dataset.f === 'create') { const n = document.getElementById('nm').value.trim(); if (!n) return; const np = newProfile(n.slice(0, 30)); data.profiles.push(np); data.cur = np.id; touch(np); go('start'); }
  if (f.dataset.f === 'rename') { const p = cur(), n = document.getElementById('rn').value.trim(); if (n) { p.name = n.slice(0, 30); touch(p); } st.editName = false; render(); }
  if (f.dataset.f === 'login') login(document.getElementById('l-mail').value.trim(), document.getElementById('l-pw').value);
  if (f.dataset.f === 'signup') signup(document.getElementById('su-name').value.trim(), document.getElementById('su-mail').value.trim(), document.getElementById('su-pw').value);
});

/* ---------- comptes utilisateurs (Firebase Authentication + Firestore) ----------
   Chaque compte a son propre document users/{uid}, lisible et modifiable par lui seul (règles Firestore). */
const FB_CONFIG = { apiKey: 'AIzaSyBCxLo0hkf9U4RrTBjcg6cUBIC3ycvSDik', authDomain: 'daily-englis.firebaseapp.com', projectId: 'daily-englis', storageBucket: 'daily-englis.firebasestorage.app', messagingSenderId: '305470560557', appId: '1:305470560557:web:990e0163a90054e3049ba4' }; // projet Firebase dédié « daily-englis »
const sync = { on: false, user: null, ready: false, lastJ: '', timer: null, err: '', info: '', busy: false, unsub: null, pendingName: null, link: null };
const strip = p => { const { updatedAt, syncedAt, order, ...r } = p; return JSON.stringify(r); };
const accProfile = () => sync.user ? data.profiles.find(p => p.uid === sync.user.uid) : null;
const uref = uid => sync.fs.doc(sync.db, 'users', uid);
const AUTH_ERR = {
  'auth/email-already-in-use': 'Un compte existe déjà avec cet e-mail. Connectez-vous.',
  'auth/invalid-email': 'Adresse e-mail invalide.',
  'auth/weak-password': 'Mot de passe trop court (6 caractères minimum).',
  'auth/invalid-credential': 'E-mail ou mot de passe incorrect.', 'auth/wrong-password': 'E-mail ou mot de passe incorrect.', 'auth/user-not-found': 'Aucun compte avec cet e-mail.',
  'auth/too-many-requests': 'Trop de tentatives. Réessayez dans quelques minutes.',
  'auth/network-request-failed': 'Pas de connexion Internet.',
  'auth/requires-recent-login': 'Par sécurité, déconnectez-vous puis reconnectez-vous avant de supprimer le compte.'
};
const authErr = e => AUTH_ERR[(e && e.code) || ''] || 'Erreur (' + ((e && e.code) || 'inconnue') + ').';
function schedulePush() { if (!sync.user || !sync.ready) return; clearTimeout(sync.timer); sync.timer = setTimeout(push, 800); }
function push() {
  const p = accProfile(); if (!p) return; const j = strip(p); if (j === sync.lastJ) return; sync.lastJ = j;
  p.email = sync.user.email; p.syncedAt = 1;
  sync.fs.setDoc(uref(sync.user.uid), JSON.parse(JSON.stringify(p))).catch(e => { console.warn(e); sync.lastJ = ''; sync.err = 'Sauvegarde refusée par le serveur (' + (e.code || 'erreur') + ').'; render(); });
}
function afterLogin() {
  const p = accProfile(); sync.busy = false; st.linkGuest = null;
  if (p) { data.cur = p.id; save(); if (['login', 'signup', 'welcome', 'pick', 'guest'].includes(st.screen)) { toast('Connecté : progression sauvegardée'); go(p.level == null ? 'start' : 'home'); } }
}
function listenUser(u) {
  sync.ready = false;
  sync.unsub = sync.fs.onSnapshot(uref(u.uid), { includeMetadataChanges: true }, snap => {
    const r = snap.exists() ? snap.data() : null;
    if (!sync.ready) {
      if (!r && snap.metadata.fromCache) return; // attendre la réponse du serveur avant de créer quoi que ce soit
      sync.ready = true; let local = accProfile();
      if (!r) { // compte sans données : on y rattache le profil invité choisi, sinon on crée un profil
        if (!local) {
          const g = sync.link && data.profiles.find(p => p.id === sync.link && !p.uid);
          if (g) { local = g; local.uid = u.uid; if (sync.pendingName) local.name = sync.pendingName; }
          else { local = newProfile(sync.pendingName || u.displayName || (u.email || 'Moi').split('@')[0]); local.uid = u.uid; data.profiles.push(local); }
        }
        local.updatedAt = Date.now(); sync.lastJ = ''; save(); push();
      } else if (local && (local.updatedAt || 0) > (r.updatedAt || 0)) { sync.lastJ = ''; push(); }
      else {
        const np = Object.assign({}, r, { uid: u.uid });
        const i = local ? data.profiles.indexOf(local) : -1; if (i >= 0) data.profiles[i] = np; else data.profiles.push(np);
        sync.lastJ = strip(np); save();
      }
      sync.link = null; sync.pendingName = null; afterLogin(); return;
    }
    const local = accProfile();
    if (r && local && (r.updatedAt || 0) > (local.updatedAt || 0) && !(st.screen === 'session' && data.cur === local.id)) {
      const np = Object.assign({}, r, { uid: u.uid, id: local.id }); data.profiles[data.profiles.indexOf(local)] = np; sync.lastJ = strip(np); save();
      if (st.screen !== 'session') render();
    }
  }, err => { console.warn(err); sync.busy = false; sync.err = 'Accès aux données refusé (' + (err.code || 'erreur') + ').'; render(); });
}
async function startSync() {
  if (!FB_CONFIG) return;
  try {
    const base = 'https://www.gstatic.com/firebasejs/10.12.2/';
    const [appM, authM, fs] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
    const app = appM.initializeApp(FB_CONFIG), auth = authM.getAuth(app); auth.languageCode = 'fr'; let db;
    try { db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); } catch (e) { db = fs.getFirestore(app); }
    Object.assign(sync, { fs, db, auth, authM, on: true });
    authM.onAuthStateChanged(auth, u => {
      if (sync.unsub) { sync.unsub(); sync.unsub = null; }
      sync.user = u; sync.ready = false; if (u) listenUser(u);
      if (st.screen !== 'session') render();
    });
    if (st.screen !== 'session') render();
  } catch (e) { console.warn(e); sync.on = false; }
}
async function signup(name, mail, pw) {
  if (!sync.on || sync.busy) return; if (!name) { sync.err = 'Indiquez votre prénom.'; return render(); }
  sync.err = ''; sync.busy = true; sync.pendingName = name.slice(0, 30); sync.link = st.linkGuest || null; render();
  try { const c = await sync.authM.createUserWithEmailAndPassword(sync.auth, mail, pw); try { await sync.authM.updateProfile(c.user, { displayName: sync.pendingName }); } catch (e) {} }
  catch (e) { sync.busy = false; sync.err = authErr(e); render(); }
}
async function login(mail, pw) {
  if (!sync.on || sync.busy) return; sync.err = ''; sync.info = ''; sync.busy = true; st.mail = mail;
  const c = cur(); sync.link = c && !c.uid ? c.id : null; sync.pendingName = null; render();
  try { await sync.authM.signInWithEmailAndPassword(sync.auth, mail, pw); }
  catch (e) { sync.busy = false; sync.err = authErr(e); render(); }
}
async function forgot() {
  const el = document.getElementById('l-mail'), mail = el ? el.value.trim() : ''; sync.info = '';
  if (!mail) { sync.err = 'Saisissez d’abord votre e-mail ci-dessus.'; return render(); }
  st.mail = mail;
  try { await sync.authM.sendPasswordResetEmail(sync.auth, mail); sync.err = ''; sync.info = 'E-mail de réinitialisation envoyé à ' + mail + ' (pensez à vérifier les spams).'; }
  catch (e) { sync.err = authErr(e); }
  render();
}
async function logout() {
  if (!confirm('Se déconnecter ? Votre progression reste sauvegardée dans votre compte.')) return;
  push();
  try { await sync.authM.signOut(sync.auth); } catch (e) {}
  data.profiles = data.profiles.filter(p => !p.uid); data.cur = null; save(); go(data.profiles.length ? 'pick' : 'welcome');
}
async function deleteAccount() {
  const p = cur(); if (!p || !p.uid || !sync.user) return;
  if (!confirm('Supprimer définitivement votre compte et toute votre progression ? Cette action est irréversible.')) return;
  try {
    await sync.fs.deleteDoc(uref(sync.user.uid)); if (sync.unsub) { sync.unsub(); sync.unsub = null; }
    await sync.authM.deleteUser(sync.auth.currentUser);
    data.profiles = data.profiles.filter(x => x.id !== p.id); data.cur = null; save(); toast('Compte supprimé'); go(data.profiles.length ? 'pick' : 'welcome');
  } catch (e) { sync.err = authErr(e); render(); if (sync.user && !sync.unsub) listenUser(sync.user); }
}
function accountCard(p) {
  if (p.uid) return `<div class="card"><h3>☁️ Compte</h3><p class="small muted">${esc(p.email || (sync.user && sync.user.email) || '')}</p>
    <p class="small">${sync.user && sync.user.uid === p.uid ? (sync.ready ? '✔ Progression sauvegardée automatiquement' : 'Synchronisation…') : 'Hors ligne : la sauvegarde reprendra à la prochaine connexion.'}</p>
    ${sync.err ? `<p class="err">${esc(sync.err)}</p>` : ''}<div class="acts"><button class="btn ghost sm" data-a="logout">Se déconnecter</button></div></div>`;
  if (!accountsReady()) return `<div class="card"><h3>☁️ Compte</h3><p class="small muted">${accountsMsg()}</p></div>`;
  return `<div class="card"><h3>☁️ Sauvegarder ma progression</h3><p class="small muted">Ce profil est enregistré uniquement sur cet appareil. Créez un compte pour le sauvegarder et le retrouver partout.</p>
    <div class="acts"><button class="btn sm" data-a="savegrogress">Créer un compte</button><button class="btn ghost sm" data-a="gologin">Se connecter</button></div></div>`;
}

/* ---------- démarrage ---------- */
if (data.profiles.length === 1 && !data.cur) data.cur = data.profiles[0].id;
render();
startSync();
if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
window.__DE = { align, norm, data: () => data, st };
})();
