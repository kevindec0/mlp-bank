// =============================================================
// Simulador de cliente
// -------------------------------------------------------------
// 1. El usuario describe a un cliente con 8 controles.
// 2. El cliente se normaliza igual que en el notebook (preprocesar.js).
// 3. La red hace la propagación hacia adelante y el dibujo la anima
//    capa por capa con los valores reales.
// 4. La probabilidad de impago se muestra en un medidor y se convierte
//    en una decisión de negocio (aprobar / revisión / rechazar).
// =============================================================
import * as d3 from 'd3';
import { datos, estado, redPreentrenada, decidir, alCambiarRed, escuchar } from '../estado.js';
import { normalizarCliente, percentil } from '../nn/preprocesar.js';
import { probabilidadRegresion } from '../nn/regresion.js';
import { crearGraficaRed } from '../graficas/red.js';
import { crearMedidor } from '../graficas/medidor.js';
import { COLORES, fmt } from '../tema.js';
import { nombreCorto, significadoAlto } from '../textos.js';
import { cabeceraCapitulo } from '../capitulo.js';

const MS_POR_CAPA = 520; // duración de la animación de cada capa
const PASOS_MONTO = 200; // posiciones del slider de monto (escala logarítmica)

export function montarSimulador(contenedor) {
  const { variables } = datos;
  const claves = variables.map((v) => v.clave);
  const regresion = datos.lineaBase.regresion_logistica;
  const preentrenado = datos.preentrenado;

  // Rango de los sliders numéricos: todos los clientes del dataset
  const rango = (clave) => d3.extent(datos.clientes, (c) => c.original[clave]);
  const [montoMin, montoMax] = rango('monto');
  const logMin = Math.log(montoMin);
  const logMax = Math.log(montoMax);
  const montoDesdePaso = (s) => Math.round(Math.exp(logMin + ((logMax - logMin) * s) / PASOS_MONTO) / 10) * 10;
  const pasoDesdeMonto = (m) => Math.round(((Math.log(m) - logMin) / (logMax - logMin)) * PASOS_MONTO);

  // Modelo: la red pre-entrenada; la del laboratorio se puede elegir apenas entrena
  let usarLab = false;
  const red = () => (usarLab ? estado.red : redPreentrenada);
  const textoLab = () => (estado.red.epoca > 0 ? `Laboratorio · época ${estado.red.epoca}` : 'Laboratorio · sin entrenar');

  // Cliente actual: empezamos con un cliente real de prueba
  let base = datos.prueba.clientes[0];
  let original = { ...base.original };
  let modificado = false;
  let ultimaPropagacion = null;
  let temporizadorResultado = null;

  contenedor.innerHTML = `
  <section class="sim capitulo capitulo-amplio" id="cliente" data-formacion="capas">
    ${cabeceraCapitulo({
      numero: '04', nombre: 'Un cliente recorre la red',
      titulo: 'De 8 datos a una <em>probabilidad</em>',
      entrada: `Describe a un cliente (o carga uno real) y mira cómo sus datos viajan capa por capa hasta convertirse en la
        probabilidad de que no pague. Haz clic en cualquier neurona para ver su cuenta completa.`,
      extra: `<label class="control">Modelo que decide
        <select id="s-modelo">
          <option value="pre">Pre-entrenado · ${preentrenado.epocas_elegidas_validacion_cruzada} épocas</option>
          <option value="lab" disabled>${textoLab()}</option>
        </select>
      </label>`,
    })}

    <div class="sim-cuerpo">
      <aside class="tarjeta sim-controles" aria-label="Datos del cliente">
        <h2>Datos del cliente</h2>
        <div class="ejemplos">
          <button class="boton boton-secundario" data-ejemplo="bueno">✓ Buen pagador real</button>
          <button class="boton boton-secundario" data-ejemplo="malo">✕ Mal pagador real</button>
          <button class="boton boton-secundario" data-ejemplo="azar">Al azar</button>
        </div>
        ${variables.map(htmlControl).join('')}
      </aside>

      <article class="tarjeta sim-red">
        <div class="panel-titulo">
          <h2>Recorrido por la red</h2>
          <button class="boton boton-secundario" id="s-repetir">↻ Repetir recorrido</button>
        </div>
        <div class="grafica" id="s-grafica-red"></div>
        <p class="que-veo"><strong>¿Qué estoy viendo?</strong> Los datos del cliente entran por la izquierda. Cada punto que
          viaja es lo que una conexión le entrega a la siguiente neurona: <b>peso × entrada</b> (más grande = aporta más;
          azul suma, naranja resta). <b>Haz clic en una neurona</b> para ver su cálculo completo.</p>
        <div id="s-calculo" class="calculo" aria-live="polite"></div>
      </article>

      <aside class="tarjeta sim-resultado" aria-live="polite">
        <h2>Resultado</h2>
        <div class="resultado-principal">
          <div class="grafica" id="s-medidor"></div>
          <p class="prob-grande cifra" id="s-prob">–</p>
          <p class="prob-texto">probabilidad de impago estimada por la red</p>
          <div id="s-decision" class="decision"></div>
        </div>
        <div class="resultado-detalle">
        <div class="comparacion">
          <p class="etiqueta">Comparación</p>
          <div id="s-comparacion"></div>
        </div>
        <p id="s-realidad" class="realidad"></p>
        <p class="que-veo"><strong>¿Qué estoy viendo?</strong> La aguja marca la probabilidad de impago.
          <span id="s-zonas"></span>
          Los umbrales vienen del <a href="#decision">capítulo 05</a>, donde se eligen con la matriz de costos.</p>
        </div>
      </aside>
    </div>
  </section>`;

  const $ = (id) => contenedor.querySelector(`#${id}`);

  function htmlControl(v) {
    const id = `s-${v.clave}`;
    if (v.tipo === 'categorica') {
      return `<div class="campo">
        <label for="${id}">${v.nombre}</label>
        <select id="${id}" data-clave="${v.clave}">
          ${v.categorias.map((c) => `<option value="${c.codigo}">${c.etiqueta}</option>`).join('')}
        </select>
        <p class="pista-campo" id="p-${v.clave}"></p>
      </div>`;
    }
    const [min, max] = v.clave === 'monto' ? [0, PASOS_MONTO] : rango(v.clave);
    return `<div class="campo">
      <label for="${id}">${v.nombre} <output class="valor-campo cifra" id="o-${v.clave}"></output></label>
      <input type="range" id="${id}" data-clave="${v.clave}" min="${min}" max="${max}" step="1">
      <p class="pista-campo" id="p-${v.clave}"></p>
    </div>`;
  }

  // ---------- Gráficas ----------
  const grafRed = crearGraficaRed($('s-grafica-red'), {
    nombresEntradas: variables.map(nombreCorto),
    significados: variables.map(significadoAlto),
    tamanos: red().tamanos,
    alSeleccionar: mostrarCalculo,
  });
  const medidor = crearMedidor($('s-medidor'));

  // ---------- Cálculo ----------
  function recalcular(animar) {
    const x = normalizarCliente(original, variables);
    const r = red();
    ultimaPropagacion = r.propagar(x);
    const p = ultimaPropagacion.activaciones.at(-1)[0];
    const pRegresion = probabilidadRegresion(x, regresion, claves);

    if (temporizadorResultado) temporizadorResultado.stop();
    if (animar) {
      grafRed.animar({ red: r, propagacion: ultimaPropagacion }, { msPorCapa: MS_POR_CAPA });
      // El resultado aparece cuando los pulsos llegan a la salida
      $('s-prob').classList.add('esperando');
      temporizadorResultado = d3.timeout(() => mostrarResultado(p, pRegresion, true), MS_POR_CAPA * 2 + MS_POR_CAPA * 0.8);
    } else {
      grafRed.actualizar({ red: r, propagacion: ultimaPropagacion });
      mostrarResultado(p, pRegresion, false);
    }
    actualizarPistas();
  }

  function mostrarResultado(p, pRegresion, animar) {
    medidor.actualizar(p, estado.umbrales, animar);
    $('s-prob').classList.remove('esperando');
    $('s-prob').textContent = fmt.pct(p);

    const decision = decidir(p);
    $('s-decision').className = `decision decision-${decision.clase}`;
    $('s-decision').innerHTML = `<span class="decision-icono" aria-hidden="true">${decision.icono}</span>${decision.texto}`;

    const decisionRL = decidir(pRegresion);
    const fila = (nombre, prob, dec, color) => `
      <div class="comparacion-fila">
        <span class="comparacion-nombre">${nombre}</span>
        <span class="comparacion-barra"><i style="width:${(prob * 100).toFixed(1)}%;background:${color}"></i></span>
        <span class="cifra">${fmt.pct0(prob)}</span>
        <span class="comparacion-decision decision-${dec.clase}">${dec.icono} ${dec.texto}</span>
      </div>`;
    $('s-comparacion').innerHTML =
      fila('Red neuronal', p, decision, COLORES.tinta) +
      fila('Regresión logística', pRegresion, decisionRL, COLORES.tintaTenue);

    $('s-realidad').innerHTML = base && !modificado
      ? `Cliente real <b>#${base.id}</b> (${base.conjunto}). En la realidad:
         <b class="${base.malo ? 'texto-malo' : 'texto-bueno'}">${base.malo ? '✕ no pagó' : '✓ pagó'}</b>.
         ${base.conjunto === 'prueba' ? 'La red nunca vio a este cliente al entrenar.' : 'Este cliente se usó para entrenar.'}`
      : `Cliente <b>modificado</b>${base ? ` a partir del #${base.id}` : ''}: no hay un resultado real con qué comparar.`;
  }

  // Pistas debajo de cada control: escala relativa o historial de la categoría
  function actualizarPistas() {
    for (const v of variables) {
      const valor = original[v.clave];
      if (v.tipo === 'categorica') {
        const c = v.categorias.find((k) => k.codigo === valor);
        $(`p-${v.clave}`).textContent = `En el historial: ${fmt.pct0(c.tasa_malos_entrenamiento)} de impago en esta categoría.`;
      } else {
        const q = percentil(v, valor);
        const [alto, bajo] = v.clave === 'monto' ? ['alto', 'bajo'] : ['largo', 'corto'];
        const relativo = q < 0.05 ? `Entre el 5 % más ${bajo} de los créditos.`
          : q >= 0.95 ? `Entre el 5 % más ${alto} de los créditos.`
            : `Más ${alto} que el ${fmt.pct0(q)} de los créditos.`;
        $(`o-${v.clave}`).textContent = v.clave === 'monto' ? `${fmt.entero(valor)} DM` : `${valor} meses`;
        $(`p-${v.clave}`).textContent = v.clave === 'monto'
          ? `${relativo} Marcos alemanes de los años 70, sin conversión.`
          : relativo;
      }
    }
  }

  // Panel "cálculo de la neurona": entradas × pesos + sesgo = z → activación
  function mostrarCalculo(nodo) {
    if (!ultimaPropagacion) return;
    const r = red();
    const l = nodo.capa;
    const pesos = r.capas[l - 1].W[nodo.i];
    const sesgo = r.capas[l - 1].b[nodo.i];
    const entradas = ultimaPropagacion.activaciones[l - 1];
    const nombres = l === 1 ? variables.map(nombreCorto) : entradas.map((_, k) => `Neurona ${l - 1}.${k + 1}`);
    const filas = entradas.map((a, k) => ({ nombre: nombres[k], a, w: pesos[k], aporte: a * pesos[k] }));
    const maximo = d3.max(filas, (f) => Math.abs(f.aporte)) || 1;
    const z = ultimaPropagacion.sumas[l - 1][nodo.i];
    const salida = ultimaPropagacion.activaciones[l][nodo.i];
    const esSalida = l === r.capas.length;
    const titulo = esSalida ? 'la neurona de salida' : `la neurona ${l}.${nodo.i + 1}`;
    const barra = (v) => {
      const ancho = (Math.abs(v) / maximo) * 50;
      return `<span class="barra-aporte"><i style="${v >= 0 ? 'left:50%' : `left:${50 - ancho}%`};width:${ancho}%;background:${v >= 0 ? COLORES.positivo : COLORES.negativo}"></i></span>`;
    };
    const num = (v) => fmt.signo(v).replace('-', '−');

    $('s-calculo').innerHTML = `
      <h3>Cálculo de ${titulo}</h3>
      <table>
        <thead><tr><th>Viene de</th><th>Entrada</th><th>× Peso</th><th>= Aporte</th><th class="col-barra">resta · suma</th></tr></thead>
        <tbody>
          ${filas.map((f) => `<tr><td>${f.nombre}</td><td class="cifra">${num(f.a)}</td><td class="cifra">${num(f.w)}</td>
            <td class="cifra"><b>${num(f.aporte)}</b></td><td class="col-barra">${barra(f.aporte)}</td></tr>`).join('')}
          <tr class="fila-sesgo"><td>+ Sesgo</td><td></td><td></td><td class="cifra"><b>${num(sesgo)}</b></td><td></td></tr>
        </tbody>
        <tfoot>
          <tr><td colspan="3">z = suma de aportes + sesgo</td><td class="cifra"><b>${num(z)}</b></td><td></td></tr>
          <tr><td colspan="3">${esSalida ? 'p = sigmoide(z) → probabilidad de impago' : 'activación = tanh(z)'}</td>
            <td class="cifra"><b>${esSalida ? fmt.pct(salida) : num(salida)}</b></td><td></td></tr>
        </tfoot>
      </table>`;
  }

  // ---------- Controles ----------
  function cargarControles() {
    for (const v of variables) {
      const el = $(`s-${v.clave}`);
      el.value = v.clave === 'monto' ? pasoDesdeMonto(original.monto) : original[v.clave];
    }
  }

  function cargarCliente(cliente) {
    base = cliente;
    original = { ...cliente.original };
    modificado = false;
    cargarControles();
    recalcular(true);
  }

  contenedor.querySelectorAll('[data-clave]').forEach((el) => {
    const clave = el.dataset.clave;
    const leer = () => {
      original[clave] = clave === 'monto' ? montoDesdePaso(+el.value) : el.tagName === 'SELECT' ? el.value : +el.value;
      modificado = true;
    };
    if (el.tagName === 'SELECT') {
      el.addEventListener('change', () => { leer(); recalcular(true); });
    } else {
      // Mientras se arrastra: actualización instantánea. Al soltar: recorrido animado.
      el.addEventListener('input', () => { leer(); recalcular(false); });
      el.addEventListener('change', () => { leer(); recalcular(true); });
    }
  });

  const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];
  contenedor.querySelectorAll('[data-ejemplo]').forEach((boton) => {
    boton.addEventListener('click', () => {
      const tipo = boton.dataset.ejemplo;
      const candidatos = datos.prueba.clientes.filter((c) => tipo === 'azar' || c.malo === (tipo === 'malo' ? 1 : 0));
      cargarCliente(azar(candidatos));
    });
  });
  $('s-repetir').addEventListener('click', () => recalcular(true));
  $('s-modelo').value = usarLab ? 'lab' : 'pre';
  $('s-modelo').addEventListener('change', (e) => { usarLab = e.target.value === 'lab'; recalcular(true); });

  function mostrarZonas() {
    const u = estado.umbrales;
    $('s-zonas').innerHTML = u.aprobarHasta === u.rechazarDesde
      ? `Por debajo de ${fmt.pct0(u.aprobarHasta)} se <b>aprueba</b>; desde ahí se <b>rechaza</b> (sin revisión manual).`
      : `Zonas: <b>aprobar</b> por debajo de ${fmt.pct0(u.aprobarHasta)}, <b>revisión manual</b> hasta
        ${fmt.pct0(u.rechazarDesde)} y <b>rechazar</b> desde ahí.`;
  }

  // ---------- Avisos de otros capítulos ----------
  // La red del laboratorio cambió: habilitar la opción y, si está elegida, recalcular (una vez por cuadro)
  let pendiente = false;
  alCambiarRed(() => {
    const opcion = $('s-modelo').querySelector('[value="lab"]');
    opcion.disabled = estado.red.epoca === 0;
    opcion.textContent = textoLab();
    if (estado.red.epoca === 0 && usarLab) { usarLab = false; $('s-modelo').value = 'pre'; }
    if (usarLab && !pendiente) {
      pendiente = true;
      requestAnimationFrame(() => { pendiente = false; recalcular(false); });
    }
  });
  // El capítulo 05 cambió los umbrales
  escuchar('umbrales', () => { mostrarZonas(); recalcular(false); });
  // El capítulo 05 pide abrir un cliente concreto
  escuchar('abrirCliente', ({ id, usarLab: lab }) => {
    usarLab = Boolean(lab) && estado.red.epoca > 0;
    $('s-modelo').value = usarLab ? 'lab' : 'pre';
    const cliente = datos.clientes.find((c) => c.id === id);
    contenedor.querySelector('#cliente').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (cliente) setTimeout(() => cargarCliente(cliente), 450);
  });

  // ---------- Arranque ----------
  cargarControles();
  mostrarZonas();
  recalcular(false);
  grafRed.seleccionar(3, 0); // mostrar desde el inicio el cálculo de la salida
  // El primer recorrido animado se hace cuando el capítulo aparece en pantalla
  if ('IntersectionObserver' in window) {
    const observador = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      observador.disconnect();
      recalcular(true);
    }, { threshold: 0.35 });
    observador.observe(contenedor.querySelector('.sim-red'));
  }
}
