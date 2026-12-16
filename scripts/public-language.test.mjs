import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = name => readFileSync('public/cormyr/' + name, 'utf8');
const settle = () => new Promise(resolve => setTimeout(resolve, 0));

function boot(initialLocale, {url = 'https://example.test/cormyr/index.html', cookie = '', languages = ['pt-BR']} = {}) {
  const dom = new JSDOM(read('index.html'), {
    url,
    runScripts: 'outside-only',
  });
  const w = dom.window;
  Object.defineProperty(w.navigator, 'languages', {value: languages, configurable: true});
  if (cookie) w.document.cookie = cookie;
  if (initialLocale) w.localStorage.setItem('cormyr-locale', initialLocale);
  w.matchMedia = () => ({ matches: false });
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.scrollTo = () => {};
  w.fetch = async url => {
    if (String(url).startsWith('/api/public/translations?locale=en')) {
      return { ok: true, json: async () => ({
        translations: {'region:Crownlands:description':'The Crownlands of Cormyr.'},
      }) };
    }
    return { ok:true, json:async () => ({houses:[],playerHouses:[]}) };
  };
  w.eval(read('language.js'));
  w.eval(read('data.js'));
  w.eval(read('app.js'));
  return dom;
}

test('public flags appear in the archive header and share locale with player area', async () => {
  const dom = boot('en');
  try {
    await settle();
    const d=dom.window.document;
    const controls=d.querySelectorAll('#public-language-switcher button[data-locale]');
    assert.equal(controls.length, 4);
    assert.deepEqual([...controls].map(b=>b.dataset.locale), ['pt','en','es','de']);
    assert.equal(d.documentElement.lang, 'en');
    assert.equal(d.querySelector('[data-view="reino"]').textContent, 'The Kingdom');
    assert.equal(d.querySelector('#public-language-switcher button[data-locale="en"]').getAttribute('aria-pressed'), 'true');
    assert.equal(d.querySelector('#region-content .region-description').textContent, 'The Crownlands of Cormyr.');
    d.querySelector('#public-language-switcher button[data-locale="es"]').click();
    await settle();
    assert.equal(d.documentElement.lang, 'es');
    assert.equal(writtenLocale(dom), 'es');
    assert.equal(d.querySelector('[data-view="reino"]').textContent, 'El Reino');
    d.querySelector('#public-language-switcher button[data-locale="pt"]').click();
    await settle();
    assert.equal(d.documentElement.lang, 'pt-BR');
    assert.equal(d.querySelector('[data-view="reino"]').textContent, 'O Reino');
    assert.notEqual(d.querySelector('#region-content .region-description').textContent, 'The Crownlands of Cormyr.');
  } finally { dom.window.close(); }
});

function writtenLocale(dom) { return dom.window.localStorage.getItem('cormyr-locale'); }

test('newly rendered public region views keep interface locale', async () => {
  const dom=boot('de');
  try {
    const d=dom.window.document;
    const select=d.getElementById('region-select');
    select.value='Horselands';
    select.dispatchEvent(new dom.window.Event('change'));
    await settle();
    assert.equal(d.querySelector('[data-view="reino"]').textContent, 'Das Königreich');
    assert.equal(d.documentElement.lang,'de');
    assert.ok(d.querySelector('#region-content .region-description').textContent.length>0);
  } finally { dom.window.close(); }
});

const cookieLocale = dom => /(?:^|;\s*)cormyr-locale=([a-z]+)/.exec(dom.window.document.cookie)?.[1];

test('?lang= in the address wins over saved choices and is remembered', async () => {
  const dom = boot('de', {url: 'https://example.test/cormyr/index.html?lang=es#nobreza', cookie: 'cormyr-locale=en; Path=/'});
  try {
    await settle();
    const d = dom.window.document;
    assert.equal(d.documentElement.lang, 'es');
    assert.equal(d.querySelector('[data-view="reino"]').textContent, 'El Reino');
    assert.equal(cookieLocale(dom), 'es');
    assert.equal(writtenLocale(dom), 'es');
  } finally { dom.window.close(); }
});

