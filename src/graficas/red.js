// =============================================================
// Dibujo de la red neuronal (D3 + SVG)
// -------------------------------------------------------------
// · Cada conexión tiene DOS líneas:
//     1. una gris fina que nunca cambia → "la conexión siempre existe";
//     2. encima, una de color cuyo GROSOR = tamaño del peso y
//        COLOR = signo (azul positivo, naranja negativo).
// · Cada neurona se pinta con su activación para el cliente de ejemplo
//   (azul = positiva, naranja = negativa, gris = cerca de 0).
// · Todo lo que se dibuja se lee directamente de la red real.
// =============================================================
import * as d3 from 'd3';
import { COLORES, colorConSigno, colorProbabilidad, fmt } from '../tema.js';
import { conTooltip } from './comunes.js';

const ANCHO = 860;
const ALTO = 540;
const X_CAPAS = [250, 445, 620, 770];
const RADIO = [17, 20, 20, 29];
const ARRIBA = 92; // espacio para los títulos de capa
const ABAJO = 24;
const PESO_MAXIMO_VISUAL = 2; // pesos con |w| ≥ 2 se dibujan con el grosor máximo
const CONEXIONES_RESALTADAS = 8;

const TITULOS_CAPA = [
  ['Entradas', '8 variables del cliente'],
  ['Capa oculta 1', '6 neuronas · tanh'],
  ['Capa oculta 2', '4 neuronas · tanh'],
  ['Salida', 'sigmoide'],
];

const nombreNeurona = (capa, indice, nombresEntradas) =>
  capa === 0 ? `la entrada «${nombresEntradas[indice]}»` : capa === 3 ? 'la salida' : `la neurona ${capa}.${indice + 1}`;

/**
 * @param {HTMLElement} contenedor
 * @param {object} opciones
 *   nombresEntradas: nombres de las 8 entradas
 *   significados:    significados[i] explica qué quiere decir un valor ALTO en la entrada i
 *   tamanos:         neuronas por capa
 *   alSeleccionar:   (opcional) función que recibe la neurona en la que se hace clic
 */
