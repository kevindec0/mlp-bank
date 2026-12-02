# NeuroCrédito · Guion y documento de apoyo para la exposición

**Curso:** Inteligencia de Negocios · Institución Universitaria del Putumayo
**Equipo:** Kevin Erazo · Dayan Gómez · Sebastián Maigual
**Duración sugerida:** ≈ 16 minutos de exposición + 5 de preguntas

> **Cómo usar este documento.**
> - La **sección 1** cuenta el proyecto en un minuto.
> - La **sección 2** dice quién presenta qué.
> - La **sección 3** explica cada idea con calma y con ejemplos, para estudiar.
> - La **sección 4** es el guion: qué decir en cada capítulo de la página.
> - Las secciones **5 a 9** son de consulta: cifras verificadas, vacíos y cómo manejarlos, preguntas difíciles,
>   glosario y lista para el día.
>
> Todas las cifras de este documento fueron recalculadas con `npm run verificar` (62 de 62 coinciden).

---

## 1. El proyecto en un minuto

Un banco recibe solicitudes de crédito y tiene que decidir a quién le presta. Puede equivocarse de dos formas:

- **aprobar a alguien que no paga**: pierde el dinero;
- **rechazar a alguien que sí paga**: pierde un buen cliente.

El primer error es **5 veces más caro** que el segundo.

Construimos **NeuroCrédito**, una aplicación web con una **red neuronal escrita desde cero**. La red aprende de
**1.000 créditos reales** de un banco alemán y, para cada cliente nuevo, calcula la **probabilidad de que no pague**.
Luego convertimos esa probabilidad en una **decisión de negocio**: aprobar, mandar a revisión manual o rechazar,
eligiendo los umbrales que **le cuestan menos al banco**.

**Resultado principal:** con la red y nuestra política, el costo de los errores en 200 clientes de prueba baja de
**300** (aprobar a todos) a **76,6**. Entre los aprobados, la mora baja del 30 % al **7 %**.

**Resultado honesto:** un modelo mucho más simple, la **regresión logística**, ordena a los clientes casi igual de
bien (AUC 0,801 frente a 0,808). Con estos datos, más complejo no es mejor. Además, auditamos la política y
encontramos una **señal de alerta de equidad con los jóvenes**.

---

## 2. Reparto de la exposición

La aplicación es **una sola página** que se lee de arriba abajo, como un reportaje. Tiene una portada y **8 capítulos
numerados**; el menú de arriba marca el capítulo en el que va la página y permite saltar a cualquiera.

| | **Kevin Erazo** | **Dayan Gómez** | **Sebastián Maigual** |
|---|---|---|---|
| **Parte** | 1 · El problema y los datos | 2 · La red neuronal aprende | 3 · La decisión de negocio y el cierre |
| **Capítulos de la página** | Portada · 01 El reto · 02 Los datos | 03 La red aprende · 04 Un cliente | 05 Decisión · 06 Comparación · 07 Equidad · 08 Conclusiones |
| **Menú superior** | (inicio) · Reto · Datos | La red · Un cliente | Decisión · Comparación · Equidad · Conclusiones |
| **Fases del proyecto** | 0 Plan · 1 Datos · 6 Página y diseño | 2 Motor · 3 Laboratorio · 4 Simulador | 5 Panel de decisión · 7 Verificación |
| **Tiempo** | ≈ 5 min | ≈ 6 min (incluye ~20 s de entrenamiento) | ≈ 5 min |
| **Preguntas que responde** | costos, umbral 1/6, datos | sobreajuste, prueba, red desde cero | red vs. regresión, equidad, revisión |

**Cambio de turno:** Kevin entrega cuando la página llega a **03 · La red aprende**; Dayan entrega cuando llega a
**05 · Decisión**. El número grande de cada capítulo sirve de señal para todos.

**Quién maneja el computador:** recomendamos que una sola persona maneje el mouse o el presentador inalámbrico
durante toda la exposición. Se avanza **deslizando hacia abajo** (rueda del mouse o **Av Pág**, que es lo que envía el
presentador inalámbrico). Si hay que saltar, se hace clic en el capítulo en el menú de arriba.

---

## 3. Explicación detallada (para estudiar)

### 3.1 El problema de negocio

**El riesgo de crédito** es la posibilidad de que un cliente no devuelva el préstamo. Los bancos usan modelos
(*credit scoring*) para estimarlo antes de aprobar.

**Por qué no basta con "acertar":** en los datos, 30 de cada 100 clientes no pagaron. Un banco que **aprueba a todos**
ya "acierta" el 70 % de las veces sin pensar. Por eso la **exactitud** (porcentaje de aciertos) engaña. Lo que
importa es **cuánto cuestan los errores**.

**La matriz de costos** (propuesta por los autores del dataset):

