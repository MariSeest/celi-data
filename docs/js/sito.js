// Celì – animazioni in stile Apple: comparsa al passaggio, telefono che cresce, frase che si accende parola per parola,
// telefoni a ventaglio. Niente animazioni se l'utente preferisce meno movimento (la pagina resta completa e leggibile).
(function () {
  var ridotto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (ridotto || !('IntersectionObserver' in window)) return;
  var root = document.documentElement;
  root.classList.add('anim');

  // 1. comparsa a cascata
  var sel = 'section h2, .sub, .manifesto, .who > *, .feat, .panel-box, .plan, .faq details, .art section, .infob, .callout, .cardcta, .cbox, .tester .box';
  var els = Array.prototype.slice.call(document.querySelectorAll(sel)).filter(function (el) { return !el.closest('.shots'); });
  els.forEach(function (el) {
    el.classList.add('rv');
    var i = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
    el.style.setProperty('--d', Math.min(i, 6) * 80 + 'ms');
  });
  var io = new IntersectionObserver(function (voci) {
    voci.forEach(function (v) { if (v.isIntersecting) { v.target.classList.add('in'); io.unobserve(v.target); } });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
  els.forEach(function (el) { io.observe(el); });
  setTimeout(function () { els.forEach(function (el) { el.classList.add('in'); }); }, 4000);

  // 2. frase parola per parola
  var frase = document.querySelector('.parole');
  var parole = [];
  if (frase) {
    var testo = frase.textContent.trim();
    frase.setAttribute('aria-label', testo);
    frase.textContent = '';
    testo.split(/\s+/).forEach(function (w, i, tutte) {
      var s = document.createElement('span');
      s.className = 'w' + (/^(sai|subito)$/i.test(w.replace(/[^\wà-ù]/gi, '')) ? ' rosso' : '');
      s.setAttribute('aria-hidden', 'true');
      s.textContent = w + (i < tutte.length - 1 ? ' ' : '');
      frase.appendChild(s); parole.push(s);
    });
  }

  // 3. valori legati allo scorrimento (un solo calcolo per fotogramma)
  var hero = document.querySelector('.hero');
  var shots = document.querySelector('.shots');
  var stato = document.querySelector('.statement');
  var clamp = function (x) { return Math.max(0, Math.min(1, x)); };
  var occupato = false;
  function aggiorna() {
    occupato = false;
    var h = innerHeight;
    if (hero) { var r = hero.getBoundingClientRect(); hero.style.setProperty('--hp', clamp(1 - (r.bottom - h) / (h * 0.9)).toFixed(3)); }
    if (shots) { var s = shots.getBoundingClientRect(); shots.style.setProperty('--sp', clamp((h - s.top) / (h * 0.9)).toFixed(3)); }
    if (stato && parole.length) {
      var t = stato.getBoundingClientRect();
      var p = clamp((h * 0.85 - t.top) / (t.height + h * 0.2));
      var n = Math.round(p * parole.length);
      parole.forEach(function (w, i) { w.classList.toggle('on', i < n); });
    }
  }
  function pianifica() { if (!occupato) { occupato = true; requestAnimationFrame(aggiorna); } }
  addEventListener('scroll', pianifica, { passive: true });
  addEventListener('resize', pianifica);
  aggiorna();
})();
