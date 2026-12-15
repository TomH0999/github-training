{
/* ════════════ État et persistance ════════════ */
const KEY = 'ghf-v1';
const DEF = () => ({ v: 1, ts: 0, lessons: {}, notes: {}, cards: {}, q: {}, quizLog: [], exams: [], labs: {}, sim: {}, simErr: {}, days: {}, newDay: { d: '', n: 0 }, cur: null, sess: {}, act: null, lastExam: null, ui: { lesson: 'l1-1' }, set: { repo: 'TomH0999/github-training', goal: 30, newPerDay: 25, examDate: '' } });
let S = DEF();
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(DEF(), JSON.parse(raw)); } catch (e) {}
S.set = Object.assign(DEF().set, S.set); if (S.act === undefined) S.act = null; S.sess = S.sess || {}; S.ui = Object.assign(DEF().ui, S.ui);
let token = ''; try { token = localStorage.getItem('ghf-token') || ''; } catch (e) {}
let cloud = null, cloudReady = false, cloudBusy = false, cloudPending = false, cloudTimer = 0;
/* Fusion de deux progressions (aucune perte : on garde le meilleur de chaque côté) */
function merge(a, b) {
  a = Object.assign(DEF(), a); b = Object.assign(DEF(), b);
  if ((a.epoch || 0) !== (b.epoch || 0)) return JSON.parse(JSON.stringify((a.epoch || 0) > (b.epoch || 0) ? a : b));
  const nw = (a.ts || 0) >= (b.ts || 0) ? a : b, od = nw === a ? b : a;
  const r = JSON.parse(JSON.stringify(nw));
  const union = k => { r[k] = Object.assign({}, od[k] || {}, nw[k] || {}); Object.keys(od[k] || {}).forEach(x => { if (nw[k] && nw[k][x]) r[k][x] = Math.min(nw[k][x], od[k][x]) || nw[k][x]; }); };
  union('lessons'); union('labs'); union('sim');
  r.notes = Object.assign({}, od.notes, nw.notes);
  r.cards = Object.assign({}, od.cards); Object.entries(nw.cards || {}).forEach(([k, v]) => { const o = od.cards[k]; if (!o || (v.last || 0) >= (o.last || 0)) r.cards[k] = v; });
  r.q = Object.assign({}, od.q); Object.entries(nw.q || {}).forEach(([k, v]) => { const o = od.q[k]; if (!o || (v.seen || 0) >= (o.seen || 0)) r.q[k] = v; });
  const byTs = k => { const m = new Map(); [...(od[k] || []), ...(nw[k] || [])].forEach(x => m.set(x.ts, x)); r[k] = [...m.values()].sort((x, y) => x.ts - y.ts); };
  byTs('quizLog'); byTs('exams');
  r.simErr = Object.assign({}, od.simErr); Object.entries(nw.simErr || {}).forEach(([k, v]) => r.simErr[k] = Math.max(v, od.simErr[k] || 0));
  r.days = Object.assign({}, od.days); Object.entries(nw.days || {}).forEach(([k, v]) => r.days[k] = Math.max(v, od.days[k] || 0));
  if (od.newDay && nw.newDay && od.newDay.d === nw.newDay.d) r.newDay.n = Math.max(od.newDay.n, nw.newDay.n); else if (od.newDay && od.newDay.d > (nw.newDay || {}).d) r.newDay = od.newDay;
  r.sess = {}; new Set([...Object.keys(od.sess || {}), ...Object.keys(nw.sess || {})]).forEach(k => { const x = (od.sess || {})[k] || { ticks: {} }, y = (nw.sess || {})[k] || { ticks: {} };
    r.sess[k] = { ticks: Object.assign({}, x.ticks, y.ticks), start: Math.min(x.start || Infinity, y.start || Infinity) === Infinity ? 0 : Math.min(x.start || Infinity, y.start || Infinity), done: Math.min(x.done || Infinity, y.done || Infinity) === Infinity ? 0 : Math.min(x.done || Infinity, y.done || Infinity) }; });
  if (od.lastExam && (!nw.lastExam || od.lastExam.end > nw.lastExam.end)) r.lastExam = od.lastExam;
  r.ts = Math.max(a.ts || 0, b.ts || 0);
  return r;
}
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
function save(local) {
  S.ts = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  if (local) return;
  if (cloud && cloudReady) { clearTimeout(cloudTimer); cloudTimer = setTimeout(cloudSave, 4000); }
  if (token) { clearTimeout(gTimer); gTimer = setTimeout(() => syncNow(), 15000); }
}
async function cloudSave() {
  if (cloudBusy) { cloudPending = true; return; }
  cloudBusy = true;
  try { await cloud.set({ json: JSON.stringify(S), ts: S.ts }); } catch (e) {}
  cloudBusy = false;
  if (cloudPending) { cloudPending = false; cloudSave(); }
}
/* Synchronisation dans l'artéfact Claude (base de données liée au compte) */
(async () => {
  if (!(window.claude && window.claude.use)) return;
  try {
    const db = await window.claude.use('db'); const user = await window.claude.use('user');
    if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const ref = db.doc('data/users/' + id + '/progress');
    const snap = await ref.get();
    if (snap.exists) { const d = snap.data(); if (d && d.json) { const m = merge(S, JSON.parse(d.json)); if (!same(m, S)) { S = m; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} route(); toast('Progression synchronisée depuis ton compte Claude'); } } }
    cloud = ref; cloudReady = true; cloudSave(); paintSync();
  } catch (e) {}
})();
/* Synchronisation GitHub Pages : gist secret sur ton compte GitHub */
const GFILE = 'ghf-progress.json';
let gistId = ''; try { gistId = localStorage.getItem('ghf-gist') || ''; } catch (e) {}
let gTimer = 0, gBusy = false, gLast = '', gStat = { s: token ? 'wait' : 'off', at: 0, m: '' };
async function gh(path, opt = {}) {
  const r = await fetch('https://api.github.com' + path, Object.assign({}, opt, { headers: Object.assign({ Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token }, opt.body ? { 'Content-Type': 'application/json' } : {}) }));
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}
async function findGist() {
  if (gistId) return gistId;
  for (let p = 1; p <= 5; p++) { const l = await gh('/gists?per_page=100&page=' + p); const g = l.find(x => x.files && x.files[GFILE]); if (g) { gistId = g.id; try { localStorage.setItem('ghf-gist', gistId); } catch (e) {} return gistId; } if (l.length < 100) break; }
  return '';
}
async function syncNow(rerender) {
  if (!token || gBusy) return; gBusy = true; gStat.s = 'busy'; paintSync();
  try {
    let id = await findGist(); let changed = false;
    if (id) {
      let g; try { g = await gh('/gists/' + id); } catch (e) { if (e.message === '404') { gistId = ''; localStorage.removeItem('ghf-gist'); id = await findGist(); g = id ? await gh('/gists/' + id) : null; } else throw e; }
      const f = g && g.files[GFILE];
      if (f) { const txt = f.truncated ? await (await fetch(f.raw_url)).text() : f.content; const m = merge(S, JSON.parse(txt)); if (!same(m, S)) { S = m; changed = true; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} } }
    }
    const body = JSON.stringify(S);
    if (body !== gLast) {
      if (id) await gh('/gists/' + id, { method: 'PATCH', body: JSON.stringify({ files: { [GFILE]: { content: body } } }) });
      else { const g = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: 'Progression — révision GitHub Foundations (ne pas supprimer)', public: false, files: { [GFILE]: { content: body } } }) }); gistId = g.id; try { localStorage.setItem('ghf-gist', gistId); } catch (e) {} }
      gLast = body;
    }
    gStat = { s: 'ok', at: Date.now(), m: '' };
    if (changed) { const v = location.hash.slice(1) || 'dashboard'; if (rerender || ['dashboard', 'sessions', 'reglages'].includes(v)) route(); if (rerender) toast('Progression synchronisée'); }
  } catch (e) {
    const c = e.message; gStat = { s: 'err', at: Date.now(), m: c === '401' ? 'jeton refusé ou expiré' : c === '403' || c === '404' ? 'le jeton n\'a pas la permission Gists en lecture et écriture' : 'réseau indisponible (' + c + ')' };
  }
  gBusy = false; paintSync();
}
function paintSync() {
  const t = cloudReady ? 'Synchronisé avec ton compte Claude' : !token ? 'Non synchronisé : progression seulement dans ce navigateur' : gStat.s === 'ok' ? 'Synchronisé avec GitHub à ' + new Date(gStat.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : gStat.s === 'busy' ? 'Synchronisation…' : gStat.s === 'err' ? 'Échec de synchronisation : ' + gStat.m : 'Synchronisation en attente';
  document.querySelectorAll('.syncst').forEach(el => { el.textContent = t; el.style.color = (!cloudReady && (!token || gStat.s === 'err')) ? 'var(--acc)' : 'inherit'; });
}
if (token) { setTimeout(() => syncNow(true), 300); setInterval(() => syncNow(), 180000); }
document.addEventListener('visibilitychange', () => { if (!token) return; if (document.hidden) { clearTimeout(gTimer); syncNow(); } else syncNow(true); });

/* ════════════ Utilitaires ════════════ */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dom = id => DOMAINS.find(d => d.id === id);
const pct = x => Math.round(x * 100);
const fmtMin = m => { m = Math.round(m); const h = Math.floor(m / 60); return h ? h + ' h ' + String(m % 60).padStart(2, '0') : m + ' min'; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmtDate = d => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
const QID = i => 'q' + i, CID = i => 'c' + i;
const acquired = (s, i) => { const r = s.q[QID(i)]; return !!(r && r.ok > 0 && r.last); };
const mastered = st => st && st.int >= 7;

/* ════════════ Calculs de progression ════════════ */
function remaining(s) {
  const r = {};
  r.lessons = LESSONS.filter(l => !s.lessons[l.id]).reduce((a, l) => a + l.min, 0);
  r.quiz = QUIZ.filter((q, i) => !acquired(s, i)).length * 1;
  r.cards = CARDS.reduce((a, c, i) => { const st = s.cards[CID(i)]; return a + (mastered(st) ? 0 : (st ? Math.max(1, 3 - st.reps) : 3) * 0.4); }, 0);
  r.labs = LABS.filter(l => !s.labs[l.id]).reduce((a, l) => a + l.min, 0);
  r.sim = GitSim.missions.filter(m => !s.sim[m.id]).reduce((a, m) => a + m.min, 0);
  r.exams = Math.max(0, 2 - s.exams.filter(e => e.n >= 40).length) * 115;
  r.total = r.lessons + r.quiz + r.cards + r.labs + r.sim + r.exams;
  return r;
}
const TOTAL = remaining(DEF());
function mastery(s, d) {
  const L = LESSONS.filter(l => l.d === d), Q = QUIZ.map((q, i) => i).filter(i => QUIZ[i][0] === d), C = CARDS.map((c, i) => i).filter(i => CARDS[i][0] === d), B = LABS.filter(l => l.d === d);
  const parts = [[L.filter(l => s.lessons[l.id]).length / (L.length || 1), .15], [Q.filter(i => acquired(s, i)).length / (Q.length || 1), .35], [C.reduce((a, i) => a + Math.min((s.cards[CID(i)] || {}).int || 0, 21) / 21, 0) / (C.length || 1), .25]];
  if (B.length) parts.push([B.filter(l => s.labs[l.id]).length / B.length, .15]);
  const ex = s.exams[s.exams.length - 1]; if (ex && ex.dom[d]) parts.push([ex.dom[d].ok / ex.dom[d].n, .15]);
  return parts.reduce((a, [v, w]) => a + v * w, 0) / parts.reduce((a, [, w]) => a + w, 0);
}
function readiness(s) { const tw = DOMAINS.reduce((a, d) => a + d.w, 0); return DOMAINS.reduce((a, d) => a + mastery(s, d.id) * d.w, 0) / tw; }
function dueCards(now = Date.now()) { return CARDS.map((c, i) => i).filter(i => S.cards[CID(i)] && S.cards[CID(i)].due <= now); }
function newLeft() { const k = dayKey(); if (S.newDay.d !== k) return S.set.newPerDay; return Math.max(0, S.set.newPerDay - S.newDay.n); }
function streak() { let n = 0; const d = new Date(); if ((S.days[dayKey(d)] || 0) < 5) d.setDate(d.getDate() - 1); while ((S.days[dayKey(d)] || 0) >= 5) { n++; d.setDate(d.getDate() - 1); } return n; }
function pace() { let sum = 0, act = 0; const d = new Date(); for (let i = 0; i < 7; i++) { const m = S.days[dayKey(d)] || 0; sum += m; if (m > 0) act++; d.setDate(d.getDate() - 1); } return act >= 2 ? Math.max(10, sum / 7) : S.set.goal; }

/* ════════════ Suivi du temps actif ════════════ */
let lastAct = Date.now();
['pointerdown', 'keydown', 'scroll'].forEach(e => addEventListener(e, () => lastAct = Date.now(), { passive: true }));
let tick = 0;
setInterval(() => {
  if (document.hidden || Date.now() - lastAct > 120000) return;
  const k = dayKey(); S.days[k] = (S.days[k] || 0) + 0.25; tick++;
  save(tick % 8 !== 0); paintClock();
}, 15000);
function paintClock() { const el = $('#clock'); if (el) el.textContent = "Aujourd'hui : " + Math.round(S.days[dayKey()] || 0) + ' / ' + S.set.goal + ' min'; paintSync(); }

/* ════════════ Statistiques des réponses ════════════ */
function record(i, ok) {
  const r = S.q[QID(i)] || { seen: 0, ok: 0, streak: 0, last: false, t: 0 };
  r.seen++; if (ok) { r.ok++; r.streak++; } else r.streak = 0; r.last = ok; r.t = Date.now(); S.q[QID(i)] = r;
}
function pickQuestions(pool, n) {
  const w = pool.map(i => { const r = S.q[QID(i)]; const p = !r ? 3 : !r.last ? 6 : Math.max(.3, 2 - r.streak * .5); return [i, p]; });
  const out = [];
  while (out.length < n && w.length) { const tot = w.reduce((a, x) => a + x[1], 0); let r = Math.random() * tot, k = 0; while (r > w[k][1]) { r -= w[k][1]; k++; } out.push(w[k][0]); w.splice(k, 1); }
  return out;
}
const isMulti = q => Array.isArray(q[3]);

/* ════════════ Composant QCM ════════════ */
function runQuiz(box, ids, opt = {}) {
  let k = 0, good = 0; const wrong = [];
  const show = () => {
    if (k >= ids.length) return finish();
    const i = ids[k], q = QUIZ[i]; const order = shuffle(q[2].map((_, j) => j)); const ans = isMulti(q) ? q[3] : [q[3]]; let sel = []; let done = false;
    box.innerHTML = `<div class="row small mute"><span>${opt.title ? esc(opt.title) + ' · ' : ''}Question ${k + 1} / ${ids.length}</span><span class="sp"></span><span class="pill">${esc(dom(q[0]).name)}</span></div>
      <h3 style="margin-top:12px">${esc(q[1])}</h3>${isMulti(q) ? '<p class="small mute">Plusieurs réponses : sélectionne-les puis valide.</p>' : ''}
      <div id="opts">${order.map((j, n) => `<button class="opt" data-j="${j}"><span class="k">${n + 1}</span><span>${esc(q[2][j])}</span></button>`).join('')}</div>
      <div class="row" style="margin-top:8px">${isMulti(q) ? '<button class="ink" id="val">Valider</button>' : ''}<span class="sp"></span><button id="nx" class="pri" hidden>Suivant →</button></div><div id="fb"></div>`;
    const btns = [...box.querySelectorAll('.opt')];
    const validate = () => {
      if (done || !sel.length) return; done = true;
      const ok = sel.length === ans.length && sel.every(x => ans.includes(x));
      btns.forEach(b => { const j = +b.dataset.j; if (ans.includes(j)) b.classList.add('good'); else if (sel.includes(j)) b.classList.add('badc'); b.disabled = !ans.includes(j) && !sel.includes(j); });
      record(i, ok); if (ok) good++; else wrong.push(i); save();
      box.querySelector('#fb').innerHTML = `<div class="fb"><b class="${ok ? 'ok' : 'no'}">${ok ? 'Correct.' : 'Incorrect.'}</b> ${esc(q[4])}</div>`;
      const v = box.querySelector('#val'); if (v) v.hidden = true;
      const nx = box.querySelector('#nx'); nx.hidden = false; nx.focus();
    };
    btns.forEach(b => b.onclick = () => {
      if (done) return; const j = +b.dataset.j;
      if (isMulti(q)) { sel = sel.includes(j) ? sel.filter(x => x !== j) : [...sel, j]; b.classList.toggle('sel'); }
      else { sel = [j]; validate(); }
    });
    const v = box.querySelector('#val'); if (v) v.onclick = validate;
    box.querySelector('#nx').onclick = () => { k++; show(); };
    box.onkeydown = e => { if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return; const n = +e.key; if (n >= 1 && n <= btns.length && !done) btns[n - 1].click(); else if (e.key === 'Enter' && done) { e.preventDefault(); k++; show(); } };
  };
  const finish = () => {
    if (!opt.silent) { S.quizLog.push({ ts: Date.now(), n: ids.length, ok: good, mode: opt.mode || 'quiz' }); tickActive('quiz', opt.mode); save(); }
    box.innerHTML = `<h3>${good} / ${ids.length} — ${pct(good / ids.length)} %</h3><p class="mute">${good / ids.length >= .8 ? 'Très bien. Ces questions reviendront moins souvent.' : 'Les questions ratées reviendront en priorité dans « Mes erreurs » et le mode mixte.'}</p>
      ${wrong.length ? '<h4>À retenir</h4>' + wrong.map(i => `<div class="trap"><b>${esc(QUIZ[i][1])}</b><br>${esc(QUIZ[i][4])}</div>`).join('') : ''}
      <div class="row">${wrong.length ? '<button class="pri" id="rw">Refaire les erreurs</button>' : ''}<button id="bk">${esc(opt.backLabel || 'Nouveau QCM')}</button></div>`;
    const rw = box.querySelector('#rw'); if (rw) rw.onclick = () => runQuiz(box, shuffle(wrong), opt);
    box.querySelector('#bk').onclick = () => opt.onBack ? opt.onBack() : route();
    if (opt.onDone) opt.onDone(good, ids.length);
  };
  box.tabIndex = -1; show(); box.focus({ preventScroll: true });
}

/* ════════════ Vues ════════════ */
const V = {};
const NAV = [['dashboard', 'Tableau de bord'], ['sessions', 'Sessions'], ['methode', 'Méthode'], ['cours', 'Cours'], ['flashcards', 'Flashcards'], ['quiz', 'QCM'], ['examen', 'Examen blanc'], ['simulateur', 'Simulateur Git'], ['labs', 'Labs GitHub'], ['pieges', 'Pièges'], ['reglages', 'Réglages']];

/* ── Tableau de bord ── */
V.dashboard = () => {
  const rem = remaining(S); const prog = 1 - rem.total / TOTAL.total; const rd = readiness(S); const p = pace();
  const eta = new Date(); eta.setDate(eta.getDate() + Math.ceil(rem.total / p));
  const due = dueCards().length; const lastEx = S.exams[S.exams.length - 1];
  const mast = DOMAINS.map(d => [d, mastery(S, d.id)]); const weakest = mast.slice().sort((a, b) => a[1] - b[1])[0];
  const examIn = S.set.examDate ? Math.ceil((new Date(S.set.examDate + 'T09:00') - new Date()) / 864e5) : null;
  // jours
  const days = []; const d0 = new Date(); d0.setDate(d0.getDate() - 13); for (let i = 0; i < 14; i++) { days.push([new Date(d0), S.days[dayKey(d0)] || 0]); d0.setDate(d0.getDate() + 1); }
  const maxM = Math.max(S.set.goal * 1.25, ...days.map(x => x[1]));
  // revues à venir
  const up = []; for (let i = 0; i < 7; i++) { const end = new Date(); end.setHours(23, 59, 59, 999); end.setDate(end.getDate() + i); const start = new Date(end); start.setDate(start.getDate() - 1); up.push(CARDS.filter((c, j) => { const st = S.cards[CID(j)]; return st && st.due <= end.getTime() && (i === 0 || st.due > start.getTime()); }).length); }
  const missed = Object.entries(S.q).filter(([, r]) => !r.last).sort((a, b) => b[1].seen - a[1].seen).slice(0, 5);
  const errs = Object.entries(S.simErr).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const ERRN = { rejected: 'Push refusé (distant en avance)', conflict: 'Conflit de fusion', nothing: 'Commit sans git add', noupstream: 'Push sans branche amont', dirtyswitch: 'Changer de branche avec des modifs', unmerged: 'Commit avec conflits non résolus', pathspec: 'Nom de fichier inexistant', norepo: 'Commande hors dépôt Git', nomsg: 'Commit sans message', noref: 'Branche/référence inconnue', dirtymerge: 'Fusion avec des modifs en cours', unknown: 'Commande inconnue', ignored: 'Ajout d\'un fichier ignoré', delcur: 'Supprimer la branche courante', unmergedbranch: 'Supprimer une branche non fusionnée' };
  const stat = (lab, a, b, href) => `<a class="card" href="#${href}" style="text-decoration:none;color:inherit"><div class="small mute">${lab}</div><div style="font:500 28px 'Space Grotesk',sans-serif">${a} <span class="small mute">/ ${b}</span></div><div class="br"><div class="tr"><i style="width:${pct(a / b)}%"></i></div></div></a>`;
  const nx = nextActions();
  return `
  ${!cloudReady && !token ? `<div class="card next" style="margin-bottom:16px"><div class="row"><div class="sp"><b>Ta progression n'est enregistrée que dans ce navigateur.</b><div class="small">Active la synchronisation pour la retrouver sur tous tes PC (2 minutes, une seule fois par appareil).</div></div><a class="btn pri" href="#reglages">Activer</a></div></div>` : ''}
  <section class="hero">
    <div>
      <div class="small" style="color:#9fc0cc">Préparation à l'examen GH-900 (maîtrise pondérée par domaine)</div>
      <div class="big">${pct(rd)}<small> %</small></div>
      <div style="margin-top:10px">Progression de la formation : <b>${pct(prog)} %</b></div>
      <div class="meter" role="img" aria-label="Progression ${pct(prog)} %"><i style="width:${pct(prog)}%"></i></div>
      <div>Temps restant estimé : <b>≈ ${fmtMin(rem.total)}</b></div>
      <div class="small" style="margin-top:4px">Sessions d'1 h : <b>${sessDoneCount()} / ${SESSIONS.length}</b> terminées · à 1 session par jour, fin vers le <b>${fmtDate(new Date(Date.now() + (SESSIONS.length - sessDoneCount()) * 864e5))}</b></div>
      <div class="mute small">À ton rythme (${Math.round(p)} min/jour) : fin vers le <b>${fmtDate(eta)}</b>${examIn !== null ? ` · examen dans <b>${examIn} j</b>${examIn * p < rem.total ? ' — augmente ton rythme à ' + Math.ceil(rem.total / Math.max(1, examIn)) + ' min/jour' : ''}` : ''}</div>
    </div>
    <div class="kpis">
      <div class="kpi"><b>${streak()} j</b><span>Série (≥ 5 min/jour)</span></div>
      <div class="kpi"><b>${Math.round(S.days[dayKey()] || 0)} min</b><span>Aujourd'hui, objectif ${S.set.goal}</span></div>
      <div class="kpi"><b>${due}</b><span>Flashcards à revoir</span></div>
      <div class="kpi"><b>${lastEx ? pct(lastEx.ok / lastEx.n) + ' %' : '—'}</b><span>Dernier examen blanc${lastEx ? (lastEx.ok / lastEx.n >= .8 ? ' · marge OK' : ' · vise 80 %') : ''}</span></div>
    </div>
  </section>
  <div class="grid g2w">
    <div class="card next"><h3>Ta prochaine action</h3>
      ${nx.map((a, n) => `<div class="row" style="margin:10px 0"><div class="sp"><b>${a.t}</b><div class="small mute">${a.s}</div></div><a href="#${a.h}" ${a.l ? `data-lesson="${a.l}"` : ''} class="btn ${n ? '' : 'pri'}">${a.b}</a></div>`).join('')}
    </div>
    <div class="card"><h3>Maîtrise par domaine</h3><p class="small mute">Leçons, questions acquises, flashcards, labs et dernier examen blanc. Le plus faible est en rose.</p>
      <div class="bars">${mast.map(([d, m]) => `<div class="br ${d === weakest[0] && m < .8 ? 'weak' : ''}" data-tip="${esc(d.name)} : ${pct(m)} % · poids à l'examen ${d.weight}"><div class="lb">${esc(d.name)} <small>${d.weight}</small></div><div class="v">${pct(m)} %</div><div class="tr"><i style="width:${pct(m)}%"></i></div></div>`).join('')}</div>
    </div>
    <div class="card"><h3>Temps d'étude, 14 derniers jours</h3><p class="small mute">Temps actif mesuré sur ce site. Pointillés : ton objectif quotidien.</p>
      <div class="cols">${days.map(([d, m], n) => `<div class="${n === 13 ? 'today' : ''}" style="height:${(m / maxM) * 100}%" data-tip="${fmtDate(d)} : ${Math.round(m)} min"></div>`).join('')}<div class="goal" style="bottom:${(S.set.goal / maxM) * 100}%"></div></div>
      <div class="axis">${days.map(([d], n) => `<span>${n % 2 ? '' : d.getDate()}</span>`).join('')}</div>
    </div>
    <div class="card"><h3>Réussite aux QCM</h3><p class="small mute">20 dernières sessions. Ligne pointillée : 80 %, la marge visée.</p>
      ${S.quizLog.length + S.exams.length ? '<svg id="acc" width="100%" height="160" role="img" aria-label="Taux de réussite par session"></svg>' : '<p>Pas encore de QCM. <a href="#quiz">Lance ton premier QCM</a>.</p>'}
    </div>
  </div>
  <h2 style="margin-top:28px">Détail</h2>
  <div class="grid g3">
    ${stat('Leçons lues', Object.keys(S.lessons).length, LESSONS.length, 'cours')}
    ${stat('Questions acquises', QUIZ.filter((q, i) => acquired(S, i)).length, QUIZ.length, 'quiz')}
    ${stat('Flashcards maîtrisées (intervalle ≥ 7 j)', CARDS.filter((c, i) => mastered(S.cards[CID(i)])).length, CARDS.length, 'flashcards')}
    ${stat('Labs réalisés dans ton dépôt', Object.keys(S.labs).length, LABS.length, 'labs')}
    ${stat('Missions du simulateur', Object.keys(S.sim).length, GitSim.missions.length, 'simulateur')}
    ${stat('Examens blancs complets', Math.min(2, S.exams.filter(e => e.n >= 40).length), 2, 'examen')}
  </div>
  <div class="grid g3" style="margin-top:16px">
    <div class="card"><h3>Révisions à venir</h3><div class="bars">${up.map((n, i) => `<div class="br"><div class="lb">${i === 0 ? "Aujourd'hui" : i === 1 ? 'Demain' : 'Dans ' + i + ' j'}</div><div class="v">${n}</div><div class="tr"><i style="width:${Math.min(100, n / Math.max(1, ...up) * 100)}%"></i></div></div>`).join('')}</div></div>
    <div class="card"><h3>Questions qui te piègent</h3>${missed.length ? '<ul class="small">' + missed.map(([k]) => `<li>${esc(QUIZ[+k.slice(1)][1])}</li>`).join('') + '</ul><a href="#quiz">Les retravailler →</a>' : '<p class="small mute">Aucune pour l\'instant.</p>'}</div>
    <div class="card"><h3>Tes erreurs Git fréquentes</h3>${errs.length ? '<div class="bars">' + errs.map(([k, n]) => `<div class="br"><div class="lb">${esc(ERRN[k] || k)}</div><div class="v">${n}</div><div class="tr"><i style="width:${n / errs[0][1] * 100}%"></i></div></div>`).join('') + '</div>' : '<p class="small mute">Fais les missions du <a href="#simulateur">simulateur</a> : tes erreurs y sont comptées pour cibler la révision.</p>'}</div>
  </div>
  <details class="card" style="margin-top:16px"><summary>Comment le temps restant est calculé</summary>
    <p class="small">Leçons non lues : ${fmtMin(rem.lessons)} · questions non acquises (1 min chacune) : ${fmtMin(rem.quiz)} · flashcards jusqu'à maîtrise (≈ 0,4 min par revue, 3 revues) : ${fmtMin(rem.cards)} · labs : ${fmtMin(rem.labs)} · simulateur : ${fmtMin(rem.sim)} · 2 examens blancs avec correction : ${fmtMin(rem.exams)}. Total initial de la formation : ${fmtMin(TOTAL.total)}. Le rythme vient de ta moyenne réelle des 7 derniers jours (ou de ton objectif tant qu'il y a moins de 2 jours d'activité).</p>
  </details>`;
};
function nextActions() {
  const out = []; const due = dueCards().length; const cs = curSession();
  if (cs !== null) { const it = SESSIONS[cs].items; const dn = it.filter((x, k) => itemDone(cs, k)).length; out.push({ t: 'Session ' + (cs + 1) + ' / ' + SESSIONS.length + ' : ' + SESSIONS[cs].t, s: (dn ? dn + ' / ' + it.length + ' étapes faites · ' : '') + '≈ ' + sessMin(cs) + ' min' + (restHint(cs) ? ' · ' + restHint(cs) : ''), h: 'sessions', b: dn ? 'Continuer' : 'Commencer' }); }
  const nl = LESSONS.find(l => !S.lessons[l.id]);
  if (due >= 10) out.push({ t: `Réviser ${due} flashcards`, s: `≈ ${Math.ceil(due * .4)} min · la répétition espacée passe en premier`, h: 'flashcards', b: 'Réviser' });
  if (nl) out.push({ t: 'Leçon : ' + nl.t, s: dom(nl.d).name + ' · ' + nl.min + ' min, avec questions de vérification', h: 'cours', b: 'Lire', l: nl.id });
  if (due > 0 && due < 10) out.push({ t: `Réviser ${due} flashcards`, s: `≈ ${Math.ceil(due * .4)} min`, h: 'flashcards', b: 'Réviser' });
  if (!due && newLeft() > 0 && CARDS.some((c, i) => !S.cards[CID(i)])) out.push({ t: 'Apprendre de nouvelles flashcards', s: newLeft() + ' nouvelles disponibles aujourd\'hui', h: 'flashcards', b: 'Commencer' });
  const w = DOMAINS.map(d => [d, mastery(S, d.id)]).sort((a, b) => a[1] - b[1])[0];
  out.push({ t: 'QCM mixte (15 questions)', s: 'Entrelace les domaines et cible tes erreurs · domaine le plus faible : ' + w[0].name, h: 'quiz', b: 'QCM' });
  const lab = LABS.find(l => !S.labs[l.id]); if (lab) out.push({ t: 'Lab : ' + lab.t, s: 'Dans ton dépôt GitHub · ' + lab.min + ' min', h: 'labs', b: 'Pratiquer' });
  const m = GitSim.missions.find(x => !S.sim[x.id]); if (m) out.push({ t: 'Mission Git : ' + m.t, s: 'Simulateur · ' + m.min + ' min', h: 'simulateur', b: 'Jouer' });
  if (!nl && readiness(S) > .6) out.unshift({ t: 'Examen blanc', s: '75 questions, 100 minutes, conditions réelles', h: 'examen', b: 'Démarrer' });
  return out.slice(0, 3);
}
function drawAcc() {
  const svg = $('#acc'); if (!svg) return;
  const pts = S.quizLog.map(x => ({ ts: x.ts, v: x.ok / x.n, l: x.mode === 'lesson' ? 'Vérif. leçon' : 'QCM' })).concat(S.exams.map(e => ({ ts: e.ts, v: e.ok / e.n, l: 'Examen blanc' }))).sort((a, b) => a.ts - b.ts).slice(-20);
  const draw = () => {
    const W = svg.clientWidth, H = 160, pl = 46, pr = 10, pt = 10, pb = 20; if (!W) return;
    const x = i => pl + (pts.length < 2 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (pts.length - 1)), y = v => pt + (1 - v) * (H - pt - pb);
    let g = [0, .5, 1].map(v => `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${pl - 6}" y="${y(v) + 4}" font-size="12" text-anchor="end" fill="var(--mute)">${v * 100}%</text>`).join('');
    g += `<line x1="${pl}" x2="${W - pr}" y1="${y(.8)}" y2="${y(.8)}" stroke="var(--acc)" stroke-dasharray="5 4" stroke-width="1.5"/>`;
    g += `<polyline fill="none" stroke="var(--bar)" stroke-width="2" points="${pts.map((p, i) => x(i) + ',' + y(p.v)).join(' ')}"/>`;
    g += pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="${p.l === 'Examen blanc' ? 6 : 4}" fill="${p.l === 'Examen blanc' ? 'var(--acc)' : 'var(--bar)'}" stroke="var(--card)" stroke-width="2"/><circle cx="${x(i)}" cy="${y(p.v)}" r="14" fill="transparent" data-tip="${p.l} · ${new Date(p.ts).toLocaleDateString('fr-FR')} : ${pct(p.v)} %"/>`).join('');
    svg.innerHTML = g;
  };
  const ro = new ResizeObserver(draw); ro.observe(svg);
}

/* ── Méthode ── */
V.methode = () => `
  <h1>Comment ce site te fait retenir</h1>
  <p style="max-width:70ch">Relire et surligner donnent une impression de maîtrise mais retiennent peu. Ce parcours applique les techniques que la recherche en sciences cognitives classe comme les plus efficaces : se tester, espacer, mélanger, pratiquer pour de vrai.</p>
  <div class="grid g3">${METHOD.map(m => `<div class="card"><h3>${esc(m.t)}</h3><p>${esc(m.p)}</p><p class="small mute">${esc(m.s)}</p></div>`).join('')}</div>
  <h2 style="margin-top:28px">Ta séance type de 30 minutes</h2>
  <ol class="steps card">
    <li><b>5 min — flashcards dues.</b> Toujours en premier : c'est le moment optimal de rappel calculé par l'algorithme.</li>
    <li><b>10 min — une leçon.</b> Lis, puis écris en 2 phrases avec tes mots (technique de Feynman) et réponds aux questions de vérification.</li>
    <li><b>10 min — QCM mixte.</b> 15 questions entrelacées ; lis chaque explication, surtout quand tu as juste par chance.</li>
    <li><b>5 min — geste pratique.</b> Une mission du simulateur Git ou une étape d'un lab dans ton dépôt.</li>
  </ol>
  <h2 style="margin-top:28px">Plan sur 3 semaines</h2>
  <div class="grid g3">
    <div class="card"><h3>Semaine 1 — Fondations</h3><p>Domaines 1 et 2 (40 % de l'examen). Missions 1 à 4 du simulateur. Labs 01, 04, 06, 10, 15.</p></div>
    <div class="card"><h3>Semaine 2 — Collaboration et outils</h3><p>Domaines 3, 4 et 5. Missions 5 à 8. Labs 02, 03, 05, 07, 09, 11, 12, 13.</p></div>
    <div class="card"><h3>Semaine 3 — Sécurité, communauté, examens</h3><p>Domaines 6 et 7, labs 08, 14, 16. Deux examens blancs espacés de 2 à 3 jours. Passe l'examen quand tu dépasses 80 % deux fois.</p></div>
  </div>
  <h2 style="margin-top:28px">L'examen GH-900</h2>
  <div class="card"><table class="stack"><thead><tr><th>Domaine</th><th>Poids</th></tr></thead><tbody>${DOMAINS.map(d => `<tr><td>${esc(d.name)}</td><td>${d.weight}</td></tr>`).join('')}</tbody></table>
  <p class="small">Format annoncé : environ 75 questions à choix multiple en 100 minutes, surveillé en ligne ou en centre. Seuil de réussite : 700 sur 1000 (score mis à l'échelle). Les chiffres peuvent changer : vérifie le <a href="https://learn.microsoft.com/credentials/certifications/resources/study-guides/gh-900">guide d'étude officiel GH-900</a> avant de t'inscrire. Ce site vise 80 % en examen blanc pour garder une marge.</p></div>`;

/* ── Cours ── */
V.cours = () => {
  const cur = LESSONS.find(l => l.id === S.ui.lesson) || LESSONS[0]; const idx = LESSONS.indexOf(cur);
  return `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));align-items:start">
  <aside class="card" style="max-width:none"><h3>Leçons</h3>${DOMAINS.map(d => `<div class="small mute" style="margin:12px 0 6px">${esc(d.name)} · ${d.weight}</div><div class="lst">${LESSONS.filter(l => l.d === d.id).map(l => `<button data-l="${l.id}" class="${l.id === cur.id ? 'on' : ''}"><span class="dot ${S.lessons[l.id] ? 'ok' : ''}"></span><span class="sp">${esc(l.t)}</span><span class="small mute">${l.min}′</span></button>`).join('')}</div>`).join('')}</aside>
  <article class="card lesson" style="grid-column:span 2;min-width:min(100%,560px)">
    <div class="row small mute"><span class="pill">${esc(dom(cur.d).name)}</span><span>${cur.min} min</span>${S.lessons[cur.id] ? '<span class="pill ok">Terminée</span>' : ''}</div>
    <h2 style="margin-top:12px">${esc(cur.t)}</h2>${cur.html}
    <h4>Explique avec tes mots</h4><p class="small mute">Deux phrases, sans regarder. Reformuler force la compréhension (effet de génération).</p>
    <textarea id="note" rows="3" placeholder="Ce que je retiens…">${esc(S.notes[cur.id] || '')}</textarea>
    <h4>Vérifie-toi</h4><div id="chk" class="card" style="background:var(--soft)"><button class="ink" id="chkgo">3 questions sur ce domaine</button></div>
    <div class="row" style="margin-top:16px">${idx > 0 ? '<button id="prev">← Précédente</button>' : ''}<span class="sp"></span><button class="pri" id="done">${S.lessons[cur.id] ? 'Leçon suivante →' : 'Terminer et continuer →'}</button></div>
  </article></div>`;
};
function bindCours() {
  document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { S.ui.lesson = b.dataset.l; save(true); route(); scrollTo(0, 0); });
  const cur = LESSONS.find(l => l.id === S.ui.lesson) || LESSONS[0]; const idx = LESSONS.indexOf(cur);
  $('#note').oninput = e => { S.notes[cur.id] = e.target.value; save(); };
  const go = () => { const pool = QUIZ.map((q, i) => i).filter(i => QUIZ[i][0] === cur.d); runQuiz($('#chk'), pickQuestions(pool, 3), { mode: 'lesson', title: 'Vérification', backLabel: 'Encore 3 questions', onBack: go }); };
  $('#chkgo').onclick = go;
  if ($('#prev')) $('#prev').onclick = () => { S.ui.lesson = LESSONS[idx - 1].id; save(true); route(); scrollTo(0, 0); };
  $('#done').onclick = () => { S.lessons[cur.id] = Date.now(); if (LESSONS[idx + 1]) S.ui.lesson = LESSONS[idx + 1].id; save(); route(); scrollTo(0, 0); if (!LESSONS[idx + 1]) toast('Toutes les leçons sont lues.'); };
}

/* ── Flashcards ── */
let fcQueue = [], fcPos = 0, fcFlip = false, fcDom = '', fcDone = 0;
function buildQueue() {
  const now = Date.now(); const f = i => !fcDom || CARDS[i][0] === fcDom;
  const due = CARDS.map((c, i) => i).filter(i => f(i) && S.cards[CID(i)] && S.cards[CID(i)].due <= now).sort((a, b) => S.cards[CID(a)].due - S.cards[CID(b)].due);
  const nw = shuffle(CARDS.map((c, i) => i).filter(i => f(i) && !S.cards[CID(i)])).slice(0, newLeft());
  fcQueue = due.concat(nw); fcPos = 0; fcFlip = false; fcDone = 0;
}
V.flashcards = () => {
  if (!fcQueue.length || fcPos >= fcQueue.length) buildQueue();
  const total = fcQueue.length; const i = fcQueue[fcPos];
  const head = `<div class="row"><h1 class="sp" style="margin:0">Flashcards</h1><select id="fdom" style="width:auto"><option value="">Tous les domaines</option>${DOMAINS.map(d => `<option value="${d.id}" ${fcDom === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></div>
    ${S.act !== null ? '<p><a href="#sessions">← Retour à la session ' + (S.act + 1) + '</a></p>' : ''}<p class="mute">Répétition espacée : chaque carte revient juste avant que tu l'oublies. Dis la réponse à voix haute ou dans ta tête <b>avant</b> de retourner la carte. Clavier : Espace pour retourner, 1 à 4 pour noter.</p>`;
  if (i === undefined) return head + `<div class="card"><h3>Rien à réviser pour le moment.</h3><p>${dueCards().length ? '' : 'Prochaine carte due : ' + nextDueText() + '.'} ${newLeft() ? '' : 'Tu as atteint ta limite de nouvelles cartes du jour (' + S.set.newPerDay + ', réglable).'}</p><div class="row"><a href="#quiz" class="btn pri">Faire un QCM</a><button id="extra">Ajouter 10 nouvelles cartes</button>${S.act !== null ? '<button id="fcok">Valider l\'étape flashcards de la session</button>' : ''}</div></div>` + cardTable();
  const c = CARDS[i]; const st = S.cards[CID(i)];
  const iv = g => fmtIv(nextIv(st, g));
  return head + `<div class="row small mute"><span>${fcPos + 1} / ${total}</span><span>${st ? 'Révision' : 'Nouvelle carte'}</span><span class="sp"></span><span class="pill">${esc(dom(c[0]).name)}</span></div>
    <div class="card fc" id="fc" tabindex="0" role="button" aria-label="Retourner la carte"><div>${esc(c[1])}${fcFlip ? `<div class="back">${esc(c[2])}</div>` : '<div class="small mute" style="margin-top:16px;font-family:Inter">Cliquer ou Espace pour voir la réponse</div>'}</div></div>
    ${fcFlip ? `<div class="grades"><button data-g="1">À revoir<small>${iv(1)}</small></button><button data-g="2">Difficile<small>${iv(2)}</small></button><button data-g="3" class="ink">Bien<small style="color:inherit;opacity:.8">${iv(3)}</small></button><button data-g="4">Facile<small>${iv(4)}</small></button></div>` : ''}
    <div class="meter" style="background:var(--soft)"><i style="width:${pct(fcPos / total)}%"></i></div>` + cardTable();
};
function nextIv(st, g) {
  if (g === 1) return 10 / 1440;
  const reps = (st ? st.reps : 0) + 1, ef = st ? st.ef : 2.5, int = st ? st.int : 0;
  if (reps === 1) return g === 4 ? 3 : 1; if (reps === 2) return g === 2 ? 2 : g === 4 ? 6 : 3;
  return Math.max(1, Math.round(int * ef * (g === 2 ? .7 : g === 4 ? 1.3 : 1)));
}
const fmtIv = d => d < 1 ? '10 min' : d === 1 ? '1 jour' : d + ' jours';
function nextDueText() { const n = Math.min(...Object.values(S.cards).map(s => s.due)); return isFinite(n) ? new Date(n).toLocaleString('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit' }) : 'aucune (commence par de nouvelles cartes)'; }
function grade(g) {
  const i = fcQueue[fcPos]; const st = S.cards[CID(i)]; const iv = nextIv(st, g);
  if (!st) { const k = dayKey(); if (S.newDay.d !== k) S.newDay = { d: k, n: 0 }; S.newDay.n++; }
  const n = st ? Object.assign({}, st) : { reps: 0, ef: 2.5, int: 0, lapses: 0 };
  if (g === 1) { n.reps = 0; n.lapses++; n.ef = Math.max(1.3, n.ef - .2); n.int = 0; fcQueue.push(i); }
  else { n.reps++; n.int = iv; n.ef = Math.max(1.3, n.ef + (g === 4 ? .15 : g === 2 ? -.15 : 0)); }
  n.due = Date.now() + iv * 864e5; n.last = Date.now(); S.cards[CID(i)] = n; save();
  fcPos++; fcFlip = false; fcDone++; if (fcDone >= 15 || fcPos >= fcQueue.length) tickActive('cards'); save(); route();
}
function cardTable() {
  return `<details class="card" style="margin-top:20px"><summary>Toutes les cartes (${CARDS.length})</summary><div class="scroll"><table class="stack"><thead><tr><th>Recto</th><th>Verso</th><th>État</th></tr></thead><tbody>${CARDS.map((c, i) => { const st = S.cards[CID(i)]; return `<tr><td>${esc(c[1])}</td><td>${esc(c[2])}</td><td>${!st ? 'Nouvelle' : mastered(st) ? 'Maîtrisée' : 'En cours · ' + fmtIv(st.int || 0)}</td></tr>`; }).join('')}</tbody></table></div></details>`;
}
function bindFlash() {
  $('#fdom').onchange = e => { fcDom = e.target.value; buildQueue(); route(); };
  const fc = $('#fc'); if (fc) fc.onclick = () => { fcFlip = true; route(); };
  document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => grade(+b.dataset.g));
  const fo = $('#fcok'); if (fo) fo.onclick = () => { tickActive('cards'); save(); location.hash = 'sessions'; };
  const ex = $('#extra'); if (ex) ex.onclick = () => { S.newDay = { d: dayKey(), n: Math.max(0, (S.newDay.d === dayKey() ? S.newDay.n : 0) - 10) }; save(); buildQueue(); route(); };
}

/* ── QCM ── */
V.quiz = () => {
  const errs = QUIZ.map((q, i) => i).filter(i => S.q[QID(i)] && !S.q[QID(i)].last);
  return `<h1>QCM</h1><p class="mute" style="max-width:70ch">Chaque réponse est corrigée et expliquée tout de suite. Les questions ratées reviennent plus souvent ; celles réussies plusieurs fois s'espacent. Clavier : 1 à 4 pour répondre, Entrée pour continuer.</p>
  <div id="qbox"><div class="grid g3">
    <div class="card next"><h3>Mixte intelligent</h3><p class="small">15 questions de tous les domaines, choisies selon tes points faibles. Le format le plus efficace (entrelacement).</p><button class="pri" id="qm">Lancer</button></div>
    <div class="card"><h3>Par domaine</h3><select id="qd">${DOMAINS.map(d => `<option value="${d.id}">${esc(d.name)} (${QUIZ.filter(q => q[0] === d.id).length})</option>`).join('')}</select><div class="row" style="margin-top:10px"><button class="ink" id="qdg">10 questions</button><button id="qda">Tout le domaine</button></div></div>
    <div class="card"><h3>Mes erreurs</h3><p class="small">${errs.length} question(s) dont ta dernière réponse était fausse.</p><button id="qe" ${errs.length ? '' : 'disabled'}>Retravailler</button></div>
    <div class="card"><h3>Vrai ou faux express</h3><p class="small">Les idées reçues qui font perdre des points à l'examen.</p><a href="#pieges" class="btn">Jouer</a></div>
  </div>
  <h3 style="margin-top:24px">Questions acquises par domaine</h3><div class="card bars">${DOMAINS.map(d => { const ids = QUIZ.map((q, i) => i).filter(i => QUIZ[i][0] === d.id); const a = ids.filter(i => acquired(S, i)).length; return `<div class="br"><div class="lb">${esc(d.name)}</div><div class="v">${a}/${ids.length}</div><div class="tr"><i style="width:${pct(a / ids.length)}%"></i></div></div>`; }).join('')}</div></div>`;
};
function bindQuiz() {
  const box = $('#qbox'); if (!$('#qm')) return;
  const all = QUIZ.map((q, i) => i);
  $('#qm').onclick = () => runQuiz(box, pickQuestions(all, 15), { mode: 'mixte', title: 'Mixte' });

  $('#qdg').onclick = () => { const d = $('#qd').value; runQuiz(box, pickQuestions(all.filter(i => QUIZ[i][0] === d), 10), { mode: d, title: dom(d).name }); };
  $('#qda').onclick = () => { const d = $('#qd').value; runQuiz(box, shuffle(all.filter(i => QUIZ[i][0] === d)), { mode: d, title: dom(d).name }); };
  $('#qe').onclick = () => runQuiz(box, shuffle(all.filter(i => S.q[QID(i)] && !S.q[QID(i)].last)), { mode: 'erreurs', title: 'Mes erreurs' });
  if (pendingQuiz) { const m = pendingQuiz; pendingQuiz = null; const back = { backLabel: 'Retour à la session', onBack: () => location.hash = 'sessions' };
    const errs = all.filter(i => S.q[QID(i)] && !S.q[QID(i)].last);
    if (m === 'mixte') runQuiz(box, pickQuestions(all, 15), Object.assign({ mode: 'mixte', title: 'Mixte' }, back));
    else if (m === 'erreurs') runQuiz(box, errs.length >= 5 ? shuffle(errs).slice(0, 15) : pickQuestions(all, 10), Object.assign({ mode: 'erreurs', title: errs.length >= 5 ? 'Mes erreurs' : 'Peu d\'erreurs : QCM mixte' }, back));
    else if (m === 'faible') { const w = DOMAINS.map(d => [d.id, mastery(S, d.id)]).sort((a, b) => a[1] - b[1])[0][0]; runQuiz(box, pickQuestions(all.filter(i => QUIZ[i][0] === w), 12), Object.assign({ mode: 'faible', title: dom(w).name }, back)); }
    else runQuiz(box, pickQuestions(all.filter(i => QUIZ[i][0] === m), 10), Object.assign({ mode: m, title: dom(m).name }, back));
  }}

/* ── Examen blanc ── */
const EXAM_N = 75, EXAM_MIN = 100;
let examTimer = 0, showRev = false;
V.examen = () => {
  const E = S.cur;
  if (showRev && S.lastExam && !E) return examResult(S.lastExam);
  if (!E) return `<h1>Examen blanc</h1><div class="grid g2"><div class="card next"><h3>Conditions réelles</h3><ul><li>${EXAM_N} questions tirées selon le poids de chaque domaine</li><li>${EXAM_MIN} minutes, chronomètre visible</li><li>Pas de correction avant la fin ; tu peux marquer des questions et y revenir</li><li>Objectif : 80 % pour garder une marge sur le seuil officiel</li></ul><button class="pri" id="exgo">Démarrer l'examen</button><p class="small mute">L'examen en cours est sauvegardé : tu peux fermer la page et reprendre.</p>${S.lastExam ? '<button id="exrev">Revoir la correction du dernier examen</button>' : ''}</div>
    <div class="card"><h3>Historique</h3>${S.exams.length ? `<table class="stack"><thead><tr><th>Date</th><th>Score</th><th>Durée</th></tr></thead><tbody>${S.exams.slice().reverse().map(e => `<tr><td>${new Date(e.ts).toLocaleDateString('fr-FR')}</td><td><b>${pct(e.ok / e.n)} %</b> (${e.ok}/${e.n})</td><td>${Math.round(e.dur)} min</td></tr>`).join('')}</tbody></table>` : '<p class="mute">Aucun examen passé.</p>'}</div></div>`;
  if (E.end) return examResult(E);
  const k = E.k, i = E.ids[k], q = QUIZ[i]; const a = E.ans[k] || [];
  return `<div class="row"><h2 class="sp" style="margin:0">Examen blanc</h2><span class="pill acc" id="timer" aria-live="off"></span><button id="exsub" class="ink">Terminer</button></div>
  <div class="card" style="margin-top:12px"><div class="row small mute"><span>Question ${k + 1} / ${E.ids.length}</span><span class="sp"></span><label class="row" style="gap:6px"><input type="checkbox" id="flag" style="width:20px;min-height:20px" ${E.flag[k] ? 'checked' : ''}> Marquer pour revoir</label></div>
    <h3 style="margin-top:10px">${esc(q[1])}</h3>${isMulti(q) ? '<p class="small mute">Plusieurs réponses possibles.</p>' : ''}
    ${E.ord[k].map((j, n) => `<button class="opt ${a.includes(j) ? 'sel' : ''}" data-j="${j}"><span class="k">${n + 1}</span><span>${esc(q[2][j])}</span></button>`).join('')}
    <div class="row"><button id="exp" ${k ? '' : 'disabled'}>← Précédente</button><span class="sp"></span><button class="pri" id="exn">${k < E.ids.length - 1 ? 'Suivante →' : 'Voir le récapitulatif'}</button></div></div>
  <div class="card" style="margin-top:12px"><div class="small mute" style="margin-bottom:8px">Navigation · gris : répondue · bord rose : marquée</div><div class="qnav">${E.ids.map((_, n) => `<button data-n="${n}" class="${(E.ans[n] || []).length ? 'ans' : ''} ${E.flag[n] ? 'flag' : ''} ${n === k ? 'cur' : ''}">${n + 1}</button>`).join('')}</div></div>
  <div id="dlg"></div>`;
};
function startExam() {
  const tw = DOMAINS.reduce((a, d) => a + d.w, 0); let ids = [];
  DOMAINS.forEach(d => { const pool = QUIZ.map((q, i) => i).filter(i => QUIZ[i][0] === d.id); ids = ids.concat(shuffle(pool).slice(0, Math.round(EXAM_N * d.w / tw))); });
  ids = shuffle(ids);
  S.cur = { ids, ord: ids.map(i => shuffle(QUIZ[i][2].map((_, j) => j))), ans: {}, flag: {}, k: 0, start: Date.now(), end: 0 }; save(); route();
}
function bindExam() {
  if ($('#exgo')) { $('#exgo').onclick = startExam; if ($('#exrev')) $('#exrev').onclick = () => { showRev = true; route(); scrollTo(0, 0); }; return; }
  if (showRev && $('#exback') && !S.cur) { $('#exback').onclick = () => { showRev = false; tickActive('review'); save(); route(); }; return; }
  const E = S.cur; if (!E || E.end) { const r = $('#exback'); if (r) r.onclick = () => { S.cur = null; save(); route(); }; return; }
  const q = QUIZ[E.ids[E.k]];
  document.querySelectorAll('.opt').forEach(b => b.onclick = () => { const j = +b.dataset.j; let a = E.ans[E.k] || []; a = isMulti(q) ? (a.includes(j) ? a.filter(x => x !== j) : [...a, j]) : [j]; E.ans[E.k] = a; save(true); route(); });
  $('#flag').onchange = e => { E.flag[E.k] = e.target.checked; save(true); route(); };
  $('#exp').onclick = () => { E.k--; save(true); route(); };
  $('#exn').onclick = () => { if (E.k < E.ids.length - 1) { E.k++; save(true); route(); } else confirmEnd(); };
  $('#exsub').onclick = confirmEnd;
  document.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { E.k = +b.dataset.n; save(true); route(); });
  clearInterval(examTimer);
  const paint = () => { const left = E.start + EXAM_MIN * 60000 - Date.now(); const t = $('#timer'); if (!t) { clearInterval(examTimer); return; } if (left <= 0) { clearInterval(examTimer); endExam(); return; } t.textContent = 'Temps restant ' + Math.floor(left / 60000) + ':' + String(Math.floor(left / 1000) % 60).padStart(2, '0'); };
  paint(); examTimer = setInterval(paint, 1000);
}
function confirmEnd() {
  const E = S.cur; const un = E.ids.filter((_, n) => !(E.ans[n] || []).length).length; const fl = Object.values(E.flag).filter(Boolean).length;
  $('#dlg').innerHTML = `<div class="card next" style="margin-top:12px" role="dialog" aria-label="Terminer l'examen"><h3>Terminer l'examen ?</h3><p>${un} question(s) sans réponse · ${fl} marquée(s).</p><div class="row"><button class="pri" id="ok">Terminer et voir le score</button><button id="no">Continuer</button></div></div>`;
  $('#ok').onclick = endExam; $('#no').onclick = () => $('#dlg').innerHTML = ''; $('#ok').focus();
}
function endExam() {
  const E = S.cur; clearInterval(examTimer); let ok = 0; const dm = {};
  E.ids.forEach((i, n) => { const q = QUIZ[i]; const ans = isMulti(q) ? q[3] : [q[3]]; const a = E.ans[n] || []; const g = a.length === ans.length && a.every(x => ans.includes(x)); E.res = E.res || {}; E.res[n] = g; if (g) ok++; record(i, g); dm[q[0]] = dm[q[0]] || { ok: 0, n: 0 }; dm[q[0]].n++; if (g) dm[q[0]].ok++; });
  E.end = Date.now(); S.lastExam = E; S.exams.push({ ts: E.end, n: E.ids.length, ok, dom: dm, dur: (E.end - E.start) / 60000 }); save(); route(); scrollTo(0, 0);
}
function examResult(E) {
  const ex = S.exams[S.exams.length - 1]; const p = ex.ok / ex.n;
  return `<h1>${pct(p)} % — ${p >= .8 ? 'prêt, avec marge' : p >= .7 ? 'au niveau du seuil, consolide' : 'pas encore'}</h1>
  <p class="mute">${ex.ok} bonnes réponses sur ${ex.n} en ${Math.round(ex.dur)} minutes. ${p >= .8 ? 'Refais-en un dans 2 ou 3 jours : deux résultats ≥ 80 % espacés sont un bon signal.' : 'Retravaille d\'abord les domaines les plus faibles ci-dessous, puis refais un examen dans quelques jours.'}</p>
  <div class="card bars">${DOMAINS.map(d => { const r = ex.dom[d.id] || { ok: 0, n: 0 }; const v = r.n ? r.ok / r.n : 0; return `<div class="br ${v < .7 ? 'weak' : ''}"><div class="lb">${esc(d.name)} <small>${d.weight}</small></div><div class="v">${r.ok}/${r.n}</div><div class="tr"><i style="width:${pct(v)}%"></i></div></div>`; }).join('')}</div>
  <h2 style="margin-top:24px">Correction des erreurs</h2>
  ${E.ids.map((i, n) => E.res[n] ? '' : `<div class="trap"><b>${n + 1}. ${esc(QUIZ[i][1])}</b><br>Ta réponse : ${esc((E.ans[n] || []).map(j => QUIZ[i][2][j]).join(' + ') || '(aucune)')}<br>Bonne réponse : <b>${esc((isMulti(QUIZ[i]) ? QUIZ[i][3] : [QUIZ[i][3]]).map(j => QUIZ[i][2][j]).join(' + '))}</b><br><span class="small">${esc(QUIZ[i][4])}</span></div>`).join('')}
  <button class="pri" id="exback">Retour</button>`;
}

/* ── Simulateur ── */
let R = null, mission = null, hist = [], hpos = 0, termLog = [];
function startMission(m) {
  R = new GitSim.Repo(); mission = m; termLog = [];
  if (m) { m.setup(R); termLog.push({ t: 'hint', s: 'Mission : ' + m.t }, { t: 'out', s: m.intro }, { t: 'dim', s: 'Tape « help » pour les commandes, « indice » si tu bloques, « solution » en dernier recours.' }); }
  else termLog.push({ t: 'hint', s: 'Bac à sable libre.' }, { t: 'dim', s: 'Commence par git init. Tape « help » pour les commandes.' });
}
V.simulateur = () => {
  if (!R) startMission(GitSim.missions.find(m => !S.sim[m.id]) || GitSim.missions[0]);
  return `<h1>Simulateur Git</h1><p class="mute" style="max-width:70ch">Un vrai terminal pédagogique : les messages et les erreurs reproduisent ceux de Git. Rater ici ne coûte rien — et une erreur vécue une fois se retient. Le panneau d'état montre ce que Git voit.</p>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));align-items:start">
    <div class="card"><h3>Missions</h3><div class="lst">${GitSim.missions.map(m => `<button data-m="${m.id}" class="${mission && mission.id === m.id ? 'on' : ''}"><span class="dot ${S.sim[m.id] ? 'ok' : ''}"></span><span class="sp">${esc(m.t)}</span></button>`).join('')}<button data-m="free" class="${!mission ? 'on' : ''}"><span class="dot"></span><span class="sp">Bac à sable libre</span></button></div></div>
    <div style="grid-column:span 2;min-width:min(100%,520px)"><div class="term" id="term" aria-live="polite"></div><form class="tline" id="tf"><span>toi@projet (${esc(R.init ? R.HEAD : '—')}) $</span><input id="tin" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Commande" placeholder="git status"></form>
      <div class="card state" id="st" style="margin-top:12px"></div></div>
  </div>`;
};
function paintTerm() {
  const t = $('#term'); if (!t) return;
  t.innerHTML = termLog.map(l => `<pre class="${l.t === 'err' ? 'err' : l.t === 'ok' ? 'okc' : l.t === 'hint' ? 'hint' : l.t === 'in' ? 'in' : l.t === 'dim' ? 'dim' : ''}">${esc(l.s)}</pre>`).join(''); t.scrollTop = t.scrollHeight;
  const st = $('#st'); const r = R;
  if (!r.init) { st.innerHTML = '<b>Pas encore de dépôt Git</b> dans ce dossier. Fichiers : ' + (Object.keys(r.work).map(esc).join(', ') || 'aucun'); return; }
  const d = r.dirty(); const list = (a) => a.length ? a.map(f => `<span class="tagb">${esc(f)}</span>`).join(' ') : '<span class="mute">—</span>';
  const commits = [...r.anc(r.head())].sort((a, b) => r.commits[b].t - r.commits[a].t).slice(0, 6);
  st.innerHTML = `<div class="grid g2"><div><h4>Branches</h4>${Object.keys(r.heads).concat(r.heads[r.HEAD] ? [] : [r.HEAD]).map(b => `<span class="tagb ${b === r.HEAD ? 'h' : ''}">${b === r.HEAD ? 'HEAD → ' : ''}${esc(b)}</span>`).join(' ')}${Object.keys(r.rheads).map(b => ` <span class="tagb">${esc(b)}</span>`).join('')}
    <h4>Derniers commits (${esc(r.HEAD)})</h4>${commits.map(c => `<div>${c} ${esc(r.commits[c].msg)}</div>`).join('') || '<span class="mute">aucun</span>'}</div>
    <div><h4>Indexé (staging)</h4>${list(d.st)}<h4>Modifié, non indexé</h4>${list(d.un)}<h4>Non suivi</h4>${list(d.ut)}${r.conflicts.length ? '<h4 style="color:var(--bad)">En conflit</h4>' + list(r.conflicts) : ''}${r.remote ? `<h4>Distant origin</h4>${Object.entries(r.R.heads).map(([b, s]) => esc(b) + ' → ' + s).join('<br>')}` : ''}${r.stash.length ? '<h4>Stash</h4>' + r.stash.length + ' entrée(s)' : ''}</div></div>`;
}
function bindSim() {
  document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { startMission(b.dataset.m === 'free' ? null : GitSim.missions.find(m => m.id === b.dataset.m)); route(); $('#tin').focus(); });
  paintTerm();
  const inp = $('#tin');
  $('#tf').onsubmit = e => {
    e.preventDefault(); const line = inp.value; inp.value = ''; if (!line.trim()) return; hist.push(line); hpos = hist.length;
    termLog.push({ t: 'in', s: '$ ' + line }); const c = line.trim();
    if (c === 'clear') termLog = [];
    else if (c === 'help') termLog.push({ t: 'dim', s: 'Shell : ls, cat f, echo "texte" > f, echo "texte" >> f, touch f, rm f, clear\nGit : init, status, add, commit -m/-am/--amend, log [--oneline], diff [--staged], branch [-d], switch [-c], checkout [-b], merge [--abort], restore [--staged], rm [--cached], remote add/-v, push [-u] [origin branche], fetch, pull, revert, reset [--soft|--hard] HEAD~1, stash [pop|list], tag, show\nSimulateur : mission, indice, solution, reset' });
    else if (c === 'mission') termLog.push({ t: 'out', s: mission ? mission.intro : 'Bac à sable libre.' });
    else if (c === 'indice') termLog.push({ t: 'hint', s: mission ? 'Indice : ' + mission.hint : 'Pas de mission en cours.' });
    else if (c === 'solution') termLog.push({ t: 'hint', s: mission ? 'Une solution :\n' + mission.sol.join('\n') : '—' });
    else if (c === 'reset') { startMission(mission); }
    else {
      const out = R.run(line); out.forEach(l => termLog.push(l));
      if (out.code) { S.simErr[out.code] = (S.simErr[out.code] || 0) + 1; save(); }
      if (mission && mission.goal(R)) {
        termLog.push({ t: 'ok', s: '\nMission réussie : ' + mission.t + '. Choisis la suivante à gauche.' });
        if (!S.sim[mission.id]) { S.sim[mission.id] = Date.now(); save(); toast('Mission réussie'); }
        mission = Object.assign({}, mission, { goal: () => false });
      }
    }
    const pr = document.querySelector('.tline span'); if (pr) pr.textContent = 'toi@projet (' + (R.init ? R.HEAD : '—') + ') $';
    paintTerm(); document.querySelectorAll('[data-m]').forEach(b => { const d = b.querySelector('.dot'); if (S.sim[b.dataset.m]) d.classList.add('ok'); });
  };
  inp.onkeydown = e => { if (e.key === 'ArrowUp' && hpos > 0) { hpos--; inp.value = hist[hpos]; e.preventDefault(); } else if (e.key === 'ArrowDown') { hpos = Math.min(hist.length, hpos + 1); inp.value = hist[hpos] || ''; e.preventDefault(); } };
}

/* ── Labs ── */
V.labs = () => {
  const repo = S.set.repo;
  return `<h1>Labs dans ton dépôt GitHub</h1><p class="mute" style="max-width:70ch">Les gestes de l'examen, faits pour de vrai dans <a href="https://github.com/${esc(repo)}">${esc(repo)}</a>. Les fichiers de départ sont dans le dossier <code>exercises/</code> du dépôt.</p>
  <div class="card" style="margin-bottom:16px"><b>Vérification automatique.</b> <span class="small">Deux façons : bouton « Vérifier » ci-dessous (version GitHub Pages ; sans jeton tant que le dépôt est public, dans la limite de 60 appels par heure ; un jeton fine-grained en lecture seule lève cette limite — voir <a href="#reglages">Réglages</a>), ou l'onglet Actions du dépôt → workflow <b>Vérifier mes labs</b> → Run workflow, qui affiche un rapport complet sans aucun jeton.</span></div>
  <div class="grid">${LABS.map((l, n) => `<article class="card" id="${l.id}"><div class="row"><span class="dot ${S.labs[l.id] ? 'ok' : ''}"></span><h3 class="sp" style="margin:0">Lab ${String(n + 1).padStart(2, '0')} — ${esc(l.t)}</h3><span class="pill">${esc(dom(l.d).name)}</span><span class="small mute">${l.min} min</span></div>
    <details ${!S.labs[l.id] && LABS.findIndex(x => !S.labs[x.id]) === n ? 'open' : ''}><summary>${esc(l.goal)}</summary>
      <ol class="steps">${l.steps.map(s => `<li>${s.replace(/OWNER\/REPO/g, esc(repo))}</li>`).join('')}</ol>
      ${l.pitfalls.length ? '<div class="trap"><b>Erreurs fréquentes</b><ul>' + l.pitfalls.map(p => `<li>${p}</li>`).join('') + '</ul></div>' : ''}
      ${l.checks.length ? '<div id="ck-' + l.id + '">' + l.checks.map(c => `<div class="check"><span class="s">○</span><span>${esc(c.label)}</span></div>`).join('') + '</div>' : '<p class="small mute">Ce lab se vérifie à l\'œil : coche-le quand c\'est fait.</p>'}
      <div class="row" style="margin-top:10px">${l.checks.length ? `<button class="ink" data-v="${l.id}">Vérifier</button>` : ''}<button data-d="${l.id}">${S.labs[l.id] ? 'Marquer comme non fait' : 'Marquer comme fait'}</button></div>
    </details></article>`).join('')}</div>`;
};
function bindLabs() {
  if (pendingLab) { const el = document.getElementById(pendingLab); pendingLab = null; if (el) { el.querySelector('details').open = true; setTimeout(() => el.scrollIntoView({ block: 'start' }), 50); } }
  document.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const id = b.dataset.d; if (S.labs[id]) delete S.labs[id]; else S.labs[id] = Date.now(); save(); route(); });
  document.querySelectorAll('[data-v]').forEach(b => b.onclick = async () => {
    const lab = LABS.find(l => l.id === b.dataset.v); const box = $('#ck-' + lab.id); b.disabled = true; b.textContent = 'Vérification…';
    let res; try { res = await LabChecks.verifyLab(S.set.repo, token, lab); } catch (e) { res = null; }
    if (!res || res.every(r => r.err)) { box.insertAdjacentHTML('beforeend', `<p class="small" style="color:var(--bad)">Impossible de joindre l'API GitHub. ${token ? 'Vérifie que le jeton a accès à ce dépôt (Contents, Issues, Pull requests, Actions, Metadata en lecture).' : 'Si le dépôt est privé ou la limite de 60 appels/heure atteinte, ajoute un jeton dans Réglages.'} Dans l'artéfact Claude, le réseau est bloqué : utilise la version GitHub Pages ou le workflow « Vérifier mes labs ».</p>`); b.disabled = false; b.textContent = 'Vérifier'; return; }
    box.innerHTML = res.map(r => `<div class="check"><span class="s" style="color:${r.ok ? 'var(--ok)' : 'var(--bad)'}">${r.ok ? '✓' : '✗'}</span><span>${esc(r.label)}${r.err ? ' <span class="small mute">(' + esc(r.err) + ')</span>' : ''}</span></div>`).join('');
    if (res.every(r => r.ok)) { S.labs[lab.id] = Date.now(); save(); toast('Lab validé'); setTimeout(route, 900); } else { b.disabled = false; b.textContent = 'Vérifier'; }
  });
}

