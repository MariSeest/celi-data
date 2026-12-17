// Avvio dello sfondo 3D su tutte le pagine pubbliche (le pagine legali e di servizio non lo caricano).
// Solo con WebGL, senza "riduci movimento" e senza risparmio dati; altrimenti il sito resta com'è.
function puoi() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (navigator.connection && navigator.connection.saveData) return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

async function parti() {
  if (!puoi()) return;
  const tela = document.createElement('canvas');
  tela.className = 'sfondo3d';
  tela.setAttribute('aria-hidden', 'true');
  // stile scritto qui: alcune pagine (prodotti e locali generati ogni settimana) non usano sito.css
  tela.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:-1;pointer-events:none;display:block';
  document.body.prepend(tela);
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const { avviaSfondo } = await import('./sfondo3d.src.js');
    const sfondo = avviaSfondo(tela);
    // lo sfondo della pagina passa dal body all'html, così la tela si vede dietro ai contenuti
    const fondo = getComputedStyle(document.body).backgroundColor;
    document.documentElement.style.background = fondo && fondo !== 'rgba(0, 0, 0, 0)' ? fondo : '#fff';
    document.body.style.background = 'transparent';
    document.documentElement.classList.add('con-sfondo3d');
    // nella home: fermo mentre è visibile la scena del telefono in alto
    const hero = document.querySelector('.hero');
    if (hero && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => sfondo.pausa(e.isIntersecting && e.intersectionRatio > 0.5), { threshold: [0, 0.5, 1] }).observe(hero);
  } catch {
    tela.remove();
  }
}
const quando = () => ('requestIdleCallback' in window ? requestIdleCallback(parti, { timeout: 2000 }) : setTimeout(parti, 400));
if (document.readyState === 'complete') quando(); else window.addEventListener('load', quando, { once: true });