| Realidad ↓ · Decisión → | Aprobar | Rechazar |
|---|---|---|
| **Pagó** | 0 (acierto) | **1** (perdimos un buen cliente) |
| **No pagó** | **5** (perdimos el dinero) | 0 (acierto) |

**La regla del 1/6.** Si la red dice que un cliente tiene probabilidad **p** de no pagar:

- aprobarlo cuesta, en promedio, **5 × p** (si no paga, perdemos 5);
- rechazarlo cuesta, en promedio, **1 × (1 − p)** (si sí pagaba, perdemos 1).

Conviene rechazar cuando 5p > 1 − p, o sea cuando **p > 1/6 ≈ 17 %**.

**Ejemplo:** un cliente con p = 25 % tiene 3 de 4 probabilidades de pagar. Aun así conviene rechazarlo: aprobarlo
cuesta 5 × 0,25 = 1,25 y rechazarlo cuesta 1 × 0,75 = 0,75.

### 3.2 Los datos

**Origen.** Statlog German Credit (repositorio UCI, id 144): 1.000 créditos de un banco del sur de Alemania
(1973–1975), con 20 datos por cliente y si pagó o no. Las cantidades están en **marcos alemanes (DM)**. No las
convertimos a pesos, porque un valor de los años 70 convertido a hoy no tendría sentido.

**Corrección de etiquetas.** Ulrike Grömping (2019) mostró que en la versión de UCI varios textos de categorías
estaban **cruzados**. Por ejemplo, la categoría que dice "sin cuenta corriente" en realidad era otra. Usamos la
versión corregida (UCI id 573) y lo verificamos cliente por cliente.

**Las 8 variables que usa la red:**

| Variable | Qué es | Ejemplo de lo que muestra |
|---|---|---|
| Estado de la cuenta corriente | saldo del cliente en su cuenta | sin cuenta corriente: 48 % no pagó; saldo ≥ 200 DM: 12 % |
| Duración | meses del crédito | a más meses, más impago |
| Historial crediticio | cómo pagó créditos anteriores | |
| Monto | cuánto pidió (en DM) | |
| Ahorros | saldo de ahorros | |
| Antigüedad en el empleo | años en el trabajo actual | |
| Otros créditos a plazos | si tiene deudas con otros | |
| Garantes / codeudores | si alguien respalda el crédito | |

**Lo que dejamos fuera, y por qué:**

- **Sexo y estado civil, trabajador extranjero:** por ética. Un banco no debería decidir por eso.
- **Edad:** tampoco entra a la red. La usamos **solo para auditar** si la política trata distinto a los jóvenes.
- **Propósito, vivienda, bienes y cuota:** no aportaban o, con los textos corregidos, mostraban relaciones contrarias
  a la intuición. Al cambiarlas, la capacidad del modelo no cambió (AUC 0,772 en validación cruzada en ambos casos).

**Separación entrenamiento / prueba.** Al principio separamos **800 clientes para entrenar** (240 malos) y **200 para
probar** (60 malos), manteniendo el 30 % en ambos grupos (división *estratificada*, semilla 42). Los de prueba **no se
usan para nada** hasta medir el resultado final. Es como un examen con preguntas que el estudiante nunca vio.

### 3.3 De dato a número

Una red neuronal solo entiende números, y le va mejor si todos están en la misma escala.

1. **Categorías → código ordenado por riesgo.** A cada categoría le damos un número según cuánto impago tuvo en
   entrenamiento. Por ejemplo, para la cuenta corriente: saldo ≥ 200 DM → 0 (12 % de impago) … sin cuenta corriente →
   3 (48 %). Así, "número más alto = más riesgo", y basta una sola entrada por variable.
2. **Monto → logaritmo.** Hay pocos créditos enormes. El logaritmo los acerca al resto, para que no dominen.
3. **z-score.** z = (valor − media) / desviación. Dice a cuántas "desviaciones" está el cliente del promedio:
   0 = promedio, +1 = una desviación por encima. Sin esto, el monto (miles) aplastaría a la duración (decenas).
   **La media y la desviación salen solo del entrenamiento.**

### 3.4 La red neuronal

**Analogía:** una red neuronal es un **comité de votantes en capas**. Cada votante (neurona) recibe opiniones
(números), les da más o menos importancia (**pesos**), las suma, y pasa su opinión a la siguiente capa.

**Nuestra red: 8 → 6 → 4 → 1**

- 8 entradas (las variables), 2 capas ocultas de 6 y 4 neuronas, y 1 salida.
- **76 conexiones (pesos) + 11 sesgos = 87 parámetros**: los números que la red ajusta al aprender.
- En el dibujo, el **grosor** de cada conexión es el tamaño de su peso. **Azul** suma, **naranja** resta.

**Qué calcula cada neurona:**

1. Multiplica cada entrada por su peso y suma todo, más un **sesgo**: z = w₁x₁ + w₂x₂ + … + b.
2. Pasa el resultado por una **función de activación**:
   - capas ocultas: **tanh**, que deja el valor entre −1 y 1;
   - salida: **sigmoide**, que lo deja entre 0 y 1. Ese número es la **probabilidad de impago**.

