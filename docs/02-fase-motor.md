# Fase 2 · Motor MLP desde cero

> **Estado:** ✅ terminada y aprobada el 2026-12-01.
> **Archivos principales:** [src/nn/mlp.js](../src/nn/mlp.js) · [src/nn/metricas.js](../src/nn/metricas.js) ·
> [src/nn/aleatorio.js](../src/nn/aleatorio.js) · [scripts/preentrenar.mjs](../scripts/preentrenar.mjs) · [tests/](../tests/)

## Qué se hizo

| Archivo | Qué contiene | Líneas aprox. |
|---|---|---|
| `src/nn/aleatorio.js` | Generador aleatorio con semilla (mulberry32) y barajado (Fisher–Yates) | 40 |
| `src/nn/mlp.js` | La red: inicialización, propagación, pérdida, retropropagación, descenso de gradiente, guardar/cargar | 230 |
| `src/nn/metricas.js` | Matriz de confusión, exactitud, precisión, recall, AUC, costo, umbral de menor costo | 95 |
| `tests/*.test.js` | 11 pruebas automáticas | 190 |
| `scripts/preentrenar.mjs` | Entrena el modelo de respaldo con validación cruzada y lo compara con la línea base | 125 |
| `package.json` | Comandos `npm test` y `npm run preentrenar` (sin dependencias) | — |

No se usa ninguna librería: todo es JavaScript estándar y sirve tanto en Node como en el navegador.

## Cómo funciona la red (para explicarlo)

```
 8 entradas ──► 6 neuronas (tanh) ──► 4 neuronas (tanh) ──► 1 neurona (sigmoide) = P(impago)
   48 pesos + 6 sesgos     24 pesos + 4 sesgos      4 pesos + 1 sesgo          = 87 parámetros
```

Cada neurona hace lo mismo:  **z = Σ (peso × entrada) + sesgo**, y luego **a = tanh(z)** (o sigmoide en la salida).

El ciclo de aprendizaje, en 4 pasos:

| Paso | Método en `mlp.js` | Idea |
|---|---|---|
| 1. Propagación | `propagar(x)` | Pasar al cliente por la red y obtener p. |
| 2. Pérdida | `perdida(X, y)` | Entropía cruzada: −[y·log p + (1−y)·log(1−p)]. Castiga mucho estar "muy seguro y equivocado". |
| 3. Retropropagación | `gradientesCliente(x, y)` | En la salida el error es **p − y**; se reparte hacia atrás multiplicando por los pesos y por la derivada de tanh **(1 − a²)**. |
| 4. Descenso de gradiente | `paso(...)`, `entrenarEpoca(...)` | **peso ← peso − tasa × gradiente**, cada 32 clientes (mini-lote). Una época = ver a los 800 clientes una vez, en orden aleatorio. |

**Decisiones de diseño**
- Los pesos se guardan como `W[j][i]` = conexión de la neurona *i* (capa anterior) a la neurona *j*.
  Así el dibujo de la Fase 3 los lee directamente.
- `propagar` devuelve también las sumas *z* de cada neurona, para mostrar el cálculo en el simulador.
- Inicialización de Xavier/Glorot: pesos pequeños y aleatorios, con sesgos en 0.
- Un único generador aleatorio por red: con la misma semilla se obtienen los mismos pesos iniciales, el
  mismo barajado y el mismo resultado.
- Velocidad medida: **~3 ms por época** con 800 clientes, unas 300 épocas por segundo. Sobra para animar en vivo.

## Pruebas (11, todas pasan)

| Prueba | Qué demuestra |
|---|---|
| XOR con red 2-4-1 | La red aprende un problema no lineal (pérdida < 0,05 y 4/4 aciertos). |
| XOR con red 2-1 | Contraejemplo: una sola neurona (= regresión logística) **no** puede con XOR. |
| Gradiente numérico | Para los 87 parámetros, la retropropagación coincide con la derivada calculada a la fuerza, [L(w+h) − L(w−h)] / 2h. Error relativo máximo medido: **5,6 × 10⁻⁸** (criterio: < 10⁻⁶). |
| Gradiente con L2 | Lo mismo tras entrenar 5 épocas y con regularización activa. |
| Forma de la propagación | Una activación por capa (8, 6, 4, 1); tanh en (−1, 1); p en (0, 1). |
| Reproducibilidad | Misma semilla → pesos idénticos tras entrenar; otra semilla → pesos distintos. |
| Exportar/importar | Un modelo guardado y cargado predice exactamente lo mismo. |
| Datos reales | Con 30 épocas la pérdida baja y el AUC de prueba supera 0,70. |
| Métricas a mano | AUC = 0,75 en un ejemplo conocido; empates = 0,5; matriz y costo correctos. |
| Umbral teórico | 1/6. |
| **Métricas = scikit-learn** | Con las probabilidades de la regresión logística del notebook, el JS da el mismo AUC, exactitud, recall, matriz y costo para los tres umbrales. |

