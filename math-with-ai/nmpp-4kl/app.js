(function () {
  'use strict';
  const { T, buildMath, buildLit, mathTask, mathKinds, explain, LIT_VARIANTS } = window.NMPP;
  const CONTENT = 2; // bump when tasks change: old attempts then show saved text only
  const KEY = 'nmpp4.history', CUR = 'nmpp4.current';
  const EXAM_MS = 60 * 60 * 1000, SLEEP_MS = 120 * 1000, MATH_VARIANTS = 6;

  const SUBJ = {
    math: { name: T('Математика', 'Matematika'), lt: 'Matematika', date: '2027-03-03', color: 'var(--s-math)' },
    lit: { name: T('Литовский', 'Lietuvių kalba'), lt: 'Lietuvių kalba', date: '2027-03-01', color: 'var(--s-lit)' },
  };
  const MODE = {
    exam: { name: T('Экзамен', 'Egzaminas'), lt: 'Testas', about: T('60 минут, без подсказок. Разбор только в конце.', '60 minučių, be užuominų. Paaiškinimai tik pabaigoje.') },
    train: { name: T('Тренировка', 'Treniruotė'), lt: 'Treniruotė', about: T('После каждого задания видно, верно или нет, и разбор ошибки.', 'Po kiekvienos užduoties matysi, ar teisinga, ir klaidos paaiškinimą.') },
    hint: { name: T('С подсказками', 'Su užuominomis'), lt: 'Su užuominomis', about: T('Можно открыть подсказку. После ошибки есть вторая попытка.', 'Galima atsiversti užuominą. Suklydus galima bandyti antrą kartą.') },
    fix: { name: T('Работа над ошибками', 'Klaidų taisymas'), lt: 'Klaidų taisymas', about: '' }, // started from a result, not from the home page
    topic: { name: T('Слабые темы', 'Silpnos temos'), lt: 'Silpnos temos', about: '' }, // built from the history
  };
  const AREA = { S: T('Числа и счёт', 'Skaičiai ir skaičiavimai'), M: T('Модели и связи', 'Modeliai ir sąryšiai'), G: T('Геометрия и измерения', 'Geometrija ir matavimai'), D: T('Данные и вероятность', 'Duomenys ir tikimybės'), R: T('Чтение', 'Skaitymas'), W: T('Составление текста', 'Teksto kūrimas'), K: T('Знание языка', 'Kalbos pažinimas') };
  const STATUS = { done: T('закончен', 'baigtas'), timeout: T('время вышло', 'baigėsi laikas'), stopped: T('прерван', 'nutrauktas') };

  const app = document.getElementById('app'), tip = document.getElementById('tip');
  const $ = (s, el = app) => el.querySelector(s), $$ = (s, el = app) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plain = html => { const d = new DOMParser().parseFromString(String(html).replace(/<\/span><span>/g, '/'), 'text/html'); return d.body.textContent.trim(); };
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const dur = ms => { const s = Math.round(ms / 1000), m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)} ${T('ч', 'val.')} ${m % 60} ${T('мин', 'min.')}` : m ? `${m} ${T('мин', 'min.')} ${s % 60} ${T('с', 's')}` : `${s} ${T('с', 's')}`; };
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const dayText = k => { const [y, m, d] = k.split('-'); return T(`${d}.${m}.${y}`, k); };
  const dayShort = k => { const [, m, d] = k.split('-'); return T(`${d}.${m}`, `${m}-${d}`); };
  const plural = T.form;

  /* ---------- storage ---------- */
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  function store(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch { alert(T('Браузер не смог сохранить данные. Скачайте копию истории на странице «История».', 'Naršyklė negalėjo išsaugoti duomenų. Atsisiųskite istorijos kopiją puslapyje „Istorija“.')); return false; }
  }
  const history_ = () => load(KEY, []);
  // refs: a set of single tasks; { seed, i } is a place in a test (v: its variant), { seed, id } a new task of one kind
  const oneTask = (a, r) => {
    const q = r.id ? mathTask(r.id, r.seed) : (a.subject === 'math' ? buildMath(r.seed) : buildLit(r.v || a.variant, r.seed))[r.i];
    return { ...q, tag: a.mode === 'topic' ? `Tema: ${q.topic}` : r.id ? 'Panaši užduotis su naujais skaičiais' : 'Ta pati užduotis dar kartą' };
  };
  const build = a => a.refs ? a.refs.map(r => oneTask(a, r)) : a.subject === 'math' ? buildMath(a.seed) : buildLit(a.variant, a.seed);
  const extra = m => m === 'fix' || m === 'topic'; // short practice: not a whole test, so it stays out of averages
  const helped = m => m === 'hint' || extra(m);

  /* ---------- grading ---------- */
  const squash = s => String(s ?? '').toLowerCase().replace(/[\s\u00a0]/g, '').replace(/[.,!?]+$/, '');
  function fieldOk(f, v) {
    if (f.kind === 'ending') return squash(v) === f.ans;
    if (f.kind === 'word') return f.accept.some(a => squash(a) === squash(v));
    if (f.kind === 'time') { const m = squash(v).match(/^(\d{1,2})[:.\-](\d{2})$/); return !!m && `${m[1].padStart(2, '0')}:${m[2]}` === f.ans; }
    const m = squash(v).match(/^(\d+)([a-z€²]*)$/);
    return !!m && Number(m[1]) === f.ans;
  }
  const answers = q => q.type === 'digits' ? cellsOf(q).map(c => c.a) : q.type === 'match' ? q.ans : q.items.map((_, i) => i);
  const cellsOf = q => q.rows.flatMap(r => r === 'line' ? [] : r.filter(c => c.a !== undefined));
  function grade(q, g) {
    if (!q.pts) return 0;
    let right = 0, n = 1;
    if (q.type === 'input') { n = q.fields.length; right = q.fields.filter((f, i) => fieldOk(f, g[i])).length; }
    else if (q.type === 'choice') right = g === q.ans ? 1 : 0;
    else if (q.type === 'checks') { n = q.ans.length; right = Math.max(0, g.filter(i => q.ans.includes(i)).length - g.filter(i => !q.ans.includes(i)).length); }
    else { const a = answers(q); n = a.length; right = a.filter((x, i) => x === g[i]).length; if (q.type === 'order' && !q.partial && right < n) right = 0; }
    return Math.floor(q.pts * right / n);
  }
  function blank(q) {
    if (q.type === 'input') return q.fields.map(() => '');
    if (q.type === 'digits') return cellsOf(q).map(() => '');
    if (q.type === 'choice') return null;
    if (q.type === 'checks' || q.type === 'text') return [];
    return (q.left || q.items).map(() => null);
  }
  const touched = (q, g) => q.type === 'choice' ? g !== null : g.some(x => x !== null && x !== '');
  const complete = (q, g) => q.type === 'choice' ? g !== null : q.type === 'checks' ? g.length === q.ans.length : g.every(x => x !== null && String(x).trim() !== '');
  const pool = q => [...q.items, ...(q.extra || [])];
  function asText(q, g) {
    if (!touched(q, g)) return '';
    const dash = x => x === null || x === '' || x === undefined ? '–' : x;
    if (q.type === 'input') return q.fields.map((f, i) => `${f.pre || ''}${dash(g[i])}${f.unit && g[i] !== '' ? ' ' + f.unit : ''}`).join('; ');
    if (q.type === 'digits') { let i = 0; return q.rows.filter(r => r !== 'line' && r.some(c => c.a !== undefined)).map(r => r.filter(c => c.a !== undefined).map(() => dash(g[i++])).join('')).join('; '); }
    if (q.type === 'choice') return plain(q.options[g]);
    if (q.type === 'checks') return g.map(i => plain(q.options[i])).join(' · ');
    if (q.type === 'order') return g.map((i, k) => `${k + 1}) ${i === null ? '–' : plain(pool(q)[i])}`).join(' ');
    if (q.type === 'gap') return g.map(i => i === null ? '–' : pool(q)[i]).join('; ');
    return q.left.map((l, i) => `${plain(l)} → ${dash(plain(q.options[g[i]] ?? ''))}`).join('; ');
  }
  function rightText(q) {
    if (!q.pts) return ''; // a page with a text to read
    if (q.type === 'input') return q.fields.map(f => `${f.pre || ''}${f.ans}${f.unit ? ' ' + f.unit : ''}`).join('; ');
    return asText(q, q.type === 'choice' || q.type === 'checks' ? q.ans : answers(q));
  }

  /* ---------- running attempt ---------- */
  let S = null, Q = null, last = 0, timer = 0, saveAt = 0;

  const newSeed = () => 1000 + Math.floor(Math.random() * 90000);
  // room: a seat in a class test { test, seat, token, seed }, see class.js
  function start(subject, mode, variant, refs, room) {
    if (load(CUR, null)) closeCurrent();
    const seed = room ? room.seed : variant || newSeed();
    S = { id: `${Date.now()}-${Math.floor(Math.random() * 1e6)}`, content: CONTENT, subject, mode, variant, seed, start: Date.now(), ms: 0, at: 0, items: [], ...(refs ? { refs } : {}), ...(room ? { room } : {}) };
    Q = build(S);
    S.max = Q.reduce((t, q) => t + q.pts, 0);
    S.items = Q.map(q => ({ g: blank(q), ms: 0, hints: 0, tries: 0, done: false, got: 0 }));
    store(CUR, S);
    location.hash = '#test';
  }
  // Every task without full marks once more; in maths each is followed by a similar one with new numbers.
  function startFix(a) {
    const qs = build(a), refs = [];
    a.items.forEach((x, i) => {
      if (!x.pts || x.got === x.pts) return;
      const seed = newSeed(), old = a.refs ? a.refs[i] : { seed: a.seed, i };
      if (a.subject === 'lit') return refs.push({ ...old, seed }); // same question, options in a new order
      refs.push(old);
      if (!old.id) refs.push({ seed: mathTask(qs[i].id, seed).q === qs[i].q ? seed + 1 : seed, id: qs[i].id });
    });
    start(a.subject, 'fix', a.variant, refs);
  }
  /* Weak topics: the last five results of each topic, a hint or a second try counts as half. */
  const WEAK = 0.8, SHORT = 8;
  function weakTopics(subject, most = 4) {
    const by = {};
    for (const a of history_().filter(x => x.subject === subject).sort((x, y) => x.start - y.start)) for (const x of a.items) {
      if (!x.pts || (!x.answered && a.status === 'stopped')) continue;
      (by[x.topic] ??= []).push(x.got / x.pts * (x.hints || x.tries > 1 ? 0.5 : 1));
    }
    return Object.entries(by).map(([topic, l]) => { const last = l.slice(-5); return { topic, score: last.reduce((t, x) => t + x, 0) / last.length }; })
      .filter(t => t.score < WEAK && topicTasks(subject, t.topic).length).sort((a, b) => a.score - b.score).slice(0, most);
  }
  // Maths: the kind of task. Lithuanian: questions the child has already met, so unseen variants stay unseen.
  function topicTasks(subject, topic) {
    if (subject === 'math') return mathKinds.filter(id => mathTask(id, 1).topic === topic).map(id => ({ id }));
    const seen = new Map();
    for (const a of history_().filter(x => x.subject === 'lit' && x.content === CONTENT).sort((x, y) => x.start - y.start)) a.items.forEach((x, i) => {
      if (!x.pts || x.topic !== topic || (!x.answered && a.status === 'stopped')) return;
      const r = a.refs ? a.refs[i] : { i }, v = r.v || a.variant;
      seen.set(v + '-' + r.i, { v, i: r.i, bad: x.got < x.pts, at: a.start });
    });
    return [...seen.values()].sort((a, b) => b.bad - a.bad || a.at - b.at); // mistakes first, then the longest ago
  }
  function startTopics(subject) {
    const weak = weakTopics(subject);
    if (!weak.length) return;
    const each = Math.ceil(SHORT / weak.length), refs = [], texts = new Set();
    if (subject === 'math') for (let k = 0; k < Math.min(each, 4); k++) for (const t of weak) refs.push({ seed: newSeed(), id: topicTasks(subject, t.topic)[0].id });
    else {
      const place = r => r.i > 0 && r.i < 9 ? r.v + 'a' : r.i > 9 && r.i < 17 ? r.v + 'b' : ''; // which text a reading question needs
      for (const [list, cap] of [[weak, each], [weak, SHORT], [weakTopics(subject, 99), SHORT]]) for (const t of list) { // an even share first, then fill the free places
        let n = 0;
        for (const r of topicTasks(subject, t.topic)) {
          const p = place(r);
          if (refs.some(x => x.v === r.v && x.i === r.i)) { n++; continue; }
          if (n >= cap || refs.length === SHORT || (p && !texts.has(p) && texts.size === 2)) continue; // at most two texts to read
          if (p) texts.add(p);
          refs.push({ seed: newSeed(), v: r.v, i: r.i });
          n++;
        }
      }
      refs.sort((a, b) => a.v - b.v || a.i - b.i); // questions about one text stay together
    }
    start(subject, 'topic', 0, refs);
  }
  function weakBox() {
    const all = history_();
    return `<section class="card weak"><h2>${T('Короткая тренировка по слабым темам', 'Trumpa silpnų temų treniruotė')}</h2><p class="muted small">${T('Тренажёр сам выбирает темы, где в последних попытках меньше 80%. Есть подсказки и вторая попытка.', 'Treniruoklis pats parenka temas, kurių paskutiniai rezultatai mažesni nei 80%. Yra užuominų ir antras bandymas.')}</p><div class="pick">${['math', 'lit'].map(k => {
      const w = weakTopics(k), any = all.some(a => a.subject === k && a.items.some(x => x.pts && (x.answered || a.status !== 'stopped')));
      return `<div><h3>${SUBJ[k].name}</h3>${w.length ? `<ul>${w.map(t => `<li><span lang="lt">${esc(t.topic)}</span><b>${Math.round(t.score * 100)}%</b></li>`).join('')}</ul><button class="btn main" data-act="topics" data-k="${k}">${T('Тренировать: ', 'Treniruotis: ')}${SUBJ[k].name.toLowerCase()}</button>` : `<p>${any ? T('Слабых тем сейчас нет.', 'Silpnų temų dabar nėra.') : T('Сначала реши хотя бы один тест, и здесь появятся темы.', 'Pirmiausia išspręsk bent vieną testą, ir čia atsiras temos.')}</p>`}</div>`;
    }).join('')}</div></section>`;
  }
  function resume() {
    S = load(CUR, null);
    if (!S) return false;
    if (S.content !== CONTENT) { // started before the tasks changed: keep the time, close it
      const all = history_();
      all.push({ id: S.id, content: S.content, subject: S.subject, mode: S.mode, variant: S.variant, seed: S.seed, start: S.start, end: Date.now(), ms: Math.round(S.ms), status: 'stopped', got: S.items.reduce((t, x) => t + x.got, 0), max: S.max || (S.subject === 'math' ? 30 : 25), items: [] });
      if (store(KEY, all)) localStorage.removeItem(CUR);
      S = null;
      return false;
    }
    Q = build(S);
    return true;
  }
  function tick() {
    if (!S) return;
    const now = Date.now(), d = now - last;
    last = now;
    if (d < SLEEP_MS) { // a longer gap means the computer slept
      S.ms += d;
      if (!document.hidden && !S.items[S.at].done) S.items[S.at].ms += d;
    }
    if (now - saveAt > 5000) { saveAt = now; store(CUR, S); }
    if (S.room) klass.beat(S.room, Q.filter((q, i) => q.pts && (S.mode === 'exam' ? complete(q, S.items[i].g) : S.items[i].done)).length);
    if (S.mode === 'exam' && S.ms >= EXAM_MS) return finish('timeout');
    const c = $('.clock');
    if (c) { c.textContent = S.mode === 'exam' ? mmss(EXAM_MS - S.ms) : mmss(S.ms); c.classList.toggle('low', S.mode === 'exam' && EXAM_MS - S.ms < 300000); }
  }
  function record(status) {
    const items = Q.map((q, i) => {
      const s = S.items[i], got = S.mode === 'exam' || !s.done ? grade(q, s.g) : s.got;
      return { topic: q.topic, area: q.area, pts: q.pts, got, ms: Math.round(s.ms), hints: s.hints, tries: s.tries, answered: touched(q, s.g), given: asText(q, s.g), right: rightText(q), g: s.g };
    });
    const sum = f => items.reduce((t, x) => t + f(x), 0);
    const a = { id: S.id, content: S.content, subject: S.subject, mode: S.mode, variant: S.variant, seed: S.seed, start: S.start, end: Date.now(), ms: Math.round(S.ms), status, got: sum(x => x.got), max: sum(x => x.pts), items, ...(S.refs ? { refs: S.refs } : {}) };
    if (S.room) { if (klass.finish(S.room, a)) localStorage.removeItem(CUR); } // goes to the teacher, not into the history of this computer
    else {
      const all = history_();
      all.push(a);
      if (store(KEY, all)) localStorage.removeItem(CUR);
    }
    clearInterval(timer);
    S = Q = null;
    return a;
  }
  function finish(status) { location.hash = '#result/' + record(status).id; }
  function closeCurrent() { if (S || resume()) record('stopped'); }

  /* ---------- test screen (Lithuanian, like the exam) ---------- */
  let pin = null; // the end of a line picked first in a matching task
  function digitGrid(q, vals, off) {
    let i = 0;
    return `<div class="sum">${q.rows.map(r => r === 'line' ? '<hr>' : `<div>${r.map(c => c.a !== undefined
      ? `<input class="cell" data-d="${i}" value="${esc(vals[i++])}" ${off} inputmode="numeric" autocomplete="off" aria-label="Langelis ${i}">`
      : `<span class="${c === '|' ? 'wall' : ''}">${c === '|' ? '' : c}</span>`).join('')}</div>`).join('')}</div>`;
  }
  function control(q, s) {
    const off = s.done ? 'disabled' : '', g = s.g;
    if (q.type === 'input') return `<div class="fields">${q.fields.map((f, i) => `<label class="field">${f.label ? `<span>${f.label}</span>` : ''}<span class="stem">${f.pre || ''}<input data-f="${i}" class="${f.pre ? 'end' : ''}" ${off} autocomplete="off" autocapitalize="off" spellcheck="false" ${f.kind ? '' : 'inputmode="numeric"'} value="${esc(g[i])}" ${f.label ? '' : 'aria-label="Atsakymas"'}></span>${f.unit ? `<span>${f.unit}</span>` : ''}</label>`).join('')}</div>`;
    if (q.type === 'choice' || q.type === 'checks') {
      const multi = q.type === 'checks';
      return `<div class="choices ${q.pics ? 'pics' : ''}">${q.options.map((o, i) => `<label><input type="${multi ? 'checkbox' : 'radio'}" name="c" data-c="${i}" ${off} ${(multi ? g.includes(i) : g === i) ? 'checked' : ''}><span>${o}</span></label>`).join('')}</div>`;
    }
    if (q.type === 'digits') return `${s.done ? '' : `<div class="tray" aria-label="Skaitmenys">${[...'0123456789'].map(n => `<button class="chip" data-dig="${n}">${n}</button>`).join('')}</div>`}${digitGrid(q, g, off)}`;
    if (q.type === 'match') return `<div class="links"><svg aria-hidden="true"></svg><div>${q.left.map((l, i) => `<button class="node" data-l="${i}" ${off}><span>${l}</span><i></i></button>`).join('')}</div><div>${q.options.map((o, i) => `<button class="node" data-r="${i}" ${off}><i></i><span>${o}</span></button>`).join('')}</div></div>
      ${s.done ? '' : '<p class="muted small">Nutempk liniją nuo vieno skrituliuko iki kito arba spustelėk abu. Liniją ištrinsi paspaudęs kryželį.</p>'}`;
    const all = pool(q), card = i => `<button class="chip" data-card="${i}" ${off}>${all[i]}</button>`;
    const rest = `<div class="pool" data-pool>${q.shuffled.filter(i => !g.includes(i)).map(card).join('')}</div>`;
    const how = s.done ? '' : '<p class="muted small">Nutempk kortelę pele į langelį arba spustelėk ją. Norėdamas grąžinti, spustelėk dar kartą.</p>';
    if (q.type === 'gap') return `${rest}<p class="gap">${q.gapText.replace(/\{(\d)\}/g, (_, k) => `<span class="slot" data-slot="${k}">${g[k] === null ? '' : card(g[k])}</span>`)}</p>${how}`;
    return `${rest}<ol class="slots">${q.items.map((_, k) => `<li><span class="slot" data-slot="${k}">${g[k] === null ? '' : card(g[k])}</span></li>`).join('')}</ol>${how}`;
  }
  const textCard = t => `<h2>${t[0]}</h2>${t[1].split('\n').map(p => `<p>${p}</p>`).join('')}${t[2] ? `<table class="facts"><tbody>${t[2].map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</tbody></table>` : ''}`;
  const number = i => Q.slice(0, i + 1).filter(q => q.pts).length;

  function drawLinks() {
    const box = $('.links');
    if (!box) return;
    const o = box.getBoundingClientRect(), g = S.items[S.at].g, lock = S.items[S.at].done;
    const at = sel => { const r = $(sel + ' i', box).getBoundingClientRect(); return [r.x + r.width / 2 - o.x, r.y + r.height / 2 - o.y]; };
    $$('.cut', box).forEach(x => x.remove());
    $('svg', box).innerHTML = g.map((r, l) => {
      if (r === null) return '';
      const [x1, y1] = at(`[data-l="${l}"]`), [x2, y2] = at(`[data-r="${r}"]`);
      if (!lock) box.insertAdjacentHTML('beforeend', `<button class="cut" data-cut="${l}" style="left:${x1 + (x2 - x1) * .3}px;top:${y1 + (y2 - y1) * .3}px" aria-label="Ištrinti liniją">×</button>`);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    }).join('') + '<line class="free"/>';
    $$('.node', box).forEach(n => n.classList.toggle('on', !!pin && n.dataset[pin.side] === String(pin.i)));
  }

  function viewTest() {
    if (!S && !resume()) { location.hash = '#home'; return; }
    clearInterval(timer);
    last = Date.now();
    timer = setInterval(tick, 500);
    drawTest();
  }
  const KEYS = ['card', 'l', 'r', 'dig', 'act'];
  function drawTest(note = '') {
    const i = S.at, q = Q[i], s = S.items[i], live = S.mode !== 'exam' && q.pts;
    const f = document.activeElement, fk = f && f.dataset && KEYS.find(k => f.dataset[k] !== undefined), focus = fk && `[data-${fk}="${f.dataset[fk]}"]`;
    const scroll = $('.read')?.dataset.at === String(i) ? $('.read').scrollTop : null;
    const verdict = s.done
      ? `<div class="msg ${s.got === q.pts ? 'ok' : 'no'}" role="status"><p class="${s.got === q.pts ? 'ok-t' : 'no-t'}">${s.got === q.pts ? '✓ Teisingai!' : s.got ? `◐ Iš dalies teisingai: ${s.got} iš ${q.pts} t.` : '✗ Neteisingai'}</p>
        ${s.got === q.pts ? '' : `<p>Teisingas atsakymas: <b>${esc(rightText(q))}</b></p>`}<p>${q.exp}</p></div>${help(q, s.g, s.got === q.pts)}` : '';
    const hints = s.hints ? `<div class="msg tip">${q.hints.slice(0, s.hints).map((h, k) => `<p><b>${k + 1} užuomina.</b> ${h}</p>`).join('')}</div>` : '';
    const next = i < Q.length - 1 ? `<button class="btn ${live && !s.done ? '' : 'main'}" data-go="${i + 1}">Toliau</button>` : `<button class="btn ${live && !s.done ? '' : 'main'}" data-act="sum">Suvestinė</button>`;
    const foot = `<div class="foot"><button class="btn" data-go="${i - 1}" ${i ? '' : 'disabled'}>Atgal</button><div class="row">
        ${q.pts ? `<button class="btn" data-act="mark" aria-pressed="${!!s.mark}">${s.mark ? 'Nuimti žymą' : 'Pažymėti'}</button>` : ''}
        ${helped(S.mode) && q.pts && !s.done && s.hints < q.hints.length ? '<button class="btn sun" data-act="hint">Užuomina</button>' : ''}
        ${live && !s.done ? '<button class="btn main" data-act="check">Tikrinti</button>' : ''}${next}</div></div>`;
    const body = q.type === 'text' ? `<article class="card page"><p class="muted small">${q.topic}. Atidžiai perskaityk, tada spausk „Toliau“.</p>${textCard(q.text)}${foot}</article>`
      : `${q.text ? `<article class="card read" data-at="${i}" tabindex="0" aria-label="Tekstas">${textCard(q.text)}</article>` : ''}<section class="card">
      <p class="muted small">${number(i)} klausimas iš ${number(Q.length)} · ${q.pts} ${q.pts === 1 ? 'taškas' : 'taškai'}${q.tag ? ` · ${q.tag}` : ''}</p>
      <p class="ask">${q.q}</p>${q.fig ? `<div class="fig">${q.fig}</div>` : ''}${control(q, s)}
      ${hints}${note ? `<p class="msg no" role="status">${note}</p>` : ''}${verdict}${foot}</section>`;
    app.innerHTML = `<div lang="lt"><div class="bar"><div><h1>${SUBJ[S.subject].lt}</h1><span class="muted">${MODE[S.mode].lt}${S.room ? ` · Nr. ${S.room.seat}` : ''}</span></div>
      <div class="row"><span class="clock" aria-label="Laikas"></span><button class="btn" data-act="sum">Suvestinė</button></div></div>
      <div class="dots">${Q.map((x, k) => { const t = S.items[k]; return `<button class="dot ${x.pts ? '' : 'txt'} ${t.done ? (t.got === x.pts ? 'ok' : 'no') : touched(x, t.g) ? 'has' : ''} ${t.mark ? 'mark' : ''} ${k === i ? 'now' : ''}" data-go="${k}" aria-label="${x.pts ? number(k) + ' klausimas' : x.topic}" ${k === i ? 'aria-current="true"' : ''}>${x.pts ? number(k) : 'T'}</button>`; }).join('')}</div>
      ${body}</div>`;
    if (scroll !== null && $('.read')) $('.read').scrollTop = scroll;
    if (focus) $(focus)?.focus({ preventScroll: true });
    drawLinks();
    tick();
  }
  function summary() {
    tick();
    if (!S) return;
    const st = Q.map((q, i) => { const t = S.items[i]; return S.mode !== 'exam' ? (t.done ? 2 : touched(q, t.g) ? 1 : 0) : complete(q, t.g) ? 2 : touched(q, t.g) ? 1 : 0; });
    const n = Q.filter((q, i) => q.pts && st[i] === 2).length, all = number(Q.length);
    const d = document.createElement('dialog');
    d.lang = 'lt';
    d.innerHTML = `<h2>Suvestinė</h2><p>Atlikta ${n} iš ${all}. Spustelėk klausimą, jei nori prie jo grįžti.</p>
      <ul class="sumup">${Q.map((q, i) => q.pts ? `<li><button data-go="${i}" class="s${st[i]}"><b>${number(i)}</b> ${['Neatsakyta', 'Nebaigta', 'Atlikta'][st[i]]}${S.items[i].mark ? ' · pažymėta' : ''}</button></li>` : '').join('')}</ul>
      ${n < all ? `<p class="msg no">Dar liko neatliktų klausimų: ${all - n}.</p>` : ''}
      <div class="foot"><button class="btn" data-act="close">Grįžti prie testo</button><button class="btn main" data-act="end">Pateikti darbą</button></div>`;
    d.addEventListener('close', () => d.remove());
    app.append(d);
    d.showModal();
  }
  function go(i) {
    tick();
    if (!S) return;
    const same = Q[i].type !== 'text' && Q[S.at].text === Q[i].text, keep = same && $('.read')?.scrollTop;
    S.at = i;
    pin = null;
    store(CUR, S);
    drawTest();
    if (keep && $('.read')) $('.read').scrollTop = keep;
    window.scrollTo(0, 0);
  }
  function check() {
    const q = Q[S.at], s = S.items[S.at];
    if (!complete(q, s.g)) return drawTest(q.type === 'checks' ? `Pažymėk ${q.ans.length} atsakymus.` : 'Pirmiausia atsakyk į visą klausimą.');
    tick();
    s.tries++;
    s.got = grade(q, s.g);
    if (helped(S.mode) && s.got < q.pts && s.tries === 1) {
      s.hints = Math.min(q.hints.length, s.hints + 1);
      store(CUR, S);
      return drawTest('Dar ne visai taip. Perskaityk užuominą ir pabandyk dar kartą.');
    }
    s.done = true;
    store(CUR, S);
    drawTest();
  }
  /* ---------- countdown to the exams ---------- */
  const DIAL = [['d', 90], ['h', 73], ['m', 56], ['s', 39]];
  const WORDS = T({ d: ['день', 'дня', 'дней'], h: ['час', 'часа', 'часов'], m: ['минута', 'минуты', 'минут'], s: ['секунда', 'секунды', 'секунд'] },
    { d: ['diena', 'dienos', 'dienų'], h: ['valanda', 'valandos', 'valandų'], m: ['minutė', 'minutės', 'minučių'], s: ['sekundė', 'sekundės', 'sekundžių'] });
  const FULL = { d: 70, h: 24, m: 60, s: 60 }; // the day ring is full ten weeks before the exam
  const examAt = k => Date.parse(SUBJ[k].date + 'T09:00:00+02:00'); // 9:00 in Vilnius, winter time
  let countTimer = 0;
  function countdowns() {
    const cards = ['lit', 'math'].filter(k => examAt(k) > Date.now()).map(k => `<section class="count ${k}" data-count="${k}" role="group" aria-label="${T('До экзамена: ', 'Iki egzamino: ')}${SUBJ[k].name}, ${dayText(SUBJ[k].date)}">
      <svg viewBox="0 0 200 200" aria-hidden="true">${DIAL.map(([u, r]) => `<circle class="rail" cx="100" cy="100" r="${r}"/><circle class="arc ${u}" data-arc="${u}" cx="100" cy="100" r="${r}" pathLength="100"/>`).join('')}</svg>
      <div><h2>${SUBJ[k].name}</h2><p class="small muted">${dayText(SUBJ[k].date)}, 9:00</p>
      <div class="units">${DIAL.map(([u]) => `<span class="unit ${u}"><b data-num="${u}"></b><small data-word="${u}">${WORDS[u][2]}</small></span>`).join('')}</div></div></section>`);
    return cards.length ? `<div class="counts">${cards.join('')}</div>` : '';
  }
  function runCountdowns() {
    clearInterval(countTimer);
    const step = () => {
      const list = $$('[data-count]');
      if (!list.length) return clearInterval(countTimer);
      for (const c of list) {
        const t = Math.max(0, Math.floor((examAt(c.dataset.count) - Date.now()) / 1000));
        const v = { d: Math.floor(t / 86400), h: Math.floor(t / 3600) % 24, m: Math.floor(t / 60) % 60, s: t % 60 };
        for (const u in v) {
          const n = $(`[data-num="${u}"]`, c);
          if (n.textContent === String(v[u])) continue;
          n.textContent = v[u];
          n.classList.remove('pop');
          void n.offsetWidth; // restart the animation
          n.classList.add('pop');
          $(`[data-word="${u}"]`, c).textContent = plural(v[u], ...WORDS[u]);
          $(`[data-arc="${u}"]`, c).style.strokeDasharray = `${Math.min(100, v[u] / FULL[u] * 100)} 100`;
        }
      }
    };
    step();
    countTimer = setInterval(step, 1000);
  }

  /* ---------- home ---------- */
  let pickS = 'math', pickM = 'exam';
  function viewHome() {
    const all = history_(), cur = load(CUR, null);
    const n = pickS === 'math' ? MATH_VARIANTS : LIT_VARIANTS;
    const past = v => all.filter(a => a.subject === pickS && a.variant === v && !extra(a.mode) && a.status !== 'stopped');
    let first = 1; while (first <= n && past(first).length) first++;
    if (first > n) first = pickS === 'math' ? 0 : 1;
    const vars = Array.from({ length: n }, (_, i) => i + 1).map(v => {
      const p = past(v), best = Math.max(...p.map(a => pct(a.got, a.max)));
      return `<label class="opt"><input type="radio" name="v" value="${v}" ${v === first ? 'checked' : ''}><b>${T(`Вариант ${v}`, `${v} variantas`)}</b><span>${p.length ? T(`пройден ${p.length} ${plural(p.length, 'раз', 'раза', 'раз')}, лучший ${best}%`, `spręsta ${p.length} ${plural(p.length, 'kartą', 'kartus', 'kartų')}, geriausias ${best}%`) : T('ещё не решал', 'dar nespręsta')}</span></label>`;
    }).join('') + (pickS === 'math' ? `<label class="opt"><input type="radio" name="v" value="0" ${first ? '' : 'checked'}><b>${T('Новые числа', 'Nauji skaičiai')}</b><span>${T('каждый раз другой тест', 'kaskart kitas testas')}</span></label>` : '');
    app.innerHTML = `<div class="stack">
      <div><h1>${T('Готовимся к проверке за 4 класс', 'Ruošiamės 4 klasės patikrinimui')}</h1></div>
      ${klass.homeBox()}
      ${countdowns()}
      ${cur ? `<div class="note"><span>${T('Есть незаконченный тест', 'Yra nebaigtas testas')}${cur.room ? T(` класса, номер ${cur.room.seat}`, ` su klase, numeris ${cur.room.seat}`) : ''}: ${SUBJ[cur.subject].name}, ${MODE[cur.mode].name.toLowerCase()}.</span><div class="row"><button class="btn" data-act="resume">${T('Продолжить', 'Tęsti')}</button><button class="btn" data-act="stop">${T('Завершить и записать', 'Baigti ir įrašyti')}</button></div></div>` : ''}
      ${all.length ? weakBox() : ''}
      <form class="stack" id="setup">
        <fieldset class="pick"><legend>${T('Предмет', 'Dalykas')}</legend>${['math', 'lit'].map(k => `<label class="opt"><input type="radio" name="s" value="${k}" ${pickS === k ? 'checked' : ''}><b>${SUBJ[k].name}</b><span>${k === 'math' ? T('20 заданий, 30 баллов', '20 užduočių, 30 taškų') : T('25 вопросов по 1 баллу, два текста', '25 klausimai po 1 tašką, du tekstai')}</span></label>`).join('')}</fieldset>
        <fieldset class="pick"><legend>${T('Режим', 'Režimas')}</legend>${['exam', 'train', 'hint'].map(k => `<label class="opt"><input type="radio" name="m" value="${k}" ${pickM === k ? 'checked' : ''}><b>${MODE[k].name}</b><span>${MODE[k].about}</span></label>`).join('')}</fieldset>
        <fieldset class="pick vars"><legend>${T('Вариант', 'Variantas')}</legend>${vars}</fieldset>
        <button class="btn main">${T('Начать тест', 'Pradėti testą')}</button>
      </form></div>`;
    runCountdowns();
  }

  /* ---------- review of one task ---------- */
  // The raw answer: saved with new attempts, read back from the text for older ones. null: only the text is known.
  function rawAnswer(q, x) {
    const b = blank(q), idx = (n, len) => n === null || (Number.isInteger(n) && n >= 0 && n < len);
    const fits = g => q.type === 'choice' ? idx(g, q.options.length)
      : Array.isArray(g) && (q.type === 'checks' ? g.every(n => n !== null && idx(n, q.options.length)) : g.length === b.length && g.every(n => q.type === 'input' || q.type === 'digits' ? typeof n === 'string' : idx(n, q.type === 'match' ? q.options.length : pool(q).length)));
    if (x.g !== undefined) return fits(x.g) ? x.g : null;
    if (!x.given) return b;
    let g = null;
    if (q.type === 'choice') g = q.options.findIndex(o => plain(o) === x.given);
    if (q.type === 'checks') g = x.given.split(' · ').map(t => q.options.findIndex(o => plain(o) === t));
    if (q.type === 'digits') g = [...x.given.replace(/; /g, '')].map(c => c === '–' ? '' : c);
    if (q.type === 'input') g = x.given.split('; ').map((t, i) => { const f = q.fields[i] || {}; if (f.pre && t.startsWith(f.pre)) t = t.slice(f.pre.length); if (f.unit && t.endsWith(' ' + f.unit)) t = t.slice(0, -f.unit.length - 1); return t === '–' ? '' : t; });
    return g !== null && g !== -1 && fits(g) ? g : null;
  }
  const yes = t => `<b class="ok-t">${t}</b>`, no_ = t => `<b class="no-t">${t}</b>`;
  function gridView(q, vals, right) { // a filled column sum; cells that differ from the right ones are red
    let i = 0;
    return `<div class="sum">${q.rows.map(r => r === 'line' ? '<hr>' : `<div>${r.map(c => { if (c.a === undefined) return `<span class="${c === '|' ? 'wall' : ''}">${c === '|' ? '' : c}</span>`; const v = vals[i], ok = v === right[i++]; return `<span class="cell ${ok ? 'good' : 'bad'}">${esc(v) || '&nbsp;'}</span>`; }).join('')}</div>`).join('')}</div>`;
  }
  // The child's answer next to the right one, mistakes marked with a colour and a sign.
  function compare(q, g) {
    if (q.type === 'choice' || q.type === 'checks') {
      const mine = i => q.type === 'choice' ? g === i : g.includes(i), good = i => q.type === 'choice' ? q.ans === i : q.ans.includes(i);
      return `<ul class="marks ${q.pics ? 'pics' : ''}">${q.options.map((o, i) => `<li class="${good(i) ? 'good' : mine(i) ? 'bad' : ''}"><span class="sign">${good(i) ? '✓' : mine(i) ? '✗' : ''}</span><span lang="lt">${o}</span>${mine(i) ? `<em>${good(i) ? T('твой ответ, верно', 'tavo atsakymas, teisingai') : T('твой ответ', 'tavo atsakymas')}</em>` : good(i) ? `<em>${T('правильный ответ', 'teisingas atsakymas')}</em>` : ''}</li>`).join('')}</ul>`;
    }
    if (q.type === 'digits') {
      const a = answers(q), all = a.every((x, i) => x === g[i]);
      return `<div class="pair"><figure><figcaption>${T('Твой ответ', 'Tavo atsakymas')}</figcaption>${gridView(q, g, a)}</figure>${all ? '' : `<figure><figcaption>${T('Как правильно', 'Kaip teisinga')}</figcaption>${gridView(q, a, a)}</figure>`}</div>`;
    }
    const table = (head, rows) => `<div class="scroll"><table class="cmp"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody lang="lt">${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const cell = (ok, mine) => mine === '' ? `<span class="muted" lang="${T.lang}">${T('пусто', 'tuščia')}</span>` : ok ? `${yes('✓')} ${mine}` : `${no_('✗')} ${mine}`;
    if (q.type === 'input') return table([T('Вопрос', 'Klausimas'), T('Твой ответ', 'Tavo atsakymas'), T('Правильно', 'Teisingai')], q.fields.map((f, i) => { const u = f.unit ? ' ' + f.unit : ''; return [f.label || 'Atsakymas', cell(fieldOk(f, g[i]), String(g[i]).trim() === '' ? '' : (f.pre || '') + esc(g[i]) + u), yes((f.pre || '') + f.ans + u)]; }));
    const a = answers(q);
    if (q.type === 'match') return table(['', T('Твой ответ', 'Tavo atsakymas'), T('Правильно', 'Teisingai')], q.left.map((l, i) => [l, cell(g[i] === a[i], g[i] === null ? '' : q.options[g[i]]), yes(q.options[a[i]])]));
    const all = pool(q);
    if (q.type === 'gap') return `<p class="filled" lang="lt">${q.gapText.replace(/\{(\d)\}/g, (_, k) => g[k] === +k ? yes(all[k]) : `${g[k] === null ? '' : `<s class="no-t">${all[g[k]]}</s> `}${yes(all[k])}`)}</p>`;
    return table(['', T('Твой порядок', 'Tavo eilė'), T('Правильный порядок', 'Teisinga eilė')], q.items.map((t, i) => [i + 1, cell(g[i] === i, g[i] === null ? '' : all[g[i]]), t]));
  }
  // Where the text gives the answer: only the paragraphs and table rows that matter.
  function places(q) {
    if (!q.why || q.why.length < 2) return '';
    const marks = q.why.slice(1), out = q.src.map(t => {
      const ps = t[1].split('\n').map(p => { let h = p; for (const m of marks) h = h.replace(m, '<mark>$&</mark>'); return h === p ? '' : `<p>${h}</p>`; }).join('');
      const rows = (t[2] || []).filter(r => marks.includes('#' + r[0])).map(r => `<p><mark>${r[0]}: ${r[1]}</mark></p>`).join('');
      return ps || rows ? `<p class="small muted">${t[0]}</p>${ps}${rows}` : '';
    }).join('');
    return `<h4>${T('Где ответ в тексте', 'Kur tekste yra atsakymas')}</h4><blockquote lang="lt">${out}</blockquote>`;
  }
  // Likely cause (when the answer is wrong) and the full explanation in the language of the interface.
  function help(q, g, right, open) {
    const e = explain(q, g, right);
    if (!e.steps.length) return '';
    return `<div lang="${T.lang}">${e.slip.length ? `<div class="msg cause"><b>${T('В чём ошибка.', 'Kur klaida.')}</b> ${e.slip.join(' ')}</div>` : ''}
      <details class="ru" ${open ? 'open' : ''}><summary class="btn">${T('Объяснить по-русски', 'Paaiškinti plačiau')}</summary><div>${e.steps.length > 1 ? `<ol>${e.steps.map(t => `<li>${t}</li>`).join('')}</ol>` : `<p>${e.steps[0]}</p>`}${e.fig ? `<div class="fig">${e.fig}</div>` : ''}${places(q)}</div></details></div>`;
  }

  /* ---------- result ---------- */
  function review(q, x, full) {
    const g = rawAnswer(q, x);
    return `<div lang="lt"><p>${q.q}</p>${q.fig ? `<div class="fig">${q.fig}</div>` : ''}</div>
      ${!full && !x.given ? `<p class="no-t">${T('Ответа нет.', 'Atsakymo nėra.')}</p>` : ''}${g === null && q.type !== 'choice' ? `<p>${T('Ответ', 'Atsakymas')}: <b class="${full ? 'ok-t' : 'no-t'}" lang="lt">${esc(x.given)}</b></p>${full ? '' : `<p>${T('Верно', 'Teisingai')}: <b class="ok-t" lang="lt">${esc(x.right)}</b></p>`}` : compare(q, g)}
      <p class="exp" lang="lt">${q.exp}</p>${help(q, g, full)}`;
  }
  function viewResult(id) {
    const own = history_().find(x => x.id === id), a = own || klass.last(id);
    if (!a) { app.innerHTML = `<p>${T('Такой попытки нет в истории.', 'Tokio bandymo istorijoje nėra.')}</p>`; return; }
    app.innerHTML = own ? resultHtml(a) : resultHtml(a, klass.pupilParts());
  }
  // parts: for a class test, what stands above the title and at the bottom instead of the buttons
  function resultHtml(a, parts) {
    const qs = a.content === CONTENT ? build(a) : null;
    const scored = a.items.filter(x => x.pts), areas = [...new Set(scored.map(x => x.area))];
    const wrong = scored.filter(x => x.got < x.pts).length;
    const fixBox = parts || !qs || !wrong ? '' : `<div class="note"><span><b>${T('Исправить ошибки.', 'Ištaisyti klaidas.')}</b> ${a.subject === 'math' ? T('Те же задания ещё раз и к каждому похожее с новыми числами.', 'Tos pačios užduotys dar kartą ir prie kiekvienos panaši su naujais skaičiais.') : T('Те же вопросы ещё раз, ответы в другом порядке.', 'Tie patys klausimai dar kartą, atsakymai kita tvarka.')} ${T('Можно открыть подсказку, после ошибки есть вторая попытка.', 'Galima atsiversti užuominą, suklydus yra antras bandymas.')}</span><button class="btn main" data-act="fix" data-id="${esc(a.id)}">${T('Исправить ошибки', 'Ištaisyti klaidas')}: ${wrong}</button></div>`;
    let seen = null;
    let no = 0;
    const rows = a.items.map((x, i) => {
      if (!x.pts) return `<div class="item read-row"><span>${esc(x.topic)}: ${T('чтение', 'skaitymas')}</span><span class="muted small">${dur(x.ms)}</span></div>`;
      no++;
      const full = x.got === x.pts, q = qs && qs[i];
      const text = q && q.text && q.text !== seen ? (seen = q.text, `<details class="card"><summary>${T('Текст', 'Tekstas')}: ${q.text[0]}</summary><div lang="lt">${textCard(q.text)}</div></details>`) : '';
      const extra = [x.hints ? T(`подсказок: ${x.hints}`, `užuominų: ${x.hints}`) : '', x.tries > 1 ? T('со второй попытки', 'iš antro karto') : ''].filter(Boolean).join(', ');
      return `${text}<details class="item" ${full ? '' : 'open'}><summary><span class="muted">${no}</span><span class="${full ? 'ok-t' : 'no-t'}" aria-label="${full ? T('верно', 'teisingai') : x.got ? T('частично', 'iš dalies') : T('неверно', 'neteisingai')}">${full ? '✓' : x.got ? '◐' : '✗'}</span>
        <span>${esc(x.topic)}${extra ? ` <span class="muted small">(${extra})</span>` : ''}</span><span class="muted small t">${dur(x.ms)}</span><span class="nb">${x.got} ${T('из', 'iš')} ${x.pts}</span></summary>
        <div class="in"><p class="muted small">${T('Время на задание: ', 'Laikas užduočiai: ')}${dur(x.ms)}</p>${q ? review(q, x, full) : `<p>${T('Ответ', 'Atsakymas')}: <b class="${full ? 'ok-t' : 'no-t'}" lang="lt">${esc(x.given || T('нет ответа', 'atsakymo nėra'))}</b></p>${full ? '' : `<p>${T('Верно', 'Teisingai')}: <b class="ok-t" lang="lt">${esc(x.right)}</b></p>`}`}</div></details>`;
    }).join('');
    return `<div class="stack">${parts ? parts.head : ''}<div><h1>${SUBJ[a.subject].name}: ${a.got} ${T('из', 'iš')} ${a.max}</h1>
      <p class="muted">${new Date(a.start).toLocaleString(T.locale, { dateStyle: 'long', timeStyle: 'short' })} · ${MODE[a.mode].name} · ${a.mode === 'topic' ? '' : (a.variant ? T('вариант ' + a.variant, a.variant + ' variantas') : T('новые числа', 'nauji skaičiai')) + ' · '}${STATUS[a.status]}</p></div>
      <div class="tiles"><div class="tile"><div class="big">${pct(a.got, a.max)}%</div><span>${T('результат', 'rezultatas')}</span></div>
        <div class="tile"><div class="big">${scored.filter(x => x.got === x.pts).length} ${T('из', 'iš')} ${scored.length}</div><span>${T('заданий верно', 'užduočių teisingai')}</span></div>
        <div class="tile"><div class="big">${dur(a.ms)}</div><span>${T('всего времени', 'visas laikas')}</span></div></div>
      ${fixBox}
      <section class="card"><h2>${T('По разделам', 'Pagal sritis')}</h2>${meterTable(areas.map(k => { const l = scored.filter(x => x.area === k); return { name: AREA[k], got: l.reduce((t, x) => t + x.got, 0), max: l.reduce((t, x) => t + x.pts, 0), ms: l.reduce((t, x) => t + x.ms, 0) }; }), T('Раздел', 'Sritis'), T('Время', 'Laikas'))}</section>
      <section class="card"><h2>${T('Все задания', 'Visos užduotys')}</h2><p class="muted small">${T('Время идёт, пока задание открыто и не проверено. Чтение текста считается отдельно.', 'Laikas skaičiuojamas, kol užduotis atversta ir nepatikrinta. Teksto skaitymas skaičiuojamas atskirai.')}</p>${rows}</section>
      ${parts ? parts.foot : `<div class="row"><a class="btn main" style="text-decoration:none" href="#home">${T('К тестам', 'Į testus')}</a>${extra(a.mode) ? '' : `<button class="btn" data-act="again" data-id="${esc(a.id)}">${T('Пройти этот вариант ещё раз', 'Spręsti šį variantą dar kartą')}</button>`}</div>`}</div>`;
  }
  const meterTable = (rows, head, timeHead) => `<div class="scroll"><table><thead><tr><th>${head}</th><th>${T('Баллы', 'Taškai')}</th><th class="n">%</th><th class="n">${timeHead}</th></tr></thead><tbody>${rows.map(r =>
    `<tr><td>${esc(r.name)}</td><td><div class="meter"><i style="width:${pct(r.got, r.max)}%"></i></div></td><td class="n">${pct(r.got, r.max)}</td><td class="n">${dur(r.ms)}</td></tr>`).join('')}</tbody></table></div>`;

  /* ---------- history ---------- */
  function viewHistory() {
    const all = history_().slice().sort((a, b) => b.start - a.start);
    app.innerHTML = `<div class="stack"><h1>${T('История', 'Istorija')}</h1>
      ${all.length ? `<div class="card scroll"><table><thead><tr><th>${T('Когда', 'Kada')}</th><th>${T('Предмет', 'Dalykas')}</th><th>${T('Режим', 'Režimas')}</th><th>${T('Вариант', 'Variantas')}</th><th class="n">${T('Баллы', 'Taškai')}</th><th class="n">%</th><th class="n">${T('Время', 'Laikas')}</th><th></th></tr></thead><tbody>${all.map(a =>
        `<tr><td class="nb"><a href="#result/${esc(a.id)}">${new Date(a.start).toLocaleString(T.locale, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</a></td><td>${SUBJ[a.subject].name}</td><td>${MODE[a.mode].name}${a.status === 'done' ? '' : ` <span class="muted small">(${STATUS[a.status]})</span>`}</td><td>${a.mode === 'topic' ? '–' : a.variant || T('новые числа', 'nauji skaičiai')}</td><td class="n">${a.got} ${T('из', 'iš')} ${a.max}</td><td class="n">${pct(a.got, a.max)}</td><td class="n">${dur(a.ms)}</td><td class="n"><button class="link small" data-act="del" data-id="${esc(a.id)}">${T('Удалить', 'Ištrinti')}</button></td></tr>`).join('')}</tbody></table></div>` : `<p class="card">${T('Пока пусто. Первая попытка появится здесь сразу после теста.', 'Kol kas tuščia. Pirmas bandymas čia atsiras iškart po testo.')}</p>`}
      <section class="card"><h2>${T('Копия истории', 'Istorijos kopija')}</h2><p>${T('История хранится в этом браузере на этом компьютере. Если очистить данные браузера, она пропадёт, поэтому иногда скачивайте копию.', 'Istorija saugoma šioje naršyklėje, šiame kompiuteryje. Išvalius naršyklės duomenis ji dings, todėl kartais atsisiųskite kopiją.')}</p>
      <div class="row"><button class="btn" data-act="export" ${all.length ? '' : 'disabled'}>${T('Скачать копию', 'Atsisiųsti kopiją')}</button><label class="btn">${T('Загрузить копию', 'Įkelti kopiją')}<input type="file" id="imp" accept="application/json,.json" hidden></label></div></section></div>`;
  }
  const valid = a => a && typeof a.id === 'string' && SUBJ[a.subject] && MODE[a.mode] && STATUS[a.status] &&
    ['start', 'ms', 'got', 'max', 'seed', 'variant'].every(k => Number.isFinite(a[k])) && Array.isArray(a.items) &&
    extra(a.mode) === Array.isArray(a.refs) && (!a.refs || a.refs.length === a.items.length && a.refs.every(r => r && Number.isFinite(r.seed) && (a.subject === 'math' && mathKinds.includes(r.id) || r.id === undefined && Number.isInteger(r.i) && r.i >= 0 && r.i < (a.subject === 'math' ? 20 : 27) && (a.subject === 'math' || Number.isInteger(r.v ?? a.variant) && (r.v ?? a.variant) >= 1 && (r.v ?? a.variant) <= LIT_VARIANTS)))) &&
    a.items.every(x => x && AREA[x.area] && ['pts', 'got', 'ms', 'hints', 'tries'].every(k => Number.isFinite(x[k])));
  function doExport() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(history_(), null, 1)], { type: 'application/json' }));
    const l = Object.assign(document.createElement('a'), { href: url, download: `istorija-${dayKey(Date.now())}.json` });
    l.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function doImport(file) {
    let list;
    try { list = JSON.parse(await file.text()); } catch { list = null; }
    if (!Array.isArray(list)) return alert(T('Это не файл истории.', 'Tai ne istorijos failas.'));
    const all = history_(), have = new Set(all.map(a => a.id));
    const add = list.filter(a => valid(a) && !have.has(a.id));
    store(KEY, all.concat(add));
    alert(T(`Добавлено попыток: ${add.length}.`, `Pridėta bandymų: ${add.length}.`));
    viewHistory();
  }

  /* ---------- statistics ---------- */
  const tries = n => T(plural(n, 'попытка', 'попытки', 'попыток'), plural(n, 'bandymas', 'bandymai', 'bandymų'));
  let fMode = 'all', fSubj = 'all';
  function viewStats() {
    const list = history_().filter(a => (fMode === 'all' || a.mode === fMode) && (fSubj === 'all' || a.subject === fSubj));
    const full = list.filter(a => a.status !== 'stopped' && (extra(fMode) || !extra(a.mode))); // redone mistakes would spoil the averages
    const avg = l => l.length ? Math.round(l.reduce((t, a) => t + a.got / a.max * 100, 0) / l.length) : null;
    const show = v => v === null ? '–' : v + '%';
    const days = [...new Set(list.map(a => dayKey(a.start)))].sort();
    const rows = days.map(d => {
      const l = list.filter(a => dayKey(a.start) === d), f = full.filter(a => dayKey(a.start) === d);
      return { d, n: l.length, math: avg(f.filter(a => a.subject === 'math')), lit: avg(f.filter(a => a.subject === 'lit')), best: f.length ? Math.max(...f.map(a => pct(a.got, a.max))) : null, ms: l.reduce((t, a) => t + a.ms, 0) };
    });
    const topics = {};
    for (const a of list) for (const x of a.items) {
      if (extra(a.mode) && !extra(fMode)) continue;
      if (!x.pts || (!x.answered && a.status === 'stopped')) continue;
      const t = topics[a.subject + x.topic] ??= { name: `${x.topic} (${SUBJ[a.subject].name.toLowerCase()})`, got: 0, max: 0, sum: 0, n: 0 };
      t.got += x.got; t.max += x.pts; t.sum += x.ms; t.n++;
    }
    const weak = Object.values(topics).map(t => ({ ...t, ms: t.sum / t.n })).sort((a, b) => a.got / a.max - b.got / b.max || b.ms - a.ms);
    const opt = (o, v) => o.map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('');
    app.innerHTML = `<div class="stack"><h1>${T('Статистика', 'Statistika')}</h1>
      <div class="filters"><label>${T('Предмет', 'Dalykas')} <select data-flt="s">${opt([['all', T('все', 'visi')], ['math', SUBJ.math.name], ['lit', SUBJ.lit.name]], fSubj)}</select></label>
        <label>${T('Режим', 'Režimas')} <select data-flt="m">${opt([['all', T('все', 'visi')], ...Object.entries(MODE).map(([k, m]) => [k, m.name])], fMode)}</select></label></div>
      ${list.length ? `<div class="tiles"><div class="tile"><div class="big">${list.length}</div><span>${tries(list.length)}</span></div>
        <div class="tile"><div class="big">${show(avg(full))}</div><span>${T('средний результат', 'vidutinis rezultatas')}</span></div>
        <div class="tile"><div class="big">${show(full.length ? Math.max(...full.map(a => pct(a.got, a.max))) : null)}</div><span>${T('лучший результат', 'geriausias rezultatas')}</span></div>
        <div class="tile"><div class="big">${dur(list.reduce((t, a) => t + a.ms, 0))}</div><span>${T('всего за тестами', 'iš viso prie testų')}</span></div></div>
      <section class="card"><h2>${T('Средний результат по дням, %', 'Vidutinis dienos rezultatas, %')}</h2><div class="scroll">${lineChart(rows)}</div></section>
      <section class="card"><h2>${T('Время за тестами по дням, минуты', 'Laikas prie testų pagal dienas, minutės')}</h2><div class="scroll">${timeChart(rows)}</div></section>
      <section class="card"><h2>${T('По дням', 'Pagal dienas')}</h2><div class="scroll"><table><thead><tr><th>${T('День', 'Diena')}</th><th class="n">${T('Попыток', 'Bandymų')}</th><th class="n">${T('Математика', 'Matematika')}</th><th class="n">${T('Литовский', 'Lietuvių kalba')}</th><th class="n">${T('Лучший', 'Geriausias')}</th><th class="n">${T('Время', 'Laikas')}</th></tr></thead><tbody>${rows.slice().reverse().map(r =>
        `<tr><td>${dayText(r.d)}</td><td class="n">${r.n}</td><td class="n">${show(r.math)}</td><td class="n">${show(r.lit)}</td><td class="n">${show(r.best)}</td><td class="n">${dur(r.ms)}</td></tr>`).join('')}</tbody></table></div><p class="muted small">${T('Прерванные попытки входят в число попыток и время, но не в средний результат.', 'Nutraukti bandymai įskaičiuojami į bandymų skaičių ir laiką, bet ne į vidutinį rezultatą.')}</p></section>
      <section class="card"><h2>${T('По темам, сначала слабые', 'Pagal temas, pirmiausia silpnos')}</h2>${meterTable(weak, T('Тема', 'Tema'), T('В среднем на задание', 'Vidutiniškai užduočiai'))}</section>` : `<p class="card">${T('Здесь появятся графики, когда будет хотя бы одна попытка.', 'Grafikai čia atsiras po pirmo bandymo.')}</p>`}</div>`;
  }
  const W = 960, H = 260, L = 44, Rr = 70, Top = 14, B = 32;
  function xScale(rows) {
    const t = rows.map(r => +new Date(r.d)), a = t[0], z = t[t.length - 1];
    return i => a === z ? (L + W - Rr) / 2 : L + 24 + (t[i] - a) / (z - a) * (W - L - Rr - 48);
  }
  function frame(rows, x, ticks, y) {
    const step = Math.ceil(rows.length / 8);
    return ticks.map(v => `<line x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('') +
      rows.map((r, i) => (rows.length - 1 - i) % step ? '' : `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${dayShort(r.d)}</text>`).join('');
  }
  const hits = (rows, x, label) => rows.map((r, i) => {
    const a = i ? (x(i - 1) + x(i)) / 2 : L, b = i < rows.length - 1 ? (x(i) + x(i + 1)) / 2 : W - Rr;
    return `<rect class="hit" x="${a}" y="0" width="${Math.max(1, b - a)}" height="${H}" data-tip="${esc(label(r))}"/>`;
  }).join('');
  function lineChart(rows) {
    const x = xScale(rows), y = v => Top + (H - Top - B) * (1 - v / 100), keys = ['math', 'lit'].filter(k => rows.some(r => r[k] !== null));
    if (!keys.length) return `<p class="muted">${T('Пока нет законченных попыток.', 'Baigtų bandymų dar nėra.')}</p>`;
    const ends = keys.map(k => { const i = rows.findLastIndex(r => r[k] !== null); return { k, x: x(i), y: y(rows[i][k]), v: rows[i][k] }; });
    if (ends.length === 2 && Math.abs(ends[0].y - ends[1].y) < 16 && Math.abs(ends[0].x - ends[1].x) < 60) { const [a, b] = ends[0].y <= ends[1].y ? ends : [ends[1], ends[0]]; a.ly = a.y - 8; b.ly = b.y + 10; }
    const marks = keys.map(k => {
      const p = rows.map((r, i) => r[k] === null ? null : [x(i), y(r[k])]).filter(Boolean);
      return `<polyline points="${p.map(q => q.join()).join(' ')}" fill="none" stroke="${SUBJ[k].color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` +
        p.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="5" fill="${SUBJ[k].color}" stroke="var(--card)" stroke-width="2"/>`).join('');
    }).join('');
    return `${keys.length > 1 ? `<div class="key">${keys.map(k => `<span><i style="background:${SUBJ[k].color}"></i>${SUBJ[k].name}</span>`).join('')}</div>` : `<p class="muted small">${SUBJ[keys[0]].name}</p>`}
      <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${T('Средний результат по дням, данные в таблице ниже', 'Vidutinis dienos rezultatas, duomenys lentelėje žemiau')}">${frame(rows, x, [0, 25, 50, 75, 100], y)}${marks}
      ${ends.map(e => `<text x="${e.x + 10}" y="${(e.ly ?? e.y) + 4}">${e.v}%</text>`).join('')}
      ${hits(rows, x, r => `${dayText(r.d)}\n${keys.filter(k => r[k] !== null).map(k => `${SUBJ[k].name}: ${r[k]}%`).join('\n') || T('нет законченных', 'baigtų nėra')}`)}</svg>`;
  }
  function timeChart(rows) {
    const m = rows.map(r => r.ms / 60000), max = Math.max(...m), step = [1, 5, 10, 15, 30, 60, 120].find(s => max / s <= 4) || 240;
    const top = Math.max(step, Math.ceil(max / step) * step), y = v => Top + (H - Top - B) * (1 - v / top), x = xScale(rows);
    const gap = rows.length > 1 ? Math.min(...rows.slice(1).map((_, i) => x(i + 1) - x(i))) : 60, w = Math.max(3, Math.min(24, gap - 2));
    const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${T('Минуты за тестами по дням, данные в таблице ниже', 'Minutės prie testų pagal dienas, duomenys lentelėje žemiau')}">${frame(rows, x, ticks, y)}
      ${m.map((v, i) => { const h = y(0) - y(v), r = Math.min(4, h, w / 2), a = x(i) - w / 2; return h < 0.5 ? '' : `<path d="M${a} ${y(0)} V${y(v) + r} q0 ${-r} ${r} ${-r} h${w - 2 * r} q${r} 0 ${r} ${r} V${y(0)} z" fill="var(--accent)"/>`; }).join('')}
      ${hits(rows, x, r => `${dayText(r.d)}\n${dur(r.ms)}, ${r.n} ${tries(r.n)}`)}</svg>`;
  }

  /* ---------- events ---------- */
  const answer = fn => { const s = S.items[S.at]; if (s.done) return; fn(s); store(CUR, S); };
  const dotNow = () => $('.dot.now')?.classList.toggle('has', touched(Q[S.at], S.items[S.at].g));
  app.addEventListener('input', e => {
    if (e.target.dataset.d !== undefined) return setDigit(e.target, (e.target.value.match(/\d/g) || []).pop() || '');
    if (e.target.dataset.f !== undefined) { answer(s => { s.g[+e.target.dataset.f] = e.target.value; }); dotNow(); }
  });
  app.addEventListener('change', e => {
    const d = e.target.dataset;
    if (e.target.name === 's') { pickS = e.target.value; viewHome(); $(`[name=s][value=${pickS}]`).focus(); }
    else if (e.target.name === 'm') pickM = e.target.value;
    else if (e.target.id === 'imp') { if (e.target.files[0]) doImport(e.target.files[0]); }
    else if (d.flt) { if (d.flt === 's') fSubj = e.target.value; else fMode = e.target.value; viewStats(); }
    else if (d.c !== undefined) {
      const i = +d.c;
      answer(s => { if (Q[S.at].type === 'choice') s.g = i; else s.g = e.target.checked ? [...s.g, i] : s.g.filter(x => x !== i); });
      dotNow();
    }
  });
  app.addEventListener('submit', e => {
    e.preventDefault();
    if (e.target.id !== 'setup') return; // class.js has its own forms
    const f = new FormData(e.target);
    start(f.get('s'), f.get('m'), +f.get('v'));
  });
  app.addEventListener('keydown', e => {
    const t = e.target.dataset;
    if (t.d !== undefined && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); return $(`[data-d="${+t.d + (e.key === 'ArrowLeft' ? -1 : 1)}"]`)?.focus(); }
    if (e.key !== 'Enter' || (t.f === undefined && t.d === undefined)) return;
    if (S.mode !== 'exam') return check();
    if (t.d !== undefined) return S.at < Q.length - 1 ? go(S.at + 1) : undefined;
    const next = $(`[data-f="${+e.target.dataset.f + 1}"]`);
    if (next) next.focus(); else if (S.at < Q.length - 1) go(S.at + 1);
  });
  app.addEventListener('click', e => {
    const b = e.target.closest('button');
    const dragged = moved && e.detail > 0; // the click a browser adds after a drag; keyboard clicks have detail 0
    moved = false;
    if (!b || dragged) return;
    const d = b.dataset;
    if (d.go !== undefined) return go(+d.go);
    if (d.card !== undefined) return place(+d.card, b.closest('[data-slot]') ? null : S.items[S.at].g.indexOf(null));
    if (d.dig !== undefined) { const c = aim && aim.isConnected && !aim.value ? aim : $$('.cell').find(x => !x.value); if (c) { setDigit(c, d.dig); ($$('.cell').find(x => !x.value) || c).focus(); } return; }
    if (d.cut !== undefined) { answer(s => { s.g[+d.cut] = null; }); return drawTest(); }
    if (d.l !== undefined || d.r !== undefined) return pick(d.l !== undefined ? 'l' : 'r', +(d.l ?? d.r));
    if (d.act === 'check') return check();
    if (d.act === 'hint') { answer(s => { s.hints++; }); return drawTest(); }
    if (d.act === 'mark') { S.items[S.at].mark = !S.items[S.at].mark; store(CUR, S); return drawTest(); }
    if (d.act === 'sum') return summary();
    if (d.act === 'close') return b.closest('dialog').close();
    if (d.act === 'end') { tick(); if (S) finish('done'); return; }
    if (d.act === 'resume') location.hash = '#test';
    if (d.act === 'stop') { closeCurrent(); viewHome(); }
    if (d.act === 'export') doExport();
    if (d.act === 'topics') return startTopics(d.k);
    if (d.act === 'fix') { const a = history_().find(x => x.id === d.id); if (a) startFix(a); }
    if (d.act === 'again') { const a = history_().find(x => x.id === d.id); start(a.subject, a.mode, a.variant); }
    if (d.act === 'del' && confirm(T('Удалить эту попытку из истории? Вернуть её будет нельзя.', 'Ištrinti šį bandymą iš istorijos? Jo sugrąžinti nebus galima.'))) { store(KEY, history_().filter(a => a.id !== d.id)); viewHistory(); }
  });
  /* mouse work: drag cards and digits, pull lines */
  let drag = null, moved = false, aim = null;
  function setDigit(cell, v) {
    cell.value = v;
    answer(s => { s.g[+cell.dataset.d] = v; });
    dotNow();
  }
  function place(card, slot) { // slot null: back to the pool
    if (slot === -1) return;
    answer(s => {
      const from = s.g.indexOf(card);
      if (from >= 0) s.g[from] = slot === null ? null : s.g[slot];
      if (slot !== null) s.g[slot] = card;
    });
    drawTest();
  }
  function link(a, b) { answer(s => { s.g[a.side === 'l' ? a.i : b.i] = a.side === 'l' ? b.i : a.i; }); pin = null; drawTest(); }
  function pick(side, i) {
    if (pin && pin.side !== side) return link(pin, { side, i });
    pin = pin && pin.i === i ? null : { side, i };
    drawLinks();
  }
  app.addEventListener('focusin', e => { if (e.target.dataset.d !== undefined) aim = e.target; });
  app.addEventListener('pointerdown', e => {
    moved = false;
    const el = e.target.closest('[data-card],[data-dig],[data-l],[data-r]');
    if (el && !el.disabled && e.button === 0) drag = { el, x: e.clientX, y: e.clientY };
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    if (!moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    const d = drag.el.dataset, r = drag.el.getBoundingClientRect();
    if (d.l !== undefined || d.r !== undefined) {
      moved = true;
      const o = $('.links').getBoundingClientRect(), p = $('i', drag.el).getBoundingClientRect(), line = $('.free');
      Object.entries({ x1: p.x + p.width / 2 - o.x, y1: p.y + p.height / 2 - o.y, x2: e.clientX - o.x, y2: e.clientY - o.y }).forEach(([k, v]) => line.setAttribute(k, v));
      return;
    }
    if (!moved) {
      moved = true;
      drag.ghost = drag.el.cloneNode(true);
      drag.ghost.className = 'chip ghost';
      drag.ghost.style.width = r.width + 'px';
      document.body.append(drag.ghost);
      drag.el.classList.add('away');
    }
    drag.ghost.style.transform = `translate(${e.clientX - r.width / 2}px,${e.clientY - r.height / 2}px)`;
    $$('.over').forEach(x => x.classList.remove('over'));
    document.elementFromPoint(e.clientX, e.clientY)?.closest(d.dig !== undefined ? '.cell' : '[data-slot]')?.classList.add('over');
  });
  function drop(e) {
    if (!drag) return;
    const { el, ghost } = drag, d = el.dataset;
    drag = null;
    if (!moved) return;
    ghost?.remove();
    el.classList.remove('away');
    $$('.over').forEach(x => x.classList.remove('over'));
    if (!S) return;
    const to = e.type === 'pointerup' && document.elementFromPoint(e.clientX, e.clientY);
    if (d.dig !== undefined) { const c = to && to.closest('.cell'); if (c) setDigit(c, d.dig); return; }
    if (d.card !== undefined) { const s = to && to.closest('[data-slot]'); if (s) place(+d.card, +s.dataset.slot); else if (el.closest('[data-slot]')) place(+d.card, null); return; }
    const side = d.l !== undefined ? 'l' : 'r', n = to && to.closest(side === 'l' ? '[data-r]' : '[data-l]');
    if (n) link({ side, i: +d[side] }, { side: side === 'l' ? 'r' : 'l', i: +(n.dataset.r ?? n.dataset.l) }); else drawLinks();
  }
  document.addEventListener('pointerup', drop);
  document.addEventListener('pointercancel', drop);
  window.addEventListener('resize', () => { if (S) drawLinks(); });

  app.addEventListener('pointermove', e => {
    const t = e.target.dataset?.tip;
    tip.hidden = !t;
    if (!t) return;
    tip.textContent = t;
    tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px';
    tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 12) + 'px';
  });
  app.addEventListener('pointerleave', () => { tip.hidden = true; });
  window.addEventListener('scroll', () => { tip.hidden = true; }, { passive: true });
  document.addEventListener('visibilitychange', () => { tick(); if (S) store(CUR, S); });
  window.addEventListener('pagehide', () => { if (S) { tick(); if (S) store(CUR, S); } });

  function route() {
    const [name, id, more] = (location.hash.slice(1) || 'home').split('/');
    if (S && name !== 'test') { tick(); if (S) store(CUR, S); clearInterval(timer); S = Q = null; }
    tip.hidden = true;
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === name));
    ({ test: viewTest, result: () => viewResult(id), history: viewHistory, stats: viewStats, ...klass.views }[name] || viewHome)(id, more);
    window.scrollTo(0, 0);
  }
  // What a pupil sent, turned back into an attempt. Only numbers and answers are taken from it; the tasks are built here.
  function inflate(test, r) {
    if (!r || r.content !== CONTENT || !STATUS[r.status] || !Array.isArray(r.items)) return null;
    const a = { id: '', content: CONTENT, subject: test.subject, mode: test.mode, variant: test.variant, seed: test.seed, status: r.status };
    const num = (v, most) => Number.isFinite(v) && v > 0 ? Math.min(Math.round(v), most) : 0, day = 86400000;
    const safe = g => typeof g === 'string' ? g.replace(/[<>&"'`]/g, '').slice(0, 40) : g;
    a.items = build(a).map((q, i) => {
      const x = r.items[i] || {}, raw = Array.isArray(x.g) ? x.g.map(safe) : x.g ?? null;
      const g = rawAnswer(q, { g: q.type === 'checks' && Array.isArray(raw) ? [...new Set(raw)] : raw }) ?? blank(q);
      return { topic: q.topic, area: q.area, pts: q.pts, got: grade(q, g), ms: num(x.ms, day), hints: num(x.hints, 9), tries: num(x.tries, 9), answered: touched(q, g), given: asText(q, g), right: rightText(q), g };
    });
    a.ms = num(r.ms, day);
    a.got = a.items.reduce((t, x) => t + x.got, 0);
    a.max = a.items.reduce((t, x) => t + x.pts, 0);
    return a;
  }
  const klass = window.NMPP.klass({ app, esc, pct, dur, plural, load, store, SUBJ, MODE, STATUS, CONTENT, variants: { math: MATH_VARIANTS, lit: LIT_VARIANTS }, start, build, inflate, resultHtml, rightText });
  window.addEventListener('hashchange', route);
  navigator.storage?.persist?.();
  route();
  window.NMPP.test = { build, grade, rightText, complete, blank, answers };
})();
