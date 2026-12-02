# Fase 6 · Inicio, Datos, Exposición, modo exposición y pulido

> **Estado:** ✅ aprobada el 2026-12-02 (con el rediseño a página única).
> **Archivos principales:** [inicio.js](../src/modulos/inicio.js), [datos.js](../src/modulos/datos.js)
>
> **🔄 Rediseño posterior (pedido del usuario):** la aplicación pasó a ser **una sola página** que se recorre
> deslizando, con tema oscuro. **Se eliminaron el modo exposición (`tour.js`), la pantalla Exposición
> (`exposicion.js`) y `equipo.js`.** Lo que este documento dice de ellos y de las rutas `#/...` queda como historia.
> Lo vigente está en [06-rediseno-pagina-unica.md](06-rediseno-pagina-unica.md). El contenido de Inicio y Datos
> descrito aquí sigue, ahora como portada y capítulos 01 y 02.

## Qué se hizo

| Archivo | Qué contiene |
|---|---|
| `src/modulos/inicio.js` | Pantalla de inicio: la pregunta de negocio, tres cifras, la matriz de costos, la regla 1/6 y el recorrido. |
| `src/modulos/datos.js` | Pantalla de datos: las 8 variables, su tasa de impago, el explicador de la normalización, 5 clientes reales y lo que se dejó fuera. |
| `src/graficas/distribucion.js` | Gráfica de clientes y % de impago por grupo (HTML, para que los nombres largos se acomoden). |
| `src/graficas/rectaz.js` | Recta del z-score con la distribución de los 800 clientes de entrenamiento. |
| `src/modulos/tour.js` | Modo exposición: 17 pasos con foco, tarjeta y acciones automáticas (🔄 luego 21, con presentador: ver la ampliación). |
| `src/estilos/paginas.css` | Estilos de inicio, datos y modo exposición. |
| `index.html`, `src/main.js` | Botón **▶ Modo exposición** en la barra; las 5 rutas reales; la app abre en **Inicio**. |
| `src/modulos/laboratorio.js` | Etiqueta "Paso 3 · Módulo estrella", para numerar igual que las demás pantallas. |

Ya no quedan pantallas "pendientes": la navegación tiene las 5 pantallas reales.

## Inicio

```
INTELIGENCIA DE NEGOCIOS · INSTITUCIÓN UNIVERSITARIA DEL PUTUMAYO
¿A quién le presta el banco?
[▶ Iniciar exposición] [Explorar por mi cuenta →]
[ 1.000 créditos reales ] [ 30 % no pagó  ▦▦▦ 100 cuadritos ] [ 5 × un error cuesta más ]
[ La matriz de costos 2×2 ]   [ De la probabilidad a la decisión: 5p vs. 1 − p → p > 1/6 ]
[ El recorrido: 2 Datos → 3 La red aprende → 4 Un cliente → 5 La decisión ]
```

- Las cifras se calculan con los datos, no están escritas a mano.
- **100 cuadritos:** cada uno es el 1 % de los clientes (70 verde azulado, 30 vino), para que el desbalance se vea.
- La regla 1/6 se deriva en pantalla: aprobar cuesta 5·p, rechazar cuesta 1·(1 − p).

## Datos

| Parte | Qué muestra |
|---|---|
| Lista de variables | Las 8 variables. Una barrita muestra el impago del grupo menos y del más riesgoso (escala de 0 % a 70 %, con una marca en el promedio). Cuanto más larga, más útil es la variable para la red. |
| ¿Quiénes no pagaron? | Por categoría (o por rangos en duración y monto): cuántos clientes hay, apilados en pagó / no pagó, y qué % no pagó, con la línea del promedio (30 %). Las categorías llevan el **código que recibe la red** (0, 1, 2…), así se ve qué significa "ordenada por riesgo". |
| ¿Cómo entra este dato a la red? | Un control (slider o lista) y 4 pasos: **dato → número** (log para el monto, código para las categorías) **→ z-score → entra a la red**, con la cuenta hecha. Debajo, la recta del z con los 800 clientes de entrenamiento y la marca del valor elegido. |
| 5 clientes reales | Para 5 clientes de prueba: el dato como lo leemos y el número que recibe la red. |
| Lo que dejamos fuera | Sexo y estado civil, trabajador extranjero, edad, propósito, vivienda, bienes y cuota, cada uno con su motivo, y la nota sobre las etiquetas corregidas (Grömping, 2019). |

> **🔄 Decisión:** las distribuciones usan solo los **800 clientes de entrenamiento**, igual que la
> codificación. La prueba se guarda para el final, también al explorar.

## Modo exposición

Se activa con **▶ Modo exposición** (barra superior) o **▶ Iniciar exposición** (inicio). El elemento del paso
queda iluminado con un borde amarillo y el resto se oscurece. Una tarjeta explica el paso y se ubica donde no
tape el elemento (abajo, arriba, a la derecha o a la izquierda). Si el elemento ocupa casi toda la pantalla,
se superponen un poco.

| Tecla | Acción |
|---|---|
| → o Av Pág | siguiente (los presentadores inalámbricos envían Av Pág / Re Pág) |
| ← o Re Pág | anterior |
| Esc | salir |