## Modelo pre-entrenado y comparación honesta

`npm run preentrenar` genera `src/datos/modelo_preentrenado.json` (47 KB):

1. **Validación cruzada de 5 pliegues dentro del entrenamiento.** Cada cliente se predice con una red que no
   lo vio. Con esas predicciones se eligen:
   - las **épocas**: la de menor pérdida de validación → **24** (de un máximo de 200);
   - el **umbral de menor costo** → **0,17** (prácticamente la regla teórica de 1/6).
2. Se entrena el modelo final con los 800 clientes y se guardan los pesos de la época 24. También se guarda
   la historia completa de 200 épocas, para mostrar el sobreajuste.
   > **🔄 Fase 5:** el JSON guarda además `probabilidades_validacion_cruzada` (la predicción honesta de cada
   > cliente de entrenamiento en la época 24). El panel de decisión las usa para elegir umbrales sin tocar la
   > prueba. Se re-ejecutó el script: los pesos y las métricas quedaron idénticos.
3. Solo al final se mide en los 200 clientes de prueba.

| Modelo (prueba) | Exactitud (0,5) | AUC | Costo (umbral 1/6) | Costo (umbral elegido en entrenamiento) |
|---|---|---|---|---|
| **Red neuronal JS** (24 épocas) | 76,5 % | **0,808** | **108** | 113 (umbral 0,17) |
| Regresión logística (scikit-learn) | **78,0 %** | 0,801 | 109 | **107** (umbral 0,22) |
| Aprobar a todos | 70,0 % | 0,500 | 300 | 300 |

**Conclusión honesta:** es un **empate**. Con 200 clientes de prueba, diferencias de ±0,01 en AUC o de unas
pocas unidades de costo son ruido (un solo malo aprobado de más suma 5). La red no supera de forma clara a la
regresión logística, que es más simple y más fácil de explicar. Es una conclusión válida de BI.

### Sobreajuste visible (para la exposición)

| Época | Pérdida entrenamiento | Pérdida validación cruzada | Pérdida prueba |
|---|---|---|---|
| 1 | 0,572 | 0,663 | 0,556 |
| 24 ← elegida | 0,485 | **0,507** | 0,478 |
| 100 | 0,463 | 0,514 | 0,485 |
| 200 | **0,438** | 0,525 | 0,505 |

La pérdida de entrenamiento siempre baja, pero desde cierta época la de validación sube: la red empieza
a memorizar a los clientes de entrenamiento en vez de aprender patrones generales. Esto se verá en vivo en
el laboratorio. La época se eligió con validación cruzada, **no** mirando la curva de prueba.

## Cómo probarlo

```powershell
npm test
```

```powershell
npm run preentrenar
```

`npm test` debe mostrar `pass 11` y `fail 0`. `npm run preentrenar` imprime la tabla comparativa y tarda
unos segundos.

## Qué debes entender para explicarlo

1. **Una neurona** es una suma ponderada más una función de activación. La red es solo muchas de ellas en capas.
2. **Aprender = ajustar pesos.** Las 87 conexiones existen desde el inicio; el entrenamiento solo cambia sus valores.
3. **La retropropagación** reparte el error de la salida hacia atrás. La prueba del gradiente numérico
   demuestra que nuestras fórmulas están bien, no solo que "parece que aprende".
4. **XOR** muestra por qué hacen falta capas ocultas: una sola neurona solo separa con una línea recta.
5. **Sobreajuste:** más entrenamiento no siempre es mejor. Se detecta con datos que el modelo no ve.
6. **Más complejo no siempre es mejor:** con estos datos, la red empata con la regresión logística.
