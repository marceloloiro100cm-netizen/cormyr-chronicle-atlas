/* Public Atlas locale selector. Shares cormyr-locale with the React player area. */
(function () {
  'use strict';
  // Same contract as src/lib/i18n/locale.ts (checked by src/test/i18n-locale-contract.test.ts):
  // ?lang= in the URL wins, then the cormyr-locale cookie (read by the server),
  // then the older localStorage copy, then the browser languages, then Portuguese.
  const LANGUAGES = ['pt', 'en', 'es', 'de'];
  const TAGS = {pt:'pt-BR',en:'en',es:'es',de:'de'};
  const QUERY_PARAM = 'lang';
  const STORAGE_KEY = 'cormyr-locale';
  const COOKIE_NAME = 'cormyr-locale';
  const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
  window.CORMYR_LOCALE_CONTRACT = {languages: LANGUAGES, tags: TAGS, queryParam: QUERY_PARAM, storageKey: STORAGE_KEY, cookieName: COOKIE_NAME};
  const LABELS = {pt:'Português (BR)',en:'English (EN)',es:'Español (ES)',de:'Deutsch (DE)'};
  const FLAGS = {
    pt:'<rect width="22" height="16" fill="#009b3a"/><polygon points="11,2 20,8 11,14 2,8" fill="#fedf00"/><circle cx="11" cy="8" r="3.5" fill="#002776"/>',
    en:'<rect width="22" height="16" fill="#012169"/><path d="M0,0 L22,16 M22,0 L0,16" stroke="#ffffff" stroke-width="2"/><path d="M0,0 L22,16 M22,0 L0,16" stroke="#C8102E" stroke-width="1"/><path d="M11,0 L11,16 M0,8 L22,8" stroke="#ffffff" stroke-width="3"/><path d="M11,0 L11,16 M0,8 L22,8" stroke="#C8102E" stroke-width="2"/>',
    es:'<rect width="22" height="4" fill="#AA151B"/><rect width="22" height="8" y="4" fill="#F1BF00"/><rect width="22" height="4" y="12" fill="#AA151B"/><circle cx="6" cy="8" r="2" fill="#AA151B" opacity=".8"/>',
    de:'<rect width="22" height="5.33" fill="#000"/><rect width="22" height="5.33" y="5.33" fill="#DD0000"/><rect width="22" height="5.34" y="10.66" fill="#FFCE00"/>'
  };
  // Translations are intentionally limited to interface copy. Lore, character names,
  // documents and campaign prose remain Portuguese unless curated translations exist.
  // Entries are ordered: English, Spanish, German.
  const UI = {
    'Pular para o conteúdo':['Skip to content','Saltar al contenido','Zum Inhalt springen'],
    'Entrar':['Sign in','Entrar','Anmelden'],
    'Área dos jogadores':['Player area','Área de jugadores','Spielerbereich'],
    'O Reino da Floresta':['The Forest Kingdom','El Reino del Bosque','Das Waldkönigreich'],
    'Arquivo da campanha':['Campaign archive','Archivo de campaña','Kampagnenarchiv'],
    'Crônicas do Reino':['Chronicles of the Realm','Crónicas del Reino','Chroniken des Reiches'],
    'ACERVO DA CAMPANHA':['CAMPAIGN ARCHIVE','ARCHIVO DE CAMPAÑA','KAMPAGNENARCHIV'],
    'Reino e regiões':['Kingdom and regions','Reino y regiones','Königreich und Regionen'],
    'O Reino':['The Kingdom','El Reino','Das Königreich'],
    'Regiões':['Regions','Regiones','Regionen'],
    'A TERRA DO DRAGÃO PÚRPURA':['THE LAND OF THE PURPLE DRAGON','LA TIERRA DEL DRAGÓN PÚRPURA','DAS LAND DES PURPURDRACHEN'],
    'O Reino de Cormyr':['The Kingdom of Cormyr','El Reino de Cormyr','Das Königreich Cormyr'],
    'Mapa Regional de Cormyr':['Regional Map of Cormyr','Mapa regional de Cormyr','Regionalkarte von Cormyr'],
    'Selecione uma região no mapa para abrir sua página.':['Select a region on the map to open its page.','Selecciona una región en el mapa para abrir su página.','Wähle eine Region auf der Karte, um ihre Seite zu öffnen.'],
    'Passe o cursor sobre uma região para ver seu resumo.':['Hover over a region to see its summary.','Pasa el cursor sobre una región para ver su resumen.','Fahre über eine Region, um ihre Übersicht zu sehen.'],
    'AS ONZE REGIÕES':['THE ELEVEN REGIONS','LAS ONCE REGIONES','DIE ELF REGIONEN'],
    'FICHA DO REINO · 1522 CV':['KINGDOM FACTS · 1522 DR','FICHA DEL REINO · 1522 CV','STECKBRIEF DES REICHES · 1522 TZ'],
    'A Coroa e os Phelles':['The Crown and the Phelles','La Corona y los Phelles','Die Krone und die Phelles'],
    'Reino de Casas Nobres':['Kingdom of Noble Houses','Reino de Casas Nobles','Königreich der Adelshäuser'],
    'Pilares do Estado':['Pillars of the State','Pilares del Estado','Säulen des Staates'],
    'Linha do Tempo':['Timeline','Línea temporal','Zeitleiste'],
    'Nobreza':['Nobility','Nobleza','Adel'],
    'Jornal':['Newspaper','Periódico','Zeitung'],
    'Abrir em tela cheia':['Open full screen','Abrir en pantalla completa','Im Vollbild öffnen'],
    'Constituição de Cormyr':['Constitution of Cormyr','Constitución de Cormyr','Verfassung von Cormyr'],
    'Músicas':['Music','Música','Musik'],
    'Guerras Cormyrianas':['Cormyrian Wars','Guerras Cormyrianas','Kriege von Cormyr'],
    'Eventos':['Events','Eventos','Ereignisse'],
    'Aventuras':['Adventures','Aventuras','Abenteuer'],
    'SEGUNDA TEMPORADA':['SECOND SEASON','SEGUNDA TEMPORADA','ZWEITE SAISON'],
    'Site sobre o RPG de Forgotten Realms, feito por jogadores':['A Forgotten Realms RPG site made by players','Sitio de rol de Forgotten Realms creado por jugadores','Eine Forgotten-Realms-Rollenspielseite von Spielern'],
    'O REINO DO DRAGÃO PÚRPURA':['THE KINGDOM OF THE PURPLE DRAGON','EL REINO DEL DRAGÓN PÚRPURA','DAS KÖNIGREICH DES PURPURDRACHEN'],
    'Explore as casas nobres e seus laços de vassalagem.':['Explore noble houses and their bonds of vassalage.','Explora las casas nobles y sus vínculos de vasallaje.','Entdecke Adelshäuser und ihre Vasallenbindungen.'],
    'regiões':['regions','regiones','Regionen'],
    'casas':['houses','casas','Häuser'],
    'Explore uma região':['Explore a region','Explora una región','Eine Region erkunden'],
    'Escolha o território para consultar seu acervo.':['Choose a territory to browse its archive.','Elige un territorio para explorar su archivo.','Wähle ein Gebiet, um sein Archiv zu erkunden.'],
    'Região':['Region','Región','Region'],
    'Todas as casas':['All houses','Todas las casas','Alle Häuser'],
    'Visão Hierárquica':['Hierarchy view','Vista jerárquica','Hierarchieansicht'],
    'TRILHA DE CORMYR':['SOUNDTRACK OF CORMYR','BANDA SONORA DE CORMYR','SOUNDTRACK VON CORMYR'],
    'Música do reino':['Kingdom music','Música del reino','Musik des Königreichs'],
    'Música da região':['Regional music','Música de la región','Musik der Region'],
    'Músicas de região':['Regional music','Música regional','Regionale Musik'],
    'Músicas de casa':['House music','Música de casas','Hausmusik'],
    'Ouvir no YouTube ↗':['Listen on YouTube ↗','Escuchar en YouTube ↗','Auf YouTube anhören ↗'],
    'Ver playlist completa ↗':['View full playlist ↗','Ver lista completa ↗','Vollständige Playlist ansehen ↗'],
    'Mapa':['Map','Mapa','Karte'],
    'Ampliar':['Enlarge','Ampliar','Vergrößern'],
    'Tocar':['Play','Reproducir','Abspielen'],
    'Pausar':['Pause','Pausar','Pausieren'],
    'Carregando':['Loading','Cargando','Lädt'],
    'Lista':['Playlist','Lista','Playlist'],
    'Baixar Mapa':['Download map','Descargar mapa','Karte herunterladen'],
    'Mapa ainda não disponível.':['Map not yet available.','Mapa todavía no disponible.','Karte noch nicht verfügbar.'],
    'Baixar casas da Região':['Download region houses','Descargar casas de la región','Häuser der Region herunterladen'],
    'Ler mais':['Read more','Leer más','Mehr lesen'],
    'Texto integral do acervo regional. Os registros históricos podem descrever períodos anteriores ao quadro de 1522.':['Full text of the regional archive. Historical records may describe periods before 1522.','Texto completo del archivo regional. Los registros históricos pueden describir períodos anteriores a 1522.','Volltext des Regionalarchivs. Historische Aufzeichnungen können frühere Zeiträume als 1522 beschreiben.'],
    'O que é Cormyr?':['What is Cormyr?','¿Qué es Cormyr?','Was ist Cormyr?'],
    'Buscar casa nesta região':['Search houses in this region','Buscar casas en esta región','Häuser in dieser Region suchen'],
    'Nome, cidade ou castelo…':['Name, city or castle…','Nombre, ciudad o castillo…','Name, Stadt oder Burg…'],
    'Limpar filtros':['Clear filters','Limpiar filtros','Filter zurücksetzen'],
    'Buscar':['Search','Buscar','Suchen'],
    'Nobreza de Cormyr':['Nobility of Cormyr','Nobleza de Cormyr','Adel von Cormyr'],
    'Todas as regiões':['All regions','Todas las regiones','Alle Regionen'],
    'Todas as músicas':['All music','Toda la música','Alle Musik'],
    'Casa de Jogador':['Player house','Casa de jugador','Spielerhaus'],
    'Lorde / Lady a confirmar':['Lord / Lady to be confirmed','Señor / Señora por confirmar','Lord / Lady noch zu bestätigen'],
    'Ler texto integral':['Read full text','Leer texto completo','Volltext lesen'],
    'Tentar novamente':['Try again','Intentar de nuevo','Erneut versuchen'],
    'Carregando história…':['Loading history…','Cargando historia…','Geschichte wird geladen…'],
    'Nenhuma música encontrada. Limpe os filtros para ver todas.':['No music found. Clear filters to see all.','No se encontró música. Borra los filtros para verla toda.','Keine Musik gefunden. Setze die Filter zurück.'],
    'CONSULTA RÁPIDA':['QUICK REFERENCE','CONSULTA RÁPIDA','SCHNELLÜBERSICHT'],
    'Nesta aventura':['In this adventure','En esta aventura','In diesem Abenteuer'],
    'QUADRO DE 1522':['SITUATION IN 1522','SITUACIÓN EN 1522','LAGE IM JAHR 1522'],
    'Quadro de 1522.':['Situation in 1522.','Situación en 1522.','Lage im Jahr 1522.'],
    'Antes de 1522.':['Before 1522.','Antes de 1522.','Vor 1522.'],
    'Baixar Imagem':['Download image','Descargar imagen','Bild herunterladen'],
    'Fontes e critérios de leitura':['Sources and reading criteria','Fuentes y criterios de lectura','Quellen und Lesekriterien'],
    'Voltar':['Back','Volver','Zurück'],
    'Próxima':['Next','Siguiente','Weiter'],
    'Anterior':['Previous','Anterior','Zurück']
  };
  const ATTRIBUTES = ['title', 'placeholder', 'aria-label', 'alt'];
  const originals = new WeakMap();
  const originalAttributes = new WeakMap();
  const root = document.getElementById('public-language-switcher');
  if (!root) return;
  root.innerHTML = LANGUAGES.map(function (code) {
    return '<button type="button" class="public-language-button" data-locale="' + code +
      '" aria-label="' + LABELS[code] + '" title="' + LABELS[code] +
      '" aria-pressed="false"><svg width="22" height="16" viewBox="0 0 22 16" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      FLAGS[code] + '</svg></button>';
  }).join('');
  function normalize(value) {
    if (typeof value !== 'string') return null;
    const base = value.trim().toLowerCase().split(/[-_]/)[0];
    return LANGUAGES.includes(base) ? base : null;
  }
  function fromCookie() {
    const pairs = (document.cookie || '').split(';');
    for (let i = 0; i < pairs.length; i++) {
      const pair = pairs[i].trim();
      if (pair.indexOf(COOKIE_NAME + '=') === 0) return normalize(pair.slice(COOKIE_NAME.length + 1));
    }
    return null;
  }
  function fromStorage() {
    try { return normalize(localStorage.getItem(STORAGE_KEY)); } catch (_) { return null; }
  }
  function fromBrowser() {
    const list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language];
    for (let i = 0; i < list.length; i++) { const code = normalize(list[i]); if (code) return code; }
    return null;
  }
  const queryLocale = normalize(new URLSearchParams(window.location.search).get(QUERY_PARAM));
  let locale = queryLocale || fromCookie() || fromStorage() || fromBrowser() || 'pt';
  function persist(code, updateUrl) {
    try { localStorage.setItem(STORAGE_KEY, code); } catch (_) {}
    document.cookie = COOKIE_NAME + '=' + code + '; Path=/; Max-Age=' + COOKIE_MAX_AGE + '; SameSite=Lax';
    if (!updateUrl || !window.history || !window.history.replaceState) return;
    // Keep the chosen language in the address so shared links open in it.
    const url = new URL(window.location.href);
    if (code === 'pt') url.searchParams.delete(QUERY_PARAM); else url.searchParams.set(QUERY_PARAM, code);
    window.history.replaceState(window.history.state, '', url.toString());
  }
  if (queryLocale) persist(queryLocale, false);
  // Page title and description, same wording as SITE_META in src/lib/i18n/seo.ts.
  const HEAD = {
    pt: ['Atlas de Cormyr', 'Atlas de Cormyr: casas nobres, regiões, crônicas e o jornal do reino.'],
    en: ['Atlas of Cormyr', 'Atlas of Cormyr: noble houses, regions, chronicles and the kingdom’s newspaper.'],
    es: ['Atlas de Cormyr', 'Atlas de Cormyr: casas nobles, regiones, crónicas y el periódico del reino.'],
    de: ['Atlas von Cormyr', 'Atlas von Cormyr: Adelshäuser, Regionen, Chroniken und die Zeitung des Reiches.']
  };
  const originalTitle = document.title;
  const descriptionTag = document.querySelector('meta[name="description"]');
  const originalDescription = descriptionTag ? descriptionTag.getAttribute('content') : null;
  function translateHead() {
    // Only the Atlas home page carries the site title; other pages keep their own.
    // In the English archive those pages (the calendar) get their own title translated.
    if (originalTitle !== HEAD.pt[0]) {
      const pageTitle = EN ? lookup(originalTitle) : null;
      if (pageTitle !== null && document.title !== pageTitle) document.title = pageTitle;
      return;
    }
    // app.js names each view in the tab title ("Nobreza · Atlas de Cormyr").
    // In the English archive that view title is translated in place.
    if (EN && document.title !== originalTitle && document.title !== HEAD[locale][0]) {
      const viewTitle = lookup(document.title);
      if (viewTitle !== null) {
        if (document.title !== viewTitle) document.title = viewTitle;
        return;
      }
    }
    const siteTitle = locale === 'pt' ? originalTitle : HEAD[locale][0];
    // Assign only on change: the English title observer would otherwise loop.
    if (document.title !== siteTitle) document.title = siteTitle;
    if (descriptionTag) descriptionTag.setAttribute('content', locale === 'pt' ? originalDescription : HEAD[locale][1]);
  }
  // The translated archives (English: data.en.js, histories.en, regions.en;
  // Spanish: data.es.js, histories.es, regions.es) are chosen by locale-boot.js
  // before the page scripts run, and each brings its dictionary (language.en.js,
  // language.es.js): the reviewed wording of every interface string, plus
  // patterns for strings that carry a name or a number. German keeps the
  // Portuguese archive, so changing archive on a click reloads the page.
  const ARCHIVE_LOCALES = ['en', 'es'];
  const CONTENT_LOCALE = ARCHIVE_LOCALES.indexOf(window.CORMYR_CONTENT_LOCALE) >= 0 ? window.CORMYR_CONTENT_LOCALE : 'pt';
  const contentLocaleFor = function (code) { return ARCHIVE_LOCALES.indexOf(code) >= 0 ? code : 'pt'; };
  const ARCHIVE_DICTIONARIES = {en: window.CORMYR_LANGUAGE_EN, es: window.CORMYR_LANGUAGE_ES};
  // EN is the dictionary of the loaded archive (English or Spanish), or null.
  const EN = ARCHIVE_DICTIONARIES[CONTENT_LOCALE] || null;
  const EN_TEXT = EN && EN.text ? EN.text : {};
  const EN_PATTERNS = EN && Array.isArray(EN.patterns) ? EN.patterns.map(function (entry) {
    try { return [new RegExp(entry[0]), entry[1]]; } catch (_) { return null; }
  }).filter(Boolean) : [];
  function englishFor(key) {
    if (Object.prototype.hasOwnProperty.call(EN_TEXT, key)) return EN_TEXT[key];
    for (let i = 0; i < EN_PATTERNS.length; i++) {
      const match = EN_PATTERNS[i][0].exec(key);
      if (!match) continue;
      const groups = match.groups || {};
      return EN_PATTERNS[i][1].replace(/\{(\w+)\}/g, function (all, name) {
        const value = groups[name];
        if (value === undefined) return all;
        return Object.prototype.hasOwnProperty.call(EN_TEXT, value) ? EN_TEXT[value] : value;
      });
    }
    // Labels joined with " · " (region · classification, group · kind).
    if (key.indexOf(' · ') > 0) {
      let changed = false;
      const parts = key.split(' · ').map(function (part) {
        if (!Object.prototype.hasOwnProperty.call(EN_TEXT, part)) return part;
        changed = true;
        return EN_TEXT[part];
      });
      if (changed) return parts.join(' · ');
    }
    // Sentences that the page joins into one paragraph, when every one is known.
    const sentences = key.split(/(?<=[.!?])\s+/);
    if (sentences.length > 1 && sentences.every(function (part) {
      return Object.prototype.hasOwnProperty.call(EN_TEXT, part);
    })) return sentences.map(function (part) { return EN_TEXT[part]; }).join(' ');
    // A known label behind a symbol ("✦ Relva Verde").
    const marked = /^([^\p{L}\d]+)(\p{L}.*)$/u.exec(key);
    if (marked && Object.prototype.hasOwnProperty.call(EN_TEXT, marked[2])) return marked[1] + EN_TEXT[marked[2]];
    return null;
  }
  // Harptos dates built by the calendar: "12 de Tarsakh de 1522 CV" -> "12 Tarsakh 1522 DR".
  const HARPTOS = 'Hammer|Alturiak|Ches|Tarsakh|Mirtul|Kythorn|Flamerule|Eleasis|Eleint|Marpenoth|Uktar|Nightal';
  const DAY_MONTH_YEAR = new RegExp('\\b(\\d{1,2}) de (' + HARPTOS + ') de (\\d{3,4}) CV\\b', 'g');
  const MONTH_YEAR = new RegExp('\\b(' + HARPTOS + ') de (\\d{3,4}) CV\\b', 'g');
  function englishDates(text) {
    // Spanish writes Harptos dates like Portuguese ("12 de Tarsakh de 1522 CV").
    if (CONTENT_LOCALE !== 'en') return text;
    return text.replace(DAY_MONTH_YEAR, '$1 $2 $3 DR').replace(MONTH_YEAR, '$1 $2 DR')
      .replace(/\b(\d{3,4}(?:–\d{3,4})?) CV\b/g, '$1 DR');
  }
  function lookup(text) {
    const key = text.trim();
    if (!key || locale === 'pt') return null;
    if (EN && locale === CONTENT_LOCALE) {
      const english = englishFor(key);
      if (english !== null) return englishDates(english);
      const dated = englishDates(key);
      if (dated !== key) return dated;
    }
    const translations = UI[key];
    return translations ? translations[LANGUAGES.indexOf(locale)-1] : null;
  }
  const textFor = function (original) {
    const replacement = lookup(original);
    if (replacement === null) return original;
    return original.replace(original.trim(), function () { return replacement; });
  };
  function translatable(text) {
    const key = text.trim();
    return Boolean(UI[key]) || (EN !== null && locale === CONTENT_LOCALE && englishFor(key) !== null);
  }
  function translateText(node) {
    if (!originals.has(node)) originals.set(node, node.nodeValue);
    const source = originals.get(node);
    if (!translatable(source)) return;
    const translated = textFor(source);
    if (node.nodeValue !== translated) node.nodeValue = translated;
  }
  function translateAttributes(el) {
    if (el.nodeType !== 1) return;
    let saved = originalAttributes.get(el);
    if (!saved) { saved = {}; originalAttributes.set(el, saved); }
    ATTRIBUTES.forEach(function (name) {
      if (!(name in saved) && el.hasAttribute(name)) saved[name] = el.getAttribute(name);
      if (name in saved && translatable(saved[name])) {
        const translated = textFor(saved[name]);
        if (el.getAttribute(name) !== translated) el.setAttribute(name, translated);
      }
    });
  }
  function translateSubtree(rootNode) {
    if (rootNode.nodeType === 3) { translateText(rootNode); return; }
    if (rootNode.nodeType !== 1) return;
    if (rootNode.closest('.public-language-switcher') || rootNode.closest('script,style,noscript')) return;
    translateAttributes(rootNode);
    const walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeType === 3) translateText(node);
      else if (!node.closest('.public-language-switcher')) translateAttributes(node);
    }
  }
  // Public narrative translations come from /api/public/translations (reviewed
  // stage plus approved Narrator edits); missing entries fall back to Portuguese.
  let dictionary = {};
  let generation = 0;
  const originalsForRegion = new WeakMap();
  // Same rule as regionSlug in src/lib/i18n/content-translations.ts ("Dragon Coast" → "dragon-coast").
  function regionSlug(name) {
    return String(name).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }
  function translateRegionNarrative() {
    const regionName = document.getElementById('region-select')?.value;
    if (!regionName) return;
    const definitions = [
      ['.region-description', 'description'],
      ['.region-meta', 'subtitle'],
      ['.politics', 'politics']
    ];
    definitions.forEach(function (entry) {
      const element = document.querySelector('#region-content ' + entry[0]);
      if (!element) return;
      if (!originalsForRegion.has(element)) originalsForRegion.set(element, element.innerHTML);
      // Narrator edits use the region slug; older stage rows may use the raw name.
      const slugKey = 'region:' + regionSlug(regionName) + ':' + entry[1];
      const text = Object.prototype.hasOwnProperty.call(dictionary, slugKey)
        ? dictionary[slugKey] : dictionary['region:' + regionName + ':' + entry[1]];
      // Metadata contains emphasized house names, so only replace safe text-only fields.
      if (entry[1] !== 'description') return;
      const original = originalsForRegion.get(element);
      const next = locale !== 'pt' && typeof text === 'string' && text.trim()
        ? text : null;
      if (next === null) {
        if (element.innerHTML !== original) element.innerHTML = original;
      } else if (element.textContent !== next) {
        element.textContent = next;
      }
    });
  }
  async function loadNarrativeTranslations() {
    const request = ++generation;
    dictionary = {};
    if (locale === 'pt') { translateRegionNarrative(); return; }
    if (window.CORMYR_ARCHIVE_ONLY) { translateRegionNarrative(); return; }
    try {
      const response = await fetch('/api/public/translations?locale=' + encodeURIComponent(locale));
      if (!response.ok) return;
      const result = await response.json();
      if (request !== generation) return;
      dictionary = result.translations || {};
      translateRegionNarrative();
    } catch (_) {
      // Public archive remains usable when translations are temporarily unavailable.
    }
  }
  function applyLocale() {
    document.documentElement.lang = TAGS[locale];
    translateHead();
    root.querySelectorAll('button').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.locale === locale));
    });
    translateSubtree(document.body);
    translateRegionNarrative();
    loadNarrativeTranslations();
  }
  root.addEventListener('click', function (event) {
    const button = event.target.closest('button[data-locale]');
    if (!button) return;
    locale = button.dataset.locale;
    persist(locale, true);
    applyLocale();
    // English and Spanish have a translated archive; reload to load or drop it.
    if (contentLocaleFor(locale) !== CONTENT_LOCALE) window.location.reload();
  });
  const observer = new MutationObserver(function (mutations) {
    mutations.forEach(function (mutation) {
      mutation.addedNodes.forEach(translateSubtree);
      if (mutation.target.id === 'region-content' ||
          (mutation.target.nodeType === 1 && mutation.target.closest('#region-content'))) {
        translateRegionNarrative();
      }
    });
  });
  observer.observe(document.body, {childList:true,subtree:true});
  const titleElement = document.querySelector('title');
  if (titleElement && EN) new MutationObserver(translateHead).observe(titleElement, {childList:true,characterData:true,subtree:true});
  applyLocale();
})();