**Cómo aprende (entrenamiento):**

1. **Propagación hacia adelante:** la red calcula la probabilidad para un grupo de clientes.
2. **Pérdida (entropía cruzada):** mide qué tan equivocadas fueron esas probabilidades. Decir "1 %" a alguien que no
   pagó se castiga mucho más que decir "40 %".
3. **Retropropagación:** calcula cuánto contribuyó cada peso al error (el *gradiente*).
4. **Descenso de gradiente:** mueve cada peso un poquito en la dirección que reduce el error. El tamaño del paso es la
   **tasa de aprendizaje** (0,05).

- Los clientes se ven en **lotes de 32**: la red corrige sus pesos después de cada lote.
- Una **época** es una pasada completa por los 800 clientes de entrenamiento.
- Los pesos iniciales son aleatorios (inicialización de Xavier) con **semilla fija 42**, para que siempre salga igual.

**Escrita desde cero:** no usamos librerías de inteligencia artificial. Todo el cálculo está en `src/nn/`. Para estar
seguros de que la retropropagación está bien, comparamos el gradiente calculado con uno numérico: la diferencia
relativa fue **5,6 × 10⁻⁸** (prácticamente cero).

### 3.5 El sobreajuste

**Analogía:** un estudiante que memoriza las respuestas del taller en vez de entender el tema. En el taller saca 5,0;
en el examen, no.

En el laboratorio se ve así:

- la **pérdida de entrenamiento** baja siempre (la red "memoriza" a los 800);
- la **pérdida de prueba** baja hasta la época ~**31** y luego **sube**.

| Época | Pérdida de entrenamiento | Pérdida de prueba |
|---|---|---|
| 24 (el modelo que usamos) | 0,485 | 0,478 |
| 31 (mínimo de prueba) | 0,481 | 0,477 |
| 200 (fin del laboratorio) | 0,438 | 0,505 |

**Cómo lo evitamos sin hacer trampa:** el número de épocas del modelo final se eligió con **validación cruzada de 5
pliegues dentro del entrenamiento**. Se divide el entrenamiento en 5 partes; se entrena con 4 y se mide con la quinta,
rotando. Salió **24 épocas**. Elegir la época mirando la prueba habría sido hacer trampa.

> **Importante:** el laboratorio entrena hasta 200 épocas **a propósito**, para que se vea el sobreajuste. Por eso el
> panel de decisión usa, durante la exposición, la **red pre-entrenada de 24 épocas**.

### 3.6 ¿Qué tan bien ordena? Curva ROC y AUC

**AUC** = probabilidad de que, si tomo al azar un cliente que no pagó y uno que sí pagó, el modelo le dé más riesgo
al que no pagó.

- 0,5 = lanzar una moneda; 1,0 = perfecto.
- La red pre-entrenada tiene **AUC 0,808** en prueba. La regresión logística, **0,801**.
- Curiosidad: con pesos al azar (época 0) el AUC ya es ~0,70. Las entradas vienen ordenadas por riesgo, así que
  hasta una red sin entrenar "acierta" en parte.

**Exactitud** con umbral 50 %: red 76,5 %, regresión 78 %. Recuerda que aprobar a todos ya da 70 %.

### 3.7 De la probabilidad a la decisión: la política

En vez de un solo umbral, el panel usa **tres decisiones**:

```
probabilidad de impago:  0 % ────── 12 % ────── 25 % ────── 100 %
decisión:                 APROBAR  │  REVISIÓN  │  RECHAZAR
```

- **Revisión manual:** un analista estudia el caso. Le cuesta al banco **0,2** por cliente. Suponemos (de forma
  optimista) que el analista acierta.
- **Capacidad de revisión:** los analistas solo pueden revisar el **20 %** de las solicitudes. Sin ese límite, lo
  "óptimo" matemático era mandar a revisión a **todos**, y ningún banco tiene tantos analistas.
- **Cómo se eligen 12 % y 25 %:** se prueban todas las combinaciones (1 %, 2 %, … 99 %). Se elige la de menor costo
  usando las probabilidades de **validación cruzada del entrenamiento**, nunca la prueba.

**Resultado en los 200 clientes de prueba:**

| | Aprobar a todos | Regla 1/6 (sin revisión) | **Nuestra política** |
|---|---|---|---|
| Aprobados / revisión / rechazados | 200 / 0 / 0 | — | **57 / 48 / 95** |
| Costo total | 300 | 108 | **76,6** |
| Mora entre aprobados | 30 % | — | **7 %** (4 de 57) |

**Indicadores de la política:**

- **Malos detenidos:** 93 %. De cada 100 malos pagadores, 93 no se aprobaron (se rechazaron o fueron a revisión).
- **Precisión de los rechazos:** 51 %. De cada 100 rechazados, 51 de verdad no habrían pagado. La otra mitad eran
  buenos clientes: es el precio de ser exigentes cuando aprobar mal cuesta 5.
