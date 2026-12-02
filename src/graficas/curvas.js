// =============================================================
// Gráfica de líneas por época (pérdida o exactitud).
// Una serie por conjunto de datos (entrenamiento / prueba), con
// etiqueta directa al final de cada línea, líneas de referencia
// opcionales y una cruz de lectura al pasar el mouse.
// =============================================================
import * as d3 from 'd3';
import { COLORES } from '../tema.js';
import { mostrarTooltip, moverTooltip, ocultarTooltip } from './comunes.js';

const ANCHO = 560;
const ALTO = 210;
const M = { arriba: 12, derecha: 104, abajo: 38, izquierda: 50 };

/**
 * @param {HTMLElement} contenedor
 * @param {object} op
 *   series: [{clave, nombre, color, discontinua}]
 *   formato: función para los valores
 *   tituloY: texto del eje Y
 *   dominioY: (historia) => [min, max]
 *   referencias: [{valor, etiqueta}]
 */
export function crearGraficaLineas(contenedor, { series, formato, tituloY, dominioY, referencias = [] }) {
  const x = d3.scaleLinear().range([M.izquierda, ANCHO - M.derecha]);
  const y = d3.scaleLinear().range([ALTO - M.abajo, M.arriba]);

  const svg = d3.select(contenedor).append('svg').attr('viewBox', `0 0 ${ANCHO} ${ALTO}`);
  const ejeX = svg.append('g').attr('class', 'eje').attr('transform', `translate(0,${ALTO - M.abajo})`);
  const ejeY = svg.append('g').attr('class', 'eje').attr('transform', `translate(${M.izquierda},0)`);
  svg.append('text').attr('class', 'titulo-eje').attr('x', (M.izquierda + ANCHO - M.derecha) / 2)
    .attr('y', ALTO - 4).attr('text-anchor', 'middle').text('Época');
  svg.append('text').attr('class', 'titulo-eje').attr('transform', 'rotate(-90)')
    .attr('x', -(M.arriba + ALTO - M.abajo) / 2).attr('y', 13).attr('text-anchor', 'middle').text(tituloY);

  const capaReferencias = svg.append('g');
  const linea = (clave) => d3.line().x((d) => x(d.epoca)).y((d) => y(d[clave]));
  const caminos = svg.append('g').selectAll('path').data(series).join('path')
    .attr('fill', 'none').attr('stroke', (s) => s.color).attr('stroke-width', 2.25)
    .attr('stroke-linejoin', 'round').attr('stroke-dasharray', (s) => (s.discontinua ? '6 4' : null));
  const etiquetas = svg.append('g').selectAll('text').data(series).join('text')
    .attr('class', 'etiqueta-directa').attr('dy', '0.35em');

  // Cruz de lectura
  const cruz = svg.append('g').attr('visibility', 'hidden');
  cruz.append('line').attr('class', 'cruz-linea').attr('y1', M.arriba).attr('y2', ALTO - M.abajo);
  const puntosCruz = cruz.selectAll('circle').data(series).join('circle')
    .attr('r', 4.5).attr('fill', (s) => s.color).attr('stroke', COLORES.superficie).attr('stroke-width', 2);

  let historia = [];
  svg.append('rect').attr('fill', 'transparent')
    .attr('x', M.izquierda).attr('y', M.arriba)
    .attr('width', ANCHO - M.izquierda - M.derecha).attr('height', ALTO - M.arriba - M.abajo)
    .on('mousemove', (evento) => {
      if (!historia.length) return;
      const [mx] = d3.pointer(evento);
      const epoca = Math.round(x.invert(mx));
      const fila = historia[Math.max(0, Math.min(historia.length - 1, epoca))];
      cruz.attr('visibility', 'visible').attr('transform', `translate(${x(fila.epoca)},0)`);
      puntosCruz.attr('cy', (s) => y(fila[s.clave]));
      const filas = series.map((s) =>
        `<span class="tt-muestra" style="background:${s.color}"></span>${s.nombre}: <b>${formato(fila[s.clave])}</b>`).join('<br>');
      mostrarTooltip(evento, `<b>Época ${fila.epoca}</b><br>${filas}`);
      moverTooltip(evento);
    })
    .on('mouseleave', () => { cruz.attr('visibility', 'hidden'); ocultarTooltip(); });

  function actualizar(nuevaHistoria, epocasMaximas) {
    historia = nuevaHistoria;
    x.domain([0, epocasMaximas]);
    y.domain(dominioY(historia)).nice();
    ejeX.call(d3.axisBottom(x).ticks(6).tickSizeOuter(0));
    ejeY.call(d3.axisLeft(y).ticks(5).tickFormat(formato).tickSize(-(ANCHO - M.izquierda - M.derecha)).tickSizeOuter(0));
    ejeY.select('.domain').remove();

    const refs = capaReferencias.selectAll('g').data(referencias).join((e) => {
      const g = e.append('g');
      g.append('line').attr('class', 'linea-referencia');
      g.append('text').attr('class', 'etiqueta-referencia').attr('dy', '-0.4em');
      return g;
    });
    refs.select('line').attr('x1', M.izquierda).attr('x2', ANCHO - M.derecha)
      .attr('y1', (r) => y(r.valor)).attr('y2', (r) => y(r.valor));
    refs.select('text').attr('x', M.izquierda + 6).attr('y', (r) => y(r.valor)).text((r) => r.etiqueta);

    caminos.attr('d', (s) => linea(s.clave)(historia));

    // Etiquetas directas al final de cada línea, separadas si se tocan
    const ultima = historia.at(-1);
    if (!ultima) return;
    const posiciones = series.map((s) => ({ s, y: y(ultima[s.clave]) }));
    posiciones.sort((a, b) => a.y - b.y);
    for (let k = 1; k < posiciones.length; k++) {
      if (posiciones[k].y - posiciones[k - 1].y < 15) posiciones[k].y = posiciones[k - 1].y + 15;
    }
    etiquetas.each(function (s) {
      const p = posiciones.find((q) => q.s === s);
      d3.select(this).attr('x', x(ultima.epoca) + 7).attr('y', p.y)
        .text(`${s.nombre.split(' ')[0]} ${formato(ultima[s.clave])}`);
    });
  }

  return { actualizar };
}
