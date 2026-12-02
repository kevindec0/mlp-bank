// =============================================================
// Costo vs. umbral (un solo umbral, sin revisión manual)
// -------------------------------------------------------------
// Para cada umbral u: se rechaza a quien tenga p ≥ u y se aprueba al
// resto. Costo = 5 × malos aprobados + 1 × buenos rechazados, por
// cada 100 clientes (así entrenamiento y prueba se comparan).
// El umbral se ELIGE en la curva de entrenamiento (su mínimo) y se
// MIDE en la de prueba.
// =============================================================
import * as d3 from 'd3';
import { COLORES, fmt } from '../tema.js';
import { mostrarTooltip, moverTooltip, ocultarTooltip } from './comunes.js';

const ANCHO = 560;
const ALTO = 300;
const M = { arriba: 16, derecha: 20, abajo: 44, izquierda: 52 };

/**
 * @param {HTMLElement} contenedor
 * @param {Array<{clave, nombre, color, discontinua}>} series
 */
export function crearGraficaCosto(contenedor, series) {
  const x = d3.scaleLinear().domain([0, 1]).range([M.izquierda, ANCHO - M.derecha]);
  const y = d3.scaleLinear().range([ALTO - M.abajo, M.arriba]);

  const svg = d3.select(contenedor).append('svg').attr('viewBox', `0 0 ${ANCHO} ${ALTO}`);
  const ejeX = svg.append('g').attr('class', 'eje').attr('transform', `translate(0,${ALTO - M.abajo})`);
  const ejeY = svg.append('g').attr('class', 'eje').attr('transform', `translate(${M.izquierda},0)`);
  svg.append('text').attr('class', 'titulo-eje').attr('x', (M.izquierda + ANCHO - M.derecha) / 2)
    .attr('y', ALTO - 6).attr('text-anchor', 'middle').text('Umbral de rechazo (probabilidad de impago)');
  svg.append('text').attr('class', 'titulo-eje').attr('transform', 'rotate(-90)')
    .attr('x', -(M.arriba + ALTO - M.abajo) / 2).attr('y', 13).attr('text-anchor', 'middle')
    .text('Costo por cada 100 clientes');

  const capaReferencias = svg.append('g');
  const linea = d3.line().x((d) => x(d.umbral)).y((d) => y(d.costo));
  const caminos = svg.append('g').selectAll('path').data(series).join('path')
    .attr('fill', 'none').attr('stroke', (s) => s.color).attr('stroke-width', 2.25)
    .attr('stroke-dasharray', (s) => (s.discontinua ? '6 4' : null));

  // Mínimo de la curva de entrenamiento = umbral elegido
  const minimo = svg.append('g').attr('class', 'punto-minimo');
  minimo.append('circle').attr('r', 6);
  const textoMinimo = minimo.append('text').attr('class', 'halo').attr('x', 8).attr('y', 20);

  // Cruz de lectura
  let curvas = {};
  const cruz = svg.append('g').attr('visibility', 'hidden');
  cruz.append('line').attr('class', 'cruz-linea').attr('y1', M.arriba).attr('y2', ALTO - M.abajo);
  const puntosCruz = cruz.selectAll('circle').data(series).join('circle')
    .attr('r', 4.5).attr('fill', (s) => s.color).attr('stroke', COLORES.superficie).attr('stroke-width', 2);
  svg.append('rect').attr('fill', 'transparent')
    .attr('x', M.izquierda).attr('y', M.arriba)
    .attr('width', ANCHO - M.izquierda - M.derecha).attr('height', ALTO - M.arriba - M.abajo)
    .on('mousemove', (evento) => {
      const k = Math.max(0, Math.min(100, Math.round(x.invert(d3.pointer(evento)[0]) * 100)));
      cruz.attr('visibility', 'visible').attr('transform', `translate(${x(k / 100)},0)`);
      puntosCruz.attr('cy', (s) => y(curvas[s.clave][k].costo));
      const filas = series.map((s) => `<span class="tt-muestra" style="background:${s.color}"></span>${s.nombre}:
        <b>${fmt.dec2(curvas[s.clave][k].costo).replace(/,00$/, '')}</b>`).join('<br>');
      mostrarTooltip(evento, `<b>Rechazar si p ≥ ${fmt.pct0(k / 100)}</b><br>${filas}`);
      moverTooltip(evento);
    })
    .on('mouseleave', () => { cruz.attr('visibility', 'hidden'); ocultarTooltip(); });

  /**
   * @param {Object<string, Array<{umbral, costo}>>} nuevasCurvas  por clave de serie
   * @param {object} op
   *   elegido: {umbral, costo, texto}  punto marcado sobre la curva de entrenamiento
   *   referencias: [{valor, etiqueta, eje: 'x'|'y'}]
   */
  function actualizar(nuevasCurvas, { elegido, referencias = [] }) {
    curvas = nuevasCurvas;
    const maximo = d3.max(Object.values(curvas).flat(), (d) => d.costo);
    y.domain([0, maximo * 1.05]).nice();
    ejeX.call(d3.axisBottom(x).ticks(10).tickFormat(fmt.pct0).tickSizeOuter(0));
    ejeY.call(d3.axisLeft(y).ticks(6).tickSize(-(ANCHO - M.izquierda - M.derecha)).tickSizeOuter(0));
    ejeY.select('.domain').remove();

    const refs = capaReferencias.selectAll('g').data(referencias).join((e) => {
      const g = e.append('g');
      g.append('line').attr('class', 'linea-referencia');
      g.append('text').attr('class', 'etiqueta-referencia halo');
      return g;
    });
    refs.select('line')
      .attr('x1', (r) => (r.eje === 'x' ? x(r.valor) : M.izquierda))
      .attr('x2', (r) => (r.eje === 'x' ? x(r.valor) : ANCHO - M.derecha))
      .attr('y1', (r) => (r.eje === 'x' ? M.arriba : y(r.valor)))
      .attr('y2', (r) => (r.eje === 'x' ? ALTO - M.abajo : y(r.valor)));
    refs.select('text')
      .attr('x', (r) => (r.eje === 'x' ? x(r.valor) + 5 : ANCHO - M.derecha - 4))
      .attr('y', (r) => (r.eje === 'x' ? M.arriba + 10 : y(r.valor) - 5))
      .attr('text-anchor', (r) => (r.eje === 'x' ? 'start' : 'end'))
      .text((r) => r.etiqueta);

    caminos.attr('d', (s) => linea(curvas[s.clave]));
    minimo.attr('transform', `translate(${x(elegido.umbral)},${y(elegido.costo)})`);
    textoMinimo.text(elegido.texto);
  }

  return { actualizar };
}