/* ── Pièges ── */
let tf = null, tfScore = [0, 0];
V.pieges = () => {
  if (!tf) newTF();
  return `<h1>Pièges et idées reçues</h1><p class="mute" style="max-width:70ch">Les distracteurs de l'examen reposent souvent sur ces confusions. Joue au vrai/faux, puis parcours la liste.</p>
  <div class="card next" style="max-width:720px"><div class="row small mute"><span>Vrai ou faux ?</span><span class="sp"></span><span>${tfScore[0]} / ${tfScore[1]}</span></div>
    <h3 style="margin:14px 0">${esc(tf.s)}</h3><div class="row" id="tfb"><button class="ink" data-tf="1">Vrai</button><button class="ink" data-tf="0">Faux</button></div><div id="tfr"></div></div>
  <div class="grid g2" style="margin-top:20px">${DOMAINS.map(d => `<div class="card"><h3>${esc(d.name)}</h3>${PITFALLS.filter(p => p[0] === d.id).map(p => `<div style="margin:10px 0"><div class="small" style="color:var(--bad)"><s>${esc(p[1])}</s></div><div>${esc(p[2])}</div></div>`).join('')}</div>`).join('')}</div>`;
};
function newTF() { const p = PITFALLS[Math.floor(Math.random() * PITFALLS.length)]; const t = Math.random() < .5; tf = { s: t ? p[2] : p[1], t, p }; }
function bindPieges() {
  document.querySelectorAll('[data-tf]').forEach(b => b.onclick = () => {
    const ok = (b.dataset.tf === '1') === tf.t; tfScore[1]++; if (ok) tfScore[0]++; if (tfScore[1] % 10 === 0) { tickActive('pieges'); save(); }
    $('#tfb').innerHTML = '<button class="pri" id="tfn">Suivant →</button>';
    $('#tfr').innerHTML = `<div class="fb"><b class="${ok ? 'ok' : 'no'}">${ok ? 'Bien vu.' : 'Raté.'}</b> ${tf.t ? 'C\'est exact.' : 'Idée reçue.'} ${esc(tf.p[2])}</div>`;
    $('#tfn').onclick = () => { newTF(); route(); }; $('#tfn').focus();
  });
}

