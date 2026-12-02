// Las métricas en JavaScript deben dar lo mismo que scikit-learn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auc, matrizConfusion, metricas, umbralMinimoCosto, UMBRAL_TEORICO } from '../src/nn/metricas.js';
import { cargarDatos } from './datos.js';

test('ejemplo hecho a mano', () => {
  // Ejemplo clásico: AUC = 0,75 (3 de 4 pares malo-bueno bien ordenados).
  const y = [0, 0, 1, 1];
  const p = [0.1, 0.4, 0.35, 0.8];
  assert.equal(auc(y, p), 0.75);
  assert.deepEqual(matrizConfusion(y, p, 0.5), { vn: 2, fp: 0, fn: 1, vp: 1 });
  assert.equal(metricas(y, p, 0.5).costo, 5); // un malo aprobado
  assert.equal(auc([0, 1], [0.5, 0.5]), 0.5); // empate = azar
});

test('umbral teórico = 1/6', () => {
  assert.ok(Math.abs(UMBRAL_TEORICO - 1 / 6) < 1e-12);
});

// Referencia: probabilidades y métricas que el notebook calculó con scikit-learn (línea base de la Fase 1).
test('las métricas en JS coinciden con las de scikit-learn', () => {
  const { prueba, lineaBase } = cargarDatos();
  const rl = lineaBase.regresion_logistica;
  const p = prueba.ids.map((id) => rl.probabilidades_prueba[id]);
  const esperado = rl.metricas_prueba;

  for (const nombre of Object.keys(esperado).filter((k) => !k.startsWith('referencia'))) {
    const e = esperado[nombre];
    const m = metricas(prueba.y, p, e.umbral);
    assert.equal(m.costo, e.costo, `${nombre}: costo`);
    assert.ok(Math.abs(m.exactitud - e.exactitud) < 1e-4, `${nombre}: exactitud`);
    assert.ok(Math.abs(m.recallMalos - e.recall_malos) < 1e-4, `${nombre}: recall`);
    assert.ok(Math.abs(m.auc - e.auc) < 1e-4, `${nombre}: AUC ${m.auc} vs ${e.auc}`);
    assert.deepEqual(m.matriz, e.matriz, `${nombre}: matriz`);
  }
  // El umbral de menor costo existe y no es peor que el umbral teórico.
  const mejor = umbralMinimoCosto(prueba.y, p);
  assert.ok(mejor.costo <= metricas(prueba.y, p, UMBRAL_TEORICO).costo);
});
