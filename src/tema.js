// =============================================================
// Tema visual: ÚNICA fuente de colores de la aplicación.
// -------------------------------------------------------------
// Cada color tiene un solo significado en toda la página.
// Tema OSCURO. Cada par que aparece junto en una gráfica se validó
// con el verificador de daltonismo (scripts del skill dataviz):
// banda de luminosidad OKLCH 0,48–0,70, separación ΔE ≥ 8 en
// protanopía y deuteranopía, y contraste ≥ 3:1 sobre la superficie.
//   bueno/malo ΔE 12,7 · positivo/negativo ΔE 26,1 ·
//   entrenamiento/prueba ΔE 14,3
// Al arrancar, aplicarTema() copia estos valores a variables CSS
// (--c-positivo, --c-malo, …) para que el CSS use los mismos.
// =============================================================
import * as d3 from 'd3';

export const COLORES = {
  // Matemática de la red: signo de pesos y activaciones
  positivo: '#3B9EF0', // azul
  negativo: '#E8772E', // naranja
  cero: '#2A3346', // gris oscuro = valor cercano a 0 (se funde con el fondo)
  // Negocio: clases y decisiones
  bueno: '#2BB5A0', // verde azulado + ✓
  malo: '#C2337A', // magenta + ✕
  revision: '#8291A8', // gris + ⚠ (rayado)
  // Conjuntos de datos en las curvas
  entrenamiento: '#7C83F0', // índigo, línea sólida
  prueba: '#E0499A', // rosa, línea discontinua
  // Tintas y superficies
  tinta: '#E6EAF2',
  tintaSecundaria: '#A3ADC2',
  tintaTenue: '#7C879E',
  fantasma: '#222B3B', // conexión "vacía": existe aunque su peso sea 0
  resalte: '#FACC15', // halo de los pesos que más cambiaron
  rejilla: '#1A2232',
  borde: '#243047',
  superficie: '#0E1420',
  superficie2: '#151D2C',
  fondo: '#070A12',
};

export function aplicarTema() {
  const raiz = document.documentElement.style;
  for (const [nombre, valor] of Object.entries(COLORES)) {
    raiz.setProperty(`--c-${nombre.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())}`, valor);
  }
}

/**
 * Color para un valor con signo (peso, activación tanh o entrada normalizada).
 * −limite → naranja, 0 → gris claro, +limite → azul.
 */
export function colorConSigno(valor, limite = 1) {
  const t = Math.max(-1, Math.min(1, valor / limite));
  return t >= 0
    ? d3.interpolateRgb(COLORES.cero, COLORES.positivo)(t)
    : d3.interpolateRgb(COLORES.cero, COLORES.negativo)(-t);
}

/** Color para una probabilidad de impago: 0 → verde azulado, 0,5 → gris, 1 → vino. */
export function colorProbabilidad(p) {
  return p <= 0.5
    ? d3.interpolateRgb(COLORES.bueno, COLORES.cero)(p / 0.5)
    : d3.interpolateRgb(COLORES.cero, COLORES.malo)((p - 0.5) / 0.5);
}

// Formatos numéricos en español (coma decimal, punto de miles).
const local = d3.formatLocale({ decimal: ',', thousands: '.', grouping: [3], currency: ['', ' DM'] });
export const fmt = {
  signo: local.format('+.2f'), // +0,48
  dec2: local.format('.2f'), // 0,48
  dec3: local.format('.3f'), // 0,482
  pct: local.format('.1%'), // 48,2%
  pct0: local.format('.0%'), // 48%
  entero: local.format(',d'), // 1.234
};
