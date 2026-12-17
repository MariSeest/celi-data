// Sfondo 3D di tutto il sito: oggetti legati a Celì (confezioni, cartone del latte, zolletta, spiga, foglia,
// codice a barre, bollini del punteggio) che fluttuano dietro i contenuti, girano piano, scorrono con la pagina
// e seguono il puntatore. Una sola tela fissa dietro a tutto: si vede dove le sezioni non hanno uno sfondo pieno.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, BoxGeometry,
  CylinderGeometry, SphereGeometry, ConeGeometry, CanvasTexture, AmbientLight, DirectionalLight, SRGBColorSpace, MathUtils,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const ROSSO = '#C6283D';
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}
const mat = (o) => new MeshStandardMaterial({ roughness: 0.55, metalness: 0.05, transparent: true, opacity: 0.92, ...o });

function confezione(colore, scritta) {
  const fronte = tex(300, 400, (g, w, h) => {
    g.fillStyle = '#FFF8EE'; g.fillRect(0, 0, w, h);
    g.fillStyle = colore; g.fillRect(0, 0, w, 96);
    g.fillStyle = '#fff'; g.font = '800 40px Manrope, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(scritta, w / 2, 64);
    g.fillStyle = '#15161A'; let x = 80;
    for (let i = 0; i < 22; i++) { const l = 2 + (i * 7) % 5; if (i % 2 === 0) g.fillRect(x, 300, l * 2, 60); x += l * 2 + 2; }
  });
  const lato = mat({ color: 0xfff8ee });
  return new Mesh(new BoxGeometry(1, 1.35, 0.36), [lato, lato, lato, lato, mat({ map: fronte }), lato]);
}
function cartoneLatte() {
  const g = new Group();
  const fronte = tex(200, 300, (c, w, h) => {
    c.fillStyle = '#EAF4FF'; c.fillRect(0, 0, w, h); c.fillStyle = '#3B82C4'; c.fillRect(0, 170, w, 130);
    c.fillStyle = '#fff'; c.font = '800 34px Manrope, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('LATTE', w / 2, 230); c.font = '700 20px Manrope, system-ui, sans-serif'; c.fillText('senza lattosio', w / 2, 262);
  });
  const lato = mat({ color: 0xeaf4ff });
  g.add(new Mesh(new BoxGeometry(0.7, 1.1, 0.7), [lato, lato, lato, lato, mat({ map: fronte }), lato]));
  const tetto = new Mesh(new ConeGeometry(0.5, 0.32, 4), mat({ color: 0xeaf4ff }));
  tetto.position.y = 0.71; tetto.rotation.y = Math.PI / 4; g.add(tetto);
  return g;
}
function zolletta() { return new Mesh(new RoundedBoxGeometry(0.45, 0.45, 0.45, 3, 0.07), mat({ color: 0xffffff, roughness: 0.9 })); }
function foglia() {
  const m = new Mesh(new SphereGeometry(0.5, 20, 12), mat({ color: 0x5aa86b }));
  m.scale.set(0.45, 1, 0.12); return m;
}
function spiga() {
  const g = new Group(); const oro = mat({ color: 0xe2b04a });
  const stelo = new Mesh(new CylinderGeometry(0.025, 0.025, 1.6, 6), oro); stelo.position.y = -0.3; g.add(stelo);
  for (let i = 0; i < 7; i++) {
    for (const s of [-1, 1]) {
      const chicco = new Mesh(new SphereGeometry(0.11, 10, 8), oro);
      chicco.scale.set(0.7, 1.3, 0.7); chicco.position.set(s * 0.09, 0.15 + i * 0.17, 0); chicco.rotation.z = s * -0.5; g.add(chicco);
    }
  }
  return g;
}
function codiceBarre() {
  const t = tex(300, 150, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#15161A'; let x = 20;
    for (let i = 0; i < 40 && x < w - 20; i++) { const l = 1 + (i * 5) % 4; if (i % 2 === 0) g.fillRect(x, 16, l * 3, 100); x += l * 3 + 3; }
    g.font = '600 18px monospace'; g.textAlign = 'center'; g.fillText('8 001234 567895', w / 2, 138);
  });
  return new Mesh(new RoundedBoxGeometry(1.1, 0.56, 0.06, 2, 0.04), [mat({ color: 0xffffff }), mat({ color: 0xffffff }), mat({ color: 0xffffff }), mat({ color: 0xffffff }), mat({ map: t }), mat({ color: 0xffffff })]);
}
function bollino(n, colore) {
  const t = tex(256, 256, (g, w) => {
    g.fillStyle = colore; g.fillRect(0, 0, w, w);
    g.fillStyle = '#fff'; g.font = '800 110px Manrope, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), w / 2, w / 2 + 6);
  });
  const lato = mat({ color: colore });
  const m = new Mesh(new CylinderGeometry(0.42, 0.42, 0.1, 40), [lato, mat({ map: t }), lato]);
  m.rotation.x = Math.PI / 2; return m;
}

