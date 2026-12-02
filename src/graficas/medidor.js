// =============================================================
// Medidor de probabilidad de impago (semicírculo de 0 % a 100 %)
// Tres zonas según los umbrales de decisión:
//   [0, aprobarHasta)            → Aprobar          (verde azulado)
//   [aprobarHasta, rechazarDesde) → Revisión manual  (gris con rayas)
//   [rechazarDesde, 1]           → Rechazar         (vino)
// La aguja marca la probabilidad del cliente.
// =============================================================
import * as d3 from 'd3';
import { COLORES, fmt } from '../tema.js';

const ANCHO = 340;
const ALTO = 205;
const CX = ANCHO / 2;
const CY = 172;
const R_EXT = 138;
const R_INT = 104;

let contador = 0; // ids únicos para el patrón de rayas

export function crearMedidor(contenedor) {
  const angulo = d3.scaleLinear().domain([0, 1]).range([-Math.PI / 2, Math.PI / 2]);
  const idRayas = `rayas-revision-${++contador}`;

  const svg = d3.select(contenedor).append('svg')
    .attr('viewBox', `0 0 ${ANCHO} ${ALTO}`)
    .attr('role', 'img');

  // Patrón de rayas: la zona de revisión no depende solo del color
  const patron = svg.append('defs').append('pattern').attr('id', idRayas)
    .attr('width', 8).attr('height', 8).attr('patternUnits', 'userSpaceOnUse')
    .attr('patternTransform', 'rotate(45)');
  patron.append('rect').attr('width', 8).attr('height', 8).attr('fill', COLORES.revision);
  patron.append('rect').attr('width', 3).attr('height', 8).attr('fill', '#fff').attr('opacity', 0.45);

  const g = svg.append('g').attr('transform', `translate(${CX},${CY})`);
  const arco = d3.arc().innerRadius(R_INT).outerRadius(R_EXT).cornerRadius(4).padAngle(0.015);
  const zonas = g.append('g');

  // Marcas 0 %, 50 %, 100 %
  g.selectAll('text.marca').data([0, 0.5, 1]).join('text').attr('class', 'medidor-marca')
    .attr('text-anchor', 'middle')
    .attr('x', (p) => Math.sin(angulo(p)) * (R_EXT + 14))
    .attr('y', (p) => -Math.cos(angulo(p)) * (R_EXT + 14) + 4)
    .text(fmt.pct0);
  const etiquetasUmbral = g.append('g');

  // Aguja
  const aguja = g.append('g').attr('class', 'medidor-aguja');
  aguja.append('path').attr('d', `M -5 0 L 0 ${-(R_EXT - 6)} L 5 0 Z`);
  g.append('circle').attr('r', 9).attr('class', 'medidor-eje');

  let pActual = 0;

  /**
   * @param {number} p  probabilidad de impago
   * @param {{aprobarHasta: number, rechazarDesde: number}} umbrales
   */
  function actualizar(p, { aprobarHasta, rechazarDesde }, animar = true) {
    const tramos = [
      { desde: 0, hasta: aprobarHasta, relleno: COLORES.bueno },
      { desde: aprobarHasta, hasta: rechazarDesde, relleno: `url(#${idRayas})` },
      { desde: rechazarDesde, hasta: 1, relleno: COLORES.malo },
    ].filter((t) => t.hasta > t.desde);
    zonas.selectAll('path').data(tramos).join('path')
      .attr('d', (t) => arco({ startAngle: angulo(t.desde), endAngle: angulo(t.hasta) }))
      .attr('fill', (t) => t.relleno);

    etiquetasUmbral.selectAll('text').data([aprobarHasta, rechazarDesde]).join('text')
      .attr('class', 'medidor-umbral').attr('text-anchor', 'middle')
      .attr('x', (u) => Math.sin(angulo(u)) * (R_INT - 16))
      .attr('y', (u) => -Math.cos(angulo(u)) * (R_INT - 16) + 4)
      .text(fmt.pct0);

    const destino = Math.max(0, Math.min(1, p));
    const giro = (q) => `rotate(${(angulo(q) * 180) / Math.PI})`;
    if (animar) {
      const desde = pActual;
      aguja.transition().duration(650).ease(d3.easeCubicOut)
        .attrTween('transform', () => (t) => giro(desde + (destino - desde) * t));
    } else {
      aguja.interrupt().attr('transform', giro(destino));
    }
    pActual = destino;
    svg.attr('aria-label', `Probabilidad de impago: ${fmt.pct(p)}`);
  }

  return { actualizar };
}
