// =============================================================
// Capturas de pantalla de cada capítulo (para los documentos Word)
// -------------------------------------------------------------
// Abre dist/NeuroCredito.html en Microsoft Edge sin ventana y lo
// controla con el protocolo de depuración (CDP): desplaza la página
// hasta cada capítulo, espera las animaciones y guarda una imagen.
// Uso: node scripts/capturas.mjs   (antes: npm run build:unico)
// Las imágenes quedan en documentos/capturas/.
// =============================================================
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const EDGE = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
].find(existsSync);
if (!EDGE) throw new Error('No se encontró Microsoft Edge.');
const archivo = resolve('dist', 'NeuroCredito.html');
if (!existsSync(archivo)) throw new Error('Falta dist/NeuroCredito.html: corre npm run build:unico.');
const salida = resolve('documentos', 'capturas');
mkdirSync(salida, { recursive: true });

const PUERTO = 9333;
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const edge = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars',
  `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${join(tmpdir(), 'neurocredito-capturas')}`,
  '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });

let objetivo;
for (let k = 0; k < 50 && !objetivo; k++) {
  await esperar(200);
  try {
    const lista = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json();
    objetivo = lista.find((t) => t.type === 'page');
  } catch { /* todavía arrancando */ }
}
if (!objetivo) throw new Error('Edge no abrió el puerto de depuración.');

const ws = new WebSocket(objetivo.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pendientes = new Map();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pendientes.has(m.id)) { pendientes.get(m.id)(m); pendientes.delete(m.id); }
});
const cdp = (method, params = {}) => new Promise((r) => { id++; pendientes.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const evaluar = async (expresion) => {
  const r = await cdp('Runtime.evaluate', { expression: `(async () => { ${expresion} })()`, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'error en la página');
  return r.result?.result?.value;
};

await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1.5, mobile: false });
await cdp('Page.enable');
await cdp('Page.navigate', { url: pathToFileURL(archivo).href });
await esperar(3500);
await evaluar(`
  document.documentElement.style.scrollBehavior = 'auto';
  const s = document.createElement('style');
  s.textContent = '.revelar{opacity:1!important;transform:none!important;transition:none!important}';
  document.head.append(s);`);

const ir = (selector) => `document.querySelector('${selector}').scrollIntoView({ block: 'start' });`;
const capturas = [
  ['01-portada', `window.scrollTo(0, 0);`, 2500],
  ['02-reto', ir('#reto'), 2500],
  ['03-regla', ir('.reto-regla'), 1500],
  ['04-datos', ir('#datos'), 2500],
  ['05-normalizacion', ir('.datos-normalizacion'), 1500],
  ['06-fuera', ir('.fuera'), 1200],
  ['07-red-epoca0', ir('#red'), 2500],
  ['08-red-entrenada', `${ir('#red')} document.getElementById('b-entrenar').click();
     await new Promise((r) => setTimeout(r, 12000)); document.getElementById('b-entrenar').click();`, 1500],
  ['09-curvas', ir('.lab-cuerpo'), 1200],
  ['10-cliente', `${ir('#cliente')} document.querySelector('[data-ejemplo="malo"]').click();`, 5000],
  ['11-decision', ir('#decision'), 2500],
  ['12-indicadores-matriz', ir('.dec-indicadores'), 1500],
  ['13-costo', ir('.dec-costo'), 1500],
  ['14-comparacion', ir('#comparacion'), 2000],
  ['15-equidad', ir('#equidad'), 2000],
  ['16-conclusiones', ir('#conclusiones'), 2500],
  ['17-ideas', ir('.ideas'), 1200],
  ['18-pie', ir('.pie'), 1200],
];
for (const [nombre, accion, espera] of capturas) {
  await evaluar(accion);
  await esperar(espera);
  const { result } = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
  writeFileSync(join(salida, `${nombre}.jpg`), Buffer.from(result.data, 'base64'));
  console.log('✓', nombre);
}
const epoca = await evaluar(`return document.querySelector('.indicador')?.textContent.replace(/\\s+/g, ' ').trim();`);
console.log('Laboratorio al capturar:', epoca);
ws.close();
edge.kill();