export function avviaSfondo(tela) {
  const renderer = new WebGLRenderer({ canvas: tela, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const scena = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 60);
  camera.position.z = 14;
  scena.add(new AmbientLight(0xffffff, 1.4));
  const sole = new DirectionalLight(0xffffff, 1.4); sole.position.set(4, 6, 8); scena.add(sole);
  const rosa = new DirectionalLight(0xffd3da, 0.5); rosa.position.set(-6, -3, 4); scena.add(rosa);

  const stretto = window.innerWidth < 820;
  const fabbriche = [
    () => confezione(ROSSO, 'Pasta'), () => cartoneLatte(), () => zolletta(), () => spiga(), () => foglia(),
    () => codiceBarre(), () => bollino(92, '#1F8A4C'), () => confezione('#E8A33D', 'Biscotti'), () => bollino(78, '#D99A1A'),
    () => zolletta(), () => foglia(), () => confezione('#3B82C4', 'Cereali'),
    () => spiga(), () => cartoneLatte(), () => bollino(85, '#1F8A4C'), () => codiceBarre(),
  ];
  const quanti = stretto ? 7 : fabbriche.length;   // 16 sul computer, 7 sul telefono
  const ALTEZZA = 24;            // gli oggetti stanno in una "colonna" alta 24 unità che si ripete scorrendo
  const oggetti = [];
  for (let i = 0; i < quanti; i++) {
    const o = fabbriche[i]();
    const lato = i % 2 === 0 ? -1 : 1;
    // sempre ai bordi dello schermo (in parte fuori), mai in mezzo al testo; sul telefono più piccoli
    const f = MathUtils.randFloat(0.74, 0.97);
    const s = (stretto ? 0.6 : 0.95) * MathUtils.randFloat(0.85, 1.2);
    o.scale.multiplyScalar(s);
    o.userData = {
      lato, f, y0: (i / quanti) * ALTEZZA - ALTEZZA / 2, z: MathUtils.randFloat(-4, 1),
      vel: MathUtils.randFloat(0.25, 0.55),           // quanto scorre rispetto alla pagina (parallasse)
      rot: new Float32Array([MathUtils.randFloat(-0.4, 0.4), MathUtils.randFloat(-0.5, 0.5), MathUtils.randFloat(-0.3, 0.3)]),
      fase: Math.random() * Math.PI * 2,
    };
    o.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    scena.add(o); oggetti.push(o);
  }

  // metà della larghezza visibile alla profondità z: serve a tenere gli oggetti sui bordi
  let tanMeta = 0;
  const metaLarghezza = (z) => tanMeta * (camera.position.z - z) * camera.aspect;
  const misura = () => {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
    tanMeta = Math.tan(MathUtils.degToRad(camera.fov / 2));
  };
  misura(); window.addEventListener('resize', misura, { passive: true });

  const mira = { x: 0, y: 0 }, ora = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => { mira.x = e.clientX / window.innerWidth - 0.5; mira.y = e.clientY / window.innerHeight - 0.5; }, { passive: true });
  let ultimoScroll = window.scrollY, spinta = 0;

  let ultimo = performance.now();
  const disegna = (t) => {
    const dt = Math.min(0.05, (t - ultimo) / 1000); ultimo = t;
    const sy = window.scrollY;
    spinta += ((sy - ultimoScroll) * 0.004 - spinta) * 0.12; ultimoScroll = sy;   // la velocità di scorrimento fa girare un po' di più
    ora.x += (mira.x - ora.x) * 0.04; ora.y += (mira.y - ora.y) * 0.04;
    for (const o of oggetti) {
      const u = o.userData;
      let y = u.y0 + sy * 0.01 * u.vel + Math.sin(t / 1800 + u.fase) * 0.25;
      y = ((y + ALTEZZA / 2) % ALTEZZA + ALTEZZA) % ALTEZZA - ALTEZZA / 2;    // ricompare dall'altra parte
      o.position.set(u.lato * metaLarghezza(u.z) * u.f + ora.x * 0.6, y - ora.y * 0.5, u.z);
      o.rotation.x += (u.rot[0] + spinta) * dt;
      o.rotation.y += (u.rot[1] + spinta * 0.6) * dt;
      o.rotation.z += u.rot[2] * dt;
    }
    renderer.render(scena, camera);
  };
  let attivo = false, bloccato = false;
  const accendi = () => {
    const si = !document.hidden && !bloccato;
    if (si === attivo) return; attivo = si; ultimo = performance.now();
    renderer.setAnimationLoop(si ? disegna : null);
  };
  document.addEventListener('visibilitychange', accendi);
  accendi();
  // Nella home, mentre si vede il telefono 3D in alto, lo sfondo si ferma: un solo disegno alla volta
  return { pausa(v) { bloccato = v; accendi(); } };
}
