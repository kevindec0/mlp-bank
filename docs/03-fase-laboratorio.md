# Fase 3 · Laboratorio de entrenamiento

> **Estado:** ✅ terminada y aprobada.
> **Archivo principal:** [src/modulos/laboratorio.js](../src/modulos/laboratorio.js)

## Qué se hizo

| Archivo | Qué contiene |
|---|---|
| `index.html`, `vite.config.js` | Página base, barra de navegación y configuración de Vite. |
| `src/main.js` | Arranque y navegación por `#` (`#/laboratorio`…). Las pantallas futuras muestran en qué fase se construirán. |
| `src/tema.js` | **Única fuente de colores** (se copian a variables CSS `--c-*`), escalas de color con signo y de probabilidad, y formatos numéricos en español (coma decimal). |
| `src/estado.js` | Datos (importados como módulos JSON) y la red compartida entre pantallas. El simulador y el panel BI usarán la red del laboratorio, o la pre-entrenada si aún no se entrenó. |
| `src/graficas/red.js` | Dibujo de la red con D3. |
| `src/graficas/curvas.js` | Curvas por época con etiquetas directas, línea de referencia y cruz de lectura. |
| `src/graficas/separacion.js` | Los 200 clientes de prueba ubicados según su probabilidad de impago. |
| `src/graficas/comunes.js` | Tooltip compartido. |
| `src/modulos/laboratorio.js` | La pantalla: controles, bucle de entrenamiento y dibujo. |
| `src/estilos/base.css`, `laboratorio.css` | Estilos (todo en `rem`; el modo proyector agranda la raíz). |
| `.claude/launch.json` | Configuración para abrir el servidor de desarrollo desde Claude. |

Dependencias instaladas localmente (sin CDN): **Vite 6**, **D3 7.9** y la tipografía **Inter**.

## La pantalla

```
[Época] [Pérdida prueba] [Exactitud prueba] [AUC prueba]
[▶ Entrenar] [⏭ Una época] [↺ Reiniciar]  Velocidad  Tasa  Épocas  L2  Semilla   Mini-lote 32
┌──────── La red neuronal ─────────┬─ Pérdida (entrenamiento ─ / prueba ┄) ─┐
│ 8 entradas → 6 → 4 → P(impago)   ├─ Exactitud (+ línea "aprobar a todos")─┤
│ resaltar cambios · cliente ejemplo├─ ¿Separa la red a buenos y malos? ────┤
└──────────────────────────────────┴────────────────────────────────────────┘
```

### Cómo se ve que la red aprende (y que es real)

- **Conexiones:** cada una tiene una línea gris fina fija (*la conexión siempre existe*) y encima una línea de
  color: **grosor = tamaño del peso**, **azul = positivo**, **naranja = negativo**. Un peso de 2 o más se dibuja
  con el grosor máximo.
- **Aviso en la época 0:** "las 76 conexiones ya existen, con pesos pequeños elegidos al azar… solo cambian sus pesos".
- **Neuronas:** se pintan con su activación para un **cliente de ejemplo** (elegible entre 8 clientes reales de
  prueba): azul = positiva, naranja = negativa, gris = cerca de 0. La salida muestra la probabilidad de impago.
- **Resaltar cambios** (opcional): un halo amarillo marca los 8 pesos que más cambiaron en la última época.
- **Tooltips:** en una conexión se ven su peso, de dónde a dónde va, qué significa su signo y cuánto cambió.
  En una neurona se ven z = Σ(peso × entrada) + sesgo, su activación y su sesgo. En una entrada, su valor
  normalizado y qué significa un valor alto.
- **Curvas:** pérdida y exactitud por época, para entrenamiento (índigo, sólida) y prueba (fucsia, discontinua),
  con etiqueta del valor final y lectura por época al pasar el mouse.
- **Separación:** los 200 clientes de prueba se mueven según la probabilidad que les da la red; los buenos deberían
  ir a la izquierda y los malos a la derecha.

### Controles

| Control | Valores | Efecto |
|---|---|---|
| ▶ Entrenar / ⏸ Pausar | tecla **Espacio** | Entrena en vivo a la velocidad elegida. |
| ⏭ Una época | tecla **→** | Entrena una sola época y se detiene (ideal para explicar paso a paso). |
| ↺ Reiniciar | tecla **R** | Vuelve a la época 0 con pesos aleatorios (misma semilla = mismos pesos). |
| Velocidad | 1 a 150 épocas/s | Solo cambia la rapidez de la animación, no el resultado. |
| Tasa de aprendizaje | 0,001 a 1 | Tamaño de cada paso del descenso de gradiente. Se puede cambiar en pleno entrenamiento. |
| Épocas | 50, 100, 200, 500 | Hasta dónde entrenar. |
| Regularización L2 | ninguna, 0,001, 0,01, 0,1 | Castiga los pesos grandes (reduce el sobreajuste). |
| Semilla | número entero | Cambia los pesos iniciales y el orden de los mini-lotes; reinicia la red. |

