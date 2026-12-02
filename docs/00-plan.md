# NeuroCrédito · Plan del proyecto (Fase 0)

> **Estado:** aprobado el 2026-12-01.
> Este documento se mantiene actualizado. Cada cambio respecto a la versión aprobada se marca con
> **🔄 Cambio** y se registra en [BITACORA.md](BITACORA.md).

---

## 1. Resumen

**NeuroCrédito** es una aplicación web que cuenta una historia en 5 pasos:

1. Un banco tiene que decidir a quién le presta.
2. Miramos los datos de 1.000 clientes reales (Statlog German Credit, UCI).
3. Una red neuronal pequeña (perceptrón multicapa, MLP) aprende **en vivo** a estimar la
   **probabilidad de impago** de un cliente.
4. Probamos clientes en un simulador y vemos cómo la información fluye por la red.
5. Convertimos la probabilidad en una **decisión de negocio** (aprobar / revisión manual / rechazar) que
   minimiza el costo esperado.

**Todo lo que se ve es real:** los grosores de las conexiones son los pesos del momento, las curvas salen
del cálculo y las activaciones son las del cliente que pasa por la red.

---

## 2. Decisiones técnicas

| Decisión | Elección | Por qué |
|---|---|---|
| App | Vite + JavaScript con módulos ES, sin framework | Son 6 pantallas; no hace falta React y hay menos conceptos que explicar. |
| Navegación | Una sola página con rutas por `#` (`#/laboratorio`) 🔄 **ahora una página continua con capítulos (`#reto`, `#red`…) y menú que sigue el scroll** | Sin librería de rutas ni servidor especial. 🔄 Pedido del usuario: recorrer el proceso deslizando, sin saltar entre pantallas. |
| Gráficas | D3 v7 para todo (red, curvas, matriz, medidor) | Una sola librería = un solo estilo visual. El código común va en `graficas/comunes.js`. |
| Pruebas del motor | `node --test` (incluido en Node 24) | Sin dependencias extra. |
| Modo exposición | Módulo propio (~150 líneas) 🔄 **eliminado** | El tour debía *hacer* cosas y responder a ←/→. 🔄 El usuario prefirió quitarlo: con la página continua se expone deslizando. |
| Sin internet | Dependencias instaladas con npm (sin CDN) y una versión en un solo archivo HTML | Plan B para el salón de clase. |

### Motor de la red (desde cero en JavaScript)

- **Arquitectura 8 → 6 → 4 → 1 = 87 parámetros**: **76 pesos** (uno por conexión: 8·6 + 6·4 + 4·1) y **11 sesgos** (uno por neurona: 6 + 4 + 1). Cabe en pantalla y se puede contar.
  > **🔄 Corrección (Fase 3):** la primera versión del plan hablaba de "87 conexiones". Las conexiones son 76; los otros 11 parámetros son sesgos.
  Con estos datos una sola capa oculta o la regresión logística rinden casi igual; mantenemos dos capas
  para mostrar la idea de "profundidad". Si la red no le gana a la regresión, también es una conclusión
  válida: *más complejo no siempre es mejor*.
- **Capas ocultas con `tanh`:** salida entre −1 y +1 (se pinta con la misma paleta de los pesos),
  no deja "neuronas muertas" y entrena estable con entradas normalizadas.
- **Salida con sigmoide = probabilidad de impago** (etiqueta 1 = mal pagador).
- **Pérdida:** entropía cruzada binaria. **Optimizador:** descenso de gradiente con mini-lotes de 32,
  sin momentum. Opcional: regularización L2 con un slider.
- **Inicialización:** Xavier/Glorot con generador aleatorio con semilla (mulberry32).
- **Código:** arreglos simples y ciclos `for` visibles. Prioriza claridad sobre velocidad.
- **Dibujo:** se actualiza como máximo una vez por cuadro (`requestAnimationFrame`).

### Desbalance de clases y matriz de costos

No se reponderan clases ni se duplican datos: la red aprende probabilidades honestas y el negocio se
maneja con el **umbral**.