- **Exactitud de las decisiones automáticas:** 66 %. Sí, es menor que el 70 % de aprobar a todos, y está bien: la
  política no busca acertar más, busca **equivocarse más barato**.

**Si cambia la capacidad de revisión** (los umbrales se recalculan):

| Capacidad | 0 % (un solo umbral, 17 %) | 10 % | **20 %** | 30 % |
|---|---|---|---|---|
| Costo en prueba | 113 | 99,2 | **76,6** | 61,8 |

### 3.8 ¿Valió la pena la red neuronal?

| | Red neuronal | Regresión logística |
|---|---|---|
| AUC en prueba | 0,808 | 0,801 |
| Costo con la misma política (12 % / 25 %) | 76,6 | 74,8 |
| Costo con su propio umbral de entrenamiento | 113 (umbral 17 %) | 107 (umbral 22 %) |
| Parámetros | 87 | 9 |

**Conclusión honesta:** prácticamente **empatan**. Con solo 200 clientes de prueba, diferencias así pueden ser azar.
Con 8 variables y 1.000 clientes, la relación entre datos y riesgo es casi lineal, y un modelo simple basta. Para un
banco recomendaríamos la regresión, que es más fácil de explicar. La red sirve aquí para **aprender y mostrar** cómo
funciona el aprendizaje automático.

### 3.9 Equidad: ¿la política trata igual a los jóvenes?

La edad **no entra** a la red, pero puede colarse por otras variables: los jóvenes suelen tener menos ahorros y menos
antigüedad en el empleo.

**Auditoría en los 200 clientes de prueba** (umbrales 12 % / 25 %):

| | Menores de 25 años (39) | 25 años o más (161) |
|---|---|---|
| Aprobados automáticamente | 21 % | 30 % |
| Buenos pagadores rechazados | 40 % | 32,5 % |
| No pagaron en la realidad | 49 % | 25 % |

- **Razón de aprobación jóvenes / mayores = 0,67.** La "regla de los 4/5" (usada en auditorías de discriminación) pide
  al menos 0,8. **Es una señal de alerta.**
- **No es una conclusión de discriminación:** los jóvenes de estos datos también incumplieron más (49 % frente a 25 %),
  y son solo 39 casos.
- Con los 1.000 clientes la razón es 0,58, y los buenos pagadores jóvenes rechazados son 48 %, frente a 29 % de los
  mayores.
- **Mensaje:** una decisión automática también es una decisión ética, y hay que auditarla siempre.

### 3.10 Cómo verificamos que todo está bien

- **21 pruebas automáticas** (`npm test`): la red aprende XOR, el gradiente coincide con el numérico, las métricas
  coinciden con scikit-learn, la política se comporta como debe, etc.
- **`npm run verificar`:** un script de Python que recalcula **62 cifras** de la exposición por otro camino (pandas,
  numpy, scikit-learn), sin usar nuestro código JavaScript. Resultado: **62 de 62**. Al hacerlo encontramos un dato
  viejo en la documentación ("revisar al 92 %"; lo correcto es "revisar a todos") y lo corregimos.
- **Cifras calculadas en vivo:** la página no tiene cifras escritas a mano; las de la portada, los capítulos y las
  conclusiones se calculan en el navegador con los datos y los modelos, y coinciden con las de Python.
- **La app reproduce a Node:** el navegador entrena exactamente igual que el script de Node con la misma semilla.

### 3.11 Herramientas

- **Python** (pandas, scikit-learn) en un notebook: limpieza, codificación y regresión logística.
- **JavaScript** sin librerías de IA: la red neuronal.
- **D3.js**: todas las gráficas.
- **Vite**: la aplicación web. Los datos van dentro de la app, así que funciona sin internet.

---

## 4. Guion por capítulos

**Cómo arrancar:**

1. Recarga la página (F5), para que la red del laboratorio empiece en la época 0 y todo quede con los valores por
   defecto.
2. Pantalla completa (F11) y, si el salón es grande, el botón **A+** (modo proyector).
3. Avanza deslizando hacia abajo (rueda o **Av Pág**). Para volver, **Re Pág** o clic en el menú.

Los textos de la página son un **apoyo para el público**. El guion de abajo es lo que dice quien presenta, con sus
palabras. No hay que leerlo literal. Cada bloque dice en qué parte de la página se está.

### Parte 1 · Kevin Erazo — El problema y los datos (≈ 5 min)

**Portada · ¿A quién le presta el banco?** (arriba de todo; los puntos de fondo son los 1.000 clientes)
> "Buenos días. Somos Kevin Erazo, Dayan Gómez y Sebastián Maigual, y les vamos a presentar NeuroCrédito: una red
> neuronal que construimos desde cero para ayudar a un banco a decidir a quién prestarle. Cada puntico que ven al
> fondo es un cliente real: verde si pagó, magenta si no. Yo les cuento el problema y los datos; Dayan les muestra
> cómo aprende la red, en vivo; y Sebastián, cómo se convierte eso en una decisión de negocio y qué concluimos."

