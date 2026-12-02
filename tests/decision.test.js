// La política de tres decisiones debe coincidir con las métricas clásicas
// cuando no hay zona de revisión, y respetar la capacidad de revisión.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluarPolitica, mejorPolitica, curvaCosto, curvaRoc, areaRoc } from '../src/nn/decision.js';
import { metricas, auc, umbralMinimoCosto } from '../src/nn/metricas.js';
import { cargarDatos } from './datos.js';

const preentrenado = JSON.parse(readFileSync(new URL('../src/datos/modelo_preentrenado.json', import.meta.url), 'utf-8'));
const { entrenamiento, prueba, lineaBase } = cargarDatos();
const pPrueba = prueba.ids.map((id) => preentrenado.probabilidades_prueba[id]);
const pValidacion = entrenamiento.ids.map((id) => preentrenado.probabilidades_validacion_cruzada[id]);

test('ejemplo hecho a mano con zona de revisión', () => {
  const y = [0, 0, 1, 1, 0, 1];
  const p = [0.05, 0.2, 0.1, 0.3, 0.6, 0.7];
  const e = evaluarPolitica(y, p, { aprobarHasta: 0.15, rechazarDesde: 0.5 }, { costoRevision: 0.2 });
  assert.deepEqual(e.matriz, {
    aprobar: { buenos: 1, malos: 1 },
    revision: { buenos: 1, malos: 1 },
    rechazar: { buenos: 1, malos: 1 },
  });
  assert.equal(e.costo.total, 5 + 1 + 2 * 0.2);
  assert.equal(e.malosDetenidos, 2 / 3);
  assert.equal(e.precisionRechazos, 1 / 2);
  assert.equal(e.exactitudAutomatica, 2 / 4);
  assert.equal(e.moraAprobados, 1 / 2);
});

test('sin zona de revisión = métricas clásicas (que ya coinciden con scikit-learn)', () => {
  const pRL = prueba.ids.map((id) => lineaBase.regresion_logistica.probabilidades_prueba[id]);
  for (const p of [pPrueba, pRL]) {
    for (const u of [0.1, 1 / 6, 0.22, 0.5]) {
      const e = evaluarPolitica(prueba.y, p, { aprobarHasta: u, rechazarDesde: u });
      const m = metricas(prueba.y, p, u);
      assert.equal(e.nRevision, 0);
      assert.equal(e.costo.total, m.costo);
      assert.ok(Math.abs(e.exactitudAutomatica - m.exactitud) < 1e-12);
      assert.ok(Math.abs(e.malosDetenidos - m.recallMalos) < 1e-12);
      assert.ok(Math.abs(e.precisionRechazos - m.precisionMalos) < 1e-12);
      assert.equal(e.matriz.aprobar.malos, m.matriz.fn);
      assert.equal(e.matriz.rechazar.buenos, m.matriz.fp);
    }
  }
});

test('capacidad 0 = umbral de menor costo de la Fase 2 (0,17)', () => {
  const pol = mejorPolitica(entrenamiento.y, pValidacion, { capacidad: 0 });
  assert.equal(pol.aprobarHasta, preentrenado.umbral_minimo_costo_entrenamiento);
  assert.equal(pol.rechazarDesde, pol.aprobarHasta);
  assert.equal(pol.aprobarHasta, umbralMinimoCosto(entrenamiento.y, pValidacion).umbral);
});

test('la mejor política respeta la capacidad y no es peor que un solo umbral', () => {
  for (const capacidad of [0.1, 0.2, 0.3]) {
    const pol = mejorPolitica(entrenamiento.y, pValidacion, { capacidad, costoRevision: 0.2 });
    const e = evaluarPolitica(entrenamiento.y, pValidacion, pol, { costoRevision: 0.2 });
    assert.ok(e.nRevision <= capacidad * entrenamiento.y.length, `capacidad ${capacidad}`);
    const sinRevision = evaluarPolitica(entrenamiento.y, pValidacion, mejorPolitica(entrenamiento.y, pValidacion, { capacidad: 0 }));
    assert.ok(e.costo.total <= sinRevision.costo.total);
  }
});

test('curva de costo: extremos = rechazar a todos y aprobar a todos', () => {
  const curva = curvaCosto(prueba.y, pPrueba);
  const malos = prueba.y.filter((v) => v === 1).length;
  assert.equal(curva.length, 101);
  assert.ok(Math.abs(curva[0].costo - (100 * (prueba.y.length - malos)) / prueba.y.length) < 1e-9); // rechazar a todos
  assert.ok(Math.abs(curva[100].costo - (100 * 5 * malos) / prueba.y.length) < 1e-9); // aprobar a todos
});

test('el área bajo la curva ROC = AUC por rangos (también con empates)', () => {
  assert.ok(Math.abs(areaRoc(curvaRoc(prueba.y, pPrueba)) - auc(prueba.y, pPrueba)) < 1e-12);
  const y = [0, 1, 0, 1, 1, 0];
  const p = [0.2, 0.2, 0.5, 0.5, 0.9, 0.1];
  assert.ok(Math.abs(areaRoc(curvaRoc(y, p)) - auc(y, p)) < 1e-12);
  const roc = curvaRoc(y, p);
  assert.deepEqual([roc[0].fpr, roc[0].tpr, roc.at(-1).fpr, roc.at(-1).tpr], [0, 0, 1, 1]);
});