- Aprobar a un cliente con probabilidad de impago *p* cuesta, en promedio, **5·p**.
- Rechazarlo cuesta, en promedio, **1·(1 − p)**.
- Conviene rechazar cuando 5p > 1 − p → **p > 1/6 ≈ 0,17**.

### Honestidad metodológica

- Normalización y codificación calculadas **solo con entrenamiento**.
- Partición 80/20 estratificada hecha una vez en Python y exportada: Python y la web usan los mismos clientes.
- Línea de referencia **"aprobar a todos = 70 %"** en la gráfica de exactitud.
- El umbral de menor costo se elige con entrenamiento y se mide en prueba.
- La curva de prueba en vivo es didáctica; elegir la época mirándola sería hacer trampa, y se dice en pantalla.
- Resultados esperados: exactitud 70–78 %, AUC 0,72–0,80.

### Modelo pre-entrenado

`scripts/preentrenar.mjs` entrena con **el mismo motor JS** y guarda los pesos. El simulador y el panel BI
usan el modelo del laboratorio si existe; si no, el pre-entrenado.

---

## 3. Variables (8 entradas)

> **🔄 Cambio (Fase 1):** se reemplazaron *Vivienda* y *Cuota como % del ingreso* por
> *Otros créditos a plazos* y *Garantes / codeudores*. Motivo: la documentación de UCI tiene los textos
> de varias categorías cruzados (Grömping, 2019). Con los textos corregidos, vivienda y cuota tienen una
> relación con el riesgo contraria a la intuición, difícil de explicar en clase. Detalle en
> [01-fase-datos.md](01-fase-datos.md).

| # | Variable UCI | Nombre en la app | Tipo | Codificación |
|---|---|---|---|---|
| 1 | Attribute1 | Estado de la cuenta corriente | categórica (4) | ordenada por riesgo* |
| 2 | Attribute2 | Duración del crédito (meses) | numérica | z-score |
| 3 | Attribute3 | Historial crediticio | categórica (5) | ordenada por riesgo* |
| 4 | Attribute5 | Monto del crédito (DM) | numérica sesgada | logaritmo → z-score |
| 5 | Attribute6 | Ahorros | categórica (5) | ordenada por riesgo* |
| 6 | Attribute7 | Antigüedad laboral | ordinal (5) | orden natural |
| 7 | Attribute14 | Otros créditos a plazos | categórica (3) | ordenada por riesgo* |
| 8 | Attribute10 | Garantes / codeudores | categórica (3) | ordenada por riesgo* |

\* **Ordenada por riesgo:** con el entrenamiento se calcula el % de malos de cada categoría y se numeran
de la menos a la más riesgosa (0, 1, 2…); luego z-score. Se usa en lugar de *one-hot* para tener una sola
entrada por variable y que el dibujo de la red sea legible.

**Excluidas:** estado civil y sexo, trabajador extranjero (ética); propósito (10 categorías);
vivienda, bienes y cuota (ver cambio arriba).

**Edad:** no es entrada del modelo (característica protegida). Se usa en el panel BI para una
**auditoría de equidad** (aprobación de < 25 años vs. ≥ 25 años), porque la red puede discriminar de forma
indirecta a través de variables relacionadas.

**Moneda:** DM (marcos alemanes) sin conversión. Los créditos son de 1973–1975 y el dataset se publicó en
1994. El simulador muestra también una escala relativa ("mayor que el 80 % de los clientes").

> **🔄 Corrección:** el plan original ponía como ejemplo que "sin cuenta corriente" era el grupo menos
> riesgoso. Eso venía de los textos erróneos de UCI. Con los textos corregidos es el **más** riesgoso (49 %).

---

## 4. Paleta y diseño

