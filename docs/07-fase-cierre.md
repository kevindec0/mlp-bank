# Fase 7 · Cierre: un solo archivo, README y revisión final

> **Estado:** ✅ aprobada el 2026-12-02. Proyecto cerrado.
> **Archivos principales:** [scripts/un-archivo.mjs](../scripts/un-archivo.mjs), [README.md](../README.md)

## Qué se hizo

| Archivo | Cambio |
|---|---|
| `scripts/un-archivo.mjs` | 🆕 Toma lo que deja `vite build` y lo mete todo en **`dist/NeuroCredito.html`**: JavaScript, CSS y tipografías (en base64). Sin dependencias nuevas. |
| `package.json` | 🆕 `npm run build:unico` (compila y arma el archivo único). Se declara `d3-transition` (ver el error de abajo). |
| `src/main.js` | Importa `d3-transition` de forma explícita. |
| `vite.config.js` | Sin el código de precarga de módulos: con un solo archivo no hace falta y así no queda ningún `fetch`. |
| `README.md` | Reescrito: resultado, archivo único, instalación paso a paso, comandos, capítulos, datos, estructura y problemas comunes. |
| `GUION_EXPOSICION.md` | Plan B = el archivo único en una USB; nueva fila "no hay internet"; lista del día y comandos al día. |

## El archivo único

- **Tamaño:** 0,80 MB.
- **Cómo se abre:** doble clic. Un `<script type="module">` escrito dentro del HTML sí corre al abrir el archivo con
  `file://`; los módulos en archivos aparte no (por eso `dist/index.html` necesita servidor).
- **Tipografías:** solo las latinas (latin y latin-ext). Las de cirílico, griego y vietnamita se omiten: el español no
  las usa. Son 6 incrustadas y 9 omitidas.
- **Sin red:** el archivo no tiene ningún `fetch` ni `XMLHttpRequest`, y las únicas direcciones `http://` que contiene
  son los espacios de nombres de SVG y XML de D3, que no se descargan.

## Error encontrado: la versión compilada no funcionaba

Al abrir por primera vez la versión compilada, la página se cortaba después del capítulo 03 con
`selectAll(...).interrupt is not a function`.

- **Causa:** `.transition()` e `.interrupt()` los agrega a D3 el módulo `d3-transition` **solo al importarse** (efecto
  secundario). El paquete `d3` se declara "sin efectos secundarios", y la compilación de Vite (Rollup) descartó ese
  módulo porque no se usaba ninguna de sus funciones por nombre. En modo desarrollo no se descarta nada, por eso
  nunca se había visto.
- **Arreglo:** `import 'd3-transition'` en `src/main.js` y la dependencia declarada en `package.json` (ya venía
  instalada con d3, versión 3.0.2).
- **Lección:** probar la versión compilada, no solo el servidor de desarrollo. Esta fase existe para eso.

## Verificación

| Qué | Resultado |
|---|---|
| Pruebas | `npm test`: **21/21** |
| Cifras | `npm run verificar`: **62/62** |
| Archivo único con `file://` | Abierto con Microsoft Edge sin ventana (`--headless --dump-dom`): **0 errores de consola**, los 9 bloques montados (portada y capítulos 01–08), 11 gráficas SVG |
| Cifras en el archivo único | Capítulo 05: aprobados 57 (28,5 %), revisión 48, rechazados 95, mora 7,0 %, costo **76,6**. Capítulo 08: barras **300 · 167 · 108 · 76,6** |
| Tipografías | Captura del archivo único: Space Grotesk en títulos, Inter en el texto, degradado del título correcto |
| Servidor de desarrollo | Sigue funcionando con el import nuevo (9 bloques, sin errores) |

**Límites:**

- La prueba sin internet es indirecta. Se abrió el archivo desde el disco y se revisó que no pida nada a la red, pero
  no se desconectó el equipo. Para estar seguros: abrir `NeuroCredito.html` con el wifi apagado.
- No se probó en una "máquina limpia" (otro computador). El archivo único no necesita nada instalado, así que es la
  vía recomendada. Para desarrollar en otro equipo están los pasos del README.
- El panel del navegador de Claude no abre archivos locales de este tamaño, por eso se usó Edge sin ventana.

## Cómo probarlo

1. `npm run build:unico`.
2. Apagar el wifi.
3. Abrir `dist/NeuroCredito.html` con doble clic y recorrer la página. En el 03, **▶ Entrenar**.
4. Copiarlo a una USB y abrirlo en otro computador.
