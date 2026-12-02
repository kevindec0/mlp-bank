// =============================================================
// Perceptrón multicapa (MLP) escrito desde cero
// -------------------------------------------------------------
// Arquitectura por defecto: 8 entradas → 6 → 4 → 1 salida.
//
//   Capas ocultas:  a = tanh(z)       (valores entre −1 y +1)
//   Capa de salida: p = sigmoide(z)   (probabilidad de impago, 0 a 1)
//   donde z = Σ (peso · entrada) + sesgo
//
// Cómo se guardan los pesos de una capa:
//   W[j][i] = peso de la conexión que va de la neurona i de la capa
//             anterior a la neurona j de esta capa.
//   b[j]    = sesgo (bias) de la neurona j.
//
// Aprendizaje:
//   1. Propagación hacia adelante: calcular la predicción p.
//   2. Pérdida (entropía cruzada binaria): qué tan mal predijo.
//   3. Retropropagación: cuánto contribuyó cada peso al error (gradiente).
//   4. Descenso de gradiente: mover cada peso un poco en contra del gradiente.
// =============================================================

import { crearAleatorio, barajar } from './aleatorio.js';

export const sigmoide = (z) => 1 / (1 + Math.exp(-z));

// Evita log(0) cuando la red está "muy segura" y se equivoca.
const EPSILON = 1e-12;

export class RedNeuronal {
  /**
   * @param {number[]} tamanos  neuronas por capa, incluida la de entrada
   * @param {number}   semilla  fija los pesos iniciales y el barajado
   */
  constructor(tamanos = [8, 6, 4, 1], semilla = 42) {
    this.tamanos = tamanos;
    this.semilla = semilla;
    this.aleatorio = crearAleatorio(semilla);
    this.epoca = 0;
    this.capas = [];

    // Inicialización de Xavier/Glorot: pesos aleatorios pequeños en
    // [−límite, +límite]. Si fueran todos iguales (por ejemplo 0), todas
    // las neuronas aprenderían lo mismo. Si fueran muy grandes, tanh se
    // saturaría y el aprendizaje sería lento.
    for (let l = 1; l < tamanos.length; l++) {
      const nEntradas = tamanos[l - 1];
      const nSalidas = tamanos[l];
      const limite = Math.sqrt(6 / (nEntradas + nSalidas));
      const W = [];
      for (let j = 0; j < nSalidas; j++) {
        const fila = [];
        for (let i = 0; i < nEntradas; i++) fila.push((this.aleatorio() * 2 - 1) * limite);
        W.push(fila);
      }
      const b = new Array(nSalidas).fill(0); // los sesgos empiezan en 0
      this.capas.push({ W, b });
    }
  }

  /** Total de pesos y sesgos (87 para 8-6-4-1). */
  get numParametros() {
    return this.capas.reduce((suma, c) => suma + c.W.length * c.W[0].length + c.b.length, 0);
  }

  // -----------------------------------------------------------
  // 1. Propagación hacia adelante
  // -----------------------------------------------------------
  /**
   * Pasa un cliente por la red, capa por capa.
   * @param {number[]} x  las 8 entradas normalizadas
   * @returns {{activaciones: number[][], sumas: number[][]}}
   *   activaciones[0] = x, activaciones[1] = capa oculta 1, …, la última = [p]
   *   sumas[l] = valores z de la capa l+1 (antes de la activación)
   */
  propagar(x) {
    const activaciones = [x];
    const sumas = [];
    let entrada = x;
    this.capas.forEach((capa, l) => {
      const esSalida = l === this.capas.length - 1;
      const z = [];
      const a = [];
      for (let j = 0; j < capa.W.length; j++) {
        let suma = capa.b[j];
        for (let i = 0; i < entrada.length; i++) suma += capa.W[j][i] * entrada[i];
        z.push(suma);
        a.push(esSalida ? sigmoide(suma) : Math.tanh(suma));
      }
      sumas.push(z);
      activaciones.push(a);
      entrada = a;
    });
    return { activaciones, sumas };
  }

  /** Probabilidad de impago de un cliente. */
  predecir(x) {
    const { activaciones } = this.propagar(x);
    return activaciones[activaciones.length - 1][0];
  }

  // -----------------------------------------------------------
  // 2. Pérdida: entropía cruzada binaria
  // -----------------------------------------------------------
  /**
   * Pérdida promedio en un conjunto de clientes.
   *   pérdida = −[ y·log(p) + (1 − y)·log(1 − p) ]
   * Si el cliente es malo (y = 1) y la red dice p = 0,9 → pérdida baja (0,11).
   * Si es malo y la red dice p = 0,1 → pérdida alta (2,30).
   * Con l2 > 0 se suma (l2/2)·Σ peso², que castiga los pesos grandes.
   */
  perdida(X, y, l2 = 0) {
    let total = 0;
    for (let n = 0; n < X.length; n++) {
      const p = Math.min(Math.max(this.predecir(X[n]), EPSILON), 1 - EPSILON);
      total += -(y[n] * Math.log(p) + (1 - y[n]) * Math.log(1 - p));
    }
    let penalizacion = 0;
    if (l2 > 0) {
      for (const capa of this.capas) for (const fila of capa.W) for (const w of fila) penalizacion += w * w;
    }
    return total / X.length + (l2 / 2) * penalizacion;
  }