Mientras el recorrido está activo, las flechas no llegan al laboratorio (donde → entrena una época).

> 🔄 Esta es la versión original de 17 pasos. La actual, de 21 pasos con presentador, está en
> [Ampliación: exposición en tres partes](#ampliación-exposición-en-tres-partes).

| # | Pantalla | Paso | Acción automática |
|---|---|---|---|
| 1 | Inicio | ¿A quién le presta el banco? | — |
| 2 | Inicio | Tres cifras para empezar | — |
| 3 | Inicio | La regla del 1/6 | — |
| 4 | Datos | Los datos hablan | elige «Estado de la cuenta corriente» |
| 5 | Datos | De dato a número | — |
| 6 | Laboratorio | La red neuronal | (el texto cambia si la red ya entrenó) |
| 7 | Laboratorio | ¡A entrenar! | pulsa **▶ Entrenar** |
| 8 | Laboratorio | ¿Está aprendiendo? (sobreajuste) | — |
| 9 | Laboratorio | ¿Separa a buenos y malos? | — |
| 10 | Simulador | Un cliente recorre la red | carga un mal pagador real de prueba que la red detecta (p > 60 %) |
| 11 | Simulador | De la probabilidad a la decisión | — |
| 12 | Decisión | La política de crédito | — |
| 13 | Decisión | ¿Cuánto le ahorra al banco? | el texto calcula en el momento el costo y la mora con la red y los umbrales en uso |
| 14 | Decisión | Dónde se equivoca | — |
| 15 | Decisión | ¿Valió la pena la red neuronal? | — |
| 16 | Decisión | ¿Es justa la política? | — |
| 17 | — | Conclusiones (5 ideas) | — |

**Consejo para la exposición:** en el paso 7 la red entrena a 10 épocas/s. Hay que esperar unos 20 s en los
pasos 7–9 para llegar a 200 épocas y ver el sobreajuste. Si se avanza antes, el entrenamiento se pausa y el
simulador y el panel usan la red tal como quedó.

## Pulido

- La app abre en **Inicio**.
- Todas las pantallas llevan su número de paso (2 Datos, 3 Laboratorio, 4 Simulador, 5 Decisión).
- En pantallas angostas (< 760 px) la barra superior deja de estar fija, para no ocupar media pantalla.
- Correcciones de desbordes pequeños: los cuadritos de inicio y la barra de decisiones por edad.
- **Paleta:** esta fase no agrega colores. Usa los ya validados (bueno/malo, revisión, tinta y el amarillo de
  resalte para el foco del recorrido).

## Verificaciones realizadas

| Verificación | Resultado |
|---|---|
| Desbordes | Ningún elemento se sale de la pantalla en las 5 pantallas a **1280 y 1920 px**, con y sin modo proyector, ni a 460 px (celular). |
| Datos = notebook | Códigos y z en pantalla = los de `clientes.json` (p. ej. cuenta "≥ 200 DM…" → código 0 → z = −1,13). Tasas: sin cuenta corriente 48 %, saldo ≥ 200 DM 12 %. |
| Recorrido | Los 17 pasos navegan a la pantalla correcta, encuentran su elemento y ejecutan su acción (el entrenamiento arranca en el paso 7). ← vuelve, Esc sale y el botón vuelve a "▶ Modo exposición". |
| Tarjeta vs. foco | A 1280×800 la tarjeta no tapa el elemento en 12 de los 16 pasos con elemento. Se superponen en 4: normalización, red del simulador, política y equidad. Las tres primeras son tarjetas más altas que la pantalla; equidad está al final de la página y no se puede subir más. |
| Consola | Sin errores propios de la app. |
| Pruebas | `npm test`: 21/21. |
| Compilación | `npm run build` funciona (JS de 92 KB comprimido). |

**Límite de esta verificación:** el panel de vista previa estaba muy angosto (460 px) y no se redibujaba, así
que no se pudieron tomar capturas de pantalla completas. Se verificó midiendo la página con código: tamaños,
desbordes y textos. La revisión visual queda para la aprobación.

## Cambios respecto al plan

- 🔄 **17 pasos** en el recorrido, en lugar de ~12.
- 🔄 **Av Pág / Re Pág** además de las flechas.
- 🔄 **Distribuciones solo con entrenamiento.**
- 🔄 **Archivos nuevos:** `distribucion.js` y `rectaz.js` (el plan decía `distribuciones.js`); estilos en `paginas.css`.

## Ampliación: exposición en tres partes

Pedido antes de aprobar la fase: un documento de apoyo, un módulo que muestre cómo se hizo el proyecto, el reparto
entre los tres integrantes y una nueva verificación de las cifras.

| Archivo | Qué contiene |
|---|---|
| `src/equipo.js` | Integrantes, parte, minutos, pantallas, fases e ideas clave de cada uno. Único lugar con los nombres. |
| `src/modulos/exposicion.js` | Pantalla **Exposición** (`#/exposicion`, último ítem del menú). |
| `src/modulos/tour.js` | 21 pasos, cada uno con `presenta`. Tarjeta con presentador y aviso de cambio de turno. Exporta `rangoDe(id)`. |
| `scripts/verificar_cifras.py`, `scripts/verificar.mjs` | `npm run verificar`: 62 cifras recalculadas en Python. |
| `GUION_EXPOSICION.md` | Documento de apoyo y guion. |

### Pantalla Exposición

| Parte | Qué muestra |
|---|---|
| Encabezado | "Cómo construimos NeuroCrédito" y **▶ Iniciar exposición completa**. |
| `#x-equipo` | Una columna por integrante: parte, minutos, pasos del recorrido, pantallas, fases, ideas clave y **▶ Ensayar mi parte**, que abre el recorrido en su primer paso. |
| `#x-proceso` | Línea de tiempo de las fases 0–7: qué hicimos, decisión clave, resultado, quién lo presenta y enlace a la pantalla. |
| `#x-verificacion` | El navegador recalcula 9 cifras clave (re-evalúa la red pre-entrenada) y las compara con las de Python: ✓ o ✕. |
| Herramientas · Lista para el día | La lista tiene casillas que se recuerdan en este navegador (`localStorage`, con `try/catch`). |
| `#x-preguntas` | 10 preguntas difíciles, desplegables, con quién responde cada una. |

### Reparto y recorrido de 21 pasos

| Pasos | Presenta | Pantallas | Pasos nuevos |
|---|---|---|---|
| 1–8 | **Kevin Erazo** · el problema y los datos | Exposición, Inicio, Datos | 1 Quiénes somos · 5 Cómo lo construimos · 8 Lo que dejamos fuera |
| 9–14 | **Dayan Gómez** · la red aprende | Laboratorio, Simulador | — |
| 15–21 | **Sebastián Maigual** · decisión y cierre | Decisión, Exposición, Inicio | 20 ¿Cómo sabemos que las cifras son correctas? |

- La tarjeta muestra **"KE Kevin Erazo · parte 1 de 3 · paso 3 de 21"**.
- En los pasos 9 y 15 aparece un aviso amarillo: **🎤 Cambio de turno: ahora presenta…**
- El paso 15 pone el panel en la **red pre-entrenada**. El paso 16 calcula su texto con la red que muestra el panel.

### Verificación de esta ampliación

| Verificación | Resultado |
|---|---|
| `npm run verificar` | 62/62. Corrigió un dato viejo: sin límite de capacidad se revisa al 100 %, no al 92 %. |
| Verificación en vivo | 9/9 ✓ (1.000/300, 800/200, red = archivo, AUC 0,808 y 0,801, costos 167/108, umbrales 12 %/25 %, 57/48/95, 76,6/300). |
| Recorrido | 21 pasos en orden; presentador correcto en cada uno; cambio de turno en 9 y 15; paso 16 = "costo 76,6 … 7 %" con el panel en pre-entrenada. |
| Ensayar mi parte | Kevin → paso 1, Dayan → paso 9, Sebastián → paso 15. |
| Tarjeta vs. foco | 1280×800: libre en 15 de 20 pasos con elemento; en los otros 5 tapa ≤ 15 % del elemento. 1920×1080: solo el paso 5 (3 %). |
| Desbordes | Ninguno en las 6 pantallas a 1920×1080 (con y sin A+) ni en Exposición a 1280×800 con A+. A 375 px la tabla de verificación se desplaza dentro de su tarjeta; la página no se desplaza a los lados. |
| Pruebas y compilación | `npm test` 21/21; `npm run build` correcto (JS de 99 KB comprimido). |

## Cómo probarlo

```powershell
npm run dev
```

1. Abre <http://localhost:5173>: debe abrir en **Inicio**.
2. En **Datos**, recorre las variables y mueve el slider del monto: mira el paso del logaritmo y la marca en la recta.
3. Pulsa **▶ Modo exposición** y recorre los 21 pasos con → (y alguno hacia atrás con ←). Prueba también con el modo
   proyector (A+).
4. Prueba **Esc** a mitad del recorrido.
5. Abre **Exposición** (menú): revisa que la verificación en vivo muestre 9 ✓ y prueba **▶ Ensayar mi parte** de cada integrante.
6. Ejecuta `npm run verificar`: debe terminar con "62 de 62 cifras verificadas".
7. Lee [GUION_EXPOSICION.md](../GUION_EXPOSICION.md).

## Qué debes entender para explicarlo

1. **El desbalance:** 30 de cada 100 no pagaron. Por eso "aprobar a todos" ya acierta el 70 %.
2. **Ordenar por riesgo:** cada categoría recibe un número según cuánto impago tuvo en entrenamiento. Así una
   sola entrada por variable basta para que la red entienda "más riesgo = número más alto".
3. **El z-score:** pone todas las variables en la misma escala (0 = promedio, ±1 = una desviación). Sin él, el
   monto (miles) dominaría a la duración (decenas).
4. **El logaritmo del monto:** hay pocos créditos enormes; el logaritmo los acerca al resto.
5. **Lo que se dejó fuera también es una decisión:** sexo, estado civil y nacionalidad no se usan por ética. La
   edad solo se usa para auditar.
