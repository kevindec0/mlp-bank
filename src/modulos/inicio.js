// =============================================================
// Portada y capítulo 01 · El reto
// -------------------------------------------------------------
// Portada: la pregunta de negocio, cuatro cifras y el equipo.
// 01 · El reto: el desbalance (100 cuadritos), la matriz de costos
// y una gráfica del costo esperado de aprobar vs. rechazar, donde
// se ve por qué el umbral es 1/6 y no 50 %.
// Todas las cifras se calculan con los datos (nada escrito a mano).
// =============================================================
import * as d3 from 'd3';
import { datos } from '../estado.js';
import { COSTOS, UMBRAL_TEORICO } from '../nn/metricas.js';
import { COLORES, fmt } from '../tema.js';
import { cabeceraCapitulo } from '../capitulo.js';
import { mostrarTooltip, moverTooltip, ocultarTooltip } from '../graficas/comunes.js';

export function montarInicio(contenedor) {
  const total = datos.clientes.length;
  const malos = datos.clientes.filter((c) => c.malo === 1).length;
  const tasa = malos / total;
  const nMalos100 = Math.round(tasa * 100);
  const parametros = 8 * 6 + 6 + 6 * 4 + 4 + 4 + 1;

  const cuadritos = Array.from({ length: 100 }, (_, k) =>
    `<i class="cuadrito ${k >= 100 - nMalos100 ? 'cuadrito-malo' : 'cuadrito-bueno'}"></i>`).join('');

  contenedor.innerHTML = `
  <section class="portada" id="inicio" data-formacion="nube">
    <p class="portada-sobre">Inteligencia de Negocios · Institución Universitaria del Putumayo</p>
    <h1 class="portada-titulo">¿A quién le presta<br>el <em>banco</em>?</h1>
    <p class="portada-entrada">Una red neuronal escrita desde cero aprende de <b>${fmt.entero(total)} créditos reales</b> a estimar
      el riesgo de que un cliente no pague. Después convertimos ese riesgo en una <b>decisión de negocio</b>: aprobar,
      revisar o rechazar, al menor costo para el banco.</p>
    <dl class="portada-cifras">
      <div><dt>créditos reales</dt><dd>${fmt.entero(total)}</dd></div>
      <div><dt>no pagaron</dt><dd class="texto-malo">${fmt.pct0(tasa).replace('%', ' %')}</dd></div>
      <div><dt>más caro un error que el otro</dt><dd>${COSTOS.maloAprobado} ×</dd></div>
      <div><dt>parámetros que aprende la red</dt><dd>${parametros}</dd></div>
    </dl>
    <p class="portada-equipo">Kevin Erazo · Dayan Gómez · Sebastián Maigual</p>
    <a class="portada-bajar" href="#reto"><span>Desliza para empezar</span><i aria-hidden="true"></i></a>
  </section>

  <section class="capitulo" id="reto" data-formacion="cuadricula">
    ${cabeceraCapitulo({
      numero: '01', nombre: 'El reto',
      titulo: 'Acertar no basta: hay que <em>equivocarse barato</em>',
      entrada: `Un banco puede equivocarse de dos formas. Si <b>aprueba a quien no paga</b>, pierde el dinero; si
        <b>rechaza a quien sí paga</b>, pierde un buen cliente. Los dos errores no cuestan lo mismo.`,
    })}

    <div class="reto-grilla">
      <article class="tarjeta reto-desbalance">
        <h3>${nMalos100} de cada 100 no pagaron</h3>
        <div class="cuadritos cuadritos-grandes" role="img" aria-label="De cada 100 clientes, ${nMalos100} no pagaron">${cuadritos}</div>
        <div class="leyenda">
          <span><i class="muestra-punto" style="background:${COLORES.bueno};border-radius:2px"></i>pagó (${100 - nMalos100})</span>
          <span><i class="muestra-punto" style="background:${COLORES.malo};border-radius:2px"></i>no pagó (${nMalos100})</span>
        </div>
        <p class="que-veo"><strong>Ojo:</strong> un banco que <b>aprueba a todos</b> ya "acierta" el ${100 - nMalos100} % de las
          veces sin pensar. Por eso la exactitud sola engaña.</p>
      </article>

      <article class="tarjeta reto-costos">
        <h3>La matriz de costos</h3>
        <table class="matriz-costos">
          <thead><tr><th>Realidad ↓ · Decisión →</th><th class="texto-bueno">✓ Aprobar</th><th class="texto-malo">✕ Rechazar</th></tr></thead>
          <tbody>
            <tr><th class="texto-bueno">✓ Pagó</th><td class="costo-cero">0<span>acierto</span></td>
              <td class="costo-leve">${COSTOS.buenoRechazado}<span>perdimos un buen cliente</span></td></tr>
            <tr><th class="texto-malo">✕ No pagó</th><td class="costo-grave">${COSTOS.maloAprobado}<span>perdimos el dinero</span></td>
              <td class="costo-cero">0<span>acierto</span></td></tr>
          </tbody>
        </table>
        <p class="que-veo"><strong>¿Qué estoy viendo?</strong> Cuánto le cuesta al banco cada combinación de lo que decide y lo
          que pasa después. Es la matriz propuesta por los autores del dataset.</p>
      </article>

      <article class="tarjeta reto-regla regla">
        <div class="panel-titulo">
          <h3>De la probabilidad a la decisión: la regla del 1/6</h3>
          <div class="leyenda">
            <span><i class="muestra-linea" style="border-color:${COLORES.bueno}"></i>costo de aprobar = ${COSTOS.maloAprobado} × p</span>
            <span><i class="muestra-linea discontinua" style="border-color:${COLORES.malo}"></i>costo de rechazar = ${COSTOS.buenoRechazado} × (1 − p)</span>
          </div>
        </div>
        <div class="grafica" id="i-grafica-regla"></div>
        <p class="regla-resultado">Conviene rechazar cuando ${COSTOS.maloAprobado}p &gt; 1 − p, es decir, cuando
          <b class="cifra">p &gt; 1/6 ≈ ${fmt.pct0(UMBRAL_TEORICO).replace('%', ' %')}</b>, no desde el 50 %.</p>
        <p class="que-veo"><strong>¿Qué estoy viendo?</strong> Si la red dice que un cliente tiene probabilidad <b>p</b> de no
          pagar, cada línea es el costo promedio de cada decisión. Siempre conviene la más baja. Pasa el mouse por la gráfica.</p>
      </article>
    </div>
  </section>`;

  dibujarRegla(contenedor.querySelector('#i-grafica-regla'));
}

