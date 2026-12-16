// Card per il ristorante aperta dal QR dell'app Celì.
// I dati sono nel link dopo il "#": il browser non li manda al server e questa pagina non fa richieste di rete.
(function () {
  var D = window.CARD_DATI, el = function (tag, testo, cls) { var e = document.createElement(tag); if (testo != null) e.textContent = testo; if (cls) e.className = cls; return e; };
  var card = document.getElementById('card'), box = document.getElementById('lingue');
  function leggi() {
    try {
      var b = location.hash.slice(1).replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      var bin = atob(b), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var d = JSON.parse(new TextDecoder().decode(bytes));
      return d && typeof d === 'object' ? d : null;
    } catch (e) { return null; }
  }
  var d = leggi(), codici = D.lingue.map(function (x) { return x[0]; });
  // Lingua: quella del telefono di chi apre il QR, se c'è; altrimenti inglese
  var pref = (navigator.languages || [navigator.language || 'en']).map(function (x) { return String(x).slice(0, 2).toLowerCase(); });
  var lingua = pref.filter(function (x) { return codici.indexOf(x) >= 0; })[0] || 'en';
  var lettere = function (s, lista) { return String(s || '').split('').map(function (ch) { return lista[ch.charCodeAt(0) - 97]; }).filter(Boolean); };

  function disegna() {
    document.documentElement.lang = lingua;
    box.textContent = '';
    D.lingue.forEach(function (x) {
      var b = el('button', x[0] === lingua ? x[1] + ' ' + x[2] : x[1]);
      b.type = 'button'; b.setAttribute('aria-pressed', String(x[0] === lingua)); b.setAttribute('aria-label', x[2]);
      b.onclick = function () { lingua = x[0]; disegna(); };
      box.appendChild(b);
    });
    card.textContent = '';
    if (!d) {
      card.className = 'err';
      card.appendChild(el('p', 'This card link is incomplete. Ask to open it again from the Celì app.'));
      return;
    }
    var F = D.frasi[lingua], nome = String(d.n || '').slice(0, 40) || '…';
    var voci = lettere(d.v, D.voci).map(function (v) { return v[lingua]; });
    var grav = d.g === '*' ? D.grav : lettere(d.g, D.grav);
    grav = d.g ? grav.map(function (v) { return v[lingua]; }) : [];
    var altro = String(d.a || '').slice(0, 120);
    document.title = 'Celì – ' + F.titolo;
    document.body.classList.toggle('bimbo', d.b === 1);
    if (d.b === 1) { var o = el('img', null, 'orsetto'); o.src = '/img/peluche-orso.svg'; o.alt = ''; card.appendChild(o); }
    card.appendChild(el('div', 'Celì · ' + F.titolo, 'kicker'));
    card.appendChild(el('h1', nome));
    card.appendChild(el('p', F.ciao.replace('{n}', nome) + (voci.length || altro ? ' ' + F.seria : '')));
    if (voci.length) {
      card.appendChild(el('h2', F.nonPosso));
      var t = el('div', null, 'tags'); voci.forEach(function (v) { t.appendChild(el('span', v)); }); card.appendChild(t);
    }
    if (altro) card.appendChild(el('p', F.anche + ': ' + altro));
    if (grav.length) {
      var g = el('div', null, 'grav'); g.appendChild(el('h2', F.gravidanza)); g.appendChild(el('p', F.incinta));
      var ul = el('ul'); grav.forEach(function (v) { ul.appendChild(el('li', v)); }); g.appendChild(ul); card.appendChild(g);
    }
    var chiavi = lettere(d.v, D.voci).map(function (v) { return v.k; });
    if (chiavi.indexOf('glutine') >= 0) card.appendChild(el('p', F.celiaca, 'nota'));
    var allergie = chiavi.some(function (k) { return k !== 'lattosio' && k !== 'vegano' && k !== 'vegetariano'; });
    if (allergie && d.t !== 'o') card.appendChild(el('p', F.tracce, 'nota'));
    if (d.t === 's' && chiavi.length) card.appendChild(el('p', F.sensibile, 'nota'));
    card.appendChild(el('p', F.grazie)).style.fontWeight = '700';
  }
  disegna();
}());
