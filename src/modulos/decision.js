// =============================================================
// Panel de decisión BI
// -------------------------------------------------------------
// Convierte la probabilidad de impago de la red en una POLÍTICA:
// aprobar / revisión manual / rechazar, y mide qué le pasa al banco.
//
// Reglas de honestidad:
//   · Los umbrales "de menor costo" se eligen con los 800 clientes de
//     ENTRENAMIENTO (validación cruzada para la red pre-entrenada).
//   · Todo lo que se muestra (indicadores, matriz, métricas, ROC) se
//     mide con los 200 clientes de PRUEBA, que la red nunca vio.
// =============================================================
import { datos, estado, redPreentrenada, probabilidadesParaElegir, DECISIONES, alCambiarRed, avisar } from '../estado.js';
import { cabeceraCapitulo } from '../capitulo.js';
import { evaluarPolitica, mejorPolitica, curvaCosto, curvaRoc, claseDecision } from '../nn/decision.js';
import { auc, umbralMinimoCosto, UMBRAL_TEORICO, COSTOS } from '../nn/metricas.js';
import { crearGraficaPolitica } from '../graficas/politica.js';
import { crearMatriz } from '../graficas/matriz.js';
import { crearGraficaCosto } from '../graficas/costo.js';
import { crearGraficaRoc } from '../graficas/roc.js';
import { COLORES, fmt } from '../tema.js';

const CAPACIDADES = [0, 0.1, 0.2, 0.3];
const EDAD_CORTE = 25;
const num = (v, decimales = 1) => fmt.dec2(+v.toFixed(decimales)).replace(/,00$/, '').replace(/(,\d)0$/, '$1');

