// El simulador convierte clientes con JavaScript: debe dar lo mismo que Python.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizarCliente, percentil } from '../src/nn/preprocesar.js';
import { probabilidadRegresion } from '../src/nn/regresion.js';

const leer = (n) => JSON.parse(readFileSync(new URL(`../src/datos/${n}`, import.meta.url), 'utf-8'));
const clientes = leer('clientes.json');
const { variables } = leer('preprocesamiento.json');
const rl = leer('linea_base.json').regresion_logistica;
const claves = variables.map((v) => v.clave);

test('la normalización en JS coincide con la del notebook en los 1.000 clientes', () => {
  let maximo = 0;
  for (const c of clientes) {
    const x = normalizarCliente(c.original, variables);
    x.forEach((v, k) => (maximo = Math.max(maximo, Math.abs(v - c.x[k]))));
  }
  assert.ok(maximo < 1e-4, `diferencia máxima ${maximo}`); // el JSON guarda 5 decimales
});

test('la regresión logística en JS coincide con scikit-learn', () => {
  for (const c of clientes.filter((c) => c.conjunto === 'prueba')) {
    const p = probabilidadRegresion(c.x, rl, claves);
    assert.ok(Math.abs(p - rl.probabilidades_prueba[c.id]) < 1e-4, `cliente ${c.id}`);
  }
});

test('percentil: el mínimo es 0 % y el máximo 100 %', () => {
  const duracion = variables.find((v) => v.clave === 'duracion');
  assert.equal(percentil(duracion, duracion.minimo - 1), 0);
  assert.equal(percentil(duracion, duracion.maximo), 1);
  const mediana = duracion.percentiles[50];
  assert.ok(Math.abs(percentil(duracion, mediana) - 0.5) <= 0.1);
});

test('una categoría desconocida produce un error claro', () => {
  assert.throws(() => normalizarCliente({ ...clientes[0].original, cuenta: 'A99' }, variables), /Categoría desconocida/);
});
