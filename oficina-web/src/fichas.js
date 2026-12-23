// Lo que se lee en cada puesto. Todo se escribe con textContent (los datos nunca entran como HTML).
export const PUESTOS = [
  { id: "vip", nombre: "Apuestas VIP", c: "#7fb2ff" },
  { id: "jz", nombre: "JIJAZOS", c: "#F8CD65" },
  { id: "cvip", nombre: "Comunicaciones VIP", c: "#a9d0ff" },
  { id: "cjz", nombre: "Comunicaciones JIJAZOS", c: "#ffb27a" },
  { id: "est", nombre: "Estadísticas", c: "#4ade80" },
  { id: "rep", nombre: "Reporte del día", c: "#c4b1ff" },
  { id: "jue", nombre: "Juegos", c: "#ff8fb8" },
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
const cifras = (...L) => h("div", { c: "cifras" }, L.filter(Boolean).map(([v, t, k]) => h("div", {}, h("b", { c: (k || "") + (String(v).length > 7 ? " largo" : "") }, String(v)), h("span", {}, t))));
const flecha = (d) => { const g = s("svg", { viewBox: "0 0 24 24", width: 20, height: 20 }); g.append(s("path", { d: d < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7", fill: "none", stroke: "currentColor", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" })); return g; };

const G_P = { ganada: ["g", "G", "Ganada"], perdida: ["p", "P", "Perdida"], mixto: ["m", "M", "Ganó y perdió"], pendiente: ["m", "?", "En juego"] };
const ficha1 = (r) => h("i", { c: "gp " + G_P[r][0], title: G_P[r][2], "aria-label": G_P[r][2] }, G_P[r][1]);
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const corto = (d) => String(Number(d.slice(8)));

/** Ganadas contra perdidas en una sola barra. */
function duelo(x, a = "ganadas", b = "perdidas") {
  const n = x.ganadas + x.perdidas || 1;
  return h("div", { c: "duelo" }, barra(x.ganadas / n), h("p", {}, h("b", { c: "bien" }, `${num(x.ganadas)} ${a}`), h("b", { c: "mal" }, `${num(x.perdidas)} ${b}`)));
}
const barra = (f) => { const g = s("svg", { viewBox: "0 0 100 6", preserveAspectRatio: "none", class: "barra", "aria-hidden": "true" }), w = Math.round(f * 1000) / 10; g.append(s("rect", { width: 100, height: 6, fill: "#ff8a8a" }), s("rect", { width: w, height: 6, fill: "#4ade80" }), w > 0 && w < 100 ? s("rect", { x: w - .4, width: .8, height: 6, fill: "#0B1622" }) : s("g", {})); return g; };
/** Tabla: nombre, barra, ganadas, perdidas y acierto. */
const tabla = (L, k) => h("table", { c: "tabla" }, h("thead", {}, h("tr", {}, h("th", {}, ""), h("th", {}, ""), h("th", { title: "Ganadas" }, "G"), h("th", { title: "Perdidas" }, "P"), h("th", {}, "%"))),
  h("tbody", {}, L.filter((x) => x.ganadas + x.perdidas).map((x) => h("tr", {}, h("th", { scope: "row" }, cap(String(x[k]).replace(/^JIJAZO (?=.)/, "").toLowerCase())), h("td", { c: "tb" }, barra(x.ganadas / (x.ganadas + x.perdidas))), h("td", { c: "bien" }, x.ganadas), h("td", { c: "mal" }, x.perdidas), h("td", {}, Math.round(x.acierto) + "%")))));

/** Todos los resultados, por mes: cada fila es un día (VIP) o un JIJAZO. */
function todos(L, conTipo) {
  const meses = {}; for (const x of L) (meses[x.dia.slice(0, 7)] = meses[x.dia.slice(0, 7)] || []).push(x);
  return Object.keys(meses).sort().reverse().map((m, i) => {
    const X = meses[m].slice().reverse(), R = X.flatMap((x) => x.r), g = R.filter((r) => r === "ganada").length, p = R.filter((r) => r === "perdida").length;
    let filas = X; if (!conTipo) { const D = new Map(); for (const x of X) D.set(x.dia, [...x.r, ...(D.get(x.dia) || [])]); filas = [...D].map(([dia, r]) => ({ dia, r })); }
    const d = h("details", {}, h("summary", {}, h("b", {}, cap(NOMMES[+m.slice(5) - 1])), h("span", {}, conTipo ? n1(X.length, "JIJAZO", "JIJAZOS") : ""), h("span", { c: "bien" }, `${g} G`), h("span", { c: "mal" }, `${p} P`)),
      h("ol", { c: "todos" }, filas.map((x) => h("li", {}, h("time", { datetime: x.dia }, `${DIAS[new Date(x.dia + "T12:00:00Z").getUTCDay()].slice(0, 3)} ${corto(x.dia)}`), conTipo && h("span", {}, cap((x.tipo || "JIJAZO").replace(/^JIJAZO (?=.)/, "").toLowerCase())), h("span", { c: "fila" }, x.r.map(ficha1))))));
    if (!i) d.open = true; return d;
  });
}
const NOMMES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const vaBien = (D, k) => (k === "vip" && D.vip.positivo != null ? D.vip.positivo : D[k].mes.acierto == null ? null : D[k].mes.acierto >= 50);

function apuestas(D, k) {
  const x = D[k], b = vaBien(D, k), r = x.racha, G = k === "vip" ? "ganadas" : "ganados", P = k === "vip" ? "perdidas" : "perdidos";
  return [
    h("div", { c: "gran" }, h("b", { c: b == null ? "" : b ? "bien" : "mal" }, pct(x.mes.acierto)), h("span", {}, `de acierto en ${D.mes}`, x.anterior.acierto != null && h("small", {}, `${cap(D.mes_anterior)} a esta fecha: ${pct(x.anterior.acierto)}`))),
    duelo(x.mes, G, P),
    cifras([r.tipo ? r.actual : 0, r.tipo === "perdida" ? `${P} al hilo` : `${G} al hilo`, r.tipo === "perdida" ? "mal" : "bien"], [r.mejor, `mejor racha de ${G}`], [x.peor, `peor racha de ${P}`],
      [`${x.semana.ganadas} G, ${x.semana.perdidas} P`, "últimos 7 días"], [`${x.total.ganadas} G, ${x.total.perdidas} P`, "en total"], k === "vip" ? [x.cuota_prom ?? "Sin datos", "cuota promedio"] : [x.abiertos, "pendientes"]),
  ];
}
const vip = (D) => {
  const V = D.vip, P = V.puntualidad;
  return [
    ...apuestas(D, "vip"),
    h("h3", {}, "Todas las apuestas"), ...todos(V.todos, false),
    h("h3", {}, "Por mes"), tabla(V.meses, "mes"), h("h3", {}, "Por día de la semana"), tabla(V.semana_dias, "d"),
    h("h3", {}, "Hora de envío"), cifras([`${P.a_tiempo} de ${P.dias}`, "días antes de las 12:00 a. m."], [dura(P.demora_prom || 0), "de demora promedio"], [V.manana.length, "listas para mañana"]),
  ];
};
const jz = (D) => {
  const J = D.jz, P = J.puntualidad;
  return [
    ...apuestas(D, "jz"),
    h("h3", {}, `Todos los JIJAZOS (${J.todos.length})`), ...todos(J.todos, true),
    h("h3", {}, "Por tipo"), tabla(J.tipos, "tipo"), h("h3", {}, "Por mes"), tabla(J.meses, "mes"), h("h3", {}, "Por día de la semana"), tabla(J.semana_dias, "d"), h("h3", {}, "Por horario"), tabla(J.franjas, "d"),
    ...(P.leidos ? [h("h3", {}, "Hora de envío"), cifras([P.a_tiempo, "1 hora antes o más", "bien"], [P.justo, "30 min a 1 hora", "medio"], [P.tarde, "menos de 30 min", "mal"])] : []),
  ];
};
/** De madrugada el día recién empieza: se muestra el último día con movimiento. */
export const diaLleno = (d, i) => d.respondieron != null && d.escribieron >= (i ? 1 : 10);
/** Personas del VIP: cuántas hay, cuántas respondieron y cuántas no. */
function personas(D) {
  const Q = D.gente, i = Math.max(0, Q.dias.findIndex(diaLleno));
  const L = Q.dias.slice(0, 14).reverse(), S = Q.dias.filter((d) => d.respondieron != null).slice(0, 7), suma = (k) => S.reduce((t, d) => t + (d[k] || 0), 0);
  return [
    cifras([num(Q.activos), "VIPs activos", "bien"], [num(Q.mes), `nuevos en ${D.mes}`], [num(Q.anterior), `${D.mes_anterior} a esta fecha`]),
    diaDe(Q.dias, i, (d) => (d.respondieron == null ? [cifras([num(d.escribieron), "me escribieron"], [num(d.nuevos), "VIPs nuevos"])] : [
      duelo({ ganadas: d.respondieron, perdidas: d.no }, "respondieron", "no respondieron"),
      cifras([num(d.escribieron), "me escribieron"], [num(d.sin), "sin mi respuesta", d.sin ? "medio" : ""], [num(d.nuevos), "VIPs nuevos"])])),
    S.length > 1 && h("h3", {}, `Últimos ${S.length} días`), S.length > 1 && duelo({ ganadas: suma("respondieron"), perdidas: suma("no") }, "respondieron", "no respondieron"),
    h("h3", {}, "Me escribieron por día"), barras(L.map((d) => ({ v: d.escribieron || 0, e: corto(d.dia), t: fecha(d.dia) })), "#7fb2ff", { desc: "Personas que escribieron por día, últimos 14 días", marcar: (d) => d.v === Math.max(...L.map((x) => x.escribieron || 0)) }),
    Q.seguimiento.enviados > 0 && h("h3", {}, "Seguimiento"), Q.seguimiento.enviados > 0 && duelo({ ganadas: Q.seguimiento.respondieron, perdidas: Q.seguimiento.enviados - Q.seguimiento.respondieron }, "volvieron", "no volvieron"),
  ];
}
function canal(C, color) {
  const util = C.por_hora.filter((x) => x.n >= 5), mejor = util.slice().sort((a, b) => b.prom - a.prom)[0], S = C.semana;
  const hrs = util.filter((x) => x.h >= 7 || x.h < 3).sort((a, b) => ((a.h + 17) % 24) - ((b.h + 17) % 24)), L = C.por_dia.slice(-14);
  return [
    cifras([num(C.suscriptores), "suscriptores"], [num(C.hoy.n), "mandadas hoy"], [num(C.ayer.n), "mandadas ayer"], [num(S.prom), "vistas c/u, 7 días"], S.var_prom != null && [`${S.var_prom > 0 ? "+" : ""}${S.var_prom}%`, "vistas, frente a la semana pasada", S.var_prom >= 0 ? "bien" : "mal"], mejor && [horaH(mejor.h), "la hora que más nos ven", "medio"]),
    h("h3", {}, "Vistas por hora"), barras(hrs.map((x) => ({ v: x.n >= 5 ? x.prom : 0, e: horaH(x.h).replace(/[ .]/g, "").replace("m", ""), t: horaH(x.h), h: x.h })), color, { cada: 2, desc: "Vistas promedio según la hora, últimos 30 días", marcar: (d) => mejor && d.h === mejor.h }),
    h("h3", {}, "Vistas por día"), barras(L.map((x) => ({ v: x.prom, e: corto(x.dia), t: fecha(x.dia) })), color, { desc: "Vistas promedio por día, últimos 14 días", marcar: (d) => d.v === Math.max(...L.map((x) => x.prom)) }),
  ];
}
const mini = (D, k, nombre, ir) => [h("h3", {}, nombre), h("div", { c: "gran" }, h("b", { c: vaBien(D, k) ? "bien" : "mal" }, pct(D[k].mes.acierto)), h("span", {}, `de acierto en ${D.mes}`)), duelo(D[k].mes, k === "vip" ? "ganadas" : "ganados", k === "vip" ? "perdidas" : "perdidos"), tabla(D[k].meses, "mes"),
  h("div", { c: "fila" }, D[k].ultimas.map(ficha1)), h("button", { type: "button", c: "mas", "data-ir": ir }, k === "vip" ? "Ver todas las apuestas" : "Ver todos los JIJAZOS")];
const est = (D) => [
  h("h3", {}, "Personas VIP"), ...personas(D).slice(0, 2), h("button", { type: "button", c: "mas", "data-ir": "cvip" }, "Ver todo de las personas"),
  ...mini(D, "vip", "Apuestas VIP", "vip"), ...mini(D, "jz", "JIJAZOS", "jz"),
  h("h3", {}, "Comunicaciones"),
  h("table", { c: "tabla dos" }, h("thead", {}, h("tr", {}, h("th", {}, ""), h("th", {}, "VIP"), h("th", {}, "JIJAZOS"))), h("tbody", {}, [["Suscriptores", (C) => C.suscriptores], ["Hoy", (C) => C.hoy.n], ["Ayer", (C) => C.ayer.n], ["En el mes", (C) => C.mes.n], ["Vistas c/u", (C) => C.semana.prom]].map(([t, f]) => h("tr", {}, h("th", { scope: "row" }, t), h("td", {}, num(f(D.com_vip))), h("td", {}, num(f(D.com_jz))))))),
];
/** Flechas para cambiar de día. i = 0 es hoy. */
function diaDe(L, inicio, dibujar) {
  let i = inicio; const caja = h("div", {});
  const pinta = () => {
    const mover = (k) => h("button", { type: "button", "aria-label": k > 0 ? "Día anterior" : "Día siguiente", onclick: () => { i += k; pinta(); } }, flecha(k > 0 ? -1 : 1));
    const a = mover(1), b = mover(-1); a.disabled = i >= L.length - 1; b.disabled = i <= 0;
    caja.replaceChildren(h("div", { c: "dia" }, a, h("strong", {}, i === 0 ? "Hoy" : i === 1 ? "Ayer" : fecha(L[i].dia)), b), ...[dibujar(L[i], i)].flat().filter(Boolean));
  };
  pinta(); return caja;
}
const rep = (D) => [diaDe(D.dias, Math.min(1, D.dias.length - 1), (d, i) => {
  const de = (C) => C.por_dia.find((x) => x.dia === d.dia) || { n: 0, prom: 0 }, g = D.gente.dias.find((x) => x.dia === d.dia), cv = de(D.com_vip), cj = de(D.com_jz);
  const fila = (L, k) => (L.length ? h("div", { c: "fila" }, L.map((a) => ficha1(a[k]))) : h("p", { c: "vacio" }, "Ninguno"));
  return [
    i === 0 && h("p", { c: "medio" }, "En curso. Se cierra a las 12:00 a. m."),
    h("h3", {}, "Apuestas VIP"), fila(d.vip, "estado"), h("h3", {}, "JIJAZOS"), fila(d.jz, "resultado"),
    h("h3", {}, "Personas VIP"), g && g.respondieron != null ? duelo({ ganadas: g.respondieron, perdidas: g.no }, "respondieron", "no respondieron") : null, g && cifras([num(g.escribieron), "escribieron"], [num(g.nuevos), "VIPs nuevos"]),
    h("h3", {}, "Comunicaciones"), cifras([num(cv.n), `VIP, ${num(cv.prom)} vistas c/u`], [num(cj.n), `JIJAZOS, ${num(cj.prom)} vistas c/u`]),
  ];
})];
export function ficha(id, D) {
  const p = PUESTOS.find((x) => x.id === id);
  const cuerpo = id === "vip" ? vip(D) : id === "jz" ? jz(D) : id === "cvip" ? [h("h3", {}, "Personas VIP"), ...personas(D), h("h3", {}, "Canal LAS JIJAS"), ...canal(D.com_vip, "#7fb2ff")] : id === "cjz" ? canal(D.com_jz, "#ff9d5c") : id === "est" ? est(D) : rep(D);
  return [h("h2", {}, p.nombre), ...cuerpo.flat().filter(Boolean)];
}