export function montarDecision(contenedor) {
  const { entrenamiento: ent, prueba: pru } = datos;
  const rl = datos.lineaBase.regresion_logistica;
  const pRegresion = pru.clientes.map((c) => rl.probabilidades_prueba[c.id]);
  const nParametrosRegresion = Object.keys(rl.coeficientes).length + 1;
  const malosPrueba = pru.y.filter((v) => v === 1).length;
  const costoAprobarTodos = COSTOS.maloAprobado * malosPrueba;

  // Por defecto decide la red pre-entrenada (24 épocas, sin sobreajuste); la del laboratorio se puede elegir
  let usarLab = false;
  const red = () => (usarLab ? estado.red : redPreentrenada);
  const textoLab = () => (estado.red.epoca > 0 ? `Laboratorio · época ${estado.red.epoca}` : 'Laboratorio · sin entrenar');

  let modelo = null; // probabilidades y curvas del modelo elegido (cambian solo al cambiar de modelo)
  let celdaElegida = null;
  let conjuntoEquidad = 'prueba';

  contenedor.innerHTML = `
  <section class="dec capitulo capitulo-amplio" id="decision" data-formacion="riesgo">
    ${cabeceraCapitulo({
      numero: '05', nombre: 'La decisión',
      titulo: 'Aprobar, <em>revisar</em> o rechazar',
      entrada: `La red no decide: da una probabilidad. Dos umbrales la convierten en una política de crédito, y la matriz de
        costos dice cuánto le cuesta al banco. Los umbrales se eligen con el entrenamiento y todo se mide con los
        <b>200 clientes de prueba</b>.`,
      extra: `<label class="control">Modelo que decide
        <select id="d-modelo">
          <option value="pre">Pre-entrenado · ${datos.preentrenado.epocas_elegidas_validacion_cruzada} épocas</option>
          <option value="lab" disabled>${textoLab()}</option>
        </select>
      </label>`,
    })}

    <article class="tarjeta dec-politica">
      <div class="dec-politica-grafica">
        <div class="panel-titulo">
          <h2>Elige la política de crédito</h2>
          <div class="leyenda">
            <span><i class="muestra-punto" style="background:${COLORES.bueno}"></i>pagó</span>
            <span><i class="muestra-punto" style="background:${COLORES.malo}"></i>no pagó</span>
          </div>
        </div>
        <div class="grafica" id="d-grafica-politica"></div>
        <p class="que-veo"><strong>¿Qué estoy viendo?</strong> Cada punto es un cliente de prueba, ubicado según la
          probabilidad de impago que le da la red. <b>Arrastra las manijas</b> para mover los umbrales: a la izquierda se
          aprueba solo, en la franja rayada lo revisa un analista y a la derecha se rechaza solo.</p>
      </div>
      <div class="dec-controles" role="group" aria-label="Umbrales y supuestos">
        <label class="control">Aprobar si la probabilidad es menor que <strong id="v-aprobar"></strong>
          <input type="range" id="c-aprobar" min="0" max="100" step="1"></label>
        <label class="control">Rechazar si es mayor o igual que <strong id="v-rechazar"></strong>
          <input type="range" id="c-rechazar" min="0" max="100" step="1"></label>
        <div class="botones-umbral">
          <button class="boton boton-secundario" id="b-teorico" title="Rechazar si 5·p > 1 − p">Regla 1/6</button>
          <button class="boton boton-secundario" id="b-optimo">Menor costo</button>
        </div>
        <p class="nota-umbral" id="d-nota-umbral"></p>
        <div class="supuestos">
          <p class="etiqueta">Supuestos del negocio</p>
          <label class="control-linea">Costo de una revisión
            <input type="number" id="c-costo-revision" min="0" max="1" step="0.05"></label>
          <label class="control-linea">Capacidad de revisión
            <select id="c-capacidad">${CAPACIDADES.map((c) => `<option value="${c}">${c === 0 ? 'sin revisión' : `${fmt.pct0(c)} de las solicitudes`}</option>`).join('')}</select></label>
          <p class="nota-umbral">Costos: aprobar a quien no paga = <b>5</b>; rechazar a quien sí paga = <b>1</b>.
            Suponemos que el analista decide bien (es optimista).</p>
        </div>
      </div>
    </article>

    <div class="dec-indicadores" id="d-indicadores" aria-live="polite"></div>

    <div class="dec-cuerpo">
      <article class="tarjeta">
        <div class="panel-titulo"><h2>¿Dónde acierta y dónde se equivoca?</h2></div>
        <div id="d-matriz"></div>
        <p class="desglose cifra" id="d-desglose"></p>
        <div id="d-lista" class="lista-clientes" aria-live="polite"></div>
        <p class="que-veo"><strong>¿Qué estoy viendo?</strong> Las filas son lo que pasó en la realidad y las columnas lo que
          decidió la política. <b>Haz clic en una celda</b> para ver sus clientes y abrir cualquiera en el simulador.</p>
      </article>

      <article class="tarjeta">
        <div class="panel-titulo"><h2>Las métricas en palabras simples</h2></div>
        <div id="d-metricas" class="metricas"></div>
      </article>

      <article class="tarjeta dec-costo">
        <div class="panel-titulo">
          <h2>¿Dónde poner el umbral? El costo según el umbral</h2>
          <div class="leyenda">
            <span><i class="muestra-linea" style="border-color:${COLORES.entrenamiento}"></i>entrenamiento</span>
            <span><i class="muestra-linea discontinua" style="border-color:${COLORES.prueba}"></i>prueba</span>
          </div>
        </div>
        <div class="grafica" id="d-grafica-costo"></div>
        <p class="que-veo"><strong>¿Qué estoy viendo?</strong> El costo de usar <b>un solo umbral</b> (sin revisión).
          Umbral bajo: se rechaza a casi todos y se pierden buenos clientes. Umbral alto: se aprueba a casi todos y se
          pagan los impagos (5 cada uno). El umbral se <b>elige</b> en el mínimo de la curva de entrenamiento y se
          <b>mide</b> en la de prueba. Compáralo con la regla teórica 1/6 (línea punteada).</p>
      </article>
    </div>
  </section>

  <section class="dec capitulo" id="comparacion" data-formacion="riesgo">
    ${cabeceraCapitulo({
      numero: '06', nombre: 'Red vs. regresión',
      titulo: '¿Valió la pena la <em>red neuronal</em>?',
      entrada: `Comparamos la red con la <b>regresión logística</b>, un modelo clásico de 9 parámetros, con los mismos datos
        y la misma política. La respuesta honesta importa más que ganar.`,
    })}
    <div class="dec-cuerpo">
      <article class="tarjeta dec-comparar">
        <div class="panel-titulo">
          <h2>Curva ROC y cifras lado a lado</h2>
          <div class="leyenda">
            <span><i class="muestra-linea" style="border-color:${COLORES.tinta}"></i>red neuronal</span>
            <span><i class="muestra-linea discontinua" style="border-color:${COLORES.tintaTenue}"></i>regresión logística</span>
          </div>
        </div>
        <div class="dec-roc">
          <div class="grafica" id="d-grafica-roc"></div>
          <div id="d-comparacion"></div>
        </div>
        <p class="que-veo"><strong>¿Qué estoy viendo?</strong> La <b>curva ROC</b>: cuántos malos pagadores detecta cada
          modelo (eje vertical) a cambio de cuántos buenos rechaza (eje horizontal), para todos los umbrales posibles.
          El <b>AUC</b> es el área bajo la curva: 0,5 = azar, 1 = perfecto. El punto marca tu umbral de rechazo.</p>
      </article>
    </div>
  </section>

  <section class="dec capitulo" id="equidad" data-formacion="riesgo">
    ${cabeceraCapitulo({
      numero: '07', nombre: 'Equidad',
      titulo: '¿Es <em>justa</em> la política?',
      entrada: `La edad no entra a la red, pero puede colarse por otras variables: los jóvenes suelen tener menos ahorros y
        menos antigüedad en el empleo. Una decisión automática también es una decisión ética, así que la auditamos.`,
    })}
    <div class="dec-cuerpo">
      <article class="tarjeta dec-equidad">
        <div class="panel-titulo">
          <h2>Auditoría por edad: menores de 25 vs. 25 o más</h2>
          <div class="opciones-equidad" role="group" aria-label="Clientes de la auditoría">
            <button class="boton boton-secundario" data-conjunto="prueba">Prueba (200)</button>
            <button class="boton boton-secundario" data-conjunto="todos">Todos (1.000)</button>
          </div>
        </div>
        <div id="d-equidad"></div>
        <p class="que-veo"><strong>¿Qué estoy viendo?</strong> La edad <b>no es una entrada de la red</b>, pero la red puede
          tratar distinto a los jóvenes de forma indirecta: suelen tener menos antigüedad laboral y menos ahorros. Aquí se
          compara qué decide la política para cada grupo.</p>
      </article>
    </div>
  </section>`;

  const $ = (id) => contenedor.querySelector(`#${id}`);

  // ---------- Gráficas ----------
  const grafPolitica = crearGraficaPolitica($('d-grafica-politica'), {
    clientes: pru.clientes,
    alMover: ({ cual, valor }) => moverUmbral(cual, valor),
  });
  const matriz = crearMatriz($('d-matriz'), {
    alElegir: (celda) => { celdaElegida = celda; mostrarLista(); },
  });
  const grafCosto = crearGraficaCosto($('d-grafica-costo'), [
    { clave: 'entrenamiento', nombre: 'Entrenamiento', color: COLORES.entrenamiento },
    { clave: 'prueba', nombre: 'Prueba', color: COLORES.prueba, discontinua: true },
  ]);
  const grafRoc = crearGraficaRoc($('d-grafica-roc'), [
    { clave: 'red', nombre: 'Red neuronal', color: COLORES.tinta },
    { clave: 'regresion', nombre: 'Regresión logística', color: COLORES.tintaTenue, discontinua: true },
  ]);

  // ---------- Modelo ----------
  function prepararModelo() {
    const r = red();
    const pPrueba = pru.X.map((x) => r.predecir(x));
    const pElegir = probabilidadesParaElegir(r);
    modelo = {
      pPrueba,
      pElegir,
      pTodos: datos.clientes.map((c) => r.predecir(c.x)),
      umbralUnico: umbralMinimoCosto(ent.y, pElegir).umbral,
      curvas: { entrenamiento: curvaCosto(ent.y, pElegir), prueba: curvaCosto(pru.y, pPrueba) },
      roc: {
        red: { puntos: curvaRoc(pru.y, pPrueba), auc: auc(pru.y, pPrueba) },
        regresion: { puntos: curvaRoc(pru.y, pRegresion), auc: auc(pru.y, pRegresion) },
      },
    };
    if (estado.modoUmbrales === 'optimo') aplicarOptimo();
  }

  // ---------- Umbrales ----------
  function aplicarOptimo() {
    estado.umbrales = mejorPolitica(ent.y, modelo.pElegir, estado.politica);
    estado.modoUmbrales = 'optimo';
  }
  function aplicarTeorico() {
    estado.umbrales = { aprobarHasta: UMBRAL_TEORICO, rechazarDesde: UMBRAL_TEORICO };
    estado.modoUmbrales = 'teorico';
  }
  /** Mueve un umbral sin cruzar el otro (aprobar ≤ rechazar). */
  function moverUmbral(cual, valor) {
    const v = Math.max(0, Math.min(1, valor));
    const u = { ...estado.umbrales, [cual]: v };
    if (cual === 'aprobarHasta' && u.rechazarDesde < v) u.rechazarDesde = v;
    if (cual === 'rechazarDesde' && u.aprobarHasta > v) u.aprobarHasta = v;
    estado.umbrales = u;
    estado.modoUmbrales = 'manual';
    actualizarPolitica();
  }

  // ---------- Dibujo ----------
  function actualizarModelo(animar) {
    prepararModelo();
    actualizarPolitica(animar);
  }

  function actualizarPolitica(animar = false) {
    const { umbrales, politica } = estado;
    const ev = evaluarPolitica(pru.y, modelo.pPrueba, umbrales, { costoRevision: politica.costoRevision });

    grafPolitica.actualizar(modelo.pPrueba, umbrales,
      { aprobar: ev.nAprobados, revision: ev.nRevision, rechazar: ev.nRechazados }, animar);
    sincronizarControles();
    mostrarIndicadores(ev);
    matriz.actualizar(ev, politica.costoRevision);
    const c = ev.costo;
    $('d-desglose').innerHTML = `Costo = 5 × ${ev.matriz.aprobar.malos} malos aprobados (${num(c.malosAprobados)})
      + 1 × ${ev.matriz.rechazar.buenos} buenos rechazados (${num(c.buenosRechazados)})
      + ${num(politica.costoRevision, 2)} × ${ev.nRevision} revisiones (${num(c.revisiones)}) = <b>${num(c.total)}</b>`;
    mostrarLista();
    mostrarMetricas(ev);
    mostrarCosto(ev);
    mostrarComparacion(ev);
    mostrarEquidad();
    avisar('umbrales', estado.umbrales); // el simulador usa los mismos umbrales
  }

  function sincronizarControles() {
    const { aprobarHasta: a, rechazarDesde: r } = estado.umbrales;
    $('c-aprobar').value = Math.round(a * 100);
    $('c-rechazar').value = Math.round(r * 100);
    $('v-aprobar').textContent = fmt.pct0(a);
    $('v-rechazar').textContent = fmt.pct0(r);
    $('c-costo-revision').value = estado.politica.costoRevision;
    $('c-capacidad').value = String(estado.politica.capacidad);
    $('b-teorico').setAttribute('aria-pressed', String(estado.modoUmbrales === 'teorico'));
    $('b-optimo').setAttribute('aria-pressed', String(estado.modoUmbrales === 'optimo'));
    const textos = {
      teorico: 'Regla teórica: conviene rechazar si 5 × p > 1 − p, es decir, si p > 1/6 ≈ 17 %. Sin revisión.',
      optimo: `Umbrales de menor costo, elegidos con los <b>800 clientes de entrenamiento</b>${usarLab ? '' : ' (validación cruzada)'} y la capacidad de revisión elegida.`,
      manual: 'Umbrales elegidos a mano.',
    };
    $('d-nota-umbral').innerHTML = textos[estado.modoUmbrales];
  }

  function mostrarIndicadores(ev) {
    const { capacidad } = estado.politica;
    const excede = ev.nRevision > capacidad * ev.n + 1e-9;
    const ahorro = 1 - ev.costo.total / costoAprobarTodos;
    const tarjeta = (titulo, valor, detalle, clase = '') => `
      <div class="indicador-bi ${clase}">
        <span class="etiqueta">${titulo}</span>
        <span class="cifra indicador-valor">${valor}</span>
        <span class="indicador-detalle">${detalle}</span>
      </div>`;
    $('d-indicadores').innerHTML =
      tarjeta('✓ Aprobados', fmt.pct(ev.pctAprobados), `${ev.nAprobados} de ${ev.n} solicitudes, sin intervención humana`, 'ind-aprobar') +
      tarjeta('⚠ En revisión', fmt.pct(ev.pctRevision),
        excede ? `<b class="texto-alerta">⚠ ${ev.nRevision} casos: supera la capacidad (${fmt.pct0(capacidad)})</b>`
          : `${ev.nRevision} casos · capacidad ${fmt.pct0(capacidad)}`, 'ind-revision') +
      tarjeta('✕ Rechazados', fmt.pct(ev.pctRechazados), `${ev.nRechazados} de ${ev.n} solicitudes`, 'ind-rechazar') +
      tarjeta('Mora de aprobados', ev.moraAprobados === null ? '–' : fmt.pct(ev.moraAprobados),
        ev.nAprobados ? `${ev.matriz.aprobar.malos} de ${ev.nAprobados} aprobados no pagaron · aprobando a todos: ${fmt.pct0(malosPrueba / ev.n)}` : 'nadie aprobado') +
      tarjeta('Costo total', num(ev.costo.total),
        `aprobar a todos costaría ${costoAprobarTodos} · ${ahorro >= 0 ? `ahorro ${fmt.pct0(ahorro)}` : `${fmt.pct0(-ahorro)} más caro`}`, 'ind-costo');
  }

  function mostrarLista() {
    const caja = $('d-lista');
    if (!celdaElegida) { caja.innerHTML = ''; return; }
    const { decision, malo } = celdaElegida;
    const lista = pru.clientes
      .map((c, n) => ({ c, p: modelo.pPrueba[n] }))
      .filter(({ c, p }) => c.malo === malo && claseDecision(p, estado.umbrales) === decision)
      .sort((a, b) => a.p - b.p);
    const dec = DECISIONES[decision];
    caja.innerHTML = `
      <p class="lista-titulo"><b>${malo ? '✕ No pagaron' : '✓ Pagaron'}</b> y la política dijo <b>${dec.icono} ${dec.texto}</b>
        · ${lista.length} clientes (de menor a mayor probabilidad). Clic para abrir en el simulador:</p>
      <div class="lista-fichas">${lista.length ? lista.map(({ c, p }) =>
        `<button class="ficha" data-id="${c.id}">#${c.id} <span class="cifra">${fmt.pct0(p)}</span></button>`).join('')
        : '<span class="nota-umbral">Ninguno.</span>'}</div>`;
  }

  function mostrarMetricas(ev) {
    const pct = (v) => (v === null ? '–' : fmt.pct0(v));
    const de100 = (v) => (v === null ? '–' : Math.round(v * 100));
    const filas = [
      {
        nombre: 'Malos detenidos', tecnico: 'recall (sensibilidad) de malos', valor: pct(ev.malosDetenidos),
        texto: `De cada 100 clientes que <b>no pagaron</b>, la política detiene a <b>${de100(ev.malosDetenidos)}</b>
          (los rechaza o los manda a revisión).`,
        formula: '(malos rechazados + malos en revisión) ÷ total de malos',
      },
      {
        nombre: 'Precisión de los rechazos', tecnico: 'precisión', valor: pct(ev.precisionRechazos),
        texto: ev.precisionRechazos === null ? 'La política no rechaza a nadie.'
          : `De cada 100 clientes <b>rechazados</b>, <b>${de100(ev.precisionRechazos)}</b> realmente no iban a pagar. Los demás eran buenos clientes perdidos.`,
        formula: 'malos rechazados ÷ total de rechazados',
      },
      {
        nombre: 'Exactitud', tecnico: 'de las decisiones automáticas', valor: pct(ev.exactitudAutomatica),
        texto: `De cada 100 decisiones que la red toma sola, <b>${de100(ev.exactitudAutomatica)}</b> son correctas.
          <span class="advertencia">Ojo: aprobar a todos ya acierta el ${fmt.pct0(1 - malosPrueba / ev.n)}. Por eso la exactitud sola engaña.</span>`,
        formula: '(buenos aprobados + malos rechazados) ÷ decisiones automáticas',
      },
      {
        nombre: 'AUC', tecnico: 'no depende de los umbrales', valor: fmt.dec2(modelo.roc.red.auc),
        texto: `Si tomo al azar un cliente que no pagó y uno que sí, la red le da más riesgo al que no pagó
          el <b>${fmt.pct0(modelo.roc.red.auc)}</b> de las veces. 50 % sería azar.`,
        formula: 'área bajo la curva ROC (tarjeta 5)',
      },
    ];
    $('d-metricas').innerHTML = filas.map((f) => `
      <div class="metrica">
        <div class="metrica-cabeza"><span class="metrica-valor cifra">${f.valor}</span>
          <span><b>${f.nombre}</b><br><span class="metrica-tecnico">${f.tecnico}</span></span></div>
        <p>${f.texto}</p>
        <p class="formula">${f.formula}</p>
      </div>`).join('');
  }

  function mostrarCosto(ev) {
    const k = Math.round(modelo.umbralUnico * 100);
    grafCosto.actualizar(modelo.curvas, {
      elegido: {
        umbral: modelo.umbralUnico,
        costo: modelo.curvas.entrenamiento[k].costo,
        texto: `mínimo en entrenamiento: ${fmt.pct0(modelo.umbralUnico)}`,
      },
      referencias: [
        { eje: 'x', valor: UMBRAL_TEORICO, etiqueta: 'regla 1/6' },
        { eje: 'y', valor: (100 * costoAprobarTodos) / ev.n, etiqueta: 'aprobar a todos' },
        { eje: 'y', valor: (100 * ev.costo.total) / ev.n, etiqueta: `tu política (con revisión): ${num((100 * ev.costo.total) / ev.n)}` },
      ],
    });
  }

  function mostrarComparacion(ev) {
    const { umbrales, politica } = estado;
    const evRL = evaluarPolitica(pru.y, pRegresion, umbrales, { costoRevision: politica.costoRevision });
    const propio = (p, u) => evaluarPolitica(pru.y, p, { aprobarHasta: u, rechazarDesde: u }).costo.total;
    const umbralRL = rl.umbral_minimo_costo_entrenamiento;
    const filas = [
      ['AUC (ordena a los clientes)', fmt.dec3(modelo.roc.red.auc), fmt.dec3(modelo.roc.regresion.auc)],
      ['Costo con tu política', num(ev.costo.total), num(evRL.costo.total)],
      ['Aprobados con tu política', fmt.pct0(ev.pctAprobados), fmt.pct0(evRL.pctAprobados)],
      ['Costo con su propio umbral de entrenamiento',
        `${num(propio(modelo.pPrueba, modelo.umbralUnico))} <span class="nota-umbral">(${fmt.pct0(modelo.umbralUnico)})</span>`,
        `${num(propio(pRegresion, umbralRL))} <span class="nota-umbral">(${fmt.pct0(umbralRL)})</span>`],
      ['Parámetros', red().numParametros, nParametrosRegresion],
    ];
    const diferencia = modelo.roc.red.auc - modelo.roc.regresion.auc;
    const veredicto = Math.abs(diferencia) < 0.03
      ? `<b>Prácticamente empatan.</b> Con solo 200 clientes de prueba, una diferencia de AUC de ${fmt.dec3(Math.abs(diferencia))}
         puede ser azar. La regresión logística es más simple y más fácil de explicar: <b>más complejo no siempre es mejor</b>.`
      : diferencia > 0
        ? `<b>La red ordena mejor</b> que la regresión (AUC ${fmt.dec3(diferencia)} más alto).`
        : `<b>La regresión ordena mejor</b> que la red (AUC ${fmt.dec3(-diferencia)} más alto). Prueba a entrenar de nuevo en el laboratorio.`;
    $('d-comparacion').innerHTML = `
      <table class="tabla-comparacion">
        <thead><tr><th></th><th>Red neuronal</th><th>Regresión logística</th></tr></thead>
        <tbody>${filas.map(([n, a, b]) => `<tr><td>${n}</td><td class="cifra">${a}</td><td class="cifra">${b}</td></tr>`).join('')}</tbody>
      </table>
      <p class="veredicto">${veredicto}</p>`;

    // Punto de operación: el umbral de rechazo actual sobre la curva ROC de la red
    const buenos = ev.n - malosPrueba;
    grafRoc.actualizar(modelo.roc, {
      fpr: ev.matriz.rechazar.buenos / buenos,
      tpr: ev.matriz.rechazar.malos / malosPrueba,
      texto: `rechazar ≥ ${fmt.pct0(umbrales.rechazarDesde)}`,
    });
  }

  function mostrarEquidad() {
    const clientes = conjuntoEquidad === 'prueba' ? pru.clientes : datos.clientes;
    const probabilidades = conjuntoEquidad === 'prueba' ? modelo.pPrueba : modelo.pTodos;
    const grupos = [
      { nombre: `Menores de ${EDAD_CORTE} años`, filtro: (c) => c.edad < EDAD_CORTE },
      { nombre: `De ${EDAD_CORTE} años o más`, filtro: (c) => c.edad >= EDAD_CORTE },
    ].map((g) => {
      const indices = clientes.map((c, n) => n).filter((n) => g.filtro(clientes[n]));
      const y = indices.map((n) => clientes[n].malo);
      const p = indices.map((n) => probabilidades[n]);
      return { ...g, ev: evaluarPolitica(y, p, estado.umbrales, { costoRevision: estado.politica.costoRevision }), malos: y.filter((v) => v).length / y.length };
    });
    const [jovenes, mayores] = grupos;
    const segmento = (clase, v) => `<i class="seg seg-${clase}" style="flex-basis:${(v * 100).toFixed(2)}%">${v >= 0.09 ? fmt.pct0(v) : ''}</i>`;
    const pct = (v) => (v === null ? '–' : fmt.pct0(v));
    const razon = mayores.ev.pctAprobados > 0 ? jovenes.ev.pctAprobados / mayores.ev.pctAprobados : null;

    $('d-equidad').innerHTML = `
      <div class="equidad-filas">
        ${grupos.map((g) => `
          <div class="equidad-fila">
            <p class="equidad-nombre"><b>${g.nombre}</b> <span class="nota-umbral">${g.ev.n} clientes</span></p>
            <div class="barra-decisiones" role="img" aria-label="${g.nombre}: ${fmt.pct0(g.ev.pctAprobados)} aprobados, ${fmt.pct0(g.ev.pctRevision)} en revisión, ${fmt.pct0(g.ev.pctRechazados)} rechazados">
              ${segmento('aprobar', g.ev.pctAprobados)}${segmento('revision', g.ev.pctRevision)}${segmento('rechazar', g.ev.pctRechazados)}
            </div>
            <p class="equidad-dato">En la realidad no pagó el <b>${fmt.pct0(g.malos)}</b></p>
            <p class="equidad-dato">Buenos pagadores rechazados: <b>${pct(g.ev.buenosRechazados)}</b></p>
          </div>`).join('')}
        <div class="leyenda">
          <span><i class="muestra-punto seg-aprobar"></i>✓ aprobar</span>
          <span><i class="muestra-punto seg-revision"></i>⚠ revisión</span>
          <span><i class="muestra-punto seg-rechazar"></i>✕ rechazar</span>
        </div>
      </div>
      <div class="equidad-lectura">
        <p><b>Regla de los 4/5:</b> la tasa de aprobación automática de los jóvenes es
          <b>${razon === null ? '–' : fmt.dec2(razon)}</b> veces la de los mayores.
          ${razon === null ? '' : razon < 0.8 ? '<b class="texto-alerta">⚠ Menor a 0,8: señal de posible trato desigual que hay que revisar.</b>' : 'No baja de 0,8: no hay señal fuerte de trato desigual.'}</p>
        <p>Lo más justo de comparar es a los <b>que sí pagaron</b>: a los jóvenes buenos pagadores se les rechazó el
          ${pct(jovenes.ev.buenosRechazados)}, frente al ${pct(mayores.ev.buenosRechazados)} de los mayores. Los jóvenes sí tuvieron
          más impago (${fmt.pct0(jovenes.malos)} vs. ${fmt.pct0(mayores.malos)}); la pregunta es si el castigo es proporcional.</p>
        ${conjuntoEquidad === 'prueba'
          ? `<p class="nota-umbral">Solo ${jovenes.ev.n} jóvenes en prueba: cifras inestables. Con "Todos" hay más casos, aunque la red ya vio a 800 de ellos al entrenar.</p>`
          : '<p class="nota-umbral">Incluye a los 800 clientes de entrenamiento, que la red ya vio: sus probabilidades son algo optimistas.</p>'}
      </div>`;
    contenedor.querySelectorAll('[data-conjunto]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.conjunto === conjuntoEquidad)));
  }

  // ---------- Eventos ----------
  $('c-aprobar').addEventListener('input', (e) => moverUmbral('aprobarHasta', +e.target.value / 100));
  $('c-rechazar').addEventListener('input', (e) => moverUmbral('rechazarDesde', +e.target.value / 100));
  $('b-teorico').addEventListener('click', () => { aplicarTeorico(); actualizarPolitica(); });
  $('b-optimo').addEventListener('click', () => { aplicarOptimo(); actualizarPolitica(); });
  $('c-costo-revision').addEventListener('change', (e) => {
    const v = Math.max(0, Math.min(1, +e.target.value || 0));
    estado.politica = { ...estado.politica, costoRevision: v };
    if (estado.modoUmbrales === 'optimo') aplicarOptimo();
    actualizarPolitica();
  });
  $('c-capacidad').addEventListener('change', (e) => {
    estado.politica = { ...estado.politica, capacidad: +e.target.value };
    if (estado.modoUmbrales === 'optimo') aplicarOptimo();
    actualizarPolitica();
  });
  $('d-modelo').value = usarLab ? 'lab' : 'pre';
  $('d-modelo').addEventListener('change', (e) => { usarLab = e.target.value === 'lab'; actualizarModelo(true); });
  $('d-lista').addEventListener('click', (e) => {
    const ficha = e.target.closest('[data-id]');
    if (!ficha) return;
    avisar('abrirCliente', { id: +ficha.dataset.id, usarLab });
  });
  contenedor.querySelectorAll('[data-conjunto]').forEach((b) => b.addEventListener('click', () => {
    conjuntoEquidad = b.dataset.conjunto;
    mostrarEquidad();
  }));

  // La red del laboratorio cambió: habilitar la opción y, si está elegida, recalcular cuando el
  // entrenamiento se detiene un momento (elegir umbrales prueba ~5.000 combinaciones: no en cada época).
  let espera = null;
  alCambiarRed(() => {
    const opcion = $('d-modelo').querySelector('[value="lab"]');
    opcion.disabled = estado.red.epoca === 0;
    opcion.textContent = textoLab();
    if (estado.red.epoca === 0 && usarLab) { usarLab = false; $('d-modelo').value = 'pre'; }
    if (!usarLab && estado.red.epoca > 0) return;
    clearTimeout(espera);
    espera = setTimeout(() => actualizarModelo(false), 400);
  });

  // ---------- Arranque ----------
  actualizarModelo(false);
}