| Significado | Color | Dónde |
|---|---|---|
| Peso / activación positiva | Azul `#2166AC` | conexiones, neuronas |
| Peso / activación negativa | Naranja `#C2660A` 🔄 (antes `#E08214`, no llegaba a 3:1 de contraste) | conexiones, neuronas |
| Buen pagador / Aprobar | Verde azulado `#1A9E8A` + ✓ | datos, matriz, medidor, indicadores |
| Mal pagador / Rechazar | Vino `#A6285E` + ✕ | datos, matriz, medidor, indicadores |
| Revisión manual | Gris `#94A3B8` con rayas + ⚠ | zonas de decisión |
| Red neuronal vs. regresión logística | 🔄 Red = tinta `#0F172A` sólida; regresión = gris `#64748B` discontinua ("modelo principal vs. línea base", siempre con leyenda y trazo distinto) | ROC, comparaciones |
| Entrenamiento vs. prueba | Índigo `#4338CA` sólida vs. fucsia `#DB2777` discontinua 🔄 | curvas |
| Pesos que más cambiaron | Halo amarillo `#FACC15` | red (opcional) |

- El color nunca va solo: siempre lo acompaña un ícono, texto o trama.
- 🔄 **Validado en la Fase 3** con un validador de daltonismo (separación ΔE ≥ 15 entre cada par y contraste ≥ 3:1 sobre blanco).
- Tipografía Inter (local), base 18 px, títulos 32 px, números tabulares.
- Tema claro por defecto y botón **A+ "modo proyector"** (+25 %).
- Pantallas objetivo: 1280×720 a 1920×1080.
- Cada gráfica: título, ejes con unidades y una línea **"¿Qué estoy viendo?"**.

---

## 5. Estructura de carpetas

```
mlp-bank/
├── README.md                    ← índice y cómo ejecutar
├── GUION_EXPOSICION.md          ← guion y documento de apoyo 🔄 (adelantado a la Fase 6)
├── docs/                        ← plan, una página por fase y bitácora
├── package.json · vite.config.js · index.html
├── notebooks/
│   ├── requirements.txt
│   └── 01_datos_y_linea_base.ipynb
├── datos_crudos/                ← copias locales de los datasets
├── src/datos/                   ← JSON que consume la web 🔄 (antes public/data/; ver bitácora)
│   ├── clientes.json · preprocesamiento.json · linea_base.json
│   └── modelo_preentrenado.json
├── scripts/preentrenar.mjs · verificar_cifras.py 🔄 · verificar.mjs 🔄
├── src/
│   ├── main.js · estado.js · tema.js · pagina.js 🔄 · fondo.js 🔄 · capitulo.js 🔄
│   ├── nn/        aleatorio.js · mlp.js · metricas.js · preprocesar.js · regresion.js · decision.js 🔄
│   ├── graficas/  comunes.js · red.js · curvas.js · separacion.js · medidor.js · politica.js 🔄 · matriz.js · costo.js 🔄 · roc.js · distribucion.js · rectaz.js 🔄
│   ├── modulos/   inicio.js · datos.js · laboratorio.js · simulador.js · decision.js · cierre.js 🔄 (se quitaron tour.js y exposicion.js)
│   └── estilos/
└── tests/         xor.test.js · gradiente.test.js · metricas.test.js · …
```

---

## 6. Bocetos de pantallas

> **🔄 Cambio (rediseño, pedido del usuario antes de aprobar la Fase 6):** las pantallas de abajo ya no están
> separadas. Ahora son **capítulos de una sola página oscura** que se recorre deslizando: portada · 01 Reto ·
> 02 Datos · 03 La red (laboratorio) · 04 Un cliente (simulador) · 05 Decisión · 06 Comparación · 07 Equidad ·
> 08 Conclusiones. Se quitaron el modo exposición y la pantalla Exposición. Detalle en
> [06-rediseno-pagina-unica.md](06-rediseno-pagina-unica.md).

**Barra superior común:**
`◆ NeuroCrédito │ Inicio · Datos · Laboratorio · Simulador · Decisión · Exposición 🔄 │ [▶ Modo exposición] [A+]`
🔄 ahora: `●●● NeuroCrédito │ Reto · Datos · La red · Un cliente · Decisión · Comparación · Equidad · Conclusiones │ [A+]`
y una barra de progreso de lectura debajo.

