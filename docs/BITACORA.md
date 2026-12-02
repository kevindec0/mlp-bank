# Bitácora del proyecto

Registro cronológico de decisiones, cambios y resultados. Lo más reciente va arriba.

---

## 2026-12-02 · La página se centra en la red neuronal (sin regresión logística)

- **Pedido del usuario:** la actividad pide la red neuronal; la comparación con la regresión logística mostraba
  información no pedida que podía confundir al expositor. Se quita de la página y queda solo como pregunta preparada
  en el guion y en los documentos Word.
- **Página:** se elimina el capítulo "06 · Red vs. regresión" (curva ROC y tabla) y su enlace en el menú. Equidad pasa
  a ser el **06** y Conclusiones el **07**. El simulador ya no muestra la fila "Regresión logística". La idea 4 de las
  conclusiones ("Lo simple puede rendir igual") se cambia por **"Entrenar de más hace memorizar"** (24 épocas;
  la pérdida de prueba empeora desde la época 31), que habla de la red. La métrica AUC del capítulo 05 se queda
  (es de la red) y su fórmula ya no remite a la curva ROC.
- **Código:** se borran `src/graficas/roc.js`, `src/nn/regresion.js`, sus estilos y la carga de `linea_base.json` en la
  aplicación. El notebook de la Fase 1 sigue entrenando la regresión, y `linea_base.json` se conserva como referencia
  de scikit-learn para una prueba de métricas.
- **Pruebas:** 21 → **20** (se quita "la regresión logística en JS coincide con scikit-learn").
  **Verificación en Python:** 62 → **57** cifras (se quitan las 5 de la regresión). Ambas pasan completas.
- **Documentos:** guion, README, capturas y los dos Word se actualizan a 7 capítulos.

## 2026-12-02 · Publicación en GitHub y documentos de la exposición

- **Pedido del usuario:** compartir el proyecto en internet, gratis y fácil, para que el equipo lo revise, lo pruebe
  y lo estudie.
- **Decisión:** GitHub (código) + GitHub Pages (página). Se descartó dejar solo Netlify Drop, que publica la página
  pero no permite estudiar el código ni correr las pruebas.
- **Hecho:** repositorio git local con rama `main`. Flujo `.github/workflows/publicar.yml`: en cada `push` a
  `main` corre `npm test` y `npm run build:unico`, y publica `dist/` (página + `NeuroCredito.html`). Si una prueba
  falla, no se publica. `vite.config.js` ya tenía `base: './'`, así que no hizo falta cambiarlo.
- **Hecho:** `.gitattributes` (finales de línea uniformes) y `.gitignore` con los temporales de Word (`~$*`).
- **Hecho:** README con la sección "En internet": pasos para crear el repositorio, activar Pages, invitar al equipo,
  Codespaces y cómo subir cambios.
- **Hecho (antes):** `documentos/` con dos Word para la exposición (detallado, 30 páginas con capturas; resumen,
  7 páginas). Las capturas salen de `scripts/capturas.mjs` (Edge sin ventana sobre `dist/NeuroCredito.html`).
- **Publicado:** repositorio <https://github.com/kevindec0/mlp-bank>, página <https://kevindec0.github.io/mlp-bank/>.
  Primera publicación verificada: carga sin errores en consola, 9 capítulos y cifras correctas.
  (Un 404 al principio fue solo por abrirla antes de que terminara la primera publicación.)

## 2026-12-02 · Proyecto cerrado (versión 1.0.0)

- **Aprobación:** el usuario aprobó la Fase 7. Las 8 fases (0 a 7) quedan aprobadas.
- **Versión:** `package.json` pasa a 1.0.0.
- **Pendiente para el equipo antes de exponer:** abrir `dist/NeuroCredito.html` con el wifi apagado y en otro
  computador (desde una USB).

---

## 2026-12-02 · Fase 7: cierre (archivo único, README, revisión)

- **Aprobación:** el usuario aprobó la Fase 6 con el rediseño a página única.
- **Hecho:** `npm run build:unico` genera `dist/NeuroCredito.html` (0,80 MB), que se abre con doble clic, sin
  servidor y sin internet. Script propio (`scripts/un-archivo.mjs`), sin dependencias nuevas. Solo se incrustan las
  tipografías latinas.
