"""
Verificación independiente de las cifras de la exposición
=========================================================

Recalcula con Python (pandas, numpy, scikit-learn), SIN usar el código
JavaScript de la app, las cifras que se citan en la exposición y en
GUION_EXPOSICION.md. Si alguna no coincide, termina con error.

Uso (desde la carpeta del proyecto):
    .venv\\Scripts\\python.exe scripts\\verificar_cifras.py
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix, roc_auc_score

RAIZ = Path(__file__).resolve().parent.parent
DATOS = RAIZ / "src" / "datos"
leer = lambda nombre: json.loads((DATOS / nombre).read_text(encoding="utf-8"))

clientes = leer("clientes.json")
prep = leer("preprocesamiento.json")
base = leer("linea_base.json")
pre = leer("modelo_preentrenado.json")
crudo = pd.read_csv(RAIZ / "datos_crudos" / "german_credit.csv")

df = pd.DataFrame(clientes)
ent = df[df.conjunto == "entrenamiento"].reset_index(drop=True)
pru = df[df.conjunto == "prueba"].reset_index(drop=True)
X_ent, y_ent = np.array(ent.x.tolist()), ent.malo.to_numpy()
X_pru, y_pru = np.array(pru.x.tolist()), pru.malo.to_numpy()

resultados = []


def revisar(nombre, esperado, obtenido, tolerancia=0.0):
    """Compara un número (o texto) esperado con el recalculado."""
    if isinstance(esperado, (int, float)) and not isinstance(esperado, bool):
        ok = abs(float(obtenido) - float(esperado)) <= tolerancia + 1e-12
    else:
        ok = esperado == obtenido
    resultados.append((ok, nombre, esperado, obtenido))


# ------------------------------------------------------------------
# 1. Datos
# ------------------------------------------------------------------
revisar("Clientes en total", 1000, len(df))
revisar("Malos pagadores en el CSV original de UCI (clase 2)", 300, int((crudo["class"] == 2).sum()))
revisar("Malos pagadores en clientes.json", 300, int(df.malo.sum()))
revisar("Clientes de entrenamiento / prueba", "800/200", f"{len(ent)}/{len(pru)}")
revisar("Malos en entrenamiento / prueba (estratificado)", "240/60", f"{y_ent.sum()}/{y_pru.sum()}")
revisar("La etiqueta coincide con el CSV original, cliente por cliente", True,
        bool((df.sort_values("id").malo.to_numpy() == (crudo["class"] == 2).astype(int).to_numpy()).all()))
claves = [v["clave"] for v in prep["variables"]]
revisar("Entradas de la red", 8, len(claves))
revisar("Sin variables sensibles en las entradas (sexo, estado civil, extranjero, edad)", True,
        not any(k in claves for k in ("estado_civil_sexo", "trabajador_extranjero", "edad")))

# Tasas de impago por categoría de la cuenta corriente (entrenamiento)
cuenta = next(v for v in prep["variables"] if v["clave"] == "cuenta")
tasas = ent.assign(c=ent.original.map(lambda o: o["cuenta"])).groupby("c").malo.mean()
revisar("Impago 'sin cuenta corriente' (A11)", 0.48, round(tasas["A11"], 2))
revisar("Impago 'saldo ≥ 200 DM' (A14)", 0.12, round(tasas["A14"], 2))

# Normalización: media y desviación solo con entrenamiento, y el x exportado
error_max = 0.0
for i, v in enumerate(prep["variables"]):
    if v["tipo"] == "numerica":
        valores = ent.original.map(lambda o: o[v["clave"]]).astype(float)
        if v["transformacion"] == "log":
            valores = np.log(valores)
    else:
        codigos = {c["codigo"]: c["valor"] for c in v["categorias"]}
        valores = ent.original.map(lambda o: codigos[o[v["clave"]]]).astype(float)
    revisar(f"Media de entrenamiento de «{v['clave']}»", v["media"], valores.mean(), 1e-4)
    revisar(f"Desviación de entrenamiento de «{v['clave']}»", v["desviacion"], valores.std(ddof=0), 1e-4)
    z = (valores - v["media"]) / v["desviacion"]
    error_max = max(error_max, float(np.abs(z.to_numpy() - X_ent[:, i]).max()))
revisar("z exportado = z recalculado (error máximo)", 0, error_max, 1e-4)

# ------------------------------------------------------------------
# 2. Regresión logística (línea base)
# ------------------------------------------------------------------
rl = LogisticRegression(C=base["regresion_logistica"]["C"], max_iter=5000).fit(X_ent, y_ent)
p_rl = rl.predict_proba(X_pru)[:, 1]
p_rl_json = pru.id.map(lambda i: base["regresion_logistica"]["probabilidades_prueba"][str(i)]).to_numpy()
revisar("Regresión: probabilidades re-entrenadas = las del JSON", 0, np.abs(p_rl - p_rl_json).max(), 1e-3)
revisar("Regresión: AUC de prueba", 0.801, round(roc_auc_score(y_pru, p_rl_json), 3))
revisar("Regresión: parámetros (8 coeficientes + intercepto)", 9, rl.coef_.size + rl.intercept_.size)

# ------------------------------------------------------------------
# 3. Red neuronal pre-entrenada: propagación hacia adelante con numpy
#    (independiente del motor JavaScript)
# ------------------------------------------------------------------
def red_numpy(X, capas):
    a = X
    for k, capa in enumerate(capas):
        z = a @ np.array(capa["W"]).T + np.array(capa["b"])
        a = 1 / (1 + np.exp(-z)) if k == len(capas) - 1 else np.tanh(z)
    return a[:, 0]


capas = pre["modelo"]["capas"]
p_red = red_numpy(X_pru, capas)
p_red_json = pru.id.map(lambda i: pre["probabilidades_prueba"][str(i)]).to_numpy()
revisar("Red: numpy = probabilidades guardadas por el motor JS", 0, np.abs(p_red - p_red_json).max(), 1e-4)
revisar("Red: parámetros (76 pesos + 11 sesgos)", 87, sum(np.array(c["W"]).size + len(c["b"]) for c in capas))
revisar("Red: épocas elegidas con validación cruzada", 24, pre["epocas_elegidas_validacion_cruzada"])
revisar("Red: AUC de prueba", 0.808, round(roc_auc_score(y_pru, p_red), 3))


def costo_umbral(y, p, u):
    vn, fp, fn, vp = confusion_matrix(y, (p >= u).astype(int), labels=[0, 1]).ravel()
    return 5 * fn + 1 * fp, (vp + vn) / len(y)


revisar("Red: exactitud con umbral 50 %", 0.765, costo_umbral(y_pru, p_red, 0.5)[1])
revisar("Red: costo con umbral 50 %", 167, costo_umbral(y_pru, p_red, 0.5)[0])
revisar("Red: costo con la regla 1/6", 108, costo_umbral(y_pru, p_red, 1 / 6)[0])
revisar("Red: costo con su umbral de entrenamiento (17 %)", 113, costo_umbral(y_pru, p_red, 0.17)[0])
revisar("Regresión: costo con su umbral de entrenamiento (22 %)", 107, costo_umbral(y_pru, p_rl_json, 0.22)[0])
revisar("Aprobar a todos: costo", 300, costo_umbral(y_pru, p_red, 1.01)[0])
revisar("Aprobar a todos: exactitud", 0.70, costo_umbral(y_pru, p_red, 1.01)[1])

historia = pd.DataFrame(pre["historia"])
revisar("Sobreajuste: época con menor pérdida de prueba", 31, int(historia.perdida_prueba.idxmin()))
revisar("Época 200: pérdida de entrenamiento", 0.43841, historia.perdida_entrenamiento[200])
revisar("Época 200: pérdida de prueba", 0.50478, historia.perdida_prueba[200])

# ------------------------------------------------------------------
# 4. Política con revisión manual (umbrales elegidos con entrenamiento)
# ------------------------------------------------------------------
p_oof = ent.id.map(lambda i: pre["probabilidades_validacion_cruzada"][str(i)]).to_numpy()


def politica(y, p, a, r, c_rev=0.2):
    aprobar, rechazar = p < a, p >= r
    revision = ~aprobar & ~rechazar
    costo = 5 * (aprobar & (y == 1)).sum() + 1 * (rechazar & (y == 0)).sum() + c_rev * revision.sum()
    return {"costo": round(float(costo), 1), "aprobar": int(aprobar.sum()), "revision": int(revision.sum()),
            "rechazar": int(rechazar.sum()), "malos_aprobados": int((aprobar & (y == 1)).sum()),
            "malos_detenidos": float(1 - (aprobar & (y == 1)).sum() / (y == 1).sum()),
            "precision": float((rechazar & (y == 1)).sum() / max(1, rechazar.sum())),
            "exactitud_auto": float(((aprobar & (y == 0)).sum() + (rechazar & (y == 1)).sum()) / max(1, (aprobar | rechazar).sum()))}


def mejor(y, p, capacidad, c_rev=0.2):
    mejor_res = None
    for a in range(1, 100):
        for r in range(a, 100):
            res = politica(y, p, a / 100, r / 100, c_rev)
            if res["revision"] > capacidad * len(y):
                continue
            clave = (res["costo"], r - a)
            if mejor_res is None or clave < mejor_res[0]:
                mejor_res = (clave, a / 100, r / 100)
    return mejor_res[1], mejor_res[2]


a, r = mejor(y_ent, p_oof, 0.2)
revisar("Umbrales por defecto (capacidad 20 %)", "12%/25%", f"{a:.0%}/{r:.0%}")
pol = politica(y_pru, p_red, a, r)
revisar("Política por defecto: aprobados / revisión / rechazados", "57/48/95",
        f"{pol['aprobar']}/{pol['revision']}/{pol['rechazar']}")
revisar("Política por defecto: costo en prueba", 76.6, pol["costo"])
revisar("Política por defecto: mora de aprobados (4 de 57)", round(4 / 57, 3), round(pol["malos_aprobados"] / pol["aprobar"], 3))
revisar("Política por defecto: malos detenidos", 0.93, round(pol["malos_detenidos"], 2))
revisar("Política por defecto: precisión de los rechazos", 0.51, round(pol["precision"], 2))
revisar("Política por defecto: exactitud de decisiones automáticas", 0.66, round(pol["exactitud_auto"], 2))
pol_rl = politica(y_pru, p_rl_json, a, r)
revisar("Regresión con la misma política: costo", 74.8, pol_rl["costo"])
a0, r0 = mejor(y_ent, p_oof, 0.0)
revisar("Capacidad 0 %: umbral único", "17%/17%", f"{a0:.0%}/{r0:.0%}")
revisar("Capacidad 30 %: costo en prueba", 61.8, politica(y_pru, p_red, *mejor(y_ent, p_oof, 0.3))["costo"])
revisar("Capacidad 10 %: costo en prueba", 99.2, politica(y_pru, p_red, *mejor(y_ent, p_oof, 0.1))["costo"])
sin_limite = politica(y_ent, p_oof, *mejor(y_ent, p_oof, 1.0))
revisar("Sin límite de capacidad: % revisado en entrenamiento (todos)", 1.0, round(sin_limite["revision"] / len(y_ent), 2))

# ------------------------------------------------------------------
# 5. Auditoría de equidad por edad (umbrales por defecto)
# ------------------------------------------------------------------
def equidad(tabla, p):
    jov = (tabla.edad < 25).to_numpy()
    aprob = p < a
    tasa_j, tasa_m = aprob[jov].mean(), aprob[~jov].mean()
    buenos = (tabla.malo == 0).to_numpy()
    rech = p >= r
    return int(jov.sum()), tasa_j / tasa_m, rech[jov & buenos].mean(), rech[~jov & buenos].mean()


n_j, razon, br_j, br_m = equidad(pru, p_red)
revisar("Equidad (prueba): jóvenes < 25 años", 39, n_j)
revisar("Equidad (prueba): razón de aprobación jóvenes/mayores", 0.67, round(razon, 2))
revisar("Equidad (prueba): buenos rechazados jóvenes", 0.40, round(br_j, 2))
revisar("Equidad (prueba): buenos rechazados mayores (39 de 120 = 32,5 %)", 0.325, br_m, 1e-9)
p_todos = red_numpy(np.array(df.x.tolist()), capas)
n_j, razon, br_j, br_m = equidad(df, p_todos)
revisar("Equidad (todos): jóvenes < 25 años", 149, n_j)
revisar("Equidad (todos): razón de aprobación jóvenes/mayores", 0.58, round(razon, 2))

# ------------------------------------------------------------------
# Resumen
# ------------------------------------------------------------------
fallas = [x for x in resultados if not x[0]]
for ok, nombre, esperado, obtenido in resultados:
    marca = "OK " if ok else "XX "
    if isinstance(obtenido, (float, np.floating)):
        obtenido = round(float(obtenido), 5)
    print(f"{marca} {nombre}: esperado {esperado} · obtenido {obtenido}")
print(f"\n{len(resultados) - len(fallas)} de {len(resultados)} cifras verificadas.")
sys.exit(1 if fallas else 0)