/** Costo esperado de aprobar (5p) y de rechazar (1 − p) según la probabilidad de impago. */
function dibujarRegla(contenedor) {
  const ancho = 760;
  const alto = 300;
  const m = { arriba: 18, derecha: 24, abajo: 44, izquierda: 52 };
  const x = d3.scaleLinear([0, 1], [m.izquierda, ancho - m.derecha]);
  const y = d3.scaleLinear([0, COSTOS.maloAprobado * 0.6], [alto - m.abajo, m.arriba]);
  const p = d3.range(0, 0.6001, 0.005);
  const aprobar = (v) => COSTOS.maloAprobado * v;
  const rechazar = (v) => COSTOS.buenoRechazado * (1 - v);
  const u = UMBRAL_TEORICO;

  const svg = d3.select(contenedor).append('svg')
    .attr('viewBox', `0 0 ${ancho} ${alto}`).attr('role', 'img')
    .attr('aria-label', 'Costo esperado de aprobar y de rechazar según la probabilidad de impago; se cruzan en 1/6');
  x.domain([0, 0.6]);

  // Zonas: a la izquierda conviene aprobar, a la derecha rechazar
  svg.append('rect').attr('x', x(0)).attr('y', m.arriba).attr('width', x(u) - x(0)).attr('height', alto - m.arriba - m.abajo)
    .attr('fill', COLORES.bueno).attr('opacity', 0.08);
  svg.append('rect').attr('x', x(u)).attr('y', m.arriba).attr('width', x(0.6) - x(u)).attr('height', alto - m.arriba - m.abajo)
    .attr('fill', COLORES.malo).attr('opacity', 0.08);
  svg.append('text').attr('class', 'nombre-zona zona-aprobar').attr('x', x(u / 2)).attr('y', m.arriba + 18).attr('text-anchor', 'middle').text('aprobar');
  svg.append('text').attr('class', 'nombre-zona zona-rechazar').attr('x', x((u + 0.6) / 2)).attr('y', m.arriba + 18).attr('text-anchor', 'middle').text('rechazar');

  svg.append('g').attr('class', 'eje').attr('transform', `translate(0,${alto - m.abajo})`)
    .call(d3.axisBottom(x).ticks(6).tickFormat((v) => fmt.pct0(v)).tickSize(-(alto - m.arriba - m.abajo)).tickPadding(8));
  svg.append('g').attr('class', 'eje').attr('transform', `translate(${m.izquierda},0)`)
    .call(d3.axisLeft(y).ticks(4).tickFormat((v) => fmt.dec2(v).replace(/,00$/, '')).tickSize(-(ancho - m.izquierda - m.derecha)).tickPadding(8));
  svg.selectAll('.eje .domain').remove();
  svg.append('text').attr('class', 'titulo-eje').attr('x', ancho - m.derecha).attr('y', alto - 6).attr('text-anchor', 'end')
    .text('p = probabilidad de impago que da la red →');
  svg.append('text').attr('class', 'titulo-eje').attr('x', m.izquierda - 40).attr('y', m.arriba - 4).text('costo esperado');

  const linea = (f) => d3.line().x((v) => x(v)).y((v) => y(f(v)))(p);
  svg.append('path').attr('d', linea(aprobar)).attr('fill', 'none').attr('stroke', COLORES.bueno).attr('stroke-width', 2.5);
  svg.append('path').attr('d', linea(rechazar)).attr('fill', 'none').attr('stroke', COLORES.malo).attr('stroke-width', 2.5).attr('stroke-dasharray', '7 5');

  // Cruce en 1/6
  svg.append('line').attr('class', 'linea-referencia').attr('x1', x(u)).attr('x2', x(u)).attr('y1', m.arriba).attr('y2', alto - m.abajo);
  svg.append('circle').attr('cx', x(u)).attr('cy', y(aprobar(u))).attr('r', 5.5).attr('fill', COLORES.resalte).attr('stroke', COLORES.superficie).attr('stroke-width', 2);
  svg.append('text').attr('class', 'etiqueta-directa halo').attr('x', x(u) + 10).attr('y', y(aprobar(u)) - 10)
    .text(`se cruzan en p = 1/6 ≈ ${fmt.pct0(u)}`);
  svg.append('text').attr('class', 'etiqueta-referencia').attr('x', x(0.5)).attr('y', y(rechazar(0.5)) - 10).attr('text-anchor', 'middle')
    .text('a 50 % ya es tarde');

  // Lectura con el mouse
  const cruz = svg.append('g').attr('pointer-events', 'none').style('display', 'none');
  cruz.append('line').attr('class', 'cruz-linea').attr('y1', m.arriba).attr('y2', alto - m.abajo);
  const puntoA = cruz.append('circle').attr('r', 4.5).attr('fill', COLORES.bueno).attr('stroke', COLORES.superficie).attr('stroke-width', 2);
  const puntoR = cruz.append('circle').attr('r', 4.5).attr('fill', COLORES.malo).attr('stroke', COLORES.superficie).attr('stroke-width', 2);
  svg.append('rect').attr('x', m.izquierda).attr('y', m.arriba).attr('width', ancho - m.izquierda - m.derecha)
    .attr('height', alto - m.arriba - m.abajo).attr('fill', 'transparent')
    .on('mousemove', (evento) => {
      const v = Math.max(0, Math.min(0.6, x.invert(d3.pointer(evento)[0])));
      cruz.style('display', null).select('line').attr('x1', x(v)).attr('x2', x(v));
      puntoA.attr('cx', x(v)).attr('cy', y(aprobar(v)));
      puntoR.attr('cx', x(v)).attr('cy', y(rechazar(v)));
      const conviene = aprobar(v) < rechazar(v) ? '<b class="texto-bueno">✓ conviene aprobar</b>' : '<b class="texto-malo">✕ conviene rechazar</b>';
      mostrarTooltip(evento, `<b>p = ${fmt.pct0(v)}</b><br>
        Aprobar: ${COSTOS.maloAprobado} × ${fmt.dec2(v)} = <b>${fmt.dec2(aprobar(v))}</b><br>
        Rechazar: 1 × ${fmt.dec2(1 - v)} = <b>${fmt.dec2(rechazar(v))}</b><br>${conviene}`);
      moverTooltip(evento);
    })
    .on('mouseleave', () => { cruz.style('display', 'none'); ocultarTooltip(); });
}
