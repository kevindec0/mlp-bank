// =============================================================
// "¿Separa la red a buenos y malos?"
// Cada punto es un cliente de PRUEBA, ubicado según la probabilidad
// de impago que le da la red. Fila de arriba: buenos pagadores reales;
// fila de abajo: malos pagadores reales. Si la red aprende, los buenos
// se van a la izquierda y los malos a la derecha.
// =============================================================
import * as d3 from 'd3';
import { COLORES, fmt } from '../tema.js';
import { conTooltip } from './comunes.js';

const ANCHO = 560;
const ALTO = 196;
const M = { arriba: 26, derecha: 18, abajo: 40, izquierda: 104 };

export function crearGraficaSeparacion(contenedor, clientes) {
  const x = d3.scaleLinear().domain([0, 1]).range([M.izquierda, ANCHO - M.derecha]);
  const filas = d3.scaleBand().domain([0, 1]).range([M.arriba, ALTO - M.abajo]).paddingInner(0.18);
  // Dispersión vertical fija por cliente (no aleatoria en cada cuadro)
  const desfase = (id) => (((id * 2654435761) % 1000) / 1000 - 0.5) * (filas.bandwidth() - 12);

  const svg = d3.select(contenedor).append('svg').attr('viewBox', `0 0 ${ANCHO} ${ALTO}`);
  svg.append('g').attr('class', 'eje').attr('transform', `translate(0,${ALTO - M.abajo})`)
    .call(d3.axisBottom(x).ticks(5).tickFormat(fmt.pct0).tickSizeOuter(0));
  svg.append('text').attr('class', 'titulo-eje').attr('x', (M.izquierda + ANCHO - M.derecha) / 2)
    .attr('y', ALTO - 4).attr('text-anchor', 'middle').text('Probabilidad de impago que estima la red');

  // Pistas de lectura
  svg.append('text').attr('class', 'pista').attr('x', M.izquierda).attr('y', 12).text('← la red cree que pagará');
  svg.append('text').attr('class', 'pista').attr('x', ANCHO - M.derecha).attr('y', 12)
    .attr('text-anchor', 'end').text('la red cree que NO pagará →');

  // Fondo de cada fila y su nombre
  const nBuenos = clientes.filter((c) => c.malo === 0).length;
  const nombresFila = [`✓ Buenos (${nBuenos})`, `✕ Malos (${clientes.length - nBuenos})`];
  svg.append('g').selectAll('rect').data([0, 1]).join('rect')
    .attr('x', M.izquierda).attr('width', ANCHO - M.izquierda - M.derecha)
    .attr('y', (k) => filas(k)).attr('height', filas.bandwidth()).attr('rx', 6).attr('fill', COLORES.superficie2);
  svg.append('g').selectAll('text').data([0, 1]).join('text')
    .attr('class', 'nombre-fila').attr('x', M.izquierda - 10)
    .attr('y', (k) => filas(k) + filas.bandwidth() / 2).attr('dy', '0.35em').attr('text-anchor', 'end')
    .style('fill', (k) => (k === 0 ? COLORES.bueno : COLORES.malo)).text((k) => nombresFila[k]);

  // Umbral 0,5 (el que usa la exactitud de las curvas)
  svg.append('line').attr('class', 'linea-referencia')
    .attr('x1', x(0.5)).attr('x2', x(0.5)).attr('y1', M.arriba - 2).attr('y2', ALTO - M.abajo);
  svg.append('text').attr('class', 'etiqueta-referencia').attr('x', x(0.5)).attr('y', M.arriba - 6)
    .attr('text-anchor', 'middle').text('umbral 50 %');

  const datos = clientes.map((c) => ({ id: c.id, malo: c.malo, p: 0.5 }));
  const puntos = svg.append('g').selectAll('circle').data(datos).join('circle')
    .attr('r', 4.6).attr('stroke', COLORES.superficie).attr('stroke-width', 1.2)
    .attr('fill', (d) => (d.malo ? COLORES.malo : COLORES.bueno))
    .attr('cy', (d) => filas(d.malo) + filas.bandwidth() / 2 + desfase(d.id));
  conTooltip(puntos, (d) => `<b>Cliente #${d.id}</b> · ${d.malo ? '✕ mal pagador real' : '✓ buen pagador real'}<br>
    La red estima <b>${fmt.pct(d.p)}</b> de probabilidad de impago.`);

  /** @param {number[]} probabilidades en el mismo orden que `clientes` */
  function actualizar(probabilidades, animar) {
    datos.forEach((d, n) => (d.p = probabilidades[n]));
    (animar ? puntos.transition().duration(220) : puntos).attr('cx', (d) => x(d.p));
  }

  return { actualizar };
}
