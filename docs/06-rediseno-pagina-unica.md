# Fase 6 · Rediseño: una sola página que se recorre deslizando

> **🔄 Pedido del usuario (antes de aprobar la Fase 6):** dejar la aplicación en **una sola página** que se recorre
> hacia abajo y va mostrando el proceso; **quitar el modo exposición y la pantalla Exposición** ("nos podemos perder
> al cambiar de un lado a otro"); y un **diseño moderno**, con gráficas y estilos profesionales, parecido al proyecto
> de referencia que nos compartieron.
>
> Este documento reemplaza las partes de [06-fase-inicio-datos-tour.md](06-fase-inicio-datos-tour.md) que hablan del
> recorrido guiado, de la pantalla Exposición y de las rutas `#/...`.

## Qué cambió

| Antes | Ahora |
|---|---|
| 6 pantallas con rutas (`#/inicio`, `#/laboratorio`…) | **Una página**: portada + 8 capítulos numerados, uno debajo del otro |
| Modo exposición de 21 pasos con tarjeta y foco | **Se quitó.** Se avanza deslizando; el menú marca el capítulo actual |
| Pantalla Exposición (equipo, proceso, verificación en vivo) | **Se quitó.** El equipo va en la portada; el proceso y la verificación, en el pie de página |
| Tema claro | **Tema oscuro** con paleta validada para daltonismo |
| Fondo liso | **Fondo animado:** los 1.000 clientes como puntos que cambian de forma en cada capítulo |

## Los capítulos

| # | Capítulo (menú) | Qué muestra | Forma del fondo |
|---|---|---|---|
| — | Portada | La pregunta, 4 cifras (1.000 · 30 % · 5 × · 87) y el equipo | anillo que gira |
| 01 | Reto | 100 cuadritos (30 no pagaron), matriz de costos y **gráfica nueva de la regla 1/6** (costo de aprobar 5p vs. rechazar 1 − p, con lectura al pasar el mouse) | cuadrícula 70/30 |
| 02 | Datos | Las 8 variables, la normalización, 5 clientes y lo que quedó fuera | dispersión real duración × monto |
| 03 | La red | El laboratorio de entrenamiento | puntos que fluyen por las 76 conexiones |
| 04 | Un cliente | El simulador | igual que 03 |
| 05 | Decisión | Política, indicadores, matriz, métricas y costo | clientes ordenados por su riesgo |
| 06 | Comparación | ROC y tabla red vs. regresión | igual que 05 |
| 07 | Equidad | Auditoría por edad | igual que 05 |
| 08 | Conclusiones | **Barras nuevas de costo** (300 → 167 → 108 → 76,6) y cinco ideas con su cifra; pie con cómo lo hicimos, cómo se verifica y créditos | anillo tenue |

Todas las cifras de la portada y de las conclusiones se **calculan** en el navegador con los datos y los modelos
(no están escritas a mano). Las del capítulo 08 salen de la red pre-entrenada y la política por defecto.

## Cómo se conectan los capítulos

Antes cada pantalla se montaba al entrar. Ahora todo se monta una vez, así que los capítulos se avisan cambios por
`estado.js`:

- **La red del laboratorio cambia** (`alCambiarRed`): los capítulos 04 y 05 actualizan la opción "Laboratorio · época n"
  de su selector **Modelo que decide**. Por defecto usan la **red pre-entrenada**, así las cifras del guion no cambian
  aunque alguien entrene. Si se elige "Laboratorio", se recalculan mientras entrena (el 05 espera 400 ms entre
  cálculos, porque prueba ~5.000 combinaciones de umbrales).
- **Cambian los umbrales** (`avisar('umbrales')`): el simulador muestra las zonas nuevas en su medidor.
- **Clic en un cliente de la matriz** (`avisar('abrirCliente')`): la página sube al capítulo 04 y el cliente recorre la
  red, con el mismo modelo que se estaba usando en el 05.
- Los atajos del laboratorio (barra espaciadora = entrenar, → = una época, R = reiniciar) solo funcionan con el
  capítulo 03 en pantalla, para no estorbar el desplazamiento de la página.

## Diseño

**Referencias consultadas:**

- El proyecto que nos compartieron, [K-Means vs DBSCAN · Segmentación RFM](https://sebassystem.github.io/rfm-customer-segmentation/):
  tema oscuro, cifras grandes en la portada, tarjetas con borde suave, una sola página.
- [Communicating with Interactive Articles (Distill)](https://distill.pub/2020/communicating-with-interactive-articles/):
  el texto conduce y cada gráfica se puede tocar.
- [CNN Explainer (Wang et al., 2020)](https://arxiv.org/abs/2004.15004): explicar una red neuronal con su dibujo
  interactivo al lado de la explicación.
- [Guía de scrollytelling de data.europa.eu](https://data.europa.eu/apps/data-visualisation-guide/scrollytelling-introduction):
  una idea por bloque, el lector avanza a su ritmo y siempre sabe dónde está.
- [Sitios con tema oscuro (DesignRush)](https://www.designrush.com/best-designs/websites/trends/best-dark-themed-website-designs)
  y [EternaCloud en Awwwards](https://www.awwwards.com/inspiration/data-visualization-eternacloud): superficies
  translúcidas, acentos con degradado y fondos con partículas.

No se copió código ni recursos de esos sitios: se tomaron ideas de composición y se construyó todo con CSS propio y D3.

**Decisiones:**

- **Tipografías** (instaladas con npm, funcionan sin internet): Space Grotesk para títulos, Inter para el texto,
  JetBrains Mono para números de capítulo y etiquetas.
- **Paleta oscura validada** con el verificador de daltonismo (luminosidad OKLCH 0,48–0,70; separación ΔE ≥ 8 en
  protanopía y deuteranopía; contraste ≥ 3:1 sobre la superficie `#0E1420`): bueno/malo ΔE 12,7 · positivo/negativo
  ΔE 26,1 · entrenamiento/prueba ΔE 14,3. Cada color conserva su único significado.
- Para **texto pequeño** en verde o magenta se usan versiones más claras (`--c-bueno-texto`, `--c-malo-texto`) para
  llegar a 4,5:1. Las pastillas verdes ("✓ Aprobar") llevan texto oscuro.
- **Tarjetas** translúcidas sin `backdrop-filter` (solo la barra superior lo usa): desenfocar ~30 tarjetas sobre un
  fondo animado sería lento.
- **Fondo de partículas** (`src/fondo.js`, canvas 2D): cada punto es un cliente real. Se pausa si la pestaña no se ve,
  se dibuja quieto con "reducir movimiento", y en pantallas angostas va a la mitad de opacidad para no tapar el texto.
- **Aparición suave** de tarjetas al entrar en pantalla (`src/pagina.js`), desactivada con "reducir movimiento".
- **Barra de progreso** de lectura bajo el menú, con el degradado de acento.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Canvas del fondo, barra con marca, menú de capítulos, botón A+ y barra de progreso |
| `src/main.js` | Monta los 6 módulos en orden y conecta el fondo con el menú |
| `src/pagina.js` | 🆕 Menú que sigue el scroll, barra de progreso y aparición suave |
| `src/fondo.js` | 🆕 Fondo con los 1.000 clientes y sus formas por capítulo |
| `src/capitulo.js` | 🆕 Cabecera común de capítulo (número, nombre, título, entrada) |
| `src/modulos/cierre.js` | 🆕 Capítulo 08 y pie de página |
| `src/modulos/inicio.js` | Portada y capítulo 01 (con la gráfica de la regla 1/6) |
| `src/estado.js` | Se agregan `escuchar` / `avisar` para comunicar capítulos |
| `src/estilos/pagina.css` | 🆕 Maquetación de la página única |
| `src/estilos/*.css`, `src/tema.js`, `src/graficas/*.js` | Pasados al tema oscuro |
| `src/modulos/tour.js`, `src/modulos/exposicion.js`, `src/equipo.js` | ❌ Eliminados |

## Verificación

| Qué | Resultado |
|---|---|
| Pruebas | `npm test`: **21/21** |
| Cifras | `npm run verificar`: **62/62** |
| Compilación | `npm run build` correcta |
| Consola | Sin errores al cargar ni al recorrer la página |
| Menú | Al llegar a cada capítulo se marca el suyo (los 8); la barra de progreso llega al 100 % al final |
| Cifras en pantalla | Capítulo 05 y 08: costo **76,6**, aprobar a todos **300**, 50 % **167**, 1/6 **108**; AUC 0,808 / 0,801 |
| Conexión entre capítulos | Tras entrenar, "Laboratorio · época n" aparece igual en 04 y 05; con esa opción el costo del 05 cambia (78,8 en la época 41); clic en un cliente de la matriz → el 04 lo carga con el mismo modelo |
| Desbordes | Ninguno a 1280×800, 1920×1080 (con y sin A+) ni a 375 px |

**Límite de la verificación:** el panel del navegador de Claude estaba oculto y ahí el navegador no pinta cuadros,
así que no corren `requestAnimationFrame` ni los eventos de scroll. Para probar el menú y la barra de progreso se
dispararon los eventos a mano; las animaciones del fondo y del recorrido del cliente se vieron solo en parte. Conviene
mirarlas en un navegador normal antes de exponer.

## Cómo probarlo

1. `npm run dev` y abrir <http://localhost:5173>.
2. Deslizar de arriba abajo: el menú marca cada capítulo y el fondo cambia de forma.
3. En 03, **▶ Entrenar**; luego en 05 elegir "Laboratorio" en **Modelo que decide** y ver cómo cambian las cifras.
4. En 05, clic en una celda de la matriz y en un cliente: la página sube al 04 y lo muestra.
5. Probar **A+** y una ventana angosta.
