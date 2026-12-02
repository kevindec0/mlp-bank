// =============================================================
// Distribución de una variable: buenos vs. malos pagadores
// -------------------------------------------------------------
// Una fila por grupo (categoría o rango de valores) y dos columnas
// que comparten las filas:
//   · Clientes: barra apilada con cuántos pagaron y cuántos no.
//   · % que no pagó: tasa de impago del grupo, con la línea del
//     promedio general (30 %) como referencia.
// Es HTML (no SVG) para que los nombres largos se acomoden solos.
// =============================================================
import * as d3 from 'd3';
import { fmt } from '../tema.js';
import { conTooltip } from './comunes.js';

/**
 * @param {HTMLElement} contenedor
 * @returns {{actualizar: (grupos: Array<{nombre, buenos, malos}>, promedio: number) => void}}
 */
export function crearGraficaDistribucion(contenedor) {
  function actualizar(grupos, promedio) {
    const maxClientes = d3.max(grupos, (g) => g.buenos + g.malos);
    const maxTasa = Math.max(0.6, d3.max(grupos, (g) => g.malos / (g.buenos + g.malos)) + 0.05);
    const ancho = (v, max) => `${((100 * v) / max).toFixed(2)}%`;

    const linea = `<i class="dist-linea" style="left:${ancho(promedio, maxTasa)}"></i>`;
    contenedor.innerHTML = `
      <div class="dist">
        <div class="dist-fila dist-cabecera">
          <span></span><span>Clientes</span>
          <span>% que no pagó</span>
        </div>
        ${grupos.map((g) => {
          const n = g.buenos + g.malos;
          const tasa = g.malos / n;
          return `<div class="dist-fila dist-dato">
            <span class="dist-nombre">${g.nombre}</span>
            <span class="dist-celda">
              <span class="dist-pista"><span class="dist-barra" style="width:${ancho(n, maxClientes)}">
                <i class="dist-bueno" style="flex-basis:${ancho(g.buenos, n)}"></i><i class="dist-malo" style="flex-basis:${ancho(g.malos, n)}"></i>
              </span></span>
              <span class="dist-valor cifra">${n}</span>
            </span>
            <span class="dist-celda">
              <span class="dist-pista"><span class="dist-barra-tasa" style="width:${ancho(tasa, maxTasa)}"></span>${linea}</span>
              <span class="dist-valor cifra">${fmt.pct0(tasa)}</span>
            </span>
          </div>`;
        }).join('')}
        <div class="dist-fila dist-pie">
          <span></span><span></span>
          <span class="dist-celda"><span class="dist-pista">${linea}
            <span class="dist-etiqueta-linea" style="left:${ancho(promedio, maxTasa)}">promedio ${fmt.pct0(promedio)}</span></span></span>
        </div>
      </div>`;

    conTooltip(d3.select(contenedor).selectAll('.dist-dato').data(grupos), (g) => {
      const n = g.buenos + g.malos;
      return `<b>${g.nombre}</b><br>${n} clientes: <b>${g.buenos}</b> pagaron y <b>${g.malos}</b> no pagaron<br>
        Tasa de impago: <b>${fmt.pct(g.malos / n)}</b> (promedio: ${fmt.pct0(promedio)})`;
    });
  }

  return { actualizar };
}
