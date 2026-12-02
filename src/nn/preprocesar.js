// =============================================================
// Convertir un cliente "humano" en las 8 entradas de la red
// -------------------------------------------------------------
// Hace en JavaScript exactamente lo mismo que el notebook (Fase 1):
//   1. De texto a número: cada categoría tiene un valor (0, 1, 2…);
//      el monto se pasa por logaritmo.
//   2. z-score: z = (valor − media) / desviación, con la media y la
//      desviación del conjunto de entrenamiento.
// Los parámetros vienen de src/datos/preprocesamiento.json.
// =============================================================

/** Paso 1: valor original (código de categoría o número) → número. */
export function codificar(variable, valor) {
  if (variable.tipo === 'numerica') {
    return variable.transformacion === 'log' ? Math.log(valor) : valor;
  }
  const categoria = variable.categorias.find((c) => c.codigo === valor);
  if (!categoria) throw new Error(`Categoría desconocida "${valor}" en ${variable.nombre}`);
  return categoria.valor;
}

/** Paso 2: z-score de una variable. */
export function normalizar(variable, valor) {
  return (codificar(variable, valor) - variable.media) / variable.desviacion;
}

/**
 * Cliente completo → arreglo de 8 entradas para la red.
 * @param {Object<string, string|number>} original  p. ej. {cuenta: 'A11', duracion: 24, …}
 * @param {object[]} variables  preprocesamiento.variables
 */
export function normalizarCliente(original, variables) {
  return variables.map((v) => normalizar(v, original[v.clave]));
}

/**
 * Escala relativa para variables numéricas: % de clientes de entrenamiento
 * con un valor menor o igual. "Más alto que el 62 % de los clientes".
 */
export function percentil(variable, valor) {
  const p = variable.percentiles; // 101 valores: percentiles 0, 1, …, 100
  let k = 0;
  while (k < 100 && p[k + 1] <= valor) k++;
  return k / 100;
}
