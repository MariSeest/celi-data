// Impedisce che la pagina venga mostrata dentro un altro sito (clickjacking): se è incorniciata, si nasconde e prova a uscire.
if (window.top !== window.self) {
  document.documentElement.style.display = 'none';
  try { window.top.location = window.self.location.href; } catch (e) { /* cornice di un altro sito: resta nascosta */ }
}
