// =============================================================
// Métricas de evaluación y de negocio
// -------------------------------------------------------------
// Convención: "positivo" = mal pagador (y = 1).
// Un cliente se clasifica como malo si su probabilidad p ≥ umbral.
//
//                      Predicción: bueno   Predicción: malo
//   Real: bueno (0)        VN                 FP  (bueno rechazado)
//   Real: malo  (1)        FN (malo aprobado) VP
//
// Las mismas definiciones que el notebook de Python, para poder
// comparar resultados número a número.
// =============================================================

export const COSTOS = { maloAprobado: 5, buenoRechazado: 1 };

/** Umbral teórico de la matriz de costos: rechazar si p > 1/(1+5) = 1/6. */
export const UMBRAL_TEORICO = COSTOS.buenoRechazado / (COSTOS.buenoRechazado + COSTOS.maloAprobado);

/** Cuenta VN, FP, FN y VP para un umbral. */
export function matrizConfusion(y, p, umbral) {
  const m = { vn: 0, fp: 0, fn: 0, vp: 0 };
  for (let n = 0; n < y.length; n++) {
    const prediceMalo = p[n] >= umbral;
    if (y[n] === 1) prediceMalo ? m.vp++ : m.fn++;
    else prediceMalo ? m.fp++ : m.vn++;
  }
  return m;
}

/** Costo total: 5 por cada malo aprobado + 1 por cada bueno rechazado. */
export function costo(y, p, umbral, costos = COSTOS) {
  const m = matrizConfusion(y, p, umbral);
  return costos.maloAprobado * m.fn + costos.buenoRechazado * m.fp;
}

/**
 * AUC: probabilidad de que, tomando un malo y un bueno al azar, el modelo
 * le dé más riesgo al malo. 0,5 = azar; 1 = ordena perfecto.
 * Se calcula con rangos (prueba de Mann–Whitney); los empates cuentan 1/2.
 */
export function auc(y, p) {
  const orden = [...p.keys()].sort((a, b) => p[a] - p[b]);
  const rangos = new Array(p.length);
  for (let i = 0; i < orden.length; ) {
    let k = i;
    while (k + 1 < orden.length && p[orden[k + 1]] === p[orden[i]]) k++;
    const rangoPromedio = (i + k) / 2 + 1; // empates: rango promedio
    for (let t = i; t <= k; t++) rangos[orden[t]] = rangoPromedio;
    i = k + 1;
  }
  let nPos = 0;
  let sumaRangosPos = 0;
  for (let n = 0; n < y.length; n++) {
    if (y[n] === 1) {
      nPos++;
      sumaRangosPos += rangos[n];
    }
  }
  const nNeg = y.length - nPos;
  return (sumaRangosPos - (nPos * (nPos + 1)) / 2) / (nPos * nNeg);
}

/** Todas las métricas para un umbral. */
export function metricas(y, p, umbral, costos = COSTOS) {
  const m = matrizConfusion(y, p, umbral);
  return {
    umbral,
    exactitud: (m.vp + m.vn) / y.length,
    precisionMalos: m.vp + m.fp > 0 ? m.vp / (m.vp + m.fp) : null, // de los rechazados, % realmente malos
    recallMalos: m.vp / (m.vp + m.fn), // de los malos, % que detectamos
    auc: auc(y, p),
    costo: costos.maloAprobado * m.fn + costos.buenoRechazado * m.fp,
    matriz: m,
  };
}

/** Entropía cruzada promedio a partir de probabilidades ya calculadas. */
export function perdidaLogistica(y, p) {
  let total = 0;
  for (let n = 0; n < y.length; n++) {
    const q = Math.min(Math.max(p[n], 1e-12), 1 - 1e-12);
    total -= y[n] * Math.log(q) + (1 - y[n]) * Math.log(1 - q);
  }
  return total / y.length;
}

/** Exactitud con umbral 0,5 (la que se muestra en las curvas de entrenamiento). */
export function exactitud(y, p, umbral = 0.5) {
  const m = matrizConfusion(y, p, umbral);
  return (m.vp + m.vn) / y.length;
}

/**
 * Prueba los umbrales 0,01; 0,02; …; 0,99 y devuelve el de menor costo.
 * Si hay empate, se queda con el primero (igual que numpy.argmin).
 */
export function umbralMinimoCosto(y, p, costos = COSTOS) {
  let mejor = { umbral: 0.01, costo: Infinity };
  for (let k = 1; k <= 99; k++) {
    const u = k / 100;
    const c = costo(y, p, u, costos);
    if (c < mejor.costo) mejor = { umbral: u, costo: c };
  }
  return mejor;
}
