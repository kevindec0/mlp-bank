// Utilidad para las pruebas y los scripts: lee los JSON del notebook.
import { readFileSync } from 'node:fs';

const leer = (nombre) =>
  JSON.parse(readFileSync(new URL(`../src/datos/${nombre}`, import.meta.url), 'utf-8'));

export function cargarDatos() {
  const clientes = leer('clientes.json');
  const separar = (conjunto) => {
    const lista = clientes.filter((c) => c.conjunto === conjunto);
    return { ids: lista.map((c) => c.id), X: lista.map((c) => c.x), y: lista.map((c) => c.malo) };
  };
  return {
    entrenamiento: separar('entrenamiento'),
    prueba: separar('prueba'),
    lineaBase: leer('linea_base.json'),
  };
}