- **Error encontrado (importante):** la versión compilada se cortaba en el capítulo 03 (`interrupt is not a
  function`). Rollup descartaba `d3-transition` porque el paquete `d3` se declara sin efectos secundarios. En
  desarrollo no pasaba. Arreglo: `import 'd3-transition'` en `main.js` y la dependencia en `package.json`.
  Detalle en [07-fase-cierre.md](07-fase-cierre.md).
- **Decisión:** sin el polyfill de precarga de módulos de Vite, para que el archivo único no tenga ningún `fetch`.
- **Hecho:** README reescrito con instalación paso a paso; guion con el archivo único como plan B.
- **Verificado:** 21/21 pruebas; 62/62 cifras; archivo único abierto con `file://` en Edge sin ventana: 0 errores y
  cifras correctas (76,6; 300 · 167 · 108 · 76,6).
- **Pendiente para el usuario:** abrir el archivo con el wifi apagado y en otro computador.

---

## 2026-12-02 · Fase 6 (rediseño): una sola página, tema oscuro, sin modo exposición

- **Pedido del usuario:** dejar todo en una sola página que se recorre deslizando; quitar el módulo y el modo
  exposición ("nos podemos perder al cambiar de un lado a otro"); un diseño moderno con gráficas y estilos
  profesionales, parecido a <https://sebassystem.github.io/rfm-customer-segmentation/>, buscando referencias en la web.
- **Hecho:** portada + 8 capítulos numerados en una página; menú que marca el capítulo actual, barra de progreso y
  aparición suave de tarjetas. Detalle en [06-rediseno-pagina-unica.md](06-rediseno-pagina-unica.md).
- **Hecho:** tema oscuro (Space Grotesk, Inter, JetBrains Mono) y fondo animado con los 1.000 clientes reales, que
  toman una forma distinta en cada capítulo (anillo, cuadrícula 70/30, dispersión, conexiones de la red, franja de
  riesgo).
- **Hecho:** gráficas nuevas: la **regla del 1/6** (costo de aprobar vs. rechazar, capítulo 01) y las **barras de
  costo** 300 → 167 → 108 → 76,6 (capítulo 08). Las cifras de la portada y del cierre se calculan en vivo.
- **Eliminado:** `src/modulos/tour.js`, `src/modulos/exposicion.js`, `src/equipo.js` y sus estilos. El equipo va en
  la portada; el proceso y la verificación, en el pie.
- **Decisión:** los capítulos 04 y 05 usan por defecto la **red pre-entrenada**, con un selector "Modelo que decide"
  para pasar a la del laboratorio. Así las cifras del guion (76,6) no cambian aunque se entrene en el 03. Reemplaza la
  decisión anterior de que el paso 15 del tour cambiara de modelo.
- **Decisión:** los capítulos se comunican con un bus de eventos en `estado.js` (`escuchar` / `avisar`), porque ahora
  todo está montado a la vez. El capítulo 05 espera 400 ms entre recálculos con la red del laboratorio.
- **Decisión:** paleta oscura validada con el verificador de daltonismo (bueno/malo ΔE 12,7; positivo/negativo 26,1;
  entrenamiento/prueba 14,3; contraste ≥ 3:1). Texto pequeño en verde o magenta con versiones más claras (≥ 4,5:1).
- **Decisión:** las tarjetas no usan `backdrop-filter` (solo la barra superior), por rendimiento sobre el fondo
  animado.
- **Guion:** [GUION_EXPOSICION.md](../GUION_EXPOSICION.md) pasa de 21 pasos del tour a un guion **por capítulos**:
  Kevin (portada, 01, 02), Dayan (03, 04), Sebastián (05 a 08).
- **Corrección durante la prueba:** el título del capítulo 08 mostraba el código `${todos}` por usar comillas simples
  en vez de backticks. Corregido.
