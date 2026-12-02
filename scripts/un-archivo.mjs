// =============================================================
// Versión en UN SOLO ARCHIVO HTML (plan B para el salón de clase)
// -------------------------------------------------------------
// Toma lo que deja `vite build` en dist/ y lo mete todo dentro de
// dist/NeuroCredito.html: el JavaScript, el CSS y las tipografías
// (como base64). Ese archivo se abre con doble clic, sin servidor,
// sin instalar nada y sin internet.
//
// Uso:  npm run build:unico   (compila y luego ejecuta este script)
//
// Detalles:
// · Un <script type="module"> escrito dentro del HTML sí funciona al
//   abrir el archivo con file:// (los módulos en archivos aparte no).
// · Solo se incluyen las tipografías latinas (latin y latin-ext): el
//   español no usa cirílico, griego ni vietnamita.
// · Sin dependencias nuevas: solo Node.
// =============================================================
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(raiz, 'dist');
const SUBCONJUNTOS_FUERA = /(cyrillic|greek|vietnamese)/;

let html = readFileSync(join(dist, 'index.html'), 'utf8');

// ---------- CSS ----------
const enlaceCss = html.match(/<link rel="stylesheet"[^>]*href="\.\/(assets\/[^"]+\.css)"[^>]*>/);
if (!enlaceCss) throw new Error('No se encontró la hoja de estilos en dist/index.html. ¿Corrió vite build?');
const carpetaCss = dirname(join(dist, enlaceCss[1]));
let css = readFileSync(join(dist, enlaceCss[1]), 'utf8');

// Quitar las @font-face de alfabetos que no se usan
let quitadas = 0;
css = css.replace(/@font-face\{[^}]*\}/g, (bloque) => {
  if (SUBCONJUNTOS_FUERA.test(bloque)) { quitadas++; return ''; }
  return bloque;
});
// Incrustar las tipografías restantes
let incrustadas = 0;
css = css.replace(/url\(\.\/([^)]+\.woff2)\)/g, (_, archivo) => {
  incrustadas++;
  const datos = readFileSync(join(carpetaCss, archivo)).toString('base64');
  return `url(data:font/woff2;base64,${datos})`;
});
if (/url\(\.\//.test(css)) throw new Error('Quedó una url() relativa sin incrustar en el CSS.');

// ---------- JavaScript ----------
const etiquetaJs = html.match(/<script type="module"[^>]*src="\.\/(assets\/[^"]+\.js)"[^>]*><\/script>/);
if (!etiquetaJs) throw new Error('No se encontró el script en dist/index.html.');
// "</script" dentro del código cerraría la etiqueta antes de tiempo
const js = readFileSync(join(dist, etiquetaJs[1]), 'utf8').replace(/<\/script/gi, '<\\/script');

// ---------- Armar ----------
// Se usan funciones en replace() para que los "$" del código no se interpreten
html = html
  .replace(enlaceCss[0], () => `<style>\n${css}\n</style>`)
  .replace(etiquetaJs[0], () => `<script type="module">\n${js}\n</script>`);

const salida = join(dist, 'NeuroCredito.html');
writeFileSync(salida, html);
const mb = (statSync(salida).size / 1024 / 1024).toFixed(2);
console.log(`Listo: dist/NeuroCredito.html (${mb} MB) · ${incrustadas} tipografías incrustadas, ${quitadas} sin usar omitidas.`);
console.log('Se abre con doble clic; no necesita servidor ni internet.');
