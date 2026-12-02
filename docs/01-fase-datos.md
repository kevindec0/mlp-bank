# Fase 1 · Datos y línea base

> **Estado:** ✅ terminada y aprobada el 2026-12-01.
> **Archivo principal:** [notebooks/01_datos_y_linea_base.ipynb](../notebooks/01_datos_y_linea_base.ipynb)

## Qué se hizo

1. Se creó un entorno virtual de Python (`.venv`) con las librerías de
   [notebooks/requirements.txt](../notebooks/requirements.txt).
2. Se descargó *Statlog German Credit* (UCI id 144) con `ucimlrepo` y se guardó una copia en
   `datos_crudos/german_credit.csv`, para que el notebook funcione sin internet.
3. Se verificaron los textos de las categorías contra la versión corregida *South German Credit (UPDATE)*
   (UCI id 573), guardada en `datos_crudos/sur_alemania/`.
4. Se eligieron 8 variables, se hizo la partición 80/20 estratificada (semilla 42) y se codificó y normalizó
   todo usando solo el entrenamiento.
5. Se entrenó la línea base (regresión logística) y, como referencia, un `MLPClassifier` 8-6-4-1.
6. Se exportaron tres JSON a `src/datos/` y se validaron con verificaciones automáticas.

## Hallazgo: los textos de UCI están cruzados

Ulrike Grömping (2019) mostró que el diccionario de códigos de UCI tiene errores. Lo comprobamos:
emparejamos 990 de los 1.000 clientes de ambas versiones por (duración, monto, edad, clase) y cruzamos
los códigos. Cada código de UCI cae siempre en un único código corregido (100 % en cuenta, historial,
ahorros, antigüedad y garantes; 96,6 % en otros créditos a plazos, donde Grömping también corrigió algunos
valores).

| Código | UCI dice | Texto corregido | % de malos |
|---|---|---|---|
| A11 | saldo < 0 DM | Sin cuenta corriente | 49 % |
| A14 | sin cuenta corriente | ≥ 200 DM o salario domiciliado ≥ 1 año | 12 % |
| A30 | sin créditos / todos pagados a tiempo | Retrasos en pagos anteriores | 62 % |
| A34 | cuenta crítica | Todos los créditos en este banco pagados | 17 % |
| A61 | < 100 DM | Desconocido / sin ahorros | 36 % |
| A65 | desconocido / sin ahorros | ≥ 1.000 DM | 17,5 % |

Con los textos corregidos los patrones tienen sentido: quien tuvo retrasos es el más riesgoso y quien
tiene saldo alto, el menos.

### Consecuencia: cambio de dos variables

Con los textos corregidos, tres variables candidatas tienen una relación con el riesgo contraria a la
intuición:

| Variable | Patrón con textos corregidos |
|---|---|
| Vivienda | propietarios 41 % de malos vs. arrendatarios 26 % |
| Bienes | "bienes raíces" 43,5 % vs. "sin bienes" 21 % |
| Cuota como % del ingreso | a menor cuota, más impago (25 % → 33 %) |

Son patrones reales de la muestra (posiblemente efecto de cómo se seleccionaron los clientes), pero
distraen en una exposición. Se reemplazaron *Vivienda* y *Cuota* por **Otros créditos a plazos** y
**Garantes / codeudores**, cuyos textos coinciden en ambas versiones. La capacidad predictiva no cambia:
en validación cruzada la regresión logística da AUC 0,772 con ambos conjuntos de variables.

## Variables finales y codificación

| # | Variable | Codificación | Orden resultante (entrenamiento) |
|---|---|---|---|
| 1 | Estado de la cuenta corriente | por riesgo | ≥ 200 DM (12 %) < 0–200 DM (25 %) < saldo negativo (39 %) < sin cuenta (48 %) |
| 2 | Duración (meses) | z-score | — |
| 3 | Historial crediticio | por riesgo | todos pagados en este banco (18 %) < … < retrasos (61 %) |
| 4 | Monto (DM) | log → z-score | — |
| 5 | Ahorros | por riesgo | 500–1.000 DM (12 %) < … < desconocido / sin ahorros (36 %) |
| 6 | Antigüedad laboral | natural | desempleado = 0 … 7 años o más = 4 |
| 7 | Otros créditos a plazos | por riesgo | ninguno (27 %) < tiendas (36 %) < banco (46 %) |
| 8 | Garantes / codeudores | por riesgo | garante (22 %) < ninguno (30 %) < co-solicitante (44 %) |

