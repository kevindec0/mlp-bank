# Fase 5 · Panel de decisión BI

> **Estado:** ✅ terminada y aprobada (2026-12-02).
> **Archivo principal:** [src/modulos/decision.js](../src/modulos/decision.js)

## Qué se hizo

| Archivo | Qué contiene |
|---|---|
| `src/nn/decision.js` | Cálculos de la política (sin dibujo, se prueban en Node): `evaluarPolitica` (matriz 2×3, costo e indicadores), `mejorPolitica` (umbrales de menor costo con límite de capacidad), `curvaCosto`, `curvaRoc` y `areaRoc`. |
| `src/graficas/politica.js` | Los 200 clientes de prueba sobre las tres zonas de decisión, con dos manijas arrastrables. |
| `src/graficas/matriz.js` | Matriz real × decisión (2×3) hecha con botones HTML: se puede hacer clic y usar con teclado. |
| `src/graficas/costo.js` | Costo por cada 100 clientes según el umbral, para entrenamiento y prueba. |
| `src/graficas/roc.js` | Curva ROC de la red y de la regresión logística, con el punto del umbral de rechazo actual. |
| `src/modulos/decision.js` | La pantalla completa (6 tarjetas + indicadores). |
| `src/estilos/decision.css` | Estilos del panel, también para el modo proyector. |
| `src/estado.js` | Ampliado: la política (`costoRevision`, `capacidad`), los umbrales iniciales calculados con entrenamiento y el cliente que el panel le pasa al simulador. |
| `scripts/preentrenar.mjs` | Guarda además las predicciones de validación cruzada de los 800 clientes de entrenamiento. |
| `tests/decision.test.js` | 6 pruebas nuevas (21 en total). |

## La pantalla

```
[Paso 5 · Panel de decisión]                                        [Modelo que decide ▾]
┌─ 1 · Elige la política de crédito ─────────────────────────┬─ Aprobar si p < 12 % ───┐
│  ✓ 57        ⚠ 48        ✕ Rechazar · 95                    │  Rechazar si p ≥ 25 %   │
│  [✓ < 12%] [✕ ≥ 25%]  ← manijas arrastrables                │  [Regla 1/6] [Menor costo]
│  ✓ Pagó    · ·· · ·:·|////|·  ·   ·  ·                       │  Costo de una revisión  │
│  ✕ No pagó   ·  · ·  |////|· ·  ·· · ·                       │  Capacidad de revisión  │
└─────────────────────────────────────────────────────────────┴─────────────────────────┘
[✓ Aprobados] [⚠ En revisión] [✕ Rechazados] [Mora de aprobados] [Costo total]
┌─ 2 · Matriz real × decisión (clic → clientes) ┬─ 3 · Métricas en palabras simples ─┐
├─ 4 · ¿Dónde poner el umbral? (costo)          ├─ 5 · Red vs. regresión (ROC+tabla) ┤
└─ 6 · Auditoría de equidad por edad (todo el ancho) ───────────────────────────────┘
```

### 1. La política: tres decisiones con dos umbrales

| Zona | Regla | Quién decide |
|---|---|---|
| ✓ Aprobar | p < umbral de aprobación | la red, sola |
| ⚠ Revisión manual | entre los dos umbrales | un analista |
| ✕ Rechazar | p ≥ umbral de rechazo | la red, sola |

Los umbrales se mueven de tres formas: **arrastrando las manijas**, con los dos **sliders** o con los botones:

- **Regla 1/6:** la teoría de costos. Conviene rechazar cuando 5·p > 1 − p, es decir, p > 1/6 ≈ 17 %. No hay revisión.
- **Menor costo:** busca los dos umbrales (en pasos de 1 %) que dan el menor costo **en los 800 clientes de
  entrenamiento**, sin pasarse de la capacidad de revisión. Si cambian el costo de revisión, la capacidad o el
  modelo, se recalculan solos.

Los umbrales se guardan en `estado.js`: **el simulador usa los mismos**.

### Los costos y los supuestos del negocio

| Situación | Costo por cliente |
|---|---|
| Aprobar a quien no paga | **5** |
| Rechazar a quien sí paga | **1** |
| Mandar a revisión manual | **0,2** (editable) |
| Acertar | 0 |

**Supuesto explícito (y optimista):** el analista decide bien. Por eso la revisión solo cuesta su tiempo.

> **🔄 Cambio respecto al plan: capacidad de revisión.** Con revisión a 0,2 y un analista que acierta, lo
> "óptimo" en entrenamiento es mandar a revisión al **100 %** de los clientes (umbrales 4 % y 83 %). Es
> matemáticamente correcto, pero ningún banco tiene tantos analistas. Por eso se agregó un límite:
> **capacidad de revisión** = 0 %, 10 %, **20 % (por defecto)** o 30 % de las solicitudes.

### Indicadores (200 clientes de prueba)

