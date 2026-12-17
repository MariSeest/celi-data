// Compila la scena 3D della home: node scripts/hero3d/build.mjs  (serve: npm i three esbuild in una cartella qualsiasi,
// poi NODE_PATH=<cartella>/node_modules). Il risultato in docs/js/3d/ contiene solo le parti di three.js usate.
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import path from 'node:path';

// esbuild e three si cercano nella cartella indicata da NODE_PATH (oppure accanto a questo file)
const req = createRequire(process.env.NODE_PATH ? path.join(process.env.NODE_PATH, 'x.js') : import.meta.url);
const { build } = req('esbuild');

const qui = path.dirname(fileURLToPath(import.meta.url));
await build({
  entryPoints: { hero3d: path.join(qui, 'avvio.js'), sfondo3d: path.join(qui, 'sfondo.js') },
  bundle: true, minify: true, format: 'esm', target: 'es2020',
  // gli avvii (piccoli) e le parti con three.js (in comune, scaricate una volta sola e solo se il telefono può mostrarle)
  splitting: true, outdir: path.join(qui, '../../docs/js/3d'), entryNames: '[name]', chunkNames: 'parte-[hash]',
  legalComments: 'inline',
  nodePaths: process.env.NODE_PATH ? [process.env.NODE_PATH] : [],
  banner: { js: '/* Celì – scena 3D della home. Include three.js (https://threejs.org), © three.js authors, licenza MIT. */' },
});
console.log('docs/js/3d pronto');
