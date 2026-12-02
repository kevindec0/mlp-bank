// =============================================================
// Matriz real × decisión (2 filas × 3 columnas)
// -------------------------------------------------------------
// Filas: lo que pasó en la realidad (pagó / no pagó).
// Columnas: lo que decidió la política (aprobar / revisión / rechazar).
// Cada celda dice cuántos clientes caen ahí y cuánto cuestan.
// Es HTML (botones), no SVG: se puede hacer clic y usar con teclado.
// =============================================================
import { fmt } from '../tema.js';
import { DECISIONES } from '../estado.js';
import { COSTOS } from '../nn/metricas.js';

const COLUMNAS = ['aprobar', 'revision', 'rechazar'];
const FILAS = [
  { malo: 0, clave: 'buenos', texto: '✓ Pagó' },
  { malo: 1, clave: 'malos', texto: '✕ No pagó' },
];
const num = (v) => fmt.dec2(v).replace(/,00$/, '').replace(/(,\d)0$/, '$1');

/** Qué significa cada celda y cuánto cuesta cada cliente que cae en ella. */
function describirCelda(decision, malo, costoRevision) {
  if (decision === 'revision') return { tipo: 'revision', texto: 'lo decide un analista', unitario: costoRevision };
  if (decision === 'aprobar') {
    return malo ? { tipo: 'grave', texto: 'error grave', unitario: COSTOS.maloAprobado } : { tipo: 'acierto', texto: 'acierto', unitario: 0 };
  }
  return malo ? { tipo: 'acierto', texto: 'acierto', unitario: 0 } : { tipo: 'leve', texto: 'error leve', unitario: COSTOS.buenoRechazado };
}

/**
 * @param {HTMLElement} contenedor
 * @param {{alElegir: (celda: {decision, malo} | null) => void}} op
 */
export function crearMatriz(contenedor, { alElegir }) {
  let seleccion = null;

  contenedor.addEventListener('click', (evento) => {
    const boton = evento.target.closest('button[data-decision]');
    if (!boton) return;
    const celda = { decision: boton.dataset.decision, malo: +boton.dataset.malo };
    const misma = seleccion && seleccion.decision === celda.decision && seleccion.malo === celda.malo;
    seleccion = misma ? null : celda;
    alElegir(seleccion);
  });

  /**
   * @param {object} evaluacion  resultado de evaluarPolitica
   * @param {number} costoRevision
   */
  function actualizar(evaluacion, costoRevision) {
    const { matriz } = evaluacion;
    const encabezado = COLUMNAS.map((d) => {
      const dec = DECISIONES[d];
      return `<th scope="col" class="col-${d}"><span aria-hidden="true">${dec.icono}</span> ${dec.texto}</th>`;
    }).join('');

    const filas = FILAS.map((f) => {
      const totalFila = COLUMNAS.reduce((s, d) => s + matriz[d][f.clave], 0);
      const celdas = COLUMNAS.map((d) => {
        const n = matriz[d][f.clave];
        const info = describirCelda(d, f.malo, costoRevision);
        const elegida = seleccion && seleccion.decision === d && seleccion.malo === f.malo;
        const costo = info.unitario > 0 ? `${num(info.unitario)} × ${n} = <b>${num(info.unitario * n)}</b>` : 'costo 0';
        return `<td><button class="celda celda-${info.tipo}" data-decision="${d}" data-malo="${f.malo}"
            aria-pressed="${elegida}" title="Ver los clientes de esta celda">
          <span class="celda-numero cifra">${n}</span>
          <span class="celda-tipo">${info.texto}</span>
          <span class="celda-costo cifra">${costo}</span>
        </button></td>`;
      }).join('');
      return `<tr><th scope="row" class="${f.malo ? 'texto-malo' : 'texto-bueno'}">${f.texto}
        <span class="celda-total cifra">${totalFila} clientes</span></th>${celdas}</tr>`;
    }).join('');

    contenedor.innerHTML = `
      <table class="matriz">
        <thead><tr><th class="esquina">Realidad ↓<br>Decisión →</th>${encabezado}</tr></thead>
        <tbody>${filas}</tbody>
      </table>`;
  }

  return { actualizar, seleccion: () => seleccion };
}
