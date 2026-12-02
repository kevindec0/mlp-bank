// =============================================================
// Recta del z-score
// -------------------------------------------------------------
// Muestra dónde cae un valor normalizado entre los 800 clientes de
// entrenamiento: columnas grises = cuántos clientes tienen cada z;
// la marca oscura = el valor elegido. 0 = cliente promedio.
// =============================================================
import * as d3 from 'd3';
import { fmt } from '../tema.js';

const ANCHO = 560;
const ALTO = 150;
const M = { arriba: 26, derecha: 16, abajo: 40, izquierda: 16 };
const LIMITE = 3.5; // la recta va de −3,5 a +3,5

export function crearRectaZ(contenedor) {
  const x = d3.scaleLinear().domain([-LIMITE, LIMITE]).range([M.izquierda, ANCHO - M.derecha]).clamp(true);
  const y = d3.scaleLinear().range([ALTO - M.abajo, M.arriba + 6]);

  const svg = d3.select(contenedor).append('svg').attr('viewBox', `0 0 ${ANCHO} ${ALTO}`)
    .attr('role', 'img');
  // Franja de ±1 desviación: "lo normal"
  svg.append('rect').attr('class', 'franja-z')
    .attr('x', x(-1)).attr('width', x(1) - x(-1)).attr('y', M.arriba).attr('height', ALTO - M.arriba - M.abajo);
  svg.append('text').attr('class', 'pista').attr('x', x(0)).attr('y', M.arriba - 8).attr('text-anchor', 'middle')
    .text('de −1 a +1: a una desviación del promedio');
  const columnas = svg.append('g');
  svg.append('g').attr('class', 'eje').attr('transform', `translate(0,${ALTO - M.abajo})`)
    .call(d3.axisBottom(x).ticks(7).tickFormat((v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v)).tickSizeOuter(0));
  svg.append('text').attr('class', 'titulo-eje').attr('x', ANCHO / 2).attr('y', ALTO - 4)
    .attr('text-anchor', 'middle').text('Valor normalizado (z) que recibe la red');

  const marca = svg.append('g').attr('class', 'marca-z');
  marca.append('line').attr('y1', M.arriba - 2).attr('y2', ALTO - M.abajo);
  marca.append('circle').attr('cy', ALTO - M.abajo).attr('r', 6);
  const textoMarca = marca.append('text').attr('class', 'halo').attr('y', M.arriba + 10).attr('dy', '0.35em');

  /**
   * @param {number[]} zEntrenamiento  z de cada cliente de entrenamiento
   * @param {number} zActual
   */
  function actualizar(zEntrenamiento, zActual) {
    // Variables con pocos valores distintos (categorías): una columna por valor.
    // Numéricas: 28 intervalos iguales.
    const distintos = [...new Set(zEntrenamiento.map((z) => z.toFixed(6)))];
    let barras;
    if (distintos.length <= 8) {
      barras = distintos.map((k) => {
        const z = +k;
        return { x0: z - 0.08, x1: z + 0.08, n: zEntrenamiento.filter((v) => Math.abs(v - z) < 1e-5).length };
      });
    } else {
      barras = d3.bin().domain([-LIMITE, LIMITE]).thresholds(d3.range(-LIMITE, LIMITE, 0.25))(
        zEntrenamiento.map((z) => Math.max(-LIMITE, Math.min(LIMITE - 1e-9, z)))).map((b) => ({ x0: b.x0, x1: b.x1, n: b.length }));
    }
    y.domain([0, d3.max(barras, (b) => b.n)]);
    columnas.selectAll('rect').data(barras).join('rect').attr('class', 'columna-z')
      .attr('x', (b) => x(b.x0) + 1).attr('width', (b) => Math.max(1, x(b.x1) - x(b.x0) - 2))
      .attr('y', (b) => y(b.n)).attr('height', (b) => y(0) - y(b.n)).attr('rx', 2);

    const xm = x(zActual);
    marca.attr('transform', `translate(${xm},0)`);
    const alLado = xm > ANCHO - 110 ? -1 : 1;
    textoMarca.attr('x', alLado * 9).attr('text-anchor', alLado < 0 ? 'end' : 'start')
      .text(`z = ${fmt.signo(zActual).replace('-', '−')}`);
    svg.attr('aria-label', `Valor normalizado ${fmt.dec2(zActual)}`);
  }

  return { actualizar };
}
