// =============================================================
// Curva ROC: red neuronal vs. regresión logística
// -------------------------------------------------------------
// Para cada umbral posible: qué % de los malos se detecta (eje Y) a
// cambio de qué % de los buenos se rechaza (eje X). Cuanto más pegada
// a la esquina superior izquierda, mejor ordena el modelo.
// La diagonal es un modelo que decide al azar (AUC = 0,5).
// =============================================================
import * as d3 from 'd3';
import { COLORES, fmt } from '../tema.js';
import { mostrarTooltip, moverTooltip, ocultarTooltip } from './comunes.js';

const ANCHO = 430;
const ALTO = 330;
const M = { arriba: 14, derecha: 18, abajo: 44, izquierda: 54 };

/**
 * @param {HTMLElement} contenedor
 * @param {Array<{clave, nombre, color, discontinua}>} series
 */
export function crearGraficaRoc(contenedor, series) {
  const x = d3.scaleLinear().domain([0, 1]).range([M.izquierda, ANCHO - M.derecha]);
  const y = d3.scaleLinear().domain([0, 1]).range([ALTO - M.abajo, M.arriba]);

  const svg = d3.select(contenedor).append('svg').attr('viewBox', `0 0 ${ANCHO} ${ALTO}`);
  svg.append('g').attr('class', 'eje').attr('transform', `translate(0,${ALTO - M.abajo})`)
    .call(d3.axisBottom(x).ticks(5).tickFormat(fmt.pct0).tickSize(-(ALTO - M.arriba - M.abajo)).tickSizeOuter(0))
    .call((g) => g.select('.domain').remove());
  svg.append('g').attr('class', 'eje').attr('transform', `translate(${M.izquierda},0)`)
    .call(d3.axisLeft(y).ticks(5).tickFormat(fmt.pct0).tickSize(-(ANCHO - M.izquierda - M.derecha)).tickSizeOuter(0))
    .call((g) => g.select('.domain').remove());
  svg.append('text').attr('class', 'titulo-eje').attr('x', (M.izquierda + ANCHO - M.derecha) / 2)
    .attr('y', ALTO - 6).attr('text-anchor', 'middle').text('% de buenos pagadores rechazados (falsas alarmas)');
  svg.append('text').attr('class', 'titulo-eje').attr('transform', 'rotate(-90)')
    .attr('x', -(M.arriba + ALTO - M.abajo) / 2).attr('y', 14).attr('text-anchor', 'middle')
    .text('% de malos pagadores detectados');

  // Diagonal del azar
  svg.append('line').attr('class', 'linea-referencia')
    .attr('x1', x(0)).attr('y1', y(0)).attr('x2', x(1)).attr('y2', y(1));
  svg.append('text').attr('class', 'etiqueta-referencia')
    .attr('transform', `translate(${x(0.62)},${y(0.62)}) rotate(${(Math.atan2(y(1) - y(0), x(1) - x(0)) * 180) / Math.PI})`)
    .attr('dy', '1.1em').attr('text-anchor', 'middle').text('azar (AUC 0,5)');

  const linea = d3.line().x((d) => x(d.fpr)).y((d) => y(d.tpr)).curve(d3.curveStepAfter);
  const caminos = svg.append('g').selectAll('path').data(series).join('path')
    .attr('fill', 'none').attr('stroke', (s) => s.color).attr('stroke-width', (s) => (s.discontinua ? 2 : 2.5))
    .attr('stroke-dasharray', (s) => (s.discontinua ? '6 4' : null));
  // Leyenda dentro de la gráfica (abajo a la derecha, zona vacía bajo la diagonal):
  // muestra de línea + nombre + AUC. Las dos curvas van muy juntas, por eso no se rotulan sobre la línea.
  const leyenda = svg.append('g').selectAll('g').data(series).join('g')
    .attr('transform', (s, k) => `translate(${x(0.42)},${y(0.2) + k * 20})`);
  leyenda.append('line').attr('x2', 24).attr('stroke', (s) => s.color).attr('stroke-width', 2.5)
    .attr('stroke-dasharray', (s) => (s.discontinua ? '6 4' : null));
  const etiquetas = leyenda.append('text').attr('class', 'etiqueta-directa').attr('x', 32).attr('dy', '0.35em');

  // Punto de operación: dónde queda el umbral de rechazo actual sobre la curva de la red
  const operacion = svg.append('g').attr('class', 'punto-operacion');
  operacion.append('circle').attr('r', 6);
  const textoOperacion = operacion.append('text').attr('class', 'halo').attr('dy', '0.35em');

  // Lectura al pasar el mouse: el punto más cercano de cada curva para ese % de buenos rechazados
  let curvas = {};
  const cruz = svg.append('g').attr('visibility', 'hidden');
  cruz.append('line').attr('class', 'cruz-linea').attr('y1', M.arriba).attr('y2', ALTO - M.abajo);
  const puntosCruz = cruz.selectAll('circle').data(series).join('circle')
    .attr('r', 4.5).attr('fill', (s) => s.color).attr('stroke', COLORES.superficie).attr('stroke-width', 2);
  const tprEn = (puntos, fpr) => {
    let tpr = 0;
    for (const q of puntos) if (q.fpr <= fpr + 1e-12) tpr = Math.max(tpr, q.tpr);
    return tpr;
  };
  svg.append('rect').attr('fill', 'transparent')
    .attr('x', M.izquierda).attr('y', M.arriba)
    .attr('width', ANCHO - M.izquierda - M.derecha).attr('height', ALTO - M.arriba - M.abajo)
    .on('mousemove', (evento) => {
      const fpr = Math.max(0, Math.min(1, x.invert(d3.pointer(evento)[0])));
      cruz.attr('visibility', 'visible').attr('transform', `translate(${x(fpr)},0)`);
      puntosCruz.attr('cy', (s) => y(tprEn(curvas[s.clave].puntos, fpr)));
      const filas = series.map((s) => `<span class="tt-muestra" style="background:${s.color}"></span>${s.nombre}: detecta
        <b>${fmt.pct0(tprEn(curvas[s.clave].puntos, fpr))}</b> de los malos`).join('<br>');
      mostrarTooltip(evento, `Rechazando al <b>${fmt.pct0(fpr)}</b> de los buenos:<br>${filas}`);
      moverTooltip(evento);
    })
    .on('mouseleave', () => { cruz.attr('visibility', 'hidden'); ocultarTooltip(); });

  /**
   * @param {Object<string, {puntos, auc}>} nuevasCurvas  por clave de serie
   * @param {{fpr, tpr, texto}|null} puntoOperacion
   */
  function actualizar(nuevasCurvas, puntoOperacion) {
    curvas = nuevasCurvas;
    caminos.attr('d', (s) => linea(curvas[s.clave].puntos));
    etiquetas.text((s) => `${s.nombre} · AUC ${fmt.dec3(curvas[s.clave].auc)}`);
    if (puntoOperacion) {
      operacion.attr('visibility', 'visible')
        .attr('transform', `translate(${x(puntoOperacion.fpr)},${y(puntoOperacion.tpr)})`);
      const aLaIzquierda = puntoOperacion.fpr > 0.55;
      textoOperacion.attr('x', aLaIzquierda ? -10 : 10).attr('text-anchor', aLaIzquierda ? 'end' : 'start')
        .attr('y', 14).text(puntoOperacion.texto);
    } else {
      operacion.attr('visibility', 'hidden');
    }
  }

  return { actualizar };
}
