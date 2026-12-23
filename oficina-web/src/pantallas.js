// Lo que muestran las pantallas de la oficina (se dibuja en canvas con los datos del momento).
import { CanvasTexture, SRGBColorSpace } from "three";
import { hora, dura, num, pct, fecha, horaH, vaBien, n1 } from "./fichas.js";
const W = 1024, H = 576, C = { fondo: "#0B1622", caja: "#17293f", t: "#ffffff", s: "#b4c1d1", v: "#4ade80", o: "#F8CD65", a: "#7fb2ff", r: "#ff8a8a", n: "#ffb27a", l: "#c4b1ff" };
const RES = { ganada: ["Ganada", C.v], perdida: ["Perdida", C.r], pendiente: ["En juego", C.o], mixto: ["Ganó y perdió", C.o] };

function lienzo(titulo, color, sub) {
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d"); x.fillStyle = C.fondo; x.fillRect(0, 0, W, H);
  const T = (t, px, py, tam, col = C.t, peso = 600, al = "left", max) => { x.font = `${peso} ${tam}px Poppins, sans-serif`; x.fillStyle = col; x.textAlign = al; x.textBaseline = "alphabetic"; x.fillText(t, px, py, max); };
  const caja = (a, b, w, h, col = C.caja, r = 16) => { x.fillStyle = col; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
  T(titulo, 44, 82, titulo.length > 17 ? 40 : 52, color, 800, "left", 640); if (sub) T(sub, W - 44, 78, 28, C.s, 500, "right", 330);
  return { c, x, T, caja };
}
const dia = (D, hay) => D.dias.slice(0, 4).find(hay) || D.dias[0];
const cual = (D, d) => (d === D.dias[0] ? "Hoy" : d === D.dias[1] ? "Ayer" : fecha(d.dia));

const dibujo = {
  vip(D) {
    const d = dia(D, (q) => q.vip.length), p = lienzo("APUESTAS VIP", C.a, cual(D, d)), L = d.vip.slice(0, 4);
    if (!L.length) p.T("Sin apuestas todavía", 44, 190, 38, C.s);
    L.forEach((a, i) => { const y = 112 + i * 78; p.caja(44, y, W - 88, 66); p.T(`Apuesta ${i + 1}`, 68, y + 45, 32); p.T(hora(a.hora), 520, y + 45, 32, a.demora <= 0 ? C.v : C.o, 600, "center"); p.T(...[RES[a.estado][0], W - 68, y + 45, 32, RES[a.estado][1], 700, "right"]); });
    p.T("Para mañana", 484, 474, 28, C.s, 500); p.T(n1(D.vip.manana.length, "apuesta", "apuestas"), 484, 532, 44, D.vip.manana.length ? C.v : C.o, 800);
    p.T("Hora límite", W - 44, 474, 28, C.s, 500, "right"); p.T("12:00 a. m.", W - 44, 532, 46, C.t, 800, "right"); return p.c;
  },
  jz(D) {
    const d = dia(D, (q) => q.jz.length), p = lienzo("JIJAZOS", C.o, cual(D, d)), L = d.jz.slice(0, 4);
    if (!L.length) p.T("Sin JIJAZOS todavía", 44, 190, 38, C.s);
    L.forEach((z, i) => { const y = 112 + i * 108; p.caja(44, y, W - 88, 94); p.T(z.tipo, 68, y + 42, 32, C.t, 700, "left", 560);
      p.T((z.juego ? `Juego ${hora(z.juego)}` : "") + (z.enviado ? `, mandado ${hora(z.enviado)}` : ""), 68, y + 78, 27, C.s, 500, "left", 640);
      const [t, c] = RES[z.resultado]; p.T(t.replace(/da$/, "do"), W - 68, y + 58, 32, c, 700, "right"); }); return p.c;
  },
  est(D, titulo = "ESTADÍSTICAS") {
    const p = lienzo(titulo, C.v, D.mes[0].toUpperCase() + D.mes.slice(1));
    [["Apuestas VIP", D.vip, C.a, "vip"], ["JIJAZOS", D.jz, C.o, "jz"]].forEach(([n, x, col, k], i) => {
      const a = 44 + i * 478, w = 458; p.caja(a, 112, w, 420); p.T(n, a + 28, 164, 34, col, 700); const b = vaBien(D, k);
      p.T(pct(x.mes.acierto), a + 28, 280, 104, b ? C.v : C.r, 800); p.T(b ? "Vamos bien" : "Vamos mal", a + 28, 328, 30, b ? C.v : C.r, 600);
      p.T(`${x.mes.ganadas} ganadas, ${x.mes.perdidas} perdidas`, a + 28, 382, 28, C.t, 500);
      p.T(x.racha.tipo ? `Racha: ${x.racha.actual} ${x.racha.tipo === "ganada" ? "ganadas" : "perdidas"}` : "", a + 28, 424, 28, C.s, 500);
      x.ultimas.slice(-9).forEach((e, j) => p.caja(a + 28 + j * 45, 458, 36, 36, e === "ganada" ? C.v : C.r, 9));
    }); return p.c;
  },
  com(C0, col, titulo) {
    const p = lienzo(titulo, col, `${num(C0.suscriptores)} suscriptores`), S = C0.semana, mejor = C0.por_hora.filter((x) => x.n >= 5).sort((a, b) => b.prom - a.prom)[0];
    [[num(Math.round(S.por_dia)), "por día"], [num(S.prom), "vistas c/u"], [mejor ? horaH(mejor.h) : "", "nos ven más"]].forEach(([v, t], i) => { const a = 44 + i * 318; p.caja(a, 112, 300, 138); p.T(v, a + 24, 186, 54, C.t, 800, "left", 255); p.T(t, a + 24, 226, 26, C.s, 500); });
    const L = C0.por_dia.slice(-14), mx = Math.max(1, ...L.map((x) => x.prom)); p.T("Vistas por día", 44, 304, 28, C.s, 500);
    L.forEach((x, i) => { const hh = Math.max(4, 190 * x.prom / mx); p.caja(44 + i * 67.4, 526 - hh, 52, hh, col, 8); }); return p.c;
  },
  rep(D) {
    const d = D.dias[1] || D.dias[0], p = lienzo("REPORTE DE AYER", C.l, fecha(d.dia)), v = d.vip.map((a) => a.demora), g = (L, k, r) => L.filter((a) => a[k] === r).length;
    const cv = D.com_vip.por_dia.find((x) => x.dia === d.dia) || {}, cj = D.com_jz.por_dia.find((x) => x.dia === d.dia) || {};
    [["Apuestas VIP", n1(d.vip.length, "mandada", "mandadas"), !v.length ? "" : Math.min(...v) <= 0 ? "A tiempo" : `${dura(Math.min(...v))} tarde`, C.a],
     ["JIJAZOS", n1(d.jz.length, "mandado", "mandados"), `${n1(g(d.jz, "resultado", "ganada"), "ganado", "ganados")}, ${n1(g(d.jz, "resultado", "perdida"), "perdido", "perdidos")}`, C.o],
     ["Comunicaciones VIP", `${cv.n || 0} mandadas`, `${num(cv.prom)} vistas c/u`, C.a], ["Comunicaciones JIJAZOS", `${cj.n || 0} mandadas`, `${num(cj.prom)} vistas c/u`, C.n],
    ].forEach(([a, b, c, col], i) => { const y = 112 + i * 108; p.caja(44, y, W - 88, 94); p.T(a, 68, y + 59, 30, col, 700, "left", 335); p.T(b, 420, y + 59, 31, C.t, 600, "left", 230); p.T(c, W - 68, y + 59, 29, C.s, 500, "right", 290); }); return p.c;
  },
};
export function pantalla(n, D) {
  const c = n === "cvip" ? dibujo.com(D.com_vip, C.a, "COMUNICACIONES VIP") : n === "cjz" ? dibujo.com(D.com_jz, C.n, "COMUNICACIONES JIJAZOS") : dibujo[n](D);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}
