// Prueba clásica: XOR.
// XOR no se puede resolver con una sola neurona (no es separable con una
// línea recta). Si nuestra red con una capa oculta lo aprende, la
// propagación y la retropropagación funcionan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RedNeuronal } from '../src/nn/mlp.js';

const X = [[0, 0], [0, 1], [1, 0], [1, 1]];
const y = [0, 1, 1, 0];

test('la red aprende XOR', () => {
  const red = new RedNeuronal([2, 4, 1], 7);
  const perdidaInicial = red.perdida(X, y);
  for (let e = 0; e < 3000; e++) red.entrenarEpoca(X, y, { tasa: 0.5, tamLote: 4 });
  const perdidaFinal = red.perdida(X, y);

  assert.ok(perdidaFinal < 0.05, `pérdida final ${perdidaFinal.toFixed(4)} debería ser < 0,05`);
  assert.ok(perdidaFinal < perdidaInicial);
  X.forEach((x, n) => {
    const p = red.predecir(x);
    assert.equal(p >= 0.5 ? 1 : 0, y[n], `XOR(${x}) = ${y[n]}, la red dijo ${p.toFixed(3)}`);
  });
});

test('la regresión logística (sin capa oculta) NO puede con XOR', () => {
  // Contraejemplo didáctico: una red [2, 1] es una regresión logística.
  const red = new RedNeuronal([2, 1], 7);
  for (let e = 0; e < 3000; e++) red.entrenarEpoca(X, y, { tasa: 0.5, tamLote: 4 });
  const aciertos = X.filter((x, n) => (red.predecir(x) >= 0.5 ? 1 : 0) === y[n]).length;
  assert.ok(aciertos < 4, 'una sola neurona no debería acertar los 4 casos');
});
