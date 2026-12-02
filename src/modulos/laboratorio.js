// =============================================================
// Laboratorio de entrenamiento (módulo estrella)
// -------------------------------------------------------------
// Entrena la red EN VIVO y redibuja todo con los valores reales:
//   · la red (pesos y activaciones),
//   · las curvas de pérdida y exactitud por época,
//   · la separación de los 200 clientes de prueba.
// Bucle: en cada cuadro de animación se entrenan las épocas que
// tocan según la velocidad elegida y luego se dibuja una sola vez.
// =============================================================
import { datos, estado, avisarCambioRed } from '../estado.js';
import { RedNeuronal } from '../nn/mlp.js';
import { auc, exactitud, perdidaLogistica } from '../nn/metricas.js';
import { crearGraficaRed } from '../graficas/red.js';
import { crearGraficaLineas } from '../graficas/curvas.js';
import { crearGraficaSeparacion } from '../graficas/separacion.js';
import { COLORES, fmt } from '../tema.js';
import { cabeceraCapitulo } from '../capitulo.js';
import { nombreCorto, significadoAlto } from '../textos.js';

const VELOCIDADES = [1, 2, 5, 10, 25, 60, 150]; // épocas por segundo
const TASAS = [0.001, 0.003, 0.01, 0.03, 0.05, 0.1, 0.3, 1];
const EPOCAS = [50, 100, 200, 500];
const L2 = [0, 0.001, 0.01, 0.1];
const PRESUPUESTO_MS = 14; // tiempo máximo de cálculo por cuadro (para que la animación no se trabe)

