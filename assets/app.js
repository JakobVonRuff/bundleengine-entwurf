/* Filter, Anfrage und Farbschalter. Alles läuft im Browser, nichts wird verschickt. */
(function () {
  'use strict';
  var html = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.from((r || document).querySelectorAll(s)); };

  /* ---------- Hell und dunkel ---------- */
  function zeigeThema() {
    var t = html.dataset.theme;
    $$('[data-thema]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.thema === t); });
    $('meta[name=theme-color]').content = t === 'dunkel' ? '#0F161D' : '#EDF0F2';
    document.dispatchEvent(new CustomEvent('thema', { detail: t }));
  }
  $$('[data-thema]').forEach(function (b) {
    b.addEventListener('click', function () {
      html.dataset.theme = b.dataset.thema;
      try { localStorage.setItem('be-theme', b.dataset.thema); } catch (e) { /* ohne Speicher gilt die Wahl nur für diese Seite */ }
      zeigeThema();
    });
  });
  zeigeThema();

  /* ---------- Suche versteht verwandte Wörter: „Netzwerk“ findet auch WLAN ---------- */
  var GRUPPEN = [
    ['netzwerk', 'wlan', 'wifi', 'lan', 'infrastruktur', 'verkabelung', 'router', 'firmennetze'],
    ['laptop', 'pc', 'computer', 'notebook', 'hardware', 'drucker'],
    ['server', 'virtualisierung', 'nas'],
    ['cloud', 'hosting', 'microsoft 365', 'office', 'postfächer'],
    ['sicherheit', 'security', 'virus', 'hacker', 'phishing', 'firewall', 'schwachstellen'],
    ['website', 'webseite', 'homepage', 'onlineshop', 'webshop', 'seo'],
    ['telefon', 'telefonanlage', 'voip', 'internetanschluss'],
    ['datenschutz', 'dsgvo'],
    ['software', 'programm', 'app', 'webanwendung', 'excel', 'automatisierung'],
    ['ki', 'chatgpt', 'ki-assistenten'],
    ['backup', 'datensicherung'],
    ['support', 'helpdesk', 'wartung']
  ];
  function steht(text, wort) {
    if (wort.length > 3) return text.indexOf(wort) > -1;
    return new RegExp('(^|[^a-zäöüß])' + wort.replace(/[^a-z0-9äöüß]/g, '') + '($|[^a-zäöüß])').test(text);
  }
  function treffer(text, wort) {
    if (steht(text, wort)) return true;
    return GRUPPEN.some(function (g) {
      var dabei = g.some(function (w) { return w === wort || (wort.length > 3 && w.length > 3 && (w.indexOf(wort) === 0 || wort.indexOf(w) === 0)); });
      return dabei && g.some(function (w) { return steht(text, w); });
    });
  }
  function passtEinsatz(hat, will) { return !will || hat === will || hat === 'beides'; }

  /* ---------- Verzeichnis ---------- */
  var f = $('#filter');
  if (f) {
    var karten = $$('#karten .karte'), FELDER = ['q', 'k', 'b', 'e', 'p'];
    var filtern = function () {
      var q = f.q.value.trim().toLowerCase().split(/\s+/).filter(Boolean), da = [];
      karten.forEach(function (k) {
        var d = k.dataset;
        var ok = q.every(function (w) { return treffer(d.suche, w); }) &&
          (!f.k.value || d.status === f.k.value) && (!f.b.value || d.branche === f.b.value) &&
          passtEinsatz(d.einsatz, f.e.value) && (!f.p.value || +d.von <= +f.p.value);
        k.hidden = !ok;
        if (ok) da.push(d.nr);
      });
      $('#zahl').textContent = da.length === karten.length ? da.length + ' Partner' : da.length + ' von ' + karten.length + ' Partnern';
      $('#leer').hidden = da.length > 0;
      var u = new URLSearchParams();
      FELDER.forEach(function (s) { if (f[s].value) u.set(s, f[s].value); });
      history.replaceState(null, '', location.pathname + (u.toString() ? '?' + u : '') + location.hash);
      document.dispatchEvent(new CustomEvent('treffer', { detail: da }));
    };
    var ein = new URLSearchParams(location.search);
    FELDER.forEach(function (s) { if (ein.get(s)) f[s].value = ein.get(s); });
    if (innerWidth > 860 || f.b.value || f.e.value || f.p.value) $('#mehr').open = true;
    f.addEventListener('input', filtern);
    f.addEventListener('submit', function (e) { e.preventDefault(); });
    $('#zurueck').addEventListener('click', function () { f.reset(); filtern(); f.q.focus(); });
    if (FELDER.some(function (s) { return ein.get(s); })) filtern();
  }

  /* ---------- Projektanfrage ---------- */
  var a = $('#anfrage');
  if (a) {
    var wahlen = $$('.wahl'), haken = function (w) { return $('input', w); };
    var gewaehlt = function () { return wahlen.filter(function (w) { return haken(w).checked; }); };
    var KURZ = ['ki', 'pc', 'nas', 'lan', 'seo', 'app'];
    var FUELL = /^(oder|für|unser|unsere|unseren|eine|einen|einer|eines|neues|neue|neuen|brauchen|bitte|haben|soll|sollen|auch|nicht|noch|büro|firma|firmen|arbeitsplätzen|kleine|kleinen|betrieb|betriebe)$/;
    var passen = function () {
      var w = a.projekt.value.toLowerCase().split(/[^a-zäöüß0-9-]+/).filter(function (x) { return KURZ.indexOf(x) > -1 || (x.length > 3 && !FUELL.test(x)); });
      var n = 0;
      wahlen.forEach(function (k) {
        var d = k.dataset;
        k.punkte = w.filter(function (x) { return treffer(d.suche, x); }).length + (a.branche.value && d.branche === a.branche.value ? 5 : 0);
        k.ok = passtEinsatz(d.einsatz, a.einsatz.value);
        if (k.ok && k.punkte > 0) n++;
      });
      wahlen.forEach(function (k) { k.hidden = !(k.ok && (!n || k.punkte > 0)) && !haken(k).checked; });
      wahlen.slice().sort(function (x, y) { return y.punkte - x.punkte; }).forEach(function (k, i) { k.style.order = i; });
      $('#passt').textContent = (n === 0 ? 'Diese Partner haben gerade Zeit.' : n === 1 ? '1 Partner passt und hat Zeit.' : n + ' Partner passen und haben Zeit.') + ' Wählen Sie bis zu 3 aus.';
    };
    var p = new URLSearchParams(location.search);
    if (p.get('branche')) a.branche.value = p.get('branche');
    wahlen.forEach(function (w) { if (w.dataset.nr === p.get('partner')) { haken(w).checked = true; a.branche.value = w.dataset.branche; } });
    passen();
    a.addEventListener('input', function (e) {
      if (e.target.name === 'partner' && gewaehlt().length > 3) {
        e.target.checked = false;
        $('#fehler').textContent = 'Sie können höchstens 3 Partner auswählen.';
        return;
      }
      $('#fehler').textContent = '';
      e.target.removeAttribute('aria-invalid');
      if (e.target.name !== 'partner') passen();
    });
    a.addEventListener('submit', function (e) {
      e.preventDefault();
      var leer = [
        [a.projekt, 'Beschreiben Sie kurz Ihr Projekt.', a.projekt.value.trim().length > 4],
        [a.elements.name, 'Geben Sie Ihren Namen an.', a.elements.name.value.trim().length > 1],
        [a.mail, 'Geben Sie eine gültige E-Mail-Adresse an.', a.mail.value && a.mail.checkValidity()],
        [$('.wahl:not([hidden]) input'), 'Wählen Sie mindestens einen Partner aus.', gewaehlt().length]
      ].find(function (x) { return !x[2]; });
      if (leer) {
        $('#fehler').textContent = leer[1];
        if (leer[0]) { if (leer[0].type !== 'checkbox') leer[0].setAttribute('aria-invalid', 'true'); leer[0].focus(); }
        return;
      }
      var ort = a.ort.value.trim();
      $('#an').textContent = 'An: ' + gewaehlt().map(function (w) { return w.dataset.name; }).join(', ');
      $('#brief').textContent = 'Guten Tag,\n\n' + a.projekt.value.trim() + '\n\nStart: ' + a.start.value + (ort ? '\nOrt: ' + ort : '') +
        (a.einsatz.value ? '\nEinsatz: ' + a.einsatz.selectedOptions[0].text : '') + '\n\nMit freundlichen Grüßen\n' + a.elements.name.value.trim() + '\n' + a.mail.value.trim();
      a.hidden = true;
      $('#fertig').hidden = false;
      $('#fertig').focus({ preventScroll: true });
      $('#fertig').scrollIntoView({ block: 'center' });
    });
    $('#aendern').addEventListener('click', function () { $('#fertig').hidden = true; a.hidden = false; a.projekt.focus(); });
  }
})();