export function crearGraficaRed(contenedor, { nombresEntradas, significados = [], tamanos, alSeleccionar = null }) {
  const grosor = d3.scaleLinear().domain([0, PESO_MAXIMO_VISUAL]).range([0.5, 8]).clamp(true);

  // Posición de cada neurona
  const nodos = tamanos.flatMap((n, capa) => {
    const espacio = Math.min(54, (ALTO - ARRIBA - ABAJO) / n);
    const centro = ARRIBA + (ALTO - ARRIBA - ABAJO) / 2;
    return d3.range(n).map((i) => ({
      capa, i, x: X_CAPAS[capa], y: centro + (i - (n - 1) / 2) * espacio, r: RADIO[capa],
    }));
  });
  const nodo = (capa, i) => nodos.find((d) => d.capa === capa && d.i === i);

  // Una conexión por cada peso W[j][i] de cada capa
  const conexiones = [];
  for (let l = 0; l < tamanos.length - 1; l++) {
    for (let j = 0; j < tamanos[l + 1]; j++) {
      for (let i = 0; i < tamanos[l]; i++) {
        conexiones.push({ l, i, j, desde: nodo(l, i), hacia: nodo(l + 1, j), peso: 0, cambio: 0 });
      }
    }
  }

  const svg = d3.select(contenedor).append('svg')
    .attr('viewBox', `0 0 ${ANCHO} ${ALTO}`)
    .attr('role', 'img')
    .attr('aria-label', 'Diagrama de la red neuronal: 8 entradas, dos capas ocultas de 6 y 4 neuronas, y una salida');

  // Títulos de capa
  const titulos = svg.append('g').selectAll('g').data(TITULOS_CAPA).join('g')
    .attr('transform', (_, k) => `translate(${X_CAPAS[k]}, 30)`);
  titulos.append('text').attr('text-anchor', 'middle').attr('class', 'red-titulo').text((d) => d[0]);
  titulos.append('text').attr('text-anchor', 'middle').attr('y', 19).attr('class', 'red-subtitulo').text((d) => d[1]);

  // Conexiones: fantasma, halo de resaltado, peso y zona de hover (más ancha que la línea)
  const capaConexiones = svg.append('g');
  const grupos = capaConexiones.selectAll('g').data(conexiones).join('g');
  const lineas = (clase) => grupos.append('line').attr('class', clase)
    .attr('x1', (d) => d.desde.x).attr('y1', (d) => d.desde.y)
    .attr('x2', (d) => d.hacia.x).attr('y2', (d) => d.hacia.y);
  lineas('conexion-fantasma');
  const halos = lineas('conexion-halo');
  const pesos = lineas('conexion-peso');
  const zonas = lineas('conexion-zona');

  conTooltip(zonas, (d) => {
    const desde = nombreNeurona(d.l, d.i, nombresEntradas);
    const hacia = nombreNeurona(d.l + 1, d.j, nombresEntradas);
    const efecto = d.l + 1 === 3
      ? (d.peso >= 0 ? 'sube la probabilidad de impago' : 'baja la probabilidad de impago')
      : (d.peso >= 0 ? `${hacia} se activa más` : `${hacia} se activa menos`);
    const color = d.peso >= 0 ? COLORES.positivo : COLORES.negativo;
    return `<b><span class="tt-muestra" style="background:${color}"></span>Peso ${fmt.signo(d.peso)}</b><br>
      ${desde} → ${hacia}<br>
      <span class="tt-sub">${d.peso >= 0 ? 'Positivo' : 'Negativo'}: cuando sube ${desde}, ${efecto}.<br>
      ${hayCambios ? `Cambio en la última época: ${fmt.signo(d.cambio)}<br>` : ''}
      Aporte con este cliente: peso × entrada = ${fmt.signo(d.aporte)}<br>
      La conexión existe desde el inicio; entrenar solo cambia su peso.</span>`;
  });

  // Capa de "pulsos" (animación del recorrido), entre conexiones y neuronas
  const capaPulsos = svg.append('g').attr('class', 'pulsos').attr('pointer-events', 'none');

  // Neuronas
  const grupoNodos = svg.append('g').selectAll('g').data(nodos).join('g')
    .attr('class', (d) => (alSeleccionar && d.capa > 0 ? 'neurona seleccionable' : 'neurona'))
    .attr('transform', (d) => `translate(${d.x},${d.y})`);
  const anillos = grupoNodos.append('circle').attr('class', 'neurona-anillo')
    .attr('r', (d) => d.r + 6).attr('visibility', 'hidden');
  const circulos = grupoNodos.append('circle').attr('class', 'neurona-cuerpo').attr('r', (d) => d.r);
  const valores = grupoNodos.append('text').attr('class', 'neurona-valor')
    .attr('text-anchor', 'middle').attr('dy', '0.35em');

  // Nombres de las entradas a la izquierda y de la salida a la derecha
  grupoNodos.filter((d) => d.capa === 0).append('text')
    .attr('class', 'neurona-nombre').attr('x', (d) => -d.r - 10).attr('dy', '0.35em')
    .attr('text-anchor', 'end').text((d) => nombresEntradas[d.i]);
  grupoNodos.filter((d) => d.capa === 3).append('text')
    .attr('class', 'neurona-nombre').attr('y', (d) => d.r + 22).attr('text-anchor', 'middle')
    .text('P(impago)');

  conTooltip(grupoNodos, (d) => {
    if (d.capa === 0) {
      return `<b>${nombresEntradas[d.i]}</b><br>Entrada normalizada del cliente: <b>z = ${fmt.signo(d.valor)}</b><br>
        <span class="tt-sub">${d.valor >= 0 ? 'Por encima' : 'Por debajo'} del promedio (z = 0 es el cliente promedio).
        ${significados[d.i] ? `<br>Valor alto = ${significados[d.i]}.` : ''}</span>`;
    }
    const nombre = d.capa === 3 ? 'Neurona de salida' : `Neurona ${d.capa}.${d.i + 1}`;
    const activacion = d.capa === 3
      ? `p = sigmoide(z) = <b>${fmt.pct(d.valor)}</b> de probabilidad de impago`
      : `activación = tanh(z) = <b>${fmt.signo(d.valor)}</b>`;
    return `<b>${nombre}</b><br>
      z = Σ (peso × entrada) + sesgo = ${fmt.signo(d.suma)}<br>
      ${activacion}<br>
      <span class="tt-sub">Sesgo = ${fmt.signo(d.sesgo)} · ${d.capa === 3
        ? 'Sobre 50 % la red predice "mal pagador".'
        : 'Azul = se activa; naranja = se activa en sentido contrario; gris = casi apagada.'}
        ${alSeleccionar ? '<br><b>Clic</b> para ver su cálculo completo.' : ''}</span>`;
  });

  // Selección de una neurona (clic) para ver su cálculo
  let seleccionada = null;
  if (alSeleccionar) {
    grupoNodos.filter((d) => d.capa > 0).on('click', (_, d) => seleccionar(d.capa, d.i));
  }
  function seleccionar(capa, i) {
    seleccionada = nodo(capa, i);
    anillos.attr('visibility', (d) => (d === seleccionada ? 'visible' : 'hidden'));
    if (alSeleccionar) alSeleccionar(seleccionada);
  }

  // ---------- Actualización ----------
  let hayCambios = false;
  let temporizadores = [];

  /** Copia en los datos del dibujo los pesos, activaciones y aportes actuales. */
  function leerRed({ red, propagacion, cambios }) {
    const { activaciones, sumas } = propagacion;
    hayCambios = Boolean(cambios);
    for (const c of conexiones) {
      c.peso = red.capas[c.l].W[c.j][c.i];
      c.cambio = cambios ? cambios[c.l][c.j][c.i] : 0;
      c.aporte = c.peso * activaciones[c.l][c.i]; // lo que esta conexión le "entrega" a la neurona siguiente
    }
    for (const d of nodos) {
      d.valor = activaciones[d.capa][d.i];
      d.suma = d.capa > 0 ? sumas[d.capa - 1][d.i] : null;
      d.sesgo = d.capa > 0 ? red.capas[d.capa - 1].b[d.i] : null;
    }
  }

  function pintarConexiones(cambios, resaltar) {
    const umbralResalte = resaltar && cambios
      ? d3.sort(conexiones.map((c) => Math.abs(c.cambio)), d3.descending)[CONEXIONES_RESALTADAS - 1]
      : Infinity;
    pesos
      .attr('stroke', (d) => (d.peso >= 0 ? COLORES.positivo : COLORES.negativo))
      .attr('stroke-width', (d) => grosor(Math.abs(d.peso)));
    halos
      .attr('stroke-width', (d) => grosor(Math.abs(d.peso)) + 7)
      .attr('visibility', (d) => (umbralResalte > 0 && Math.abs(d.cambio) >= umbralResalte ? 'visible' : 'hidden'));
  }

  /** Pinta las neuronas hasta la capa indicada; las siguientes quedan "en espera" (blancas). */
  function pintarNodos(hastaCapa, animar = false) {
    const listo = (d) => d.capa <= hastaCapa;
    const color = (d) => (d.capa === 3 ? colorProbabilidad(d.valor) : colorConSigno(d.valor, d.capa === 0 ? 2 : 1));
    (animar ? circulos.filter(listo).transition().duration(220) : circulos.filter(listo).interrupt()).attr('fill', color);
    circulos.filter((d) => !listo(d)).interrupt().attr('fill', COLORES.superficie);
    valores
      .text((d) => (!listo(d) ? '·' : d.capa === 3 ? fmt.pct0(d.valor) : fmt.dec2(d.valor).replace('-', '−')))
      .style('fill', (d) => {
        if (!listo(d)) return COLORES.tintaTenue;
        const intensidad = d.capa === 3 ? Math.abs(d.valor - 0.5) * 2 : Math.abs(d.valor) / (d.capa === 0 ? 2 : 1);
        return intensidad > 0.55 ? COLORES.fondo : COLORES.tinta;
      });
  }

  function detenerAnimacion() {
    temporizadores.forEach((t) => t.stop());
    temporizadores = [];
    capaPulsos.selectAll('*').interrupt().remove();
  }

  /**
   * Redibuja de inmediato con el estado actual de la red (laboratorio).
   * @param {{red, propagacion, cambios: number[][][], resaltar: boolean}} p
   */
  function actualizar({ red, propagacion, cambios = null, resaltar = false }) {
    detenerAnimacion();
    leerRed({ red, propagacion, cambios });
    pintarConexiones(cambios, resaltar);
    pintarNodos(3);
    if (seleccionada && alSeleccionar) alSeleccionar(seleccionada);
  }

  /**
   * Anima el recorrido de un cliente por la red (simulador): capa por capa,
   * un "pulso" viaja por cada conexión. Tamaño y opacidad del pulso = |peso × entrada|
   * (lo que esa conexión aporta de verdad); color = signo del aporte.
   * Cuando los pulsos llegan, la neurona se pinta con su activación.
   */
  function animar({ red, propagacion }, { msPorCapa = 520 } = {}) {
    detenerAnimacion();
    leerRed({ red, propagacion, cambios: null });
    pintarConexiones(null, false);
    if (seleccionada && alSeleccionar) alSeleccionar(seleccionada);
    const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (sinMovimiento || msPorCapa === 0) return pintarNodos(3);

    pintarNodos(0);
    const radio = d3.scaleSqrt().domain([0, 1.5]).range([1.5, 7]).clamp(true);
    for (let capa = 1; capa < tamanos.length; capa++) {
      const retraso = (capa - 1) * msPorCapa;
      const viaje = msPorCapa * 0.8;
      capaPulsos.selectAll(null)
        .data(conexiones.filter((c) => c.l === capa - 1))
        .join('circle')
        .attr('cx', (c) => c.desde.x).attr('cy', (c) => c.desde.y)
        .attr('r', (c) => radio(Math.abs(c.aporte)))
        .attr('fill', (c) => (c.aporte >= 0 ? COLORES.positivo : COLORES.negativo))
        .attr('opacity', 0)
        .transition().delay(retraso).duration(viaje).ease(d3.easeCubicInOut)
        .attr('opacity', (c) => 0.25 + 0.7 * Math.min(1, Math.abs(c.aporte)))
        .attr('cx', (c) => c.hacia.x).attr('cy', (c) => c.hacia.y)
        .remove();
      temporizadores.push(d3.timeout(() => pintarNodos(capa, true), retraso + viaje));
    }
  }

  return { actualizar, animar, seleccionar };
}
