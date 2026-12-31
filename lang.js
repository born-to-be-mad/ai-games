/* Language of the interface: Russian or Lithuanian. The tasks themselves are always in Lithuanian.
   T('по-русски', 'lietuviškai') returns the text for the chosen language. */
(function (root) {
  'use strict';
  const KEY = 'nmpp4.lang', LANGS = ['lt', 'ru'];
  const get = k => { try { return root.localStorage.getItem(k); } catch { return null; } };
  const set = v => { try { root.localStorage.setItem(KEY, v); } catch { /* the choice lasts until the page is closed */ } };

  let lang = root.NMPP_LANG || get(KEY);
  if (!LANGS.includes(lang)) { // first visit: Russian for those who already have a history from before the switch, or a Russian browser
    lang = get('nmpp4.history') || /^ru/i.test(root.navigator?.language || '') ? 'ru' : 'lt';
    if (root.document) set(lang);
  }
  const lt = lang === 'lt';
  const T = (ru, li) => lt ? li : ru;
  T.lang = lang;
  T.locale = lt ? 'lt-LT' : 'ru-RU';
  // The form of a noun after a number: 1 taškas, 2 taškai, 10 taškų.
  T.form = (n, one, few, many) => n % 10 === 1 && n % 100 !== 11 ? one
    : lt ? (n % 10 === 0 || n % 100 > 10 && n % 100 < 20 ? many : few)
      : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many;
  root.NMPP = Object.assign(root.NMPP || {}, { T });

  if (!root.document) return;
  const doc = root.document;
  doc.documentElement.lang = lang;
  if (lt) {
    doc.title = 'Treniruoklis: 4 klasė';
    doc.querySelectorAll('[data-lt]').forEach(x => { x.textContent = x.dataset.lt; });
    doc.querySelector('header nav').setAttribute('aria-label', 'Skyriai');
  }
  doc.querySelectorAll('[data-lang]').forEach(b => {
    b.setAttribute('aria-pressed', b.dataset.lang === lang);
    b.addEventListener('click', () => { if (b.dataset.lang !== lang) { set(b.dataset.lang); location.reload(); } }); // a running test is saved on the way out
  });
})(typeof window === 'undefined' ? globalThis : window);
