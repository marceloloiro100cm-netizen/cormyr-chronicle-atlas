/* Chooses the archive language before the deferred page scripts run.
 * Same order as language.js and src/lib/i18n/locale.ts: ?lang= in the address,
 * then the cormyr-locale cookie, then localStorage, then the browser, then Portuguese.
 * English and Spanish have a translated archive (data.<lang>.js, histories.<lang>/,
 * regions.<lang>/, chronicle-timeline.<lang>.json); German keeps the Portuguese
 * archive and translates the interface only. language.js reloads the page when a
 * click changes the archive, so this choice always matches the flag that is pressed.
 */
(function () {
  'use strict';
  var LANGUAGES = ['pt', 'en', 'es', 'de'];
  var VERSION = '20261221coroa';
  var ARCHIVES = ['en', 'es'];
  function normalize(value) {
    if (typeof value !== 'string') return null;
    var base = value.trim().toLowerCase().split(/[-_]/)[0];
    return LANGUAGES.indexOf(base) >= 0 ? base : null;
  }
  var locale = null;
  try { locale = normalize(new URLSearchParams(window.location.search).get('lang')); } catch (_) {}
  if (!locale) {
    var cookie = /(?:^|;\s*)cormyr-locale=([^;]*)/.exec(document.cookie || '');
    if (cookie) locale = normalize(cookie[1]);
  }
  if (!locale) { try { locale = normalize(window.localStorage.getItem('cormyr-locale')); } catch (_) {} }
  if (!locale) {
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language];
    for (var i = 0; i < list.length && !locale; i++) locale = normalize(list[i]);
  }
  window.CORMYR_CONTENT_LOCALE = ARCHIVES.indexOf(locale) >= 0 ? locale : 'pt';
  if (window.CORMYR_CONTENT_LOCALE === 'pt') return;
  var files = (document.currentScript && document.currentScript.getAttribute('data-' + locale + '-files')) || '';
  // Parser-inserted deferred scripts keep document order: the translated archive
  // replaces window.CORMYR_DATA right after data.js and before the page scripts.
  files.split(/\s+/).filter(Boolean).forEach(function (file) {
    document.write('<script src="' + file + '?v=' + VERSION + '" defer><\/script>');
  });
})();