test('the cookie set by the player area chooses the language when the URL has none', async () => {
  const dom = boot(undefined, {cookie: 'cormyr-locale=de; Path=/', languages: ['en-US']});
  try {
    await settle();
    assert.equal(dom.window.document.documentElement.lang, 'de');
  } finally { dom.window.close(); }
});

test('a first visit follows the browser language, and Portuguese when none is supported', async () => {
  const english = boot(undefined, {languages: ['fr-FR', 'en-GB']});
  const other = boot(undefined, {languages: ['ja-JP']});
  try {
    await settle();
    assert.equal(english.window.document.documentElement.lang, 'en');
    assert.equal(other.window.document.documentElement.lang, 'pt-BR');
    // Let pending translation fetches finish before closing, so no observer fires on a closed page.
    await new Promise(resolve => setTimeout(resolve, 50));
  } finally { english.window.close(); other.window.close(); }
});

test('choosing a language keeps it in the address (hash kept) and in the cookie', async () => {
  const dom = boot('pt', {url: 'https://example.test/cormyr/index.html#nobreza'});
  try {
    await settle();
    const d = dom.window.document;
    d.querySelector('#public-language-switcher button[data-locale="de"]').click();
    await settle();
    assert.equal(dom.window.location.search, '?lang=de');
    assert.equal(dom.window.location.hash, '#nobreza');
    assert.equal(cookieLocale(dom), 'de');
    assert.equal(d.title, 'Atlas von Cormyr');
    d.querySelector('#public-language-switcher button[data-locale="pt"]').click();
    await settle();
    assert.equal(dom.window.location.search, '');
    assert.equal(cookieLocale(dom), 'pt');
    assert.equal(d.title, 'Atlas de Cormyr');
  } finally { dom.window.close(); }
});

test('the static contract mirrors src/lib/i18n/locale.ts', async () => {
  const source = readFileSync('src/lib/i18n/locale.ts', 'utf8');
  const dom = boot('pt');
  try {
    await settle();
    const contract = dom.window.CORMYR_LOCALE_CONTRACT;
    const list = /SUPPORTED_LOCALES = \[([^\]]+)\]/.exec(source)[1].match(/'([a-z]+)'/g).map(s => s.slice(1, -1));
    assert.deepEqual([...contract.languages], list);
    for (const code of list) {
      const tag = new RegExp(`\\b${code}: '([^']+)'`).exec(source.slice(source.indexOf('LOCALE_TAGS')))[1];
      assert.equal(contract.tags[code], tag, `tag for ${code}`);
    }
    assert.match(source, new RegExp(`LOCALE_QUERY_PARAM = '${contract.queryParam}'`));
    assert.match(source, new RegExp(`LOCALE_STORAGE_KEY = '${contract.storageKey}'`));
    assert.match(source, new RegExp(`LOCALE_COOKIE = '${contract.cookieName}'`));
  } finally { dom.window.close(); }
});

function bootEnglishArchive({url = 'https://example.test/cormyr/index.html?lang=en', locale = 'en'} = {}) {
  const virtualConsole = new VirtualConsole();
  const navigations = [];
  virtualConsole.on('jsdomError', error => { if (/navigation/i.test(error.message)) navigations.push(error.message); });
  const dom = new JSDOM(read('index.html'), {url, runScripts: 'outside-only', virtualConsole});
  const w = dom.window;
  Object.defineProperty(w.navigator, 'languages', {value: ['pt-BR'], configurable: true});
  w.matchMedia = () => ({ matches: false });
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.scrollTo = () => {};
  w.fetch = async () => ({ ok:true, json:async () => ({houses:[],playerHouses:[],translations:{}}) });
  // Same order the browser uses after locale-boot.js writes the archive files.
  w.CORMYR_CONTENT_LOCALE = locale;
  w.eval(read('data.js'));
  w.eval(read(`data.${locale}.js`));
  w.eval(read(`language.${locale}.js`));
  w.eval(read('language.js'));
  w.eval(read('app.js'));
  return {dom, navigations};
}