**Las cuatro cifras de la portada**
> "Tenemos 1.000 créditos reales de un banco alemán. El 30 % no pagó. Un error es 5 veces más caro que el otro, ya
> les explico cuál. Y la red aprende 87 números."

**01 · El reto** (los cuadritos y la matriz de costos)
> "Un banco puede equivocarse de dos formas: aprobar a alguien que no paga, y pierde el dinero, o rechazar a alguien
> que sí paga, y pierde un cliente. En la matriz se ve: el primer error cuesta 5 y el segundo cuesta 1. Ojo con los
> cuadritos: si el banco aprueba a todos, ya 'acierta' el 70 %. Por eso no nos vamos a fijar en cuánto acierta el
> modelo, sino en cuánto cuestan sus errores."

**01 · La regla del 1/6** (gráfica de las dos líneas; se puede pasar el mouse)
> "Si la red dice que un cliente tiene probabilidad p de no pagar, aprobarlo cuesta en promedio 5 por p, y
> rechazarlo cuesta 1 por (1 − p). Las líneas se cruzan en p = 1/6, o sea 17 %: desde ahí conviene rechazar, no desde
> 50 %. Un cliente con 25 % de riesgo paga 3 de cada 4 veces, y aun así conviene rechazarlo."

**02 · Los datos** (elegir la variable "Estado de la cuenta corriente" si no está elegida)
> "De cada cliente usamos 8 datos. Por ejemplo, la cuenta corriente: quienes no tienen cuenta corriente no pagaron el
> 48 % de las veces; quienes tienen saldo alto, solo el 12 %. La red tiene que descubrir patrones así, combinando las
> 8 variables. Estas gráficas usan solo los 800 clientes de entrenamiento: los otros 200 los guardamos para el examen
> final."

**02 · ¿Cómo entra este dato a la red?**
> "La red solo entiende números en la misma escala. Las categorías se ordenan por riesgo: 0 la más segura, 3 la más
> riesgosa. El monto pasa por un logaritmo, porque hay unos pocos créditos enormes. Y todo se convierte en z-score: a
> cuántas desviaciones está el cliente del promedio."
> *(Opcional: mover el slider del monto para que se vea el cambio del z.)*

**02 · Lo que dejamos fuera** → **entrega a Dayan**
> "Igual de importante es lo que no usamos: sexo, estado civil y nacionalidad no entran, por ética. La edad tampoco;
> la usamos al final solo para auditar. Además, corregimos las etiquetas del dataset original, que tenía categorías
> cruzadas. Con los datos listos, Dayan les muestra cómo aprende la red."

### Parte 2 · Dayan Gómez — La red aprende (≈ 6 min)

**03 · La red aprende** (el dibujo de la red; al fondo los puntos fluyen por las conexiones)
> "Esta es nuestra red: 8 entradas, dos capas ocultas de 6 y 4 neuronas, y una salida, la probabilidad de no pagar.
> Cada línea es un peso: el grosor es su tamaño, el azul suma y el naranja resta. En total, 87 números que la red va
> a ajustar. Ahora mismo son aleatorios: la red no sabe nada."

**03 · ¡A entrenar!** (pulsar **▶ Entrenar**; con el capítulo en pantalla también sirve la barra espaciadora)
> "En cada época la red ve a los 800 clientes, en grupos de 32. Con cada grupo calcula qué tan equivocada está y
> corrige un poquito cada peso, en la dirección que reduce el error. Eso se llama retropropagación. Miren cómo cambian
> los grosores: eso es aprender."
> **⏱ Hablar unos 10 a 15 segundos mientras entrena.** La red entrena a 10 épocas por segundo y necesita ~20 s para
> llegar a 200 épocas. Se puede seguir hablando mientras tanto.

**03 · ¿Está aprendiendo?** (curva de pérdida, a la derecha)
> "La pérdida mide qué tan equivocadas son las probabilidades. La línea de entrenamiento baja siempre. Pero la de
> prueba, clientes que la red nunca vio, baja hasta cerca de la época 30 y luego sube. Eso es el sobreajuste: la red
> empieza a memorizar a los 800 clientes en vez de aprender el patrón. Por eso el modelo que usamos para decidir
> entrenó solo 24 épocas, elegidas con validación cruzada, sin mirar la prueba."

**03 · ¿Separa a buenos y malos?** (deslizar un poco: gráfica de separación)
> "Cada punto es un cliente de prueba, ubicado según la probabilidad que le da la red. Los que pagaron tienden a la
> izquierda y los que no, a la derecha, pero hay muchos mezclados. Con estos datos, una exactitud de 70 a 78 % es lo
> normal en la literatura."

