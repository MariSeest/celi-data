// Scena 3D della home di celiapp.it: un telefono con le schermate vere dell'app e una confezione che viene scansionata.
// Sorgente: si compila con  node scripts/hero3d/build.mjs  → docs/js/hero3d.js (three.js incluso, licenza MIT).
// Regole: niente CDN (CSP script-src 'self'), niente modelli .glb (geometrie fatte nel codice, immagini già sul sito),
// si attiva solo con WebGL, senza "riduci movimento" e senza risparmio dati; altrimenti resta il telefono statico.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, PlaneGeometry,
  BoxGeometry, CanvasTexture, AmbientLight, DirectionalLight, SRGBColorSpace, AdditiveBlending, MathUtils,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const ROSSO = '#C6283D';

function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// Fronte della confezione: marchio di fantasia, "Senza glutine" e codice a barre
function fronteConfezione() {
  return canvas(600, 800, (g, w, h) => {
    g.fillStyle = '#FFF8EE'; g.fillRect(0, 0, w, h);
    g.fillStyle = ROSSO; g.fillRect(0, 0, w, 170);
    g.fillStyle = '#fff'; g.font = '800 64px Manrope, system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('Fusilli', w / 2, 112);
    g.fillStyle = '#15161A'; g.font = '700 40px Manrope, system-ui, sans-serif';
    g.fillText('di mais e riso', w / 2, 240);
    // bollino "senza glutine"
    g.strokeStyle = '#1F8A4C'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, 380, 92, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#1F8A4C'; g.font = '800 34px Manrope, system-ui, sans-serif'; g.fillText('SENZA', w / 2, 372); g.fillText('GLUTINE', w / 2, 412);
    // fusilli stilizzati
    g.strokeStyle = '#E8B04A'; g.lineWidth = 16; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      for (let k = 0; k <= 40; k++) { const x = 120 + i * 140 + Math.sin(k / 3) * 18, y = 500 + k * 2.6; k ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
    // codice a barre
    g.fillStyle = '#fff'; rr(g, 140, 640, 320, 130, 10); g.fill();
    g.fillStyle = '#15161A';
    let x = 160; const larghezze = [3, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 2, 1];
    for (const [i, l] of larghezze.entries()) { if (i % 2 === 0) g.fillRect(x, 655, l * 4, 85); x += l * 4 + 4; if (x > 440) break; }
    g.font = '600 18px monospace'; g.fillText('8 001234 567895', w / 2, 760);
  });
}
function latoConfezione() {
  return canvas(200, 800, (g, w, h) => { g.fillStyle = '#FFF8EE'; g.fillRect(0, 0, w, h); g.fillStyle = ROSSO; g.fillRect(0, 0, w, 170); });
}
// Maschera con gli angoli arrotondati per lo schermo
function mascheraSchermo() {
  return canvas(462, 1000, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; rr(g, 0, 0, w, h, 52); g.fill(); });
}
// Bollino del punteggio che compare dopo la scansione
function bollino() {
  return canvas(256, 256, (g, w) => {
    g.fillStyle = '#1F8A4C'; g.beginPath(); g.arc(w / 2, w / 2, 118, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.font = '800 104px Manrope, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('92', w / 2, w / 2 + 6);
  });
}
// Schermate dell'app disegnate qui, con lo stile attuale (gli screenshot vecchi avevano la grafica precedente)
const W = 462, H = 1000, INK = '#15161A', MUT = '#6B6E76';
function barraSotto(g) {
  g.fillStyle = '#fff'; g.fillRect(0, H - 92, W, 92); g.fillStyle = '#EDEDF0'; g.fillRect(0, H - 92, W, 2);
  g.fillStyle = MUT; g.font = '600 15px Manrope, system-ui, sans-serif'; g.textAlign = 'center';
  [['Prodotti', 52], ['Buoni', 140], ['Locali', 322], ['Altro', 410]].forEach(([t, x]) => g.fillText(t, x, H - 30));
  g.fillStyle = ROSSO; rr(g, W / 2 - 34, H - 118, 68, 68, 20); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineCap = 'round';
  [[-14, -14, -14, -4], [-14, -14, -4, -14], [14, -14, 14, -4], [14, -14, 4, -14], [-14, 14, -14, 4], [-14, 14, -4, 14], [14, 14, 14, 4], [14, 14, 4, 14], [-8, 0, 8, 0]]
    .forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(W / 2 + a, H - 84 + b); g.lineTo(W / 2 + c, H - 84 + d); g.stroke(); });
}
function schermataScan() {
  return canvas(W, H, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.fillStyle = ROSSO; g.font = '800 34px Manrope, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText('Celì.', 28, 82);
    g.fillStyle = INK; g.font = '800 30px Manrope, system-ui, sans-serif'; g.fillText('Ciao!', 28, 150);
    g.fillStyle = MUT; g.font = '500 18px Manrope, system-ui, sans-serif'; g.fillText('Cosa metti nel carrello oggi?', 28, 182);
    g.fillStyle = '#0D0D10'; rr(g, 24, 212, W - 48, 470, 30); g.fill();
    g.strokeStyle = '#E0354C'; g.lineWidth = 7; g.lineCap = 'round';
    const [x0, y0, x1, y1] = [86, 330, W - 86, 560];
    [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]].forEach(([x, y, a, b]) => { g.beginPath(); g.moveTo(x, y + 38 * b); g.lineTo(x, y); g.lineTo(x + 38 * a, y); g.stroke(); });
    g.fillStyle = 'rgba(255,255,255,.12)'; rr(g, 120, 620, W - 240, 40, 20); g.fill();
    g.fillStyle = '#fff'; g.font = '600 15px Manrope, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('Inquadra il codice a barre', W / 2, 646);
    g.strokeStyle = '#EDEDF0'; g.lineWidth = 2; rr(g, 24, 712, W - 48, 58, 14); g.stroke();
    g.fillStyle = MUT; g.font = '500 17px Manrope, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText('Oppure scrivi il codice EAN', 44, 748);
    g.fillStyle = INK; g.font = '700 18px Manrope, system-ui, sans-serif'; g.fillText('Ultimi scansionati', 28, 820);
    g.fillStyle = '#FFF5F5'; rr(g, 24, 838, W - 48, 50, 14); g.fill();
    g.fillStyle = '#1F8A4C'; g.font = '800 18px Manrope, system-ui, sans-serif'; g.fillText('92', 44, 870);
    g.fillStyle = INK; g.font = '600 17px Manrope, system-ui, sans-serif'; g.fillText('Grissini al rosmarino', 90, 870);
    barraSotto(g);
  });
}
function schermataRisultato() {
  return canvas(W, H, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.fillStyle = INK; g.font = '700 22px Manrope, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText('←  Risultato', 28, 80);
    g.fillStyle = INK; g.font = '800 30px Manrope, system-ui, sans-serif'; g.fillText('Fusilli di mais e riso', 28, 150);
    g.fillStyle = MUT; g.font = '500 17px Manrope, system-ui, sans-serif'; g.fillText('EAN 8 001234 567895', 28, 180);
    // anello del punteggio
    const cx = W / 2, cy = 330;
    g.lineWidth = 22; g.strokeStyle = '#E7F5EC'; g.beginPath(); g.arc(cx, cy, 100, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#1F8A4C'; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, 100, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.92); g.stroke();
    g.fillStyle = INK; g.font = '800 56px Manrope, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('92', cx, cy + 14);
    g.fillStyle = '#1F8A4C'; g.font = '700 20px Manrope, system-ui, sans-serif'; g.fillText('Adatto a te', cx, cy + 140);
    const riga = (y, titolo, chip, coloreChip, fondoChip, testo) => {
      g.strokeStyle = '#EDEDF0'; g.lineWidth = 2; rr(g, 24, y, W - 48, 128, 18); g.stroke();
      g.textAlign = 'left'; g.fillStyle = ROSSO; g.font = '700 17px Manrope, system-ui, sans-serif'; g.fillText(titolo, 44, y + 38);
      g.font = '700 15px Manrope, system-ui, sans-serif'; const lw = g.measureText(chip).width + 24;
      g.fillStyle = fondoChip; rr(g, W - 44 - lw, y + 18, lw, 30, 15); g.fill();
      g.fillStyle = coloreChip; g.fillText(chip, W - 32 - lw, y + 39);
      g.fillStyle = MUT; g.font = '500 16px Manrope, system-ui, sans-serif';
      testo.forEach((t, i) => g.fillText(t, 44, y + 76 + i * 24));
    };
    riga(520, 'Senza glutine', 'Senza glutine', '#1F8A4C', '#E7F5EC', ['Dichiarato in etichetta: per legge al', 'massimo 20 mg/kg di glutine']);
    riga(664, 'Senza lattosio', 'Probabile', '#9A6B00', '#FFF3D6', ['Nessun ingrediente con lattosio,', 'ma nessuna garanzia del produttore']);
    g.fillStyle = MUT; g.font = '500 14px Manrope, system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('Informazioni indicative: controlla sempre l\'etichetta', W / 2, 830);
    barraSotto(g);
  });
}

