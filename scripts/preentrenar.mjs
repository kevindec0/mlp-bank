// =============================================================
// Pre-entrena la red con el MISMO motor que usa la web y guarda
// src/datos/modelo_preentrenado.json.
//
// Es el "seguro" de la exposición: si no hay tiempo de entrenar en
// vivo, el simulador y el panel BI usan este modelo.
//
// Hiperparámetros fijados de antemano (los mismos del MLPClassifier
// del notebook). El número de épocas y el umbral se eligen con
// validación cruzada DENTRO del entrenamiento. El conjunto de prueba
// solo se usa al final para medir.
// =============================================================
import { writeFileSync } from 'node:fs';
import { RedNeuronal } from '../src/nn/mlp.js';
import { crearAleatorio, barajar } from '../src/nn/aleatorio.js';
import { metricas, exactitud, umbralMinimoCosto, UMBRAL_TEORICO } from '../src/nn/metricas.js';
import { cargarDatos } from '../tests/datos.js';

const CONFIG = { tamanos: [8, 6, 4, 1], semilla: 42, tasa: 0.05, tamLote: 32, epocasMaximas: 200, l2: 0 };
const { entrenamiento: ent, prueba: pru, lineaBase } = cargarDatos();
const opciones = { tasa: CONFIG.tasa, tamLote: CONFIG.tamLote, l2: CONFIG.l2 };

// --- 1. Validación cruzada de 5 pliegues (solo entrenamiento) ---
// Partimos el entrenamiento en 5 grupos estratificados. Cada grupo se predice
// con una red entrenada en los otros 4: así cada cliente recibe una predicción
// "honesta" (de un modelo que no lo vio). Guardamos esas predicciones en cada
// época para decidir (a) cuántas épocas entrenar y (b) qué umbral usar.
const aleatorio = crearAleatorio(CONFIG.semilla);
const pliegue = new Array(ent.y.length);
for (const clase of [0, 1]) {
  const indices = barajar([...ent.y.keys()].filter((n) => ent.y[n] === clase), aleatorio);
  indices.forEach((n, k) => (pliegue[n] = k % 5));
}
// pValidacion[e][n] = predicción del cliente n tras e épocas (de la red que no lo vio)
const pValidacion = Array.from({ length: CONFIG.epocasMaximas + 1 }, () => new Array(ent.y.length));
for (let f = 0; f < 5; f++) {
  const dentro = [...ent.y.keys()].filter((n) => pliegue[n] !== f);
  const fuera = [...ent.y.keys()].filter((n) => pliegue[n] === f);
  const red = new RedNeuronal(CONFIG.tamanos, CONFIG.semilla + f + 1);
  const Xf = dentro.map((n) => ent.X[n]);
  const yf = dentro.map((n) => ent.y[n]);
  for (let e = 1; e <= CONFIG.epocasMaximas; e++) {
    red.entrenarEpoca(Xf, yf, opciones);
    fuera.forEach((n) => (pValidacion[e][n] = red.predecir(ent.X[n])));
  }
}
// Pérdida de validación por época → elegimos la época con menor pérdida.
const perdidaLog = (y, p) =>
  y.reduce((s, yi, n) => {
    const q = Math.min(Math.max(p[n], 1e-12), 1 - 1e-12);
    return s - (yi * Math.log(q) + (1 - yi) * Math.log(1 - q));
  }, 0) / y.length;
const perdidaValidacion = pValidacion.map((p, e) => (e === 0 ? Infinity : perdidaLog(ent.y, p)));
const epocas = perdidaValidacion.indexOf(Math.min(...perdidaValidacion));
const umbral = umbralMinimoCosto(ent.y, pValidacion[epocas]).umbral;

