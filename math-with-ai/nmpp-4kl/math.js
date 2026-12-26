// Mathematics: 20 original task generators, 30 points.
// Every variant is built from a seed, so the same seed always gives the same test.
(function (root) {
  'use strict';

  function rng(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const r = {
      next,
      int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
      pick: arr => arr[Math.floor(next() * arr.length)],
      shuffle: arr => {
        const out = arr.slice();
        for (let i = out.length - 1; i > 0; i--) {
          const j = Math.floor(next() * (i + 1));
          [out[i], out[j]] = [out[j], out[i]];
        }
        return out;
      },
    };
    return r;
  }

  // Lithuanian agreement: 1 / 21 -> one, 2-9 / 22-29 -> few, 10-20 / 30 -> many
  function form(n, one, few, many) {
    const d = n % 10, h = n % 100;
    if (d === 0 || (h >= 11 && h <= 19)) return many;
    return d === 1 ? one : few;
  }
  const num = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  const frac = (a, b) => `<span class="fr"><span>${a}</span><span>${b}</span></span>`;
  const time = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

  // Shuffles options and reports where the right one landed.
  function choice(r, right, wrong) {
    const options = r.shuffle([right, ...wrong]);
    return { type: 'choice', options, ans: options.indexOf(right) };
  }

  /* ---------- figures ---------- */
  const svg = (w, h, body, label) =>
    `<svg viewBox="0 0 ${w} ${h}" width="${w}" role="img" aria-label="${label}">${body}</svg>`;

  function figClock(min) {
    const c = 100, pt = (deg, len) => {
      const a = (deg - 90) * Math.PI / 180;
      return [(c + len * Math.cos(a)).toFixed(1), (c + len * Math.sin(a)).toFixed(1)];
    };
    let s = `<circle cx="100" cy="100" r="92" class="f-paper f-line" stroke-width="4"/>`;
    for (let i = 0; i < 60; i++) {
      const [x1, y1] = pt(i * 6, i % 5 ? 85 : 80), [x2, y2] = pt(i * 6, 88);
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="f-line" stroke-width="${i % 5 ? 1 : 3}"/>`;
    }
    for (let i = 1; i <= 12; i++) {
      const [x, y] = pt(i * 30, 66);
      s += `<text x="${x}" y="${y}" class="f-text" font-size="17" text-anchor="middle" dominant-baseline="central">${i}</text>`;
    }
    const [hx, hy] = pt((min % 720) / 2, 34), [mx, my] = pt((min % 60) * 6, 53);
    s += `<line x1="100" y1="100" x2="${hx}" y2="${hy}" class="f-line" stroke-width="8" stroke-linecap="round"/>`;
    s += `<line x1="100" y1="100" x2="${mx}" y2="${my}" class="f-accent-line" stroke-width="5" stroke-linecap="round"/>`;
    s += `<circle cx="100" cy="100" r="6" class="f-ink"/>`;
    return svg(200, 200, s, 'Laikrodis su rodyklėmis');
  }

  function figStrip(d, on) {
    const w = Math.floor(440 / d);
    let s = '';
    for (let i = 0; i < d; i++) {
      s += `<rect x="${2 + i * w}" y="2" width="${w}" height="52" class="${i < on ? 'f-accent' : 'f-paper'} f-line" stroke-width="2"/>`;
    }
    return svg(w * d + 4, 56, s, `Juosta iš ${d} lygių dalių, nuspalvintos ${on}`);
  }

  function figGrid(w, h) {
    const u = 30, W = (w + 2) * u, H = (h + 2) * u;
    let s = '';
    for (let x = 0; x <= w + 2; x++) s += `<line x1="${x * u}" y1="0" x2="${x * u}" y2="${H}" class="f-grid"/>`;
    for (let y = 0; y <= h + 2; y++) s += `<line x1="0" y1="${y * u}" x2="${W}" y2="${y * u}" class="f-grid"/>`;
    s += `<rect x="${u}" y="${u}" width="${w * u}" height="${h * u}" class="f-tint f-line" stroke-width="3"/>`;
    return svg(W, H, s, `Stačiakampis ant languoto popieriaus: ${w} langeliai ilgio, ${h} langeliai pločio`);
  }

  function figScales(left, right) {
    const side = (items, cx) => {
      let x = cx - items.reduce((t, i) => t + (i === 'k' ? 34 : 62), 0) / 2 - 1, out = '';
      for (const it of items) {
        if (it === 'k') {
          out += `<rect x="${x + 2}" y="62" width="30" height="30" rx="4" class="f-accent f-line" stroke-width="2"/>`;
          x += 34;
        } else {
          out += `<rect x="${x + 2}" y="56" width="58" height="36" rx="6" class="f-paper f-line" stroke-width="2"/>` +
            `<text x="${x + 31}" y="75" class="f-text" font-size="15" text-anchor="middle" dominant-baseline="central">${it} g</text>`;
          x += 62;
        }
      }
      return out + `<path d="M${cx - 95} 94 h190 l-18 14 h-154 z" class="f-tint f-line" stroke-width="2"/>` +
        `<line x1="${cx}" y1="108" x2="${cx}" y2="126" class="f-line" stroke-width="4"/>`;
    };
    const s = side(left, 110) + side(right, 350) +
      `<line x1="110" y1="126" x2="350" y2="126" class="f-line" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M230 126 l-28 42 h56 z" class="f-ink"/>`;
    return svg(460, 172, s, 'Pusiausviros svarstyklės');
  }

  function figBars(labels, values, step, unit, mark) {
    const top = Math.ceil(Math.max(...values) / step) * step, H = 200, k = H / top, bw = 44, gap = 34, x0 = 44;
    const W = x0 + labels.length * (bw + gap) + 10;
    let s = `<text x="4" y="14" class="f-muted" font-size="13">${unit}</text>`;
    for (let v = 0; v <= top; v += step) {
      const y = 26 + H - v * k;
      s += `<line x1="${x0 - 6}" y1="${y}" x2="${W}" y2="${y}" class="${v ? 'f-grid' : 'f-line'}" stroke-width="${v ? 1 : 2}"/>` +
        `<text x="${x0 - 12}" y="${y}" class="f-text" font-size="13" text-anchor="end" dominant-baseline="central">${v}</text>`;
    }
    labels.forEach((l, i) => {
      const x = x0 + gap / 2 + i * (bw + gap), h = values[i] * k;
      s += `<rect x="${x}" y="${26 + H - h}" width="${bw}" height="${h}" class="${mark && mark.includes(i) ? 'f-sun f-line' : 'f-accent'}"/>` + (mark ? `<text x="${x + bw / 2}" y="${20 + H - h}" class="f-text f-bold" font-size="15" text-anchor="middle">${values[i]}</text>` : '') +
        `<text x="${x + bw / 2}" y="${26 + H + 18}" class="f-text" font-size="13" text-anchor="middle">${l}</text>`;
    });
    return svg(W, H + 54, s, 'Stulpelinė diagrama: ' + labels.map((l, i) => `${l} ${values[i]}`).join(', '));
  }

  function figBalls(groups) {
    let i = 0, s = '';
    for (const [cls, n] of groups) for (let j = 0; j < n; j++, i++) {
      s += `<circle cx="${22 + (i % 8) * 40}" cy="${22 + Math.floor(i / 8) * 40}" r="16" class="${cls} f-line" stroke-width="2"/>`;
    }
    return svg(328, 44 + Math.floor((i - 1) / 8) * 40, s, 'Rutuliukai maišelyje');
  }

  function figBeads(p) {
    const cls = { R: 'f-red', M: 'f-blue', Ž: 'f-green', G: 'f-sun' };
    return svg(p.length * 42 + 60, 56, `<line x1="0" y1="28" x2="${p.length * 42 + 60}" y2="28" class="f-line" stroke-width="2"/>` +
      p.map((c, i) => `<circle cx="${28 + i * 42}" cy="28" r="17" class="${cls[c]} f-line" stroke-width="2"/><text x="${28 + i * 42}" y="29" class="f-text f-bold" font-size="15" text-anchor="middle" dominant-baseline="central">${c}</text>`).join('') +
      `<text x="${p.length * 42 + 30}" y="20" class="f-text" font-size="20">…</text>`, 'Karolių raštas: ' + p.join(' '));
  }
  function figPixels(m, fold) { // fold: draw the middle line and frame the cells that do not match
    const odd = fold ? m.flatMap((w, y) => w.map((x, i) => x !== w[5 - i] ? `<rect x="${3 + i * 20}" y="${3 + y * 20}" width="16" height="16" fill="none" stroke="var(--bad)" stroke-width="4"/>` : '')).join('') +
      '<line x1="61" y1="0" x2="61" y2="102" stroke="var(--sun)" stroke-width="4" stroke-dasharray="7 4"/>' : '';
    return svg(122, 102, m.map((w, y) => w.map((x, i) => `<rect x="${1 + i * 20}" y="${1 + y * 20}" width="20" height="20" class="${x ? 'f-accent' : 'f-paper'}" stroke="var(--line)"/>`).join('')).join('') + odd, 'Languotas piešinys');
  }
  function figStep(w, h, cw, ch) {
    const u = 30, W = (w + 2) * u, H = (h + 2) * u, p = (x, y) => `${(x + 1) * u},${(y + 1) * u}`;
    let s = '';
    for (let x = 0; x <= w + 2; x++) s += `<line x1="${x * u}" y1="0" x2="${x * u}" y2="${H}" class="f-grid"/>`;
    for (let y = 0; y <= h + 2; y++) s += `<line x1="0" y1="${y * u}" x2="${W}" y2="${y * u}" class="f-grid"/>`;
    s += `<polygon points="${[p(0, 0), p(w - cw, 0), p(w - cw, ch), p(w, ch), p(w, h), p(0, h)].join(' ')}" class="f-tint f-line" stroke-width="3"/>`;
    return svg(W, H, s, 'Laiptuota figūra ant languoto popieriaus');
  }
  function figMarks(rows, v, each) {
    return svg(each ? 410 : 360, rows.length * 44 + 4, rows.map((l, i) => {
      const y = 24 + i * 44;
      let s = `<text x="4" y="${y}" class="f-text" font-size="15" dominant-baseline="central">${l}</text><line x1="0" y1="${y + 22}" x2="360" y2="${y + 22}" class="f-grid"/>`;
      for (let k = 0; k < Math.floor(v[i] / 2); k++) s += `<circle cx="${112 + k * 40}" cy="${y}" r="15" class="f-accent"/>`;
      if (each) s += `<text x="355" y="${y}" class="f-text f-bold" font-size="17" dominant-baseline="central">${v[i] * each / 2}</text>`;
      if (v[i] % 2) { const x = 112 + Math.floor(v[i] / 2) * 40; s += `<path d="M${x} ${y - 15} a15 15 0 0 0 0 30 z" class="f-accent"/>`; }
      return s;
    }).join(''), 'Ženklų diagrama: ' + rows.map((l, i) => `${l} ${v[i] / 2} skritulio`).join(', '));
  }
  function figWheel(sec, hit) {
    const pt = (a, l) => [110 + l * Math.cos(a), 116 + l * Math.sin(a)].map(x => x.toFixed(1)).join(' ');
    return svg(220, 226, sec.map((n, i) => {
      const a = i * Math.PI / 4;
      return `<path d="M110 116 L${pt(a, 98)} A98 98 0 0 1 ${pt(a + Math.PI / 4, 98)} Z" class="${String(n) === hit ? 'f-sun' : i % 2 ? 'f-paper' : 'f-tint'} f-line" stroke-width="2"/><text x="${pt(a + Math.PI / 8, 66).replace(' ', '" y="')}" class="${String(n) === hit ? 'f-onsun' : 'f-text'} f-bold f-sec" font-size="22" text-anchor="middle" dominant-baseline="central">${n}</text>`;
    }).join('') + '<path d="M110 26 l-11 -22 h22 z" class="f-ink"/>', 'Ratas iš 8 dalių su skaičiais ' + sec.join(', '));
  }

  /* ---------- column arithmetic ---------- */
  // A row is a list of plain strings and {a: digit} cells the child fills in.
  const pad = (s, w, sign = '') => [sign, ...Array(w - 1 - s.length).fill(''), ...s];
  const cells = (n, w, shift = 0, sign = '') => {
    const d = String(n).split('').map(a => ({ a }));
    return [sign, ...Array(w - 1 - shift - d.length).fill(''), ...d, ...Array(shift).fill('')];
  };
  function column(sign, a, b, res) {
    const w = Math.max(String(a).length, String(res).length) + 1;
    return [pad(String(a), w), pad(String(b), w, sign), 'line', cells(res, w)];
  }

  /* ---------- generators ---------- */
  const NAMES = ['Ugnė', 'Jonas', 'Lėja', 'Matas', 'Austėja', 'Dominykas', 'Kotryna', 'Nojus'];

  const G = [
    /* --- cards, column arithmetic, decimals --- */
    ['korteles', 'S', 1, 'Skaičius iš kortelių', r => {
      const d = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).concat(0), big = r.next() < 0.5;
      const s = d.slice().sort((a, b) => big ? b - a : a - b);
      if (!big) [s[0], s[1]] = [s[1], s[0]];
      return {
        d: { s, big },
        q: `Turi keturias skaitmenų korteles: <b class="nb">${r.shuffle(d).join(', ')}</b>. Panaudok kiekvieną po vieną kartą ir sudėk ${big ? 'didžiausią' : 'mažiausią'} keturženklį skaičių.`,
        type: 'digits', rows: [s.map(x => ({ a: String(x) }))],
        hints: [`Svarbiausias yra tūkstančių skaitmuo. Koks jis turi būti, kad skaičius būtų ${big ? 'didžiausias' : 'mažiausias'}?`, big ? 'Kiekvieną kitą vietą užimk didžiausiu likusiu skaitmeniu.' : 'Skaičius negali prasidėti nuliu.'],
        exp: `${big ? 'Skaitmenis rašome nuo didžiausio iki mažiausio' : 'Pradžioje rašome mažiausią skaitmenį, kuris nėra nulis, tada nulį ir likusius didėjančia tvarka'}: ${num(+s.join(''))}.`,
      };
    }],
    ['sudetis', 'S', 1, 'Sudėtis stulpeliu', r => {
      const a = r.int(1, 4) * 1000 + r.int(1, 5) * 100 + r.int(5, 9) * 10 + r.int(5, 9), b = r.int(1, 4) * 1000 + r.int(1, 3) * 100 + r.int(5, 9) * 10 + r.int(5, 9);
      return {
        d: { a, b },
        q: 'Sudėk stulpeliu. Skaitmenis nutempk pele arba įrašyk klaviatūra.', type: 'digits', rows: column('+', a, b, a + b),
        hints: ['Pradėk nuo vienetų, dešinėje pusėje.', 'Jei gauni 10 ar daugiau, vieną perkelk į kairį stulpelį.'],
        exp: `${num(a)} + ${num(b)} = ${num(a + b)}. Perkeliame ir iš vienetų, ir iš dešimčių.`,
      };
    }],
    ['atimtis', 'S', 1, 'Atimtis stulpeliu', r => {
      const a = r.int(5, 9) * 1000 + r.int(1, 3) * 100 + r.int(0, 3) * 10 + r.int(0, 4), b = r.int(1, 3) * 1000 + r.int(4, 8) * 100 + r.int(4, 8) * 10 + r.int(5, 9);
      return {
        d: { a, b },
        q: 'Atimk stulpeliu. Skaitmenis nutempk pele arba įrašyk klaviatūra.', type: 'digits', rows: column('−', a, b, a - b),
        hints: ['Kai viršuje skaitmuo mažesnis, skolinkis iš kairio stulpelio.', 'Atsakymą pasitikrink sudėtimi.'],
        exp: `${num(a)} − ${num(b)} = ${num(a - b)}. Patikrinimas: ${num(a - b)} + ${num(b)} = ${num(a)}.`,
      };
    }],
    ['daugyba', 'S', 1, 'Daugyba stulpeliu', r => {
      const a = r.int(2, 8) * 10 + r.int(3, 9), c = r.int(2, 4), d = r.int(5, 9), p1 = a * d, p2 = a * c, t = p1 + p2 * 10;
      const w = String(t).length + 1;
      return {
        d: { a, c, e: d, p1, p2, t },
        q: 'Padaugink stulpeliu. Įrašyk ir tarpinius rezultatus.', type: 'digits',
        rows: [pad(String(a), w), pad(String(c * 10 + d), w, '×'), 'line', cells(p1, w), cells(p2, w, 1, '+'), 'line', cells(t, w)],
        hints: [`Pirmiausia ${a} padaugink iš ${d}, paskui iš ${c}.`, 'Antroji eilutė rašoma per vieną vietą kairiau, nes dauginame iš dešimčių.'],
        exp: `${a} × ${d} = ${p1}; ${a} × ${c}0 = ${p2}0; ${p1} + ${p2}0 = ${num(t)}.`,
      };
    }],
    ['dalyba', 'S', 1, 'Dalyba kampu', r => {
      for (;;) {
        const d = r.int(3, 7), q = [r.int(1, 3), r.int(2, 9), r.int(2, 9)], n = (q[0] * 100 + q[1] * 10 + q[2]) * d, s = String(n);
        if (s.length !== 3) continue;
        const p1 = q[0] * d, n2 = (+s[0] - p1) * 10 + +s[1], p2 = q[1] * d, n3 = (n2 - p2) * 10 + +s[2];
        if (n2 < 10 || p2 < 10 || n3 < 10 || n2 - p2 < 1) continue;
        const c = x => String(x).split('').map(a => ({ a })), bar = '|';
        return {
          d: { n, k: d, q: +q.join(''), p1, n2, p2, n3 },
          q: `Padalyk kampu: ${n} : ${d}. Užpildyk visus langelius.`, type: 'digits',
          rows: [['', s[0], s[1], s[2], bar, String(d), '', ''], ['−', ...c(p1), '', '', bar, ...c(+q.join(''))], ['', ...c(n2), ''], ['−', ...c(p2), ''], ['', '', ...c(n3)], ['', '−', ...c(n3)], ['', '', '', '0']],
          hints: [`Kiek kartų ${d} telpa į ${s[0]}? Tai pirmasis atsakymo skaitmuo.`, 'Atėmęs nukelk kitą skaitmenį ir vėl dalyk.'],
          exp: `${n} : ${d} = ${q.join('')}. Patikrinimas: ${q.join('')} × ${d} = ${n}.`,
        };
      }
    }],
    ['zodziais', 'S', 1, 'Skaičius žodžiais', r => {
      const t = r.int(2, 9), h = r.next() < 0.5 ? 0 : r.int(2, 9), te = h && r.next() < 0.5 ? 0 : r.int(2, 9), u = r.int(1, 9), n = t * 1000 + h * 100 + te * 10 + u;
      const o = ['', 'vienas', 'du', 'trys', 'keturi', 'penki', 'šeši', 'septyni', 'aštuoni', 'devyni'];
      const tens = ['', '', 'dvidešimt', 'trisdešimt', 'keturiasdešimt', 'penkiasdešimt', 'šešiasdešimt', 'septyniasdešimt', 'aštuoniasdešimt', 'devyniasdešimt'];
      return {
        d: { t, h, te, u, n },
        q: `Įrašyk skaitmenimis: <b>${[`${o[t]} tūkstančiai`, h ? `${o[h]} šimtai` : '', tens[te], o[u]].filter(Boolean).join(' ')}</b>.`,
        type: 'input', fields: [{ ans: n }],
        hints: ['Skaičius keturženklis: tūkstančiai, šimtai, dešimtys, vienetai.', 'Jei kurio nors skyriaus žodžiuose nėra, jo vietoje rašyk 0.'], exp: `Atsakymas: ${num(n)}.`,
      };
    }],
    ['vidurys', 'S', 1, 'Skaičių tiesė', r => {
      const a = r.int(12, 88) * 100, d = r.int(2, 9) * 50;
      return {
        d: { a, half: d },
        q: `Koks skaičius yra lygiai per vidurį tarp ${num(a)} ir ${num(a + 2 * d)}?`, type: 'input', fields: [{ ans: a + d }],
        hints: ['Kiek vienas skaičius didesnis už kitą?', 'Pusę šio skirtumo pridėk prie mažesnio skaičiaus.'],
        exp: `Skirtumas ${num(2 * d)}, jo pusė ${d}. ${num(a)} + ${d} = ${num(a + d)}.`,
      };
    }],
    ['desimtaines', 'S', 1, 'Paprastosios ir dešimtainės', r => {
      const all = r.shuffle([[1, 2, '0,5'], [1, 4, '0,25'], [3, 4, '0,75'], [1, 10, '0,1'], [1, 5, '0,2']]), t = all.slice(0, 3);
      const options = r.shuffle(all.slice(0, 4).map(x => x[2]));
      return {
        d: { t },
        q: 'Sujunk linija lygius skaičius. Vienas skaičius dešinėje liks be poros.', type: 'match', left: t.map(x => frac(x[0], x[1])), options, ans: t.map(x => options.indexOf(x[2])),
        hints: [`Įsivaizduok vieną eurą: kiek centų yra ${frac(1, 4)} euro?`, `0,5 yra pusė, 0,1 yra viena dešimtoji.`],
        exp: t.map(x => `${frac(x[0], x[1])} = ${x[2]}`).join('; ') + '.',
      };
    }],
    ['centai', 'S', 1, 'Eurai ir centai', r => {
      const [a, b, c] = r.shuffle([2, 3, 4, 5, 6, 7, 8, 9]), right = [`0,0${a} Eur`, `0,${b}0 Eur`, `${c},0${a} Eur`], options = r.shuffle([...right, `${c},${a}0 Eur`]);
      return {
        d: { a, b, c },
        q: 'Sujunk linija lygias pinigų sumas. Viena suma dešinėje liks be poros.', type: 'match', left: [`${a} ct`, `${b}0 ct`, `${c} Eur ${a} ct`], options, ans: right.map(x => options.indexOf(x)),
        hints: ['Po kablelio rašomi du skaitmenys: dešimtys centų ir pavieniai centai.', `Kuo skiriasi ${a} ct ir ${a}0 ct?`],
        exp: `${a} ct = ${right[0]}; ${b}0 ct = ${right[1]}; ${c} Eur ${a} ct = ${right[2]}.`,
      };
    }],
    ['suoliai', 'S', 2, 'Dešimtainių rikiavimas', r => {
      const a = r.int(1, 3), b = r.int(2, 8), items = [`${a},0${b} m`, `${a},${b} m`, `${a},${b}5 m`, `${a},9 m`, `${a + 1},05 m`];
      return {
        d: { a, b },
        q: 'Vaikai šoko į tolį. Nutempk rezultatus į langelius nuo trumpiausio šuolio iki ilgiausio.', type: 'order', items, shuffled: r.shuffle([0, 1, 2, 3, 4]),
        hints: ['Pirmiausia palygink metrus prieš kablelį.', `${a},${b} m yra tiek pat, kiek ${a},${b}0 m.`], exp: `Teisinga eilė: ${items.join('; ')}.`,
      };
    }],
    ['rinkinys', 'S', 2, 'Kainų palyginimas', r => {
      const p = r.int(6, 14) * 5, n = r.int(5, 8), save = r.int(2, 5) * 5, set = n * p - save;
      return {
        d: { p, n, save, set },
        q: `Vienas lipdukas kainuoja ${p} ct. ${n} lipdukų rinkinys kainuoja ${set} ct.`, type: 'input',
        fields: [{ label: `Kiek kainuotų ${n} lipdukai, jei juos pirktum po vieną?`, ans: n * p, unit: 'ct' }, { label: 'Kiek centų sutaupai pirkdamas rinkinį?', ans: save, unit: 'ct' }],
        hints: ['Vieno lipduko kainą padaugink iš jų skaičiaus.', 'Sutaupyta suma yra dviejų kainų skirtumas.'],
        exp: `${n} × ${p} = ${n * p} ct. ${n * p} − ${set} = ${save} ct.`,
      };
    }],
    ['visuma', 'S', 2, 'Visuma pagal dalį', r => {
      const b = r.int(3, 6), p = r.int(12, 34);
      return {
        d: { b, p },
        q: `Kotryna perskaitė ${frac(1, b)} knygos. Tai yra ${p} ${form(p, 'puslapis', 'puslapiai', 'puslapių')}.`, type: 'input',
        fields: [{ label: 'Kiek puslapių yra visoje knygoje?', ans: b * p }, { label: 'Kiek puslapių liko perskaityti?', ans: b * p - p }],
        hints: [`Visą knygą sudaro ${b} tokios pačios dalys.`, 'Iš visų puslapių atimk perskaitytus.'], exp: `${p} × ${b} = ${b * p}. ${b * p} − ${p} = ${b * p - p}.`,
      };
    }],
    ['karoliai', 'M', 1, 'Pasikartojantis raštas', r => {
      const names = { R: 'Raudonas', M: 'Mėlynas', Ž: 'Žalias', G: 'Geltonas' }, k = r.int(3, 5);
      const p = r.shuffle(['R', 'M', 'Ž', 'G']).slice(0, 3); while (p.length < k) p.splice(r.int(1, p.length), 0, p[0]);
      const n = k * r.int(3, 6) + r.int(1, k), a = p[(n - 1) % k], options = r.shuffle(Object.values(names));
      return {
        d: { p, k, n, name: names[a] },
        q: `Karoliai veriami pagal taisyklę: tie patys ${k} karoliukai kartojasi iš eilės. Kokios spalvos bus karoliukas, kurio numeris ${n}?`,
        fig: figBeads([...p, ...p]), type: 'choice', options, ans: options.indexOf(names[a]),
        hints: [`Raštas kartojasi kas ${k} karoliukus.`, `Padalyk ${n} iš ${k} ir pažiūrėk, kokia liekana.`],
        exp: `${n} : ${k} = ${Math.floor(n / k)}${n % k ? ` (liekana ${n % k}), todėl spalva tokia kaip ${n % k}-ojo karoliuko` : ', liekanos nėra, todėl spalva tokia kaip paskutinio rašto karoliuko'}: ${names[a].toLowerCase()}.`,
      };
    }],
    ['lygtis', 'M', 1, 'Lygtis pagal tekstą', r => {
      const k = r.int(3, 8), x = r.int(4, 9), t = k * x;
      return {
        d: { k, x, t },
        q: `Keli draugai pasiėmė po ${k} slyvas. Iš viso jie paėmė ${t} ${form(t, 'slyvą', 'slyvas', 'slyvų')}. Draugų skaičius pažymėtas raide <i>x</i>. Kuri lygtis tinka?`,
        ...choice(r, `x × ${k} = ${t}`, [`x + ${k} = ${t}`, `x : ${k} = ${t}`, `x − ${k} = ${t}`]),
        hints: ['Kiekvienas draugas paėmė po tiek pat.', 'Kokiu veiksmu randame, kiek slyvų paėmė visi kartu?'], exp: `x draugų po ${k} slyvas: x × ${k} = ${t}. Draugų yra ${x}.`,
      };
    }],
    ['greitis', 'M', 2, 'Greitis ir atstumas', r => {
      const v = r.int(10, 18) * 5, t = r.int(2, 4), t2 = r.int(5, 7), s = v * t;
      return {
        d: { v, t, t2, s },
        q: `Traukinys per ${t} valandas nuvažiavo ${s} ${form(s, 'kilometrą', 'kilometrus', 'kilometrų')}.`, type: 'input',
        fields: [{ label: 'Kokiu vidutiniu greičiu važiavo traukinys?', ans: v, unit: 'km/h' }, { label: `Kiek kilometrų jis tokiu greičiu nuvažiuotų per ${t2} valandas?`, ans: v * t2, unit: 'km' }],
        hints: ['Greitis rodo, kiek kilometrų nuvažiuojama per vieną valandą.', 'Atstumas = greitis × laikas.'], exp: `${s} : ${t} = ${v} km/h. ${v} × ${t2} = ${v * t2} km.`,
      };
    }],
    ['sprendimas', 'M', 2, 'Sprendimo žingsniai', r => {
      const n = r.int(4, 7), k = r.int(16, 28), out = r.int(29, 48), t = n * k;
      const items = [`${n} × ${k} = ${t}`, `${t} − ${out} = ${t - out}`, `${k} + ${n} = ${k + n}`, `${t} + ${out} = ${t + out}`, `${out} − ${k} = ${out - k}`];
      return {
        d: { n, k, out, t },
        q: `Bibliotekos kampelyje yra ${n} lentynos, kiekvienoje po ${k} ${form(k, 'knygą', 'knygas', 'knygų')}. Mokiniai pasiėmė ${out} ${form(out, 'knygą', 'knygas', 'knygų')}. Kiek knygų liko? Nutempk du reikalingus veiksmus iš eilės.`,
        type: 'order', items: items.slice(0, 2), extra: items.slice(2), partial: true, shuffled: r.shuffle([0, 1, 2, 3, 4]),
        hints: ['Pirmiausia sužinok, kiek knygų buvo iš viso.', 'Kai knygas pasiima, jų lieka mažiau.'], exp: `1) ${items[0]}; 2) ${items[1]}. Liko ${t - out}.`,
      };
    }],
    ['trukme', 'G', 1, 'Trukmė', r => {
      const s = r.int(16, 18) * 60 + r.int(7, 11) * 5, d = r.int(14, 25) * 5;
      return {
        d: { s, len: d },
        q: `Spektaklis prasidėjo ${time(s)}, o baigėsi ${time(s + d)}. Kiek minučių jis truko?`, type: 'input', fields: [{ ans: d, unit: 'min.' }],
        hints: ['Suskaičiuok, kiek minučių liko iki kitos pilnos valandos.', 'Vienoje valandoje yra 60 minučių.'],
        exp: `Nuo ${time(s)} iki ${time(s + d)} praėjo ${Math.floor(d / 60)} val. ${d % 60} min., tai yra ${d} min.`,
      };
    }],
    ['simetrija', 'G', 1, 'Simetrija', r => {
      const sym = () => Array.from({ length: 5 }, () => { const h = [0, 0, 0].map(() => r.int(0, 1)); return [...h, ...h.slice().reverse()]; });
      const isSym = m => m.every(w => w.every((x, i) => x === w[5 - i])) || m.every((w, i) => w.every((x, j) => x === m[4 - i][j]));
      const full = m => m.flat().filter(Boolean).length > 9;
      const get = ok => { for (;;) { const m = sym(); if (!ok) for (let i = 0; i < 3; i++) { const y = r.int(0, 4), x = r.int(0, 5); m[y][x] = 1 - m[y][x]; } if (full(m) && isSym(m) === ok) return m; } };
      const pics = [get(true), get(false), get(false), get(false)], o = r.shuffle([0, 1, 2, 3]);
      return {
        d: { pics, o },
        q: 'Kurį piešinį galima perlenkti per vidurį taip, kad abi pusės sutaptų?', type: 'choice', pics: true,
        options: o.map((k, i) => `<b>${'ABCD'[i]}</b> ${figPixels(pics[k])}`), ans: o.indexOf(0),
        hints: ['Įsivaizduok liniją per piešinio vidurį iš viršaus į apačią.', 'Lygink kiekvieną eilutę: kairė pusė turi būti lyg veidrodyje.'], exp: `Tinka piešinys ${'ABCD'[o.indexOf(0)]}: jo kairė ir dešinė pusės vienodos kaip veidrodyje.`,
      };
    }],
    ['laiptai', 'G', 2, 'Sudėtinė figūra', r => {
      const w = r.int(6, 9), h = r.int(4, 6), cw = r.int(2, w - 3), ch = r.int(1, h - 2);
      return {
        d: { w, h, cw, ch },
        q: 'Vieno langelio kraštinė yra 1 cm. Apskaičiuok nupieštos figūros perimetrą ir plotą.', fig: figStep(w, h, cw, ch), type: 'input',
        fields: [{ label: 'Perimetras', ans: 2 * (w + h), unit: 'cm' }, { label: 'Plotas', ans: w * h - cw * ch, unit: 'cm²' }],
        hints: ['Perimetrui apeik figūrą aplink ir suskaičiuok visas kraštines.', 'Plotui suskaidyk figūrą į du stačiakampius.'],
        exp: `Perimetras: ${2 * (w + h)} cm. Plotas: ${w} × ${h} − ${cw} × ${ch} = ${w * h - cw * ch} cm².`,
      };
    }],
    ['zenklai', 'D', 2, 'Ženklų diagrama', r => {
      const k = r.pick([4, 10, 20]), v = r.shuffle([3, 4, 5, 7, 8, 9, 11]).slice(0, 4), when = ['ryte', 'per pietus', 'popiet', 'vakare'];
      const i = v.indexOf(Math.max(...v)), j = v.indexOf(Math.min(...v)), o = r.pick([0, 1, 2, 3].filter(x => v[x] % 2));
      return {
        d: { k, v, when, i, j, o },
        q: `Vaikai skaičiavo per tiltą važiuojančius dviračius. Vienas skritulys reiškia ${k} ${form(k, 'dviratį', 'dviračius', 'dviračių')}.`, fig: figMarks(when, v), type: 'input',
        fields: [{ label: `Kiek dviračių pravažiavo ${when[o]}?`, ans: v[o] * k / 2 }, { label: `Kiek daugiau dviračių pravažiavo ${when[i]} negu ${when[j]}?`, ans: (v[i] - v[j]) * k / 2 }],
        hints: [`Pusė skritulio reiškia ${k / 2}.`, 'Suskaičiuok abi eilutes ir atimk.'],
        exp: `${when[o]}: ${v[o] * k / 2}. ${v[i] * k / 2} − ${v[j] * k / 2} = ${(v[i] - v[j]) * k / 2}.`,
      };
    }],
    ['ratas', 'D', 1, 'Sukamas ratas', r => {
      const n = r.pick([[4, 2, 1, 1], [3, 2, 2, 1], [5, 1, 1, 1]]), v = r.shuffle([1, 2, 3, 4]), much = r.next() < 0.5 || n[2] === n[3];
      const sec = r.shuffle(n.flatMap((c, i) => Array(c).fill(v[i]))), options = ['1', '2', '3', '4'], a = String(much ? v[0] : v[3]);
      return {
        d: { sec, a, much },
        q: `Ratas padalytas į 8 lygias dalis. Jis sukamas daug kartų. Kuris skaičius turėtų iškristi ${much ? 'dažniausiai' : 'rečiausiai'}?`, fig: figWheel(sec), type: 'choice', options, ans: options.indexOf(a),
        hints: ['Suskaičiuok, kiek dalių užima kiekvienas skaičius.', `Kuo ${much ? 'daugiau' : 'mažiau'} dalių, tuo ${much ? 'dažniau' : 'rečiau'} skaičius iškrinta.`],
        exp: `Skaičius ${a} užima ${much ? n[0] : n[3]} iš 8 dalių, tai yra ${much ? 'daugiausia' : 'mažiausia'}.`,
      };
    }],
    ['lyginimas', 'S', 1, 'Skaičių lyginimas', r => {
      const t = r.int(2, 8), h = r.int(1, 7), d = r.int(1, 7), u = r.int(1, 8);
      const n = t * 1000 + h * 100 + d * 10 + u;
      const right = `${num(n)} &lt; ${num(n + 100)}`;
      const c = choice(r, right, [
        `${num(n)} &gt; ${num(n + 10)}`,
        `${num(t * 1000 + 90 + u)} &gt; ${num(t * 1000 + 100)}`,
        `${num(n + 1)} &lt; ${num(n)}`,
      ]);
      return {
        d: { n },
        q: 'Kuri nelygybė teisinga?', ...c,
        hints: ['Lygink nuo kairės: pirmiausia tūkstančius, paskui šimtus, dešimtis ir vienetus.',
          'Ženklo smailuma rodo į mažesnį skaičių.'],
        exp: `Tūkstančiai vienodi, o šimtų antrame skaičiuje daugiau, todėl ${right}.`,
      };
    }],
    ['rikiavimas', 'S', 2, 'Skaičių rikiavimas', r => {
      const [a, b, c] = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).sort((x, y) => x - y);
      const vals = [a * 1000 + b * 10 + c, a * 1000 + b * 100 + c, a * 1000 + c * 100 + b, b * 1000 + a * 10 + c, b * 1000 + a * 100]
        .sort((x, y) => x - y);
      const up = r.next() < 0.5, order = up ? vals : vals.slice().reverse();
      return {
        d: { order, up },
        q: `Nutempk skaičius į langelius nuo ${up ? 'mažiausio iki didžiausio' : 'didžiausio iki mažiausio'}.`,
        type: 'order', items: order.map(num), shuffled: r.shuffle([0, 1, 2, 3, 4]),
        hints: ['Pirmiausia žiūrėk į tūkstančius.', 'Jei tūkstančiai vienodi, lygink šimtus, tada dešimtis.'],
        exp: `Teisinga eilė: ${order.map(num).join(', ')}.`,
      };
    }],
    ['liekana', 'S', 2, 'Dalyba su liekana', r => {
      const k = r.int(6, 9), q = r.int(5, 9), rest = r.int(1, k - 1), n = k * q + rest;
      const bus = r.next() < 0.5;
      return {
        d: { k, q, rest, n, bus },
        q: bus
          ? `Į ekskursiją vyksta ${n} ${form(n, 'vaikas', 'vaikai', 'vaikų')}. Viename mikroautobuse yra ${k} vietos vaikams.`
          : `Ūkininkė surinko ${n} ${form(n, 'kiaušinį', 'kiaušinius', 'kiaušinių')}. Į vieną dėkliuką telpa ${k} kiaušiniai.`,
        type: 'input',
        fields: bus
          ? [{ label: 'Kiek mikroautobusų bus visiškai pilni?', ans: q }, { label: 'Kiek mažiausiai mikroautobusų reikia, kad tilptų visi vaikai?', ans: q + 1 }]
          : [{ label: 'Kiek dėkliukų bus visiškai pilni?', ans: q }, { label: 'Kiek mažiausiai dėkliukų reikia, kad tilptų visi kiaušiniai?', ans: q + 1 }],
        hints: [`Dalyk ${n} iš ${k}. Ar dalijasi be liekanos?`, `${k} × ${q} = ${k * q}. Kas lieka ir kur tai padėti?`],
        exp: `${n} : ${k} = ${q} (liekana ${rest}). Pilni bus ${q}. Likusiems ${rest} reikia dar vieno, todėl iš viso ${q + 1}.`,
      };
    }],
    ['trupmena', 'S', 2, 'Skaičiaus dalis', r => {
      const [a, b] = r.pick([[3, 4], [2, 3], [1, 4], [1, 3]]), d = 12, need = d / b * a;
      const on = r.int(1, need - 1), m = b * r.int(5, 12);
      return {
        d: { a, b, on, need, m },
        q: `Juosta padalyta į ${d} lygių dalių. Dalis jos jau nuspalvinta.`, fig: figStrip(d, on), type: 'input',
        fields: [
          { label: `Kiek dalių dar reikia nuspalvinti, kad būtų nuspalvinta ${frac(a, b)} juostos?`, ans: need - on },
          { label: `Kiek yra ${frac(a, b)} skaičiaus ${m}?`, ans: m / b * a }],
        hints: [`Kad rastum ${frac(1, b)}, padalyk iš ${b}.`, a > 1 ? `Radęs ${frac(1, b)}, padaugink iš ${a}.` : 'Nepamiršk atimti jau nuspalvintų dalių.'],
        exp: `${frac(a, b)} juostos yra ${need} dalys, nuspalvinta ${on}, trūksta ${need} − ${on} = ${need - on}. ` +
          `${frac(a, b)} skaičiaus ${m}: ${m} : ${b}${a > 1 ? ` × ${a}` : ''} = ${m / b * a}.`,
      };
    }],
    ['veiksmai', 'S', 2, 'Veiksmų tvarka', r => {
      const b = r.int(4, 9), c = r.int(4, 9), A = b * c + r.int(8, 30), d = r.int(4, 9), e = r.int(3, 8), f = r.int(3, 6);
      return {
        d: { A, b, c, d, e, f },
        q: 'Apskaičiuok reiškinių reikšmes.', type: 'input',
        fields: [{ label: `<b class="nb">${A} − ${b} × ${c} =</b>`, ans: A - b * c }, { label: `<b class="nb">(${d} + ${e}) × ${f} =</b>`, ans: (d + e) * f }],
        hints: ['Pirmiausia atliekami veiksmai skliaustuose.', 'Kai skliaustų nėra, daugyba atliekama anksčiau už atimtį.'],
        exp: `${A} − ${b * c} = ${A - b * c}; ${d + e} × ${f} = ${(d + e) * f}.`,
      };
    }],
    ['seka', 'M', 1, 'Skaičių seka', r => {
      const kind = r.int(0, 2), s = [r.int(3, 9)];
      let rule;
      if (kind === 0) { const k = r.int(6, 12); for (let i = 0; i < 4; i++) s.push(s[i] + k); rule = `kiekvienas skaičius ${k} didesnis už ankstesnį`; }
      else if (kind === 1) { for (let i = 0; i < 4; i++) s.push(s[i] * 2); rule = 'kiekvienas skaičius dvigubai didesnis už ankstesnį'; }
      else { const k = r.int(2, 5); for (let i = 0; i < 4; i++) s.push(s[i] + k + i); rule = `pridedama vis vienu daugiau: +${k}, +${k + 1}, +${k + 2}, +${k + 3}`; }
      return {
        d: { s, kind },
        q: `Skaičiai surašyti pagal taisyklę. Koks skaičius turi būti vietoj klaustuko?<br><b class="nb">${s.slice(0, 4).join(', ')}, ?</b>`,
        type: 'input', fields: [{ ans: s[4] }],
        hints: ['Palygink kiekvienus du gretimus skaičius.', 'Ar pridedama vis tiek pat, vis daugiau, o gal skaičius dvigubėja?'],
        exp: `Taisyklė: ${rule}. Vietoj klaustuko – ${s[4]}.`,
      };
    }],
    ['nezinomasis', 'M', 1, 'Nežinomas skaičius', r => {
      const kind = r.int(0, 3), a = r.int(4, 9), b = r.int(12, 19), p = r.int(120, 480), q = r.int(110, 390), box = '<span class="box"></span>';
      const [eq, ans, how, h] = [
        [`${box} − ${p} = ${q}`, p + q, `${q} + ${p} = ${p + q}`, 'Nuo nežinomo skaičiaus atėmė. Kokiu veiksmu grįšime atgal?'],
        [`${p + q} − ${box} = ${q}`, p, `${p + q} − ${q} = ${p}`, 'Kiek reikia atimti iš didžiausio skaičiaus, kad liktų mažesnis?'],
        [`${box} : ${a} = ${b}`, a * b, `${b} × ${a} = ${a * b}`, 'Nežinomą skaičių padalijo. Kokiu veiksmu grįšime atgal?'],
        [`${a} × ${box} = ${a * b}`, b, `${a * b} : ${a} = ${b}`, 'Žinomas atsakymas ir vienas dauginamasis. Kaip rasti kitą?'],
      ][kind];
      return {
        d: { kind, a, b, p, q },
        q: `Kokį skaičių reikia įrašyti į langelį, kad lygybė būtų teisinga?<br><b class="nb">${eq}</b>`,
        type: 'input', fields: [{ ans }], hints: [h, 'Radęs skaičių, įrašyk jį į lygybę ir patikrink.'], exp: `${how}.`,
      };
    }],
    ['masina', 'M', 2, 'Skaičių mašina', r => {
      const k = r.int(3, 8), b = r.int(4, 15), x = r.int(5, 9);
      let y = r.int(4, 12); if (y === x) y += 1;
      return {
        d: { k, b, x, y },
        q: `Skaičių mašina įdėtą skaičių padaugina iš ${k}, o paskui prideda ${b}.`, type: 'input',
        fields: [{ label: `Įdėjo ${x}. Koks skaičius iškrito?`, ans: x * k + b }, { label: `Iškrito ${y * k + b}. Koks skaičius buvo įdėtas?`, ans: y }],
        hints: ['Pirmam klausimui atlik veiksmus iš eilės.', `Antram klausimui eik atgal: pirmiausia atimk ${b}, paskui dalyk iš ${k}.`],
        exp: `${x} × ${k} + ${b} = ${x * k + b}. Atgal: (${y * k + b} − ${b}) : ${k} = ${y * k} : ${k} = ${y}.`,
      };
    }],
    ['svarstykles', 'M', 2, 'Svarstyklės', r => {
      const w = r.int(5, 15) * 10;
      if (r.next() < 0.5) {
        const n = r.int(2, 4), g = r.int(1, 3) * 50, total = n * w + g;
        return {
          d: { n, g, total, w },
          q: 'Svarstyklės pusiausviros. Visi kubeliai vienodi. Kiek gramų sveria vienas kubelis?',
          fig: figScales([...Array(n).fill('k'), g], [total]), type: 'input', fields: [{ ans: w, unit: 'g' }],
          hints: ['Nuimk svarelį iš kairės ir tiek pat gramų iš dešinės: svarstyklės liks pusiausviros.', `Kiek sveria visi ${n} kubeliai kartu?`],
          exp: `${total} − ${g} = ${total - g} g sveria ${n} kubeliai. ${total - g} : ${n} = ${w} g.`,
        };
      }
      const l = r.int(3, 5), m = r.int(1, l - 2), g = (l - m) * w;
      return {
        d: { l, m, g, w },
        q: 'Svarstyklės pusiausviros. Visi kubeliai vienodi. Kiek gramų sveria vienas kubelis?',
        fig: figScales(Array(l).fill('k'), [...Array(m).fill('k'), g]), type: 'input', fields: [{ ans: w, unit: 'g' }],
        hints: ['Nuo abiejų pusių nuimk po tiek pat kubelių: svarstyklės liks pusiausviros.', `Kairėje liks ${l - m} kubeliai, dešinėje – tik svarelis.`],
        exp: `Nuėmus po ${m} kub., ${l - m} kubeliai sveria ${g} g. ${g} : ${l - m} = ${w} g.`,
      };
    }],
    ['laikrodis', 'G', 1, 'Laikas', r => {
      const s = r.int(13, 17) * 60 + r.int(5, 11) * 5, d = 60 + r.int(6, 10) * 5, e = s + d;
      const what = r.pick(['Šachmatų būrelis', 'Futbolo treniruotė', 'Dailės pamoka', 'Choro repeticija']);
      return {
        d: { s, m: d - 60 },
        q: `Laikrodis rodo, kada po pietų prasideda užsiėmimas: ${what.toLowerCase()}. Trukmė – 1 val. ${d - 60} min. Kada užsiėmimas baigiasi? Rašyk taip: 18:05.`,
        fig: figClock(s), type: 'input', fields: [{ ans: time(e), kind: 'time' }],
        hints: [`Trumpoji rodyklė rodo valandas, ilgoji – minutes. Po pietų prie valandos pridėk 12.`, 'Pridėk 1 valandą, tada minutes. 60 minučių yra dar viena valanda.'],
        exp: `Prasideda ${time(s)}. Po valandos – ${time(s + 60)}, dar po ${d - 60} min. – ${time(e)}.`,
      };
    }],
    ['matai', 'G', 1, 'Matavimo vienetai', r => {
      const k = r.int(2, 8), m = r.int(2, 9) * 10, kg = r.int(2, 6), g = r.int(2, 8) * 100, v = r.int(1, 3), mn = r.int(2, 5) * 5 + 5;
      const right = [`${num(k * 1000 + m)} m`, `${num(kg * 1000 + g)} g`, `${v * 60 + mn} min.`];
      const options = r.shuffle([...right, `${num(k * 100 + m)} m`, `${num(kg * 1000 + g / 10)} g`, `${v * 100 + mn} min.`]);
      return {
        d: { k, m, kg, g, v, mn },
        q: 'Sujunk linija lygius dydžius. Trys dydžiai dešinėje liks be poros.', type: 'match',
        left: [`${k} km ${m} m`, `${kg} kg ${g} g`, `${v} val. ${mn} min.`], options, ans: right.map(x => options.indexOf(x)),
        hints: ['1 km = 1000 m, 1 kg = 1000 g.', 'Valandoje yra 60 minučių, ne 100.'],
        exp: `${k} km ${m} m = ${right[0]}; ${kg} kg ${g} g = ${right[1]}; ${v} val. ${mn} min. = ${right[2]}`,
      };
    }],
    ['plotas', 'G', 2, 'Perimetras ir plotas', r => {
      const w = r.int(6, 9), h = r.int(3, 5);
      return {
        d: { w, h },
        q: 'Vieno langelio kraštinė yra 1 cm. Apskaičiuok nupiešto stačiakampio perimetrą ir plotą.', fig: figGrid(w, h), type: 'input',
        fields: [{ label: 'Perimetras', ans: 2 * (w + h), unit: 'cm' }, { label: 'Plotas', ans: w * h, unit: 'cm²' }],
        hints: ['Perimetras – visų keturių kraštinių ilgių suma.', 'Plotas – kiek langelių telpa figūros viduje: ilgį padaugink iš pločio.'],
        exp: `Perimetras: ${w} + ${h} + ${w} + ${h} = ${2 * (w + h)} cm. Plotas: ${w} × ${h} = ${w * h} cm².`,
      };
    }],
    ['viela', 'G', 2, 'Figūrų perimetras', r => {
      const s = r.int(6, 14), d = r.int(2, 4), a = s + d, b = s - d;
      if (r.next() < 0.5) return {
        d: { a, b, s, square: true },
        q: `Iš vielos sulenktas stačiakampis: ilgis ${a} cm, plotis ${b} cm. Viela ištiesinta ir iš jos visos sulenktas kvadratas. Koks kvadrato kraštinės ilgis?`,
        type: 'input', fields: [{ ans: s, unit: 'cm' }],
        hints: ['Vielos ilgis nesikeičia. Koks stačiakampio perimetras?', 'Kvadrato visos keturios kraštinės lygios.'],
        exp: `Vielos ilgis: 2 × (${a} + ${b}) = ${4 * s} cm. Kvadrato kraštinė: ${4 * s} : 4 = ${s} cm.`,
      };
      return {
        d: { a, b, s },
        q: `Stačiakampio daržo perimetras yra ${4 * s} m, o ilgis – ${a} m. Koks daržo plotas?`,
        type: 'input', fields: [{ ans: a * b, unit: 'm²' }],
        hints: ['Ilgis ir plotis kartu sudaro pusę perimetro.', 'Radęs plotį, padaugink jį iš ilgio.'],
        exp: `Pusė perimetro: ${2 * s} m. Plotis: ${2 * s} − ${a} = ${b} m. Plotas: ${a} × ${b} = ${a * b} m².`,
      };
    }],
    ['diagrama', 'D', 2, 'Stulpelinė diagrama', r => {
      const days = ['pirmad.', 'antrad.', 'trečiad.', 'ketvirtad.', 'penktad.'];
      const acc = ['pirmadienį', 'antradienį', 'trečiadienį', 'ketvirtadienį', 'penktadienį'];
      const v = r.shuffle([4, 6, 8, 10, 12, 14, 16, 18]).slice(0, 5);
      const i = v.indexOf(Math.max(...v)), j = v.indexOf(Math.min(...v)), sum = v.reduce((a, b) => a + b, 0);
      const [t, u, q1, q2] = r.pick([
        ['Diagrama rodo, kiek knygų vaikai paėmė iš bibliotekos.', 'Knygos', 'knygų paimta', 'knygų paimta'],
        ['Diagrama rodo, kiek porcijų ledų pardavė kioskas.', 'Porcijos', 'porcijų parduota', 'porcijų parduota'],
      ]);
      return {
        d: { days, v, i, j, sum },
        q: t, fig: figBars(days, v, 4, u), type: 'input',
        fields: [{ label: `Kiek daugiau ${q1} ${acc[i]} negu ${acc[j]}?`, ans: v[i] - v[j] }, { label: `Kiek ${q2} per visas penkias dienas?`, ans: sum }],
        hints: ['Jei stulpelis baigiasi tarp dviejų linijų, skaičius yra per vidurį tarp jų.', '„Kiek daugiau“ randame atimdami, „kiek iš viso“ – sudėdami.'],
        exp: `${v[i]} − ${v[j]} = ${v[i] - v[j]}. Iš viso: ${v.join(' + ')} = ${sum}.`,
      };
    }],
    ['tikimybe', 'D', 1, 'Tikimybė', r => {
      const cols = r.shuffle([
        { cls: 'f-red', n: ['raudonas', 'raudoni'], a: 'raudoną' },
        { cls: 'f-blue', n: ['mėlynas', 'mėlyni'], a: 'mėlyną' },
        { cls: 'f-green', n: ['žalias', 'žali'], a: 'žalią' }]);
      const n = [r.int(6, 9), r.int(3, 4), r.int(1, 2)], [x, y, z] = cols;
      const t = (c, k) => `${k} ${k === 1 ? c.n[0] : c.n[1]}`;
      const shown = r.shuffle([0, 1, 2]);
      return {
        d: { n, cls: cols.map(c => c.cls) },
        q: `Maišelyje yra rutuliukų: ${shown.map(i => t(cols[i], n[i])).join(', ').replace(/, ([^,]*)$/, ' ir $1')}. Nežiūrint ištraukiamas vienas rutuliukas. Kuris teiginys teisingas?`,
        fig: figBalls(shown.map(i => [cols[i].cls, n[i]])),
        ...choice(r, `Labiausiai tikėtina ištraukti ${x.a}.`, [`Neįmanoma ištraukti ${z.a}.`, `Tikrai bus ištrauktas ne ${y.n[0]}.`, `Ištraukti ${z.a} labiau tikėtina negu ${y.a}.`]),
        hints: ['Kurios spalvos rutuliukų daugiausia?', '„Neįmanoma“ sakome tik tada, kai tokio rutuliuko maišelyje visai nėra.'],
        exp: `Daugiausia yra ${x.n[0] === 'žalias' ? 'žalių' : x.n[0] === 'mėlynas' ? 'mėlynų' : 'raudonų'} rutuliukų (${n[0]}), todėl tokį ištraukti labiausiai tikėtina. Kitų spalvų rutuliukų taip pat yra.`,
      };
    }],
  ];

  // 20 places in the test. Where a place lists several tasks, variants take turns.
  const SLOTS = [['korteles'], ['sudetis', 'atimtis'], ['daugyba', 'dalyba'], ['zodziais', 'vidurys', 'lyginimas'], ['desimtaines', 'centai'],
    ['rikiavimas', 'suoliai'], ['rinkinys'], ['liekana'], ['trupmena', 'visuma'], ['veiksmai'],
    ['seka', 'karoliai'], ['nezinomasis', 'lygtis'], ['masina', 'greitis'], ['svarstykles', 'sprendimas'],
    ['laikrodis', 'trukme'], ['matai', 'simetrija'], ['plotas', 'laiptai'], ['viela'], ['diagrama', 'zenklai'], ['tikimybe', 'ratas']];
  const BY_ID = Object.fromEntries(G.map(g => [g[0], g]));
  // One task of a given kind, for practice after a mistake.
  function mathTask(id, seed) {
    const [, area, pts, topic, make] = BY_ID[id];
    return { id, area, pts, topic, ...make(rng(seed)) };
  }

  function buildMath(seed) {
    return SLOTS.map((ids, i) => {
      const r = rng(seed * 7919 + i * 104729 + 17);
      const [id, area, pts, topic, make] = BY_ID[seed < 1000 ? ids[(seed + i) % ids.length] : r.pick(ids)];
      return { id, area, pts, topic, ...make(r) };
    });
  }

  root.NMPP = Object.assign(root.NMPP || {}, {
    rng, buildMath, mathTask, mathKinds: G.map(g => g[0]), draw: { svg, num, frac, time, figBars, figPixels, figMarks, figWheel, figScales },
  });
})(typeof window === 'undefined' ? globalThis : window);
