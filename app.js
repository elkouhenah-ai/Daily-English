/* Daily English by AEK — application (PWA, sans dépendance) — v2 inspirée de Busuu */
(function () {
'use strict';
const UNITS = window.DE_UNITS, LEVELS = window.DE_LEVELS, PLACE = window.DE_PLACEMENT, EXTRA = window.DE_EXTRA || {};
const UMAP = {}; UNITS.forEach(u => UMAP[u.id] = u);
const LESSONS = [
  { t: 'Vocabulaire', ic: '📘', min: 5, d: 'Fiches, paires, écoute, orthographe' },
  { t: 'Grammaire', ic: '✏️', min: 4, d: 'Règle expliquée + exercices' },
  { t: 'Situation', ic: '💬', min: 5, d: 'Dialogue, compréhension, lecture' },
  { t: 'Prononciation & dictée', ic: '🎧', min: 5, d: 'Dictées mot à mot, répéter' },
  { t: 'Expression', ic: '🗣️', min: 6, d: 'Jeu de rôle oral + production écrite' }
];
const NL = LESSONS.length;
const SKILLS = { vocab: 'Vocabulaire', grammar: 'Grammaire', listening: 'Compréhension orale', reading: 'Compréhension écrite', writing: 'Écriture & dictée', speaking: 'Expression orale' };
const WHY = [['work', '💼', 'Travail', 'Réunions, clients, e-mails'], ['travel', '✈️', 'Voyage', 'Se débrouiller partout'], ['study', '🎓', 'Études / examen', 'Progresser méthodiquement'], ['culture', '🎬', 'Culture & loisirs', 'Films, lectures, échanges']];
const MINUTES = [[5, 15], [10, 30], [15, 45], [25, 75]];
const DAY = 864e5, IV = [0, 1, 3, 7, 16, 35, 90], KEY = 'daily-english-v1', VERSION = '2.0';
const $app = document.getElementById('app');
const uIcon = u => (EXTRA[u.id] || ['📗'])[0];

/* ---------- utilitaires ---------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuffle(a).slice(0, n);
const dkey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const startOfDay = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const fmtDate = d => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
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
    plan: null, days: {}, done: {}, srs: {}, skills: {}, fav: {}, certs: {}, created: Date.now(), updatedAt: Date.now() };
}
const fix = p => { p.fav = p.fav || {}; p.certs = p.certs || {}; p.days = p.days || {}; p.done = p.done || {}; p.srs = p.srs || {}; p.skills = p.skills || {}; return p; };
data.profiles.forEach(fix);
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
const doneOf = (p, uid) => p.done[uid] || [];
const lessonsDone = p => Object.values(p.done || {}).reduce((a, d) => a + d.filter(x => x != null).length, 0);
const unitDone = (p, u) => doneOf(p, u.id).slice(0, NL).filter(x => x != null).length;
function levelProgress(p, li) { const us = UNITS.filter(u => u.level === LEVELS[li].id); let d = 0; us.forEach(u => { d += unitDone(p, u); }); return Math.round(d / (us.length * NL) * 100); }
const levelLeft = (p, li) => UNITS.filter(u => u.level === LEVELS[li].id).reduce((a, u) => a + NL - unitDone(p, u), 0);

/* ---------- répétition espacée (boîtes de Leitner) ---------- */
const itemOk = id => { const [u, c] = id.split(':'); const U = UMAP[u]; if (!U || !c) return false; const i = +c.slice(1); return c[0] === 'v' ? i < U.v.length : c[0] === 'g' ? i < U.g.q.length : c[0] === 's' ? i < U.s.length : false; };
function srsAdd(p, id) { if (id && !p.srs[id]) p.srs[id] = { b: 1, d: startOfDay(Date.now() + DAY) }; }
function srsWrong(p, id) { if (id) p.srs[id] = { b: 0, d: Date.now() }; }
function srsRight(p, id) { if (!id) return; const b = Math.min(6, ((p.srs[id] || {}).b || 0) + 1); p.srs[id] = { b, d: startOfDay(Date.now() + IV[b] * DAY) }; }
const due = p => Object.keys(p.srs).filter(id => p.srs[id].d <= Date.now() && itemOk(id)).sort((a, b) => p.srs[a].d - p.srs[b].d);
const wordsLearned = p => Object.keys(p.srs).filter(id => id.includes(':v') && p.srs[id].b >= 1).length;
const wordsMastered = p => Object.keys(p.srs).filter(id => id.includes(':v') && p.srs[id].b >= 4).length;
const strength = b => b == null ? -1 : b <= 1 ? 0 : b <= 3 ? 1 : 2; // 0 faible, 1 moyen, 2 fort
const STR = [['Faible', 'var(--ko)'], ['Moyen', 'var(--gold)'], ['Fort', 'var(--ok)']];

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
function speak(text, slow, vi) { if (!hasTTS || !text) return; try { speechSynthesis.cancel(); speechSynthesis.speak(utter(text, { slow, vi })); } catch (e) {} }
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
  let done = false; const r = new SR(); const fire = (a, b) => { r._done = true; cb(a, b); };
  r.lang = lang; r.interimResults = false; r.maxAlternatives = 3;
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
const lineOf = l => { const m = l.match(/^([A-C]):\s*(.*)$/); return m ? { who: m[1], text: m[2] } : { who: 'A', text: l }; };
function vocabPool(u, i, key) {
  const own = u.v.map((_, j) => vp(u, j)).filter((_, j) => j !== i).map(o => o[key]);
  return own;
}
function exVocab(u, i, type) {
  const w = vp(u, i), id = u.id + ':v' + i;
  if (type === 'en2fr') return { t: 'mcq', skill: 'vocab', id, q: `Que signifie <b class="en">${esc(w.en)}</b> ?`, say: w.en, options: shuffle([w.fr, ...pick(vocabPool(u, i, 'fr'), 3)]), answer: w.fr, after: w.ex };
  if (type === 'fr2en') return { t: 'mcq', skill: 'vocab', id, q: `Comment dit-on « ${esc(w.fr)} » en anglais ?`, options: shuffle([w.en, ...pick(vocabPool(u, i, 'en'), 3)]), answer: w.en, after: w.ex };
  if (type === 'listen') return { t: 'mcq', skill: 'listening', id, q: 'Quel mot ou expression entendez-vous ?', audio: w.en, auto: 1, options: shuffle([w.en, ...pick(vocabPool(u, i, 'en'), 3)]), answer: w.en, after: w.ex };
  if (type === 'tf') { const right = Math.random() < 0.5, shown = right ? w.fr : pick(vocabPool(u, i, 'fr'), 1)[0]; return { t: 'mcq', skill: 'vocab', id, q: `Vrai ou faux ? <b class="en">${esc(w.en)}</b> signifie « ${esc(shown)} »`, say: w.en, options: ['Vrai', 'Faux'], answer: right ? 'Vrai' : 'Faux', after: `${w.en} = ${w.fr}`, noShuffle: 1 }; }
  if (type === 'spell' && /^[A-Za-z']{3,12}$/.test(w.en)) { const toks = w.en.split(''); return { t: 'order', join: '', skill: 'writing', id, q: `Épelez le mot qui signifie « ${esc(w.fr)} »`, audio: w.en, toks, sh: shuffleIdx(toks), answer: w.en, after: w.ex }; }
  return { t: 'type', skill: 'writing', id, q: `Écrivez en anglais : « ${esc(w.fr)} »`, answer: w.en, hint: `Commence par « ${w.en[0]} » · ${w.en.length} caractères`, after: w.ex };
}
function shuffleIdx(toks) { let sh = shuffle(toks.map((_, i) => i)), k = 0; while (toks.length > 1 && sh.every((x, i) => toks[x] === toks[i]) && k++ < 10) sh = shuffle(sh); return sh; }
function exMatch(u, idx) { return { t: 'match', skill: 'vocab', q: 'Associez chaque mot à sa traduction', pairs: idx.map(i => ({ en: vp(u, i).en, fr: vp(u, i).fr, id: u.id + ':v' + i })), L: shuffle(idx.map((_, k) => k)), R: shuffle(idx.map((_, k) => k)) }; }
function exGrammar(u, i) { const g = gp(u, i); return { t: 'mcq', skill: 'grammar', id: u.id + ':g' + i, q: 'Complétez la phrase :', sent: g.q, options: shuffle(g.opts), answer: g.a, after: fill(g.q, g.a) }; }
function exOrder(sentence, skill, id) { const toks = sentence.replace(/[.?!]+$/, '').split(/\s+/); return { t: 'order', skill, id, q: 'Remettez les mots dans l’ordre :', toks, sh: shuffleIdx(toks), answer: toks.join(' '), after: sentence }; }
function exComp(u, s, skill) { const c = qp(s); return { t: 'mcq', skill, q: c.q, en: 1, options: shuffle(c.opts), answer: c.a, unit: u.id }; }
function exGapLine(u) {
  const lines = u.d.l.map(lineOf), words = lines.flatMap(l => l.text.split(/\s+/)).map(w => w.replace(/[^A-Za-z'-]/g, '')).filter(w => w.length >= 4 && /^[a-z]/.test(w));
  const cand = shuffle(lines.filter(l => l.text.split(/\s+/).length >= 5));
  for (const l of cand) {
    const ws = l.text.split(/\s+/), ks = shuffle(ws.map((w, i) => i).filter(i => /^[a-z][a-z'-]{3,}$/.test(ws[i].replace(/[.,?!]$/, ''))));
    if (!ks.length) continue; const k = ks[0], target = ws[k].replace(/[.,?!]$/, ''), punct = ws[k].slice(target.length);
    const dis = shuffle([...new Set(words.filter(w => w.toLowerCase() !== target.toLowerCase()))]).slice(0, 2); if (dis.length < 2) continue;
    const sent = ws.map((w, i) => i === k ? '___' + punct : w).join(' ');
    return { t: 'mcq', skill: 'listening', q: 'Écoutez la réplique et complétez :', sent, audio: l.text, auto: 1, options: shuffle([target, ...dis]), answer: target, after: l.text };
  }
  return null;
}
function rolePlay(u) {
  const lines = u.d.l.map(lineOf), roles = [...new Set(lines.map(l => l.who))], me = roles.includes('B') ? 'B' : 'A', it = [];
  lines.forEach((l, i) => { if (l.who !== me) return; const prev = lines.slice(0, i).reverse().find(x => x.who !== me); it.push({ t: 'speak', skill: 'speaking', role: me, sentence: l.text, partner: prev ? prev.text : null, audio: prev ? prev.text : null, auto: prev ? 1 : 0 }); });
  return it.slice(0, 3);
}
function exWrite(u) { const x = EXTRA[u.id] || ['', 'Écrivez quelques phrases sur le thème de l’unité.', u.s.join(' ')]; return { t: 'write', skill: 'writing', unit: u.id, prompt: x[1], model: x[2], kw: u.v.map(v => v.split('|')[0]) }; }
function buildLesson(u, L) {
  const it = [];
  if (L === 0) {
    const order = shuffle([...u.v.keys()]);
    order.forEach(i => it.push({ t: 'card', unit: u.id, i }));
    it.push(exMatch(u, order.slice(0, 4)), exMatch(u, order.slice(4, 8)));
    const types = ['en2fr', 'fr2en', 'listen', 'tf', 'spell', 'type'];
    shuffle(order).slice(0, 6).forEach((i, k) => it.push(exVocab(u, i, types[k])));
  } else if (L === 1) {
    it.push({ t: 'info', kind: 'rule', unit: u.id });
    shuffle([...u.g.q.keys()]).forEach(i => it.push(exGrammar(u, i)));
    pick([...u.g.q.keys()], 2).forEach(i => { const g = gp(u, i); it.push(exOrder(fill(g.q, g.a), 'grammar', null)); });
  } else if (L === 2) {
    it.push({ t: 'info', kind: 'dialog', unit: u.id });
    u.d.q.forEach(s => it.push(exComp(u, s, 'listening')));
    const g = exGapLine(u); if (g) it.push(g);
    it.push({ t: 'info', kind: 'reading', unit: u.id });
    u.r.q.forEach(s => it.push(exComp(u, s, 'reading')));
  } else if (L === 3) {
    u.s.forEach((s, i) => it.push({ t: 'dict', skill: 'writing', id: u.id + ':s' + i, sentence: s }));
    u.s.forEach(s => it.push({ t: 'speak', skill: 'speaking', sentence: s }));
  } else {
    it.push({ t: 'info', kind: 'role', unit: u.id });
    rolePlay(u).forEach(x => it.push(x));
    it.push(exWrite(u));
  }
  return it;
}
function exFromId(id, k) {
  const [uid, c] = id.split(':'), u = UMAP[uid], i = +c.slice(1);
  if (c[0] === 'v') return exVocab(u, i, ['en2fr', 'fr2en', 'listen', 'type', 'tf', 'spell'][k % 6]);
  if (c[0] === 'g') return exGrammar(u, i);
  return k % 2 ? exOrder(u.s[i], 'writing', id) : { t: 'dict', skill: 'writing', id, sentence: u.s[i] };
}
function buildCheckpoint(li) {
  const us = UNITS.filter(u => u.level === LEVELS[li].id), it = [];
  const gs = shuffle(us.flatMap(u => u.g.q.map((_, i) => [u, i]))).slice(0, 8); gs.forEach(([u, i]) => it.push(exGrammar(u, i)));
  const vs = shuffle(us.flatMap(u => u.v.map((_, i) => [u, i]))).slice(0, 7); vs.forEach(([u, i], k) => it.push(exVocab(u, i, ['en2fr', 'fr2en', 'listen', 'type', 'en2fr', 'fr2en', 'type'][k])));
  shuffle(us).slice(0, 3).forEach(u => it.push(exComp(u, pick(u.r.q, 1)[0], 'reading')));
  shuffle(us).slice(0, 2).forEach(u => it.push(exComp(u, pick(u.d.q, 1)[0], 'listening')));
  return shuffle(it);
}
function nextLesson(p) {
  const lv = LEVELS[p.level || 0].id; let us = UNITS.filter(u => u.level === lv);
  if (p.biz) us = [...us.filter(u => u.biz), ...us.filter(u => !u.biz)];
  for (const u of us) { const d = doneOf(p, u.id); for (let L = 0; L < NL; L++) if (d[L] == null) return { u, L }; }
  return null;
}

/* ---------- état de l'interface ---------- */
const st = { screen: 'home', tab: null, bizOnly: false, sess: null, ans: null, toast: null, showText: false, plres: null, editName: false, rtab: 'words', rf: 'all', rq: '', open: {} };
function go(screen) { stopAudio(); st.picked = []; st.srMsg = ''; st.rec = null; st.screen = screen; render(); window.scrollTo(0, 0); }
function toast(m) { st.toast = m; render(); clearTimeout(toast.t); toast.t = setTimeout(() => { st.toast = null; render(); }, 2200); }

/* ---------- séances ---------- */
function startSession(o) { st.sess = Object.assign({ i: 0, ok: 0, n: 0, xp: 0 }, o); st.ans = null; st.mt = null; st.showText = false; go('session'); autoPlay(); }
function startLesson(uid, L) { const u = UMAP[uid]; if (!u) return; startSession({ kind: 'lesson', unit: uid, L, title: `${u.t} · ${LESSONS[L].t}`, items: buildLesson(u, L) }); }
function startReviewIds(ids, title) {
  ids = ids.filter(itemOk); if (!ids.length) { toast('Rien à réviser ici pour le moment.'); return; }
  startSession({ kind: 'review', title, items: ids.map((id, k) => exFromId(id, k + Math.floor(Math.random() * 6))) });
}
function startReview(free) { const p = cur(); startReviewIds(free ? pick(Object.keys(p.srs).filter(itemOk), 12) : due(p).slice(0, 15), free ? 'Révision libre' : 'Révision intelligente'); }
function startGrammarPractice(uid) { const u = UMAP[uid]; const it = shuffle([...u.g.q.keys()]).map(i => exGrammar(u, i)); pick([...u.g.q.keys()], 2).forEach(i => { const g = gp(u, i); it.push(exOrder(fill(g.q, g.a), 'grammar', null)); }); startSession({ kind: 'review', title: 'Grammaire · ' + u.g.t, items: it }); }
function startCheckpoint(li) { startSession({ kind: 'checkpoint', li, title: `Bilan de niveau ${LEVELS[li].id}`, items: buildCheckpoint(li) }); }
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
function autoPlay() { const ex = curEx(); if (!ex || st.ans) return; if (ex.t === 'card') { const u = UMAP[ex.unit]; speak(vp(u, ex.i).en); } else if (ex.auto) speak(ex.audio, false, ex.partner ? 1 : 0); else if (ex.t === 'dict') speak(ex.sentence); }
function grade(ok, extra) {
  const s = st.sess, ex = curEx(), p = cur(); st.ans = Object.assign(st.ans || {}, { done: 1, ok }, extra || {});
  if (s.kind === 'placement') { s.hist.push({ lvl: ex.lvl, ok }); s.lvl = ok ? Math.min(4, s.lvl + 1) : Math.max(0, s.lvl - 1); render(); return; }
  if (!ex.retry) {
    s.n++; if (ok) { s.ok++; s.xp += 2; }
    recSkill(p, ex.skill, ok);
    const ids = ex.t === 'match' ? ex.pairs.map(x => x.id) : ex.id ? [ex.id] : [];
    ids.forEach(id => { const bad = ex.t === 'match' ? (st.ans.bad || []).includes(id) : !ok; if (bad) srsWrong(p, id); else if (s.kind !== 'lesson') srsRight(p, id); else srsAdd(p, id); });
    if (!ok && s.kind !== 'checkpoint' && ['mcq', 'type', 'order'].includes(ex.t)) s.items.push(Object.assign({}, ex, { retry: 1, options: ex.options && !ex.noShuffle ? shuffle(ex.options) : ex.options }));
    save();
  }
  if (ok && ex.after && ex.t !== 'write') speak(ex.after);
  render();
}
function next() {
  const s = st.sess; stopAudio(); st.ans = null; st.mt = null; st.showText = false; st.picked = []; st.srMsg = ''; st.rec = null;
  if (s.kind === 'placement') {
    if (s.hist.length >= s.total) return finishPlacement();
    s.items.push(placeItem()); s.i++; render(); autoPlay(); window.scrollTo(0, 0); return;
  }
  s.i++; if (s.i >= s.items.length) return finish();
  render(); autoPlay(); window.scrollTo(0, 0);
}
function finish() {
  const s = st.sess, p = cur(); const pct = s.n ? Math.round(s.ok / s.n * 100) : 100;
  let bonus = s.kind === 'checkpoint' ? 15 : 5; if (s.n && s.ok === s.n) bonus += 5;
  if (s.kind === 'lesson') { const d = p.done[s.unit] = (p.done[s.unit] || []).slice(); while (d.length < NL) d.push(null); d[s.L] = Math.max(d[s.L] || 0, pct); }
  let cert = null;
  if (s.kind === 'checkpoint' && pct >= 80) { const id = LEVELS[s.li].id, old = p.certs[id]; if (!old || old.score < pct) p.certs[id] = { score: pct, date: dkey() }; cert = id; }
  const before = xpDay(p); addXP(p, s.xp + bonus, s.kind === 'lesson' ? 1 : 0); touch(p);
  st.result = { pct, xp: s.xp + bonus, goalHit: before < p.goal && xpDay(p) >= p.goal, kind: s.kind, unit: s.unit, L: s.L, li: s.li, cert };
  st.sess = null; go('done');
}
function finishPlacement() {
  const h = st.sess.hist.slice(5); const avg = h.reduce((a, x) => a + x.lvl, 0) / h.length;
  const per = [0, 1, 2, 3, 4].map(l => { const x = st.sess.hist.filter(y => y.lvl === l); return { n: x.length, ok: x.filter(y => y.ok).length }; });
  let lvl = Math.floor(avg + 1e-9); if (st.sess.hist.slice(-3).every(x => x.ok && x.lvl === 4)) lvl = 4;
  st.plres = { lvl: Math.max(0, Math.min(4, lvl)), per }; st.sess = null; go('plres');
}
function quit() {
  if (st.sess && st.sess.kind !== 'placement' && st.sess.n > 0 && !confirm('Quitter la séance ? La progression de cette séance ne sera pas enregistrée.')) return;
  st.sess = null; go('home');
}

/* ---------- rendu ---------- */
function render() {
  const p = cur();
  const free = ['welcome', 'signup', 'login', 'guest'];
  if (!data.profiles.length && !free.includes(st.screen)) st.screen = 'welcome';
  else if (data.profiles.length && !p && !free.includes(st.screen) && st.screen !== 'pick') st.screen = 'pick';
  else if (p && p.level == null && !['start', 'session', 'plres', 'pick', 'plan', ...free].includes(st.screen)) st.screen = 'start';
  if (p) fix(p);
  const V = { welcome, signup: signupScreen, login: loginScreen, guest: guestScreen, pick: pickScreen, start, plan: planScreen, home, path, review, rule: ruleScreen, stats, settings, session, done, plres, cert: certScreen }[st.screen] || home;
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
const ring = (pct, size = 44, label) => `<div class="mring" style="--p:${pct};width:${size}px;height:${size}px"><div>${label != null ? label : pct + '%'}</div></div>`;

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

/* ----- plan d'étude ----- */
function planScreen(p) {
  const pl = st.draft || p.plan || { why: p.biz ? 'work' : null, days: 5, min: 10 };
  st.draft = pl;
  return `<div class="top">${p.plan ? `<button class="x" data-a="nav" data-v="settings" aria-label="Retour">‹</button>` : '<span></span>'}<div class="brand">Daily <span>English</span></div><span style="width:38px"></span></div>
  <h1>Votre plan d’étude</h1><p class="muted small">Un objectif clair et un rythme régulier sont les clés de la progression.</p>
  <div class="card" style="margin-top:12px"><h3>Pourquoi apprenez-vous l’anglais ?</h3><div class="grid2" style="margin-top:10px">${WHY.map(w => `<button class="choice ${pl.why === w[0] ? 'on' : ''}" data-a="pwhy" data-v="${w[0]}"><span class="emo">${w[1]}</span><b>${w[2]}</b><small>${w[3]}</small></button>`).join('')}</div></div>
  <div class="card"><h3>Combien de jours par semaine ?</h3><div class="seg" style="margin-top:10px">${[3, 5, 7].map(d => `<button class="${pl.days === d ? 'on' : ''}" data-a="pdays" data-v="${d}">${d} jours</button>`).join('')}</div>
  <h3 style="margin-top:16px">Combien de temps par jour ?</h3><div class="seg" style="margin-top:10px">${MINUTES.map(m => `<button class="${pl.min === m[0] ? 'on' : ''}" data-a="pmin" data-v="${m[0]}">${m[0]} min</button>`).join('')}</div>
  <p class="small muted" style="margin-top:10px">Objectif quotidien : <b>${(MINUTES.find(m => m[0] === pl.min) || MINUTES[1])[1]} XP</b> (≈ ${Math.max(1, Math.round((MINUTES.find(m => m[0] === pl.min) || MINUTES[1])[1] / 22))} leçon${pl.min > 10 ? 's' : ''} par jour).</p></div>
  <button class="btn wide" data-a="saveplan"${pl.why ? '' : ' disabled'}>Valider mon plan</button>${pl.why ? '' : '<p class="small muted center">Choisissez votre objectif principal.</p>'}`;
}
function planSummary(p) {
  const pl = p.plan; if (!pl) return null;
  const li = p.level, left = levelLeft(p, li), perWeek = pl.days * Math.max(1, Math.round(p.goal / 22));
  const weeks = left ? Math.ceil(left / perWeek) : 0; const end = addDays(new Date(), weeks * 7);
  return { left, end, weeks, why: WHY.find(w => w[0] === pl.why) || WHY[0] };
}
function weekRow(p) {
  const today = new Date(), dow = (today.getDay() + 6) % 7, mon = addDays(today, -dow), J = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  let met = 0; const cells = J.map((j, i) => { const d = addDays(mon, i), x = xpDay(p, dkey(d)), ok = x >= p.goal, part = x > 0 && !ok; if (ok) met++;
    return `<div class="wd ${ok ? 'ok' : part ? 'part' : ''} ${i === dow ? 'today' : ''}"><i>${ok ? '✓' : ''}</i><span>${j}</span></div>`; }).join('');
  return { html: `<div class="week">${cells}</div>`, met };
}

/* ----- accueil ----- */
function home(p) {
  const g = Math.min(100, Math.round(xpDay(p) / p.goal * 100)), nx = nextLesson(p), n = due(p).length, s = streak(p), h = new Date().getHours();
  const hello = h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir', wk = weekRow(p), ps = planSummary(p);
  let cont;
  if (nx) cont = `<div class="card hero-card"><div class="row"><div class="uic big">${uIcon(nx.u)}</div><div class="grow"><div class="row" style="gap:6px"><span class="badge lv">${nx.u.level}</span>${nx.u.biz ? '<span class="badge biz">Business</span>' : ''}</div>
    <h2 style="margin-top:6px">${esc(nx.u.t)}</h2><p class="muted small">${esc(nx.u.en)}</p></div></div>
    <div class="row" style="margin-top:12px"><span class="les-ic">${LESSONS[nx.L].ic}</span><div class="grow small"><b>Leçon ${nx.L + 1}/${NL} · ${LESSONS[nx.L].t}</b><div class="muted">${LESSONS[nx.L].d} · ${LESSONS[nx.L].min} min</div></div></div>
    <button class="btn wide" style="margin-top:12px" data-a="lesson" data-u="${nx.u.id}" data-l="${nx.L}">Continuer</button></div>`;
  else cont = `<div class="card hero-card"><h2>Niveau ${LEVELS[p.level].id} terminé 🎉</h2><p class="muted small">Passez le bilan de niveau pour obtenir votre certificat.</p>
    <div class="acts">${!p.certs[LEVELS[p.level].id] ? `<button class="btn" data-a="checkpoint" data-v="${p.level}">Bilan de niveau ${LEVELS[p.level].id}</button>` : ''}${p.level < 4 ? `<button class="btn ghost" data-a="setlevel" data-v="${p.level + 1}">Passer au niveau ${LEVELS[p.level + 1].id}</button>` : ''}</div></div>`;
  return `${topBar(p)}<h1>${hello} ${esc(p.name)}</h1><p class="muted" style="margin-bottom:14px">Niveau ${LEVELS[p.level].id} · ${LEVELS[p.level].name}${ps ? ' · ' + ps.why[1] + ' ' + ps.why[2] : ''}</p>
  <div class="card"><div class="row"><div class="ring" style="--p:${g}"><div><b>${xpDay(p)}</b><small>/ ${p.goal} XP</small></div></div>
  <div class="grow"><h3>${g >= 100 ? 'Objectif du jour atteint ✔' : 'Objectif du jour'}</h3><p class="small muted">${g >= 100 ? 'Bravo, votre série est préservée.' : `Encore ${p.goal - xpDay(p)} XP, environ ${Math.max(1, Math.ceil((p.goal - xpDay(p)) / 22))} leçon(s).`}</p>
  <p style="margin-top:6px"><span class="badge" style="background:var(--gold-soft);color:var(--gold)">🔥 ${s} jour${s > 1 ? 's' : ''} de suite</span></p></div></div>
  <div style="margin-top:14px"><div class="row small"><b class="grow">Ma semaine</b><span class="muted">Objectif atteint : ${wk.met}${p.plan ? ' / ' + p.plan.days : ''} j</span></div>${wk.html}</div>
  ${ps && ps.left ? `<p class="small muted" style="margin-top:10px">📅 À ce rythme, vous terminerez le niveau ${LEVELS[p.level].id} vers le <b>${fmtDate(ps.end)}</b>.</p>` : ''}</div>
  ${!p.plan ? `<div class="card" style="border-color:var(--accent)"><div class="row"><div class="grow"><h3>Créez votre plan d’étude</h3><p class="small muted">Objectif, jours et minutes par jour : l’appli estime quand vous atteindrez votre niveau.</p></div><button class="btn sm" data-a="editplan">Créer</button></div></div>` : ''}
  ${cont}
  <div class="card"><div class="row"><div class="uic">🧠</div><div class="grow"><h3>Révision intelligente</h3><p class="small muted">${n ? `${n} élément${n > 1 ? 's' : ''} à revoir avant de les oublier.` : 'Tout est à jour. Revenez demain !'}</p></div>
  <button class="btn ${n ? '' : 'ghost'} sm" data-a="review"${n ? '' : ' disabled'}>Réviser</button></div></div>
  ${!p.uid && accountsReady() && totalXP(p) > 0 ? `<div class="card" style="border-color:var(--accent)"><div class="row"><div class="grow"><h3>Sauvegardez votre progression</h3><p class="small muted">Créez un compte gratuit pour ne rien perdre et continuer sur vos autres appareils.</p></div><button class="btn sm" data-a="savegrogress">Créer un compte</button></div></div>` : ''}
  ${!p.tested ? `<div class="card"><div class="row"><div class="uic">🎯</div><div class="grow"><h3>Test de niveau</h3><p class="small muted">Vérifiez votre niveau en 5 minutes.</p></div><button class="btn ghost sm" data-a="placement">Faire le test</button></div></div>` : ''}
  <div class="kpi"><div><b>${wordsLearned(p)}</b><span>mots appris</span></div><div><b>${lessonsDone(p)}</b><span>leçons faites</span></div><div><b>${levelProgress(p, p.level)}%</b><span>du niveau ${LEVELS[p.level].id}</span></div></div>
  ${foot()}`;
}

/* ----- parcours ----- */
function path(p) {
  const li = st.tab == null ? p.level : st.tab, L = LEVELS[li], all = UNITS.filter(u => u.level === L.id); let us = all; if (st.bizOnly) us = us.filter(u => u.biz);
  const nx = nextLesson(p), cert = p.certs[L.id];
  return `${topBar(p, 'Parcours')}<div class="tabs">${LEVELS.map((l, i) => `<button class="tab ${i === li ? 'on' : ''}" data-a="tab" data-v="${i}">${l.id}${p.certs[l.id] ? ' ✓' : ''}</button>`).join('')}</div>
  <div class="card"><div class="row"><div class="grow"><h2>${L.id} · ${L.name}</h2><p class="small muted">${L.desc}</p></div>${ring(levelProgress(p, li), 58)}</div>
  <div class="row" style="margin-top:12px"><span class="grow small">Unités Business uniquement</span><button class="switch ${st.bizOnly ? 'on' : ''}" data-a="bizonly" aria-label="Business uniquement"></button></div>
  ${li !== p.level ? `<button class="btn line sm" style="margin-top:10px" data-a="setlevel" data-v="${li}">Définir ${L.id} comme mon niveau</button>` : ''}</div>
  ${us.map(u => { const d = doneOf(p, u.id), k = unitDone(p, u), open = st.open[u.id] != null ? st.open[u.id] : (nx && nx.u.id === u.id);
    return `<div class="card unit"><button class="uhead" data-a="toggleunit" data-v="${u.id}"><div class="uic">${uIcon(u)}</div><div class="grow" style="text-align:left"><div class="row" style="gap:6px"><span class="small muted">Unité ${all.indexOf(u) + 1}</span>${u.biz ? '<span class="badge biz">Business</span>' : ''}</div><h3>${esc(u.t)}</h3><p class="small muted">${esc(u.en)}</p></div>${ring(Math.round(k / NL * 100), 40, k === NL ? '✓' : k + '/' + NL)}</button>
    ${open ? `<div class="lrows">${LESSONS.map((l, i) => { const isNext = nx && nx.u.id === u.id && nx.L === i; return `<button class="lrow ${d[i] != null ? 'done' : ''} ${isNext ? 'next' : ''}" data-a="lesson" data-u="${u.id}" data-l="${i}"><span class="les-ic">${d[i] != null ? '✓' : l.ic}</span><div class="grow"><b>${l.t}</b><div class="small muted">${l.d} · ${l.min} min</div></div>${d[i] != null ? `<span class="sc">${d[i]}%</span>` : isNext ? '<span class="badge lv">Suivant</span>' : ''}</button>`; }).join('')}</div>` : ''}</div>`; }).join('')}
  <div class="card cp"><div class="row"><div class="uic">${cert ? '🏅' : '🏁'}</div><div class="grow"><h3>Bilan de niveau ${L.id}</h3><p class="small muted">${cert ? `Certificat obtenu le ${fmtDate(new Date(cert.date + 'T12:00:00'))} avec ${cert.score}%.` : '20 questions sur tout le niveau. 80 % pour obtenir le certificat.'}</p></div></div>
  <div class="acts"><button class="btn ${cert ? 'ghost' : ''} sm" data-a="checkpoint" data-v="${li}">${cert ? 'Repasser le bilan' : 'Passer le bilan'}</button>${cert ? `<button class="btn sm" data-a="showcert" data-v="${L.id}">Voir le certificat</button>` : ''}</div></div>
  ${foot()}`;
}

/* ----- révision : mots & grammaire ----- */
function vocabEntries(p) {
  const out = []; UNITS.forEach(u => u.v.forEach((_, i) => { const id = u.id + ':v' + i, s = p.srs[id]; if (s || p.fav[id]) out.push({ id, u, ...vp(u, i), b: s ? s.b : null, fav: !!p.fav[id] }); })); return out;
}
function vlistHTML(p) {
  const all = vocabEntries(p), q = (st.rq || '').trim().toLowerCase();
  let list = all.filter(e => st.rf === 'all' || (st.rf === 'fav' ? e.fav : e.b != null && strength(e.b) === +st.rf));
  if (q) list = list.filter(e => e.en.toLowerCase().includes(q) || e.fr.toLowerCase().includes(q));
  return list.length ? list.slice(0, 200).map(e => `<div class="it"><button class="mini" data-a="say" data-t="${esc(e.en)}">🔊</button><div class="grow"><b class="en">${esc(e.en)}</b> <span class="muted">— ${esc(e.fr)}</span><div class="small muted">${esc(e.u.level)} · ${esc(e.u.t)}</div></div>${e.b != null ? `<span class="str s${strength(e.b)}" title="${STR[strength(e.b)][0]}"><i></i><i></i><i></i></span>` : ''}<button class="star ${e.fav ? 'on' : ''}" data-a="fav" data-v="${e.id}" aria-label="Favori">${e.fav ? '★' : '☆'}</button></div>`).join('') : `<p class="small muted">${all.length ? 'Aucun mot pour ce filtre.' : 'Les mots apparaîtront ici dès votre première leçon de vocabulaire.'}</p>`;
}
function review(p) {
  const n = due(p).length, all = vocabEntries(p);
  const cnt = [0, 0, 0]; all.forEach(e => { if (e.b != null) cnt[strength(e.b)]++; });
  const weakIds = all.filter(e => e.b != null && strength(e.b) === 0).map(e => e.id), favIds = all.filter(e => e.fav).map(e => e.id);
  let body;
  if (st.rtab === 'words') body = `<div class="card"><div class="kpi">${STR.map((s, i) => `<div><b style="color:${s[1]}">${cnt[i]}</b><span>${s[0]}${cnt[i] > 1 ? 's' : ''}</span></div>`).join('')}</div>
    <div class="acts"><button class="btn ghost sm" data-a="revweak"${weakIds.length ? '' : ' disabled'}>Réviser les mots faibles (${weakIds.length})</button><button class="btn ghost sm" data-a="revfav"${favIds.length ? '' : ' disabled'}>⭐ Favoris (${favIds.length})</button></div></div>
    <input class="field" id="rq" placeholder="Rechercher un mot (anglais ou français)…" value="${esc(st.rq || '')}" autocomplete="off" style="margin-bottom:10px">
    <div class="chips">${[['all', 'Tous'], ['0', 'Faibles'], ['1', 'Moyens'], ['2', 'Forts'], ['fav', '⭐ Favoris']].map(f => `<button class="fchip ${st.rf === f[0] ? 'on' : ''}" data-a="rf" data-v="${f[0]}">${f[1]}</button>`).join('')}</div>
    <div class="card list" id="vlist">${vlistHTML(p)}</div>`;
  else body = LEVELS.map((l, li) => { const us = UNITS.filter(u => u.level === l.id); if (li > Math.max(p.level, 0) && !us.some(u => doneOf(p, u.id)[1] != null)) return '';
    return `<h3 style="margin:14px 0 8px">${l.id} · ${l.name}</h3><div class="card list">${us.map(u => { const bs = u.g.q.map((_, i) => p.srs[u.id + ':g' + i]).filter(Boolean); const sg = bs.length ? strength(Math.round(bs.reduce((a, x) => a + x.b, 0) / bs.length)) : -1;
      return `<button class="it rule-it" data-a="openrule" data-v="${u.id}"><div class="uic sm">✏️</div><div class="grow" style="text-align:left"><b>${esc(u.g.t)}</b><div class="small muted">${esc(u.t)}</div></div>${sg >= 0 ? `<span class="str s${sg}"><i></i><i></i><i></i></span>` : '<span class="small muted">—</span>'}</button>`; }).join('')}</div>`; }).join('');
  return `${topBar(p, 'Révision')}<div class="card review-hero"><div class="row"><div class="grow"><div class="big">${n}</div><p class="muted small">élément${n > 1 ? 's' : ''} à revoir maintenant</p></div><div class="uic big">🧠</div></div>
  <button class="btn wide" style="margin-top:10px" data-a="review"${n ? '' : ' disabled'}>Lancer la révision intelligente</button>
  <button class="btn ghost wide" style="margin-top:8px" data-a="freereview"${Object.keys(p.srs).length ? '' : ' disabled'}>Révision libre</button>
  <p class="small muted" style="margin-top:8px">Les erreurs reviennent le jour même ; les bonnes réponses s’espacent (1, 3, 7, 16, 35 puis 90 jours).</p></div>
  <div class="seg" style="margin-bottom:12px"><button class="${st.rtab === 'words' ? 'on' : ''}" data-a="rtab" data-v="words">Mots</button><button class="${st.rtab === 'grammar' ? 'on' : ''}" data-a="rtab" data-v="grammar">Grammaire</button></div>
  ${body}${foot()}`;
}
function ruleScreen(p) {
  const u = UMAP[st.ruleU]; if (!u) return review(p);
  return `<div class="top"><button class="x" data-a="nav" data-v="review" aria-label="Retour">‹</button><div class="brand">Daily <span>English</span></div><span style="width:38px"></span></div>
  <span class="badge lv">${u.level}</span><h1 style="margin-top:6px">${esc(u.g.t)}</h1><p class="small muted">Unité : ${esc(u.t)}</p>
  <div class="card rule" style="margin-top:12px">${u.g.x}</div>
  <h3 style="margin:6px 0 8px">Exemples</h3><div class="card list">${u.g.q.map((_, i) => { const g = gp(u, i), f = fill(g.q, g.a); return `<div class="it"><button class="mini" data-a="say" data-t="${esc(f)}">🔊</button><div class="grow">${esc(f).replace(esc(g.a), `<b class="en">${esc(g.a)}</b>`)}</div></div>`; }).join('')}</div>
  <button class="btn wide" data-a="gpractice" data-v="${u.id}">S’entraîner sur cette règle</button>`;
}

/* ----- progrès ----- */
function stats(p) {
  const days = [...Array(7)].map((_, i) => addDays(new Date(), i - 6)), vals = days.map(d => xpDay(p, dkey(d))), mx = Math.max(p.goal, ...vals) * 1.1;
  const J = ['D', 'L', 'M', 'M', 'J', 'V', 'S'], certs = Object.keys(p.certs);
  return `${topBar(p, 'Progrès')}<div class="kpi" style="margin-bottom:12px"><div><b>🔥 ${streak(p)}</b><span>série actuelle</span></div><div><b>${bestStreak(p)}</b><span>meilleure série</span></div><div><b>${totalXP(p)}</b><span>XP au total</span></div>
  <div><b>${wordsLearned(p)}</b><span>mots appris</span></div><div><b>${wordsMastered(p)}</b><span>mots maîtrisés</span></div><div><b>${lessonsDone(p)}</b><span>leçons</span></div></div>
  <div class="card"><h3>Certificats</h3>${certs.length ? `<div class="chips" style="margin-top:8px">${LEVELS.filter(l => p.certs[l.id]).map(l => `<button class="certchip" data-a="showcert" data-v="${l.id}">🏅 ${l.id} · ${p.certs[l.id].score}%</button>`).join('')}</div>` : '<p class="small muted">Réussissez un bilan de niveau (80 %) pour obtenir votre premier certificat.</p>'}</div>
  <div class="card"><h3>7 derniers jours</h3><div class="chart"><div class="goal" style="bottom:${p.goal / mx * 130 * 0.82 + 20}px"></div>${vals.map((v, i) => `<div class="c ${v >= p.goal ? 'met' : ''}"><small class="small muted">${v || ''}</small><i style="height:${v / mx * 82}%"></i><span>${J[days[i].getDay()]}</span></div>`).join('')}</div><p class="small muted" style="margin-top:6px">Pointillés : objectif de ${p.goal} XP par jour.</p></div>
  <div class="card"><h3>Précision par compétence</h3>${Object.keys(SKILLS).map(k => { const s = p.skills[k] || { ok: 0, n: 0 }, v = s.n ? Math.round(s.ok / s.n * 100) : 0; return `<div style="margin-top:12px"><div class="row small"><span class="grow">${SKILLS[k]}</span><b>${s.n ? v + '%' : '—'}</b><span class="muted">${s.n} rép.</span></div><div class="bar"><i style="width:${v}%"></i></div></div>`; }).join('')}</div>
  <div class="card"><h3>Progression par niveau</h3>${LEVELS.map((l, i) => `<div style="margin-top:12px"><div class="row small"><span class="grow"><b>${l.id}</b> ${l.name}${p.certs[l.id] ? ' 🏅' : ''}</span><b>${levelProgress(p, i)}%</b></div><div class="bar ok"><i style="width:${levelProgress(p, i)}%"></i></div></div>`).join('')}</div>${foot()}`;
}

/* ----- profil ----- */
function settings(p) {
  const ps = planSummary(p);
  return `${topBar(p, 'Profil')}<div class="card"><div class="row"><div class="avatar">${esc(p.name[0].toUpperCase())}</div><div class="grow">${st.editName ? `<form data-f="rename" class="row"><input class="field" id="rn" value="${esc(p.name)}" maxlength="30" autofocus><button class="btn sm" type="submit">OK</button></form>` : `<b>${esc(p.name)}</b><div class="small muted">Niveau ${LEVELS[p.level].id} · ${totalXP(p)} XP</div>`}</div>${st.editName ? '' : '<button class="btn ghost sm" data-a="editname">Renommer</button>'}</div>
  <div class="acts"><button class="btn ghost sm" data-a="switch">Changer de profil</button></div></div>
  <div class="card"><div class="row"><div class="grow"><h3>Plan d’étude</h3>${ps ? `<p class="small muted">${ps.why[1]} ${ps.why[2]} · ${p.plan.days} jours/semaine · ${p.plan.min} min/jour (${p.goal} XP)</p>` : '<p class="small muted">Aucun plan défini.</p>'}</div><button class="btn ghost sm" data-a="editplan">${ps ? 'Modifier' : 'Créer'}</button></div>
  <div class="row" style="margin-top:14px"><div class="grow"><b>Priorité Business English</b><div class="small muted">Les unités business passent en premier dans « Continuer ».</div></div><button class="switch ${p.biz ? 'on' : ''}" data-a="biz" aria-label="Priorité business"></button></div></div>
  <div class="card"><h3>Niveau</h3><select class="field" data-c="level" style="margin-top:8px">${LEVELS.map((l, i) => `<option value="${i}" ${i === p.level ? 'selected' : ''}>${l.id} · ${l.name}</option>`).join('')}</select>
  <div class="acts"><button class="btn line sm" data-a="placement">Refaire le test de niveau</button></div></div>
  <div class="card"><h3>Voix et prononciation</h3><p class="small muted">Accent</p><div class="seg">${[['en-GB', '🇬🇧 Britannique'], ['en-US', '🇺🇸 Américain']].map(a => `<button class="${p.accent === a[0] ? 'on' : ''}" data-a="accent" data-v="${a[0]}">${a[1]}</button>`).join('')}</div>
  <p class="small muted" style="margin-top:12px">Vitesse par défaut</p><div class="seg"><button class="${!p.slow ? 'on' : ''}" data-a="slow" data-v="0">Normale</button><button class="${p.slow ? 'on' : ''}" data-a="slow" data-v="1">Plus lente</button></div>
  <div class="acts"><button class="btn ghost sm" data-a="testvoice">▶ Tester la voix</button></div>
  ${hasTTS ? '' : '<p class="err">La synthèse vocale n’est pas disponible sur ce navigateur.</p>'}
  <p class="small muted" style="margin-top:8px">Chaque audio a un bouton « lent ». Les voix dépendent de l’appareil (iPhone : Réglages › Accessibilité › Contenu énoncé › Voix pour en ajouter).</p></div>
  ${accountCard(p)}
  <div class="card"><h3>Données</h3><div class="acts"><button class="btn danger sm" data-a="resetprog">Remettre à zéro la progression</button>${p.uid ? '<button class="btn danger sm" data-a="delaccount">Supprimer mon compte</button>' : '<button class="btn danger sm" data-a="delprof">Supprimer ce profil</button>'}</div></div>${foot()}`;
}

/* ----- séance ----- */
function sessHead(s) {
  const tot = s.kind === 'placement' ? s.total : s.items.length, done = s.kind === 'placement' ? s.hist.length : s.i;
  return `<div class="shead"><button class="x" data-a="quit" aria-label="Quitter">×</button><div class="prog"><i style="width:${Math.round(done / tot * 100)}%"></i></div><span class="small muted">${Math.min(done + 1, tot)}/${tot}</span></div>`;
}
const playBtns = (text, a = 'say') => `<div class="audio"><button class="play" data-a="${a}" data-t="${esc(text)}" aria-label="Écouter">${ICON.play}</button><button class="play slow" data-a="${a}" data-t="${esc(text)}" data-slow="1" aria-label="Écouter lentement">${ICON.slow}</button></div>`;
const sayMini = t => `<button class="mini" data-a="say" data-t="${esc(t)}" aria-label="Écouter">🔊</button>`;
const checkBar = (label, dis, a = 'check', cls = '') => `<div class="check"><div><button class="btn wide ${cls}" data-a="${a}"${dis ? ' disabled' : ''}>${label}</button></div></div>`;
function session() {
  const s = st.sess, ex = curEx(), p = cur(); if (!s || !ex) return home(p);
  let h = sessHead(s) + `<p class="small muted" style="margin:-8px 0 6px">${esc(s.title)}${ex.retry ? ' · deuxième essai' : ''}</p>`;
  const u = ex.unit && UMAP[ex.unit];
  if (ex.t === 'card') {
    const w = vp(u, ex.i), id = u.id + ':v' + ex.i, fav = p.fav[id];
    return h + `<p class="small muted">Nouveau mot</p><div class="fcard"><button class="star ${fav ? 'on' : ''}" data-a="fav" data-v="${id}" aria-label="Favori">${fav ? '★' : '☆'}</button>
      <div class="fen">${esc(w.en)}</div>${playBtns(w.en)}<div class="ffr">${esc(w.fr)}</div><div class="fex">${esc(w.ex)} ${sayMini(w.ex)}</div></div>` + checkBar('Continuer', false, 'next');
  }
  if (ex.t === 'info') {
    if (ex.kind === 'rule') h += `<p class="small muted">Règle de grammaire</p><h1>${esc(u.g.t)}</h1><div class="card rule" style="margin-top:12px">${u.g.x}</div><p class="small muted">Retrouvez cette fiche à tout moment dans Révision › Grammaire.</p>`;
    if (ex.kind === 'dialog') h += dialogBlock(u);
    if (ex.kind === 'reading') h += `<p class="small muted">Compréhension écrite</p><h1>${esc(u.r.t)}</h1><div class="card" style="margin-top:12px;font-size:1.05rem;line-height:1.7">${esc(u.r.x)}</div><div class="acts" style="margin-top:-4px">${sayMini(u.r.x)}<span class="small muted">écouter le texte</span></div>`;
    if (ex.kind === 'role') { const me = rolePlay(u)[0]; h += `<p class="small muted">Expression orale</p><h1>Jeu de rôle : ${esc(u.d.t)}</h1><div class="card"><p>Vous jouez le rôle <b>${me ? 'Speaker ' + me.role : ''}</b>. L’appli joue l’autre personnage : écoutez sa réplique, puis dites la vôtre au micro.</p><p class="small muted" style="margin-top:8px">${SR ? 'Votre prononciation est analysée mot à mot.' : 'La reconnaissance vocale n’est pas disponible sur ce navigateur : vous pourrez vous auto-évaluer.'}</p></div><div class="acts"><button class="btn ghost sm" data-a="dialog">▶ Réécouter le dialogue complet</button></div>`; }
    return h + checkBar('Continuer', false, 'next');
  }
  if (ex.t === 'mcq') {
    if (ex.unit && ex.skill === 'listening') h += `<div class="acts" style="margin:0 0 6px"><button class="btn ghost sm" data-a="dialog">▶ Réécouter le dialogue</button><button class="btn ghost sm" data-a="dialogslow">Lentement</button></div>`;
    if (ex.unit && ex.skill === 'reading') h += `<div class="card small" style="background:var(--soft)">${esc(u.r.x)}</div>`;
    h += `<div class="q">${ex.en ? esc(ex.q) : ex.q}${ex.say ? ' ' + sayMini(ex.say) : ''}</div>`;
    if (ex.audio) h += playBtns(ex.audio);
    if (ex.sent) h += `<div class="sent">${esc(ex.sent).replace('___', '<span class="gap"></span>')}</div>`;
    h += `<div class="opts ${ex.options.length === 2 ? 'two' : ''}">${ex.options.map((o, i) => { let c = ''; if (st.ans) { if (o === ex.answer) c = 'good'; else if (st.ans.pick === i) c = 'bad'; } return `<button class="opt ${c}" data-a="opt" data-v="${i}"${st.ans ? ' disabled' : ''}>${esc(o)}</button>`; }).join('')}</div>`;
  }
  if (ex.t === 'match') {
    const m = st.mt || (st.mt = { sel: null, done: [], bad: [], flash: null });
    h += `<div class="q">${ex.q}</div><div class="match"><div>${ex.L.map(k => `<button class="mt ${m.done.includes(k) ? 'ok' : ''} ${m.sel === k ? 'sel' : ''} ${m.flash && m.flash[0] === k ? 'ko' : ''}" data-a="ml" data-v="${k}"${m.done.includes(k) || st.ans ? ' disabled' : ''}>${esc(ex.pairs[k].en)}</button>`).join('')}</div>
      <div>${ex.R.map(k => `<button class="mt ${m.done.includes(k) ? 'ok' : ''} ${m.flash && m.flash[1] === k ? 'ko' : ''}" data-a="mr" data-v="${k}"${m.done.includes(k) || st.ans ? ' disabled' : ''}>${esc(ex.pairs[k].fr)}</button>`).join('')}</div></div>
      <p class="small muted" style="margin-top:10px">Touchez un mot anglais, puis sa traduction.</p>`;
  }
  if (ex.t === 'type') h += `<div class="q">${ex.q}</div><input class="field" id="ty" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Votre réponse en anglais" ${st.ans ? 'disabled' : 'autofocus'} value="${esc(st.ans ? st.ans.val : '')}"><p class="small muted" style="margin-top:8px">${esc(ex.hint)}</p>`;
  if (ex.t === 'order') {
    const picked = (st.ans && st.ans.picked) || st.picked || [], sp = ex.join === '';
    h += `<div class="q">${ex.q}</div>${ex.audio ? playBtns(ex.audio) : ''}<div class="tok ${sp ? 'spell' : ''}">${picked.map((k, j) => `<button class="chip" data-a="unpick" data-v="${j}"${st.ans ? ' disabled' : ''}>${esc(ex.toks[k])}</button>`).join('')}</div>
    <div class="tok pool ${sp ? 'spell' : ''}">${ex.sh.map(k => `<button class="chip ${picked.includes(k) ? 'used' : ''}" data-a="pickw" data-v="${k}"${st.ans ? ' disabled' : ''}>${esc(ex.toks[k])}</button>`).join('')}</div>`;
  }
  if (ex.t === 'dict') h += `<div class="q">Dictée : écrivez la phrase entendue</div>${playBtns(ex.sentence)}<textarea class="field" id="dc" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="Tapez ce que vous entendez…" ${st.ans ? 'disabled' : ''}>${esc(st.ans ? st.ans.val : '')}</textarea><p class="small muted" style="margin-top:6px">Majuscules et ponctuation ne comptent pas. Écoutez autant de fois que nécessaire.</p>`;
  if (ex.t === 'write') h += `<p class="small muted">Production écrite</p><div class="q">${esc(ex.prompt)}</div><p class="small muted">Écrivez 2 à 4 phrases en anglais et réutilisez le vocabulaire de l’unité.</p>
    <div class="chips" style="margin:8px 0">${ex.kw.map(k => `<span class="kw ${st.ans && st.ans.used && st.ans.used.includes(k) ? 'on' : ''}">${esc(k)}</span>`).join('')}</div>
    <textarea class="field" id="wr" style="min-height:140px" autocomplete="off" spellcheck="true" placeholder="Write here…" ${st.ans ? 'disabled' : ''}>${esc(st.ans ? st.ans.val : st.wdraft || '')}</textarea><p class="small muted" id="wc" style="margin-top:4px"></p>`;
  if (ex.t === 'speak') {
    if (ex.role) h += `<div class="q">Jeu de rôle : répondez</div>${ex.partner ? `<div class="dl A"><b>Votre interlocuteur</b><span>${esc(ex.partner)}</span> ${sayMini(ex.partner)}</div>` : ''}<div class="dl B"><b>Vous (Speaker ${ex.role})</b><span>${esc(ex.sentence)}</span></div><div class="acts">${sayMini(ex.sentence)}<span class="small muted">écouter le modèle</span></div>`;
    else h += `<div class="q">Prononciation : écoutez puis répétez</div><div class="sent">${esc(ex.sentence)}</div>${playBtns(ex.sentence)}`;
    if (!st.ans) h += SR && !st.srFail ? `<div class="center" style="margin:10px 0"><button class="play" style="width:76px;height:76px;margin:0 auto;${st.rec ? 'background:var(--ko)' : ''}" data-a="rec" aria-label="Parler">${ICON.mic}</button><p class="small muted">${st.rec ? 'Je vous écoute… parlez maintenant.' : 'Touchez le micro et dites la phrase.'}</p>${st.srMsg ? `<p class="err">${esc(st.srMsg)}</p>` : ''}</div>`
      : `<p class="small muted">Dites la phrase à voix haute${SR ? '' : ' (reconnaissance vocale non disponible sur ce navigateur)'}, puis évaluez-vous :</p><div class="acts"><button class="btn ok" data-a="self" data-v="1">Je l’ai bien dite</button><button class="btn ghost" data-a="self" data-v="0">À retravailler</button></div>`;
  }
  if (!st.ans) {
    if (['type', 'dict', 'write'].includes(ex.t)) h += checkBar('Vérifier', false);
    if (ex.t === 'order') h += checkBar('Vérifier', (st.picked || []).length !== ex.toks.length);
    if (ex.t === 'speak' && SR && !st.srFail) h += checkBar('Je ne peux pas parler maintenant', false, 'skipspeak', 'ghost');
  } else h += feedback(ex);
  return h + '<div style="height:190px"></div>';
}
function dialogBlock(u) {
  return `<p class="small muted">Situation réelle</p><h1>${esc(u.d.t)}</h1><p class="muted small">Écoutez d’abord sans lire, puis affichez le texte si besoin.</p>
  <div class="acts"><button class="btn" data-a="dialog">▶ Écouter le dialogue</button><button class="btn ghost" data-a="dialogslow">Lentement</button><button class="btn line" data-a="showtext">${st.showText ? 'Masquer' : 'Afficher'} le texte</button></div>
  <div class="card ${st.showText ? '' : 'blur'}" style="margin-top:12px">${u.d.l.map(l => { const m = lineOf(l); return `<div class="dl ${m.who}"><b>Speaker ${m.who}</b><span>${esc(m.text)}</span> ${st.showText ? sayMini(m.text) : ''}</div>`; }).join('')}</div>`;
}
function feedback(ex) {
  const a = st.ans, ok = a.ok; let body = '';
  if (ex.t === 'dict' || ex.t === 'speak') body = `${a.res ? wordsHTML(a.res) : ''}${a.res ? `<p class="small">${a.res.got}/${a.res.n} mots${ex.t === 'speak' && a.heard ? ` · entendu : « ${esc(a.heard)} »` : ''}</p>` : ''}${ex.t === 'dict' && !ok ? `<p class="small">Phrase correcte : <b>${esc(ex.sentence)}</b> ${sayMini(ex.sentence)}</p>` : ''}`;
  else if (ex.t === 'write') body = `<p class="small">${a.nw} mots · vocabulaire de l’unité utilisé : ${a.used.length ? a.used.map(esc).join(', ') : 'aucun'}</p><p class="small" style="margin-top:6px"><b>Modèle de réponse :</b> ${esc(ex.model)} ${sayMini(ex.model)}</p><p class="small muted">Comparez avec votre texte : structure, temps des verbes, mots de liaison.</p>`;
  else if (ex.t === 'match') body = ok ? '<p class="small">Toutes les paires du premier coup.</p>' : `<p class="small">${a.bad.length} erreur${a.bad.length > 1 ? 's' : ''} : ces mots reviendront en révision.</p>`;
  else if (!ok) body = `<p>Bonne réponse : <b>${esc(ex.answer)}</b></p>`;
  if (ex.after && ex.t !== 'write') body += `<p class="small">${esc(ex.after)} ${sayMini(ex.after)}</p>`;
  const title = ok ? pick(['Excellent !', 'Correct !', 'Très bien !', 'Parfait !'], 1)[0] : ex.t === 'write' ? 'À enrichir' : (ex.t === 'dict' || ex.t === 'speak') && a.res && a.res.recall >= .6 ? 'Presque !' : 'Pas tout à fait';
  return `<div class="fb ${ok ? 'okk' : 'kok'}"><div><h3>${st.sess.kind === 'placement' ? 'Réponse enregistrée' : title}</h3>${st.sess.kind === 'placement' ? '' : body}<button class="btn wide ${ok ? 'ok' : ''}" style="margin-top:10px" data-a="next">Continuer</button></div></div>`;
}
function done(p) {
  const r = st.result || {}, nx = nextLesson(p), cp = r.kind === 'checkpoint';
  const title = cp ? (r.cert ? `Niveau ${r.cert} validé 🏅` : 'Bilan terminé') : r.kind === 'review' ? 'Révision terminée' : 'Leçon terminée';
  return `<div class="hero"><div class="big">${r.pct}%</div><p class="muted">de bonnes réponses</p><h1 style="margin-top:14px">${title}</h1></div>
  <div class="kpi" style="margin:16px 0"><div><b>+${r.xp}</b><span>XP gagnés</span></div><div><b>${xpDay(p)}/${p.goal}</b><span>objectif du jour</span></div><div><b>🔥 ${streak(p)}</b><span>série</span></div></div>
  ${r.goalHit ? '<div class="card center"><h3>🎯 Objectif du jour atteint !</h3><p class="small muted">Revenez demain pour prolonger votre série.</p></div>' : ''}
  ${cp && !r.cert ? '<div class="card"><p class="small">Il faut 80 % pour obtenir le certificat. Vos erreurs ont été ajoutées à la révision : revoyez-les, puis retentez le bilan.</p></div>' : ''}
  ${r.pct < 70 && r.kind === 'lesson' ? '<div class="card"><p class="small">Les erreurs ont été ajoutées à votre <b>révision</b> : elles reviendront pour être consolidées.</p></div>' : ''}
  <div class="acts">${r.cert ? `<button class="btn wide" data-a="showcert" data-v="${r.cert}">Voir mon certificat</button>` : ''}
  ${nx && !cp ? `<button class="btn wide" data-a="lesson" data-u="${nx.u.id}" data-l="${nx.L}">Leçon suivante : ${esc(nx.u.t)} · ${LESSONS[nx.L].t}</button>` : ''}
  ${r.kind === 'lesson' ? `<button class="btn ghost wide" data-a="lesson" data-u="${r.unit}" data-l="${r.L}">Recommencer cette leçon</button>` : ''}
  <button class="btn line wide" data-a="nav" data-v="home">Retour à l’accueil</button></div>`;
}
function certScreen(p) {
  const id = st.certL, c = p.certs[id], L = LEVELS.find(l => l.id === id); if (!c || !L) return stats(p);
  return `<div class="top noprint"><button class="x" data-a="nav" data-v="stats" aria-label="Retour">‹</button><div class="brand">Daily <span>English</span></div><span style="width:38px"></span></div>
  <div class="certif"><div class="cbrand">DAILY ENGLISH <span>by AEK</span></div><div class="ctitle">Certificat de réussite</div><p class="muted">Ce certificat atteste que</p>
  <div class="cname">${esc(p.name)}</div><p class="muted">a validé le niveau</p><div class="clevel">${L.id}</div><div class="cdesc">${L.name} · Cadre européen commun de référence (CECRL)</div>
  <div class="crow"><div><b>${c.score}%</b><span>Score au bilan</span></div><div><b>${fmtDate(new Date(c.date + 'T12:00:00'))}</b><span>Date</span></div></div>
  <div class="csign">Développé par AEK</div></div>
  <div class="acts noprint"><button class="btn wide" data-a="print">🖨️ Imprimer / enregistrer en PDF</button></div>`;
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
  else if (ex.t === 'order') { const pk = st.picked || []; st.ans = { picked: pk }; const got = pk.map(k => ex.toks[k]).join(ex.join != null ? ex.join : ' '); grade(ex.join === '' ? got.toLowerCase() === ex.answer.toLowerCase() : got === ex.answer); st.picked = []; }
  else if (ex.t === 'write') {
    const v = (document.getElementById('wr') || {}).value || ''; if (!v.trim()) return; st.wdraft = '';
    const nw = v.trim().split(/\s+/).length, low = ' ' + norm(v) + ' ', used = ex.kw.filter(k => low.includes(' ' + norm(k) + ' '));
    st.ans = { val: v }; grade(nw >= 15 && used.length >= 2, { nw, used });
  }
}
function matchPick(side, k) {
  const ex = curEx(), m = st.mt; if (!m || st.ans) return;
  if (side === 'L') { m.sel = k; m.flash = null; speak(ex.pairs[k].en); return render(); }
  if (m.sel == null) return;
  if (m.sel === k) { m.done.push(k); m.sel = null; m.flash = null; if (m.done.length === ex.pairs.length) { st.ans = {}; return grade(m.bad.length === 0, { bad: m.bad }); } return render(); }
  const id = ex.pairs[m.sel].id; if (!m.bad.includes(id)) m.bad.push(id); m.flash = [m.sel, k]; m.sel = null; render();
  setTimeout(() => { if (st.mt === m) { m.flash = null; render(); } }, 700);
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
    case 'setlevel': case 'acceptlvl': p.level = +v; if (a === 'acceptlvl') p.tested = true; st.tab = null; touch(p); if (!p.plan) { st.draft = null; return go('plan'); } toast('Niveau ' + LEVELS[+v].id + ' sélectionné'); return go('home');
    case 'editplan': st.draft = null; return go('plan');
    case 'pwhy': st.draft.why = v; return render();
    case 'pdays': st.draft.days = +v; return render();
    case 'pmin': st.draft.min = +v; return render();
    case 'saveplan': { const d = st.draft; if (!d || !d.why) return; p.plan = { why: d.why, days: d.days, min: d.min }; p.goal = (MINUTES.find(m => m[0] === d.min) || MINUTES[1])[1]; if (d.why === 'work') p.biz = true; st.draft = null; touch(p); toast('Plan d’étude enregistré'); return go('home'); }
    case 'lesson': return startLesson(el.dataset.u, +el.dataset.l);
    case 'review': return startReview(false);
    case 'freereview': return startReview(true);
    case 'revweak': return startReviewIds(vocabEntries(p).filter(e => e.b != null && strength(e.b) === 0).map(e => e.id).slice(0, 15), 'Mots faibles');
    case 'revfav': return startReviewIds(shuffle(vocabEntries(p).filter(e => e.fav).map(e => e.id)).slice(0, 15), 'Mes favoris');
    case 'rtab': st.rtab = v; return render();
    case 'rf': st.rf = v; return render();
    case 'fav': if (p.fav[v]) delete p.fav[v]; else p.fav[v] = 1; touch(p); return render();
    case 'openrule': st.ruleU = v; return go('rule');
    case 'gpractice': return startGrammarPractice(v);
    case 'checkpoint': return startCheckpoint(+v);
    case 'showcert': st.certL = v; return go('cert');
    case 'print': return window.print();
    case 'toggleunit': { const nx = nextLesson(p), def = !!(nx && nx.u.id === v); st.open[v] = !(st.open[v] != null ? st.open[v] : def); return render(); }
    case 'tab': st.tab = +v; return render();
    case 'bizonly': st.bizOnly = !st.bizOnly; return render();
    case 'quit': stopAudio(); return quit();
    case 'next': return next();
    case 'say': return speak(el.dataset.t, !!el.dataset.slow);
    case 'dialog': case 'dialogslow': { const ex = curEx(); const u = UMAP[ex.unit]; return speakLines(u.d.l, a === 'dialogslow'); }
    case 'showtext': st.showText = !st.showText; return render();
    case 'opt': { const ex = curEx(); if (st.ans) return; st.ans = { pick: +v }; return grade(ex.options[+v] === ex.answer); }
    case 'ml': return matchPick('L', +v);
    case 'mr': return matchPick('R', +v);
    case 'check': return checkAnswer();
    case 'pickw': { st.picked = st.picked || []; if (!st.picked.includes(+v)) st.picked.push(+v); const ex = curEx(); if (ex.join === '') speak(ex.toks[+v]); return render(); }
    case 'unpick': { st.picked.splice(+v, 1); return render(); }
    case 'rec': { if (st.rec) { try { st.rec.stop(); } catch (e) {} return; } stopAudio(); st.srMsg = ''; const r = listenOnce(p.accent, onSpeech); st.rec = r._done ? null : r; return render(); }
    case 'skipspeak': st.srFail = true; return render();
    case 'self': st.ans = {}; return grade(v === '1');
    case 'accent': p.accent = v; touch(p); render(); return speak(v === 'en-GB' ? 'Hello, this is the British voice.' : 'Hi, this is the American voice.');
    case 'slow': p.slow = v === '1'; touch(p); return render();
    case 'testvoice': return speak('Welcome to Daily English. Let’s practise together every day.');
    case 'biz': p.biz = !p.biz; touch(p); return render();
    case 'editname': st.editName = true; return render();
    case 'resetprog': if (confirm('Effacer toute la progression de ' + p.name + ' ? (XP, leçons, révisions, certificats)')) { Object.assign(p, { days: {}, done: {}, srs: {}, skills: {}, fav: {}, certs: {} }); touch(p); toast('Progression remise à zéro'); } return;
    case 'delprof': if (confirm('Supprimer définitivement le profil ' + p.name + ' ?')) { data.profiles = data.profiles.filter(x => x.id !== p.id); data.cur = null; save(); go(data.profiles.length ? 'pick' : 'welcome'); } return;
    case 'logout': return logout();
  }
}
document.addEventListener('click', e => { const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; act(el.dataset.a, el); });
document.addEventListener('change', e => { const el = e.target; if (el.dataset.c === 'level') { const p = cur(); p.level = +el.value; touch(p); toast('Niveau ' + LEVELS[p.level].id + ' sélectionné'); } });
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'rq') { st.rq = el.value; const l = document.getElementById('vlist'); if (l) l.innerHTML = vlistHTML(cur()); }
  if (el.id === 'wr') { st.wdraft = el.value; const c = document.getElementById('wc'); if (c) { const n = el.value.trim() ? el.value.trim().split(/\s+/).length : 0; c.textContent = n + ' mot' + (n > 1 ? 's' : '') + (n < 15 ? ' (15 minimum conseillés)' : ' ✓'); } }
});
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
