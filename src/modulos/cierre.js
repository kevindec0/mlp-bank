// =============================================================
// Capítulo 07 · Conclusiones, y pie de página
// -------------------------------------------------------------
// · Cuánto cuesta cada forma de decidir (barras, con la red
//   pre-entrenada y los 200 clientes de prueba).
// · Cinco ideas para llevarse, cada una con su cifra.
// · Pie: cómo lo hicimos, cómo se verifica y quiénes somos.
// Todas las cifras se calculan aquí con los datos y los modelos.
// =============================================================
import { datos, redPreentrenada, probabilidadesParaElegir, CONFIG_INICIAL } from '../estado.js';
import { RedNeuronal } from '../nn/mlp.js';
import { auc, costo, UMBRAL_TEORICO } from '../nn/metricas.js';
import { evaluarPolitica, mejorPolitica, POLITICA_INICIAL } from '../nn/decision.js';
import { fmt } from '../tema.js';
import { cabeceraCapitulo } from '../capitulo.js';

const num = (v) => fmt.dec2(v).replace(/,?0+$/, '');
const pct = (v) => fmt.pct0(v).replace('%', ' %'); // espacio duro: el % no se separa del número

export function montarCierre(contenedor) {
  const pru = datos.prueba;
  const pRed = pru.X.map((x) => redPreentrenada.predecir(x));
  const redAlAzar = new RedNeuronal(CONFIG_INICIAL.tamanos, CONFIG_INICIAL.semilla);
  const aucAzar = auc(pru.y, pru.X.map((x) => redAlAzar.predecir(x)));
  const aucRed = auc(pru.y, pRed);

  // Sobreajuste: la época con menor pérdida de prueba en el entrenamiento largo (200 épocas)
  const historia = datos.preentrenado.historia;
  const epocaMinima = historia.reduce((m, h) => (h.perdida_prueba < m.perdida_prueba ? h : m)).epoca;
  const epocas = datos.preentrenado.epocas_elegidas_validacion_cruzada;

  // La política por defecto, igual que el capítulo 05
  const umbrales = mejorPolitica(datos.entrenamiento.y, probabilidadesParaElegir(redPreentrenada), POLITICA_INICIAL);
  const ev = evaluarPolitica(pru.y, pRed, umbrales, POLITICA_INICIAL);
  const malos = pru.y.filter((v) => v).length;
  const todos = 5 * malos;

  // Equidad por edad (prueba)
  const tasaAprob = (filtro) => {
    const idx = pru.clientes.map((c, n) => n).filter((n) => filtro(pru.clientes[n]));
    return idx.filter((n) => pRed[n] < umbrales.aprobarHasta).length / idx.length;
  };
  const razon = tasaAprob((c) => c.edad < 25) / tasaAprob((c) => c.edad >= 25);

  const barras = [
    { nombre: 'Aprobar a todos', detalle: 'sin modelo', valor: todos },
    { nombre: 'Red con umbral 50 %', detalle: 'el umbral "intuitivo"', valor: costo(pru.y, pRed, 0.5) },
    { nombre: 'Red con la regla 1/6', detalle: 'un solo umbral, sin revisión', valor: costo(pru.y, pRed, UMBRAL_TEORICO) },
    { nombre: 'Red + política con revisión', detalle: `aprobar < ${pct(umbrales.aprobarHasta)} · rechazar ≥ ${pct(umbrales.rechazarDesde)}`, valor: ev.costo.total, destacada: true },
  ];

  const ideas = [
    { cifra: `${fmt.dec2(aucAzar)} → ${fmt.dec2(aucRed)}`, titulo: 'La red aprende de verdad',
      texto: 'Con pesos al azar ya ordena algo (las entradas vienen ordenadas por riesgo); al entrenar, el AUC sube. Lo vimos en vivo, época por época.' },
    { cifra: `${epocas} épocas`, titulo: 'Entrenar de más hace memorizar',
      texto: `Desde la época ${epocaMinima} la pérdida de prueba empeora: la red memoriza a los 800 clientes (sobreajuste). Por eso el modelo final entrena ${epocas} épocas, elegidas con validación cruzada sin mirar la prueba.` },
    { cifra: pct(UMBRAL_TEORICO), titulo: 'La probabilidad no es la decisión',
      texto: 'Como aprobar mal cuesta 5 veces más, conviene rechazar desde 1/6 de riesgo, no desde 50 %. El umbral sale de los costos del negocio.' },
    { cifra: `${todos} → ${num(ev.costo.total)}`, titulo: 'La exactitud engaña; importa el costo',
      texto: `Aprobar a todos "acierta" el 70 %. La política acierta menos en sus decisiones automáticas (${pct(ev.exactitudAutomatica)}), pero cuesta ${pct(1 - ev.costo.total / todos)} menos.` },
    { cifra: fmt.dec2(razon), titulo: 'Hay que auditar la equidad',
      texto: `Los menores de 25 años se aprueban ${fmt.dec2(razon)} veces lo que los mayores; la regla de los 4/5 pide al menos 0,8. Es una alerta que un banco debe revisar.` },
  ];

  const maximo = Math.max(...barras.map((b) => b.valor));

  contenedor.innerHTML = `
  <section class="capitulo" id="conclusiones" data-formacion="final">
    ${cabeceraCapitulo({
      numero: '07', nombre: 'Conclusiones',
      titulo: `De <em>${todos}</em> a <em>${num(ev.costo.total)}</em>: cinco ideas para llevarse`,
      entrada: `Con la red pre-entrenada y los 200 clientes de prueba, cada forma de decidir le cuesta distinto al banco.
        La diferencia no la hace solo el modelo: la hace <b>cómo se usa</b> su probabilidad.`,
    })}

    <article class="tarjeta cierre-costos">
      <div class="panel-titulo"><h3>¿Cuánto le cuesta al banco cada forma de decidir?</h3>
        <p class="nota-umbral">200 clientes de prueba · 5 por cada malo aprobado, 1 por cada bueno rechazado, 0,2 por revisión</p></div>
      <div class="barras-costo" role="img" aria-label="${barras.map((b) => `${b.nombre}: ${num(b.valor)}`).join('; ')}">
        ${barras.map((b) => `
          <div class="barra-costo ${b.destacada ? 'destacada' : ''}">
            <p class="barra-nombre"><b>${b.nombre}</b><span>${b.detalle}</span></p>
            <div class="barra-pista"><i style="width:${((b.valor / maximo) * 100).toFixed(1)}%"></i></div>
            <p class="barra-valor cifra">${num(b.valor)}</p>
          </div>`).join('')}
      </div>
      <p class="que-veo"><strong>¿Qué estoy viendo?</strong> El costo total de los errores con cada forma de decidir (más
        corto = mejor). La misma red cuesta ${costo(pru.y, pRed, 0.5)} o ${num(ev.costo.total)} según el umbral que se use, y entre
        los aprobados la mora baja del ${pct(malos / pru.y.length)} al ${pct(ev.moraAprobados)}.</p>
    </article>

    <ol class="ideas">
      ${ideas.map((i, k) => `
        <li class="tarjeta idea">
          <span class="idea-numero">${String(k + 1).padStart(2, '0')}</span>
          <p class="idea-cifra cifra">${i.cifra}</p>
          <h3>${i.titulo}</h3>
          <p>${i.texto}</p>
        </li>`).join('')}
    </ol>
  </section>

  <footer class="pie">
    <div class="pie-columnas">
      <section>
        <h3>Cómo lo hicimos</h3>
        <ol class="pie-pasos">
          <li><b>Datos</b> en Python (pandas, scikit-learn): limpieza, corrección de etiquetas, 8 variables, 800/200.</li>
          <li><b>Red neuronal desde cero</b> en JavaScript: propagación, retropropagación, mini-lotes de 32, semilla fija.</li>
          <li><b>Épocas por validación cruzada</b> (5 pliegues, solo entrenamiento): 24.</li>
          <li><b>Umbrales por costos</b> con una capacidad de revisión del 20 %, elegidos con el entrenamiento.</li>
          <li><b>Medición final</b> con los 200 clientes de prueba, y auditoría de equidad por edad.</li>
        </ol>
      </section>
      <section>
        <h3>Cómo se verifica</h3>
        <ul class="pie-lista">
          <li><b>20 pruebas automáticas</b> de la red: gradiente analítico = numérico (error 5,6 × 10⁻⁸), XOR, métricas.</li>
          <li><b>57 cifras</b> recalculadas en Python por otro camino, sin usar el código JavaScript: 57 de 57 coinciden.</li>
          <li>Comandos: <code>npm test</code> · <code>npm run verificar</code></li>
        </ul>
      </section>
      <section>
        <h3>Datos y herramientas</h3>
        <ul class="pie-lista">
          <li>Statlog German Credit (UCI 144), con los textos corregidos de Grömping (2019, UCI 573). Montos en marcos
            alemanes (DM), sin conversión.</li>
          <li>D3.js para las gráficas, Vite para la aplicación. Funciona sin internet.</li>
        </ul>
      </section>
    </div>
    <div class="pie-firma">
      <p class="marca"><span class="marca-puntos" aria-hidden="true"><i></i><i></i><i></i></span> NeuroCrédito</p>
      <p><b>Kevin Erazo · Dayan Gómez · Sebastián Maigual</b><br>
        Inteligencia de Negocios · Institución Universitaria del Putumayo</p>
      <a class="boton boton-secundario boton-chico" href="#inicio">↑ Volver al inicio</a>
    </div>
  </footer>`;

}
