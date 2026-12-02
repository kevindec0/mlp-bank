// =============================================================
// La política de crédito sobre los clientes de prueba
// -------------------------------------------------------------
// Cada punto es un cliente de PRUEBA ubicado según su probabilidad de
// impago (fila de arriba: pagó; fila de abajo: no pagó). El fondo
// muestra las tres zonas de decisión y las dos manijas se pueden
// arrastrar para mover los umbrales.
// =============================================================
import * as d3 from 'd3';
import { COLORES, fmt } from '../tema.js';
import { conTooltip } from './comunes.js';
import { DECISIONES } from '../estado.js';
import { claseDecision } from '../nn/decision.js';

const ANCHO = 900;
const ALTO = 250;
const M = { arriba: 58, derecha: 16, abajo: 42, izquierda: 112 };
const Y_ZONAS = 14; // fila de los nombres de zona
const Y_MANIJAS = 34; // fila de las manijas

let contador = 0;

/**
 * @param {HTMLElement} contenedor
 * @param {object} op
 *   clientes: clientes de prueba ({id, malo})
 *   alMover: ({cual: 'aprobarHasta'|'rechazarDesde', valor}) => void
 */
export function crearGraficaPolitica(contenedor, { clientes, alMover }) {
  const x = d3.scaleLinear().domain([0, 1]).range([M.izquierda, ANCHO - M.derecha]).clamp(true);
  const filas = d3.scaleBand().domain([0, 1]).range([M.arriba, ALTO - M.abajo]).paddingInner(0.16);
  const desfase = (id) => (((id * 2654435761) % 1000) / 1000 - 0.5) * (filas.bandwidth() - 12);
  const idRayas = `rayas-politica-${++contador}`;

  const svg = d3.select(contenedor).append('svg').attr('viewBox', `0 0 ${ANCHO} ${ALTO}`);
  const patron = svg.append('defs').append('pattern').attr('id', idRayas)
    .attr('width', 10).attr('height', 10).attr('patternUnits', 'userSpaceOnUse')
    .attr('patternTransform', 'rotate(45)');
  patron.append('rect').attr('width', 10).attr('height', 10).attr('fill', COLORES.superficie2);
  patron.append('rect').attr('width', 4).attr('height', 10).attr('fill', COLORES.revision).attr('opacity', 0.35);

  // Zonas de decisión (fondo)
  const zonas = svg.append('g');
  const nombresZona = svg.append('g');

  // Filas: pagó / no pagó
  const nBuenos = clientes.filter((c) => c.malo === 0).length;
  const nombresFila = [`✓ Pagó (${nBuenos})`, `✕ No pagó (${clientes.length - nBuenos})`];
  svg.append('g').selectAll('text').data([0, 1]).join('text')
    .attr('class', 'nombre-fila').attr('x', M.izquierda - 10)
    .attr('y', (k) => filas(k) + filas.bandwidth() / 2).attr('dy', '0.35em').attr('text-anchor', 'end')
    .style('fill', (k) => (k === 0 ? COLORES.bueno : COLORES.malo)).text((k) => nombresFila[k]);
  svg.append('line').attr('class', 'separador-filas')
    .attr('x1', M.izquierda).attr('x2', ANCHO - M.derecha)
    .attr('y1', ALTO - M.abajo - filas.bandwidth() - filas.step() * 0.08)
    .attr('y2', ALTO - M.abajo - filas.bandwidth() - filas.step() * 0.08);

  svg.append('g').attr('class', 'eje').attr('transform', `translate(0,${ALTO - M.abajo})`)
    .call(d3.axisBottom(x).ticks(10).tickFormat(fmt.pct0).tickSizeOuter(0));
  svg.append('text').attr('class', 'titulo-eje').attr('x', (M.izquierda + ANCHO - M.derecha) / 2)
    .attr('y', ALTO - 4).attr('text-anchor', 'middle').text('Probabilidad de impago que estima la red');

  // Clientes
  const puntosDatos = clientes.map((c) => ({ id: c.id, malo: c.malo, p: 0 }));
  let umbralesActuales = null;
  const puntos = svg.append('g').selectAll('circle').data(puntosDatos).join('circle')
    .attr('class', 'punto-cliente').attr('r', 4.6).attr('stroke', COLORES.superficie).attr('stroke-width', 1.2)
    .attr('fill', (d) => (d.malo ? COLORES.malo : COLORES.bueno))
    .attr('cy', (d) => filas(d.malo) + filas.bandwidth() / 2 + desfase(d.id));
  conTooltip(puntos, (d) => {
    const dec = DECISIONES[claseDecision(d.p, umbralesActuales)];
    return `<b>Cliente #${d.id}</b> · ${d.malo ? '✕ no pagó' : '✓ pagó'}<br>
      Probabilidad de impago: <b>${fmt.pct(d.p)}</b><br>Decisión: <b>${dec.icono} ${dec.texto}</b>`;
  });

  // Manijas arrastrables: la de "aprobar" tiene la etiqueta a la izquierda
  // de su línea y la de "rechazar" a la derecha, así nunca se tapan.
  const manijas = svg.append('g').selectAll('g').data([
    { cual: 'aprobarHasta', lado: -1, prefijo: '✓ <' },
    { cual: 'rechazarDesde', lado: 1, prefijo: '✕ ≥' },
  ]).join('g').attr('class', 'manija');
  manijas.append('rect').attr('class', 'manija-zona')
    .attr('x', -12).attr('width', 24).attr('y', Y_MANIJAS - 12).attr('height', ALTO - M.abajo - Y_MANIJAS + 12);
  manijas.append('line').attr('class', 'manija-linea').attr('y1', Y_MANIJAS).attr('y2', ALTO - M.abajo);
  manijas.append('rect').attr('class', 'manija-pastilla').attr('y', Y_MANIJAS - 11).attr('height', 22).attr('rx', 11)
    .attr('width', 76).attr('x', (m) => (m.lado < 0 ? -76 : 0));
  manijas.append('text').attr('class', 'manija-texto').attr('y', Y_MANIJAS).attr('dy', '0.35em')
    .attr('x', (m) => m.lado * 38).attr('text-anchor', 'middle');

  manijas.call(d3.drag()
    .on('start', function () { d3.select(this).classed('arrastrando', true); })
    .on('drag', (evento, m) => {
      const valor = Math.round(x.invert(evento.x) * 100) / 100;
      alMover({ cual: m.cual, valor });
    })
    .on('end', function () { d3.select(this).classed('arrastrando', false); }));

  /**
   * @param {number[]} probabilidades en el mismo orden que `clientes`
   * @param {{aprobarHasta, rechazarDesde}} umbrales
   * @param {{aprobar, revision, rechazar}} conteos  clientes en cada zona
   */
  function actualizar(probabilidades, umbrales, conteos, animar = false) {
    umbralesActuales = umbrales;
    puntosDatos.forEach((d, n) => (d.p = probabilidades[n]));
    (animar ? puntos.transition().duration(350) : puntos.interrupt()).attr('cx', (d) => x(d.p));

    const { aprobarHasta: a, rechazarDesde: r } = umbrales;
    const tramos = [
      { clase: 'aprobar', desde: 0, hasta: a, relleno: COLORES.bueno, opacidad: 0.11 },
      { clase: 'revision', desde: a, hasta: r, relleno: `url(#${idRayas})`, opacidad: 1 },
      { clase: 'rechazar', desde: r, hasta: 1, relleno: COLORES.malo, opacidad: 0.09 },
    ];
    zonas.selectAll('rect').data(tramos).join('rect')
      .attr('x', (t) => x(t.desde)).attr('width', (t) => Math.max(0, x(t.hasta) - x(t.desde)))
      .attr('y', M.arriba - 6).attr('height', ALTO - M.abajo - M.arriba + 6)
      .attr('fill', (t) => t.relleno).attr('opacity', (t) => t.opacidad);

    // Nombre y cantidad de cada zona (solo si cabe)
    nombresZona.selectAll('text').data(tramos).join('text')
      .attr('class', (t) => `nombre-zona zona-${t.clase}`)
      .attr('x', (t) => (x(t.desde) + x(t.hasta)) / 2).attr('y', Y_ZONAS).attr('dy', '0.35em')
      .attr('text-anchor', 'middle')
      .text((t) => {
        const d = DECISIONES[t.clase];
        const ancho = x(t.hasta) - x(t.desde);
        if (ancho < 40) return '';
        if (ancho < 150) return `${d.icono} ${conteos[t.clase]}`;
        return `${d.icono} ${d.texto} · ${conteos[t.clase]}`;
      });

    manijas.attr('transform', (m) => `translate(${x(umbrales[m.cual])},0)`);
    manijas.select('text').text((m) => `${m.prefijo} ${fmt.pct0(umbrales[m.cual])}`);
  }

  return { actualizar };
}