**04 · Un cliente recorre la red** (pulsar **✕ Mal pagador real**)
> "Tomemos un cliente real de prueba que no pagó. Sus 8 datos entran por la izquierda. Cada punto que viaja es peso
> por entrada: lo que esa conexión le aporta a la siguiente neurona. Este capítulo usa la red pre-entrenada; si
> quieren ver la que acabamos de entrenar, se cambia arriba a la derecha, en 'Modelo que decide'."
> *(Opcional: hacer clic en una neurona para mostrar su suma y su activación.)*

**04 · De la probabilidad a la decisión** (el medidor de la derecha) → **entrega a Sebastián**
> "Al final sale una probabilidad de impago. Pero la red no decide: los umbrales del banco convierten esa
> probabilidad en aprobar, revisar o rechazar. Sebastián les muestra cómo elegimos esos umbrales y cuánto le ahorran
> al banco."

### Parte 3 · Sebastián Maigual — La decisión y el cierre (≈ 5 min)

**05 · Aprobar, revisar o rechazar** (la gráfica de la política; al fondo los clientes se ordenan por riesgo)
> "Aquí están los 200 clientes de prueba, ordenados por su riesgo. Usamos la red pre-entrenada de 24 épocas, la que
> no sobreajusta. Tenemos tres zonas: por debajo de 12 % aprobamos, por encima de 25 % rechazamos, y en medio un
> analista revisa el caso. Los umbrales se eligieron con el entrenamiento para gastar lo menos posible, con un límite:
> los analistas solo pueden revisar el 20 % de las solicitudes."

**05 · ¿Cuánto le ahorra al banco?** (la fila de indicadores)
> "Aprobar a todos le costaría al banco 300 unidades. Con la red y esta política, 76,6: una cuarta parte. Y entre los
> aprobados, la mora baja del 30 % al 7 %. Detenemos el 93 % de los malos pagadores."

**05 · Dónde se equivoca** (la matriz)
> "Ningún modelo es perfecto. Aquí están los errores: 4 malos pagadores aprobados, el error caro, y buenos clientes
> rechazados, el error barato. Casi la mitad de los rechazados sí habrían pagado. Es el precio de ser exigentes cuando
> aprobar mal cuesta 5 veces más."
> *(Opcional: clic en una celda y luego en un cliente: la página sube al capítulo 04 y lo muestra recorriendo la red.)*

**06 · ¿Valió la pena la red neuronal?** (curva ROC y tabla)
> "Comparamos con la regresión logística, un modelo de 9 parámetros. El AUC es 0,808 contra 0,801: prácticamente
> empatan, y con la misma política la regresión incluso sale un poco más barata. Conclusión honesta: con estos datos,
> más complejo no siempre es mejor."

**07 · ¿Es justa la política?** (equidad por edad)
> "La edad no entra a la red, pero los menores de 25 años se aprueban automáticamente 0,67 veces lo que los mayores,
> y la regla de los 4/5 pide al menos 0,8. Es una alerta. En parte se explica porque en estos datos los jóvenes
> incumplieron más, pero hay que auditarlo: una decisión automática también es una decisión ética."

**08 · De 300 a 76,6** (las barras de costo)
> "Resumiendo en una gráfica: la misma red cuesta 167 con el umbral 'intuitivo' de 50 %, 108 con la regla del 1/6 y
> 76,6 con nuestra política con revisión. La diferencia no la hace solo el modelo: la hace cómo se usa su
> probabilidad."

**08 · Cinco ideas para llevarse** y **pie de página** (cómo lo hicimos y cómo se verifica)
> "Cinco ideas para llevarse:
> 1. La red aprende de verdad: lo vimos en vivo.
> 2. La probabilidad no es la decisión: el umbral depende de los costos.
> 3. La exactitud engaña; lo que importa es el costo.
> 4. Lo simple puede rendir igual.
> 5. Hay que auditar la equidad.
>
> Y todas las cifras que dijimos se verificaron dos veces: 21 pruebas automáticas de la red, y un script de Python que
> llega a las mismas 62 cifras por otro camino, sin usar nuestro código. Muchas gracias. ¿Preguntas?"

---

## 5. Cifras clave (todas verificadas)