**Bucle de animación:** en cada cuadro (`requestAnimationFrame`) se entrenan las épocas que tocan según la
velocidad, con un máximo de 14 ms de cálculo por cuadro para que la animación no se trabe. Después se dibuja una
sola vez. Al salir de la pantalla el entrenamiento se pausa, pero la red se conserva.

## Verificaciones realizadas

| Verificación | Resultado |
|---|---|
| Lo dibujado = los pesos reales | Se compararon las 76 líneas con `red.capas[l].W[j][i]`: 0 errores de color; diferencia máxima de grosor 4 × 10⁻¹⁶. |
| Salida dibujada = predicción del motor | 79 % dibujado vs. 78,8 % calculado (redondeo). |
| Navegador = Node | Tras 200 épocas con semilla 42, el navegador da exactamente los mismos valores que `npm run preentrenar` (pérdida 0,43841 / 0,50478; exactitud de prueba 74 %). |
| Velocidad | 200 épocas en ~2 s a velocidad máxima. |
| Controles | Entrenar/pausar, una época, reiniciar, terminado (botón deshabilitado), resaltar (8 halos) y cambio de cliente: funcionan. |
| Tooltips | Muestran peso, signo, cambio, z, activación y sesgo correctos. |
| Proyector | A 1280×720 con modo proyector no hay desbordamiento horizontal. |
| Consola | Sin errores. |
| Compilación | `npm run build` funciona (JS de 56 KB comprimido). |
| Pruebas del motor | `npm test`: 11/11. |

## Cambios respecto al plan

- 🔄 **76 conexiones, no 87.** El plan decía "87 conexiones", pero 87 son los **parámetros**: 76 pesos (conexiones)
  + 11 sesgos (uno por neurona). Se detectó al verificar el dibujo y se corrigió en la app y en el plan.
- 🔄 **Colores validados:** el naranja de pesos negativos pasó de `#E08214` a `#C2660A` (el anterior no llegaba a
  contraste 3:1). Entrenamiento/prueba: índigo `#4338CA` y fucsia `#DB2777`, siempre también con sólida/discontinua.
- 🔄 **Los JSON se movieron de `public/data/` a `src/datos/`.** Así Vite los empaqueta dentro de la app y la versión
  final funcionará sin servidor y sin internet. El notebook, las pruebas y el script de pre-entrenamiento ya
  escriben y leen ahí.
- Mientras se construyen las otras pantallas, la app abre directamente en el laboratorio.

## Cómo probarlo

```powershell
npm install
```

```powershell
npm run dev
```

Abre <http://localhost:5173/#/laboratorio>. Sugerencia de recorrido:

1. Pasa el mouse por algunas conexiones y neuronas en la época 0.
2. Pulsa **⏭ Una época** tres veces: mira cómo cambian los grosores y cómo se mueven los puntos de la separación.
3. Activa **Resaltar los 8 pesos que más cambiaron** y avanza otra época.
4. Sube la velocidad y pulsa **▶ Entrenar** hasta 200 épocas. En la curva de pérdida, la de prueba baja hasta
   la época ~30 y luego sube un poco: eso es el sobreajuste.
5. Reinicia con tasa de aprendizaje **1** para ver un aprendizaje inestable, o **0,001** para ver uno muy lento.
6. Prueba L2 = 0,01 y compara la curva de prueba.

## Qué debes entender para explicarlo

1. **Época, mini-lote y tasa de aprendizaje:** en una época la red ve a los 800 clientes en grupos de 32 y
   corrige sus pesos después de cada grupo (25 correcciones por época). La tasa es el tamaño de cada corrección.
2. **Lo que cambia son los pesos, no las conexiones:** las 76 líneas grises están desde el inicio.
3. **El color de una neurona depende del cliente:** los pesos son de la red; las activaciones son de *ese* cliente.
4. **Sobreajuste en vivo:** la pérdida de entrenamiento siempre baja; la de prueba deja de bajar y sube.
5. **La exactitud engaña:** la línea gris del 70 % es "aprobar a todos". La red la supera por pocos puntos, lo
   normal con estos datos. La separación muestra lo que la exactitud esconde: muchos clientes quedan mezclados.
6. **Dato curioso honesto:** en la época 0, con pesos al azar, el AUC ya es ~0,70. Las entradas vienen
   ordenadas por riesgo (Fase 1), así que hasta una combinación aleatoria ordena algo. El aprendizaje lo sube
   a ~0,80.
