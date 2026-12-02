# NeuroCrédito · ¿A quién le presta el banco?

Una **red neuronal escrita desde cero** en JavaScript aprende, en vivo y frente al público, a estimar el riesgo de que
un cliente no pague un crédito. Después esa probabilidad se convierte en una **decisión de negocio** (aprobar, revisar
o rechazar) eligiendo los umbrales que **le cuestan menos al banco**.

Proyecto de **Inteligencia de Negocios** · Institución Universitaria del Putumayo
**Equipo:** Kevin Erazo · Dayan Gómez · Sebastián Maigual

**Resultado principal:** en 200 clientes de prueba, el costo de los errores baja de **300** (aprobar a todos) a
**76,6** con la red y la política con revisión, y la mora entre los aprobados baja del 30 % al **7 %**.
**Resultado honesto:** la regresión logística ordena casi igual de bien (AUC 0,801 frente a 0,808 de la red).

---

## La forma más rápida de verla: un solo archivo

`dist/NeuroCredito.html` trae **todo adentro**: datos, modelos, gráficas y tipografías (0,8 MB).
**Se abre con doble clic**, en cualquier navegador moderno (Chrome, Edge, Firefox), sin instalar nada, sin servidor y
**sin internet**. Es el plan B para el día de la exposición: copiarlo a una memoria USB.

Si el archivo no existe todavía, se genera con:

```powershell
npm run build:unico
```

(necesita haber hecho antes la instalación de la sección siguiente).

---

## En internet: GitHub y GitHub Pages

El proyecto está en GitHub para que el equipo lo revise, lo pruebe y lo estudie.

- **Página publicada:** `https://USUARIO.github.io/mlp-bank/` (reemplazar `USUARIO` por la cuenta de GitHub).
  Abre en el celular o en cualquier PC. El archivo único se descarga en `https://USUARIO.github.io/mlp-bank/NeuroCredito.html`.
- **Se actualiza sola:** cada vez que se sube un cambio a la rama `main`, GitHub corre las 21 pruebas y, si pasan,
  vuelve a publicar la página (flujo en [.github/workflows/publicar.yml](.github/workflows/publicar.yml)). El avance
  se ve en la pestaña **Actions** del repositorio.

### Publicarlo por primera vez (una sola vez, lo hace quien crea el repositorio)

1. Crear una cuenta en <https://github.com> y un repositorio **nuevo y vacío** llamado `mlp-bank`
   (sin README, sin .gitignore, sin licencia: ya están aquí).
2. En la carpeta del proyecto, conectar y subir:

   ```powershell
   git remote add origin https://github.com/USUARIO/mlp-bank.git
   ```

   ```powershell
   git push -u origin main
   ```

   La primera vez Git abre una ventana para iniciar sesión en GitHub.
3. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. **Settings → Collaborators → Add people**: invitar a los demás integrantes (con su usuario o correo).
5. En la pestaña **Actions**, esperar a que termine "Publicar en GitHub Pages" (1–2 min). Si se activó Pages
   después del primer `push`, pulsar **Run workflow** para publicar.