test('locale-boot.js loads the English and Spanish archives only for their languages', () => {
  const run = (url, cookie = '') => {
    const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', {url, runScripts: 'outside-only'});
    const w = dom.window;
    if (cookie) w.document.cookie = cookie;
    Object.defineProperty(w.navigator, 'languages', {value: ['pt-BR'], configurable: true});
    const written = [];
    w.document.write = html => written.push(html);
    const script = w.document.createElement('script');
    script.setAttribute('data-en-files', 'data.en.js language.en.js');
    script.setAttribute('data-es-files', 'data.es.js language.es.js');
    Object.defineProperty(w.document, 'currentScript', {value: script, configurable: true});
    w.eval(read('locale-boot.js'));
    const result = {locale: w.CORMYR_CONTENT_LOCALE, written};
    w.close();
    return result;
  };
  const english = run('https://example.test/cormyr/index.html?lang=en');
  assert.equal(english.locale, 'en');
  assert.equal(english.written.length, 2);
  assert.match(english.written[0], /^<script src="data\.en\.js\?v=\w+" defer><\/script>$/);
  assert.match(english.written[1], /^<script src="language\.en\.js\?v=\w+" defer><\/script>$/);
  assert.deepEqual(run('https://example.test/cormyr/index.html', 'cormyr-locale=en'), {locale: 'en', written: english.written});
  const spanish = run('https://example.test/cormyr/index.html?lang=es');
  assert.equal(spanish.locale, 'es');
  assert.match(spanish.written[0], /^<script src="data\.es\.js\?v=\w+" defer><\/script>$/);
  assert.match(spanish.written[1], /^<script src="language\.es\.js\?v=\w+" defer><\/script>$/);
  assert.deepEqual(run('https://example.test/cormyr/index.html?lang=de'), {locale: 'pt', written: []});
  assert.deepEqual(run('https://example.test/cormyr/index.html'), {locale: 'pt', written: []});
  const html = read('index.html');
  assert.ok(html.indexOf('data.js?') < html.indexOf('locale-boot.js?'));
  assert.ok(html.indexOf('locale-boot.js?') < html.indexOf('gm-loader.js?'));
});

for (const lang of ['en', 'es']) test(`the ${lang} archive mirrors the Portuguese one, file for file`, () => {
  const load = file => {
    const dom = new JSDOM('', {runScripts: 'outside-only'});
    dom.window.eval(read(file));
    const data = dom.window.CORMYR_DATA;
    dom.window.close();
    return data;
  };
  const pt = load('data.js');
  const en = load(`data.${lang}.js`);
  assert.deepEqual(Object.keys(en).sort(), Object.keys(pt).sort());
  assert.equal(en.regions.length, pt.regions.length);
  const paths = [];
  const visit = (node, path) => {
    if (Array.isArray(node)) return node.forEach((item, i) => visit(item, path + '[' + i + ']'));
    if (!node || typeof node !== 'object') return;
    for (const [key, value] of Object.entries(node)) {
      if (key === 'historyPath' || key === 'fullTextPath') paths.push([path + '.' + key, value]);
      else visit(value, path + '.' + key);
    }
  };
  visit(en, lang);
  assert.ok(paths.length > 150);
  for (const [where, file] of paths) {
    assert.match(file, new RegExp(`^(histories|regions)\\.${lang}/`), where);
    JSON.parse(read(file));
    JSON.parse(read(file.replace(`.${lang}/`, '/')));
  }
  // Every translated file is referenced, and nothing points to a file that does not exist.
  for (const kind of ['histories', 'regions']) {
    for (const name of readdirSync(`public/cormyr/${kind}.${lang}`)) {
      assert.ok(paths.some(([, file]) => file === `${kind}.${lang}/${name}`), `${kind}.${lang}/${name} unused`);
    }
  }
  JSON.parse(read(`chronicle-timeline.${lang}.json`));
});