| Indicador | Qué responde |
|---|---|
| ✓ Aprobados | % de solicitudes aprobadas sin intervención humana |
| ⚠ En revisión | % que pasa a un analista; avisa si supera la capacidad |
| ✕ Rechazados | % rechazado automáticamente |
| Mora de aprobados | de los aprobados, % que no pagó (aprobando a todos sería 30 %) |
| Costo total | suma de costos, comparada con "aprobar a todos" (300) |

### 2. Matriz real × decisión

Filas: lo que pasó (pagó / no pagó). Columnas: lo que decidió la política. Cada celda muestra cuántos
clientes hay y cuánto cuestan (por ejemplo "5 × 4 = 20"). Colores con texto: **acierto** (verde azulado claro),
**error grave** (vino sólido, malo aprobado), **error leve** (vino claro, bueno rechazado) y **lo decide un
analista** (rayas). Debajo va el desglose del costo total.

**Clic en una celda** → lista de sus clientes ordenada por probabilidad → **clic en un cliente** → se abre en
el simulador con el mismo modelo.

### 3. Métricas en palabras simples

| Métrica | Nombre técnico | Cómo se dice en la app |
|---|---|---|
| Malos detenidos | recall de malos | "De cada 100 clientes que no pagaron, la política detiene a N (los rechaza o los manda a revisión)." |
| Precisión de los rechazos | precisión | "De cada 100 rechazados, N realmente no iban a pagar." |
| Exactitud | de las decisiones automáticas | "De cada 100 decisiones que la red toma sola, N son correctas." + aviso: aprobar a todos ya acierta el 70 %. |
| AUC | área bajo la curva ROC | "Si tomo al azar un malo y un bueno, la red le da más riesgo al malo el N % de las veces." |

Cada una muestra también su fórmula. Sin zona de revisión, las tres primeras son exactamente las métricas
clásicas (verificado contra `metricas.js`, que a su vez coincide con scikit-learn).

### 4. ¿Dónde poner el umbral?

Curva de costo por cada 100 clientes para un solo umbral, en entrenamiento (índigo, sólida) y prueba (fucsia,
discontinua). Se marca el **mínimo de entrenamiento** (el umbral elegido), la **regla 1/6**, el costo de
**aprobar a todos** y el costo de **tu política con revisión**. Mensaje: el umbral se *elige* en entrenamiento
y se *mide* en prueba.

### 5. Red neuronal vs. regresión logística

Curva ROC de los dos modelos más una tabla: AUC, costo y % de aprobados con la política actual, costo de cada
uno con su propio umbral de entrenamiento y número de parámetros. Un veredicto automático lo dice claro: si la
diferencia de AUC es menor a 0,03, **empatan**.

🔄 **Colores:** red = tinta `#0F172A` sólida; regresión = gris `#64748B` discontinua. Es el patrón "modelo
principal vs. línea base". Siempre van con leyenda y trazo distinto, así que no dependen solo del color. Se
probaron 5 pares de colores con el validador de daltonismo: con los 6 colores que ya usa la app, ningún par
nuevo pasaba la separación mínima contra todos.

### 6. Auditoría de equidad por edad

La edad **no es entrada** de la red; se usa solo para auditar. Se compara cada grupo (< 25 años y ≥ 25 años):

- barra 100 % con aprobar / revisión / rechazar;
- % que realmente no pagó;
- **% de buenos pagadores rechazados** (igualdad de oportunidades);
- **regla de los 4/5**: la tasa de aprobación de los jóvenes dividida por la de los mayores. Menos de 0,8 es
  señal de posible trato desigual.

Se puede ver con los 200 clientes de prueba o con los 1.000. La app avisa de los límites de cada opción:
con prueba hay pocos jóvenes, y con los 1.000 se incluyen clientes que la red ya vio.

## Resultados (red pre-entrenada, 200 clientes de prueba)

| Política | Umbrales | Aprobados | Revisión | Rechazados | Mora de aprobados | Costo |
|---|---|---|---|---|---|---|
| Aprobar a todos | — | 100 % | 0 % | 0 % | 30 % | 300 |
| Regla 1/6 | 17 % | 40 % | 0 % | 60 % | 10 % | 108 |
| Menor costo, sin revisión | 17 % | 40,5 % | 0 % | 59,5 % | 11,1 % | 113 |
| Menor costo, capacidad 10 % | 17 % / 24 % | 40,5 % | 10,5 % | 49 % | 11,1 % | 99,2 |
| **Menor costo, capacidad 20 % (por defecto)** | **12 % / 25 %** | **28,5 %** | **24 %** | **47,5 %** | **7 %** | **76,6** |
| Menor costo, capacidad 30 % | 11 % / 31 % | 26,5 % | 34,5 % | 39 % | 5,7 % | 61,8 |

Lectura honesta:

- **El modelo baja el costo de 300 a ~110**, y la revisión manual lo baja más. Pero ese ahorro depende del
  supuesto optimista de que el analista acierta siempre.
- Con capacidad del 20 %, en entrenamiento se revisa el 19,5 %, pero en prueba sale el **24 %**. El panel lo
  marca con "⚠ supera la capacidad". Es la diferencia normal entre entrenamiento y prueba, y se muestra tal cual.
