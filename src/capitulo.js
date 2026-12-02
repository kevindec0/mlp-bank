// =============================================================
// Cabecera común de los capítulos: número, nombre corto, título
// grande y un párrafo de entrada. Ej.: "03 · LA RED APRENDE".
// =============================================================

/**
 * @param {object} c
 * @param {string} c.numero  "03"
 * @param {string} c.nombre  "La red aprende"
 * @param {string} c.titulo  título grande (puede llevar <em> para el degradado)
 * @param {string} c.entrada párrafo de entrada (HTML)
 * @param {string} [c.extra] HTML a la derecha (controles, indicadores…)
 */
export function cabeceraCapitulo({ numero, nombre, titulo, entrada, extra = '' }) {
  return `
    <header class="cap-cabecera">
      <div class="cap-textos">
        <p class="cap-numero"><span>${numero}</span> · ${nombre}</p>
        <h2 class="cap-titulo">${titulo}</h2>
        <p class="cap-entrada">${entrada}</p>
      </div>
      ${extra ? `<div class="cap-extra">${extra}</div>` : ''}
    </header>`;
}
