// =============================================================
// Política de crédito con tres decisiones
// -------------------------------------------------------------
// Con dos umbrales sobre la probabilidad de impago p:
//
//   p < aprobarHasta                    → Aprobar (automático)
//   aprobarHasta ≤ p < rechazarDesde    → Revisión manual (un analista)
//   p ≥ rechazarDesde                   → Rechazar (automático)
//
// Costos (matriz 5:1 del plan):
//   · aprobar a un cliente que NO paga ........ 5
//   · rechazar a un cliente que SÍ paga ....... 1
//   · cada revisión manual ................... costoRevision (0,2 por defecto)
//
// SUPUESTO (optimista y explícito): el analista decide bien. Por eso
// la revisión solo cuesta el tiempo del analista. Como los analistas
// son pocos, la revisión tiene una CAPACIDAD máxima (% de solicitudes).
// Si aprobarHasta = rechazarDesde no hay zona de revisión y todo
// coincide con las métricas clásicas de metricas.js.
// =============================================================
import { COSTOS, umbralMinimoCosto } from './metricas.js';

export const POLITICA_INICIAL = { costoRevision: 0.2, capacidad: 0.2 };

/** Decisión para una probabilidad: 'aprobar' | 'revision' | 'rechazar'. */
export function claseDecision(p, { aprobarHasta, rechazarDesde }) {
  if (p < aprobarHasta) return 'aprobar';
  if (p < rechazarDesde) return 'revision';
  return 'rechazar';
}

/**
 * Evalúa una política sobre clientes con etiqueta real conocida.
 * @param {number[]} y  1 = no pagó, 0 = pagó
 * @param {number[]} p  probabilidad de impago estimada
 * @returns matriz real × decisión, costo desglosado e indicadores
 */
export function evaluarPolitica(y, p, umbrales, { costoRevision = POLITICA_INICIAL.costoRevision, costos = COSTOS } = {}) {
  // matriz[decisión] = { buenos, malos }
  const matriz = {
    aprobar: { buenos: 0, malos: 0 },
    revision: { buenos: 0, malos: 0 },
    rechazar: { buenos: 0, malos: 0 },
  };
  for (let n = 0; n < y.length; n++) {
    matriz[claseDecision(p[n], umbrales)][y[n] === 1 ? 'malos' : 'buenos']++;
  }
  const total = (d) => matriz[d].buenos + matriz[d].malos;
  const nAprobados = total('aprobar');
  const nRevision = total('revision');
  const nRechazados = total('rechazar');
  const nMalos = matriz.aprobar.malos + matriz.revision.malos + matriz.rechazar.malos;
  const nAutomaticos = nAprobados + nRechazados;

  const costo = {
    malosAprobados: costos.maloAprobado * matriz.aprobar.malos,
    buenosRechazados: costos.buenoRechazado * matriz.rechazar.buenos,
    revisiones: costoRevision * nRevision,
  };
  costo.total = costo.malosAprobados + costo.buenosRechazados + costo.revisiones;

  const dividir = (a, b) => (b > 0 ? a / b : null);
  return {
    n: y.length,
    matriz,
    costo,
    nAprobados,
    nRevision,
    nRechazados,
    pctAprobados: nAprobados / y.length,
    pctRevision: nRevision / y.length,
    pctRechazados: nRechazados / y.length,
    // De los aprobados, ¿qué fracción no pagó? (la "mora" de la cartera aprobada)
    moraAprobados: dividir(matriz.aprobar.malos, nAprobados),
    // De los malos, ¿qué fracción NO entró aprobada? (recall de malos)
    malosDetenidos: dividir(nMalos - matriz.aprobar.malos, nMalos),
    // De los rechazados, ¿qué fracción realmente no pagó? (precisión)
    precisionRechazos: dividir(matriz.rechazar.malos, nRechazados),
    // De las decisiones automáticas, ¿qué fracción fue correcta? (exactitud)
    exactitudAutomatica: dividir(matriz.aprobar.buenos + matriz.rechazar.malos, nAutomaticos),
    // De los que sí pagaron, ¿qué fracción fue rechazada? (para la auditoría de equidad)
    buenosRechazados: dividir(matriz.rechazar.buenos, matriz.aprobar.buenos + matriz.revision.buenos + matriz.rechazar.buenos),
  };
}

/**
 * Busca los umbrales de menor costo (en pasos de 1 %) sin pasarse de la
 * capacidad de revisión. Debe llamarse con clientes de ENTRENAMIENTO.
 * Con capacidad 0 es exactamente umbralMinimoCosto (un solo umbral).
 */
export function mejorPolitica(y, p, { costoRevision = POLITICA_INICIAL.costoRevision, capacidad = POLITICA_INICIAL.capacidad, costos = COSTOS } = {}) {
  if (capacidad <= 0) {
    const { umbral } = umbralMinimoCosto(y, p, costos);
    return { aprobarHasta: umbral, rechazarDesde: umbral };
  }
  const maxRevision = capacidad * y.length;
  let mejor = null;
  for (let a = 1; a <= 99; a++) {
    for (let r = a; r <= 99; r++) {
      const umbrales = { aprobarHasta: a / 100, rechazarDesde: r / 100 };
      const e = evaluarPolitica(y, p, umbrales, { costoRevision, costos });
      if (e.nRevision > maxRevision) continue;
      // Ante un empate de costo, se prefiere la zona de revisión más angosta.
      const empate = mejor && Math.abs(e.costo.total - mejor.costo) < 1e-9;
      if (!mejor || e.costo.total < mejor.costo - 1e-9 || (empate && r - a < mejor.ancho)) {
        mejor = { ...umbrales, costo: e.costo.total, ancho: r - a };
      }
    }
  }
  return { aprobarHasta: mejor.aprobarHasta, rechazarDesde: mejor.rechazarDesde };
}

/** Costo por cada 100 clientes con un solo umbral u = 0 %, 1 %, …, 100 % (sin revisión). */
export function curvaCosto(y, p, costos = COSTOS) {
  const filas = [];
  for (let k = 0; k <= 100; k++) {
    const u = k / 100;
    const e = evaluarPolitica(y, p, { aprobarHasta: u, rechazarDesde: u }, { costos });
    filas.push({ umbral: u, costo: (100 * e.costo.total) / y.length });
  }
  return filas;
}

/**
 * Curva ROC: para cada umbral posible, qué % de malos se detecta (eje Y)
 * a cambio de qué % de buenos se rechaza (eje X). Se recorre de mayor a
 * menor probabilidad; los empates se agregan juntos.
 */
export function curvaRoc(y, p) {
  const orden = [...p.keys()].sort((a, b) => p[b] - p[a]);
  const nMalos = y.reduce((s, v) => s + v, 0);
  const nBuenos = y.length - nMalos;
  const puntos = [{ fpr: 0, tpr: 0, umbral: Infinity }];
  let vp = 0;
  let fp = 0;
  for (let k = 0; k < orden.length; k++) {
    const n = orden[k];
    if (y[n] === 1) vp++;
    else fp++;
    const siguiente = orden[k + 1];
    if (siguiente === undefined || p[siguiente] !== p[n]) {
      puntos.push({ fpr: fp / nBuenos, tpr: vp / nMalos, umbral: p[n] });
    }
  }
  return puntos;
}

/** Área bajo una curva ROC por trapecios (debe coincidir con auc() de metricas.js). */
export function areaRoc(puntos) {
  let area = 0;
  for (let k = 1; k < puntos.length; k++) {
    area += (puntos[k].fpr - puntos[k - 1].fpr) * (puntos[k].tpr + puntos[k - 1].tpr) / 2;
  }
  return area;
}