| Cifra | Valor | Dónde se ve |
|---|---|---|
| Clientes / no pagaron | 1.000 / 300 (30 %) | Portada, 01 |
| Entrenamiento / prueba | 800 (240 malos) / 200 (60 malos) | 02 Datos, pie |
| Impago sin cuenta corriente / saldo ≥ 200 DM | 48 % / 12 % (entrenamiento) | 02 Datos |
| Parámetros de la red | 87 = 76 pesos + 11 sesgos | Portada, 03 |
| Épocas del modelo final | 24 (validación cruzada) | 04, 05 (selector de modelo) |
| Sobreajuste | la pérdida de prueba es mínima en la época 31 | 03 La red |
| AUC red / regresión | 0,808 / 0,801 | 06 Comparación, 08 |
| Exactitud con umbral 50 % red / regresión | 76,5 % / 78 % | — |
| Costo: umbral 50 % / regla 1/6 / aprobar a todos | 167 / 108 / 300 | 05, 08 Conclusiones |
| Umbrales de la política | 12 % / 25 % (capacidad 20 %, revisión 0,2) | 05 Decisión |
| Aprobados / revisión / rechazados | 57 / 48 / 95 | 05 Decisión |
| Costo de la política (red / regresión) | 76,6 / 74,8 | 05, 06, 08 |
| Mora de aprobados | 7 % (4 de 57) | 05, 08 |
| Malos detenidos / precisión de rechazos / exactitud automática | 93 % / 51 % / 66 % | 05 Decisión |
| Equidad (prueba): razón de aprobación jóvenes / mayores | 0,67 (39 jóvenes) | 07 Equidad, 08 |
| Gradiente analítico vs. numérico | error relativo 5,6 × 10⁻⁸ | — |
| Pruebas automáticas / cifras verificadas en Python | 21 / 62 | pie de página |

---

## 6. Vacíos y riesgos de la exposición, y cómo manejarlos

| Posible problema | Qué hacer |
|---|---|
| **No sabemos aún cuánto dura la exposición.** | El reparto está pensado para ~16 min. **Si hay 10 min:** Kevin pasa rápido por "¿Cómo entra este dato a la red?", Dayan deja entrenar solo ~5 s y Sebastián salta la matriz y la tabla de comparación (deja la ROC). **Si hay 20 min o más:** usar los "opcionales" del guion (slider del monto, clic en una neurona, clic en una celda). |
| **La red del laboratorio no llega a 200 épocas** si se baja rápido desde el capítulo 03. | No es grave: el entrenamiento sigue mientras se lee lo demás, y la curva igual muestra la tendencia. Los capítulos 04 a 08 usan la red pre-entrenada, así que no dependen de esto. |
| **Alguien elige "Laboratorio" en "Modelo que decide"** (capítulos 04 y 05) y las cifras cambian. | Es normal: esa opción usa la red que el público vio entrenar, y se actualiza mientras entrena. Volver a "Pre-entrenado" devuelve las cifras del guion. El guion del capítulo 04 no cita cifras exactas. |
| **Alguien cambia los umbrales o la capacidad** en el panel y las cifras ya no son 76,6. | Recargar la página (F5) devuelve todo a los valores por defecto. Los indicadores del capítulo 05 se calculan en el momento, así que siempre dicen la verdad. |
| **Falla el computador o el proyector.** | Plan B: llevar en una memoria USB el archivo **`dist/NeuroCredito.html`**. Se abre con doble clic en cualquier computador con Chrome, Edge o Firefox, sin instalar nada y sin internet, y tiene la página completa. Plan C: capturas de cada capítulo. |
| **No hay internet en el salón.** | No hace falta: ni `npm run dev` (después de `npm install`) ni `NeuroCredito.html` usan internet. |
| **La revisión en prueba (24 %) supera la capacidad (20 %).** | Decirlo si preguntan: los umbrales se eligen con el entrenamiento, donde sí cumple. En clientes nuevos puede variar un poco. |
| **"El analista siempre acierta" es optimista.** | Reconocerlo: es una simplificación. En la realidad el costo de la revisión sería algo mayor. |
| **La exactitud de la política (66 %) es menor que la de aprobar a todos (70 %).** | Es el punto de la exposición: no buscamos acertar más, sino equivocarnos más barato (76,6 vs. 300). |
| **Pocos datos de prueba** (200 clientes, 39 jóvenes). | Decirlo: las diferencias pequeñas (como 0,808 vs. 0,801) pueden ser azar. |
| **Datos de Alemania de los años 70.** | Es un dataset académico para aprender el método. Para Colombia hoy habría que repetir el proceso con datos propios. |
| **Una gráfica no cabe entera en la pantalla** (por ejemplo la red del capítulo 03 con **A+** en 1280×800). | Deslizar un poco con la rueda: la página es continua. Si el proyector es pequeño, usar A+ solo en 1920×1080. |
| **El presentador inalámbrico no avanza.** | Hacer clic una vez en una zona vacía de la página (para que tenga el foco) y probar de nuevo. Si no, usar la rueda del mouse o el menú de arriba. |
| **La barra espaciadora entrena en vez de bajar la página.** | Pasa solo con el capítulo 03 en pantalla: es el atajo de **▶ Entrenar**. Para bajar, usar Av Pág o la rueda. |

---

## 7. Preguntas difíciles (y quién responde)

**Kevin**

- **¿Por qué el umbral no es 50 %?** Porque los errores no cuestan lo mismo: rechazar conviene cuando p > 1/6. Con
  50 % el costo en prueba es 167; con 1/6, 108.
