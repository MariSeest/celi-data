// Celì – animazioni leggere: comparsa al passaggio, scanner nell'hero. Niente se l'utente preferisce meno movimento.
(function () {
  var ridotto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (ridotto || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('anim');
  var sel = 'section h2, .sub, .manifesto, .who > *, .feat, .shots figure, .panel-box, .plan, .faq details, .art section, .infob, .callout, .cardcta, .cbox, .tester .box';
  var els = Array.prototype.slice.call(document.querySelectorAll(sel));
  els.forEach(function (el) {
    el.classList.add('rv');
    var fratelli = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
    el.style.setProperty('--d', Math.min(fratelli, 6) * 70 + 'ms');   // effetto a cascata nelle griglie
  });
  var io = new IntersectionObserver(function (voci) {
    voci.forEach(function (v) { if (v.isIntersecting) { v.target.classList.add('in'); io.unobserve(v.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach(function (el) { io.observe(el); });
  // sicurezza: se qualcosa non viene osservato (stampa, salti con l'ancora), dopo 3 s mostra tutto
  setTimeout(function () { els.forEach(function (el) { el.classList.add('in'); }); }, 3000);
})();
