// =============================================================
// Los datos: las 8 variables y cómo se convierten en números
// -------------------------------------------------------------
// · Distribución de la variable elegida y su tasa de impago por grupo
//   (con los 800 clientes de ENTRENAMIENTO: la prueba se guarda).
// · Explicador de la normalización: dato → número → z → red.
// · 5 clientes reales: original vs. lo que recibe la red.
// · Qué variables se dejaron fuera y por qué.
// =============================================================
import * as d3 from 'd3';
import { datos } from '../estado.js';
import { codificar, normalizar, percentil } from '../nn/preprocesar.js';
import { crearGraficaDistribucion } from '../graficas/distribucion.js';
import { crearRectaZ } from '../graficas/rectaz.js';
import { COLORES, fmt } from '../tema.js';
import { cabeceraCapitulo } from '../capitulo.js';

// Rangos para las variables numéricas (límite inferior de cada grupo)
const RANGOS = {
  duracion: [
    { desde: 0, nombre: 'Hasta 12 meses' },
    { desde: 13, nombre: '13 a 24 meses' },
    { desde: 25, nombre: '25 a 36 meses' },
    { desde: 37, nombre: 'Más de 36 meses' },
  ],
  monto: [
    { desde: 0, nombre: 'Menos de 1.500 DM' },
    { desde: 1500, nombre: '1.500 a 2.999 DM' },
    { desde: 3000, nombre: '3.000 a 5.999 DM' },
    { desde: 6000, nombre: '6.000 DM o más' },
  ],
};
const PASOS_MONTO = 200;
const ESCALA_RANGO = 0.7; // la barrita de rango va de 0 % a 70 % de impago
const firmado = (v) => fmt.signo(v);

