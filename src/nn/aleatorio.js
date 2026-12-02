// =============================================================
// Números aleatorios con semilla
// -------------------------------------------------------------
// Math.random() da resultados distintos cada vez. Para que el
// entrenamiento sea reproducible (misma semilla → mismos pesos →
// mismas curvas) usamos nuestro propio generador: mulberry32.
// Es un algoritmo pequeño y conocido; no hace falta entender sus
// operaciones de bits, solo que con la misma semilla produce
// siempre la misma secuencia de números entre 0 y 1.
// =============================================================

/**
 * Crea un generador de números aleatorios en [0, 1).
 * @param {number} semilla  número entero que fija la secuencia
 * @returns {() => number}  función que devuelve el siguiente número
 */
export function crearAleatorio(semilla) {
  let estado = semilla >>> 0;
  return function siguiente() {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Baraja un arreglo en su lugar (algoritmo de Fisher–Yates).
 * Se usa para mezclar el orden de los clientes en cada época.
 */
export function barajar(arreglo, aleatorio) {
  for (let i = arreglo.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [arreglo[i], arreglo[j]] = [arreglo[j], arreglo[i]];
  }
  return arreglo;
}
