// Maths review in Russian and Lithuanian: solution steps, a picture, and the likely cause of a mistake.
// Each entry gets the numbers of the task (d) and, for slip, the child's raw answer (g).
(function (root) {
  'use strict';
  const { T } = root.NMPP;
  const { num, frac, time, svg, figBars, figPixels, figMarks, figWheel, figScales } = root.NMPP.draw;

  /* ---------- helpers ---------- */
  const PLACE = [T('единиц', 'Vienetų'), T('десятков', 'Dešimčių'), T('сотен', 'Šimtų'), T('тысяч', 'Tūkstančių')];
  const clean = v => String(v ?? '').toLowerCase().replace(/[\s\u00a0]/g, '');
  const value = v => { const m = clean(v).match(/^(\d+)/); return m ? Number(m[1]) : null; };
  const digits = n => String(n).split('').map(Number).reverse(); // units first
  const many = (n, a, b, c) => `${n} ${T.form(n, a, b, c)}`;
  const times = n => many(n, T('раз', 'kartą'), T('раза', 'kartus'), T('раз', 'kartų'));
  const text = html => String(html).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<[^>]+>/g, '');

  // list: [field, typical wrong value, what probably happened]
  function slips(q, g, list) {
    return q.fields.flatMap((f, i) => {
      const v = value(g[i]);
      if (v === null || v === f.ans) return [];
      const hit = list.find(([k, x]) => k === i && x === v);
      return hit ? [hit[2]] : [];
    });
  }

  // A row of stops joined by hops: time, number line, sequences.
  function hops(stops, jumps) {
    const step = Math.min(120, 400 / (stops.length - 1)), W = step * (stops.length - 1) + 80;
    return svg(W, 104, `<line x1="20" y1="70" x2="${W - 20}" y2="70" class="f-line" stroke-width="2"/>` +
      jumps.map((j, i) => { const x = 40 + i * step; return `<path d="M${x} 66 Q${x + step / 2} 14 ${x + step} 66" fill="none" class="f-accent-line" stroke-width="3"/><text x="${x + step / 2}" y="24" class="f-text f-bold" font-size="14" text-anchor="middle">${j}</text>`; }).join('') +
      stops.map((t, i) => `<circle cx="${40 + i * step}" cy="70" r="6" class="f-accent"/><text x="${40 + i * step}" y="96" class="f-text" font-size="15" text-anchor="middle">${t}</text>`).join(''),
    T('Схема решения: ', 'Sprendimo schema: ') + stops.join(', '));
  }
  function strip(parts, label) { // parts: [css class, text]
    const w = Math.floor(440 / parts.length);
    return svg(w * parts.length + 4, 56, parts.map(([c, t], i) => `<rect x="${2 + i * w}" y="2" width="${w}" height="52" class="${c} f-line" stroke-width="2"/><text x="${2 + i * w + w / 2}" y="29" class="${c === 'f-sun' ? 'f-onsun' : 'f-text'} f-bold" font-size="16" text-anchor="middle" dominant-baseline="central">${t}</text>`).join(''), label);
  }
  const label = (x, y, t) => `<text x="${x}" y="${y}" class="f-text f-bold" font-size="15" text-anchor="middle" dominant-baseline="central">${t}</text>`;
  const net = (W, H, u) => { let s = ''; for (let x = 0; x <= W; x += u) s += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" class="f-grid"/>`; for (let y = 0; y <= H; y += u) s += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" class="f-grid"/>`; return s; };
  function groups(size, full, rest) {
    const rows = Math.ceil(size / 3), h = rows * 15 + 10, one = (n, i) => {
      const x = 4 + (i % 5) * 64, y = 4 + Math.floor(i / 5) * (h + 10);
      return `<rect x="${x}" y="${y}" width="56" height="${h}" rx="6" class="${n === size ? 'f-tint f-line' : 'f-paper f-badline'}" stroke-width="${n === size ? 2 : 3}"/>` +
        Array.from({ length: size }, (_, k) => `<circle cx="${x + 13 + (k % 3) * 15}" cy="${y + 13 + Math.floor(k / 3) * 15}" r="5.5" class="${k < n ? 'f-accent' : 'f-paper'} f-line" stroke-width="1"/>`).join('');
    };
    return svg(326, 8 + Math.ceil((full + 1) / 5) * (h + 10), [...Array(full).fill(size), rest].map(one).join(''), T(`${full} полных групп по ${size} и ещё ${rest}`, `Pilnų grupių: ${full}, kiekvienoje po ${size}, ir dar ${rest}`));
  }
  function beads(p, hit) {
    const cls = { R: 'f-red', M: 'f-blue', Ž: 'f-green', G: 'f-sun' };
    return svg(p.length * 46 + 12, 78, p.map((c, i) => `${i === hit ? `<rect x="${7 + i * 46}" y="2" width="44" height="74" rx="9" fill="none" class="f-line" stroke-width="3"/>` : ''}<circle cx="${29 + i * 46}" cy="28" r="17" class="${cls[c]} f-line" stroke-width="2"/>${label(29 + i * 46, 62, i + 1)}`).join(''), T(`Повторяющаяся часть, нужная бусина ${hit + 1}`, `Pasikartojanti dalis, reikia ${hit + 1}-o karoliuko`));
  }

  /* ---------- column arithmetic ---------- */
  function addColumns(a, b) {
    const A = digits(a), B = digits(b), out = [];
    let c = 0;
    for (let i = 0; i < A.length; i++) {
      const t = A[i] + (B[i] || 0) + c;
      out.push({ put: t % 10, how: `${A[i]} + ${B[i] || 0}${c ? T(' + 1 (перенос)', ' + 1 (perkeltas)') : ''} = ${t}`, next: t > 9 ? T(`пишем ${t % 10}, 1 переносим влево`, `rašome ${t % 10}, 1 perkeliame į kairę`) : T(`пишем ${t}`, `rašome ${t}`), bare: (A[i] + (B[i] || 0)) % 10 });
      c = t > 9 ? 1 : 0;
    }
    return out;
  }
  function subColumns(a, b) {
    const A = digits(a), B = digits(b), out = [];
    let c = 0;
    for (let i = 0; i < A.length; i++) {
      const top = A[i] - c, low = B[i] || 0, borrow = top < low, was = c ? T(`${A[i]} − 1 (отдали) `, `${A[i]} − 1 (paskolintas) `) : '';
      const t = top + (borrow ? 10 : 0);
      out.push({ put: t - low, how: `${was ? `${was}= ${top < 0 ? T('не хватает', 'neužtenka') : top}, ` : ''}${borrow ? T(`занимаем 10 слева: ${t} − ${low} = ${t - low}`, `skolinamės 10 iš kairės: ${t} − ${low} = ${t - low}`) : `${top} − ${low} = ${top - low}`}`, next: T(`пишем ${t - low}`, `rašome ${t - low}`), bare: Math.abs(A[i] - low) });
      c = borrow ? 1 : 0;
    }
    return out;
  }
  const columnSteps = cols => cols.map((c, i) => T(`Столбец ${PLACE[i]}: ${c.how}, ${c.next}.`, `${PLACE[i]} stulpelis: ${c.how}, ${c.next}.`));
  function columnSlip(cols, g, bareText) {
    const got = g.slice().reverse();
    if (got.every(x => x !== '') && cols.every((c, i) => Number(got[i]) === c.bare)) return [bareText];
    const i = cols.findIndex((c, k) => got[k] === '' || Number(got[k]) !== c.put);
    return i < 0 ? [] : [T(`Первая ошибка, если идти справа, в столбце ${PLACE[i]}. Там ${got[i] === '' ? 'пусто' : `стоит ${got[i]}`}, а нужно ${cols[i].put}: ${cols[i].how}.`, `Pirmoji klaida, einant iš dešinės, yra stulpelyje „${PLACE[i]}“. Ten ${got[i] === '' ? 'tuščia' : `parašyta ${got[i]}`}, o reikia ${cols[i].put}: ${cols[i].how}.`)];
  }
  const cut = (g, sizes) => { let at = 0; return sizes.map(n => g.slice(at, at += n).map(x => x === '' ? '–' : x).join('')); };
  const len = n => String(n).length;

  /* ---------- 36 kinds of tasks ---------- */
  const E = {
    korteles: {
      steps: ({ s, big }) => big
        ? [T('Самая важная цифра в числе стоит первой: это тысячи. Чем она больше, тем больше число.', 'Svarbiausias skaitmuo yra pirmas: jis rodo tūkstančius. Kuo jis didesnis, tuo didesnis skaičius.'), T(`Ставим цифры от большей к меньшей: ${s.join(', ')}.`, `Rašome skaitmenis nuo didžiausio iki mažiausio: ${s.join(', ')}.`), T(`Получается ${num(+s.join(''))}.`, `Gauname ${num(+s.join(''))}.`)]
        : [T('Самая важная цифра стоит первой: это тысячи. Она должна быть как можно меньше, но не 0.', 'Svarbiausias skaitmuo yra pirmas: jis rodo tūkstančius. Jis turi būti kuo mažesnis, bet ne 0.'), T(`Самая маленькая цифра, кроме нуля, это ${s[0]}. Ставим её первой.`, `Mažiausias skaitmuo, neskaitant nulio, yra ${s[0]}. Rašome jį pirmą.`), T(`Теперь можно поставить 0, а потом остальные по возрастанию: ${s.slice(2).join(', ')}.`, `Dabar galima rašyti 0, o paskui likusius nuo mažesnio iki didesnio: ${s.slice(2).join(', ')}.`), T(`Получается ${num(+s.join(''))}.`, `Gauname ${num(+s.join(''))}.`)],
      slip: ({ s, big }, q, g) => {
        const v = g.join(''), up = s.map(String).sort();
        if (g.includes('')) return [];
        if (v[0] === '0') return [T('Число не может начинаться с нуля: тогда оно уже не четырёхзначное.', 'Skaičius negali prasidėti nuliu: tada jis nebūtų keturženklis.')];
        if (g.slice().sort().join('') !== up.join('')) return [T(`Каждую карточку нужно взять ровно один раз: ${up.join(', ')}.`, `Kiekvieną kortelę reikia panaudoti lygiai vieną kartą: ${up.join(', ')}.`)];
        const other = big ? [up[1], up[0], up[2], up[3]].join('') : up.slice().reverse().join('');
        if (v === other) return [T(`Это ${big ? 'самое маленькое' : 'самое большое'} число, а в задании просят ${big ? 'самое большое' : 'самое маленькое'}.`, `Tai ${big ? 'mažiausias' : 'didžiausias'} skaičius, o užduotyje prašoma ${big ? 'didžiausio' : 'mažiausio'}.`)];
        const i = s.findIndex((x, k) => String(x) !== g[k]);
        return i < 0 ? [] : [T(`Смотрим слева направо: на ${i + 1}-м месте выгоднее поставить ${s[i]}, а не ${g[i]}.`, `Žiūrime iš kairės į dešinę: ${i + 1}-oje vietoje geriau rašyti ${s[i]}, o ne ${g[i]}.`)];
      },
    },
    sudetis: {
      steps: ({ a, b }) => [T('Складываем справа налево, начиная с единиц.', 'Sudedame iš dešinės į kairę, pradedame nuo vienetų.'), ...columnSteps(addColumns(a, b)), T(`Ответ: ${num(a + b)}.`, `Atsakymas: ${num(a + b)}.`)],
      slip: ({ a, b }, q, g) => columnSlip(addColumns(a, b), g, T('Похоже, забыт перенос. Если в столбце получилось 10 или больше, единицу нужно прибавить к столбцу слева.', 'Atrodo, pamirštas perkėlimas. Jei stulpelyje gauname 10 ar daugiau, vieną reikia pridėti prie stulpelio kairėje.')),
    },
    atimtis: {
      steps: ({ a, b }) => [T('Вычитаем справа налево, начиная с единиц. Если сверху цифра меньше, занимаем 10 у столбца слева.', 'Atimame iš dešinės į kairę, pradedame nuo vienetų. Jei viršuje skaitmuo mažesnis, skolinamės 10 iš stulpelio kairėje.'), ...columnSteps(subColumns(a, b)), T(`Ответ: ${num(a - b)}. Проверка сложением: ${num(a - b)} + ${num(b)} = ${num(a)}.`, `Atsakymas: ${num(a - b)}. Pasitikriname sudėtimi: ${num(a - b)} + ${num(b)} = ${num(a)}.`)],
      slip: ({ a, b }, q, g) => columnSlip(subColumns(a, b), g, T('Похоже, в каждом столбце из большей цифры вычли меньшую. Так нельзя: всегда вычитаем нижнюю из верхней, а если не хватает, занимаем 10 слева.', 'Atrodo, kiekviename stulpelyje iš didesnio skaitmens atimtas mažesnis. Taip negalima: visada atimame apatinį iš viršutinio, o jei neužtenka, skolinamės 10 iš kairės.')),
    },
    daugyba: {
      steps: ({ a, c, e, p1, p2, t }) => [T(`Сначала умножаем на единицы, их ${e}. Считаем ${a} × ${e} = ${p1}. Это первая строка.`, `Pirmiausia dauginame iš vienetų, jų yra ${e}. Skaičiuojame ${a} × ${e} = ${p1}. Tai pirmoji eilutė.`), T(`Потом умножаем на десятки, их ${c}. Считаем ${a} × ${c} = ${p2}. Это вторая строка.`, `Paskui dauginame iš dešimčių, jų yra ${c}. Skaičiuojame ${a} × ${c} = ${p2}. Tai antroji eilutė.`), T(`Вторая строка сдвинута на одно место влево, потому что ${c} здесь означает ${c}0, а ${a} × ${c}0 = ${num(p2 * 10)}.`, `Antroji eilutė pastumta per vieną vietą į kairę, nes ${c} čia reiškia ${c}0, o ${a} × ${c}0 = ${num(p2 * 10)}.`), T(`Складываем: ${p1} + ${num(p2 * 10)} = ${num(t)}.`, `Sudedame: ${p1} + ${num(p2 * 10)} = ${num(t)}.`)],
      slip: ({ a, c, e, p1, p2, t }, q, g) => {
        const [r1, r2, r3] = cut(g, [len(p1), len(p2), len(t)]), ten = Math.floor(a / 10), one = a % 10;
        const bad = (row, k, right) => [T(`${row === r1 ? 'Первая' : 'Вторая'} строка: ${a} × ${k} = ${right}, а записано ${row}.${+row === ten * k * 10 + one * k % 10 ? ` Похоже, забыт перенос: ${one} × ${k} = ${one * k}, десятки отсюда нужно прибавить.` : ''}`, `${row === r1 ? 'Pirmoji' : 'Antroji'} eilutė: ${a} × ${k} = ${right}, o parašyta ${row}.${+row === ten * k * 10 + one * k % 10 ? ` Atrodo, pamirštas perkėlimas: ${one} × ${k} = ${one * k}, dešimtis iš čia reikia pridėti.` : ''}`)];
        if (r1 !== String(p1)) return bad(r1, e, p1);
        if (r2 !== String(p2)) return bad(r2, c, p2);
        if (+r3 === p1 + p2) return [T('Обе строки верные, но при сложении забыт сдвиг: вторая строка стоит на одно место левее.', 'Abi eilutės teisingos, bet sudedant pamirštas poslinkis: antroji eilutė rašoma per vieną vietą kairiau.')];
        return r3 === String(t) ? [] : [T(`Обе строки умножения верные. Ошибка только в сложении: ${p1} + ${num(p2 * 10)} = ${num(t)}.`, `Abi daugybos eilutės teisingos. Klaida tik sudėtyje: ${p1} + ${num(p2 * 10)} = ${num(t)}.`)];
      },
    },
    dalyba: {
      steps: ({ n, k, q, p1, n2, p2, n3 }) => {
        const [x, y, z] = String(q);
        return [T(`Берём первую цифру: ${String(n)[0]}. Число ${k} помещается в ней ${times(x)}. Пишем ${x} в ответ, а ${x} × ${k} = ${p1} вычитаем.`, `Imame pirmąjį skaitmenį: ${String(n)[0]}. Skaičius ${k} jame telpa ${times(x)}. Atsakyme rašome ${x}, o ${x} × ${k} = ${p1} atimame.`), T(`Сносим следующую цифру, получается ${n2}. В ${n2} число ${k} помещается ${times(y)}: ${y} × ${k} = ${p2}. Вычитаем.`, `Nukeliame kitą skaitmenį, gauname ${n2}. Skaičius ${k} į ${n2} telpa ${times(y)}: ${y} × ${k} = ${p2}. Atimame.`), T(`Сносим последнюю цифру, получается ${n3}. ${n3} : ${k} = ${z}, остатка нет.`, `Nukeliame paskutinį skaitmenį, gauname ${n3}. ${n3} : ${k} = ${z}, liekanos nėra.`), T(`Ответ: ${q}. Проверка: ${q} × ${k} = ${n}.`, `Atsakymas: ${q}. Pasitikriname: ${q} × ${k} = ${n}.`)];
      },
      slip: ({ k, q, p1, n2, p2, n3 }, _, g) => {
        const [a, res, b, c, d, e] = cut(g, [len(p1), 3, len(n2), len(p2), len(n3), len(n3)]), Q = String(q);
        const i = [...Q].findIndex((x, j) => res[j] !== x);
        if (i >= 0) { const from = [p1 + Math.floor(n2 / 10), n2, n3][i]; return [T(`Ошибка в ${i + 1}-й цифре ответа: в ${from} число ${k} помещается ${times(+Q[i])}, а записано ${res[i]}.`, `Klaida yra ${i + 1}-ame atsakymo skaitmenyje: skaičius ${k} į ${from} telpa ${times(+Q[i])}, o parašyta ${res[i]}.`)]; }
        const row = [[a, p1, `${Q[0]} × ${k}`], [b, n2, T('остаток вместе со снесённой цифрой', 'liekana kartu su nukeltu skaitmeniu')], [c, p2, `${Q[1]} × ${k}`], [d, n3, T('остаток вместе со снесённой цифрой', 'liekana kartu su nukeltu skaitmeniu')], [e, n3, `${Q[2]} × ${k}`]].find(([x, y]) => x !== String(y));
        return row ? [T(`Сам ответ верный, ошибка в записи: ${row[2]} это ${row[1]}, а записано ${row[0]}.`, `Pats atsakymas teisingas, klaida užraše: ${row[2]} yra ${row[1]}, o parašyta ${row[0]}.`)] : [];
      },
    },
    zodziais: {
      steps: ({ t, h, te, u, n }) => [T('Слова: tūkstančiai это тысячи, šimtai это сотни, -dešimt это десятки.', 'Žodžių dalys padeda: tūkstančiai, šimtai, -dešimt (dešimtys) ir vienetai.'), T(`Раскладываем по местам: тысяч ${t}, сотен ${h}, десятков ${te}, единиц ${u}.`, `Surašome į vietas: tūkstančių ${t}, šimtų ${h}, dešimčių ${te}, vienetų ${u}.`), ...(h && te ? [] : [T(`${h ? 'Десятки' : 'Сотни'} в словах не названы, поэтому на их месте пишем 0.`, `${h ? 'Dešimtys' : 'Šimtai'} žodžiais nepaminėti, todėl jų vietoje rašome 0.`)]), T(`Получается ${num(n)}.`, `Gauname ${num(n)}.`)],
      slip: ({ t, h, te, u }, q, g) => slips(q, g, [[0, +[t, h, te, u].filter(Boolean).join(''), T('Похоже, пропущен ноль. Если разряд в словах не назван, на его месте всё равно нужна цифра 0.', 'Atrodo, praleistas nulis. Jei skyrius žodžiais nepaminėtas, jo vietoje vis tiek reikia rašyti 0.')]]),
    },
    vidurys: {
      steps: ({ a, half }) => [T(`Узнаём, насколько одно число больше другого: ${num(a + 2 * half)} − ${num(a)} = ${num(2 * half)}.`, `Randame, kiek vienas skaičius didesnis už kitą: ${num(a + 2 * half)} − ${num(a)} = ${num(2 * half)}.`), T(`Середина на половине этого пути: ${num(2 * half)} : 2 = ${half}.`, `Vidurys yra pusiaukelėje: ${num(2 * half)} : 2 = ${half}.`), T(`Прибавляем половину к меньшему числу: ${num(a)} + ${half} = ${num(a + half)}.`, `Pusę pridedame prie mažesnio skaičiaus: ${num(a)} + ${half} = ${num(a + half)}.`)],
      fig: ({ a, half }) => hops([num(a), num(a + half), num(a + 2 * half)], [`+${half}`, `+${half}`]),
      slip: ({ a, half }, q, g) => slips(q, g, [[0, half, T('Это только половина расстояния. Её ещё нужно прибавить к меньшему числу.', 'Tai tik pusė atstumo. Ją dar reikia pridėti prie mažesnio skaičiaus.')], [0, 2 * half, T('Это расстояние между числами, а нужно число посередине.', 'Tai atstumas tarp skaičių, o reikia skaičiaus viduryje.')], [0, 2 * a + 2 * half, T('Числа сложены, но сумму ещё нужно разделить на 2.', 'Skaičiai sudėti, bet sumą dar reikia padalyti iš 2.')]]),
    },
    desimtaines: {
      steps: ({ t }) => [T('Удобно представить 1 евро, это 100 центов.', 'Patogu įsivaizduoti 1 eurą, tai yra 100 centų.'), ...t.map(([a, b, d]) => T(`${frac(a, b)} евро: 100 : ${b}${a > 1 ? ` × ${a}` : ''} = ${100 / b * a} центов, то есть ${d}${d.length === 3 ? ` (это то же, что ${d}0)` : ''}.`, `${frac(a, b)} euro: 100 : ${b}${a > 1 ? ` × ${a}` : ''} = ${100 / b * a} ct, tai yra ${d}${d.length === 3 ? ` (tas pats, kas ${d}0)` : ''}.`))],
      slip: ({ t }, q, g) => t.flatMap(([a, b, d], i) => g[i] === null || q.options[g[i]] === d ? [] : [T(`${frac(a, b)} и ${q.options[g[i]]} не равны: ${frac(a, b)} это ${100 / b * a} сотых, а ${q.options[g[i]]} это ${q.options[g[i]].slice(2).padEnd(2, '0').replace(/^0/, '')} сотых.`, `${frac(a, b)} ir ${q.options[g[i]]} nėra lygu: ${frac(a, b)} yra ${100 / b * a} šimtosios, o ${q.options[g[i]]} yra ${q.options[g[i]].slice(2).padEnd(2, '0').replace(/^0/, '')} šimtosios.`)]),
    },
    centai: {
      steps: ({ a, b, c }) => [T('После запятой всегда два места: первое для десятков центов, второе для отдельных центов.', 'Po kablelio visada yra dvi vietos: pirmoji dešimtims centų, antroji pavieniams centams.'), T(`${a} ct: десятков нет, поэтому 0,0${a} Eur.`, `${a} ct: dešimčių nėra, todėl 0,0${a} Eur.`), T(`${b}0 ct: ${many(b, 'десяток', 'десятка', 'десятков')}, поэтому 0,${b}0 Eur.`, `${b}0 ct: ${many(b, 'dešimtis', 'dešimtys', 'dešimčių')}, todėl 0,${b}0 Eur.`), T(`${c} Eur ${a} ct: ${c} целых евро и ${many(a, 'цент', 'цента', 'центов')}, поэтому ${c},0${a} Eur.`, `${c} Eur ${a} ct: sveikų eurų ${c}, centų ${a}, todėl ${c},0${a} Eur.`)],
      slip: ({ a, c }, q, g) => g[2] !== null && q.options[g[2]] === `${c},${a}0 Eur` ? [T(`${c},${a}0 Eur это ${c} евро и ${a}0 центов, а не ${a}. Перед одной цифрой центов нужен ноль: ${c},0${a}.`, `${c},${a}0 Eur yra ${c} Eur ir ${a}0 ct, o ne ${a} ct. Prieš vieną centų skaitmenį reikia nulio: ${c},0${a}.`)] : [],
    },
    suoliai: {
      steps: ({ a, b }) => [T('Переведём метры в сантиметры: после запятой должно быть две цифры, если одна, дописываем 0.', 'Metrus paverčiame centimetrais: po kablelio turi būti du skaitmenys, o jei yra vienas, prirašome 0.'), T(`${a},0${b} м = ${a}0${b} см; ${a},${b} м = ${a}${b}0 см; ${a},${b}5 м = ${a}${b}5 см; ${a},9 м = ${a}90 см; ${a + 1},05 м = ${a + 1}05 см.`, `${a},0${b} m = ${a}0${b} cm; ${a},${b} m = ${a}${b}0 cm; ${a},${b}5 m = ${a}${b}5 cm; ${a},9 m = ${a}90 cm; ${a + 1},05 m = ${a + 1}05 cm.`), T('Теперь это обычные числа, и их легко поставить по порядку.', 'Dabar tai paprasti skaičiai, juos lengva surikiuoti.')],
      slip: ({ a, b }, q, g) => {
        const at = i => g.indexOf(i);
        if (at(3) >= 0 && at(2) >= 0 && at(3) < at(2)) return [T(`${b}5 больше 9, но ${a},${b}5 меньше, чем ${a},9: ведь ${a},9 это ${a},90.`, `${b}5 yra daugiau už 9, bet ${a},${b}5 yra mažiau už ${a},9: juk ${a},9 yra ${a},90.`)];
        if (at(0) >= 0 && at(1) >= 0 && at(0) > at(1)) return [T(`${a},0${b} меньше, чем ${a},${b}: ноль после запятой означает, что десятых нет.`, `${a},0${b} yra mažiau už ${a},${b}: nulis po kablelio reiškia, kad dešimtųjų nėra.`)];
        return [];
      },
    },
    rinkinys: {
      steps: ({ p, n, save, set }) => [T(`Узнаём цену поштучно: ${n} наклеек по ${p} центов, ${n} × ${p} = ${n * p} центов.`, `Randame kainą perkant po vieną: ${n} × ${p} = ${n * p} ct.`), T(`Набор стоит ${set} центов. Экономия это разница: ${n * p} − ${set} = ${save} центов.`, `Rinkinys kainuoja ${set} ct. Sutaupome skirtumą: ${n * p} − ${set} = ${save} ct.`)],
      slip: ({ p, n, set }, q, g) => {
        const x = value(g[0]), y = value(g[1]);
        if (x !== null && x !== n * p && y !== null && y === x - set) return [T(`Вычитание верное. Ошибка только в умножении: ${n} × ${p} = ${n * p}.`, `Atimtis teisinga. Klaida tik daugyboje: ${n} × ${p} = ${n * p}.`)];
        return slips(q, g, [[0, n + p, T(`Число наклеек и цену сложили. Но ${n} раз по ${p} это умножение.`, `Lipdukų skaičius ir kaina sudėti. Bet ${n} kartus po ${p} yra daugyba.`)], [0, set, T('Это цена набора. А в вопросе наклейки покупают по одной.', 'Tai rinkinio kaina. O klausime lipdukai perkami po vieną.')], [1, set, T('Это цена набора, а нужна разница между двумя ценами.', 'Tai rinkinio kaina, o reikia dviejų kainų skirtumo.')], [1, n * p, T('Это цена поштучно. Из неё ещё нужно вычесть цену набора.', 'Tai kaina perkant po vieną. Iš jos dar reikia atimti rinkinio kainą.')]]);
      },
    },
    visuma: {
      steps: ({ b, p }) => [T(`${frac(1, b)} книги значит, что книгу разделили на ${b} равных частей и прочитали одну.`, `${frac(1, b)} knygos reiškia, kad knyga padalyta į lygias dalis, jų yra ${b}, o perskaityta viena.`), T(`В одной части ${many(p, 'страница', 'страницы', 'страниц')}, значит, во всей книге ${p} × ${b} = ${b * p}.`, `Vienoje dalyje yra ${many(p, 'puslapis', 'puslapiai', 'puslapių')}, vadinasi, visoje knygoje ${p} × ${b} = ${b * p}.`), T(`Осталось прочитать: ${b * p} − ${p} = ${b * p - p}.`, `Liko perskaityti: ${b * p} − ${p} = ${b * p - p}.`)],
      fig: ({ b, p }) => strip(Array.from({ length: b }, (_, i) => [i ? 'f-paper' : 'f-sun', p]), T(`Книга из ${b} частей по ${p} страниц`, `Knygos dalių skaičius: ${b}, kiekvienoje puslapių: ${p}`)),
      slip: ({ b, p }, q, g) => {
        const x = value(g[0]), y = value(g[1]);
        if (x !== null && x !== b * p && y !== null && y === x - p) return [T(`Вычитание верное. Ошибка только в первом действии: ${p} × ${b} = ${b * p}.`, `Atimtis teisinga. Klaida tik pirmame veiksme: ${p} × ${b} = ${b * p}.`)];
        return slips(q, g, [[0, b + p, T('Числа сложили, а нужно умножить: в книге несколько одинаковых частей.', 'Skaičiai sudėti, o reikia dauginti: knygą sudaro kelios vienodos dalys.')], [0, Math.floor(p / b), T(`Число разделили, но ${p} страниц это уже одна часть. Вся книга больше, поэтому умножаем.`, `Skaičius padalytas, bet ${p} psl. jau yra viena dalis. Visa knyga didesnė, todėl dauginame.`)], [0, b * p - p, T('Это сколько осталось. В первом вопросе нужна вся книга.', 'Tiek puslapių liko. Pirmame klausime reikia visos knygos.')], [1, b * p, T('Это вся книга. Прочитанные страницы ещё нужно вычесть.', 'Tai visa knyga. Perskaitytus puslapius dar reikia atimti.')], [1, p, T('Это прочитанные страницы, а вопрос про оставшиеся.', 'Tai perskaityti puslapiai, o klausiama, kiek liko.')]]);
      },
    },
    karoliai: {
      steps: ({ k, n }) => [T(`Узор повторяется через каждые ${k} бусин.`, `Raštas kartojasi, jo ilgis yra ${many(k, 'karoliukas', 'karoliukai', 'karoliukų')}.`), T(`Делим номер на длину узора: ${n} : ${k} = ${Math.floor(n / k)}${n % k ? `, остаток ${n % k}` : ' без остатка'}.`, `Numerį dalijame iš rašto ilgio: ${n} : ${k} = ${Math.floor(n / k)}${n % k ? `, liekana ${n % k}` : ' be liekanos'}.`), n % k ? T(`Остаток ${n % k} показывает место в узоре: бусина такая же, как ${n % k}-я.`, `Liekana ${n % k} rodo vietą rašte: karoliukas toks pat kaip ${n % k}-as.`) : T(`Остатка нет, значит, узор закончился ровно: бусина такая же, как последняя, ${k}-я.`, `Liekanos nėra, vadinasi, raštas baigėsi: karoliukas toks pat kaip paskutinis, ${k}-as.`)],
      fig: ({ p, k, n }) => beads(p, (n - 1) % k),
      slip: ({ p, k, n }, q, g) => {
        if (g === null) return [];
        const c = { Raudonas: 'R', Mėlynas: 'M', Žalias: 'Ž', Geltonas: 'G' }[q.options[g]], at = p.flatMap((x, i) => x === c ? [i + 1] : []);
        if (!at.length) return [T('Такого цвета в узоре вообще нет.', 'Tokios spalvos rašte visai nėra.')];
        return [n % k ? T(`Такая бусина стоит в узоре на месте ${at.join(' и ')}, а нужно место ${n % k}: это остаток от деления.`, `Toks karoliukas rašte yra ${at.join(' ir ')} vietoje, o reikia ${n % k} vietos: tai dalybos liekana.`) : T('Когда остатка нет, это последняя бусина узора, а не первая.', 'Kai liekanos nėra, tai paskutinis rašto karoliukas, o ne pirmas.')];
      },
    },
    lygtis: {
      steps: ({ k, x, t }) => [T('Буква x это число друзей.', 'Raidė x yra draugų skaičius.'), T(`Каждый взял по ${k} слив. Значит, всего слив: число друзей умножить на ${k}.`, `Kiekvienas paėmė slyvų po ${k}. Vadinasi, visų slyvų skaičių gauname draugų skaičių padauginę iš ${k}.`), T(`По условию всего ${t}, поэтому x × ${k} = ${t}.`, `Sąlygoje sakoma, kad iš viso yra ${t}, todėl x × ${k} = ${t}.`), T(`Проверка: ${x} × ${k} = ${t}, друзей ${x}.`, `Pasitikriname: ${x} × ${k} = ${t}, draugų yra ${x}.`)],
      slip: ({ k, t }, q, g) => {
        const o = g === null ? '' : text(q.options[g]);
        return o.includes('+') ? [T(`x + ${k} значило бы, что к друзьям прибавили сливы. А здесь по ${k} взял каждый, это умножение.`, `x + ${k} reikštų, kad prie draugų pridėjo slyvas. O čia kiekvienas paėmė po ${k}, tai daugyba.`)]
          : o.includes(':') ? [T(`x : ${k} значило бы, что друзей разделили на группы. А здесь по ${k} взял каждый, это умножение.`, `x : ${k} reikštų, kad draugus padalijo į grupes. O čia kiekvienas paėmė po ${k}, tai daugyba.`)]
            : o.includes('−') ? [T(`x − ${k} значило бы, что ${k} друзей ушли. А здесь по ${k} слив взял каждый, всего ${t}.`, `x − ${k} reikštų, kad dalis draugų išėjo. O čia kiekvienas paėmė slyvų po ${k}, iš viso ${t}.`)] : [];
      },
    },
    greitis: {
      steps: ({ v, t, t2, s }) => [T('Скорость показывает, сколько километров поезд проезжает за 1 час.', 'Greitis rodo, kiek kilometrų traukinys nuvažiuoja per 1 valandą.'), T(`За ${t} часа он проехал ${s} км, значит, за час: ${s} : ${t} = ${v} км/ч.`, `Per ${t} val. jis nuvažiavo ${s} km, vadinasi, per valandą: ${s} : ${t} = ${v} km/h.`), T(`За ${t2} часов: ${v} × ${t2} = ${v * t2} км.`, `Per ${t2} val.: ${v} × ${t2} = ${v * t2} km.`)],
      fig: ({ v, t }) => hops(Array.from({ length: t + 1 }, (_, i) => `${i * v} km`), Array(t).fill('1 val.')),
      slip: ({ v, t, t2, s }, q, g) => {
        const x = value(g[0]), y = value(g[1]);
        if (x !== null && x !== v && y !== null && y === x * t2) return [T(`Второе действие выбрано верно. Ошибка только в скорости: ${s} : ${t} = ${v}.`, `Antras veiksmas parinktas teisingai. Klaida tik greityje: ${s} : ${t} = ${v}.`)];
        return slips(q, g, [[0, s * t, T('Путь умножили на время, а нужно разделить: за один час поезд проезжает меньше, чем за несколько.', 'Kelias padaugintas iš laiko, o reikia dalyti: per vieną valandą traukinys nuvažiuoja mažiau negu per kelias.')], [0, s - t, T('Из километров нельзя вычитать часы. Путь делим на время.', 'Iš kilometrų negalima atimti valandų. Kelią dalijame iš laiko.')], [1, s * t2, T(`${s} км это путь за ${t} часа, а не за один. Умножать нужно скорость.`, `${s} km yra kelias per ${t} val., o ne per vieną. Dauginti reikia greitį.`)], [1, s + v, T(`Так получится путь за ${t + 1} часа, а нужно за ${t2}.`, `Taip gauname kelią per ${t + 1} val., o reikia per ${t2} val.`)]]);
      },
    },
    sprendimas: {
      steps: ({ n, k, out, t }) => [T(`Сначала узнаём, сколько книг было всего: ${n} полок по ${k}, ${n} × ${k} = ${t}.`, `Pirmiausia randame, kiek knygų buvo iš viso: lentynų yra ${n}, kiekvienoje po ${k}, ${n} × ${k} = ${t}.`), T(`Ученики взяли ${out}, книг стало меньше, поэтому вычитаем: ${t} − ${out} = ${t - out}.`, `Mokiniai paėmė ${out}, knygų liko mažiau, todėl atimame: ${t} − ${out} = ${t - out}.`)],
      slip: ({ n, k, t }, q, g) => g[0] === 1 && g[1] === 0 ? [T(`Действия выбраны верно, но перепутан порядок: пока не известно, что книг ${t}, вычитать не из чего.`, `Veiksmai parinkti teisingai, bet supainiota tvarka: kol nežinome, kad knygų yra ${t}, neturime iš ko atimti.`)]
        : g.includes(2) ? [T(`${k} + ${n} складывает книги с полками. На каждой полке по ${k} книг, поэтому умножаем.`, `${k} + ${n} sudeda knygas su lentynomis. Kiekvienoje lentynoje yra po ${k}, todėl dauginame.`)]
          : g.includes(3) ? [T('Книги взяли, их стало меньше. Поэтому вычитаем, а не прибавляем.', 'Knygas paėmė, jų liko mažiau. Todėl atimame, o ne pridedame.')] : [],
    },
    trukme: {
      steps: ({ s, len: d }) => { const p = path(s, s + d); return [T('Идём от начала к концу шагами: сначала до целого часа, потом целыми часами, потом остаток.', 'Einame nuo pradžios iki pabaigos žingsniais: pirmiausia iki pilnos valandos, tada pilnomis valandomis, tada tai, kas liko.'), T(`Шаги: ${p.steps.map((x, i) => `${time(p.at[i])} → ${time(p.at[i + 1])}, ${x} мин`).join('; ')}.`, `Žingsniai: ${p.steps.map((x, i) => `${time(p.at[i])} → ${time(p.at[i + 1])}, ${x} min.`).join('; ')}`), T(`Складываем: ${p.steps.join(' + ')} = ${d} минут.`, `Sudedame: ${p.steps.join(' + ')} = ${d} min.`)]; },
      fig: ({ s, len: d }) => { const p = path(s, s + d); return hops(p.at.map(time), p.steps.map(x => `${x} min.`)); },
      slip: ({ s, len: d }, q, g) => { const c = m => Math.floor(m / 60) * 100 + m % 60; return slips(q, g, [[0, c(s + d) - c(s), T('Похоже, время вычли как обычные числа. Но в часе 60 минут, а не 100.', 'Atrodo, laikas atimtas kaip paprasti skaičiai. Bet valandoje yra 60 minučių, o ne 100.')], [0, c(d), T('Похоже, час посчитали за 100 минут. В часе 60 минут.', 'Atrodo, valanda palaikyta 100 minučių. Valandoje yra 60 minučių.')], [0, d - 60, T('Потерян один час, то есть 60 минут.', 'Pamesta viena valanda, tai yra 60 minučių.')], [0, d + 60, T('Посчитан лишний час.', 'Priskaičiuota viena valanda per daug.')]]); },
    },
    simetrija: {
      steps: () => [T('Мысленно сгибаем рисунок пополам по жёлтой линии.', 'Mintyse lenkiame piešinį pusiau per geltoną liniją.'), T('В каждой строке левая клетка должна совпасть с такой же справа: крайняя с крайней, вторая со второй, средняя со средней.', 'Kiekvienoje eilutėje langelis kairėje turi sutapti su langeliu dešinėje: kraštinis su kraštiniu, antras su antru, vidurinis su viduriniu.'), T('Подходит рисунок, где совпали все строки.', 'Tinka tas piešinys, kuriame sutampa visos eilutės.')],
      fig: ({ pics, o }, q, g) => T(`<div class="pair">${g !== null && g !== undefined && g !== q.ans ? `<figure><figcaption>${'ABCD'[g]}: красные клетки не совпали</figcaption>${figPixels(pics[o[g]], true)}</figure>` : ''}<figure><figcaption>${'ABCD'[q.ans]}: всё совпало</figcaption>${figPixels(pics[0], true)}</figure></div>`, `<div class="pair">${g !== null && g !== undefined && g !== q.ans ? `<figure><figcaption>${'ABCD'[g]}: raudoni langeliai nesutampa</figcaption>${figPixels(pics[o[g]], true)}</figure>` : ''}<figure><figcaption>${'ABCD'[q.ans]}: viskas sutampa</figcaption>${figPixels(pics[0], true)}</figure></div>`),
    },
    laiptai: {
      steps: ({ w, h, cw, ch }) => [T(`<b>Периметр</b> это длина всей границы. Обходим фигуру по кругу: ${w - cw} + ${ch} + ${cw} + ${h - ch} + ${w} + ${h} = ${2 * (w + h)} см.`, `<b>Perimetras</b> yra viso krašto ilgis. Apeiname figūrą ratu: ${w - cw} + ${ch} + ${cw} + ${h - ch} + ${w} + ${h} = ${2 * (w + h)} cm.`), T('<b>Площадь</b> это сколько клеток внутри. Режем фигуру на два прямоугольника.', '<b>Plotas</b> rodo, kiek langelių yra viduje. Padalijame figūrą į du stačiakampius.'), T(`Верхний: ${w - cw} × ${ch} = ${(w - cw) * ch}. Нижний: ${w} × ${h - ch} = ${w * (h - ch)}.`, `Viršutinis: ${w - cw} × ${ch} = ${(w - cw) * ch}. Apatinis: ${w} × ${h - ch} = ${w * (h - ch)}.`), T(`Вместе: ${(w - cw) * ch} + ${w * (h - ch)} = ${w * h - cw * ch} см².`, `Kartu: ${(w - cw) * ch} + ${w * (h - ch)} = ${w * h - cw * ch} cm².`)],
      fig: ({ w, h, cw, ch }) => {
        const u = 34, W = (w + 2) * u, H = (h + 2) * u;
        return svg(W, H, net(W, H, u) + `<rect x="${u}" y="${u}" width="${(w - cw) * u}" height="${ch * u}" class="f-sun f-line" stroke-width="3"/><rect x="${u}" y="${(1 + ch) * u}" width="${w * u}" height="${(h - ch) * u}" class="f-tint f-line" stroke-width="3"/>` +
          `<text x="${(1 + (w - cw) / 2) * u}" y="${(1 + ch / 2) * u}" class="f-onsun f-bold" font-size="15" text-anchor="middle" dominant-baseline="central">${w - cw} × ${ch} = ${(w - cw) * ch}</text>` + label((1 + w / 2) * u, (1 + ch + (h - ch) / 2) * u, `${w} × ${h - ch} = ${w * (h - ch)}`) +
          label((1 + (w - cw) / 2) * u, u / 2, w - cw) + label((1.45 + w - cw) * u, (1 + ch / 2) * u, ch) + label((1 + w - cw / 2) * u, (0.55 + ch) * u, cw) + label((1.5 + w) * u, (1 + ch + (h - ch) / 2) * u, h - ch) + label((1 + w / 2) * u, (1.5 + h) * u, w) + label(u / 2, (1 + h / 2) * u, h), T('Фигура, разрезанная на два прямоугольника', 'Figūra, padalyta į du stačiakampius'));
      },
      slip: ({ w, h, cw, ch }, q, g) => {
        const P = 2 * (w + h), A = w * h - cw * ch;
        if (P !== A && value(g[0]) === A && value(g[1]) === P) return [T('Ответы перепутаны местами: периметр это длина границы, площадь это число клеток внутри.', 'Atsakymai sukeisti vietomis: perimetras yra krašto ilgis, plotas yra langelių skaičius viduje.')];
        return slips(q, g, [[0, A, T('Это площадь, число клеток внутри. А периметр это длина границы.', 'Tai plotas, langelių skaičius viduje. O perimetras yra krašto ilgis.')], [0, P - cw - ch, T('Похоже, забыты две стороны у ступеньки. Обходи фигуру пальцем по всей границе.', 'Atrodo, pamirštos dvi laiptelio kraštinės. Apvesk pirštu visą figūros kraštą.')], [1, w * h, T('Это площадь целого прямоугольника. Уголок, которого нет, нужно вычесть.', 'Tai viso stačiakampio plotas. Kampą, kurio nėra, reikia atimti.')], [1, P, T('Это периметр, длина границы. А площадь это клетки внутри.', 'Tai perimetras, krašto ilgis. O plotas yra langeliai viduje.')], [0, w + h, T('Это только две стороны, а нужно обойти фигуру целиком.', 'Tai tik dvi kraštinės, o reikia apeiti visą figūrą.')]]);
      },
    },
    zenklai: {
      steps: ({ k, v, i, j, o }) => [T(`Целый кружок это ${k}, половина кружка это ${k / 2}.`, `Visas skritulys reiškia ${k}, pusė skritulio reiškia ${k / 2}.`), T(`Первый вопрос: ${Math.floor(v[o] / 2)} целых и половина, ${Math.floor(v[o] / 2)} × ${k} + ${k / 2} = ${v[o] * k / 2}.`, `Pirmas klausimas: sveikų yra ${Math.floor(v[o] / 2)} ir dar pusė, ${Math.floor(v[o] / 2)} × ${k} + ${k / 2} = ${v[o] * k / 2}.`), T(`Второй вопрос, «насколько больше»: считаем обе строки и вычитаем, ${v[i] * k / 2} − ${v[j] * k / 2} = ${(v[i] - v[j]) * k / 2}.`, `Antras klausimas, „kiek daugiau“: suskaičiuojame abi eilutes ir atimame, ${v[i] * k / 2} − ${v[j] * k / 2} = ${(v[i] - v[j]) * k / 2}.`)],
      fig: ({ k, v, when }) => figMarks(when, v, k),
      slip: ({ k, v, i, j, o }, q, g) => slips(q, g, [[0, (v[o] + 1) * k / 2, T(`Половину кружка посчитали как целый. Половина это только ${k / 2}.`, `Pusė skritulio palaikyta visu skrituliu. Pusė reiškia tik ${k / 2}.`)], [0, (v[o] - 1) * k / 2, T(`Забыта половинка кружка, это ещё ${k / 2}.`, `Pamiršta skritulio pusė, tai dar ${k / 2}.`)], [0, v[o], T(`Похоже, посчитаны половинки. Один кружок означает ${k}.`, `Atrodo, suskaičiuotos pusės. Vienas skritulys reiškia ${k}.`)], [1, v[i] * k / 2, T('Это количество в большей строке. Нужно вычесть меньшую.', 'Tai didesnės eilutės kiekis. Reikia atimti mažesnę.')], [1, (v[i] + v[j]) * k / 2, T('«Насколько больше» находим вычитанием, а числа сложили.', '„Kiek daugiau“ randame atimdami, o skaičiai sudėti.')], [1, (v[i] - v[j]) / 2, T(`Это разница в кружках. Каждый кружок означает ${k}.`, `Tai skritulių skirtumas. Kiekvienas skritulys reiškia ${k}.`)], [1, v[i] - v[j], T(`Это разница в половинках. Половинка означает ${k / 2}.`, `Tai pusių skirtumas. Pusė reiškia ${k / 2}.`)]]),
    },
    ratas: {
      steps: ({ sec, a, much }) => [T('Все 8 частей одинаковые, поэтому важно, сколько частей занимает каждое число.', 'Visos 8 dalys vienodos, todėl svarbu, kiek dalių užima kiekvienas skaičius.'), T(`Считаем: ${[1, 2, 3, 4].map(x => `число ${x}: ${sec.filter(y => y === x).length}`).join(', ')}.`, `Skaičiuojame: ${[1, 2, 3, 4].map(x => `skaičius ${x}: ${sec.filter(y => y === x).length}`).join(', ')}.`), T(`${much ? 'Больше' : 'Меньше'} всего частей у числа ${a}, поэтому оно выпадает ${much ? 'чаще' : 'реже'} всего.`, `${much ? 'Daugiausia' : 'Mažiausiai'} dalių užima skaičius ${a}, todėl jis iškrinta ${much ? 'dažniausiai' : 'rečiausiai'}.`)],
      fig: ({ sec, a }) => figWheel(sec, a),
      slip: ({ sec, a, much }, q, g) => {
        if (g === null) return [];
        const c = x => sec.filter(y => String(y) === x).length, o = q.options[g];
        const best = [1, 2, 3, 4].map(x => c(String(x)));
        if (c(o) === (much ? Math.min(...best) : Math.max(...best))) return [T(`Похоже, перепутаны слова: dažniausiai это чаще всего, rečiausiai это реже всего.`, 'Atrodo, supainioti žodžiai „dažniausiai“ ir „rečiausiai“. Dar kartą perskaityk klausimą.')];
        return [T(`Число ${o} занимает частей: ${c(o)}, а число ${a}: ${c(a)}.`, `Skaičius ${o} užima dalių: ${c(o)}, o skaičius ${a}: ${c(a)}.`)];
      },
    },
    lyginimas: {
      steps: ({ n }) => [T('Сравниваем числа слева направо: тысячи, потом сотни, десятки, единицы. Решает первая цифра, которая отличается.', 'Skaičius lyginame iš kairės į dešinę: tūkstančius, paskui šimtus, dešimtis, vienetus. Lemia pirmasis skaitmuo, kuris skiriasi.'), T('Острый кончик знака смотрит на меньшее число.', 'Smailusis ženklo galas rodo į mažesnį skaičių.'), T(`${num(n)} и ${num(n + 100)}: тысячи одинаковые, а сотен во втором больше. Значит, ${num(n)} &lt; ${num(n + 100)}.`, `${num(n)} ir ${num(n + 100)}: tūkstančiai vienodi, o šimtų antrame daugiau. Vadinasi, ${num(n)} &lt; ${num(n + 100)}.`)],
      slip: (d, q, g) => {
        const m = g === null ? null : text(q.options[g]).replace(/[\s\u00a0]/g, '').match(/^(\d+)[<>](\d+)$/);
        return m && +m[1] !== +m[2] ? [T(`В выбранном ответе знак неверный. На самом деле ${num(m[1])} ${+m[1] < +m[2] ? '&lt;' : '&gt;'} ${num(m[2])}.`, `Pasirinktame atsakyme ženklas neteisingas. Iš tikrųjų ${num(m[1])} ${+m[1] < +m[2] ? '&lt;' : '&gt;'} ${num(m[2])}.`)] : [];
      },
    },
    rikiavimas: {
      steps: ({ order, up }) => [T(`Нужен порядок ${up ? 'от меньшего к большему' : 'от большего к меньшему'}.`, `Reikia tvarkos ${up ? 'nuo mažiausio iki didžiausio' : 'nuo didžiausio iki mažiausio'}.`), T('Сначала смотрим на тысячи. Если они равны, сравниваем сотни, потом десятки, потом единицы.', 'Pirmiausia žiūrime į tūkstančius. Jei jie vienodi, lyginame šimtus, paskui dešimtis, paskui vienetus.'), T(`Порядок: ${order.map(num).join(', ')}.`, `Eilė: ${order.map(num).join(', ')}.`)],
      slip: ({ up }, q, g) => g.join() === '4,3,2,1,0' ? [T(`Порядок обратный: просили ${up ? 'от меньшего к большему' : 'от большего к меньшему'}.`, `Tvarka atvirkščia: reikėjo ${up ? 'nuo mažiausio iki didžiausio' : 'nuo didžiausio iki mažiausio'}.`)] : [],
    },
    liekana: {
      steps: ({ k, q, rest, n, bus }) => { const w = bus ? T('микроавтобус', 'mikroautobuso') : T('лоток', 'dėklo'); return [T(`Раскладываем по ${k} в группу. Считаем ${n} : ${k} = ${q}, остаток ${rest}. Ведь ${k} × ${q} = ${k * q}.`, `Dalijame į grupes po ${k}. Skaičiuojame ${n} : ${k} = ${q}, liekana ${rest}. Juk ${k} × ${q} = ${k * q}.`), T(`Полностью заполнены ${q}.`, `Visiškai pilnų yra ${q}.`), T(`Не поместились ещё ${bus ? `${rest} детей`.replace('1 детей', '1 ребёнок') : many(rest, 'яйцо', 'яйца', 'яиц')}. Для них нужен ещё один ${w}, пусть и неполный: ${q} + 1 = ${q + 1}.`, `Dar netilpo ${bus ? many(rest, 'vaikas', 'vaikai', 'vaikų') : many(rest, 'kiaušinis', 'kiaušiniai', 'kiaušinių')}. Reikia dar vieno ${w}, nors jis ir nebus pilnas: ${q} + 1 = ${q + 1}.`)]; },
      fig: ({ k, q, rest }) => groups(k, q, rest),
      slip: ({ k, q, rest, n }, _, g) => slips(_, g, [[0, q + 1, T('Последний не полный, поэтому в первом вопросе его не считаем.', 'Paskutinis nėra pilnas, todėl pirmame klausime jo neskaičiuojame.')], [1, q, T(`А куда деть оставшихся ${rest}? Им нужен ещё один.`, `O kur dėti likusius? Jų yra ${rest}, jiems reikia dar vieno.`)], [0, rest, T(`Это остаток. А полных групп ${q}.`, `Tai liekana. O pilnų grupių yra ${q}.`)], [1, rest, T(`Это остаток. А всего нужно ${q} полных и ещё один.`, `Tai liekana. O iš viso reikia tiek: pilnų ${q} ir dar vieno.`)], [0, n - k, T('Число вычли, а нужно разделить на группы.', 'Skaičius atimtas, o reikia dalyti į grupes.')]]),
    },
    trupmena: {
      steps: ({ a, b, on, need, m }) => [T(`Делим полоску на ${b} равные части: 12 : ${b} = ${12 / b}. ${a > 1 ? `Нужно ${a} такие части: ${12 / b} × ${a} = ${need}.` : `Нужна одна такая часть, это ${need}.`}`, `Juostelę dalijame į lygias dalis, jų yra ${b}: 12 : ${b} = ${12 / b}. ${a > 1 ? `Tokių dalių reikia ${a}: ${12 / b} × ${a} = ${need}.` : `Reikia vienos tokios dalies, tai yra ${need}.`}`), T(`Уже закрашено ${on}, осталось закрасить ${need} − ${on} = ${need - on}. На рисунке они жёлтые.`, `Jau nuspalvinta ${on}, liko nuspalvinti ${need} − ${on} = ${need - on}. Piešinyje jos geltonos.`), T(`Так же и с числом ${m}. Считаем ${m} : ${b} = ${m / b}${a > 1 ? `, потом ${m / b} × ${a} = ${m / b * a}` : ''}.`, `Taip pat ir su skaičiumi ${m}. Skaičiuojame ${m} : ${b} = ${m / b}${a > 1 ? `, paskui ${m / b} × ${a} = ${m / b * a}` : ''}.`)],
      fig: ({ on, need }) => strip(Array.from({ length: 12 }, (_, i) => [i < on ? 'f-accent' : i < need ? 'f-sun' : 'f-paper', '']), T(`Закрашено ${on}, нужно ещё ${need - on}`, `Nuspalvinta ${on}, dar reikia ${need - on}`)),
      slip: ({ a, b, on, need, m }, q, g) => slips(q, g, [[0, need, T(`Столько должно быть закрашено всего. Но ${on} уже закрашены, их нужно вычесть.`, `Tiek turi būti nuspalvinta iš viso. Bet ${on} jau nuspalvinta, jas reikia atimti.`)], [0, 12 - on, T('Это все незакрашенные части, а нужно закрасить не всю полоску.', 'Tai visos nenuspalvintos dalys, o reikia nuspalvinti ne visą juostelę.')], [0, a, T('Числитель дроби это ещё не число частей: полоска разделена на 12.', 'Trupmenos skaitiklis dar nėra langelių skaičius: juostelė padalyta į 12.')], ...(a > 1 ? [[1, m / b, T(`Это только ${frac(1, b)} числа. Нужно ещё умножить на ${a}.`, `Tai tik ${frac(1, b)} skaičiaus. Dar reikia padauginti iš ${a}.`)]] : []), [1, m - b, T('Знаменатель вычли, а на него нужно делить.', 'Vardiklis atimtas, o iš jo reikia dalyti.')], [1, m * a, T(`Умножение сделано, но забыто деление на ${b}.`, `Padauginta, bet pamiršta padalyti iš ${b}.`)]]),
    },
    veiksmai: {
      steps: ({ A, b, c, d, e, f }) => [T('Порядок такой: сначала скобки, потом умножение и деление, в конце сложение и вычитание.', 'Tvarka tokia: pirmiausia skliaustai, paskui daugyba ir dalyba, pabaigoje sudėtis ir atimtis.'), T(`Первый пример: сначала ${b} × ${c} = ${b * c}, потом ${A} − ${b * c} = ${A - b * c}.`, `Pirmas reiškinys: pirmiausia ${b} × ${c} = ${b * c}, paskui ${A} − ${b * c} = ${A - b * c}.`), T(`Второй пример: сначала скобки ${d} + ${e} = ${d + e}, потом ${d + e} × ${f} = ${(d + e) * f}.`, `Antras reiškinys: pirmiausia skliaustai ${d} + ${e} = ${d + e}, paskui ${d + e} × ${f} = ${(d + e) * f}.`)],
      slip: ({ A, b, c, d, e, f }, q, g) => slips(q, g, [[0, (A - b) * c, T('Похоже, считали слева направо. Но умножение делают раньше вычитания.', 'Atrodo, skaičiuota iš eilės iš kairės į dešinę. Bet daugyba atliekama anksčiau už atimtį.')], [0, b * c, T(`Это только ${b} × ${c}. Ещё нужно вычесть его из ${A}.`, `Tai tik ${b} × ${c}. Dar reikia tai atimti iš ${A}.`)], [1, d + e * f, T('Похоже, скобки пропустили. То, что в скобках, считают первым.', 'Atrodo, skliaustai praleisti. Kas skliaustuose, skaičiuojama pirmiausia.')], [1, d + e, T(`Это только скобки. Ещё нужно умножить на ${f}.`, `Tai tik skliaustai. Dar reikia padauginti iš ${f}.`)]]),
    },
    seka: {
      steps: ({ s, kind }) => [T(`Смотрим, как меняются соседние числа: ${s.slice(0, 3).map((x, i) => `от ${x} до ${s[i + 1]} ${kind === 1 ? 'в 2 раза больше' : `это +${s[i + 1] - x}`}`).join('; ')}.`, `Žiūrime, kaip keičiasi gretimi skaičiai: ${s.slice(0, 3).map((x, i) => `nuo ${x} iki ${s[i + 1]} ${kind === 1 ? 'dvigubai daugiau' : `yra +${s[i + 1] - x}`}`).join('; ')}.`), [T('Каждый раз прибавляем одно и то же.', 'Kiekvieną kartą pridedame tiek pat.'), T('Каждое число вдвое больше предыдущего.', 'Kiekvienas skaičius dvigubai didesnis už ankstesnį.'), T('Каждый раз прибавляем на 1 больше, чем раньше.', 'Kiekvieną kartą pridedame vienu daugiau negu prieš tai.')][kind], T(`Следующий шаг: ${kind === 1 ? `${s[3]} × 2` : `${s[3]} + ${s[4] - s[3]}`} = ${s[4]}.`, `Kitas žingsnis: ${kind === 1 ? `${s[3]} × 2` : `${s[3]} + ${s[4] - s[3]}`} = ${s[4]}.`)],
      fig: ({ s, kind }) => hops(s.map((x, i) => i < 4 ? x : `? = ${x}`), s.slice(1).map((x, i) => kind === 1 ? '× 2' : `+${x - s[i]}`)),
      slip: ({ s, kind }, q, g) => kind ? slips(q, g, [[0, 2 * s[3] - s[2], T(`Прибавили столько же, сколько в прошлый раз. Но здесь ${kind === 1 ? 'числа удваиваются' : 'прибавляют каждый раз на 1 больше'}.`, `Pridėta tiek pat, kiek praeitą kartą. Bet čia ${kind === 1 ? 'skaičiai dvigubėja' : 'kiekvieną kartą pridedama vienu daugiau'}.`)]]) : [],
    },
    nezinomasis: {
      steps: ({ kind, a, b, p, q }) => [
        [T(`Из неизвестного числа вычли ${p}, осталось ${q}.`, `Iš nežinomo skaičiaus atėmė ${p}, liko ${q}.`), T(`Чтобы вернуться назад, прибавляем: ${q} + ${p} = ${p + q}.`, `Kad grįžtume atgal, pridedame: ${q} + ${p} = ${p + q}.`), T(`Проверка: ${p + q} − ${p} = ${q}.`, `Pasitikriname: ${p + q} − ${p} = ${q}.`)],
        [T(`Из ${p + q} что-то вычли, и осталось ${q}.`, `Iš ${p + q} kažką atėmė, ir liko ${q}.`), T(`Вычли разницу между этими числами: ${p + q} − ${q} = ${p}.`, `Atėmė šių skaičių skirtumą: ${p + q} − ${q} = ${p}.`), T(`Проверка: ${p + q} − ${p} = ${q}.`, `Pasitikriname: ${p + q} − ${p} = ${q}.`)],
        [T(`Неизвестное число разделили на ${a}, получилось ${b}.`, `Nežinomą skaičių padalijo iš ${a}, gavo ${b}.`), T(`Чтобы вернуться назад, умножаем: ${b} × ${a} = ${a * b}.`, `Kad grįžtume atgal, dauginame: ${b} × ${a} = ${a * b}.`), T(`Проверка: ${a * b} : ${a} = ${b}.`, `Pasitikriname: ${a * b} : ${a} = ${b}.`)],
        [T(`${a} умножили на неизвестное число, получилось ${a * b}.`, `Skaičių ${a} padaugino iš nežinomo skaičiaus, gavo ${a * b}.`), T(`Чтобы вернуться назад, делим: ${a * b} : ${a} = ${b}.`, `Kad grįžtume atgal, dalijame: ${a * b} : ${a} = ${b}.`), T(`Проверка: ${a} × ${b} = ${a * b}.`, `Pasitikriname: ${a} × ${b} = ${a * b}.`)],
      ][kind],
      slip: ({ kind, a, b, p, q }, _, g) => slips(_, g, [
        [[0, Math.abs(p - q), T('Числа вычли, а нужно сложить: неизвестное число самое большое, от него уже отняли.', 'Skaičiai atimti, o reikia sudėti: nežinomas skaičius didžiausias, iš jo jau atimta.')]],
        [[0, p + 2 * q, T('Числа сложили. Но вычесть нужно меньше, чем было, поэтому здесь вычитание.', 'Skaičiai sudėti. Bet atimtas skaičius mažesnis už pradinį, todėl čia reikia atimties.')]],
        [[0, Math.floor(b / a), T('Числа разделили, а нужно умножить: до деления число было больше.', 'Skaičiai padalyti, o reikia dauginti: prieš dalybą skaičius buvo didesnis.')], [0, b + a, T('Обратное действие к делению это умножение, а не сложение.', 'Dalybai atvirkštinis veiksmas yra daugyba, o ne sudėtis.')]],
        [[0, a * a * b, T('Числа умножили, а нужно разделить: ответ умножения уже известен.', 'Skaičiai padauginti, o reikia dalyti: daugybos atsakymas jau žinomas.')], [0, a * b - a, T('Обратное действие к умножению это деление, а не вычитание.', 'Daugybai atvirkštinis veiksmas yra dalyba, o ne atimtis.')]],
      ][kind]),
    },
    masina: {
      steps: ({ k, b, x, y }) => [T(`Машина делает два действия: × ${k}, потом + ${b}.`, `Mašina atlieka du veiksmus: × ${k}, paskui + ${b}.`), T(`Положили ${x}. Считаем ${x} × ${k} = ${x * k}, ${x * k} + ${b} = ${x * k + b}.`, `Įdėjome ${x}. Skaičiuojame ${x} × ${k} = ${x * k}, ${x * k} + ${b} = ${x * k + b}.`), T(`Во втором вопросе идём назад, и действия становятся обратными: сначала − ${b}, потом : ${k}.`, `Antrame klausime einame atgal, ir veiksmai tampa atvirkštiniai: pirmiausia − ${b}, paskui : ${k}.`), `${y * k + b} − ${b} = ${y * k}, ${y * k} : ${k} = ${y}.`],
      fig: ({ k, b, x, y }) => hops([x, x * k, x * k + b], [`× ${k}`, `+ ${b}`]) + hops([y * k + b, y * k, y], [`− ${b}`, `: ${k}`]),
      slip: ({ k, b, x, y }, q, g) => slips(q, g, [[0, (x + b) * k, T('Действия сделаны не в том порядке: сначала умножаем, потом прибавляем.', 'Veiksmai atlikti ne ta tvarka: pirmiausia dauginame, paskui pridedame.')], [0, x * k, T(`Забыто второе действие: + ${b}.`, `Pamirštas antras veiksmas: + ${b}.`)], [1, y * k, T(`Сделан только первый шаг назад. Осталось разделить на ${k}.`, `Atliktas tik pirmas žingsnis atgal. Liko padalyti iš ${k}.`)], [1, (y * k + b) * k + b, T('Число прошло через машину ещё раз вперёд. А нужно идти назад.', 'Skaičius dar kartą perėjo per mašiną pirmyn. O reikia eiti atgal.')], [1, y * k + 2 * b, T(`Идём назад, поэтому ${b} вычитаем, а не прибавляем.`, `Einame atgal, todėl ${b} atimame, o ne pridedame.`)]]),
    },
    svarstykles: {
      steps: ({ n, g, total, w, l, m }) => n
        ? [T('Весы в равновесии: слева и справа одинаковый вес.', 'Svarstyklės pusiausviros: kairėje ir dešinėje svoris vienodas.'), T(`Убираем с обеих сторон по ${g} г. Справа останется ${total} − ${g} = ${total - g} г.`, `Nuimame iš abiejų pusių po ${g} g. Dešinėje lieka ${total} − ${g} = ${total - g} g.`), T(`Столько весят ${n} кубика вместе. Один кубик: ${total - g} : ${n} = ${w} г.`, `Tiek sveria visi kubeliai kartu, jų yra ${n}. Vienas kubelis: ${total - g} : ${n} = ${w} g.`)]
        : [T('Весы в равновесии: слева и справа одинаковый вес.', 'Svarstyklės pusiausviros: kairėje ir dešinėje svoris vienodas.'), T(`Кубики есть с обеих сторон. Убираем одинаковое количество, по ${m}. Равновесие сохранится.`, `Kubelių yra abiejose pusėse. Nuimame vienodai, po ${m}. Pusiausvyra išliks.`), T(`Слева осталось ${l} − ${m} = ${l - m}, справа только гиря ${g} г.`, `Kairėje liko ${l} − ${m} = ${l - m}, dešinėje tik ${g} g svarelis.`), T(`Один кубик: ${g} : ${l - m} = ${w} г.`, `Vienas kubelis: ${g} : ${l - m} = ${w} g.`)],
      fig: ({ n, g, total, l, m }) => n ? figScales(Array(n).fill('k'), [total - g]) : figScales(Array(l - m).fill('k'), [g]),
      slip: ({ n, g, total, l, m }, q, a) => slips(q, a, n
        ? [[0, total - g, T(`Столько весят все ${n} кубика вместе. Осталось разделить на ${n}.`, `Tiek sveria visi kubeliai kartu. Liko padalyti iš ${n}.`)], [0, Math.floor(total / n), T(`Похоже, забыта гиря ${g} г слева. Сначала её нужно убрать.`, `Atrodo, pamirštas ${g} g svarelis kairėje. Pirmiausia reikia jį nuimti.`)], [0, Math.floor((total + g) / n), T(`Гирю ${g} г прибавили, а её нужно вычесть.`, `${g} g svarelis pridėtas, o jį reikia atimti.`)], [0, total, T('Это вес всей чаши, а не одного кубика.', 'Tai visos lėkštės svoris, o ne vieno kubelio.')]]
        : [[0, g, T('Это вес гири. Она уравновешивает несколько кубиков, а не один.', 'Tai svarelio svoris. Jis atsveria kelis kubelius, o ne vieną.')], [0, Math.floor(g / l), T('Похоже, кубики справа не учли. Сначала убери поровну с обеих сторон.', 'Atrodo, kubeliai dešinėje neįskaičiuoti. Pirmiausia nuimk po lygiai iš abiejų pusių.')], [0, Math.floor(g / (l + m)), T('Кубики слева и справа сложили, а нужно убрать поровну с обеих сторон.', 'Kubeliai kairėje ir dešinėje sudėti, o reikia nuimti po lygiai iš abiejų pusių.')]]),
    },
    laikrodis: {
      steps: ({ s, m }) => { const min = s % 60; return [T(`Короткая стрелка показывает часы, длинная минуты. На часах ${time(s - 720)}, а после полудня это ${time(s)}.`, `Trumpoji rodyklė rodo valandas, ilgoji minutes. Laikrodis rodo ${time(s - 720)}, o po pietų tai yra ${time(s)}.`), T(`Прибавляем 1 час: ${time(s + 60)}.`, `Pridedame 1 valandą: ${time(s + 60)}.`), min + m > 60 ? T(`Прибавляем ${m} минут: сначала ${60 - min} до целого часа, потом ещё ${m - 60 + min}. Получается ${time(s + 60 + m)}.`, `Pridedame ${m} min.: pirmiausia ${60 - min} iki pilnos valandos, paskui dar ${m - 60 + min}. Gauname ${time(s + 60 + m)}.`) : T(`Прибавляем ${m} минут. Получается ${time(s + 60 + m)}.`, `Pridedame ${m} min. Gauname ${time(s + 60 + m)}.`)]; },
      fig: ({ s, m }) => { const p = path(s + 60, s + 60 + m); return hops([s, ...p.at].map(time), ['1 val.', ...p.steps.map(x => `${x} min.`)]); },
      slip: ({ s, m }, q, g) => {
        const t = clean(g[0]).match(/^(\d{1,2})[:.\-]?(\d{2})$/), e = s + 60 + m;
        if (!t) return g[0] ? [T('Время пишут так: часы, двоеточие, две цифры минут. Например, 18:05.', 'Laikas rašomas taip: valandos, dvitaškis, du minučių skaitmenys. Pavyzdžiui, 18:05.')] : [];
        const v = +t[1] * 60 + +t[2];
        if (+t[2] > 59) return [T('Минут не бывает больше 59. Каждые 60 минут превращаем в час.', 'Minučių negali būti daugiau kaip 59. 60 minučių paverčiame viena valanda.')];
        return v === e ? [] : v === e - 720 ? [T('Время верное, но это после полудня: к часам нужно прибавить 12.', 'Laikas teisingas, bet tai po pietų: prie valandų reikia pridėti 12.')] : v === s + m ? [T('Похоже, забыт целый час: прибавлены только минуты.', 'Atrodo, pamiršta visa valanda: pridėtos tik minutės.')] : v === s + 60 ? [T('Прибавлен час, но забыты минуты.', 'Valanda pridėta, bet pamirštos minutės.')] : v === e - 60 ? [T('Минуты верные, но потерян один час. 60 минут это ещё час.', 'Minutės teisingos, bet pamesta viena valanda. 60 minučių yra dar viena valanda.')] : v === s ? [T('Это время начала, а спрашивают про конец.', 'Tai pradžios laikas, o klausiama apie pabaigą.')] : v % 60 === e % 60 ? [T('Минуты верные, ошибка в часах. Проверь короткую стрелку.', 'Minutės teisingos, klaida valandose. Patikrink trumpąją rodyklę.')] : [];
      },
    },
    matai: {
      steps: ({ k, m, kg, g, v, mn }) => [T('1 км = 1000 м, 1 кг = 1000 г, 1 час = 60 минут.', '1 km = 1000 m, 1 kg = 1000 g, 1 valanda = 60 minučių.'), T(`${k} км ${m} м: ${num(k * 1000)} + ${m} = ${num(k * 1000 + m)} м.`, `${k} km ${m} m: ${num(k * 1000)} + ${m} = ${num(k * 1000 + m)} m.`), T(`${kg} кг ${g} г: ${num(kg * 1000)} + ${g} = ${num(kg * 1000 + g)} г.`, `${kg} kg ${g} g: ${num(kg * 1000)} + ${g} = ${num(kg * 1000 + g)} g.`), T(`${v} ч ${mn} мин: ${v} × 60 + ${mn} = ${v * 60 + mn} мин.`, `${v} val. ${mn} min.: ${v} × 60 + ${mn} = ${v * 60 + mn} min.`)],
      slip: ({ k, m, kg, g, v, mn }, q, a) => {
        const o = i => a[i] === null ? '' : text(q.options[a[i]]);
        return [o(0) === `${num(k * 100 + m)} m` && T('Километр посчитали за 100 метров, а в нём 1000.', 'Kilometras palaikytas 100 metrų, o jame yra 1000.'), o(1) === `${num(kg * 1000 + g / 10)} g` && T(`${g} г записали как ${g / 10}: потерян ноль.`, `${g} g užrašyta kaip ${g / 10}: pamestas nulis.`), o(2) === `${v * 100 + mn} min.` && T('Час посчитали за 100 минут, а в нём 60.', 'Valanda palaikyta 100 minučių, o joje yra 60.')].filter(Boolean);
      },
    },
    plotas: {
      steps: ({ w, h }) => [T(`<b>Периметр</b> это длина границы. Складываем все четыре стороны: ${w} + ${h} + ${w} + ${h} = ${2 * (w + h)} см.`, `<b>Perimetras</b> yra krašto ilgis. Sudedame visas keturias kraštines: ${w} + ${h} + ${w} + ${h} = ${2 * (w + h)} cm.`), T(`<b>Площадь</b> это сколько клеток внутри: ${many(h, 'ряд', 'ряда', 'рядов')} по ${w} клеток, ${w} × ${h} = ${w * h} см².`, `<b>Plotas</b> rodo, kiek langelių yra viduje: ${many(h, 'eilė', 'eilės', 'eilių')}, kiekvienoje langelių po ${w}, ${w} × ${h} = ${w * h} cm².`)],
      fig: ({ w, h }) => { const u = 30, W = (w + 2) * u, H = (h + 2) * u; return svg(W, H, Array.from({ length: h }, (_, y) => `<rect x="${u}" y="${(1 + y) * u}" width="${w * u}" height="${u}" class="${y % 2 ? 'f-paper' : 'f-tint'}"/>`).join('') + net(W, H, u) + `<rect x="${u}" y="${u}" width="${w * u}" height="${h * u}" fill="none" class="f-accent-line" stroke-width="5"/>` + label((1 + w / 2) * u, u / 2, w) + label((1 + w / 2) * u, (1.5 + h) * u, w) + label(u / 2, (1 + h / 2) * u, h) + label((1.5 + w) * u, (1 + h / 2) * u, h), T('Прямоугольник с подписанными сторонами', 'Stačiakampis su užrašytais kraštinių ilgiais')); },
      slip: ({ w, h }, q, g) => {
        const P = 2 * (w + h), A = w * h;
        if (P !== A && value(g[0]) === A && value(g[1]) === P) return [T('Ответы перепутаны местами: периметр это длина границы, площадь это число клеток внутри.', 'Atsakymai sukeisti vietomis: perimetras yra krašto ilgis, plotas yra langelių skaičius viduje.')];
        return slips(q, g, [[0, w + h, T('Сложены только две стороны, а у прямоугольника их четыре.', 'Sudėtos tik dvi kraštinės, o stačiakampis jų turi keturias.')], [0, A, T('Это площадь, число клеток внутри. А периметр это длина границы.', 'Tai plotas, langelių skaičius viduje. O perimetras yra krašto ilgis.')], [1, P, T('Это периметр, длина границы. А площадь это клетки внутри.', 'Tai perimetras, krašto ilgis. O plotas yra langeliai viduje.')], [1, w + h, T('Стороны сложили, а для площади их перемножают.', 'Kraštinės sudėtos, o plotui rasti jas dauginame.')]]);
      },
    },
    viela: {
      steps: ({ a, b, s, square }) => square
        ? [T('Проволоку только согнули иначе, её длина не изменилась.', 'Vielą tik kitaip sulenkė, jos ilgis nepasikeitė.'), T(`Длина проволоки это периметр прямоугольника: 2 × (${a} + ${b}) = ${4 * s} см.`, `Vielos ilgis yra stačiakampio perimetras: 2 × (${a} + ${b}) = ${4 * s} cm.`), T(`У квадрата 4 одинаковые стороны: ${4 * s} : 4 = ${s} см.`, `Kvadratas turi 4 vienodas kraštines: ${4 * s} : 4 = ${s} cm.`)]
        : [T('Периметр это две длины и две ширины. Значит, одна длина и одна ширина вместе это половина.', 'Perimetrą sudaro du ilgiai ir du pločiai. Vadinasi, vienas ilgis ir vienas plotis kartu yra pusė.'), T(`${4 * s} : 2 = ${2 * s} м.`, `${4 * s} : 2 = ${2 * s} m.`), T(`Ширина: ${2 * s} − ${a} = ${b} м.`, `Plotis: ${2 * s} − ${a} = ${b} m.`), T(`Площадь: ${a} × ${b} = ${a * b} м².`, `Plotas: ${a} × ${b} = ${a * b} m².`)],
      slip: ({ a, b, s, square }, q, g) => slips(q, g, square
        ? [[0, 4 * s, T('Это длина всей проволоки. Осталось разделить её на 4 стороны.', 'Tai visos vielos ilgis. Liko padalyti jį į 4 kraštines.')], [0, 2 * s, T('Это длина и ширина вместе, только половина проволоки. Посчитай весь периметр и раздели на 4.', 'Tai ilgis ir plotis kartu, tik pusė vielos. Suskaičiuok visą perimetrą ir padalyk iš 4.')], [0, a * b, T('Это площадь прямоугольника. А проволока это граница, периметр.', 'Tai stačiakampio plotas. O viela yra kraštas, perimetras.')]]
        : [[0, b, T('Это ширина. Осталось умножить её на длину.', 'Tai plotis. Liko padauginti jį iš ilgio.')], [0, 2 * s, T('Это длина и ширина вместе. Найди ширину и умножь на длину.', 'Tai ilgis ir plotis kartu. Rask plotį ir padaugink iš ilgio.')], [0, a * (4 * s - a), T('Из периметра вычли одну длину. Но в нём две длины и две ширины, сначала раздели его пополам.', 'Iš perimetro atimtas vienas ilgis. Bet jame yra du ilgiai ir du pločiai, pirmiausia padalyk jį pusiau.')], [0, 4 * s * a, T('Периметр умножили на длину. Для площади нужны длина и ширина.', 'Perimetras padaugintas iš ilgio. Plotui reikia ilgio ir pločio.')]]),
    },
    diagrama: {
      steps: ({ v, i, j, sum }) => [T('Линии на графике идут через 4. Если столбец кончается между линиями, берём число посередине.', 'Diagramos linijos eina kas 4. Jei stulpelis baigiasi tarp linijų, imame skaičių per vidurį.'), T(`Значения столбцов: ${v.join(', ')}.`, `Stulpelių reikšmės: ${v.join(', ')}.`), T(`«Насколько больше» это вычитание: ${v[i]} − ${v[j]} = ${v[i] - v[j]}.`, `„Kiek daugiau“ randame atimdami: ${v[i]} − ${v[j]} = ${v[i] - v[j]}.`), T(`«Всего» это сложение: ${v.join(' + ')} = ${sum}.`, `„Iš viso“ randame sudėdami: ${v.join(' + ')} = ${sum}.`)],
      fig: ({ days, v, i, j }) => figBars(days, v, 4, '', [i, j]),
      slip: ({ v, i, j, sum }, q, g) => {
        const hit = slips(q, g, [[0, v[i] + v[j], T('Столбцы сложили, а «насколько больше» находим вычитанием.', 'Stulpeliai sudėti, o „kiek daugiau“ randame atimdami.')], [0, v[i], T('Это высота самого большого столбца. Нужно ещё вычесть маленький.', 'Tai didžiausio stulpelio aukštis. Dar reikia atimti mažąjį.')], [1, v[i] + v[j], T('Сложены только два столбца, а нужно все пять.', 'Sudėti tik du stulpeliai, o reikia visų penkių.')]]);
        const near = [v[i] - v[j], sum].some((r, k) => { const x = value(g[k]); return x !== null && x !== r && Math.abs(x - r) <= 4; });
        return hit.length || !near ? hit : [T('Ответ близкий. Скорее всего, один столбец прочитан неточно: проверь те, что кончаются между линиями.', 'Atsakymas artimas. Greičiausiai vienas stulpelis perskaitytas netiksliai: patikrink tuos, kurie baigiasi tarp linijų.')];
      },
    },
    tikimybe: {
      steps: ({ n }) => [T(`Считаем шарики: ${n[0]}, ${n[1]} и ${n[2]}.`, `Suskaičiuojame rutuliukus: ${n[0]}, ${n[1]} ir ${n[2]}.`), T('Чем больше шариков одного цвета, тем вероятнее вытащить этот цвет.', 'Kuo daugiau vienos spalvos rutuliukų, tuo labiau tikėtina tą spalvą ištraukti.'), T('«Невозможно» (neįmanoma) говорим, только если такого шарика совсем нет. «Точно» (tikrai) говорим, только если других шариков нет.', '„Neįmanoma“ sakome tik tada, kai tokio rutuliuko visai nėra. „Tikrai“ sakome tik tada, kai kitokių rutuliukų nėra.')],
      slip: ({ n }, q, g) => {
        const o = g === null ? '' : text(q.options[g]);
        return o.startsWith('Neįmanoma') ? [T(`Таких шариков мало, всего ${n[2]}, но они есть. Значит, вытащить можно.`, `Tokių rutuliukų mažai, tik ${n[2]}, bet jų yra. Vadinasi, ištraukti galima.`)]
          : o.startsWith('Tikrai') ? [T(`Таких шариков ${n[1]}, поэтому вытащить их можно. Слово «точно» не подходит.`, `Tokių rutuliukų yra ${n[1]}, todėl ištraukti juos galima. Bet yra ir kitokių, todėl „tikrai“ netinka.`)]
            : o.startsWith('Ištraukti') ? [T(`Здесь наоборот: одних шариков ${n[2]}, а других ${n[1]}. Вероятнее те, которых больше.`, `Čia yra atvirkščiai: vienų rutuliukų ${n[2]}, o kitų ${n[1]}. Labiau tikėtina ištraukti tuos, kurių daugiau.`)] : [];
      },
    },
  };
  // From one time to another: to the full hour, by whole hours, then the rest.
  function path(from, to) {
    const at = [from], steps = [];
    while (at[at.length - 1] < to) {
      const x = at[at.length - 1], y = Math.min(to, x % 60 ? x + 60 - x % 60 : x + 60);
      steps.push(y - x);
      at.push(y);
    }
    return { at, steps };
  }

  /* ---------- any subject ---------- */
  const bare = s => clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function slipOf(q, g) { // plain observations that do not depend on the task
    if (q.type === 'input') for (const [i, f] of q.fields.entries()) {
      const v = typeof f.ans === 'number' ? value(g[i]) : null, far = v === null ? 0 : Math.abs(v - f.ans);
      if (far === 1 || far === 10 && f.ans > 30) return [T(`Почти верно: ответ отличается от правильного всего на ${far}. Проверь внимательно последний шаг.`, `Beveik teisingai: atsakymas nuo teisingo skiriasi tik ${far}. Atidžiai patikrink paskutinį žingsnį.`)];
    }
    if (q.type === 'input') return q.fields.some((f, i) => f.kind && typeof f.ans === 'string' && f.kind !== 'time' && clean(g[i]) && clean(g[i]) !== f.ans && bare(g[i]) === bare(f.ans))
      ? [T('Почти верно, но потеряна литовская буква. Проверь: a или ą, e, ė или ę, i или į, u, ū или ų.', 'Beveik teisingai, tik supainiota lietuviška raidė. Patikrink: a ar ą, e, ė ar ę, i ar į, u, ū ar ų.')] : [];
    if (q.type === 'order' || q.type === 'gap') {
      const all = [...q.items, ...(q.extra || [])], spare = g.filter(i => i !== null && i >= q.items.length);
      if (spare.length && q.type === 'order' && !q.partial) return [T(`Лишняя карточка: <span lang="lt">„${all[spare[0]]}“</span>`, `Nereikalinga kortelė: „${all[spare[0]]}“`)];
      const wrong = g.map((x, i) => x !== null && x !== i ? i : -1).filter(i => i >= 0);
      if (q.type === 'order' && wrong.length === 2 && g[wrong[0]] === wrong[1] && g[wrong[1]] === wrong[0]) return [T(`Почти верно: перепутаны местами только карточки ${wrong[0] + 1} и ${wrong[1] + 1}.`, `Beveik teisingai: vietomis sukeistos tik ${wrong[0] + 1} ir ${wrong[1] + 1} kortelės.`)];
    }
    if (q.type === 'checks' && g.length) {
      const extra = g.filter(i => !q.ans.includes(i)).length;
      if (extra && extra < g.length) return [T(`Часть ответа верная: правильно отмечено ${g.length - extra} из ${q.ans.length}.`, `Dalis atsakymo teisinga: teisingai pažymėta ${g.length - extra} iš ${q.ans.length}.`)];
    }
    return [];
  }

  function explain(q, g, right) {
    const e = E[q.id], out = { steps: [], fig: '', slip: [] };
    if (e) { out.steps = e.steps(q.d, q); out.fig = e.fig ? e.fig(q.d, q, g) : ''; }
    else if (q.why) out.steps = [q.why[0]];
    if (g && !right || g === 0 && !right) {
      if (e && e.slip) out.slip = e.slip(q.d, q, g);
      if (!out.slip.length) out.slip = slipOf(q, g);
    }
    return out;
  }
  root.NMPP.explain = explain;
})(typeof window === 'undefined' ? globalThis : window);
