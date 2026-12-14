// Celì – riquadro "Scarica l'app" nelle pagine che arrivano con un link (guida per chi ospita, scheda prodotto, scheda mensa).
// QUANDO LE APP SONO PUBBLICATE: incolla qui sotto i due link e pubblica. Tutte le pagine si aggiornano da sole.
var CELI_STORE = {
  android: '',   // es. https://play.google.com/store/apps/details?id=it.marialuisamele.celi
  ios: '',       // es. https://apps.apple.com/it/app/celi/id0000000000
};

(function () {
  var box = document.querySelectorAll('[data-scarica]');
  if (!box.length) return;
  var ua = navigator.userAgent || '';
  var mio = /android/i.test(ua) ? 'android' : /iphone|ipad|ipod/i.test(ua) ? 'ios' : '';
  var NOMI = { android: 'Google Play', ios: 'App Store' };
  var SOTTO = { android: 'Disponibile su', ios: 'Scarica su' };
  box.forEach(function (b) {
    var ordine = mio === 'ios' ? ['ios', 'android'] : ['android', 'ios'];   // prima lo store del telefono che sta leggendo
    var almenoUno = false;
    ordine.forEach(function (k) {
      var url = CELI_STORE[k];
      var el = document.createElement(url ? 'a' : 'span');
      el.className = 'sc-store' + (url ? '' : ' sc-presto') + (k === mio ? ' sc-mio' : '');
      if (url) { el.href = url; el.rel = 'noopener'; almenoUno = true; }
      var s1 = document.createElement('small'); s1.textContent = url ? SOTTO[k] : 'Presto su';
      var s2 = document.createElement('b'); s2.textContent = NOMI[k];
      el.appendChild(s1); el.appendChild(s2);
      b.appendChild(el);
    });
    if (!almenoUno) {
      var n = document.createElement('p'); n.className = 'sc-nota';
      n.textContent = 'L\'app è in arrivo: intanto trovi tutte le informazioni su celiapp.it.';
      b.parentNode.appendChild(n);
    }
  });
})();