**1. Inicio:** título "¿A quién le presta el banco?", tres tarjetas (1.000 clientes · 30 % no pagaron ·
un error cuesta 5×), la matriz de costos dibujada y el flujo Datos → Red → Probabilidad → Decisión.

**2. Los datos:** lista de las 8 variables a la izquierda; a la derecha, la distribución de la variable
elegida (buenos vs. malos, con referencia del 30 %); explicador de normalización con slider
(valor original → z) y una tabla de 5 clientes original vs. normalizado.

**3. Laboratorio (módulo estrella):**
```
[▶ Entrenar] [⏸] [⏭ 1 época] [↺]  Velocidad  Tasa de aprendizaje  Épocas  Semilla   ÉPOCA n
┌──────────── Red dibujada (D3) ───────────┬── Pérdida (entren. ─ / prueba ┄) ──┐
│ 8 entradas con nombre → 6 → 4 → P(impago) │── Exactitud (+ línea 70 %) ────────│
│ grosor = |peso| · azul + · naranja −      │── Separación de 200 clientes ──────│
└───────────────────────────────────────────┴────────────────────────────────────┘
¿Qué estoy viendo?  + tooltips en conexiones y neuronas
```
Cada conexión tiene una línea gris fija debajo ("la conexión siempre existe") y encima la línea de color
cuyo grosor/color es el peso. Opción para resaltar los pesos que más cambiaron.

**4. Simulador:** controles por variable a la izquierda; red con pulsos que avanzan capa por capa
(intensidad = aporte real peso × valor); medidor de probabilidad con zona de decisión y comparación
con la regresión logística; botones "buen pagador real", "mal pagador real" y "al azar de prueba".
Clic en una neurona → su cálculo z = Σw·x + b, a = tanh(z).

**5. Panel de decisión BI:** barra de umbrales (aprobar / revisión / rechazar) con botones "regla 1/6"
y "umbral de menor costo"; costo de revisión editable (supuesto: 0,2); indicadores (% aprobados, mora
esperada, costo total, % en revisión); matriz real × decisión (2×3) con clic para ver los clientes;
curva costo vs. umbral; ROC y tabla red vs. regresión; auditoría de equidad por edad.

> **🔄 Cambio (Fase 5):** se agregó la **capacidad de revisión** (por defecto 20 % de las solicitudes). Si la
> revisión manual cuesta 0,2 y el analista acierta, lo "óptimo" sería mandar a revisión a todos (100 %), algo
> que ningún banco puede hacer. Detalle en [05-fase-decision.md](05-fase-decision.md).

**6. Modo exposición:** tarjeta grande encima de la app con el elemento resaltado, ~12 pasos, teclas ←/→/Esc.

> **🔄 Cambio (Fase 6):** quedaron **17 pasos** (uno por idea, para no recargar ninguna tarjeta). También funcionan
> Av Pág / Re Pág, las teclas que envían los presentadores inalámbricos. Las distribuciones de la pantalla
> Datos se calculan solo con los 800 clientes de entrenamiento. Detalle en
> [06-fase-inicio-datos-tour.md](06-fase-inicio-datos-tour.md).
>
> **🔄 Cambio (pedido del usuario, antes de aprobar la Fase 6):** el recorrido pasa a **21 pasos repartidos entre
> los tres integrantes** (Kevin Erazo 1–8, Dayan Gómez 9–14, Sebastián Maigual 15–21); cada tarjeta dice quién
> presenta y avisa el cambio de turno. Se agrega la pantalla **Exposición** (equipo, proceso por fases,
> verificación en vivo, preguntas difíciles, lista para el día), el script `npm run verificar` (62 cifras
> recalculadas en Python) y el **GUION_EXPOSICION.md**, que el plan dejaba para la Fase 7.
>
> **🔄 Cambio (rediseño):** el usuario pidió **quitar el modo exposición y la pantalla Exposición** para no perderse
> cambiando de un lado a otro. Se expone deslizando la página; el guion ahora va por capítulos (Kevin: portada, 01,
> 02 · Dayan: 03, 04 · Sebastián: 05 a 08). `npm run verificar` y el guion se mantienen.

