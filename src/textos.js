// =============================================================
// Textos compartidos sobre las 8 variables de entrada.
// =============================================================

const NOMBRES_CORTOS = {
  cuenta: 'Cuenta corriente', duracion: 'Duración', historial: 'Historial',
  monto: 'Monto', ahorros: 'Ahorros', empleo: 'Antigüedad laboral',
  otros_planes: 'Otros créditos', garantes: 'Garantes',
};

/** Nombre corto para el dibujo de la red. */
export const nombreCorto = (variable) => NOMBRES_CORTOS[variable.clave] ?? variable.nombre;

/** Qué significa un valor ALTO de la entrada (depende de cómo se codificó en la Fase 1). */
export function significadoAlto(variable) {
  if (variable.tipo === 'numerica') return variable.unidad === 'meses' ? 'más meses de plazo' : 'más monto';
  if (variable.orden === 'natural') return 'más años de antigüedad';
  return 'categoría con más impago en el historial';
}
