// =============================================================
// Comportamiento de la página única
// -------------------------------------------------------------
// · Menú que sigue el scroll: marca el capítulo que se está leyendo.
// · Barra de progreso de lectura bajo el menú.
// · Aparición suave de cabeceras y tarjetas al entrar en pantalla
//   (se desactiva con "reducir movimiento" del sistema).
// =============================================================

const SELECTOR_REVELAR = '.cap-cabecera, .tarjeta, .indicadores, .dec-indicadores, .portada > *, .pie-columnas > *';

/** @param {{ alCambiarCapitulo?: (seccion: HTMLElement) => void }} opciones */
export function iniciarPagina({ alCambiarCapitulo } = {}) {
  const secciones = [...document.querySelectorAll('main section[id]')].filter((s) => s.dataset.formacion);
  const enlaces = new Map([...document.querySelectorAll('.menu a')].map((a) => [a.dataset.capitulo, a]));
  const progreso = document.getElementById('progreso');
  let actual = null;

  function alDesplazar() {
    // Capítulo actual: el último cuya parte de arriba ya pasó el 40 % de la pantalla
    const limite = window.innerHeight * 0.4;
    let elegida = secciones[0];
    for (const s of secciones) if (s.getBoundingClientRect().top <= limite) elegida = s;
    if (elegida !== actual) {
      actual = elegida;
      enlaces.forEach((a, id) => a.toggleAttribute('aria-current', id === elegida.id));
      // En pantallas angostas el menú se desliza de lado: centrar el enlace activo (sin mover la página)
      const enlace = enlaces.get(elegida.id);
      const menu = enlace?.parentElement;
      if (enlace && menu.scrollWidth > menu.clientWidth) {
        menu.scrollLeft = enlace.offsetLeft - (menu.clientWidth - enlace.offsetWidth) / 2;
      }
      alCambiarCapitulo?.(elegida);
    }
    const total = document.documentElement.scrollHeight - window.innerHeight;
    progreso.style.transform = `scaleX(${total > 0 ? Math.min(1, window.scrollY / total) : 0})`;
  }

  let pedido = false;
  const programar = () => {
    if (pedido) return;
    pedido = true;
    requestAnimationFrame(() => { pedido = false; alDesplazar(); });
  };
  window.addEventListener('scroll', programar, { passive: true });
  window.addEventListener('resize', programar);
  alDesplazar();

  // Aparición suave
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducir || !('IntersectionObserver' in window)) return;
  const observador = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('visible');
      observador.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  document.querySelectorAll(SELECTOR_REVELAR).forEach((el) => {
    // Lo que ya está en pantalla al cargar no se anima
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add('revelar');
    observador.observe(el);
  });
}