test('the English archive shows English and a Portuguese flag goes back to Portuguese', async () => {
  const {dom, navigations} = bootEnglishArchive();
  try {
    await settle();
    const d = dom.window.document;
    assert.equal(d.documentElement.lang, 'en');
    assert.equal(d.querySelector('[data-view="reino"]').textContent, 'The Kingdom');
    assert.equal(d.querySelector('[data-view="nobreza"]').textContent, 'Nobility');
    assert.equal(d.querySelector('#public-language-switcher button[data-locale="en"]').getAttribute('aria-pressed'), 'true');
    // Switching between non-English languages never reloads; leaving English does.
    assert.equal(navigations.length, 0);
    d.querySelector('#public-language-switcher button[data-locale="pt"]').click();
    await settle();
    assert.equal(dom.window.localStorage.getItem('cormyr-locale'), 'pt');
    assert.equal(navigations.length, 1);
  } finally { dom.window.close(); }
});

test('the Spanish archive shows Spanish and keeps Harptos dates in CV', async () => {
  const {dom, navigations} = bootEnglishArchive({url: 'https://example.test/cormyr/index.html?lang=es', locale: 'es'});
  try {
    await settle();
    const d = dom.window.document;
    const ES = dom.window.CORMYR_LANGUAGE_ES.text;
    assert.equal(d.documentElement.lang, 'es');
    assert.equal(d.querySelector('[data-view="reino"]').textContent, ES['O Reino']);
    assert.equal(d.querySelector('[data-view="nobreza"]').textContent, ES['Nobreza']);
    assert.equal(d.querySelector('#public-language-switcher button[data-locale="es"]').getAttribute('aria-pressed'), 'true');
    assert.doesNotMatch(d.body.textContent, /\b1522 DR\b/);
    assert.equal(navigations.length, 0);
    d.querySelector('#public-language-switcher button[data-locale="en"]').click();
    await settle();
    assert.equal(navigations.length, 1);
  } finally { dom.window.close(); }
});

test('Spanish history sheets keep their structured fields', () => {
  const dom = new JSDOM('', {runScripts: 'outside-only'});
  dom.window.eval(read('nobility-format.js'));
  const F = dom.window.CORMYR_NOBILITY_FORMAT;
  const house = {name: 'Alamber', leader: 'Sira Alamber', hierarchy: {parent: 'Huntinghorn'}};
  const parsed = F.parseHistory('Alamber\r\n\r\nNombre: Sira Alamber\r\nSeñor feudal: Huntinghorn\r\nFama: 30\r\nOrigen de la Casa\r\nTexto.', house);
  assert.equal(parsed.supplemental.map(f => f.label).join('|'), 'Fama');
  assert.equal(F.colorTokens('Púrpura, plata y negro').map(t => t.swatch).join(' '), '#714c82 #aeb9c5 #25252c');
  assert.equal(F.metadataVisible('Sin vasallos'), false);
  dom.window.close();
});

test('the calendar page follows the English archive too', () => {
  const html = read('calendar.html');
  const boot = html.indexOf('locale-boot.js?');
  assert.ok(boot > 0 && boot < html.indexOf('public-calendar.js?') && boot < html.indexOf('language.js?'));
  assert.match(html, /data-en-files="\/cormyr\/language\.en\.js"/);
  assert.match(html, /data-es-files="\/cormyr\/language\.es\.js"/);
  assert.match(read('public-calendar.js'), /'\/cormyr\/chronicle-timeline\.es\.json'/);
  assert.match(read('public-calendar.js'), /CORMYR_CONTENT_LOCALE === 'en' \? '\/cormyr\/chronicle-timeline\.en\.json'/);
});