- **Red vs. regresión:** AUC 0,808 vs. 0,801; con la política por defecto, costo 76,6 vs. 74,8. **Empate.**
- **Equidad (prueba):** a los jóvenes se les aprueba automáticamente 0,67 veces lo que a los mayores
  (21 % vs. 30 %): **menos de 0,8**. Rechazo de buenos pagadores: 40 % vs. 33 %. Los jóvenes sí tuvieron más
  impago (49 % vs. 25 %). Con los 1.000 clientes la razón es 0,58 y el rechazo de buenos, 48 % vs. 29 %. Es una
  conclusión real para discutir en clase: la red no ve la edad, pero la "aprende" por otras variables.

## Verificaciones realizadas

| Verificación | Resultado |
|---|---|
| Sin revisión = métricas clásicas | Para 4 umbrales y los dos modelos: costo, exactitud, recall, precisión y matriz idénticos a `metricas.js` (que coincide con scikit-learn). |
| Capacidad 0 = Fase 2 | `mejorPolitica` con capacidad 0 da 0,17, el mismo umbral de la Fase 2. |
| Capacidad respetada | En entrenamiento nunca se pasa del límite y nunca cuesta más que un solo umbral. |
| ROC | El área por trapecios = AUC por rangos (también con empates). |
| Pantalla = Node | Regla 1/6 → 108; menor costo sin revisión → 113; capacidad 20 % → 76,6; capacidad 30 % → 61,8. Lo mismo que el cálculo en Node. |
| Interacción | Manijas (arrastre real con el mouse), sliders, botones, costo de revisión, capacidad, clic en celda → lista → simulador (el simulador muestra el mismo 26 % del cliente #657). |
| Red del laboratorio | Tras 40 épocas en el laboratorio, el panel la usa por defecto y recalcula los umbrales con sus predicciones de entrenamiento. |
| Proyector | A 1280×720 con modo proyector no hay desbordamiento horizontal. La gráfica de la política pasa a todo el ancho y los controles bajan. |
| Consola | Sin errores. |
| Pruebas | `npm test`: 21/21. |
| Compilación | `npm run build` funciona (JS de 82 KB comprimido; creció por las predicciones de validación cruzada). |

## Cambios respecto al plan

- 🔄 **Capacidad de revisión** (ver arriba).
- 🔄 **Colores red vs. regresión:** tinta sólida vs. gris discontinua.
- 🔄 **Métricas con revisión:** la exactitud se calcula sobre las decisiones automáticas, y "malos detenidos"
  cuenta como detenidos a los malos rechazados y a los que van a revisión.
- 🔄 **Umbrales iniciales:** se reemplazaron los provisionales de la Fase 4 (15 % / 40 %) por los de menor costo
  en entrenamiento (12 % / 25 %).
- 🔄 **Archivos nuevos no previstos:** `src/nn/decision.js`, `src/graficas/politica.js` y `src/graficas/costo.js`.
- Se agregó la **regla de los 4/5** a la auditoría de equidad.

## Cómo probarlo

```powershell
npm run dev
```

Abre <http://localhost:5173/#/decision>. Sugerencia de recorrido:

1. Mira los indicadores con la política por defecto y compáralos con "aprobar a todos" (costo 300).
2. Pulsa **Regla 1/6**: desaparece la revisión. Luego pulsa **Menor costo** y cambia la capacidad de revisión.
3. **Arrastra la manija de rechazo** hacia la derecha y mira cómo cambian la matriz y el costo.
4. Haz clic en la celda **error grave** (no pagó y se aprobó) y abre uno de esos clientes en el simulador.
5. En la curva de costo, pasa el mouse para leer el costo de cada umbral.
6. En la auditoría de equidad, cambia entre **Prueba** y **Todos**.
7. Entrena en el laboratorio y vuelve: el panel usa la red del laboratorio.

## Qué debes entender para explicarlo

1. **La red da una probabilidad; el banco toma una decisión.** El umbral convierte una en la otra, y depende
   de los costos del negocio, no de la red.
2. **¿Por qué 1/6 y no 50 %?** Aprobar a un mal pagador cuesta 5 veces más que rechazar a uno bueno. Con 50 %
   el costo sería ~167; con 1/6, 108.
3. **La revisión manual es una zona gris.** Los casos dudosos van a una persona. Ahorra mucho, pero cuesta
   tiempo y los analistas son pocos (capacidad).
4. **Elegir en entrenamiento, medir en prueba.** Si eligiéramos el umbral mirando la prueba, los resultados
   saldrían inflados.
5. **La exactitud engaña:** con la política por defecto es 66 %, menos que "aprobar a todos" (70 %), pero cuesta
   4 veces menos. Lo que le importa al banco es el costo.
6. **Más complejo no siempre es mejor:** la red y la regresión empatan.
7. **Equidad:** aunque la edad no entra a la red, los jóvenes resultan más rechazados. Para decidir si es
   injusto hay que mirar a los que sí pagaron.
