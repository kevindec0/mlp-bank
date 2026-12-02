// =============================================================
// Punto de entrada: una sola página que se lee de arriba abajo.
// -------------------------------------------------------------
// Cada capítulo se monta una vez, en orden, dentro de <main>:
//   portada · 01 reto · 02 datos · 03 la red · 04 un cliente ·
//   05 decisión · 06 comparación · 07 equidad · 08 conclusiones
// Los capítulos se comunican por estado.js (red, umbrales, cliente).
// pagina.js agrega el menú que sigue el scroll, la barra de progreso
// y la aparición suave de las tarjetas; fondo.js dibuja los 1.000
// clientes como partículas que cambian de forma en cada capítulo.
// =============================================================
// d3-transition agrega .transition() e .interrupt() a las selecciones de D3 solo al importarse.
// Como el paquete d3 se declara "sin efectos secundarios", la compilación lo descartaba y la
// versión compilada fallaba (en desarrollo sí funcionaba). Importarlo aquí lo asegura.
import 'd3-transition';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/jetbrains-mono';
import './estilos/base.css';
import './estilos/laboratorio.css';
import './estilos/simulador.css';
import './estilos/decision.css';
import './estilos/paginas.css';
import './estilos/pagina.css';
import { aplicarTema } from './tema.js';
import { montarInicio } from './modulos/inicio.js';
import { montarDatos } from './modulos/datos.js';
import { montarLaboratorio } from './modulos/laboratorio.js';
import { montarSimulador } from './modulos/simulador.js';
import { montarDecision } from './modulos/decision.js';
import { montarCierre } from './modulos/cierre.js';
import { iniciarPagina } from './pagina.js';
import { iniciarFondo } from './fondo.js';

aplicarTema();

const app = document.getElementById('app');
for (const montar of [montarInicio, montarDatos, montarLaboratorio, montarSimulador, montarDecision, montarCierre]) {
  const bloque = document.createElement('div');
  bloque.className = 'bloque';
  app.append(bloque);
  montar(bloque);
}

const fondo = iniciarFondo(document.getElementById('fondo'));
iniciarPagina({ alCambiarCapitulo: (seccion) => fondo.formar(seccion.dataset.formacion) });

// Modo proyector: agranda toda la interfaz (todo está en rem).
const botonProyector = document.getElementById('boton-proyector');
botonProyector.addEventListener('click', () => {
  const activo = document.documentElement.classList.toggle('proyector');
  botonProyector.setAttribute('aria-pressed', String(activo));
  window.dispatchEvent(new Event('resize'));
});
