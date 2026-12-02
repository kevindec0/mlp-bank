// Verificación numérica del gradiente.
// La retropropagación calcula derivadas con fórmulas. Para comprobar que
// las fórmulas están bien, calculamos la derivada "a la fuerza":
//   derivada ≈ [pérdida(w + h) − pérdida(w − h)] / (2h)
// y comparamos ambas para TODOS los 87 parámetros.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RedNeuronal } from '../src/nn/mlp.js';
import { cargarDatos } from './datos.js';

const { entrenamiento } = cargarDatos();
const X = entrenamiento.X.slice(0, 20);
const y = entrenamiento.y.slice(0, 20);
const h = 1e-5;

function errorRelativoMaximo(red, l2) {
  const analitico = red.gradientes(X, y, l2);
  let maximo = 0;
  red.capas.forEach((capa, l) => {
    // Recorremos pesos (W) y sesgos (b) con la misma lógica.
    const parametros = [
      ...capa.W.flatMap((fila, j) => fila.map((_, i) => [fila, i, analitico[l].W[j][i]])),
      ...capa.b.map((_, j) => [capa.b, j, analitico[l].b[j]]),
    ];
    for (const [arreglo, k, gAnalitico] of parametros) {
      const original = arreglo[k];
      arreglo[k] = original + h;
      const mas = red.perdida(X, y, l2);
      arreglo[k] = original - h;
      const menos = red.perdida(X, y, l2);
      arreglo[k] = original;
      const gNumerico = (mas - menos) / (2 * h);
      const error = Math.abs(gAnalitico - gNumerico) / Math.max(Math.abs(gAnalitico), Math.abs(gNumerico), 1e-8);
      maximo = Math.max(maximo, error);
    }
  });
  return maximo;
}

test('el gradiente de la retropropagación coincide con el numérico', () => {
  const red = new RedNeuronal([8, 6, 4, 1], 42);
  assert.equal(red.numParametros, 87);
  const error = errorRelativoMaximo(red, 0);
  assert.ok(error < 1e-6, `error relativo máximo ${error.toExponential(2)}`);
});

test('también coincide con regularización L2 y tras entrenar un poco', () => {
  const red = new RedNeuronal([8, 6, 4, 1], 3);
  for (let e = 0; e < 5; e++) red.entrenarEpoca(entrenamiento.X, entrenamiento.y, { tasa: 0.1 });
  const error = errorRelativoMaximo(red, 0.01);
  assert.ok(error < 1e-6, `error relativo máximo ${error.toExponential(2)}`);
});
