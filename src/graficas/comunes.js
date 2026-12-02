// =============================================================
// Piezas comunes de las gráficas: el tooltip compartido.
// =============================================================

const tooltip = () => document.getElementById('tooltip');

/** Muestra el tooltip con contenido HTML junto al puntero. */
export function mostrarTooltip(evento, html) {
  const el = tooltip();
  el.innerHTML = html;
  el.hidden = false;
  moverTooltip(evento);
}

/** Reubica el tooltip sin salirse de la pantalla. */
export function moverTooltip(evento) {
  const el = tooltip();
  const margen = 14;
  const { innerWidth: ancho, innerHeight: alto } = window;
  const caja = el.getBoundingClientRect();
  let x = evento.clientX + margen;
  let y = evento.clientY + margen;
  if (x + caja.width > ancho - 8) x = evento.clientX - caja.width - margen;
  if (y + caja.height > alto - 8) y = evento.clientY - caja.height - margen;
  el.style.left = `${Math.max(8, x)}px`;
  el.style.top = `${Math.max(8, y)}px`;
}

export function ocultarTooltip() {
  tooltip().hidden = true;
}

/** Conecta mouseenter/mousemove/mouseleave de una selección D3 al tooltip. */
export function conTooltip(seleccion, contenido) {
  seleccion
    .on('mouseenter', (evento, d) => mostrarTooltip(evento, contenido(d)))
    .on('mousemove', moverTooltip)
    .on('mouseleave', ocultarTooltip);
}
