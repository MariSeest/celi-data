// Avvio della scena 3D: solo se il telefono la regge e chi visita non ha chiesto meno movimento o meno dati.
// Altrimenti resta il telefono statico già nella pagina.
function puoi() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (navigator.connection && navigator.connection.saveData) return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

async function parti() {
  const palco = document.querySelector('.hero .stage2');
  if (!palco || !puoi()) return;
  const box = document.createElement('div');
  box.className = 'hero3d';
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', "Un telefono con l'app Celì scansiona il codice a barre di una confezione di pasta senza glutine");
  palco.appendChild(box);
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;   // le schermate usano il font Manrope
    const { avvia } = await import('./hero3d.src.js');
    avvia(box);
    palco.classList.add('con3d');   // nasconde il telefono statico solo quando la scena è pronta
  } catch {
    box.remove();                   // qualcosa non va: resta il telefono statico
  }
}

const quando = () => ('requestIdleCallback' in window ? requestIdleCallback(parti, { timeout: 1500 }) : setTimeout(parti, 300));
if (document.readyState === 'complete') quando(); else window.addEventListener('load', quando, { once: true });