> El repositorio puede ser **público** o **privado**. Con una cuenta gratis, GitHub Pages solo funciona en
> repositorios públicos; para privado hace falta el plan Pro, que es gratis con el
> [GitHub Student Developer Pack](https://education.github.com/pack).

### Para los demás integrantes

- **Solo ver la página:** abrir el enlace de GitHub Pages.
- **Estudiar el código sin instalar nada:** en el repositorio, botón **Code → Codespaces → Create codespace on main**.
  Se abre un VS Code en el navegador; en su terminal: `npm install`, luego `npm test` o `npm run dev`.
- **Trabajar en su computador:** instalar Node.js y Git, y luego:

  ```powershell
  git clone https://github.com/USUARIO/mlp-bank.git
  ```

  Después seguir la [instalación paso a paso](#instalación-paso-a-paso-para-desarrollar-o-modificar).
- **Subir un cambio:** `git add .`, `git commit -m "qué cambié"`, `git pull` y `git push`. Antes de subir, correr
  `npm test`: si una prueba falla, la página no se vuelve a publicar.

---

## Instalación paso a paso (para desarrollar o modificar)

### 1. Requisitos

| Programa | Versión probada | Para qué | Dónde |
|---|---|---|---|
| **Node.js** | 24.14 (con npm 11.9) | La aplicación web, las pruebas y el pre-entrenamiento | <https://nodejs.org> (versión LTS) |
| **Python** | 3.13 | Solo para el notebook de datos y `npm run verificar` | <https://www.python.org> |

Para ver y usar la aplicación **basta con Node.js**: los datos ya vienen procesados en `src/datos/`.

### 2. Instalar las dependencias web (una sola vez, necesita internet)

En PowerShell, dentro de la carpeta del proyecto:

```powershell
npm install
```

Instala Vite, D3 y las tipografías. Después de esto todo funciona **sin internet**.

### 3. Abrir la aplicación

```powershell
npm run dev
```

Luego abrir <http://localhost:5173> en el navegador y **deslizar hacia abajo**. Para detenerla: `Ctrl + C` en la
terminal.

### 4. Entorno de Python (opcional: notebook y verificación de cifras)

Crear el entorno virtual e instalar las librerías (una sola vez, necesita internet):

```powershell
python -m venv .venv
```

```powershell
.\.venv\Scripts\python.exe -m pip install -r notebooks\requirements.txt
```

Abrir el notebook de datos (el dataset ya está copiado en `datos_crudos/`, no necesita internet):

```powershell
.\.venv\Scripts\jupyter.exe notebook notebooks\01_datos_y_linea_base.ipynb
```

---

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Abre la aplicación en <http://localhost:5173> |
| `npm test` | 21 pruebas automáticas de la red (XOR, gradiente analítico = numérico, métricas, política) |
| `npm run verificar` | Recalcula en Python, por otro camino, las **62 cifras** de la exposición (necesita `.venv`) |
| `npm run build` | Versión compilada en `dist/` (`index.html` + carpeta `assets/`; se sirve con `npm run preview`) |
| `npm run build:unico` | Lo mismo y además **`dist/NeuroCredito.html`**, un solo archivo que se abre con doble clic |
| `npm run preentrenar` | Vuelve a entrenar el modelo de respaldo (épocas elegidas con validación cruzada: 24; semilla 42) y lo guarda en `src/datos/` |

---

## La aplicación

Una sola página oscura que se lee de arriba abajo, como un reportaje. El menú de arriba marca el capítulo actual y
una barra muestra cuánto falta. Al fondo, los 1.000 clientes del dataset se dibujan como puntos que cambian de forma
en cada capítulo. El botón **A+** agranda todo para el proyector.

| # | Capítulo | Qué se ve |
|---|---|---|
| — | Portada | La pregunta de negocio, 4 cifras y el equipo |
| 01 | El reto | 30 de cada 100 no pagan, la matriz de costos (5 a 1) y por qué el umbral es 1/6 y no 50 % |
| 02 | Los datos | Las 8 variables, cómo entra cada dato a la red (z-score) y lo que quedó fuera por ética |
| 03 | La red aprende | Laboratorio: la red 8 → 6 → 4 → 1 (87 parámetros) entrena en vivo; pérdida, exactitud, separación |
| 04 | Un cliente | Simulador: un cliente recorre la red capa por capa hasta su probabilidad y su decisión |
| 05 | Decisión | Política aprobar / revisar / rechazar, indicadores de negocio, matriz, métricas y costo |
| 06 | Comparación | Red vs. regresión logística: curva ROC y tabla |
| 07 | Equidad | Auditoría por edad con la regla de los 4/5 |
| 08 | Conclusiones | Costo de cada forma de decidir y cinco ideas para llevarse |

**Para la exposición:** [GUION_EXPOSICION.md](GUION_EXPOSICION.md) (explicación detallada, reparto por capítulos,
guion, cifras verificadas, riesgos, preguntas difíciles y lista para el día).

---

## Datos

**Statlog German Credit** (UCI, id 144): 1.000 créditos de un banco alemán, 30 % con impago, montos en **marcos
alemanes (DM)** sin conversión. Los textos de las categorías se corrigieron con la versión de **Grömping (2019,
"South German Credit", UCI 573)**, porque la original los tenía cruzados. La red usa 8 variables; sexo, estado civil y
nacionalidad no se usan por ética, y la edad solo se usa para auditar la equidad. Partición 800 entrenamiento / 200
prueba, estratificada, con semilla fija.

---

## Estado del proyecto

| Fase | Estado | Documento |
|---|---|---|
| 0. Planificación | ✅ aprobada | [docs/00-plan.md](docs/00-plan.md) |
| 1. Datos y línea base | ✅ aprobada | [docs/01-fase-datos.md](docs/01-fase-datos.md) |
| 2. Motor MLP | ✅ aprobada | [docs/02-fase-motor.md](docs/02-fase-motor.md) |
| 3. Laboratorio de entrenamiento | ✅ aprobada | [docs/03-fase-laboratorio.md](docs/03-fase-laboratorio.md) |
| 4. Simulador de cliente | ✅ aprobada | [docs/04-fase-simulador.md](docs/04-fase-simulador.md) |
| 5. Panel de decisión BI | ✅ aprobada | [docs/05-fase-decision.md](docs/05-fase-decision.md) |
| 6. Inicio, datos, pulido y página única 🔄 | ✅ aprobada | [docs/06-fase-inicio-datos-tour.md](docs/06-fase-inicio-datos-tour.md) · [docs/06-rediseno-pagina-unica.md](docs/06-rediseno-pagina-unica.md) |
| 7. Cierre: un solo archivo, README y revisión | ✅ aprobada | [docs/07-fase-cierre.md](docs/07-fase-cierre.md) |

Registro de decisiones y cambios: [docs/BITACORA.md](docs/BITACORA.md).

---

## Estructura

```
index.html        página base
src/main.js       arma la página: monta los capítulos en orden
src/pagina.js     menú que sigue el scroll, barra de progreso y aparición suave
src/fondo.js      fondo animado con los 1.000 clientes
src/estado.js     estado compartido y avisos entre capítulos
src/tema.js       colores (paleta validada para daltonismo) y formatos numéricos
src/nn/           red neuronal, métricas, preprocesamiento, regresión y política (sin librerías)
src/graficas/     gráficas con D3 (red, curvas, separación, medidor, política, matriz, costo, ROC, …)
src/modulos/      capítulos (inicio, datos, laboratorio, simulador, decisión, cierre)
src/estilos/      CSS (tema oscuro; pagina.css es la maquetación)
src/datos/        JSON que usa la web (los generan el notebook y el pre-entrenamiento)
notebooks/        preparación de datos y línea base (Python)
datos_crudos/     copias locales de los datasets
scripts/          pre-entrenamiento, verificación de cifras y versión en un solo archivo
tests/            pruebas automáticas
docs/             plan, una página por fase y bitácora
documentos/       documentos Word para la exposición y sus capturas (scripts/capturas.mjs)
.github/          publicación automática en GitHub Pages
GUION_EXPOSICION.md  documento de apoyo y guion de la exposición
```

## Problemas comunes

| Problema | Solución |
|---|---|
| `npm` no se reconoce | Instalar Node.js y abrir una terminal nueva. |
| El puerto 5173 está ocupado | Vite usa el siguiente libre (5174…); la terminal dice cuál. |
| `npm run verificar` dice que no encuentra `.venv` | Crear el entorno como en el paso 4. |
| PowerShell no deja ejecutar `Activate.ps1` | No hace falta activarlo: los comandos de arriba llaman directo a `.venv\Scripts\python.exe`. |
| La página de `dist/index.html` sale en blanco al abrirla con doble clic | Esa versión necesita servidor (`npm run preview`). Para doble clic usar `dist/NeuroCredito.html`. |
