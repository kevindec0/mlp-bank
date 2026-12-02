# Fase 4 · Simulador de cliente

> **Estado:** ✅ terminada y aprobada (2026-12-02).
> **Archivo principal:** [src/modulos/simulador.js](../src/modulos/simulador.js)

## Qué se hizo

| Archivo | Qué contiene |
|---|---|
| `src/nn/preprocesar.js` | Convierte un cliente "humano" (categorías, meses, DM) en las 8 entradas normalizadas, igual que el notebook. También calcula la escala relativa (percentil). |
| `src/nn/regresion.js` | Predicción de la regresión logística con los coeficientes de scikit-learn, para comparar. |
| `src/graficas/medidor.js` | Medidor semicircular de 0 % a 100 % con las tres zonas de decisión y una aguja animada. |
| `src/graficas/red.js` | Ampliado: animación del recorrido (`animar`), clic en neuronas (`seleccionar`) y "aporte" de cada conexión. |
| `src/modulos/simulador.js` | La pantalla: controles, recorrido animado, cálculo de la neurona y resultado. |
| `src/estado.js` | Ampliado: umbrales de decisión (provisionales), función `decidir(p)` y modelo pre-entrenado listo para usar. |
| `src/textos.js` | Nombres cortos y significados de las variables, compartidos entre laboratorio y simulador. |
| `src/estilos/simulador.css` | Estilos y diseño de 3 columnas, o 2 en pantallas medianas y en modo proyector. |
| `tests/preprocesar.test.js` | 4 pruebas nuevas (en total 15). |

## La pantalla

```
┌ Datos del cliente ─┬ Recorrido por la red ─────────────┬ Resultado ──────────┐
│ [✓ Buen pagador]   │  [↻ Repetir recorrido]            │   medidor 0–100 %   │
│ [✕ Mal pagador]    │  pulsos viajan capa por capa      │      78,6 %         │
│ [Al azar]          │  (tamaño = |peso × entrada|)      │   ✕ Rechazar        │
│ 8 controles con    │  clic en una neurona → su cálculo │ Red 79 % · RL 63 %  │
│ pista debajo       │  Tabla: entrada × peso = aporte   │ Realidad: ✕ no pagó │
└────────────────────┴───────────────────────────────────┴─────────────────────┘
```

### Cómo funciona

1. **Controles:** 6 listas para las variables categóricas y 2 deslizadores (duración en meses y monto en DM,
   este en escala logarítmica). Debajo de cada control hay una pista:
   - categóricas: "En el historial: 39 % de impago en esta categoría";
   - numéricas: escala relativa, por ejemplo "Más alto que el 85 % de los créditos". El monto aclara que son
     marcos alemanes de los años 70, sin conversión.
2. **Normalización:** `preprocesar.js` aplica los mismos parámetros del notebook (`preprocesamiento.json`).
3. **Recorrido animado:** cuando cambias un valor, la información viaja capa por capa (~0,5 s por capa). Cada
   conexión lanza un punto cuyo **tamaño** es su aporte real, **peso × entrada**, y cuyo **color** es el signo
   (azul suma, naranja resta). Al llegar, la neurona se pinta con su activación. Las neuronas que aún no
   reciben información se ven blancas.
   Mientras arrastras un deslizador, la red se actualiza al instante; al soltarlo, se anima el recorrido.
4. **Cálculo de la neurona:** al hacer clic en cualquier neurona aparece la tabla
   *entrada × peso = aporte*, el sesgo, **z** y la activación (**tanh** o **sigmoide**), con barras que muestran qué
   suma y qué resta. Al abrir la pantalla se ve el cálculo de la neurona de salida.
5. **Resultado:** el medidor y el porcentaje aparecen cuando los pulsos llegan a la salida. La decisión
   (✓ Aprobar / ⚠ Revisión manual / ✕ Rechazar) siempre lleva ícono y texto, nunca solo color.
6. **Comparación:** la probabilidad y la decisión de la regresión logística para el mismo cliente.
7. **Realidad:** con un cliente real de prueba sin modificar se muestra si pagó o no, y que la red nunca lo vio.
   Si modificas algún dato, se indica que ya no hay resultado real.
