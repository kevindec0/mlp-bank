// Pruebas generales de la red: forma, reproducibilidad y aprendizaje con datos reales.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RedNeuronal } from '../src/nn/mlp.js';
import { auc } from '../src/nn/metricas.js';
import { cargarDatos } from './datos.js';

const { entrenamiento, prueba } = cargarDatos();

test('la propagación devuelve una activación por capa y una probabilidad válida', () => {
  const red = new RedNeuronal([8, 6, 4, 1], 42);
  const { activaciones, sumas } = red.propagar(entrenamiento.X[0]);
  assert.deepEqual(activaciones.map((a) => a.length), [8, 6, 4, 1]);
  assert.deepEqual(sumas.map((z) => z.length), [6, 4, 1]);
  activaciones[1].forEach((a) => assert.ok(a > -1 && a < 1)); // tanh
  const p = red.predecir(entrenamiento.X[0]);
  assert.ok(p > 0 && p < 1);
});

test('misma semilla → mismos pesos y mismo entrenamiento', () => {
  const a = new RedNeuronal([8, 6, 4, 1], 42);
  const b = new RedNeuronal([8, 6, 4, 1], 42);
  for (let e = 0; e < 3; e++) {
    a.entrenarEpoca(entrenamiento.X, entrenamiento.y);
    b.entrenarEpoca(entrenamiento.X, entrenamiento.y);
  }
  assert.deepEqual(a.exportar(), b.exportar());
  const c = new RedNeuronal([8, 6, 4, 1], 43);
  assert.notDeepEqual(a.exportar().capas, c.exportar().capas);
});

test('exportar e importar conserva las predicciones', () => {
  const red = new RedNeuronal([8, 6, 4, 1], 42);
  red.entrenarEpoca(entrenamiento.X, entrenamiento.y);
  const copia = RedNeuronal.importar(JSON.parse(JSON.stringify(red.exportar())));
  assert.equal(copia.predecir(prueba.X[0]), red.predecir(prueba.X[0]));
});

test('con datos reales la pérdida baja y la red ordena mejor que el azar', () => {
  const red = new RedNeuronal([8, 6, 4, 1], 42);
  const inicial = red.perdida(entrenamiento.X, entrenamiento.y);
  let final;
  for (let e = 0; e < 30; e++) final = red.entrenarEpoca(entrenamiento.X, entrenamiento.y, { tasa: 0.05 });
  assert.ok(final < inicial, `pérdida ${inicial.toFixed(3)} → ${final.toFixed(3)}`);
  const aucPrueba = auc(prueba.y, prueba.X.map((x) => red.predecir(x)));
  assert.ok(aucPrueba > 0.7, `AUC de prueba ${aucPrueba.toFixed(3)}`);
});
