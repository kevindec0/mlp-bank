// =============================================================
// Fondo animado: los 1.000 clientes reales como partículas
// -------------------------------------------------------------
// Cada punto es un cliente del dataset, coloreado según si pagó
// (verde azulado) o no (magenta). Al cambiar de capítulo los puntos
// viajan a una nueva forma, construida con sus datos reales:
//   nube        portada: un anillo que gira despacio
//   final       08 conclusiones: el mismo anillo, más tenue para leer
//   cuadricula  01 el reto: 1.000 cuadritos, 70 % / 30 %
//   dispersion  02 los datos: duración (x) vs. monto (y) en z-score
//   capas       03–04 la red: puntos que fluyen por las 76 conexiones
//   riesgo      05–07 la decisión: cada cliente según la probabilidad
//               de impago que le da la red pre-entrenada
// Con "reducir movimiento" se dibuja quieto. Se pausa si la pestaña
// no está visible.
// =============================================================
import { datos, redPreentrenada } from './estado.js';
import { COLORES } from './tema.js';

const CAPAS = [8, 6, 4, 1];
const OPACIDAD = { nube: 0.7, cuadricula: 0.5, dispersion: 0.55, capas: 0.45, riesgo: 0.5, final: 0.3 };

export function iniciarFondo(lienzo) {
  const ctx = lienzo.getContext('2d');
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const azar = mulberry32(7);

  // ---------- Datos de cada partícula ----------
  const iDur = datos.variables.findIndex((v) => v.clave === 'duracion');
  const iMonto = datos.variables.findIndex((v) => v.clave === 'monto');
  const orden = [...datos.clientes].sort((a, b) => a.malo - b.malo || a.id - b.id); // buenos primero (cuadrícula)
  const posicionCuadricula = new Map(orden.map((c, k) => [c.id, k]));
  const p = datos.clientes.map((c) => ({
    malo: c.malo === 1,
    zDur: c.x[iDur] + (azar() - 0.5) * 0.25,
    zMonto: c.x[iMonto],
    prob: redPreentrenada.predecir(c.x),
    k: posicionCuadricula.get(c.id),
    // nube
    angulo: azar() * Math.PI * 2,
    radio: 0.62 + gauss(azar) * 0.16,
    alto: gauss(azar) * 0.06,
    giro: 0.6 + azar() * 0.8,
    // capas y riesgo
    arista: Math.floor(azar() * 76),
    avance: azar(),
    jitter: gauss(azar),
    demora: azar() * 450,
    x: 0, y: 0, tam: 1,
  }));

  // Las 76 conexiones de la red 8 → 6 → 4 → 1 (índices de neuronas)
  const aristas = [];
  for (let l = 0; l < CAPAS.length - 1; l++) {
    for (let i = 0; i < CAPAS[l]; i++) for (let j = 0; j < CAPAS[l + 1]; j++) aristas.push([l, i, l + 1, j]);
  }

  // ---------- Tamaño ----------
  let ancho = 0;
  let alto = 0;
  let dpr = 1;
  function medir() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    ancho = window.innerWidth;
    alto = window.innerHeight;
    lienzo.width = Math.round(ancho * dpr);
    lienzo.height = Math.round(alto * dpr);
  }

  // ---------- Formas ----------
  const neurona = (l, i) => {
    const x0 = ancho < 900 ? 0.12 : 0.52;
    const x = ancho * (x0 + (ancho < 900 ? 0.25 : 0.14) * l);
    const n = CAPAS[l];
    const y = alto * (0.5 + (n === 1 ? 0 : (i / (n - 1) - 0.5) * 0.62));
    return [x, y];
  };
  const formas = {
    nube(q, t) {
      const angosta = ancho < 900;
      const rx = Math.min(ancho * (angosta ? 0.46 : 0.36), alto * 0.95);
      const ry = rx * 0.38;
      const a = q.angulo + t * 0.000045 * q.giro;
      const z = Math.sin(a);
      return [ancho * (angosta ? 0.5 : 0.64) + Math.cos(a) * rx * q.radio, alto * 0.56 + z * ry * q.radio + q.alto * alto, 0.75 + (z + 1) * 0.45];
    },
    cuadricula(q) {
      const columnas = 50;
      const filas = 20;
      const lado = Math.min((ancho * (ancho < 900 ? 0.9 : 0.42)) / columnas, (alto * 0.5) / filas);
      const x0 = ancho < 900 ? (ancho - lado * columnas) / 2 : ancho * 0.54;
      const y0 = alto * 0.5 - (lado * filas) / 2;
      const col = Math.floor(q.k / filas);
      const fila = q.k % filas;
      return [x0 + col * lado + lado / 2, y0 + fila * lado + lado / 2, 1.25];
    },
    dispersion(q) {
      const x0 = ancho < 900 ? 0.08 : 0.5;
      const x = ancho * (x0 + ((Math.max(-2, Math.min(3.2, q.zDur)) + 2) / 5.2) * (ancho < 900 ? 0.84 : 0.45));
      const y = alto * (0.85 - ((Math.max(-2.6, Math.min(2.6, q.zMonto)) + 2.6) / 5.2) * 0.65);
      return [x, y, 1.1];
    },
    capas(q, t) {
      const [l1, i1, l2, i2] = aristas[q.arista];
      const [xa, ya] = neurona(l1, i1);
      const [xb, yb] = neurona(l2, i2);
      const s = (q.avance + t * 0.00012) % 1;
      return [xa + (xb - xa) * s, ya + (yb - ya) * s + q.jitter * 2, 1];
    },
    riesgo(q) {
      const x = ancho * (0.06 + 0.88 * q.prob);
      const y = alto * ((q.malo ? 0.78 : 0.62) + q.jitter * 0.035);
      return [x, y, 1.1];
    },
  };
  formas.final = formas.nube;

  // ---------- Animación ----------
  let forma = 'nube';
  let opacidad = OPACIDAD.nube;
  let cambio = 0; // momento del último cambio de forma
  let ultimo = 0;
  let cuadro = null;

  function dibujar(t) {
    const dt = Math.min(64, t - ultimo || 16);
    ultimo = t;
    const suave = 1 - Math.exp(-dt / 190);
    opacidad += (OPACIDAD[forma] - opacidad) * suave * 0.5;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, ancho, alto);
    for (const grupo of [false, true]) {
      ctx.fillStyle = grupo ? COLORES.malo : COLORES.bueno;
      ctx.globalAlpha = opacidad * (ancho < 900 ? 0.5 : 1) * (grupo ? 0.95 : 0.8);
      ctx.beginPath();
      for (const q of p) {
        if (q.malo !== grupo) continue;
        const [tx, ty, tam] = formas[forma](q, t);
        if (reducir || t - cambio > q.demora) {
          q.x = reducir ? tx : q.x + (tx - q.x) * suave;
          q.y = reducir ? ty : q.y + (ty - q.y) * suave;
          q.tam = reducir ? tam : q.tam + (tam - q.tam) * suave;
        }
        const r = 1.35 * q.tam;
        ctx.moveTo(q.x + r, q.y);
        ctx.arc(q.x, q.y, r, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (!reducir && !document.hidden) cuadro = requestAnimationFrame(dibujar);
    else cuadro = null;
  }

  function arrancar() {
    if (cuadro === null) cuadro = requestAnimationFrame(dibujar);
  }

  medir();
  // Posición inicial: ya en la nube
  for (const q of p) [q.x, q.y, q.tam] = formas.nube(q, 0);
  window.addEventListener('resize', () => { medir(); if (reducir) arrancar(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) arrancar(); });
  arrancar();

  return {
    /** Cambia la forma de las partículas (nombre de la lista de arriba). */
    formar(nueva) {
      if (!formas[nueva] || nueva === forma) return;
      forma = nueva;
      cambio = performance.now();
      if (reducir) opacidad = OPACIDAD[forma];
      arrancar();
    },
  };
}

// Números al azar reproducibles (mismo dibujo en cada carga)
function mulberry32(semilla) {
  let a = semilla;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gauss(azar) {
  return Math.sqrt(-2 * Math.log(azar() || 1e-9)) * Math.cos(2 * Math.PI * azar());
}
