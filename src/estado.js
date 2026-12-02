// =============================================================
// Estado compartido entre pantallas
// -------------------------------------------------------------
// Los datos se importan como módulos JSON: Vite los incluye dentro
// de la app, así que funciona sin servidor y sin internet.
// La red del laboratorio vive aquí para que el simulador y el panel
// BI usen la misma red que el público vio entrenar.
// =============================================================
import clientes from './datos/clientes.json';
import preprocesamiento from './datos/preprocesamiento.json';
import lineaBase from './datos/linea_base.json';
import preentrenado from './datos/modelo_preentrenado.json';
import { RedNeuronal } from './nn/mlp.js';
import { POLITICA_INICIAL, mejorPolitica, claseDecision } from './nn/decision.js';

function separar(conjunto) {
  const lista = clientes.filter((c) => c.conjunto === conjunto);
  return { clientes: lista, X: lista.map((c) => c.x), y: lista.map((c) => c.malo) };
}

export const datos = {
  clientes,
  preprocesamiento,
  lineaBase,
  preentrenado,
  variables: preprocesamiento.variables,
  entrenamiento: separar('entrenamiento'),
  prueba: separar('prueba'),
};

// Configuración del laboratorio (la pantalla la modifica).
export const CONFIG_INICIAL = {
  tamanos: [8, 6, 4, 1],
  semilla: 42,
  tasa: 0.05,
  tamLote: 32,
  l2: 0,
  epocasMaximas: 200,
  epocasPorSegundo: 10,
};

export const estado = {
  config: { ...CONFIG_INICIAL },
  red: new RedNeuronal(CONFIG_INICIAL.tamanos, CONFIG_INICIAL.semilla),
  historia: [], // una fila por época: pérdidas y exactitudes
  entrenando: false,
  // Política de crédito: supuestos del negocio y umbrales sobre la probabilidad de impago.
  // Los umbrales iniciales son los de menor costo en ENTRENAMIENTO (ver más abajo);
  // el panel de decisión permite cambiarlos y el simulador usa los mismos.
  politica: { ...POLITICA_INICIAL },
  umbrales: null,
  // Cómo se fijaron: 'optimo' (menor costo en entrenamiento), 'teorico' (regla 1/6) o 'manual'.
  modoUmbrales: 'optimo',
};

export const DECISIONES = {
  aprobar: { texto: 'Aprobar', icono: '✓', clase: 'aprobar' },
  revision: { texto: 'Revisión manual', icono: '⚠', clase: 'revision' },
  rechazar: { texto: 'Rechazar', icono: '✕', clase: 'rechazar' },
};

/** Convierte una probabilidad de impago en una decisión de negocio. */
export function decidir(p, umbrales = estado.umbrales) {
  return DECISIONES[claseDecision(p, umbrales)];
}

// Aviso simple para que otras pantallas se enteren de cambios en la red.
const oyentes = new Set();
export function alCambiarRed(funcion) {
  oyentes.add(funcion);
  return () => oyentes.delete(funcion);
}
export function avisarCambioRed() {
  oyentes.forEach((f) => f(estado.red));
}

// Avisos entre secciones de la página (todas están montadas a la vez):
//   'umbrales'     → el panel de decisión cambió los umbrales
//   'abrirCliente' → abrir un cliente en el simulador ({ id, usarLab })
const suscritos = new Map();
export function escuchar(evento, funcion) {
  if (!suscritos.has(evento)) suscritos.set(evento, new Set());
  suscritos.get(evento).add(funcion);
  return () => suscritos.get(evento).delete(funcion);
}
export function avisar(evento, dato) {
  suscritos.get(evento)?.forEach((f) => f(dato));
}

export const redPreentrenada = RedNeuronal.importar(preentrenado.modelo);

/**
 * Probabilidades "de entrenamiento" con las que se eligen los umbrales.
 * · Red pre-entrenada: las de validación cruzada (cada cliente predicho por una red que no lo vio).
 * · Red del laboratorio: sus predicciones sobre los 800 clientes con que entrenó.
 * El conjunto de prueba NO se usa para elegir umbrales.
 */
export function probabilidadesParaElegir(red) {
  if (red === redPreentrenada) {
    return datos.entrenamiento.clientes.map((c) => preentrenado.probabilidades_validacion_cruzada[c.id]);
  }
  return datos.entrenamiento.X.map((x) => red.predecir(x));
}

estado.umbrales = mejorPolitica(datos.entrenamiento.y, probabilidadesParaElegir(redPreentrenada), estado.politica);

/** La red que deben usar simulador y panel BI: la del laboratorio si ya entrenó; si no, la pre-entrenada. */
export function redParaPredecir() {
  return estado.red.epoca > 0 ? estado.red : redPreentrenada;
}
