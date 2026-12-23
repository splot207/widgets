// Lo que se lee en cada puesto. Todo se escribe con textContent (los datos nunca entran como HTML).
export const PUESTOS = [
  { id: "vip", nombre: "Apuestas VIP", c: "#7fb2ff" },
  { id: "jz", nombre: "JIJAZOS", c: "#F8CD65" },
  { id: "cvip", nombre: "Comunicaciones VIP", c: "#a9d0ff" },
  { id: "cjz", nombre: "Comunicaciones JIJAZOS", c: "#ffb27a" },
  { id: "est", nombre: "Estadísticas", c: "#4ade80" },
  { id: "rep", nombre: "Reporte del día", c: "#c4b1ff" },
];
const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"];
export const hora = (t) => { let [h, m] = t.slice(-5).split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "a. m." : "p. m."}`; };
export const horaH = (h) => `${h % 12 || 12} ${h < 12 ? "a. m." : "p. m."}`;
export const dura = (m) => { m = Math.abs(Math.round(m)); const h = Math.floor(m / 60), r = m % 60; return h ? (r ? `${h} h ${r} min` : `${h} h`) : `${r} min`; };
export const num = (v) => new Intl.NumberFormat("es-PE").format(v ?? 0);
export const pct = (v) => (v == null ? "Sin datos" : `${Math.round(v)}%`);
export const fecha = (d) => { const f = new Date(d + "T12:00:00Z"); return `${DIAS[f.getUTCDay()]} ${f.getUTCDate()} ${MES[f.getUTCMonth()]}`; };
export const n1 = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;
const RES = { ganada: ["Ganada", "bien"], perdida: ["Perdida", "mal"], pendiente: ["En juego", "medio"], mixto: ["Ganó y perdió", "medio"] };
const RESJ = { ...RES, ganada: ["Ganado", "bien"], perdida: ["Perdido", "mal"] };

export function h(tag, attrs, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) k === "c" ? (e.className = v) : k.startsWith("on") ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v);
  e.append(...hijos.flat().filter((x) => x != null && x !== false));
  return e;
}
const NS = "http://www.w3.org/2000/svg";
const s = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; };

/** Barras con etiqueta abajo y valor arriba solo en las que importan. */
function barras(datos, color, { cada = 1, alto = 150, desc = "", fmt = num, marcar = () => false } = {}) {
  const W = 420, top = 22, base = alto - 20, mx = Math.max(1, ...datos.map((d) => d.v)), p = W / datos.length;
  const g = s("svg", { viewBox: `0 0 ${W} ${alto}`, class: "graf", role: "img", "aria-label": desc });
  datos.forEach((d, i) => {
    const hh = d.v ? Math.max(3, (base - top) * d.v / mx) : 0, x = i * p;
    const b = s("rect", { x: x + p * .14, y: base - hh, width: p * .72, height: hh, rx: Math.min(4, p * .2), fill: marcar(d, i) ? "#F8CD65" : color });
    b.append(s("title", {}, `${d.t}: ${fmt(d.v)}`)); g.append(b);
    if (marcar(d, i)) g.append(s("text", { x: Math.min(W - 24, Math.max(24, x + p / 2)), y: base - hh - 6, "text-anchor": "middle", class: "val" }, fmt(d.v)));
    if (i % cada === 0) g.append(s("text", { x: x + p / 2, y: alto - 4, "text-anchor": "middle" }, d.e));
  });
  return g;
}
const cifras = (...L) => h("div", { c: "cifras" }, L.filter(Boolean).map(([v, t, k]) => h("div", {}, h("b", { c: k || "" }, String(v)), h("span", {}, t))));
const flecha = (d) => { const g = s("svg", { viewBox: "0 0 24 24", width: 20, height: 20 }); g.append(s("path", { d: d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7", fill: "none", stroke: "currentColor", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" })); return g; };

/** Selector de día: guarda qué día miras y vuelve a dibujar. i = 0 es hoy. */
function porDia(D, inicio, dibujar) {
  let i = inicio; const caja = h("div", {});
  const pinta = () => {
    const d = D.dias[i];
    const mover = (k) => h("button", { type: "button", "aria-label": k > 0 ? "Día anterior" : "Día siguiente", onclick: () => { i += k; pinta(); } }, flecha(k > 0 ? -1 : 1));
    const a = mover(1), b = mover(-1); a.disabled = i >= D.dias.length - 1; b.disabled = i <= 0;
    caja.replaceChildren(h("div", { c: "dia" }, a, h("strong", {}, i === 0 ? "Hoy" : i === 1 ? "Ayer" : fecha(d.dia)), b), ...[dibujar(d, i)].flat().filter(Boolean));
  };
  pinta(); return caja;
}
/** El día más reciente con algo (de madrugada, "hoy" está vacío). */
const ultimo = (D, hay) => { const i = D.dias.findIndex(hay); return i < 0 || i > 3 ? 0 : i; };

function listaVip(d) {
  if (!d.vip.length) return h("p", { c: "vacio" }, "No hay apuestas mandadas para este día.");
  return h("ol", { c: "lista" }, d.vip.map((a, k) => {
    const [t, c] = RES[a.estado] || RES.pendiente;
    return h("li", {}, h("b", {}, `Apuesta ${k + 1}`), h("span", { c: "der " + c }, t),
      h("small", {}, a.a_mano ? "Anotada a mano, sin hora de envío." : a.demora <= 0 ? `Mandada ${hora(a.hora)}${a.vispera ? " del día anterior" : ""}, a tiempo.` : `Mandada ${hora(a.hora)}, ${dura(a.demora)} después de las 12:00 a. m.`));
  }));
}
function detalleJz(z) {
  if (z.antes != null) return `Mandado ${hora(z.enviado)}, ` + (z.antes >= 0 ? `${dura(z.antes)} antes del juego.` : `${dura(z.antes)} después de empezar.`);
  if (z.enviado) return `Mandado ${hora(z.enviado)}`;
  return "Todavía no se lee a qué hora se mandó.";
}
const COL = { a_tiempo: "bien", justo: "medio", tarde: "mal" };
function listaJz(d) {
  if (!d.jz.length) return h("p", { c: "vacio" }, "No hubo JIJAZOS este día.");
  return h("ol", { c: "lista" }, d.jz.map((z) => {
    const [t, c] = RESJ[z.resultado] || RESJ.pendiente;
    return h("li", {}, h("b", {}, z.tipo), h("span", { c: "der " + c }, t),
      h("small", {}, (z.juego ? `Juego ${hora(z.juego)} ` : "") , h("span", { c: COL[z.puntual] || "" }, detalleJz(z))));
  }));
}
const corto = (d) => String(Number(d.slice(8)));

function vip(D) {
  const V = D.vip, P = V.puntualidad, i = ultimo(D, (d) => d.vip.length);
  const dd = D.dias.slice(0, 14).reverse().map((d) => { const L = d.vip.filter((a) => !a.a_mano).map((a) => a.demora); return { v: L.length ? Math.max(0, Math.min(...L)) : 0, e: corto(d.dia), t: fecha(d.dia) }; });
  const peor = Math.max(...dd.map((x) => x.v));
  return [
    h("p", { c: "regla" }, "Se mandan antes de las 12:00 a. m. para el día siguiente."),
    h("p", { c: "frase" }, V.manana.length ? h("span", { c: "bien" }, `Para mañana ya hay ${n1(V.manana.length, "apuesta mandada", "apuestas mandadas")}.`) : "Para mañana todavía no hay apuestas mandadas."),
    cifras([`${P.a_tiempo} de ${P.dias}`, `días a tiempo en ${D.mes}`, P.a_tiempo * 2 >= P.dias ? "bien" : "mal"], [dura(P.demora_prom || 0), "de demora en promedio", "medio"], [pct(V.mes.acierto), `de acierto en ${D.mes}`, ""]),
    h("h3", {}, "Apuestas por día"), porDia(D, i, listaVip),
    h("h3", {}, "Demora de la primera apuesta"),
    barras(dd, "#5b93ea", { desc: "Demora de la primera apuesta de cada día, últimos 14 días", fmt: dura, marcar: (d) => d.v === peor && peor > 0 }),
  ];
}
function jz(D) {
  const J = D.jz, P = J.puntualidad, i = ultimo(D, (d) => d.jz.length);
  return [
    h("p", { c: "regla" }, "Cada uno se manda en su grupo 1 hora antes del juego."),
    P.leidos ? h("p", { c: "frase" }, `Salen ${dura(P.antes_prom)} ${P.antes_prom >= 0 ? "antes" : "después"} del juego, en promedio.`) : h("p", { c: "frase suave" }, "Las horas de envío aparecen cuando Jija$ Control termine de leer los grupos."),
    P.leidos ? cifras([P.a_tiempo, "con 1 hora o más", "bien"], [P.justo, "entre 30 min y 1 hora", "medio"], [P.tarde, "con menos de 30 min", "mal"]) : cifras([P.total, `JIJAZOS en ${D.mes}`], [pct(J.mes.acierto), "de acierto"]),
    h("h3", {}, "JIJAZOS por día"), porDia(D, i, listaJz),
  ];
}
function comunica(C, D, que, color) {
  const i = ultimo(D, (d) => (C.por_dia.find((x) => x.dia === d.dia) || {}).n);
  const util = C.por_hora.filter((x) => x.n >= 5), mejor = util.slice().sort((a, b) => b.prom - a.prom)[0];
  const S = C.semana, hrs = C.por_hora.filter((x) => x.h >= 7 || x.h < 3).sort((a, b) => ((a.h + 17) % 24) - ((b.h + 17) % 24));
  return [
    h("p", { c: "regla" }, `Canal ${que}, ${num(C.suscriptores)} suscriptores.`),
    mejor && h("p", { c: "frase" }, `Nos ven más a las ${horaH(mejor.h)}: ${num(mejor.prom)} vistas por comunicación.`),
    cifras([num(Math.round(S.por_dia)), "comunicaciones por día"], [num(S.prom), "vistas en promedio"], [C.cada_min == null ? "Sin datos" : dura(C.cada_min), "entre una tanda y otra"]),
    S.var_prom != null && h("p", { c: "regla" }, `Últimos 7 días. Las vistas ${S.var_prom >= 0 ? "subieron" : "bajaron"} ${Math.abs(S.var_prom)}% frente a los 7 días anteriores.`),
    h("h3", {}, "Vistas según la hora"),
    barras(hrs.map((x) => ({ v: x.n >= 5 ? x.prom : 0, e: horaH(x.h).replace(/[ .]/g, "").replace("m", ""), t: horaH(x.h), h: x.h })), color, { cada: 2, desc: "Vistas promedio según la hora de publicación, últimos 30 días", marcar: (d) => mejor && d.h === mejor.h }),
    h("h3", {}, "Por día"),
    porDia(D, i, (d) => {
      const x = C.por_dia.find((y) => y.dia === d.dia);
      if (!x || !x.n) return h("p", { c: "vacio" }, "Sin comunicaciones este día.");
      return [cifras([num(x.n), "mandadas"], [num(x.prom), "vistas en promedio"], [num(x.mejor), "la más vista"]),
        h("p", { c: "regla" }, `La primera salió ${hora(x.horas[0])} y la última ${hora(x.horas[x.horas.length - 1])}.`)];
    }),
    h("h3", {}, "Las más vistas de la semana"),
    C.top.length ? h("ol", { c: "lista" }, C.top.map((t) => h("li", {}, h("b", {}, t.texto), h("span", { c: "der" }, num(t.vistas)), h("small", {}, `${fecha(t.fecha.slice(0, 10))}, ${hora(t.fecha)}`)))) : h("p", { c: "vacio" }, "Sin comunicaciones esta semana."),
  ];
}
export const vaBien = (D, k) => (k === "vip" && D.vip.positivo != null ? D.vip.positivo : D[k].mes.acierto == null ? null : D[k].mes.acierto >= 50);
function bloque(D, k, nombre) {
  const x = D[k], b = vaBien(D, k), r = x.racha, a = x.anterior.acierto;
  return [
    h("h3", {}, nombre),
    h("p", { c: "frase" }, b == null ? "Todavía no hay resultados este mes." : h("span", { c: b ? "bien" : "mal" }, b ? "Vamos bien." : "Vamos mal."), b != null && a != null && ` En ${D.mes_anterior}, a esta altura, íbamos en ${pct(a)}.`),
    cifras([pct(x.mes.acierto), `aciertos (${x.mes.ganadas})`, "bien"], [pct(x.mes.fallo), `fallos (${x.mes.perdidas})`, "mal"], [r.tipo ? r.actual : 0, r.tipo === "ganada" ? "ganadas seguidas" : "perdidas seguidas", r.tipo === "ganada" ? "bien" : "mal"]),
    h("ol", { c: "puntos", "aria-label": "Últimos resultados, del más viejo al más nuevo" }, x.ultimas.map((e) => h("li", { c: e === "ganada" ? "g" : "p", title: RES[e][0] }, e === "ganada" ? "G" : "P"))),
    h("p", { c: "regla" }, `Últimos 7 días: ${n1(x.semana.ganadas, "ganada", "ganadas")} y ${n1(x.semana.perdidas, "perdida", "perdidas")}. Mejor racha en dos meses: ${x.racha.mejor} seguidas.`),
  ];
}
const est = (D) => [
  h("p", { c: "regla" }, `Resultados de ${D.mes}. G es ganada y P es perdida.`),
  ...bloque(D, "vip", "Apuestas VIP"), ...bloque(D, "jz", "JIJAZOS"),
  h("p", { c: "regla" }, "El VIP va bien si el mes está en positivo con sus cuotas. Los JIJAZOS, si aciertan la mitad o más."),
];
function rep(D) {
  return [
    h("p", { c: "regla" }, "El día se cierra a las 12:00 a. m. y su reporte queda aquí."),
    porDia(D, Math.min(1, D.dias.length - 1), (d, i) => {
      const cv = D.com_vip.por_dia.find((x) => x.dia === d.dia), cj = D.com_jz.por_dia.find((x) => x.dia === d.dia);
      const prim = d.vip.filter((a) => !a.a_mano).map((a) => a.demora), p = prim.length ? Math.min(...prim) : null;
      return [
        i === 0 && h("p", { c: "medio" }, "Este día sigue abierto."),
        h("h3", {}, "Apuestas VIP"),
        p != null && h("p", { c: "frase " + (p <= 0 ? "bien" : "") }, p <= 0 ? "Llegaron a tiempo." : `La primera llegó ${dura(p)} tarde.`), listaVip(d),
        h("h3", {}, "JIJAZOS"), listaJz(d),
        h("h3", {}, "Comunicaciones"),
        h("ul", { c: "lista" }, [["VIP", cv], ["JIJAZOS", cj]].map(([n, x]) => h("li", {}, h("b", {}, n), h("span", { c: "der" }, num(x ? x.n : 0)), h("small", {}, x && x.n ? `${num(x.prom)} vistas en promedio. La más vista tuvo ${num(x.mejor)}.` : "Sin comunicaciones.")))),
      ];
    }),
  ];
}
export function ficha(id, D) {
  const p = PUESTOS.find((x) => x.id === id);
  const cuerpo = id === "vip" ? vip(D) : id === "jz" ? jz(D) : id === "cvip" ? comunica(D.com_vip, D, "LAS JIJAS", "#7fb2ff") : id === "cjz" ? comunica(D.com_jz, D, "SUPER VIP LAS JIJAS 2026", "#ff9d5c") : id === "est" ? est(D) : rep(D);
  return [h("h2", {}, p.nombre), ...cuerpo.flat().filter(Boolean)];
}