- **¿De dónde sale el costo 5 a 1?** Lo propusieron los autores del dataset. En un banco real saldría de contabilidad:
  cuánto se pierde con un crédito impago y cuánto se deja de ganar con un buen cliente rechazado.
- **¿Sirve en Colombia?** Así como está, no: son datos alemanes de los años 70. El método sí se traslada.
- **¿Por qué corrigieron las etiquetas?** Porque Grömping (2019) demostró que la versión de UCI tenía textos de
  categorías cruzados. Con los textos equivocados, nuestras explicaciones habrían sido falsas.

**Dayan**

- **¿Cómo saben que no hicieron trampa con la prueba?** Los 200 de prueba se separaron al inicio. La normalización,
  las épocas y los umbrales salen solo del entrenamiento.
- **¿Por qué la exactitud es solo 76 %?** Es lo normal con estos datos (70–78 % en la literatura), y la exactitud no
  es la medida correcta aquí.
- **¿Qué es el sobreajuste?** Memorizar en vez de aprender. Se ve en el laboratorio: la pérdida de prueba sube desde
  la época ~31.
- **¿Por qué desde cero y no con una librería?** Para entender y mostrar cada cálculo. Lo comprobamos contra
  scikit-learn y con la prueba numérica del gradiente.
- **¿Por qué tanh y sigmoide?** La tanh centra las salidas en 0, lo que ayuda a aprender en capas ocultas pequeñas. La
  sigmoide da un número entre 0 y 1, que se lee como probabilidad.

**Sebastián**

- **Si la regresión empata, ¿para qué la red?** Resultado honesto: con estos datos un modelo simple basta. La red sirve
  para aprender y mostrar. En un banco recomendaríamos la regresión.
- **¿La política discrimina a los jóvenes?** Hay una señal de alerta (0,67 < 0,8), no una prueba de discriminación:
  los jóvenes de estos datos incumplieron más y son pocos casos. Lo correcto es auditar y revisar.
- **¿Por qué el analista siempre acierta?** Es una simplificación declarada para comparar políticas.
- **¿Por qué 20 % de capacidad?** Es un supuesto razonable y editable. Sin límite, lo "óptimo" era revisar a todos. Con
  10 % el costo es 99,2; con 30 %, 61,8.

---

## 8. Glosario

| Término | En palabras simples |
|---|---|
| **AUC** | Qué tan bien ordena el modelo a los clientes por riesgo (0,5 = azar, 1 = perfecto). |
| **Activación** | Función que transforma la suma de una neurona (tanh, sigmoide). |
| **Época** | Una pasada completa por todos los clientes de entrenamiento. |
| **Entrenamiento / prueba** | Clientes para aprender / clientes guardados para el examen final. |
| **Gradiente** | Hacia dónde y cuánto mover cada peso para reducir el error. |
| **Lote (mini-batch)** | Grupo de 32 clientes después del cual la red corrige sus pesos. |
| **Matriz de costos** | Cuánto cuesta cada combinación de decisión y realidad. |
| **Pérdida** | Medida de qué tan equivocadas son las probabilidades (más baja = mejor). |
| **Peso / sesgo** | Los números que la red ajusta al aprender. |
| **Regresión logística** | Modelo clásico, más simple, que usamos como punto de comparación. |
| **Retropropagación** | Método para calcular el gradiente capa por capa, de la salida hacia atrás. |
| **Sobreajuste** | Memorizar los datos de entrenamiento en vez de aprender el patrón general. |
| **Umbral** | Probabilidad a partir de la cual se cambia la decisión. |
| **Validación cruzada** | Dividir el entrenamiento en partes y rotar cuál se usa para medir, sin tocar la prueba. |
| **z-score** | A cuántas desviaciones está un valor del promedio. |
| **Regla de los 4/5** | Si un grupo es aprobado menos del 80 % de lo que se aprueba a otro, hay señal de alerta. |

---

## 9. Lista para el día

- [ ] Portátil cargado y con el cargador.
- [ ] `npm run dev` funcionando (o `dist/NeuroCredito.html` abierto con doble clic) y probado en el proyector.
- [ ] Copia de `dist/NeuroCredito.html` en una memoria USB (se genera con `npm run build:unico`).
- [ ] Recargar la página (F5) justo antes de empezar.
- [ ] Pantalla completa (F11) y modo proyector (**A+**) si el salón es grande.
- [ ] Presentador inalámbrico probado (Av Pág / Re Pág).
- [ ] Cada uno ensayó su parte con cronómetro, recorriendo sus capítulos en la página.
- [ ] Este guion impreso o en el celular.
- [ ] Plan C: capturas de pantalla de cada capítulo.

**Comandos útiles** (en la carpeta del proyecto):

```powershell
npm run dev
```

```powershell
npm test
```

```powershell
npm run verificar
```

```powershell
npm run build:unico
```
