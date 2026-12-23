// Lo que muestran las pantallas de la oficina: números grandes y casi nada de texto.
import { CanvasTexture, SRGBColorSpace } from "three";
import { num, pct, fecha, horaH, vaBien, diaLleno } from "./fichas.js";
const W = 1024, H = 576, C = { fondo: "#0B1622", caja: "#17293f", t: "#ffffff", s: "#b4c1d1", v: "#4ade80", o: "#F8CD65", a: "#7fb2ff", r: "#ff8a8a", n: "#ffb27a", l: "#c4b1ff", m: "#ff8fb8" };
const COL = { ganada: C.v, perdida: C.r, pendiente: C.o, mixto: C.o }, cap = (t) => t[0].toUpperCase() + t.slice(1);

function lienzo(titulo, color, sub) {
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"); x.fillStyle = C.fondo; x.fillRect(0, 0, W, H);
  const T = (t, px, py, tam, col = C.t, peso = 600, al = "left", max) => { x.font = `${peso} ${tam}px Poppins, sans-serif`; x.fillStyle = col; x.textAlign = al; x.textBaseline = "alphabetic"; x.fillText(t, px, py, max); };
  const caja = (a, b, w, h, col = C.caja, r = 16) => { x.fillStyle = col; x.beginPath(); x.roundRect(a, b, w, h, Math.min(r, w / 2, h / 2)); x.fill(); };
  /** Barra partida: verde a la izquierda y rojo a la derecha. */
  const duelo = (a, b, w, h, g, p) => { const n = g + p || 1, k = (w - 8) * g / n; if (g) caja(a, b, k, h, C.v, 10); if (p) caja(a + (g ? k + 8 : 0), b, w - (g ? k + 8 : 0), h, C.r, 10); };
  T(titulo, 44, 82, 50, color, 800, "left", sub ? 640 : 930); if (sub) T(sub, W - 44, 78, 30, C.s, 500, "right", 290);
  return { c, x, T, caja, duelo };
}
function apuestas(D, k, titulo, col) {
  const x = D[k], p = lienzo(titulo, col, cap(D.mes)), b = vaBien(D, k);
  p.T(pct(x.mes.acierto), 40, 290, 180, b ? C.v : C.r, 800);
  p.T(num(x.mes.ganadas), 640, 208, 92, C.v, 800, "right"); p.T(k === "vip" ? "ganadas" : "ganados", 664, 204, 38, C.s, 500); p.T(num(x.mes.perdidas), 640, 304, 92, C.r, 800, "right"); p.T(k === "vip" ? "perdidas" : "perdidos", 664, 300, 38, C.s, 500);
  p.duelo(44, 346, W - 88, 34, x.mes.ganadas, x.mes.perdidas);
  const L = x.ultimas.slice(-12); L.forEach((e, i) => { const a = 44 + i * 79; p.caja(a, 424, 67, 67, COL[e], 14); p.T(e === "ganada" ? "G" : e === "perdida" ? "P" : "M", a + 33.5, 474, 42, C.fondo, 800, "center"); });
  p.T("Últimos resultados", 44, 546, 28, C.s, 500); p.T(x.racha.tipo ? `Racha: ${x.racha.actual} ${x.racha.tipo === "ganada" ? "G" : "P"}` : "", W - 44, 546, 30, x.racha.tipo === "ganada" ? C.v : C.r, 700, "right"); return p.c;
}
/** Un cuadrito por cada resultado, del más viejo al más nuevo. */
function todos(D, k, titulo, col) {
  const x = D[k], R = x.todos.flatMap((q) => q.r), p = lienzo(titulo, col, `${x.total.ganadas} G, ${x.total.perdidas} P`), n = R.length; let lado = 60; while (Math.ceil(n / Math.floor((W - 88 + 6) / (lado + 6))) * (lado + 6) > 420) lado--;
  const cols = Math.floor((W - 88 + 6) / (lado + 6)); R.forEach((e, i) => p.caja(44 + (i % cols) * (lado + 6), 118 + ((i / cols) | 0) * (lado + 6), lado, lado, COL[e], lado * .22)); return p.c;
}
function meses(D, k, titulo, col) {
  const p = lienzo(titulo, col), L = D[k].meses.slice(-4); L.forEach((m, i) => { const y = 122 + i * 110, bien = m.acierto >= 50; p.T(cap(m.mes), 44, y + 52, 38, C.t, 600, "left", 220); p.duelo(280, y + 18, 440, 44, m.ganadas, m.perdidas); p.T(`${m.ganadas} G, ${m.perdidas} P`, 280, y + 98, 27, C.s, 500); p.T(pct(m.acierto), W - 44, y + 62, 64, bien ? C.v : C.r, 800, "right"); }); return p.c;
}
function personas(D) {
  const Q = D.gente, d = Q.dias.find(diaLleno), p = lienzo("PERSONAS VIP", C.a, d ? (d === Q.dias[0] ? "Hoy" : d === Q.dias[1] ? "Ayer" : fecha(d.dia)) : "");
  p.T(num(Q.activos), 40, 262, 170, C.t, 800); p.T("VIPs activos", 46, 316, 36, C.s, 500);
  if (d) {
    p.T(num(d.respondieron), 640, 200, 84, C.v, 800, "right"); p.T("respondieron", 664, 196, 36, C.s, 500); p.T(num(d.no), 640, 290, 84, C.r, 800, "right"); p.T("no respondieron", 664, 286, 36, C.s, 500);
    p.duelo(44, 352, W - 88, 34, d.respondieron, d.no);
  }
  [[d ? d.escribieron : 0, "escribieron"], [d ? d.nuevos : 0, "VIPs nuevos"], [Q.mes, "nuevos en el mes"]].forEach(([v, t], i) => { const a = 44 + i * 318; p.caja(a, 416, 300, 122); p.T(num(v), a + 24, 482, 54, C.t, 800); p.T(t, a + 24, 520, 27, C.s, 500); }); return p.c;
}
function canal(Q, col, titulo) {
  const p = lienzo(titulo, col), mejor = Q.por_hora.filter((x) => x.n >= 5).sort((a, b) => b.prom - a.prom)[0];
  [[num(Q.suscriptores), "suscriptores"], [num(Q.hoy.n), "hoy"], [num(Q.ayer.n), "ayer"], [mejor ? horaH(mejor.h) : "", "mejor hora"]].forEach(([v, t], i) => { const a = 44 + i * 237; p.caja(a, 112, 225, 132); p.T(v, a + 20, 184, 48, C.t, 800, "left", 188); p.T(t, a + 20, 224, 26, C.s, 500); });
  const L = Q.por_dia.slice(-14), mx = Math.max(1, ...L.map((x) => x.prom)); p.T("Vistas por día", 44, 304, 28, C.s, 500); p.T(`${num(Q.semana.prom)} c/u`, W - 44, 304, 30, col, 700, "right");
  L.forEach((x, i) => { const hh = Math.max(4, 200 * x.prom / mx); p.caja(44 + i * 67.4, 536 - hh, 54, hh, col, 8); }); return p.c;
}
function resumen(D) {
  const p = lienzo("ESTADÍSTICAS", C.v, cap(D.mes)); [["Apuestas VIP", "vip", C.a], ["JIJAZOS", "jz", C.o]].forEach(([n, k, col], i) => {
    const a = 44 + i * 478, w = 458, x = D[k], b = vaBien(D, k); p.caja(a, 112, w, 420); p.T(n, a + 28, 170, 38, col, 700); p.T(pct(x.mes.acierto), a + 24, 322, 146, b ? C.v : C.r, 800);
    p.duelo(a + 28, 362, w - 56, 32, x.mes.ganadas, x.mes.perdidas); p.T(num(x.mes.ganadas), a + 28, 486, 74, C.v, 800); p.T("G", a + 34 + p.x.measureText(num(x.mes.ganadas)).width, 486, 36, C.s, 600); p.T(num(x.mes.perdidas), a + w - 62, 486, 74, C.r, 800, "right"); p.T("P", a + w - 28, 486, 36, C.s, 600, "right"); }); return p.c;
}
function reporte(D) {
  const d = D.dias[1] || D.dias[0], p = lienzo("REPORTE DE AYER", C.l, fecha(d.dia)), de = (Q) => Q.por_dia.find((x) => x.dia === d.dia) || {}, g = D.gente.dias.find((x) => x.dia === d.dia) || {};
  const res = (L, k) => L.map((a) => a[k]); [["Apuestas VIP", res(d.vip, "estado"), C.a], ["JIJAZOS", res(d.jz, "resultado"), C.o]].forEach(([t, L, col], i) => { const y = 112 + i * 108; p.caja(44, y, W - 88, 94); p.T(t, 68, y + 60, 34, col, 700); L.slice(0, 9).forEach((e, j) => { const a = W - 68 - (Math.min(9, L.length) - j) * 60; p.caja(a, y + 21, 52, 52, COL[e], 12); p.T(e === "ganada" ? "G" : e === "perdida" ? "P" : "M", a + 26, y + 59, 32, C.fondo, 800, "center"); }); if (!L.length) p.T("0", W - 68, y + 60, 40, C.t, 800, "right"); });
  [["Personas VIP", g.respondieron == null ? `${num(g.escribieron)} escribieron` : `${g.respondieron} sí, ${g.no} no`, C.a], ["Comunicaciones", `${num(de(D.com_vip).n)} VIP, ${num(de(D.com_jz).n)} JIJAZOS`, C.n]].forEach(([t, v, col], i) => { const y = 328 + i * 108; p.caja(44, y, W - 88, 94); p.T(t, 68, y + 60, 34, col, 700); p.T(v, W - 68, y + 60, 40, C.t, 800, "right", 560); }); return p.c;
}
/** Tabla de puntos de los que están conectados. */
function puntos(L) {
  const p = lienzo("PUNTAJES", C.m); [["Tetris", "tetris", "#38c6ff"], ["Culebra", "culebra", C.v]].forEach(([t, k, col], i) => { const a = 44 + i * 478; p.T(t, a, 150, 38, col, 700); const M = L.filter((q) => q.s[k] > 0).sort((x, y) => y.s[k] - x.s[k]).slice(0, 5); M.forEach((q, j) => { const y = 176 + j * 74; p.caja(a, y, 458, 64); p.T(q.n, a + 20, y + 44, 32, C.t, 600, "left", 270); p.T(num(q.s[k]), a + 438, y + 44, 34, C.o, 800, "right"); }); if (!M.length) p.T("Sin puntajes", a, 220, 32, C.s, 500); }); return p.c;
}
const DIB = {
  vip: (D) => apuestas(D, "vip", "APUESTAS VIP", C.a), gen: (D) => meses(D, "vip", "VIP POR MES", C.a), jz: (D) => apuestas(D, "jz", "JIJAZOS", C.o), jz2: (D) => meses(D, "jz", "JIJAZOS POR MES", C.o), jz3: (D) => todos(D, "jz", "TODOS LOS JIJAZOS", C.o),
  cvip: personas, cvip2: (D) => canal(D.com_vip, C.a, "CANAL VIP"), cjz: (D) => canal(D.com_jz, C.n, "CANAL JIJAZOS"), cjz2: (D) => apuestas(D, "jz", "JIJAZOS", C.o), est: resumen, est2: personas, est3: (D) => todos(D, "vip", "TODAS LAS VIP", C.a), rep: reporte, pts: (D, L) => puntos(L),
};
export function pantalla(n, D, jugadores) { const t = new CanvasTexture(DIB[n](D, jugadores)); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; }