export function montarDatos(contenedor) {
  const { variables, entrenamiento: ent, prueba: pru } = datos;
  const promedio = ent.y.reduce((s, v) => s + v, 0) / ent.y.length;
  const totalMalos = datos.clientes.filter((c) => c.malo).length;
  const ejemplos = pru.clientes.slice(0, 5);

  // Grupos (categorías o rangos) de cada variable con buenos y malos de entrenamiento
  function grupos(v) {
    if (v.tipo === 'categorica') {
      return [...v.categorias].sort((a, b) => a.valor - b.valor).map((c) => {
        const lista = ent.clientes.filter((k) => k.original[v.clave] === c.codigo);
        return { nombre: `<span class="codigo">${c.valor}</span>${c.etiqueta}`, buenos: lista.filter((k) => !k.malo).length, malos: lista.filter((k) => k.malo).length };
      });
    }
    const rangos = RANGOS[v.clave];
    return rangos.map((r, k) => {
      const hasta = rangos[k + 1]?.desde ?? Infinity;
      const lista = ent.clientes.filter((c) => c.original[v.clave] >= r.desde && c.original[v.clave] < hasta);
      return { nombre: r.nombre, buenos: lista.filter((c) => !c.malo).length, malos: lista.filter((c) => c.malo).length };
    });
  }
  const resumen = new Map(variables.map((v) => {
    const tasas = grupos(v).map((g) => g.malos / (g.buenos + g.malos));
    return [v.clave, { min: d3.min(tasas), max: d3.max(tasas) }];
  }));

  // Valor elegido en el explicador, por variable: la mediana o la categoría más común
  const valores = Object.fromEntries(variables.map((v) => [v.clave, v.tipo === 'numerica'
    ? d3.median(ent.clientes, (c) => c.original[v.clave])
    : d3.greatest(v.categorias, (c) => c.clientes_entrenamiento).codigo]));
  let elegida = variables[0];

  contenedor.innerHTML = `
  <section class="datos capitulo" id="datos" data-formacion="dispersion">
    ${cabeceraCapitulo({
      numero: '02', nombre: 'Los datos',
      titulo: '1.000 créditos reales, <em>8 datos</em> por cliente',
      entrada: `Créditos de un banco del sur de Alemania (1973–1975). De cada cliente usamos <b>8 datos</b> y sabemos si
        pagó o no (${fmt.pct0(totalMalos / datos.clientes.length)} no pagó). Al empezar separamos al azar
        <b>${ent.y.length} para entrenar</b> y <b>${pru.y.length} para probar</b>, con la misma proporción de malos: la prueba
        es el examen final y no se toca hasta el final.`,
    })}

    <div class="datos-cuerpo">
      <nav class="tarjeta datos-variables" aria-label="Variables">
        <h2>Las 8 variables</h2>
        <p class="nota-umbral">Barrita: impago del grupo menos y más riesgoso (de 0 % a 70 %; la marca es el promedio). Cuanto más larga, más le sirve a la red.</p>
        ${variables.map((v) => {
          const r = resumen.get(v.clave);
          return `<button class="variable" data-variable="${v.clave}">
            <span class="variable-nombre">${v.nombre}</span>
            <span class="variable-rango" aria-label="impago de ${fmt.pct0(r.min)} a ${fmt.pct0(r.max)}">
              <i style="left:${((r.min / ESCALA_RANGO) * 100).toFixed(1)}%;width:${(((r.max - r.min) / ESCALA_RANGO) * 100).toFixed(1)}%"></i>
              <b style="left:${((promedio / ESCALA_RANGO) * 100).toFixed(1)}%"></b>
            </span>
            <span class="variable-texto cifra">${fmt.pct0(r.min)}–${fmt.pct0(r.max)}</span>
          </button>`;
        }).join('')}
      </nav>

      <article class="tarjeta datos-distribucion" id="dt-distribucion">
        <div class="panel-titulo">
          <h2 id="dt-titulo"></h2>
          <div class="leyenda">
            <span><i class="muestra-punto" style="background:${COLORES.bueno};border-radius:3px"></i>pagó</span>
            <span><i class="muestra-punto" style="background:${COLORES.malo};border-radius:3px"></i>no pagó</span>
          </div>
        </div>
        <div id="dt-grafica"></div>
        <p class="que-veo" id="dt-que-veo"></p>
      </article>
    </div>

    <article class="tarjeta datos-normalizacion" id="dt-normalizacion">
      <div class="panel-titulo"><h2>¿Cómo entra este dato a la red?</h2></div>
      <div class="normalizacion-control" id="dt-control"></div>
      <ol class="tuberia" id="dt-tuberia"></ol>
      <div class="grafica" id="dt-recta"></div>
      <p class="que-veo"><strong>¿Qué estoy viendo?</strong> La red solo entiende números, y todos deben estar en la misma escala:
        sin esto, el monto (miles) aplastaría a la duración (decenas). El <b>z-score</b> dice a cuántas desviaciones del cliente
        promedio está este dato. La media y la desviación salen <b>solo del entrenamiento</b>. Las columnas grises son los 800
        clientes de entrenamiento.</p>
    </article>

    <div class="datos-pie">
      <article class="tarjeta">
        <div class="panel-titulo"><h2>5 clientes reales: lo que vemos vs. lo que recibe la red</h2></div>
        <div class="tabla-desplazable">
          <table class="tabla-clientes">
            <thead><tr><th>Variable</th>${ejemplos.map((c) => `<th>#${c.id}<br><span class="${c.malo ? 'texto-malo' : 'texto-bueno'}">${c.malo ? '✕ no pagó' : '✓ pagó'}</span></th>`).join('')}</tr></thead>
            <tbody>${variables.map((v, i) => `<tr><th>${v.nombre}</th>${ejemplos.map((c) =>
              `<td><span class="original">${textoValor(v, c.original[v.clave])}</span><span class="z cifra">${firmado(c.x[i])}</span></td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
        <p class="que-veo"><strong>¿Qué estoy viendo?</strong> Arriba de cada celda, el dato como lo entendemos; abajo, el número
          que entra a la red. Son clientes de prueba: la red nunca los vio.</p>
      </article>

      <article class="tarjeta fuera">
        <h2>Lo que dejamos fuera</h2>
        <ul>
          <li><b>Sexo y estado civil, trabajador extranjero:</b> por ética. Un banco no debe decidir por eso.</li>
          <li><b>Edad:</b> no entra a la red. Se usa solo para <b>auditar</b> si la política trata distinto a los jóvenes
            (capítulo 07).</li>
          <li><b>Propósito del crédito:</b> 10 categorías; complica el dibujo y aporta poco.</li>
          <li><b>Vivienda, bienes y cuota:</b> con las etiquetas corregidas su relación con el riesgo es contraria a la intuición.</li>
        </ul>
        <p class="nota-umbral"><b>Dato honesto:</b> la documentación original de UCI tiene textos de categorías cruzados. Usamos la
          versión corregida (Grömping, 2019), verificada cliente por cliente. Fuente: Statlog German Credit, UCI.</p>
      </article>
    </div>
  </section>`;

  const $ = (id) => contenedor.querySelector(`#${id}`);
  const grafica = crearGraficaDistribucion($('dt-grafica'));
  const recta = crearRectaZ($('dt-recta'));

  function textoValor(v, valor) {
    if (v.tipo === 'categorica') return v.categorias.find((c) => c.codigo === valor).etiqueta;
    return v.clave === 'monto' ? `${fmt.entero(valor)} DM` : `${valor} meses`;
  }

  function elegir(v) {
    elegida = v;
    contenedor.querySelectorAll('[data-variable]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.variable === v.clave)));
    $('dt-titulo').textContent = `${v.nombre}: ¿quiénes no pagaron?`;
    grafica.actualizar(grupos(v), promedio);
    const r = resumen.get(v.clave);
    $('dt-que-veo').innerHTML = `<strong>¿Qué estoy viendo?</strong> Los ${ent.y.length} clientes de entrenamiento agrupados
      ${v.tipo === 'categorica' ? 'por categoría' : 'por rangos'}. Izquierda: cuántos hay. Derecha: qué % no pagó; la línea punteada
      es el promedio. En esta variable el impago va de <b>${fmt.pct0(r.min)}</b> a <b>${fmt.pct0(r.max)}</b>.
      ${v.tipo === 'categorica' ? (v.orden === 'riesgo'
        ? 'El número gris es el código que recibe la red: las categorías se <b>numeran por riesgo</b> (0 = la de menos impago).'
        : 'El número gris es el código que recibe la red: aquí se respeta el <b>orden natural</b> de los años trabajados.') : ''}`;
    dibujarControl();
    explicar();
  }

  // Control del explicador: slider para numéricas, lista para categorías
  function dibujarControl() {
    const v = elegida;
    if (v.tipo === 'categorica') {
      $('dt-control').innerHTML = `<label class="control">Elige un valor de «${v.nombre}»
        <select id="dt-valor">${[...v.categorias].sort((a, b) => a.valor - b.valor)
          .map((c) => `<option value="${c.codigo}">${c.etiqueta}</option>`).join('')}</select></label>`;
      $('dt-valor').value = valores[v.clave];
      $('dt-valor').addEventListener('change', (e) => { valores[v.clave] = e.target.value; explicar(); });
    } else {
      const esMonto = v.clave === 'monto';
      const [lo, hi] = [v.minimo, v.maximo];
      const aPaso = (m) => Math.round(((Math.log(m) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))) * PASOS_MONTO);
      const dePaso = (s) => Math.round(Math.exp(Math.log(lo) + ((Math.log(hi) - Math.log(lo)) * s) / PASOS_MONTO) / 10) * 10;
      $('dt-control').innerHTML = `<label class="control">Mueve el valor de «${v.nombre}» <strong id="dt-valor-texto"></strong>
        <input type="range" id="dt-valor" min="${esMonto ? 0 : lo}" max="${esMonto ? PASOS_MONTO : hi}" step="1"></label>`;
      $('dt-valor').value = esMonto ? aPaso(valores.monto) : valores[v.clave];
      $('dt-valor').addEventListener('input', (e) => {
        valores[v.clave] = esMonto ? Math.min(hi, Math.max(lo, dePaso(+e.target.value))) : +e.target.value;
        explicar();
      });
    }
  }

  function explicar() {
    const v = elegida;
    const valor = valores[v.clave];
    const numero = codificar(v, valor);
    const z = normalizar(v, valor);
    const i = variables.indexOf(v);
    if (v.tipo === 'numerica') {
      $('dt-valor-texto').textContent = textoValor(v, valor);
    }

    let paso2;
    if (v.tipo === 'numerica' && v.transformacion === 'log') {
      paso2 = `<b class="cifra">log(${fmt.entero(valor)}) = ${fmt.dec2(numero)}</b>
        <span>Logaritmo: hay pocos créditos muy grandes; así no dominan.</span>`;
    } else if (v.tipo === 'numerica') {
      paso2 = `<b class="cifra">${valor}</b><span>Ya es un número.</span>`;
    } else {
      const maximo = d3.max(v.categorias, (c) => c.valor);
      paso2 = `<b class="cifra">${numero}</b><span>${v.orden === 'riesgo'
        ? `Posición por riesgo: 0 = menos impago, ${maximo} = más impago.`
        : `Orden natural: 0 = desempleado, ${maximo} = 7 años o más.`}</span>`;
    }
    const q = v.tipo === 'numerica' ? percentil(v, valor) : null;
    const relativo = q === null ? ''
      : q >= 0.99 ? '<span>De los valores más altos del entrenamiento.</span>'
        : q <= 0.01 ? '<span>De los valores más bajos del entrenamiento.</span>'
          : `<span>Mayor que el ${fmt.pct0(q)} de los clientes de entrenamiento.</span>`;
    $('dt-tuberia').innerHTML = `
      <li><p class="etiqueta">1 · Dato del cliente</p><b>${textoValor(v, valor)}</b>${relativo}</li>
      <li><p class="etiqueta">2 · A número</p>${paso2}</li>
      <li><p class="etiqueta">3 · z-score</p><b class="cifra">(${fmt.dec2(numero)} − ${fmt.dec2(v.media)}) ÷ ${fmt.dec2(v.desviacion)}</b>
        <span>(valor − media) ÷ desviación del entrenamiento</span></li>
      <li class="tuberia-final"><p class="etiqueta">4 · Entra a la red</p><b class="cifra z-grande">${firmado(z)}</b>
        <span>${Math.abs(z) < 0.25 ? 'Muy cerca del promedio.' : z > 0 ? 'Por encima del promedio.' : 'Por debajo del promedio.'}</span></li>`;
    recta.actualizar(ent.X.map((x) => x[i]), z);
  }

  contenedor.querySelectorAll('[data-variable]').forEach((b) => b.addEventListener('click', () => {
    elegir(variables.find((v) => v.clave === b.dataset.variable));
  }));

  elegir(elegida);
}
