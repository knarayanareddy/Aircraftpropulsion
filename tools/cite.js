/* ============================================================================
   cite.js — shared citation + progress layer for Aircraft Propulsion lessons.
   Include once per lesson:  <script>window.CITE_DATA = {...}</script>
                            <script src="../cite.js"></script>
   No build step, works from file:// and from Vercel.
   ========================================================================== */
(function () {
  const BOOKS = {
    rollsroyce: { short: 'Rolls-Royce', title: 'The Jet Engine (5th ed.)', file: 'rollsroyce.pdf', offset: 10 },
    anderson:   { short: 'Anderson',   title: 'Aircraft Performance and Design', file: 'anderson.pdf', offset: 19 }
  };

  // Resolve the reader URL relative to this script's location (works at any depth).
  const SELF = document.currentScript ? document.currentScript.src : location.href;
  // cite.js lives at /tools/cite.js; the reader is served from /app/books/reader.html.
  // Inline PDFs without a server (file://) also work via this relative hop.
  const READER = SELF.replace(/tools\/cite\.js.*$/, 'app/reader.html');

  // Compact, stable deep link: ?c=<citation id>#<book>/<printed page>
  // The reader looks the quote up in sources/index.json instead of carrying
  // 200 characters of text in the URL.
  function readerHref(book, page, citeId) {
    const b = BOOKS[book];
    if (!b) return '#';
    let url = READER;
    if (citeId) url += '?c=' + encodeURIComponent(citeId);
    // PDF page = printed page + measured offset (RR +10, Anderson +19; app/books/offsets.json).
    // The hash is the PDF page, so the link lands correctly even if the reader JS cannot resolve ?c=.
    url += '#' + book + '/' + ((page || 1) + b.offset);
    return url;
  }

  /**
   * Render one citation card.
   * data: { book, ch, page, para, quote, why }
   */
  function renderCitation(data) {
    const b = BOOKS[data.book] || { short: data.book, title: data.book };
    const loc = [];
    if (data.ch) loc.push('Ch. ' + data.ch);
    if (data.para) loc.push('¶' + data.para);
    if (data.page) loc.push('p. ' + data.page);
    const locStr = loc.join(' · ') || 'chapter';
    const href = readerHref(data.book, data.page, data.id || data.cite);

    const el = document.createElement('div');
    el.className = 'cite';
    el.innerHTML =
      '<div class="cite-head">' +
        '<span class="cite-src">' + b.short + ' · ' + locStr + '</span>' +
        '<a class="cite-open" href="' + href + '" target="_blank" rel="noopener">Open page ↗</a>' +
      '</div>' +
      (data.quote ? '<blockquote class="cite-quote">“' + data.quote + '”</blockquote>' : '') +
      (data.why ? '<div class="cite-why">' + data.why + '</div>' : '') +
      '<div class="cite-verified">' +
        '<span class="dot"></span> verbatim · ' + b.title +
        ' · page ' + (data.page || '—') +
        (data.para ? ' · ¶' + data.para : '') +
        (data.id ? ' · <code style="opacity:.7">' + data.id + '</code>' : '') +
      '</div>';
    return el;
  }

  // Load CITE_DATA: prefer the JSON data island (<script type="application/json" id="citeData">)
  // so tools/verify_lessons.py can parse it as strict JSON; fall back to window.CITE_DATA.
  try {
    const island = document.getElementById('citeData');
    if (island && island.textContent.trim()) {
      window.CITE_DATA = Object.assign(JSON.parse(island.textContent), window.CITE_DATA || {});
    }
  } catch (e) {
    console.warn('CITE_DATA island is not valid JSON', e);
  }

  /** Auto-mount any <div class="citation" data-cite="key"> using window.CITE_DATA */
  function mountAll() {
    document.querySelectorAll('[data-cite]').forEach(function (host) {
      const key = host.getAttribute('data-cite');
      const data = (window.CITE_DATA || {})[key];
      if (!data) { host.textContent = '⚠ missing citation: ' + key; return; }
      host.appendChild(renderCitation(Object.assign({ book: data.book }, data, { id: key })));
    });
  }

  // ---------------- progress (localStorage, per lesson) ----------------
  const LID = document.body ? document.body.getAttribute('data-lesson') || location.pathname : '';
  const KEY = 'prop.progress.' + LID;

  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; }
  }
  function saveProgress(p) {
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {}
  }
  function record(kind, id, value) {
    const p = loadProgress();
    p[kind] = p[kind] || {};
    p[kind][id] = value === undefined ? true : value;
    p.lastSeen = Date.now();
    saveProgress(p);
  }

  // Give every range slider an accessible name (several lessons ship bare <input type=range>).
  function labelRanges() {
    document.querySelectorAll('input[type=range]').forEach(function (r) {
      if (r.getAttribute('aria-label') || r.getAttribute('aria-labelledby') || (r.labels && r.labels.length)) return;
      var host = r.closest('.slider,.ctl,.lab') || r.parentElement, lab = host && host.querySelector('.slider__lab,label,.lab');
      if (!lab && host) lab = host;
      var c = lab ? lab.cloneNode(true) : null, t = '';
      if (c) { c.querySelectorAll('b,output,strong,input').forEach(function (n) { n.remove(); }); t = c.textContent.replace(/\s+/g, ' ').trim(); }
      if (t) r.setAttribute('aria-label', t.slice(0, 80));
    });
  }

  window.PropCite = { labelRanges, BOOKS, readerHref, renderCitation, mountAll, loadProgress, saveProgress, record };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { mountAll(); labelRanges(); });
  } else {
    mountAll(); labelRanges();
  }
})();