8. **Modelo que decide:** el pre-entrenado (24 épocas) o la red del laboratorio, si ya se entrenó. Por
   defecto se usa la del laboratorio, para que el público vea "su" red.

### Umbrales de decisión (provisionales)

| Zona | Probabilidad de impago |
|---|---|
| ✓ Aprobar | menos de 15 % |
| ⚠ Revisión manual | de 15 % a menos de 40 % |
| ✕ Rechazar | 40 % o más |

Eran **valores provisionales** para que el simulador funcionara.

> **🔄 Reemplazados en la Fase 5:** ahora los umbrales vienen del [panel de decisión](05-fase-decision.md).
> Por defecto son los de menor costo elegidos con entrenamiento: aprobar < 12 %, revisión 12–25 %,
> rechazar ≥ 25 %. Desde el panel se puede abrir cualquier cliente de prueba en el simulador.

## Verificaciones realizadas

| Verificación | Resultado |
|---|---|
| Normalización JS = Python | En los 1.000 clientes la diferencia máxima es menor que 10⁻⁴ (el JSON guarda 5 decimales). |
| Regresión JS = scikit-learn | Las 200 probabilidades de prueba coinciden. |
| Pantalla = motor | Al cambiar la cuenta a "≥ 200 DM", la pantalla muestra 39,3 % y el motor, llamado aparte, da 39,3 %. |
| Interacciones | Listas, deslizador (instantáneo al arrastrar), clic en neurona (anillo + tabla de 8 filas + sesgo), ejemplos reales y selector de modelo: funcionan. |
| Conexión con el laboratorio | Tras 15 épocas en el laboratorio, el simulador ofrece "Laboratorio · época 15" y lo elige por defecto. |
| Proyector a 1280×720 | Pasa a 2 columnas (resultado arriba, red debajo); sin desbordamiento horizontal. |
| Pruebas y compilación | `npm test` 15/15; `npm run build` funciona. |

## Casos útiles para la exposición (modelo pre-entrenado)

| Cliente | Probabilidad | Decisión | Realidad |
|---|---|---|---|
| #1 (al abrir la pantalla) | 78,6 % | ✕ Rechazar | ✕ no pagó → **acierto** |
| #1 con cuenta "≥ 200 DM" | 39,3 % | ⚠ Revisión | — (modificado) |
| … y además duración 4 meses | 11,5 % | ✓ Aprobar | — (modificado) |
| #678 | 61,6 % | ✕ Rechazar | ✓ sí pagó → **error del modelo** |

El cliente #678 es un buen ejemplo honesto: la red se equivoca con clientes reales, y por eso existen la
revisión manual y el análisis de costos.

## Cómo probarlo

```powershell
npm run dev
```

Abre <http://localhost:5173/#/simulador> y prueba:
1. Observa el recorrido inicial y pulsa **↻ Repetir recorrido**.
2. Cambia *Estado de la cuenta corriente* a "≥ 200 DM…" y mira cómo baja la probabilidad.
3. Arrastra *Duración* al mínimo.
4. Haz clic en una neurona de la capa oculta 1 y lee su tabla de cálculo.
5. Pulsa **✓ Buen pagador real** varias veces: no todos son aprobados.
6. Entrena en el laboratorio, vuelve y elige "Laboratorio · época N".

## Qué debes entender para explicarlo

1. **El simulador hace la misma preparación que el notebook.** Un cliente nuevo se normaliza con la media y
   la desviación del entrenamiento.
2. **Propagación hacia adelante = una suma por neurona:** cada neurona multiplica, suma, agrega el sesgo y
   aplica su activación. La tabla de cálculo lo muestra con números reales.
3. **Aporte, no solo peso:** un peso grande no importa si la entrada es casi 0. Lo que llega a la neurona es
   peso × entrada.
4. **De probabilidad a decisión:** la red no decide; entrega una probabilidad. La decisión depende de los
   umbrales, que son una **decisión de negocio** (Fase 5).
5. **El modelo se equivoca:** con clientes reales de prueba hay aciertos y errores. Compararlo con la
   regresión logística muestra que ambos modelos suelen coincidir.
