// =============================================================
// Regresión logística (línea base de la Fase 1) en JavaScript.
// Es "una sola neurona" con sigmoide: p = sigmoide(b + Σ coef·x).
// Los coeficientes los entrenó scikit-learn y vienen en
// src/datos/linea_base.json. Aquí solo se usan para predecir.
// =============================================================
import { sigmoide } from './mlp.js';

/**
 * @param {number[]} x  las 8 entradas normalizadas
 * @param {{intercepto: number, coeficientes: Object<string, number>}} modelo
 * @param {string[]} claves  orden de las variables (el mismo de x)
 */
export function probabilidadRegresion(x, modelo, claves) {
  let z = modelo.intercepto;
  claves.forEach((clave, k) => (z += modelo.coeficientes[clave] * x[k]));
  return sigmoide(z);
}