Normalización: **z = (valor codificado − media) / desviación**, con media y desviación (ddof = 0) del
entrenamiento.

## Resultados de la línea base (200 clientes de prueba)

Regresión logística con C = 0,1 (elegido por validación cruzada de 5 pliegues en entrenamiento):

| Umbral | Exactitud | Precisión (malos) | Recall (malos) | AUC | Costo |
|---|---|---|---|---|---|
| Aprobar a todos (referencia) | 70 % | — | 0 % | 0,50 | 300 |
| 0,5 (clásico) | **78 %** | 70 % | 47 % | 0,80 | 172 |
| 1/6 (teoría de costos) | 57,5 % | 41 % | 90 % | 0,80 | 109 |
| 0,22 (menor costo en entrenamiento) | 62,5 % | 44 % | 87 % | 0,80 | **107** |

`MLPClassifier` 8-6-4-1 (tanh, SGD, tasa 0,05, 200 épocas): AUC 0,77; costo 116 con su umbral de menor
costo. **No le gana a la regresión logística.**

Coeficientes de la regresión (entradas normalizadas; positivo = más riesgo): cuenta +0,63, duración +0,44,
ahorros +0,36, historial +0,35, otros créditos +0,25, garantes +0,19, monto −0,09, antigüedad −0,20.

## Archivos exportados (`src/datos/`)

| Archivo | Contenido |
|---|---|
| `clientes.json` | id, conjunto, `malo`, edad (solo auditoría), valores originales y las 8 entradas normalizadas `x`. |
| `preprocesamiento.json` | Fuente, moneda, semilla, costos, umbral teórico y, por variable: textos, códigos, valor codificado, tasas, media, desviación y percentiles. |
| `linea_base.json` | Regresión logística (C, intercepto, coeficientes, umbral, métricas, probabilidades de prueba) y lo mismo para el `MLPClassifier`. |

## Cómo probarlo

```powershell
.\.venv\Scripts\jupyter.exe notebook notebooks\01_datos_y_linea_base.ipynb
```

O ejecutarlo completo sin abrirlo:

```powershell
cd notebooks; ..\.venv\Scripts\jupyter.exe nbconvert --to notebook --execute --inplace 01_datos_y_linea_base.ipynb; cd ..
```

La última celda debe decir **"✔ Todas las verificaciones pasaron"**. Comprueba que no hay vacíos, que la
partición es 800/200, que el z-score tiene media 0 y desviación 1, que la probabilidad de la regresión
recalculada a mano desde el JSON coincide con scikit-learn, y que re-normalizar un cliente desde
`preprocesamiento.json` da las mismas entradas.

## Qué debes entender para explicarlo

1. **Partición estratificada:** entrenamiento y prueba conservan el 30 % de malos.
2. **Normalización solo con entrenamiento:** si usáramos los datos de prueba, el modelo "vería" información
   que no debe conocer (fuga de información).
3. **Exactitud vs. costo:** con umbral 0,5 la exactitud es la más alta, pero se aprueba a más de la mitad de
   los malos. Con el umbral de costos la exactitud baja, pero **el costo cae de 172 a 107**.
4. **AUC:** no depende del umbral; mide qué tan bien el modelo *ordena* a los clientes por riesgo.
5. **Monto con coeficiente negativo:** a igual duración, un monto mayor no aumenta el riesgo; la duración
   ya captura ese efecto (correlación 0,62 entre ambas).
6. **Verificar los datos es parte del trabajo:** confiar en la documentación de UCI nos habría hecho
   rotular mal la variable más importante.