- **Verificado:** 21/21 pruebas; 62/62 cifras; compilación correcta; sin errores de consola; el menú marca los 8
  capítulos; barra de progreso al 100 % al final; 76,6 / 300 / 167 / 108 en pantalla; entrenar actualiza 04 y 05;
  clic en un cliente de la matriz lo abre en el 04; sin desbordes a 1280×800, 1920×1080 (con y sin A+) ni a 375 px.
- **No verificado del todo:** el panel del navegador de Claude estaba oculto, así que no pintaba cuadros
  (`requestAnimationFrame` y eventos de scroll detenidos). Las animaciones del fondo y del recorrido se vieron solo en
  parte; revisarlas en un navegador normal.

---

## 2026-12-02 · Fase 6 (ampliación): exposición en tres partes, guion y verificación de cifras

- **Pedido del usuario:** antes de aprobar, un documento de apoyo para exponer, un módulo que muestre cómo se
  desarrolló el proyecto, el reparto entre Kevin Erazo, Dayan Gómez y Sebastián Maigual, y verificar de nuevo
  que todo funcione y que las cifras sean correctas.
- **Hecho:** pantalla **Exposición** (`#/exposicion`): equipo y reparto con «Ensayar mi parte», proceso fase por
  fase, verificación en vivo, herramientas, preguntas difíciles y lista para el día. Detalle en
  [06-fase-inicio-datos-tour.md](06-fase-inicio-datos-tour.md#ampliación-exposición-en-tres-partes).
- **Hecho:** el recorrido pasa de 17 a **21 pasos** con presentador: Kevin 1–8, Dayan 9–14, Sebastián 15–21. Aviso
  de **cambio de turno** en los pasos 9 y 15. Los nombres están en un solo archivo, `src/equipo.js`.
- **Hecho:** [GUION_EXPOSICION.md](../GUION_EXPOSICION.md) con resumen, reparto, explicación detallada, guion por
  paso, cifras, vacíos y cómo manejarlos, preguntas difíciles, glosario y lista. El plan lo dejaba para la Fase 7.
- **Hecho:** `scripts/verificar_cifras.py` (`npm run verificar`). Recalcula **62 cifras** con pandas, numpy y
  scikit-learn, sin usar el código JavaScript. Resultado: **62/62**.
- **Corrección encontrada al verificar:** la documentación decía que, sin límite de capacidad, lo "óptimo" era
  revisar al **92 %** (umbrales 7 % y 82 %). Con el código actual lo óptimo es revisar al **100 %** (costo 160
  en entrenamiento, frente a 183,4 de 7 %/82 %). La conclusión no cambia: sin límite, se revisaría a todos. Se
  corrigieron [05-fase-decision.md](05-fase-decision.md), esta bitácora y el plan.
- **Decisión:** durante la exposición, el paso 15 pone el panel de decisión en la **red pre-entrenada**. Así las
  cifras coinciden con el guion (76,6), aunque la red del laboratorio haya entrenado 200 épocas y sobreajustado.
- **Decisión:** si ninguna posición deja libre el elemento resaltado, la tarjeta del recorrido va donde menos tape.
  La tarjeta también es más compacta.
- **Verificado:** 21/21 pruebas; compilación correcta; la verificación en vivo da 9/9 ✓; recorrido completo con
  cambio de turno; «Ensayar mi parte» abre en los pasos 1, 9 y 15; sin desbordes a 1280×800, 1920×1080, con modo
  proyector y en celular.
- **Pendiente:** duración real de la exposición (el guion explica cómo recortar o alargar).

## 2026-12-02 · Fase 6: inicio, datos, modo exposición y pulido

- **Hecho:** pantalla de Inicio (pregunta de negocio, 3 cifras, matriz de costos, regla 1/6, recorrido),
  pantalla de Datos (8 variables, impago por grupo, explicador dato → número → z → red, 5 clientes, variables
  excluidas) y modo exposición de 17 pasos. La app ahora abre en Inicio. Detalle en
  [06-fase-inicio-datos-tour.md](06-fase-inicio-datos-tour.md).
- **Decisión:** las distribuciones de la pantalla Datos usan solo los 800 clientes de entrenamiento.
- **Decisión:** 17 pasos en el recorrido (una idea por tarjeta), con flechas y Av Pág / Re Pág (presentadores
  inalámbricos). Algunos pasos actúan solos: elegir una variable, pulsar Entrenar, cargar un cliente.
- **Decisión:** el texto del paso "¿Cuánto le ahorra al banco?" se calcula en el momento, para no prometer
  cifras de otra red.
- **Verificado:** sin desbordes a 460, 1280 y 1920 px, con y sin modo proyector; recorrido completo hacia
  adelante, atrás y con Esc; 21/21 pruebas; compilación correcta.
- **Pendiente:** revisión visual con capturas. El panel de vista previa estaba muy angosto y no se redibujaba.
- **Panel de decisión de la Fase 5 aprobado.**

## 2026-12-02 · Fase 5: panel de decisión BI

- **Hecho:** panel con política de tres decisiones (manijas arrastrables, sliders, regla 1/6 y menor costo),
  5 indicadores, matriz real × decisión con clic hasta el simulador, métricas en palabras simples, curva de
  costo, ROC red vs. regresión y auditoría de equidad por edad. Detalle en [05-fase-decision.md](05-fase-decision.md).
- **Hallazgo → decisión:** si la revisión cuesta 0,2 y el analista acierta, lo "óptimo" es revisar al 100 % de
  los clientes. Se agregó una **capacidad de revisión** (20 % por defecto, editable).
- **Decisión:** los umbrales de menor costo se eligen con entrenamiento. Para la red pre-entrenada se usan sus
  predicciones de validación cruzada, que ahora guarda `preentrenar.mjs` (pesos y métricas sin cambios).
  Con capacidad 0 se obtiene el mismo 0,17 de la Fase 2.
- **Decisión:** umbrales por defecto 12 % / 25 % (reemplazan los provisionales 15 % / 40 %). Costo en prueba
  76,6, frente a 108 (regla 1/6) y 300 (aprobar a todos). La revisión en prueba (24 %) supera un poco la
  capacidad, y se muestra.
- **Decisión:** colores red vs. regresión = tinta sólida vs. gris discontinua. Ningún tono nuevo pasaba el
  validador contra los 6 colores que ya usa la app.
- **Resultado:** red y regresión empatan (AUC 0,808 vs. 0,801). En la auditoría de edad la razón de aprobación
  jóvenes/mayores es 0,67 (< 0,8, señal de alerta), aunque la edad no es entrada de la red.
- **Verificado:** 6 pruebas nuevas (21 en total); la pantalla da los mismos números que Node; arrastre, clics y
  modo proyector funcionan.
- **Simulador de la Fase 4 aprobado.**

## 2026-12-02 · Fase 4: simulador de cliente

- **Hecho:** simulador con 8 controles, recorrido animado capa por capa, tabla de cálculo de cada neurona,
  medidor de probabilidad, decisión de negocio, comparación con la regresión logística y resultado real del
  cliente. Detalle en [04-fase-simulador.md](04-fase-simulador.md).
- **Decisión:** los pulsos del recorrido representan el **aporte real** de cada conexión (peso × entrada), no
  solo el peso.
- **Decisión:** umbrales **provisionales**: aprobar < 15 %, revisión 15–40 %, rechazar ≥ 40 %. Se definirán con
  la matriz de costos en la Fase 5.
- **Decisión:** el simulador usa por defecto la red del laboratorio si ya se entrenó; si no, la pre-entrenada.
  Se puede elegir.
- **Verificado:** normalización JS = Python (1.000 clientes); regresión JS = scikit-learn; la pantalla coincide
  con el motor. 4 pruebas nuevas (15 en total).
- **Diseño:** en pantallas medianas y en modo proyector el simulador pasa a 2 columnas, para que la red no quede
  apretada.
- **Laboratorio de la Fase 3 aprobado.**

## 2026-12-01 · Fase 3: laboratorio de entrenamiento

- **Hecho:** aplicación web con Vite + D3, tema visual, navegación y laboratorio completo (red animada, controles,
  curvas, separación, tooltips, atajos de teclado, modo proyector). Detalle en
  [03-fase-laboratorio.md](03-fase-laboratorio.md).
- **Verificado:** el dibujo coincide con los pesos reales (0 errores) y el navegador reproduce exactamente el
  entrenamiento de Node con la misma semilla.
- **Corrección:** la red tiene **76 conexiones** y 11 sesgos (= 87 parámetros). El plan decía "87 conexiones".
- **Decisión:** paleta validada con un verificador de daltonismo. El naranja de pesos negativos pasa a `#C2660A`;
  entrenamiento = índigo sólido, prueba = fucsia discontinuo. El color "pizarra" previsto para la regresión
  logística no pasó la validación; se definirá en la Fase 5.
- **Decisión:** los JSON se movieron de `public/data/` a `src/datos/` y se importan como módulos, para que la
  versión final funcione sin servidor ni internet. El notebook (re-ejecutado), las pruebas y el script se actualizaron.
- **Decisión:** al salir del laboratorio el entrenamiento se pausa, pero la red se conserva para el simulador y el panel BI.
- **Observación:** con pesos al azar (época 0) el AUC ya es ~0,70, porque las entradas vienen ordenadas por riesgo.

## 2026-12-01 · Fase 2: motor MLP

- **Hecho:** red neuronal desde cero en JavaScript (`src/nn/`), 11 pruebas automáticas y modelo pre-entrenado.
  Detalle en [02-fase-motor.md](02-fase-motor.md).
- **Decisión:** el número de épocas del modelo pre-entrenado se elige con **validación cruzada de 5 pliegues
  dentro del entrenamiento** (resultado: 24 épocas). La primera versión usaba 200 épocas fijas y sobreajustaba:
  la pérdida de prueba subía desde la época ~30. Elegir la época mirando la prueba habría sido trampa.
- **Decisión:** el umbral de menor costo del modelo también sale de la validación cruzada (0,17).
- **Resultado:** la red JS empata con la regresión logística (AUC 0,808 vs. 0,801; costo 113 vs. 107 con el
  umbral elegido en entrenamiento de cada uno). Se reporta tal cual.
- **Verificado:** gradiente analítico = numérico (error relativo 5,6 × 10⁻⁸); métricas JS = scikit-learn.
- **Decisión:** pruebas con `node --test`, sin dependencias. `package.json` sin librerías por ahora; Vite y D3
  se instalan en la Fase 3.

## 2026-12-01 · Fase 1: datos y línea base (aprobada)

- **Hecho:** notebook `01_datos_y_linea_base.ipynb`, entorno `.venv` y tres JSON en `public/data/`.
  Detalle en [01-fase-datos.md](01-fase-datos.md).
- **Hallazgo:** los textos de categorías de UCI están cruzados en varias variables. Se verificó cliente por
  cliente contra la versión corregida de Grömping (UCI id 573) y se usan los textos corregidos.
- **Cambio de variables:** *Vivienda* y *Cuota como % del ingreso* → *Otros créditos a plazos* y
  *Garantes / codeudores*. Con los textos corregidos, vivienda y cuota tienen relaciones contrarias a la
  intuición. La capacidad predictiva no cambia (AUC en validación cruzada 0,772 en ambos casos).
- **Corrección del plan:** "sin cuenta corriente" es el grupo **más** riesgoso (49 %), no el menos.
- **Resultado:** regresión logística con AUC 0,80 en prueba; costo 107 con el umbral 0,22, frente a 300 de
  "aprobar a todos". `MLPClassifier` de scikit-learn: AUC 0,77.
- **Pedido del usuario:** documentar todo lo planificado y lo hecho → se crea `docs/`.

## 2026-12-01 · Fase 0: planificación (aprobada)

- **Hecho:** plan completo. Detalle en [00-plan.md](00-plan.md).
- **Decisiones principales:** Vite + JS sin framework; D3 para todas las gráficas; MLP 8-6-4-1 con tanh y
  sigmoide; umbral por costos (regla 1/6) en vez de reponderar clases; edad fuera del modelo, usada solo para
  auditar la equidad.
- **Preguntas sin responder → valores por defecto:** nombre NeuroCrédito; costo de revisión 0,2 (editable);
  fórmulas visibles; solo local, sin git. Fecha y duración de la exposición: pendientes.