export function montarLaboratorio(contenedor) {
  const { entrenamiento: ent, prueba: pru } = datos;
  const cfg = estado.config;

  // Clientes de ejemplo: 4 malos y 4 buenos del conjunto de prueba
  const ejemplos = [
    ...pru.clientes.filter((c) => c.malo === 1).slice(0, 4),
    ...pru.clientes.filter((c) => c.malo === 0).slice(0, 4),
  ];
  let cliente = ejemplos[0];

  contenedor.innerHTML = `
  <section class="lab capitulo capitulo-amplio" id="red" data-formacion="capas">
    ${cabeceraCapitulo({
      numero: '03', nombre: 'La red aprende',
      titulo: '87 números que se ajustan <em>en vivo</em>',
      entrada: `Una red de 8 entradas, dos capas ocultas (6 y 4 neuronas) y una salida, escrita desde cero en JavaScript.
        Aprende de los <b>800 clientes</b> de entrenamiento ajustando sus <b>87 parámetros</b> (76 pesos + 11 sesgos), y la
        medimos con los <b>200 de prueba</b>, que nunca ve. Pulsa <b>▶ Entrenar</b> y mira cómo cambia.`,
    })}
    <div class="indicadores">
      <div class="indicador"><span class="etiqueta">Época</span><span class="cifra" id="ind-epoca">0</span></div>
      <div class="indicador"><span class="etiqueta">Pérdida (prueba)</span><span class="cifra" id="ind-perdida">–</span></div>
      <div class="indicador"><span class="etiqueta">Exactitud (prueba)</span><span class="cifra" id="ind-exactitud">–</span></div>
      <div class="indicador"><span class="etiqueta">AUC (prueba)</span><span class="cifra" id="ind-auc">–</span></div>
    </div>

    <div class="tarjeta controles" role="group" aria-label="Controles de entrenamiento">
      <div class="botones">
        <button class="boton" id="b-entrenar" title="Espacio">▶ Entrenar</button>
        <button class="boton boton-secundario" id="b-epoca" title="Flecha derecha">⏭ Una época</button>
        <button class="boton boton-secundario" id="b-reiniciar" title="Tecla R">↺ Reiniciar</button>
      </div>
      <label class="control">Velocidad <strong id="v-velocidad"></strong>
        <input type="range" id="c-velocidad" min="0" max="${VELOCIDADES.length - 1}" step="1"></label>
      <label class="control">Tasa de aprendizaje <strong id="v-tasa"></strong>
        <input type="range" id="c-tasa" min="0" max="${TASAS.length - 1}" step="1"></label>
      <label class="control">Épocas
        <select id="c-epocas">${EPOCAS.map((e) => `<option value="${e}">${e}</option>`).join('')}</select></label>
      <label class="control">Regularización L2
        <select id="c-l2">${L2.map((v) => `<option value="${v}">${v === 0 ? 'ninguna' : v}</option>`).join('')}</select></label>
      <label class="control">Semilla
        <input type="number" id="c-semilla" min="1" max="9999" step="1"></label>
      <p class="control nota-lote">Mini-lote<strong>32 clientes</strong></p>
    </div>

    <div class="lab-cuerpo">
      <article class="tarjeta panel-red">
        <div class="panel-titulo">
          <h2>La red neuronal</h2>
          <div class="leyenda">
            <span><i class="muestra-linea" style="border-color:${COLORES.positivo}"></i>peso positivo</span>
            <span><i class="muestra-linea" style="border-color:${COLORES.negativo}"></i>peso negativo</span>
            <span><i class="muestra-linea" style="border-color:${COLORES.fantasma};border-top-width:1px"></i>conexión (siempre existe)</span>
            <span>grosor = tamaño del peso</span>
          </div>
        </div>
        <p class="aviso" id="aviso-inicio">
          <b>Época 0:</b> las 76 conexiones ya existen, con pesos pequeños elegidos al azar (y los 11 sesgos en 0).
          Al entrenar no se crean conexiones nuevas: <b>solo cambian sus pesos</b>.
        </p>
        <div class="grafica" id="g-red"></div>
        <div class="opciones-red">
          <label class="control-linea"><input type="checkbox" id="c-resaltar"> Resaltar los 8 pesos que más cambiaron en la última época</label>
          <label class="control-linea">Cliente de ejemplo
            <select id="c-cliente">${ejemplos.map((c) =>
              `<option value="${c.id}">#${c.id} · ${c.malo ? '✕ mal pagador real' : '✓ buen pagador real'}</option>`).join('')}</select></label>
        </div>
        <p class="que-veo"><strong>¿Qué estoy viendo?</strong> El recorrido de un cliente de prueba por la red.
          Los círculos muestran cuánto se activa cada neurona con este cliente (azul positivo, naranja negativo) y la
          salida es su probabilidad de impago. Pasa el mouse por una conexión o neurona para ver su valor.</p>
      </article>

      <div class="columna-graficas">
        <article class="tarjeta">
          <div class="panel-titulo"><h2>Pérdida: qué tan equivocada está la red</h2>${leyendaConjuntos()}</div>
          <div class="grafica" id="g-perdida"></div>
          <p class="que-veo"><strong>¿Qué estoy viendo?</strong> La entropía cruzada por época: más baja = mejor.
            Si la de entrenamiento sigue bajando pero la de prueba sube, la red está <b>memorizando</b> (sobreajuste).
            La curva de prueba es solo para mirar: decidir cuándo parar mirándola sería hacer trampa.</p>
        </article>
        <article class="tarjeta">
          <div class="panel-titulo"><h2>Exactitud: % de clientes bien clasificados</h2>${leyendaConjuntos()}</div>
          <div class="grafica" id="g-exactitud"></div>
          <p class="que-veo"><strong>¿Qué estoy viendo?</strong> Aciertos con umbral 50 %. La línea gris es
            <b>aprobar a todos</b>: ya acierta el 70 % sin modelo. Superarla por poco es lo normal con estos datos.</p>
        </article>
        <article class="tarjeta">
          <div class="panel-titulo"><h2>¿Separa la red a buenos y malos?</h2></div>
          <div class="grafica" id="g-separacion"></div>
          <p class="que-veo"><strong>¿Qué estoy viendo?</strong> Los 200 clientes de prueba según su probabilidad de impago.
            Al aprender, los <span style="color:${COLORES.bueno}">✓ buenos</span> se mueven a la izquierda y los
            <span style="color:${COLORES.malo}">✕ malos</span> a la derecha. Nunca se separan del todo: hay clientes parecidos con destinos distintos.</p>
        </article>
      </div>
    </div>
  </section>`;

  const $ = (id) => contenedor.querySelector(`#${id}`);

  // ---------- Gráficas ----------
  const nombresEntradas = datos.variables.map(nombreCorto);
  const significados = datos.variables.map(significadoAlto);
  const grafRed = crearGraficaRed($('g-red'), { nombresEntradas, significados, tamanos: cfg.tamanos });
  const series = [
    { clave: 'ent', nombre: 'Entrenamiento', color: COLORES.entrenamiento },
    { clave: 'pru', nombre: 'Prueba', color: COLORES.prueba, discontinua: true },
  ];
  const grafPerdida = crearGraficaLineas($('g-perdida'), {
    series: series.map((s) => ({ ...s, clave: `perdida_${s.clave}` })),
    formato: fmt.dec2,
    tituloY: 'Pérdida',
    dominioY: (h) => [Math.min(0.35, ...h.map((f) => Math.min(f.perdida_ent, f.perdida_pru))),
      Math.max(0.75, ...h.map((f) => Math.max(f.perdida_ent, f.perdida_pru)))],
  });
  const grafExactitud = crearGraficaLineas($('g-exactitud'), {
    series: series.map((s) => ({ ...s, clave: `exactitud_${s.clave}` })),
    formato: fmt.pct0,
    tituloY: 'Exactitud',
    dominioY: (h) => [Math.min(0.5, ...h.map((f) => Math.min(f.exactitud_ent, f.exactitud_pru))), 0.9],
    referencias: [{ valor: 0.7, etiqueta: 'Aprobar a todos = 70 %' }],
  });
  const grafSeparacion = crearGraficaSeparacion($('g-separacion'), pru.clientes);

  // ---------- Entrenamiento ----------
  let cambios = null; // |Δpeso| de la última época, para resaltar
  let probPrueba = [];

  function registrarEpoca() {
    const pEnt = ent.X.map((x) => estado.red.predecir(x));
    probPrueba = pru.X.map((x) => estado.red.predecir(x));
    estado.historia.push({
      epoca: estado.red.epoca,
      perdida_ent: perdidaLogistica(ent.y, pEnt),
      perdida_pru: perdidaLogistica(pru.y, probPrueba),
      exactitud_ent: exactitud(ent.y, pEnt),
      exactitud_pru: exactitud(pru.y, probPrueba),
    });
  }

  function entrenarUnaEpoca() {
    const antes = estado.red.capas.map((c) => c.W.map((fila) => [...fila]));
    estado.red.entrenarEpoca(ent.X, ent.y, { tasa: cfg.tasa, tamLote: cfg.tamLote, l2: cfg.l2 });
    cambios = estado.red.capas.map((c, l) => c.W.map((fila, j) => fila.map((w, i) => w - antes[l][j][i])));
    registrarEpoca();
  }

  function reiniciar() {
    pausar();
    estado.red = new RedNeuronal(cfg.tamanos, cfg.semilla);
    estado.historia = [];
    cambios = null;
    registrarEpoca();
    dibujar(false);
    avisarCambioRed();
  }

  // ---------- Bucle de animación ----------
  let cuadro = null;
  let ultimoTiempo = 0;
  let acumulado = 0;

  function bucle(tiempo) {
    const dt = Math.min(250, tiempo - ultimoTiempo);
    ultimoTiempo = tiempo;
    acumulado += (dt / 1000) * cfg.epocasPorSegundo;
    const inicio = performance.now();
    let hechas = 0;
    while (acumulado >= 1 && estado.red.epoca < cfg.epocasMaximas && performance.now() - inicio < PRESUPUESTO_MS) {
      entrenarUnaEpoca();
      acumulado -= 1;
      hechas++;
    }
    if (acumulado >= 1) acumulado = 0; // si no alcanzó el tiempo, no acumular deuda
    if (hechas) {
      dibujar(cfg.epocasPorSegundo <= 10);
      avisarCambioRed();
    }
    if (estado.red.epoca >= cfg.epocasMaximas) return pausar();
    cuadro = requestAnimationFrame(bucle);
  }

  function entrenar() {
    if (estado.red.epoca >= cfg.epocasMaximas) return;
    estado.entrenando = true;
    acumulado = 1; // la primera época sale de inmediato
    ultimoTiempo = performance.now();
    cuadro = requestAnimationFrame(bucle);
    actualizarBotones();
  }

  function pausar() {
    estado.entrenando = false;
    if (cuadro) cancelAnimationFrame(cuadro);
    cuadro = null;
    actualizarBotones();
  }

  // ---------- Dibujo ----------
  function dibujar(animar) {
    const propagacion = estado.red.propagar(cliente.x);
    grafRed.actualizar({ red: estado.red, propagacion, cambios, resaltar: $('c-resaltar').checked });
    grafPerdida.actualizar(estado.historia, cfg.epocasMaximas);
    grafExactitud.actualizar(estado.historia, cfg.epocasMaximas);
    grafSeparacion.actualizar(probPrueba, animar);

    const fila = estado.historia.at(-1);
    $('ind-epoca').textContent = `${estado.red.epoca} / ${cfg.epocasMaximas}`;
    $('ind-perdida').textContent = fmt.dec3(fila.perdida_pru);
    $('ind-exactitud').textContent = fmt.pct(fila.exactitud_pru);
    $('ind-auc').textContent = fmt.dec3(auc(pru.y, probPrueba));
    $('aviso-inicio').hidden = estado.red.epoca > 0;
  }

  function actualizarBotones() {
    const terminado = estado.red.epoca >= cfg.epocasMaximas;
    $('b-entrenar').textContent = estado.entrenando ? '⏸ Pausar' : terminado ? '✓ Terminado' : '▶ Entrenar';
    $('b-entrenar').disabled = terminado && !estado.entrenando;
    $('b-epoca').disabled = terminado || estado.entrenando;
  }

  // ---------- Controles ----------
  const indiceCercano = (lista, valor) => lista.reduce((m, v, k) => (Math.abs(v - valor) < Math.abs(lista[m] - valor) ? k : m), 0);
  $('c-velocidad').value = indiceCercano(VELOCIDADES, cfg.epocasPorSegundo);
  $('c-tasa').value = indiceCercano(TASAS, cfg.tasa);
  $('c-epocas').value = String(cfg.epocasMaximas);
  $('c-l2').value = String(cfg.l2);
  $('c-semilla').value = cfg.semilla;
  const mostrarValores = () => {
    $('v-velocidad').textContent = `${cfg.epocasPorSegundo} épocas/s`;
    $('v-tasa').textContent = String(cfg.tasa).replace('.', ',');
  };
  mostrarValores();

  $('b-entrenar').addEventListener('click', () => (estado.entrenando ? pausar() : entrenar()));
  $('b-epoca').addEventListener('click', () => {
    if (estado.red.epoca >= cfg.epocasMaximas) return;
    entrenarUnaEpoca();
    dibujar(true);
    actualizarBotones();
    avisarCambioRed();
  });
  $('b-reiniciar').addEventListener('click', reiniciar);
  $('c-velocidad').addEventListener('input', (e) => { cfg.epocasPorSegundo = VELOCIDADES[+e.target.value]; mostrarValores(); });
  $('c-tasa').addEventListener('input', (e) => { cfg.tasa = TASAS[+e.target.value]; mostrarValores(); });
  $('c-l2').addEventListener('change', (e) => { cfg.l2 = +e.target.value; });
  $('c-epocas').addEventListener('change', (e) => {
    cfg.epocasMaximas = +e.target.value;
    if (estado.red.epoca >= cfg.epocasMaximas) pausar();
    dibujar(false);
    actualizarBotones();
  });
  $('c-semilla').addEventListener('change', (e) => {
    cfg.semilla = Math.max(1, Math.round(+e.target.value) || 42);
    e.target.value = cfg.semilla;
    reiniciar();
  });
  $('c-resaltar').addEventListener('change', () => dibujar(false));
  $('c-cliente').addEventListener('change', (e) => {
    cliente = ejemplos.find((c) => c.id === +e.target.value);
    dibujar(false);
  });

  // Atajos de teclado (solo mientras el capítulo está en pantalla y no se escribe en un campo)
  let enPantalla = false;
  const seccion = contenedor.querySelector('#red');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { enPantalla = e.isIntersecting; }, { threshold: 0.3 }).observe(seccion);
  }
  function teclado(e) {
    if (!enPantalla || e.target.closest('input, select, textarea, button')) return;
    if (e.code === 'Space') { e.preventDefault(); $('b-entrenar').click(); }
    else if (e.code === 'ArrowRight') $('b-epoca').click();
    else if (e.key === 'r' || e.key === 'R') reiniciar();
  }
  document.addEventListener('keydown', teclado);

  // ---------- Arranque ----------
  if (!estado.historia.length) registrarEpoca();
  else probPrueba = pru.X.map((x) => estado.red.predecir(x));
  dibujar(false);
  actualizarBotones();

  // Al salir de la pantalla: pausar y soltar el teclado
  return () => {
    pausar();
    document.removeEventListener('keydown', teclado);
  };
}

function leyendaConjuntos() {
  return `<div class="leyenda">
    <span><i class="muestra-linea" style="border-color:${COLORES.entrenamiento}"></i>Entrenamiento (800)</span>
    <span><i class="muestra-linea discontinua" style="border-color:${COLORES.prueba}"></i>Prueba (200)</span>
  </div>`;
}