// Ombra morbida sotto la scena
function ombra() {
  return canvas(256, 128, (g, w, h) => {
    g.setTransform(1, 0, 0, 0.5, 0, 0);
    const r = g.createRadialGradient(w / 2, h, 2, w / 2, h, w / 2 - 4);
    r.addColorStop(0, 'rgba(110,20,35,.30)'); r.addColorStop(1, 'rgba(110,20,35,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h * 2);
  });
}

export function avvia(contenitore) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const tela = renderer.domElement;
  tela.setAttribute('aria-hidden', 'true');
  tela.className = 'hero3d-tela';
  contenitore.appendChild(tela);

  const scena = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.2, 11);

  scena.add(new AmbientLight(0xffffff, 1.5));
  const sole = new DirectionalLight(0xffffff, 1.6); sole.position.set(3, 5, 6); scena.add(sole);
  const rosa = new DirectionalLight(0xffc9d2, 0.6); rosa.position.set(-5, -2, 3); scena.add(rosa);

  const tutto = new Group(); scena.add(tutto);

  // Telefono
  const telefono = new Group();
  const corpo = new Mesh(new RoundedBoxGeometry(2.1, 4.38, 0.24, 6, 0.3), new MeshStandardMaterial({ color: 0x15161a, metalness: 0.35, roughness: 0.38 }));
  telefono.add(corpo);
  const schermate = [schermataScan(), schermataRisultato()];
  const schermo = new Mesh(new PlaneGeometry(1.92, 4.16), new MeshBasicMaterial({ map: schermate[0], alphaMap: mascheraSchermo(), alphaTest: 0.5 }));
  schermo.position.z = 0.125;
  telefono.add(schermo);
  telefono.position.set(0.7, 0.15, 0);
  telefono.rotation.set(0.04, -0.28, 0.07);
  tutto.add(telefono);

  // Confezione
  const fronte = fronteConfezione(), lato = latoConfezione();
  const mLato = new MeshStandardMaterial({ map: lato, roughness: 0.7 });
  const mBianco = new MeshStandardMaterial({ color: 0xfff8ee, roughness: 0.7 });
  const confezione = new Mesh(new BoxGeometry(1.5, 2.0, 0.5), [mLato, mLato, mBianco, mBianco, new MeshStandardMaterial({ map: fronte, roughness: 0.6 }), mBianco]);
  confezione.position.set(-1.45, -0.75, 1.1);
  confezione.rotation.set(-0.06, 0.42, -0.05);
  tutto.add(confezione);

  // Laser rosso che passa sul codice a barre
  const laser = new Mesh(new PlaneGeometry(1.0, 0.035), new MeshBasicMaterial({ color: 0xff2d4b, transparent: true, opacity: 0.95, blending: AdditiveBlending, depthWrite: false }));
  laser.position.set(0, 0, 0.255);
  confezione.add(laser);
  const alone = new Mesh(new PlaneGeometry(1.1, 0.16), new MeshBasicMaterial({ color: 0xff2d4b, transparent: true, opacity: 0.08, blending: AdditiveBlending, depthWrite: false }));
  alone.position.z = 0.254; confezione.add(alone);

  // Bollino del punteggio
  const badge = new Mesh(new PlaneGeometry(0.85, 0.85), new MeshBasicMaterial({ map: bollino(), transparent: true, depthWrite: false }));
  badge.position.set(1.65, 1.5, 0.7);
  tutto.add(badge);

  // Ombra
  const piano = new Mesh(new PlaneGeometry(6, 1.6), new MeshBasicMaterial({ map: ombra(), transparent: true, depthWrite: false }));
  piano.rotation.x = -Math.PI / 2; piano.position.set(-0.2, -2.55, 0.4); piano.scale.set(0.8, 1, 1);
  tutto.add(piano);

  // Dimensioni
  const misura = () => {
    const w = contenitore.clientWidth || 1, h = contenitore.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const stretto = w / h < 0.8;
    camera.position.z = stretto ? 14 : 11;   // su telefono allontana un po' la scena
    tutto.position.x = stretto ? 0.3 : 0;    // e la sposta a destra perché la confezione non esca dal bordo
    camera.updateProjectionMatrix();
  };
  misura();
  new ResizeObserver(misura).observe(contenitore);

  // Il puntatore inclina leggermente la scena (niente rotazione continua)
  const mira = { x: 0, y: 0 }, ora = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    mira.x = (e.clientX / window.innerWidth - 0.5) * 2;
    mira.y = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  // Ciclo di 6 s: il laser scansiona, lo schermo passa al risultato, compare il bollino
  const CICLO = 6000;
  let inizio = performance.now(), attivo = false;
  const disegna = (t) => {
    const p = ((t - inizio) % CICLO) / CICLO;
    const scansione = p < 0.42;
    laser.visible = alone.visible = scansione;
    if (scansione) { const y = -0.62 + Math.sin(p / 0.42 * Math.PI * 2) * 0.17; laser.position.y = y; alone.position.y = y; }
    schermo.material.map = scansione ? schermate[0] : schermate[1];
    const b = MathUtils.clamp((p - 0.45) / 0.08, 0, 1) * (p > 0.92 ? MathUtils.clamp((1 - p) / 0.08, 0, 1) : 1);
    badge.scale.setScalar(0.001 + b);
    badge.material.opacity = b;
    ora.x += (mira.x - ora.x) * 0.05; ora.y += (mira.y - ora.y) * 0.05;
    tutto.rotation.y = ora.x * 0.18;
    tutto.rotation.x = ora.y * 0.08;
    tutto.position.y = Math.sin(t / 1400) * 0.06;
    confezione.position.y = -0.75 + Math.sin(t / 1100 + 1) * 0.05;
    renderer.render(scena, camera);
  };
  const accendi = (si) => {
    if (si === attivo) return;
    attivo = si;
    renderer.setAnimationLoop(si ? disegna : null);
  };
  // Disegna solo quando la parte in alto si vede e la scheda è aperta
  let visibile = true;
  new IntersectionObserver(([e]) => { visibile = e.isIntersecting; accendi(visibile && !document.hidden); }).observe(contenitore);
  document.addEventListener('visibilitychange', () => accendi(visibile && !document.hidden));
  accendi(true);
  return renderer;
}