  // -----------------------------------------------------------
  // 3. Retropropagación (backpropagation)
  // -----------------------------------------------------------
  /**
   * Gradiente de la pérdida de UN cliente respecto a cada peso y sesgo.
   *
   * La idea: el error se calcula en la salida y se "reparte" hacia atrás.
   * delta = cuánto cambia la pérdida si cambia la z de esa neurona.
   *   · Salida (sigmoide + entropía cruzada):  delta = p − y
   *   · Capa oculta (tanh):  delta_i = (Σ_j W[j][i] · delta_j) · (1 − a_i²)
   *     (1 − a²) es la derivada de tanh.
   * Con delta, el gradiente de cada peso es: delta_j · (entrada i).
   */
  gradientesCliente(x, y) {
    const { activaciones } = this.propagar(x);
    const L = this.capas.length;
    const grad = this.capas.map((c) => ({
      W: c.W.map((fila) => fila.map(() => 0)),
      b: c.b.map(() => 0),
    }));

    let delta = [activaciones[L][0] - y]; // error en la neurona de salida
    for (let l = L - 1; l >= 0; l--) {
      const entrada = activaciones[l];
      const capa = this.capas[l];
      for (let j = 0; j < delta.length; j++) {
        grad[l].b[j] = delta[j];
        for (let i = 0; i < entrada.length; i++) grad[l].W[j][i] = delta[j] * entrada[i];
      }
      if (l > 0) {
        // Repartir el error hacia la capa anterior (que usa tanh).
        delta = entrada.map((a, i) => {
          let suma = 0;
          for (let j = 0; j < delta.length; j++) suma += capa.W[j][i] * delta[j];
          return suma * (1 - a * a);
        });
      }
    }
    return grad;
  }

  /** Gradiente promedio de un grupo de clientes (+ término L2). */
  gradientes(X, y, l2 = 0) {
    const total = this.capas.map((c) => ({
      W: c.W.map((fila) => fila.map(() => 0)),
      b: c.b.map(() => 0),
    }));
    for (let n = 0; n < X.length; n++) {
      const g = this.gradientesCliente(X[n], y[n]);
      g.forEach((gc, l) => {
        gc.W.forEach((fila, j) => fila.forEach((v, i) => (total[l].W[j][i] += v / X.length)));
        gc.b.forEach((v, j) => (total[l].b[j] += v / X.length));
      });
    }
    if (l2 > 0) {
      total.forEach((gc, l) =>
        gc.W.forEach((fila, j) => fila.forEach((_, i) => (fila[i] += l2 * this.capas[l].W[j][i])))
      );
    }
    return total;
  }

  // -----------------------------------------------------------
  // 4. Descenso de gradiente con mini-lotes
  // -----------------------------------------------------------
  /** Un paso: peso ← peso − tasa · gradiente. */
  paso(X, y, tasa, l2 = 0) {
    const g = this.gradientes(X, y, l2);
    this.capas.forEach((capa, l) => {
      capa.W.forEach((fila, j) => fila.forEach((_, i) => (fila[i] -= tasa * g[l].W[j][i])));
      capa.b.forEach((_, j) => (capa.b[j] -= tasa * g[l].b[j]));
    });
  }

  /**
   * Una época = la red ve a todos los clientes de entrenamiento una vez,
   * en orden aleatorio y en grupos (mini-lotes) de `tamLote`.
   * Tras cada mini-lote se actualizan los pesos.
   * @returns {number} pérdida promedio en entrenamiento al final de la época
   */
  entrenarEpoca(X, y, { tasa = 0.05, tamLote = 32, l2 = 0 } = {}) {
    const orden = barajar([...X.keys()], this.aleatorio);
    for (let inicio = 0; inicio < orden.length; inicio += tamLote) {
      const indices = orden.slice(inicio, inicio + tamLote);
      this.paso(indices.map((k) => X[k]), indices.map((k) => y[k]), tasa, l2);
    }
    this.epoca++;
    return this.perdida(X, y, l2);
  }

  // -----------------------------------------------------------
  // Guardar y cargar
  // -----------------------------------------------------------
  exportar() {
    return {
      tamanos: this.tamanos,
      semilla: this.semilla,
      epoca: this.epoca,
      capas: this.capas.map((c) => ({ W: c.W.map((f) => [...f]), b: [...c.b] })),
    };
  }

  static importar(datos) {
    const red = new RedNeuronal(datos.tamanos, datos.semilla);
    red.epoca = datos.epoca ?? 0;
    red.capas = datos.capas.map((c) => ({ W: c.W.map((f) => [...f]), b: [...c.b] }));
    return red;
  }
}
