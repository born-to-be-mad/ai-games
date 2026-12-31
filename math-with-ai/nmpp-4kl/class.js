/* Class tests: a pupil joins by a code and a number, the teacher watches the results. Off while config.js is empty. */
(function () {
  'use strict';
  window.NMPP.klass = function (t) {
    const { app, esc, pct, dur, plural, load, store, SUBJ, MODE, STATUS } = t;
    const cfg = window.NMPP_CLASS || {}, on = !!cfg.url;
    const OUT = 'nmpp4.outbox', LAST = 'nmpp4.last', AUTH = 'nmpp4.teacher';
    const $ = s => app.querySelector(s);
    const session = { get: k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* only a convenience copy */ } } };
    const SAY = {
      no_test: 'Такого теста нет или вход уже закрыт. Проверь код.', seat_taken: 'Этот номер уже занят. Проверь свой номер или позови учителя.', bad_seat: 'Такого номера нет.',
      no_seat: 'Учитель освободил этот номер, поэтому результат не принят.', 'Invalid login credentials': 'Неверная почта или пароль.',
    };
    const say = e => SAY[e.message] || (e.status ? `Сервер ответил ошибкой (${e.status}). Попробуйте ещё раз.` : 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.');

    async function call(path, body, token) {
      const r = await fetch(cfg.url + path, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: cfg.key, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
      const text = await r.text();
      let json = null;
      try { json = text ? JSON.parse(text) : null; } catch { /* not JSON: a proxy or an error page */ }
      if (!r.ok) throw Object.assign(new Error(json?.message || json?.msg || ''), { status: r.status });
      return json;
    }
    const rpc = (fn, body = {}, token) => call('/rest/v1/rpc/nmpp_' + fn, body, token);

    /* ---------- pupil ---------- */
    let beatAt = 0;
    function beat(room, done) {
      if (!on || Date.now() - beatAt < 10000) return;
      beatAt = Date.now();
      rpc('progress', { p_test: room.test, p_seat: room.seat, p_token: room.token, p_done: done }).catch(() => {}); // the next one will do
    }
    // The result waits here until the server has it, also after the page was closed.
    function finish(room, a) {
      const result = { content: a.content, status: a.status, ms: a.ms, items: a.items.map(x => ({ g: x.g, ms: x.ms, hints: x.hints, tries: x.tries })) };
      if (!store(OUT, [...load(OUT, []), { id: a.id, room, result }])) return false;
      session.set(LAST, a);
      flush();
      return true;
    }
    let busy = false;
    async function flush() {
      if (!on || busy) return;
      busy = true;
      try {
        for (const x of load(OUT, [])) {
          let error = '';
          try { await rpc('submit', { p_test: x.room.test, p_seat: x.room.seat, p_token: x.room.token, p_result: x.result }); }
          catch (e) { if (e.message !== 'no_seat' && e.message !== 'bad_result') continue; error = say(e); } // anything else may pass: try again later
          store(OUT, load(OUT, []).filter(y => y.id !== x.id));
          const l = session.get(LAST);
          if (l && l.id === x.id) session.set(LAST, { ...l, sent: true, error });
        }
      } finally { busy = false; }
      const s = $('[data-sent]');
      if (s) s.outerHTML = sentNote();
    }
    function sentNote() {
      const wait = load(OUT, []), l = session.get(LAST);
      if (l && l.error) return `<div class="msg no" data-sent role="status">${esc(l.error)} Покажи этот экран учителю.</div>`;
      if (wait.length) return '<div class="msg tip" data-sent role="status"><b>Результат ещё не отправлен: нет связи.</b> Не закрывай страницу, он уйдёт сам, когда интернет появится.</div>';
      return `<div class="msg ok" data-sent role="status" ${l ? '' : 'hidden'}><b class="ok-t">✓ Результат отправлен учителю.</b></div>`;
    }
    const last = id => { const l = session.get(LAST); return l && l.id === id ? l : null; };
    const pupilParts = () => ({ head: sentNote(), foot: '<div class="note"><span>Посмотри разбор, а потом освободи компьютер: твои ответы исчезнут с этого экрана.</span><button class="btn main" data-room="leave">Закончить</button></div>' });
    function homeBox() {
      if (!on) return '';
      return `${load(OUT, []).length ? sentNote() : ''}<form class="card row join" id="join"><label for="code"><b>Тест с классом</b><br><span class="muted small">Код из шести букв скажет учитель</span></label>
        <input id="code" name="code" class="code" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" required><button class="btn main">Войти</button></form>`;
    }
    async function viewJoin(code) {
      code = String(code || '').replace(/[^a-z]/gi, '').toUpperCase();
      app.innerHTML = '<p>Ищу тест…</p>';
      let x;
      try { x = await rpc('peek', { p_code: code }); }
      catch (e) { if (here('join')) app.innerHTML = `<div class="stack"><div class="msg no" role="alert">${esc(say(e))}</div>${homeBox()}</div>`; return; }
      if (!here('join')) return;
      app.innerHTML = `<div class="stack"><div><h1>${SUBJ[x.subject].name}: ${x.variant ? 'вариант ' + x.variant : 'новые числа'}</h1><p>${MODE[x.mode].name}. ${MODE[x.mode].about}</p></div>
        <section class="card"><h2>Выбери свой номер</h2><p class="muted">Номер в списке класса скажет учитель. Как только нажмёшь, тест начнётся.</p>
        <div class="seats">${Array.from({ length: x.size }, (_, i) => i + 1).map(n => `<button class="btn" data-room="sit" data-n="${n}" data-code="${esc(code)}" ${x.taken.includes(n) ? 'disabled' : ''}>${n}</button>`).join('')}</div><p class="msg no" data-err role="alert" hidden></p></section></div>`;
    }
    async function sit(b) {
      const seat = +b.dataset.n, token = crypto.randomUUID();
      app.querySelectorAll('.seats .btn').forEach(x => { x.disabled = true; });
      try {
        const x = await rpc('join', { p_code: b.dataset.code, p_seat: seat, p_token: token });
        beatAt = 0;
        t.start(x.subject, x.mode, x.variant, undefined, { test: x.test, seat, token, seed: x.seed });
      } catch (e) {
        await viewJoin(b.dataset.code);
        const p = $('[data-err]');
        if (p) { p.textContent = say(e); p.hidden = false; }
      }
    }

    /* ---------- teacher ---------- */
    const here = name => (location.hash.slice(1) || 'home').split('/')[0] === name;
    const keep = r => session.set(AUTH, { access: r.access_token, refresh: r.refresh_token });
    let renewing = null;
    async function mine(fn, body) { // a call by the signed-in teacher; an expired sign-in is renewed once
      const a = session.get(AUTH);
      if (!a) throw Object.assign(new Error('no_user'), { status: 401 });
      try { return await rpc(fn, body, a.access); }
      catch (e) {
        if (e.status !== 401) throw e;
        renewing ??= call('/auth/v1/token?grant_type=refresh_token', { refresh_token: a.refresh }).then(keep).finally(() => { renewing = null; });
        try { await renewing; }
        catch (e2) { if (e2.status) sessionStorage.removeItem(AUTH); throw e2.status ? Object.assign(new Error('no_user'), { status: 401 }) : e2; }
        return rpc(fn, body, session.get(AUTH).access);
      }
    }
    const day = s => new Date(s).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const about = x => `${SUBJ[x.subject].name}, ${x.variant ? 'вариант ' + x.variant : 'новые числа'}, ${MODE[x.mode].name.toLowerCase()}`;
    const isOpen = x => !x.closed_at && Date.now() - new Date(x.created_at) < 12 * 3600000;
    function viewLogin(error = '') {
      app.innerHTML = `<form class="card stack login" id="login"><h1>Вход для учителя</h1>${error ? `<p class="msg no" role="alert">${esc(error)}</p>` : ''}
        <label>Почта<input name="email" type="email" autocomplete="username" required></label><label>Пароль<input name="password" type="password" autocomplete="current-password" required></label>
        <button class="btn main">Войти</button><p class="muted small">Вход действует, пока открыта вкладка.</p></form>`;
    }
    const failed = e => { if (e.status === 401) viewLogin(); else app.innerHTML = `<div class="stack"><p class="msg no" role="alert">${esc(e.message === 'no_test' ? 'Такого теста нет.' : say(e))}</p><a href="#teacher">Все тесты</a></div>`; };
    const options = (list, v) => list.map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('');
    const variants = s => options([...Array.from({ length: t.variants[s] }, (_, i) => [i + 1, `Вариант ${i + 1}`]), ...(s === 'math' ? [[0, 'Новые числа, одни на весь класс']] : [])]);
    async function viewTests() {
      app.innerHTML = '<p>Загружаю…</p>';
      let list;
      try { list = await mine('tests'); } catch (e) { return here('teacher') && failed(e); }
      if (location.hash !== '#teacher') return;
      app.innerHTML = `<div class="stack"><div class="bar"><h1>Тесты класса</h1><button class="btn" data-room="out">Выйти</button></div>
        <form class="card" id="create"><h2>Новый тест</h2><div class="make">
          <label>Класс<input name="label" maxlength="40" placeholder="4a" required></label>
          <label>Предмет<select name="subject">${options([['math', 'Математика'], ['lit', 'Литовский']])}</select></label>
          <label>Вариант<select name="variant">${variants('math')}</select></label>
          <label>Режим<select name="mode">${options(['exam', 'train', 'hint'].map(k => [k, MODE[k].name]))}</select></label>
          <label>Учеников<input name="size" type="number" min="1" max="40" value="30" required></label></div>
          <p class="muted small">Не пишите имена учеников. Каждый входит под номером из вашего списка, а список остаётся у вас. Результаты хранятся 90 дней.</p>
          <p class="msg no" data-err role="alert" hidden></p><button class="btn main">Создать и получить код</button></form>
        ${list.length ? `<div class="card scroll"><table><thead><tr><th>Когда</th><th>Класс</th><th>Тест</th><th>Код</th><th class="n">Вошли</th><th class="n">Сдали</th></tr></thead><tbody>${list.map(x =>
          `<tr><td class="nb"><a href="#teacher/${x.id}">${day(x.created_at)}</a></td><td>${esc(x.label)}</td><td>${about(x)}</td><td>${isOpen(x) ? `<b>${x.code}</b>` : '<span class="muted">закрыт</span>'}</td><td class="n">${x.joined} из ${x.size}</td><td class="n">${x.sent}</td></tr>`).join('')}</tbody></table></div>` : '<p class="card">Тестов пока нет.</p>'}</div>`;
    }

    let W = null, wait = 0; // the test on the screen and the results already received
    async function pull(id) {
      if (!W || W.id !== id) W = { id, got: new Map() };
      const w = W, x = await mine('watch', { p_test: id, p_have: [...w.got.keys()] });
      for (const s of x.seats) {
        if (s.result) w.got.set(s.seat, { at: s.sent_at, a: t.inflate(x, s.result) });
        delete s.result;
      }
      // a freed number may already belong to somebody else: forget it, the next call brings the new result
      for (const [n, g] of w.got) if (x.seats.find(s => s.seat === n)?.sent_at !== g.at) w.got.delete(n);
      w.x = x;
      return w;
    }
    const attempt = (w, n) => w.got.get(n)?.a;
    function put(sel, html) { // redraw only what changed, so that focus and open rows stay
      const el = $(sel);
      if (!el || el.innerHTML_ === html) return;
      const f = el.contains(document.activeElement) && document.activeElement.dataset, open = [...el.querySelectorAll('details[open]')].map(d => d.dataset.k);
      el.innerHTML = html;
      el.innerHTML_ = html;
      open.forEach(k => { const d = el.querySelector(`details[data-k="${k}"]`); if (d) d.open = true; });
      if (f && f.room) el.querySelector(`[data-room="${f.room}"][data-n="${f.n}"]`)?.focus();
    }
    function stateOf(s) {
      if (!s) return ['muted', 'не вошёл'];
      if (s.sent_at) { const a = attempt(W, s.seat); return a && a.status !== 'done' ? ['no-t', STATUS[a.status]] : ['ok-t', '✓ сдал']; }
      return s.quiet > 90 ? ['no-t', 'нет связи'] : ['', 'пишет'];
    }
    function drawTest() {
      const { x } = W, seats = new Map(x.seats.map(s => [s.seat, s])), sent = x.seats.filter(s => s.sent_at), all = sent.map(s => attempt(W, s.seat)).filter(Boolean);
      const qs = t.build(x), scored = qs.map((q, i) => ({ q, i })).filter(y => y.q.pts), total = scored.length;
      const whole = all.filter(a => a.status !== 'stopped');
      put('#w-tiles', [[`${x.seats.length} из ${x.size}`, 'вошли'], [x.seats.length - sent.length, 'ещё пишут'], [sent.length, 'сдали'], [whole.length ? Math.round(whole.reduce((n, a) => n + a.got / a.max * 100, 0) / whole.length) + '%' : '–', 'средний результат']]
        .map(([b, n]) => `<div class="tile"><div class="big">${b}</div><span>${n}</span></div>`).join(''));
      put('#w-code', x.open ? `<div class="note"><div>Код для входа<div class="bigcode">${x.code}</div></div><div>Ученик открывает этот же сайт, вводит код и выбирает свой номер.<br><button class="btn" data-room="close">Закрыть вход</button></div></div>` : '<p class="card">Вход закрыт. Кто уже пишет, сможет сдать работу.</p>');
      put('#w-seats', `<h2>Ученики</h2><div class="scroll"><table><thead><tr><th>Номер</th><th>Состояние</th><th class="n">Сделано</th><th class="n">Баллы</th><th class="n">%</th><th class="n">Время</th><th></th></tr></thead><tbody>${Array.from({ length: x.size }, (_, i) => i + 1).map(n => {
        const s = seats.get(n), a = attempt(W, n), [c, txt] = stateOf(s), did = a ? a.items.filter(y => y.pts && y.answered).length : s ? Math.min(s.done, total) : 0;
        return `<tr><td><b>${n}</b></td><td class="${c} nb">${txt}</td><td class="n">${s ? `${did} из ${total}` : ''}</td><td class="n">${a ? `${a.got} из ${a.max}` : ''}</td><td class="n">${a ? pct(a.got, a.max) : ''}</td><td class="n">${a ? dur(a.ms) : ''}</td>
          <td class="n">${a ? `<a href="#teacher/${x.id}/${n}">Ответы</a> ` : ''}${s ? `<button class="link small" data-room="free" data-n="${n}">Освободить номер</button>` : ''}</td></tr>`;
      }).join('')}</tbody></table></div>`);
      // Unanswered tasks of a broken-off attempt say nothing about the task.
      const hard = scored.map(({ q, i }, no) => {
        const l = [...W.got].filter(([, g]) => g.a && (g.a.items[i].answered || g.a.status !== 'stopped')).map(([n, g]) => ({ n, x: g.a.items[i] })).sort((a, b) => a.n - b.n);
        return { q, no: no + 1, l, got: l.reduce((s, y) => s + y.x.got, 0), max: l.length * q.pts, bad: l.filter(y => y.x.got < q.pts) };
      }).filter(h => h.l.length).sort((a, b) => a.got / a.max - b.got / b.max || a.no - b.no);
      put('#w-hard', `<h2>Задания, сначала трудные для класса</h2>${hard.length ? hard.map(h => `<details class="item" data-k="${h.no}"><summary><span class="muted">${h.no}</span><span></span><span lang="lt">${esc(h.q.topic)}</span><span class="muted small t">ошиблись: ${h.bad.length} из ${h.l.length}</span><span class="nb">${pct(h.got, h.max)}%</span></summary>
        <div class="in"><div lang="lt"><p>${h.q.q}</p>${h.q.fig ? `<div class="fig">${h.q.fig}</div>` : ''}</div><p>Верно: <b class="ok-t" lang="lt">${esc(t.rightText(h.q))}</b></p>
        ${h.bad.length ? `<table class="cmp"><thead><tr><th>Номер</th><th>Ответ</th></tr></thead><tbody>${h.bad.map(y => `<tr><td><a href="#teacher/${x.id}/${y.n}">${y.n}</a></td><td lang="lt">${y.x.given ? esc(y.x.given) : '<span class="muted" lang="ru">нет ответа</span>'}</td></tr>`).join('')}</tbody></table>` : '<p>Ошибок нет.</p>'}</div></details>`).join('') : '<p class="muted">Появятся, когда кто-нибудь сдаст работу.</p>'}`);
    }
    async function viewTeacher(id, seat) {
      clearTimeout(wait);
      if (!session.get(AUTH)) return viewLogin();
      if (!id) return viewTests();
      const at = location.hash, stay = () => location.hash === at;
      if (!W || W.id !== id || !W.x) app.innerHTML = '<p>Загружаю…</p>';
      try { await pull(id); } catch (e) { return stay() && failed(e); }
      if (!stay()) return;
      const { x } = W;
      if (seat) {
        const a = attempt(W, +seat), back = `<p><a href="#teacher/${x.id}">← ${esc(x.label)}, все ученики</a></p>`;
        const joined = x.seats.find(s => s.seat === +seat);
        app.innerHTML = a ? t.resultHtml({ ...a, start: joined.joined_at }, { head: `<div>${back}<h1>Номер ${+seat}</h1></div>`, foot: back }) : `${back}<p>Результата этого ученика нет.</p>`;
        return;
      }
      app.innerHTML = `<div class="stack"><div><p><a href="#teacher">← Все тесты</a></p><h1>${esc(x.label)}: ${about(x)}</h1><p class="muted">${day(x.created_at)} <span id="w-net" role="status"></span></p></div>
        <div id="w-code"></div><div class="tiles" id="w-tiles"></div><section class="card" id="w-seats"></section><section class="card" id="w-hard"></section>
        <div class="row"><button class="btn" data-room="csv">Скачать таблицу (CSV)</button><button class="btn" data-room="delete">Удалить тест и результаты</button></div></div>`;
      drawTest();
      const again = () => { wait = setTimeout(async () => {
        if (!stay()) return;
        let net = '';
        try { await pull(id); if (stay()) drawTest(); }
        catch (e) { if (e.status === 401) { if (stay()) viewLogin('Вход истёк. Войдите ещё раз.'); return; } net = ' · нет связи, данные могут быть старыми'; }
        if (!stay()) return;
        if ($('#w-net')) $('#w-net').textContent = net;
        again();
      }, 5000); };
      again();
    }
    function csv() {
      const { x } = W, rows = [['Номер', 'Состояние', 'Баллы', 'Максимум', '%', 'Минуты']];
      for (let n = 1; n <= x.size; n++) { const s = x.seats.find(y => y.seat === n), a = attempt(W, n); rows.push([n, stateOf(s)[1].replace('✓ ', ''), ...(a ? [a.got, a.max, pct(a.got, a.max), Math.round(a.ms / 60000)] : ['', '', '', ''])]); }
      const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.join(';')).join('\r\n')], { type: 'text/csv' })); // semicolons and a BOM: Excel opens it as a table
      Object.assign(document.createElement('a'), { href: url, download: `klase-${x.created_at.slice(0, 10)}.csv` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    /* ---------- events ---------- */
    async function act(b) {
      const d = b.dataset, id = W && W.id;
      if (d.room === 'sit') return sit(b);
      if (d.room === 'leave') {
        if (load(OUT, []).length && !confirm('Результат ещё не отправлен. Он останется на этом компьютере и уйдёт, когда появится интернет. Закончить?')) return;
        sessionStorage.removeItem(LAST);
        location.hash = '#home';
      }
      if (d.room === 'out') { sessionStorage.removeItem(AUTH); W = null; return viewLogin(); }
      if (d.room === 'csv') return csv();
      try {
        if (d.room === 'close' && confirm('Закрыть вход? Новые ученики не смогут войти, остальные спокойно допишут.')) await mine('close', { p_test: id });
        else if (d.room === 'free' && confirm(`Освободить номер ${d.n}? Его работа и результат будут удалены без возможности вернуть, ученик начнёт заново.`)) await mine('free', { p_test: id, p_seat: +d.n });
        else if (d.room === 'delete' && confirm('Удалить тест и все результаты? Вернуть их будет нельзя.')) { await mine('delete', { p_test: id }); W = null; location.hash = '#teacher'; return; }
        else return;
        await pull(id);
        if ($('#w-seats')) drawTest();
      } catch (e) { alert(say(e)); }
    }
    app.addEventListener('click', e => { const b = e.target.closest('[data-room]'); if (b) act(b); });
    app.addEventListener('change', e => { if (e.target.name === 'subject') $('[name=variant]').innerHTML = variants(e.target.value); });
    app.addEventListener('submit', async e => {
      const f = e.target, v = Object.fromEntries(new FormData(f)), b = f.querySelector('button.main');
      if (f.id === 'join') {
        const to = '#join/' + v.code.trim();
        if (location.hash === to) viewJoin(v.code); else location.hash = to;
      }
      if (f.id === 'login') {
        b.disabled = true;
        try { keep(await call('/auth/v1/token?grant_type=password', { email: v.email, password: v.password })); } catch (x) { return viewLogin(say(x)); }
        viewTeacher(...location.hash.split('/').slice(1));
      }
      if (f.id === 'create') {
        b.disabled = true;
        try { location.hash = '#teacher/' + await mine('create', { p_label: v.label, p_subject: v.subject, p_mode: v.mode, p_variant: +v.variant, p_size: +v.size }); }
        catch (x) { if (x.status === 401) return viewLogin(); const p = $('[data-err]'); p.textContent = say(x); p.hidden = false; b.disabled = false; }
      }
    });
    if (on) {
      document.querySelector('header nav').insertAdjacentHTML('beforeend', '<a href="#teacher" data-nav="teacher">Учителю</a>');
      setInterval(flush, 10000);
      window.addEventListener('online', flush);
      flush();
    }
    return { beat, finish, last, pupilParts, homeBox, views: on ? { join: viewJoin, teacher: viewTeacher } : {} };
  };
})();