// --- 2. Modelo final con todo el entrenamiento ---
// Se entrena hasta epocasMaximas para guardar la historia completa (útil para
// mostrar el sobreajuste), pero se guardan los pesos de la época elegida.
const red = new RedNeuronal(CONFIG.tamanos, CONFIG.semilla);
let pesosElegidos = null;
const historia = [];
const registrar = () => {
  const pEnt = ent.X.map((x) => red.predecir(x));
  const pPru = pru.X.map((x) => red.predecir(x));
  historia.push({
    epoca: red.epoca,
    perdida_entrenamiento: +red.perdida(ent.X, ent.y).toFixed(5),
    perdida_prueba: +red.perdida(pru.X, pru.y).toFixed(5),
    exactitud_entrenamiento: +exactitud(ent.y, pEnt).toFixed(4),
    exactitud_prueba: +exactitud(pru.y, pPru).toFixed(4),
    perdida_validacion_cruzada: red.epoca === 0 ? null : +perdidaValidacion[red.epoca].toFixed(5),
  });
};
registrar(); // época 0: pesos aleatorios
for (let e = 1; e <= CONFIG.epocasMaximas; e++) {
  red.entrenarEpoca(ent.X, ent.y, opciones);
  registrar();
  if (e === epocas) pesosElegidos = red.exportar();
}
const modelo = RedNeuronal.importar(pesosElegidos);

// --- 3. Evaluación en prueba (solo aquí se usa el conjunto de prueba) ---
const pPrueba = pru.X.map((x) => modelo.predecir(x));
const redondear = (m) => ({
  ...m,
  exactitud: +m.exactitud.toFixed(4),
  precisionMalos: m.precisionMalos === null ? null : +m.precisionMalos.toFixed(4),
  recallMalos: +m.recallMalos.toFixed(4),
  auc: +m.auc.toFixed(4),
});
const evaluacion = {
  'umbral 0,5': redondear(metricas(pru.y, pPrueba, 0.5)),
  'umbral 1/6': redondear(metricas(pru.y, pPrueba, UMBRAL_TEORICO)),
  [`umbral ${umbral} (mínimo costo en entrenamiento)`]: redondear(metricas(pru.y, pPrueba, umbral)),
};

const salida = {
  descripcion: 'MLP 8-6-4-1 entrenado con src/nn/mlp.js (tanh en ocultas, sigmoide en la salida, SGD con mini-lotes).',
  configuracion: CONFIG,
  epocas_elegidas_validacion_cruzada: epocas,
  modelo: pesosElegidos,
  umbral_minimo_costo_entrenamiento: umbral,
  metricas_prueba: evaluacion,
  historia,
  probabilidades_prueba: Object.fromEntries(pru.ids.map((id, n) => [id, +pPrueba[n].toFixed(5)])),
  // Predicciones "honestas" de cada cliente de entrenamiento (de la red del pliegue que no lo vio),
  // en la época elegida. El panel BI las usa para elegir umbrales sin mirar el conjunto de prueba.
  probabilidades_validacion_cruzada: Object.fromEntries(
    ent.ids.map((id, n) => [id, +pValidacion[epocas][n].toFixed(5)]),
  ),
};
writeFileSync(new URL('../src/datos/modelo_preentrenado.json', import.meta.url), JSON.stringify(salida, null, 1));

// --- 4. Resumen en consola, comparado con la línea base ---
const pct = (v) => (v * 100).toFixed(1).padStart(5);
const fila = (nombre, m) =>
  `${nombre.padEnd(48)} exactitud ${pct(m.exactitud)} %  recall malos ${pct(m.recallMalos ?? m.recall_malos)} %  ` +
  `AUC ${m.auc.toFixed(3)}  costo ${String(m.costo).padStart(3)}`;
console.log(`\nÉpocas elegidas por validación cruzada: ${epocas} (de ${CONFIG.epocasMaximas})`);
console.log(`\nRed neuronal JS (${modelo.numParametros} parámetros, ${epocas} épocas)`);
for (const [k, m] of Object.entries(evaluacion)) console.log(fila(k, m));
console.log('\nRegresión logística (scikit-learn)');
for (const [k, m] of Object.entries(lineaBase.regresion_logistica.metricas_prueba)) console.log(fila(k, m));
for (const e of [epocas, CONFIG.epocasMaximas]) {
  const h = historia[e];
  console.log(`\nÉpoca ${e}: pérdida entrenamiento ${h.perdida_entrenamiento} · validación ${h.perdida_validacion_cruzada} · prueba ${h.perdida_prueba}`);
}
console.log('Guardado en src/datos/modelo_preentrenado.json');