/* ── Réglages ── */
V.reglages = () => `<h1>Réglages et sauvegarde</h1>
  <div class="grid g2">
  <div class="card ${cloudReady ? '' : 'next'}" id="sync-card"><h3>Synchronisation entre appareils</h3>
    <p class="syncst" style="font-weight:600"></p>
    ${cloudReady ? '<p class="small">Dans l\'artéfact Claude, ta progression suit ton compte Claude automatiquement.</p>' : `
    <p class="small">Ta progression est enregistrée dans un <b>gist secret</b> de ton compte GitHub. Chaque appareil fusionne sa progression avec celle du gist : rien n'est perdu. Saisis le même jeton une fois sur chaque PC.</p>
    <ol class="steps small"><li>Ouvre <a href="https://github.com/settings/personal-access-tokens/new">github.com/settings/personal-access-tokens/new</a> (jeton fine-grained).</li><li>Nom : « Révision GH-900 », expiration : 90 jours. Repository access : <b>Public repositories</b>.</li><li>Account permissions → <b>Gists : Read and write</b>. Rien d'autre.</li><li>Génère le jeton, colle-le ci-dessous, puis « Synchroniser ».</li></ol>
    <label>Jeton GitHub<input id="stk" type="password" value="${esc(token)}" autocomplete="off" placeholder="github_pat_…"></label>
    <div class="row" style="margin-top:10px"><button class="pri" id="gsync">Synchroniser maintenant</button>${token ? '<button id="gout">Oublier le jeton sur ce PC</button>' : ''}</div>
    <p class="small mute">Le jeton reste dans ce navigateur et n'est envoyé qu'à api.github.com. Il sert aussi au bouton « Vérifier » des labs. Garde-le minimal : c'est exactement la bonne pratique du lab 14.</p>`}</div>
  <div class="card"><h3>Objectifs</h3>
    <label>Objectif quotidien (minutes)<input id="sg" type="number" min="5" max="240" value="${S.set.goal}"></label>
    <label style="display:block;margin-top:10px">Nouvelles flashcards par jour<input id="sn" type="number" min="5" max="120" value="${S.set.newPerDay}"></label>
    <label style="display:block;margin-top:10px">Date prévue de l'examen<input id="se" type="date" value="${esc(S.set.examDate)}"></label>
    <p class="small mute">La date de l'examen affiche un compte à rebours et le rythme nécessaire sur le tableau de bord.</p></div>
  <div class="card"><h3>Dépôt GitHub des labs</h3>
    <label>Dépôt (propriétaire/nom)<input id="sr" value="${esc(S.set.repo)}"></label></div>
  <div class="card"><h3>Export manuel</h3>
    <p class="small mute">Solution de secours, ou pour passer de l'artéfact Claude à GitHub Pages : copie le code d'export sur un appareil et importe-le sur l'autre. L'import fusionne, il n'efface rien.</p>
    <div class="row"><button id="cp">Copier l'export</button><button id="imp">Importer…</button></div>
    <textarea id="io" rows="4" style="margin-top:10px" placeholder="Colle ici un export pour l'importer" hidden></textarea><div class="row" style="margin-top:8px"><button class="pri" id="impok" hidden>Fusionner cet export avec ma progression</button></div></div>
  <div class="card"><h3>Recommencer à zéro</h3><p class="small">Efface toute la progression de ce navigateur.</p><button id="rz">Tout effacer…</button><div id="rzc"></div></div>
  </div>`;
function bindReglages() {
  $('#sg').onchange = e => { S.set.goal = Math.max(5, +e.target.value || 30); save(); };
  $('#sn').onchange = e => { S.set.newPerDay = Math.max(5, +e.target.value || 25); save(); };
  $('#se').onchange = e => { S.set.examDate = e.target.value; save(); };
  $('#sr').onchange = e => { S.set.repo = e.target.value.trim(); save(); };
  const tk = $('#stk'); if (tk) tk.onchange = e => { token = e.target.value.trim(); try { localStorage.setItem('ghf-token', token); } catch (x) {} gLast = ''; };
  const gs = $('#gsync'); if (gs) gs.onclick = async () => { const v = $('#stk').value.trim(); if (!v) { toast('Colle d\'abord ton jeton'); return; } token = v; try { localStorage.setItem('ghf-token', token); } catch (x) {} gLast = ''; await syncNow(true); if (gStat.s === 'ok') { toast('Synchronisation active'); route(); } };
  const go = $('#gout'); if (go) go.onclick = () => { token = ''; try { localStorage.removeItem('ghf-token'); } catch (x) {} gStat = { s: 'off', at: 0, m: '' }; route(); };
  paintSync();
  $('#cp').onclick = async () => { const txt = btoa(unescape(encodeURIComponent(JSON.stringify(Object.assign({}, S, { cur: null }))))); try { await navigator.clipboard.writeText(txt); toast('Export copié'); } catch (e) { const io = $('#io'); io.hidden = false; io.value = txt; io.select(); toast('Copie manuelle : le texte est sélectionné'); } };
  $('#imp').onclick = () => { $('#io').hidden = false; $('#io').value = ''; $('#impok').hidden = false; $('#io').focus(); };
  $('#impok').onclick = () => { try { const o = JSON.parse(decodeURIComponent(escape(atob($('#io').value.trim())))); if (!o.v) throw 0; S = merge(S, o); save(); toast('Progression importée et fusionnée'); route(); } catch (e) { toast('Export invalide'); } };
  $('#rz').onclick = () => { $('#rzc').innerHTML = '<p><b>Sûr ?</b> Cette action est définitive.</p><button class="pri" id="rzok">Oui, tout effacer</button>'; $('#rzok').onclick = () => { const set = S.set; S = DEF(); S.set = set; S.epoch = Date.now(); save(); toast('Progression effacée'); route(); }; };
}

/* ── Sessions d'une heure ── */
let pendingQuiz = null, pendingLab = null, sessScroll = true;
const sx = si => S.sess[si] || (S.sess[si] = { ticks: {}, start: 0, done: 0 });
function itemDone(si, k) {
  const it = SESSIONS[si].items[k]; const [ty, a] = it;
  if (ty === 'lesson') return !!S.lessons[a];
  if (ty === 'lab') return !!S.labs[a];
  if (ty === 'sim') return !!S.sim[a];
  if (ty === 'exam') return S.exams.filter(e => e.n >= 40).length >= +a;
  return !!(S.sess[si] && S.sess[si].ticks[k]);
}
const sessFull = si => SESSIONS[si].items.every((x, k) => itemDone(si, k));
const sessMin = si => SESSIONS[si].items.reduce((a, x) => a + x[2], 0);
const sessDoneCount = () => SESSIONS.filter((x, i) => S.sess[i] && S.sess[i].done).length;
function curSession() { const i = SESSIONS.findIndex((x, k) => !(S.sess[k] && S.sess[k].done)); return i < 0 ? null : i; }
function restHint(si) {
  const s = SESSIONS[si];
  if (s.wait) { const prev = S.sess[si - 2]; if (prev && prev.done) { const d = Math.ceil(s.wait - (Date.now() - prev.done) / 864e5); if (d > 0) return 'idéalement dans ' + d + ' jour(s), pour mesurer ta rétention'; } }
  const last = Math.max(0, ...Object.values(S.sess).map(x => x.done || 0));
  if (last && dayKey(new Date(last)) === dayKey() && !(S.sess[si] && S.sess[si].start)) return 'déjà une session aujourd\'hui : idéalement demain';
  return '';
}
function tickActive(ty, arg) {
  if (S.act === null || S.act === undefined || !SESSIONS[S.act]) return;
  const si = S.act; const items = SESSIONS[si].items;
  const k = items.findIndex((x, j) => x[0] === ty && (arg === undefined || x[1] === arg || ty !== 'quiz') && !itemDone(si, j));
  if (k >= 0) { sx(si).ticks[k] = Date.now(); completeCheck(si); }
}
function completeCheck(si) {
  if (si === null || !SESSIONS[si] || (S.sess[si] && S.sess[si].done)) return;
  if (sessFull(si)) { sx(si).done = Date.now(); S.act = null; save(); toast('Session ' + (si + 1) + ' terminée'); }
}
function itemLabel(it) {
  const [ty, a, , l] = it; if (l) return l;
  if (ty === 'lesson') return 'Leçon : ' + LESSONS.find(x => x.id === a).t;
  if (ty === 'lab') { const n = LABS.findIndex(x => x.id === a); return 'Lab ' + String(n + 1).padStart(2, '0') + ' dans ton dépôt : ' + LABS[n].t; }
  if (ty === 'sim') return 'Mission Git : ' + GitSim.missions.find(x => x.id === a).t;
  if (ty === 'cards') return 'Flashcards dues (au moins 15 cartes)';
  if (ty === 'quiz') return a === 'mixte' ? 'QCM mixte, 15 questions entrelacées' : a === 'erreurs' ? 'QCM sur tes erreurs' : 'QCM 10 questions : ' + dom(a).name;
  if (ty === 'pieges') return 'Vrai/faux des pièges (10 réponses)';
  if (ty === 'exam') return 'Examen blanc complet : 75 questions, 100 min';
  return ty;
}
const AUTO = ['lesson', 'lab', 'sim', 'exam'];
V.sessions = () => {
  const cs = curSession(); const open = S.act !== null && S.act !== undefined ? S.act : cs;
  const row = (si, k) => { const it = SESSIONS[si].items[k]; const d = itemDone(si, k); return `<div class="row" style="padding:10px 0;border-bottom:1px solid var(--line)">
    <span class="dot ${d ? 'ok' : ''}"></span><div class="sp"><div style="${d ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(itemLabel(it))}</div><div class="small mute">${it[2]} min${AUTO.includes(it[0]) ? ' · se coche tout seul' : ['cards', 'quiz', 'pieges', 'methode'].includes(it[0]) ? ' · se coche à la fin de l\'activité' : ''}</div></div>
    ${d ? (AUTO.includes(it[0]) ? '' : `<button data-un="${si}:${k}" class="small" style="min-height:36px">Décocher</button>`) : `<button class="${k === SESSIONS[si].items.findIndex((x, j) => !itemDone(si, j)) ? 'pri' : ''}" data-go="${si}:${k}">Faire</button>${AUTO.includes(it[0]) ? '' : `<button data-tk="${si}:${k}" aria-label="Cocher comme fait">✓</button>`}`}</div>`; };
  const card = si => { const s = SESSIONS[si]; const dn = s.items.filter((x, k) => itemDone(si, k)).length; const st = S.sess[si] || {};
    return `<div class="card ${si === open ? 'next' : ''}" style="margin-bottom:12px"><div class="row"><h3 class="sp" style="margin:0">Session ${si + 1} — ${esc(s.t)}</h3>${s.f ? `<span class="pill">${esc(dom(s.f).name)}</span>` : ''}<span class="pill ${st.done ? 'ok' : ''}">${st.done ? 'Terminée le ' + new Date(st.done).toLocaleDateString('fr-FR') : dn + ' / ' + s.items.length}</span><span class="small mute">≈ ${s.long ? fmtMin(sessMin(si)) + ' (session longue)' : sessMin(si) + ' min'}</span></div>
      ${si === open && restHint(si) ? `<p class="small" style="color:var(--acc-ink)">Conseil : ${esc(restHint(si))}. Tu peux quand même continuer.</p>` : ''}
      ${si === open ? s.items.map((x, k) => row(si, k)).join('') : `<details><summary>${s.items.length} étapes</summary>${s.items.map((x, k) => row(si, k)).join('')}</details>`}</div>`; };
  return `<h1>Sessions d'une heure</h1>
  <p class="mute" style="max-width:70ch">Toute la formation en ${SESSIONS.length} sessions d'environ 1 h, dans l'ordre. Chaque session commence par les flashcards dues (rappel espacé), avance d'un cran (leçon, lab, mission), puis finit par un QCM qui mélange l'ancien et le nouveau. L'idéal : <b>une session par jour</b>. Au minimum trois par semaine. Évite d'en enchaîner plusieurs le même jour : espacer retient mieux que masser.</p>
  <div class="card" style="margin-bottom:16px"><div class="row small"><b>${sessDoneCount()} / ${SESSIONS.length} sessions terminées</b><span class="sp"></span><span class="mute">À 1 par jour, fin vers le ${fmtDate(new Date(Date.now() + (SESSIONS.length - sessDoneCount()) * 864e5))}</span></div>
    <div class="qnav" style="margin-top:10px">${SESSIONS.map((x, i) => `<a href="#s${i}" class="btn" data-jump="${i}" style="min-height:34px;padding:2px 10px;${S.sess[i] && S.sess[i].done ? 'background:var(--ink);color:var(--bg)' : i === open ? 'border-color:var(--acc);border-width:2px' : ''}" title="${esc(x.t)}">${i + 1}</a>`).join('')}</div></div>
  ${SESSIONS.map((x, i) => `<div id="s${i}">${card(i)}</div>`).join('')}`;
};
function bindSessions() {
  document.querySelectorAll('[data-jump]').forEach(a => a.onclick = e => { e.preventDefault(); document.getElementById('s' + a.dataset.jump).scrollIntoView({ block: 'start' }); });
  document.querySelectorAll('[data-tk]').forEach(b => b.onclick = () => { const [si, k] = b.dataset.tk.split(':').map(Number); sx(si).ticks[k] = Date.now(); if (S.act === null) S.act = si; completeCheck(si); save(); route(); });
  document.querySelectorAll('[data-un]').forEach(b => b.onclick = () => { const [si, k] = b.dataset.un.split(':').map(Number); delete sx(si).ticks[k]; sx(si).done = 0; save(); route(); });
  document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
    const [si, k] = b.dataset.go.split(':').map(Number); const [ty, a] = SESSIONS[si].items[k];
    S.act = si; if (!sx(si).start) sx(si).start = Date.now(); save();
    let h = ty;
    if (ty === 'lesson') { S.ui.lesson = a; h = 'cours'; }
    else if (ty === 'lab') { pendingLab = a; h = 'labs'; }
    else if (ty === 'sim') { startMission(GitSim.missions.find(m => m.id === a)); h = 'simulateur'; }
    else if (ty === 'cards') h = 'flashcards';
    else if (ty === 'quiz') { pendingQuiz = a; h = 'quiz'; }
    else if (ty === 'exam') h = 'examen';
    else if (ty === 'review') { if (S.lastExam) showRev = true; h = 'examen'; }
    else if (ty === 'task') h = 'methode';
    if (location.hash.slice(1) === h) route(); else location.hash = h;
    scrollTo(0, 0);
  });
  if (sessScroll) { sessScroll = false; const o = S.act !== null && S.act !== undefined ? S.act : curSession(); if (o) setTimeout(() => { const el = document.getElementById('s' + o); if (el) el.scrollIntoView({ block: 'start' }); }, 30); }
}

/* ════════════ Routage ════════════ */
const BIND = { sessions: bindSessions, cours: bindCours, flashcards: bindFlash, quiz: bindQuiz, examen: bindExam, simulateur: bindSim, labs: bindLabs, pieges: bindPieges, reglages: bindReglages, dashboard: () => { drawAcc(); document.querySelectorAll('[data-lesson]').forEach(a => a.onclick = () => { S.ui.lesson = a.dataset.lesson; save(true); }); } };
function route() {
  let v = location.hash.slice(1); if (!V[v]) v = 'dashboard';
  if (v !== 'examen') clearInterval(examTimer);
  $('#nav').innerHTML = NAV.map(([k, n]) => `<a href="#${k}" class="${k === v ? 'on' : ''}" ${k === v ? 'aria-current="page"' : ''}>${n}</a>`).join('');
  if (v === 'methode') tickActive('methode');
  if (S.act !== null) completeCheck(S.act);
  $('#app').innerHTML = V[v](); if (BIND[v]) BIND[v](); paintClock();
  document.title = NAV.find(n => n[0] === v)[1] + ' · Révision GitHub Foundations';
  const on = $('#nav .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
let lastView = '';
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (v === 'sessions' && lastView !== 'sessions') sessScroll = true; route(); if (v !== lastView) scrollTo(0, 0); lastView = v; });
addEventListener('keydown', e => {
  if (location.hash !== '#flashcards' || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
  if (e.key === ' ' && !fcFlip && $('#fc')) { e.preventDefault(); fcFlip = true; route(); }
  else if (fcFlip && ['1', '2', '3', '4'].includes(e.key)) grade(+e.key);
});
/* info-bulles */
const tip = $('#tip');
addEventListener('pointermove', e => { const t = e.target.closest && e.target.closest('[data-tip]'); if (!t) { tip.style.display = 'none'; return; } tip.textContent = t.dataset.tip; tip.style.display = 'block'; tip.style.left = Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = (e.clientY + 14) + 'px'; });
route();
}