---

## 7. Fases

| Fase | Entregables | Terminada cuando… | Estado |
|---|---|---|---|
| 1. Datos | Notebook, JSON, línea base | Corre sin errores, partición 80/20 estratificada, JSON validados | ✅ [ver](01-fase-datos.md) |
| 2. Motor MLP | `aleatorio.js`, `mlp.js`, `metricas.js`, pruebas, modelo pre-entrenado | XOR aprende, gradiente verificado (< 1e-6), determinista, AUC igual a scikit-learn | ✅ [ver](02-fase-motor.md) |
| 3. Laboratorio | Vite, tema, red animada, controles, curvas, separación, tooltips | Controles correctos, dibujo = pesos reales, fluido | ✅ [ver](03-fase-laboratorio.md) |
| 4. Simulador | Controles, forward animado, medidor, ejemplos | Probabilidad = motor; cálculo de neurona visible | ✅ [ver](04-fase-simulador.md) |
| 5. Decisión BI | Umbrales, matriz 2×3, métricas, costo, ROC, indicadores, equidad | Métricas = scikit-learn; umbral elegido en entrenamiento | ✅ [ver](05-fase-decision.md) |
| 6. Inicio, Datos, Tour, pulido | Pantallas restantes, tour, modo proyector 🔄 + pantalla Exposición, reparto en 3 partes, guion y verificación de cifras 🔄 → **página única con tema oscuro, fondo animado y capítulos; sin tour ni pantalla Exposición** | 🔄 Página sin errores, menú y progreso siguen el scroll, nada se desborda a 1280×720, paleta oscura validada | ✅ [ver](06-fase-inicio-datos-tour.md) · [rediseño](06-rediseno-pagina-unica.md) |
| 7. Cierre | README, build en un solo archivo (🔄 el guion se adelantó a la Fase 6; aquí solo se revisa) | Funciona en máquina limpia y sin internet | ✅ [ver](07-fase-cierre.md) |

---

## 8. Riesgos

| Riesgo | Mitigación |
|---|---|
| Errores en la documentación de UCI | **Confirmado en la Fase 1.** Se usan los textos corregidos de Grömping (2019), verificados cliente por cliente. |
| Exactitud engañosa por el desbalance | Línea "aprobar a todos = 70 %", recall de malos y costo como métricas principales. |
| Sobreajuste (800 ejemplos) | Curvas visibles, L2 opcional, aviso sobre elegir la época con prueba. |
| Resultados JS ≠ scikit-learn | Esperable; se compara el orden de magnitud. |
| Falla en vivo o sin internet | Modelo pre-entrenado, todo local, build en un solo archivo. |
| Visibilidad en el proyector | Tema claro, fuentes grandes, botón A+, color + ícono. |
| Fuga de información | Estadísticas solo de entrenamiento, verificado en el notebook. |
| Discriminación indirecta | Auditoría de equidad por edad. |
| El proyecto crece demasiado | Prioridad: laboratorio → simulador → BI; lo opcional se deja. |

---

## 9. Preguntas abiertas y valores por defecto

El plan se aprobó sin responder estas preguntas; se tomaron los valores propuestos (se pueden cambiar):

| Pregunta | Valor por defecto |
|---|---|
| Nombre | NeuroCrédito |
| Fecha y duración de la exposición | *Pendiente*. 🔄 Expositores: Kevin Erazo, Dayan Gómez y Sebastián Maigual. El guion supone ≈ 16 min + 5 de preguntas y explica cómo recortar a 10 min o alargar a 20 |
| Edad | Fuera de las entradas; solo auditoría de equidad |
| Codificación | Ordenada por riesgo, una entrada por variable |
| Fórmulas en pantalla | Sí (en tooltips y al hacer clic en una neurona) |
| Costo de revisión manual | 0,2 unidades por caso, editable. 🔄 Más una capacidad de revisión del 20 %, editable |
| Publicación y git | Solo local, sin repositorio por ahora |
