// Juegos de la sala: solo las reglas. Tablero de 10 x 20; cada celda guarda un color (0 es vacío).
export const AN = 10, AL = 20;
export const COLORES = ["#000000", "#38c6ff", "#F2B441", "#a06bff", "#35d07f", "#ff5a52", "#3f7bf0", "#ff8a2a", "#ffffff"];
const PZ = [[[0, 1], [1, 1], [2, 1], [3, 1]], [[1, 0], [2, 0], [1, 1], [2, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 1], [2, 1]], [[2, 0], [0, 1], [1, 1], [2, 1]]];
const LADO = [4, 0, 3, 3, 3, 3, 3];

export class Tetris {
  constructor() { this.t = new Uint8Array(AN * AL); this.puntos = 0; this.lineas = 0; this.nivel = 1; this.fin = false; this.bolsa = []; this.sig = this.saca(); this.reloj = 0; this.posa = 0; this.nueva(); }
  saca() { if (!this.bolsa.length) { this.bolsa = [0, 1, 2, 3, 4, 5, 6]; for (let i = 6; i; i--) { const j = Math.random() * (i + 1) | 0; [this.bolsa[i], this.bolsa[j]] = [this.bolsa[j], this.bolsa[i]]; } } return this.bolsa.pop(); }
  nueva() { this.k = this.sig; this.sig = this.saca(); this.f = PZ[this.k].map((c) => c.slice()); this.x = 3; this.y = this.k ? 0 : -1; this.posa = 0; if (this.choca(this.f, this.x, this.y)) this.fin = true; }
  choca(f, x, y) { return f.some(([a, b]) => { const i = a + x, j = b + y; return i < 0 || i >= AN || j >= AL || (j >= 0 && this.t[j * AN + i]); }); }
  mueve(d) { if (!this.choca(this.f, this.x + d, this.y)) { this.x += d; this.posa = 0; } }
  gira() { const n = LADO[this.k]; if (!n) return; const g = this.f.map(([a, b]) => [n - 1 - b, a]); for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0], [-1, -1], [1, -1]]) if (!this.choca(g, this.x + dx, this.y + dy)) { this.f = g; this.x += dx; this.y += dy; this.posa = 0; return; } }
  baja(mano) { if (this.choca(this.f, this.x, this.y + 1)) return false; this.y++; this.reloj = 0; if (mano) this.puntos++; return true; }
  cae() { while (!this.choca(this.f, this.x, this.y + 1)) { this.y++; this.puntos += 2; } this.fija(); }
  fija() {
    for (const [a, b] of this.f) { if (b + this.y < 0) { this.fin = true; return; } this.t[(b + this.y) * AN + a + this.x] = this.k + 1; }
    const filas = []; for (let j = 0; j < AL; j++) { const f = this.t.subarray(j * AN, j * AN + AN); if (!f.every(Boolean)) filas.push(...f); }
    const n = AL - filas.length / AN; if (n) { this.t = Uint8Array.from([...new Array(n * AN).fill(0), ...filas]); this.lineas += n; this.puntos += [0, 100, 300, 500, 800][n] * this.nivel; this.nivel = 1 + (this.lineas / 10 | 0); }
    this.reloj = 0; this.nueva();
  }
  accion(a) { if (this.fin) return; a === "izq" ? this.mueve(-1) : a === "der" ? this.mueve(1) : a === "arr" ? this.gira() : a === "aba" ? this.baja(true) : a === "cae" && this.cae(); }
  tick(dt) { if (this.fin) return; this.reloj += dt; const paso = Math.max(.05, .8 * .82 ** (this.nivel - 1)); if (this.choca(this.f, this.x, this.y + 1)) { this.posa += dt; if (this.posa > .5) this.fija(); } else while (this.reloj > paso && !this.fin) { this.reloj -= paso; if (!this.choca(this.f, this.x, this.y + 1)) this.y++; else break; } }
  /** Celdas para dibujar: [x, y, color, tamaño]. La sombra es más chica. */
  celdas() {
    const L = []; this.t.forEach((c, i) => c && L.push([i % AN, i / AN | 0, c, 1])); if (this.fin) return L;
    let y = this.y; while (!this.choca(this.f, this.x, y + 1)) y++; if (y !== this.y) for (const [a, b] of this.f) if (b + y >= 0) L.push([a + this.x, b + y, this.k + 1, .38]);
    for (const [a, b] of this.f) if (b + this.y >= 0) L.push([a + this.x, b + this.y, this.k + 1, 1]); return L;
  }
  siguiente() { return PZ[this.sig].map(([a, b]) => [a, b, this.sig + 1]); }
}
export class Culebra {
  constructor() { this.c = [[4, 14], [4, 15], [4, 16]]; this.d = [0, -1]; this.cola = []; this.puntos = 0; this.nivel = 1; this.fin = false; this.reloj = 0; this.crece = 0; this.pon(); }
  pon() { do this.m = [Math.random() * AN | 0, Math.random() * AL | 0]; while (this.c.some(([a, b]) => a === this.m[0] && b === this.m[1])); }
  accion(a) { const d = { izq: [-1, 0], der: [1, 0], arr: [0, -1], aba: [0, 1] }[a], u = this.cola.at(-1) || this.d; if (d && this.cola.length < 3 && (d[0] ? !u[0] : !u[1])) this.cola.push(d); }
  tick(dt) {
    if (this.fin) return; this.reloj += dt; const paso = Math.max(.075, .21 - .012 * (this.nivel - 1)); if (this.reloj < paso) return; this.reloj = 0; if (this.cola.length) this.d = this.cola.shift();
    const h = [this.c[0][0] + this.d[0], this.c[0][1] + this.d[1]]; if (h[0] < 0 || h[1] < 0 || h[0] >= AN || h[1] >= AL || this.c.slice(0, -1).some(([a, b]) => a === h[0] && b === h[1])) { this.fin = true; return; }
    this.c.unshift(h); if (h[0] === this.m[0] && h[1] === this.m[1]) { this.puntos += 10 * this.nivel; this.crece += 1; if (this.c.length >= AN * AL) { this.fin = true; return; } this.pon(); this.nivel = 1 + ((this.c.length - 3) / 5 | 0); } if (this.crece) this.crece--; else this.c.pop();
  }
  celdas() { return [...this.c.map(([a, b], i) => [a, b, i ? (i % 2 ? 4 : 1) : 2, i ? .94 : 1.08]), [...this.m, 5, .85]]; }
  siguiente() { return null; }
}
/** Lo que se ve en cada máquina cuando nadie juega. */
export const REPOSO = {
  tetris: ["1111......", "33..22....", ".33.22..5.", "6664447755", "6..4.77.51", "6222277331"].flatMap((f, j) => [...f].map((c, i) => (c === "." ? null : [i, 14 + j, +c, 1])).filter(Boolean)).concat([[4, 5, 3, 1], [3, 6, 3, 1], [4, 6, 3, 1], [5, 6, 3, 1]]),
  culebra: [[6, 5], [5, 5], [4, 5], [3, 5], [3, 6], [3, 7], [3, 8], [4, 8], [5, 8], [6, 8], [6, 9], [6, 10], [6, 11], [5, 11], [4, 11], [3, 11]].map(([a, b], i) => [a, b, i ? (i % 2 ? 4 : 1) : 2, 1]).concat([[8, 5, 5, .85]]),
};
