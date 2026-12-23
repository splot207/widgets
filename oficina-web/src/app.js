import { WebGLRenderer, Scene, PerspectiveCamera, Color, Group, Mesh, InstancedMesh, BufferGeometry, BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, TextureLoader, SRGBColorSpace,
  RepeatWrapping, NeutralToneMapping, HemisphereLight, DirectionalLight, Vector3, Matrix4, Raycaster, Vector2, Plane, PlaneGeometry, RingGeometry, CanvasTexture, MathUtils, DoubleSide } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { PUESTOS, ficha, hora, fecha, h, num } from "./fichas.js";
import { pantalla } from "./pantallas.js";
import { Muneco, ROPERO, alAzar, sana } from "./muneco.js";
import { Tetris, Culebra, REPOSO, COLORES, AN, AL } from "./juegos.js";
import { Red } from "./red.js";

const $ = (i) => document.getElementById(i), R = "/oficina/", tactil = matchMedia("(pointer:coarse)").matches, quieto = matchMedia("(prefers-reduced-motion:reduce)").matches;
let D = null, abierta = null, ultima = null, tresD = null, red = null;
const modo = (m, si) => document.body.classList.toggle(m, si);

// ---------------------------------------------------------------- quién soy: se guarda en este equipo
const CAJON = "jijas-oficina", YO = { n: "", r: sana([]), s: { tetris: 0, culebra: 0 } };
try { const g = JSON.parse(localStorage.getItem(CAJON)); if (g) { YO.n = String(g.n || "").slice(0, 16); YO.r = sana(g.r); for (const k in YO.s) YO.s[k] = Math.max(0, Number(g.s?.[k]) || 0); } } catch { /* sin memoria en este navegador */ }
const guardar = () => { try { localStorage.setItem(CAJON, JSON.stringify(YO)); } catch { /* sin memoria en este navegador */ } };
let avisoT = 0; const avisar = (t) => { $("aviso").textContent = t; $("aviso").hidden = false; clearTimeout(avisoT); avisoT = setTimeout(() => ($("aviso").hidden = true), 2600); };

// ---------------------------------------------------------------- datos (solo estadísticas)
async function leer() {
  const pedir = async (u) => { const r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const L = await Promise.allSettled([pedir("/api/oficina"), D ? Promise.reject() : pedir(R + "datos.json")]);
  const ok = L.filter((x) => x.status === "fulfilled" && x.value && x.value.dias && x.value.gente).map((x) => x.value).sort((a, b) => (a.generado < b.generado ? 1 : -1))[0];
  if (!ok || (D && ok.generado <= D.generado)) return false;
  D = ok; $("act").textContent = `Datos del ${fecha(D.hoy).toLowerCase()}, ${hora(D.generado.slice(0, 16))}`; return true;
}

// ---------------------------------------------------------------- ficha de cada puesto
const botones = {}, JUEGOS = { tetris: "Tetris", culebra: "Culebra" };
for (const p of PUESTOS) {
  const b = document.createElement("button"); b.type = "button"; b.textContent = p.nombre; b.style.setProperty("--c", p.c); b.setAttribute("aria-pressed", "false");
  b.addEventListener("click", () => (abierta === p.id ? cerrar() : abrir(p.id))); $("puestos").append(b); botones[p.id] = b;
}
const contenido = (id) => (id !== "jue" ? ficha(id, D) : [h("h2", {}, "Juegos"), h("div", { c: "cartas" }, Object.entries(JUEGOS).map(([k, n]) => h("button", { type: "button", onclick: () => tresD?.jugar(k) }, n, h("small", {}, YO.s[k] ? `Tu récord: ${num(YO.s[k])}` : "Jugar"))))]);
function abrir(id) {
  if (!D) return;
  abierta = ultima = id; $("cuerpo").replaceChildren(...contenido(id)); $("ficha").style.setProperty("--c", PUESTOS.find((p) => p.id === id).c);
  $("ficha").hidden = false; $("cuerpo").scrollTop = 0; modo("con-ficha", true); for (const k in botones) botones[k].setAttribute("aria-pressed", String(k === id));
  tresD?.visitar(id);
}
function cerrar() {
  const id = abierta; abierta = null; $("ficha").hidden = true; modo("con-ficha", false); for (const k in botones) botones[k].setAttribute("aria-pressed", "false");
  tresD?.volver(); (id && botones[id])?.focus({ preventScroll: true });
}
$("cerrar").addEventListener("click", cerrar);
$("cuerpo").addEventListener("click", (e) => { const b = e.target.closest("[data-ir]"); if (b) abrir(b.dataset.ir); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && abierta) { e.stopImmediatePropagation(); cerrar(); } });

// ---------------------------------------------------------------- oficina 3D
/** Dónde te paras (x, z), desde dónde mira la cámara y hacia dónde. */
const SITIO = {
  vip: { pie: [-11.3, -2.6], ojo: [-11.3, 5.0, -1.2], a: [-11.3, 1.9, -9.6] }, jz: { pie: [9.8, -5.6], ojo: [11.25, 4.4, -2.6], a: [11.25, 2.0, -9.8] },
  cvip: { pie: [-9.4, 3.4], ojo: [-7.6, 4.6, 7.4], a: [-14.6, 1.5, 3.0] }, cjz: { pie: [9.4, 3.4], ojo: [7.6, 4.6, 7.4], a: [14.6, 1.5, 3.0] },
  est: { pie: [0, -4.6], ojo: [0, 4.4, -1.6], a: [0, 1.75, -10] }, rep: { pie: [3.0, -2.2], ojo: [4.45, 2.9, .9], a: [4.45, 1.5, -3.9] }, jue: { pie: [0, 5.9], ojo: [0, 3.4, 10.4], a: [0, 1.5, 3.7] },
};
const ZONA = { vip: [-11.25, -4.6], jz: [11.25, -6.8], cvip: [-11.25, 2.6], cjz: [11.25, 2.6], est: [0, -5.2], rep: [4.45, -2.6], tetris: [-1.95, 5.7], culebra: [1.95, 5.7] };
/** Asientos: [x, z, altura, hacia dónde miran, quién trabaja ahí]. */
const N = 0, S = Math.PI, O = Math.PI / 2, E = -Math.PI / 2, ASIENTOS = [
  ...[0, 1, 2, 3].flatMap((i) => [[-1.8 + i * 1.2, -5.48, .58, N], [-1.8 + i * 1.2, -7.92, .58, S]]),
  [-11.25, -7.35, .65, S, "vip"], [11.25, -8.05, .65, N, "jz"], [-11.25, 1.75, .65, N, "cvip"], [11.25, 1.75, .65, N, "cjz"],
  ...[-12.6, -11.6, -10.6].map((x) => [x, -1.55, .5, N]),
  ...[-1, 1].flatMap((d) => [[-11.85 + d * .72, 8.86, .65, N], [11.85 + d * .72, 8.86, .65, N], [13.9 + d * .49, -3.0 - d * .41, .62, .7], [-5.75, -.2 + d * .5, .5, E], [5.75, -.2 + d * .5, .5, O]]),
  [-8.35, 4.4, .5, O], [-9.05, 5.5, .5, O], [8.35, 4.4, .5, E], [9.05, 5.5, .5, E], [8.4, -4.6, .5, N], [9.3, -3.5, .5, N], [-1.5, 7.4, .5, N], [1.35, 7.6, .5, N], [0, 8.6, .5, N],
];
const RAD = .34, CASA = [0, -.1], ARCO = { x: -15.15, z: -4.35, m: 1.45, centro: [-11.25, -4.35] };
/** Cómo se visten los del equipo. */
const EQUIPO = { vip: [1, 5, 0, 2, 0, 2, 0, 1, 0, 0, 1], jz: [2, 1, 0, 0, 2, 3, 2, 1, 2, 0, 0], cvip: [1, 2, 1, 0, 3, 0, 6, 0, 0, 3, 0], cjz: [3, 0, 0, 1, 0, 3, 5, 1, 0, 2, 0], est: [1, 0, 1, 0, 1, 4, 8, 1, 0, 0, 1] };

async function crear(avance) {
  const lienzo = $("escena"), ren = new WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: "high-performance" });
  ren.toneMapping = NeutralToneMapping; ren.toneMappingExposure = 1.12; const esc = new Scene(); esc.background = new Color("#0a121d");
  const cam = new PerspectiveCamera(52, 1, .15, 90);
  /** La geometría viaja comprimida; los navegadores viejos bajan la versión sin comprimir. */
  const baja = async () => { const gz = "DecompressionStream" in window, r = await fetch(R + "oficina.bin" + (gz ? ".gz" : "")); if (!r.ok) throw new Error("bin"); const b = await r.arrayBuffer(), m = new Uint8Array(b, 0, 2); return m[0] === 0x1f && m[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : b; };
  let listo = 0; const paso = (x) => { avance(10 + 85 * ++listo / 8); return x; };
  const tl = new TextureLoader(), foto = (n) => tl.loadAsync(R + n).then((t) => { t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return paso(t); });
  const [meta, bin, luzA, luzB, luzS, piso, ciudad] = await Promise.all([fetch(R + "oficina.json").then((r) => r.json()).then(paso), baja().then(paso),
    foto("luz-a.webp"), foto("luz-b.webp"), foto("luz-piso.webp"), foto("piso.webp"), foto("ciudad.webp"), document.fonts.load("700 20px Poppins").then(() => document.fonts.load("800 20px Poppins")).catch(() => 0).then(paso)]);

  // ---- choques: muebles [x, z, medio ancho, medio fondo] o [x, z, radio]
  const [LX, LZ0, LZ1] = meta.lim, CHOCA = meta.choca;
  function empuja(p, r = RAD) {
    let toca = false;
    for (const c of CHOCA) {
      if (c.length === 3) { const dx = p.x - c[0], dz = p.z - c[1], d = Math.hypot(dx, dz) || .001, m = c[2] + r; if (d < m) { p.x = c[0] + dx / d * m; p.z = c[1] + dz / d * m; toca = true; } }
      else { const dx = p.x - c[0], dz = p.z - c[1], ax = c[2] + r - Math.abs(dx), az = c[3] + r - Math.abs(dz); if (ax > 0 && az > 0) { toca = true; ax < az ? (p.x += Math.sign(dx || 1) * ax) : (p.z += Math.sign(dz || 1) * az); } }
    }
    const x = MathUtils.clamp(p.x, -LX + r, LX - r), z = MathUtils.clamp(p.z, LZ0 + r, LZ1 - r); if (x !== p.x || z !== p.z) toca = true; p.x = x; p.z = z; return toca;
  }
  const libre = (x, z) => { const p = { x, z }; return !empuja(p, RAD - .04); };
  const G = .3, NX = Math.ceil(2 * LX / G) + 1, NZ = Math.ceil((LZ1 - LZ0) / G) + 1, vx = (n) => n * G - LX, vz = (n) => n * G + LZ0;
  const LIBRE = new Uint8Array(NX * NZ); for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) LIBRE[x + z * NX] = libre(vx(x), vz(z)) ? 1 : 0;
  /** Camino corto rodeando muebles y paredes. */
  function camino(a, b) {
    const ini = Math.round((a.x + LX) / G) + Math.round((a.z - LZ0) / G) * NX; let fin = ini, mejor = 1e9; const de = new Int32Array(NX * NZ).fill(-2), cola = [ini]; de[ini] = -1;
    for (let q = 0; q < cola.length; q++) {
      const n = cola[q], x = n % NX, z = (n / NX) | 0, d = Math.hypot(vx(x) - b.x, vz(z) - b.z); if (d < mejor) { mejor = d; fin = n; if (d < G * .75) break; }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Z = z + dz, m = X + Z * NX; if (X >= 0 && X < NX && Z >= 0 && Z < NZ && de[m] === -2 && LIBRE[m]) { de[m] = n; cola.push(m); } }
    }
    const L = []; for (let n = fin; n !== -1; n = de[n]) L.push({ x: vx(n % NX), z: vz((n / NX) | 0) }); L.reverse(); if (mejor < G) L.push({ x: b.x, z: b.z });
    const recto = (p, q) => { const d = Math.hypot(q.x - p.x, q.z - p.z), s = Math.ceil(d / .15); for (let t = 1; t <= s; t++) if (!libre(p.x + (q.x - p.x) * t / s, p.z + (q.z - p.z) * t / s)) return false; return true; };
    const out = []; let p = a, j = 0; while (j < L.length) { let e = L.length - 1; while (e > j && !recto(p, L[e])) e--; out.push(L[e]); p = L[e]; j = e + 1; } return out;
  }

  const aLineal = Array.from({ length: 256 }, (_, i) => { const c = i / 255; return Math.round(65535 * (c < .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)); });
  function geo(n) {
    const m = meta.partes[n], v = new DataView(bin, m.v), P = new Float32Array(m.nv * 3), N = new Int8Array(m.nv * 4), U = new Uint16Array(m.nv * 2), C = new Uint16Array(m.nv * 4);
    for (let i = 0; i < m.nv; i++) { const o = i * 20; for (let k = 0; k < 3; k++) { P[i * 3 + k] = m.lo[k] + v.getUint16(o + k * 2, true) / 65535 * m.sz[k]; N[i * 4 + k] = v.getInt8(o + 12 + k); C[i * 4 + k] = aLineal[v.getUint8(o + 16 + k)]; } C[i * 4 + 3] = 65535; U[i * 2] = v.getUint16(o + 8, true); U[i * 2 + 1] = v.getUint16(o + 10, true); }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(P, 3)); g.setAttribute("normal", new BufferAttribute(N, 4, true)); g.setAttribute("color", new BufferAttribute(C, 4, true)); g.setAttribute("uv", new BufferAttribute(U, 2, true)); g.setIndex(new BufferAttribute(new Uint32Array(bin.slice(m.i, m.i + m.ni * 4)), 1)); return g;
  }
  // ---- la oficina, por partes: las paredes de afuera se ocultan si las ves por detrás y los tabiques se aclaran si te tapan
  const FUERZA = meta.luz * Math.PI, PARTE = {}, LUZ = { a: luzA, b: luzB };
  const parte = (n) => (PARTE[n] = PARTE[n] || { g: new Group(), m: [], v: 1 }), agrega = (n, g, m) => { const p = parte(n); if (p.g.parent !== esc) esc.add(p.g); p.g.add(new Mesh(g, m)); p.m.push(m); };
  const emi = new Color(1.6, 1.6, 1.6);
  for (const n in meta.partes) {
    if (n === "floor" || n === "ball") continue; const [q, atlas] = n.split("@");
    if (atlas) agrega(q, geo(n), new MeshBasicMaterial({ vertexColors: true, lightMap: LUZ[atlas], lightMapIntensity: FUERZA })); else agrega(n.replace(/^e_/, ""), geo(n), new MeshBasicMaterial({ vertexColors: true, color: emi }));
  }
  luzS.channel = 1; piso.wrapS = piso.wrapT = RepeatWrapping; const gp = geo("floor"), pp = gp.attributes.position;
  gp.setAttribute("uv1", gp.attributes.uv); gp.setAttribute("uv", new BufferAttribute(new Float32Array(Array.from({ length: pp.count }, (_, i) => [pp.getX(i) / 7.6, pp.getZ(i) / 5.7]).flat()), 2));
  esc.add(new Mesh(gp, new MeshBasicMaterial({ map: piso, lightMap: luzS, lightMapIntensity: FUERZA })));
  // pantallas y ventanas
  const PAN = {};
  for (const { n, p, c } of meta.pantallas) {
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(c.flat()), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new MeshBasicMaterial({ toneMapped: false }); if (n === "win") m.map = ciudad; else (PAN[n] = PAN[n] || []).push(m); agrega(p, g, m);
  }
  // el monitor de Apuestas VIP también se ve desde la silla del que trabaja ahí
  { const { p, c } = meta.pantallas.find((q) => q.n === "vip" && q.p === "props"), v = c.map((k) => new Vector3(...k)), nor = v[1].clone().sub(v[0]).cross(v[3].clone().sub(v[0])).normalize().multiplyScalar(-.085), g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([v[1], v[0], v[3], v[2]].flatMap((k) => k.add(nor).toArray())), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); const m = new MeshBasicMaterial({ toneMapped: false }); PAN.vip.push(m); agrega(p, g, m); }
  const pinta1 = (n) => { const t = pantalla(n, D, [{ n: YO.n || "Tú", s: YO.s }, ...[...OTROS.values()].map((o) => o)]); PAN[n][0].map?.dispose(); for (const m of PAN[n]) { m.map = t; m.needsUpdate = true; } };
  const pintar = () => { for (const n in PAN) pinta1(n); };
  const MURO = { n: (c) => c.z < LZ0 - .02, s: (c) => c.z > LZ1 + .02, o: (c) => c.x < -LX - .02, e: (c) => c.x > LX + .02 };
  const TAB = [...meta.tabiques, ["g1", -5.95, -4.05, -2.95, -3.85, 2.6], ["g2", 2.95, -4.05, 5.95, -3.8, 2.6]];
  /** ¿La línea de la cámara al punto cruza este tabique? */
  function tapa([, x0, z0, x1, z1, alto], o, d) {
    let a = 0, b = 1; for (const [p, q, lo, hi] of [[o.x, d.x, x0 - .25, x1 + .25], [o.y, d.y, 0, alto + .15], [o.z, d.z, z0 - .1, z1 + .1]]) { const v = q - p; if (Math.abs(v) < 1e-6) { if (p < lo || p > hi) return false; continue; } const t0 = (lo - p) / v, t1 = (hi - p) / v; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1)); } return a < b && a < .97;
  }
  function paredes(dt, puntos) {
    for (const k in MURO) if (PARTE[k]) PARTE[k].g.visible = !MURO[k](cam.position);
    const cubre = new Set(); for (const t of TAB) if (puntos.some((p) => tapa(t, cam.position, p))) cubre.add(t[0]);
    for (const n of new Set(TAB.map((t) => t[0]))) { const p = PARTE[n]; if (!p) continue; const q = cubre.has(n) ? .16 : 1; p.v = dt ? MathUtils.damp(p.v, q, 10, dt) : q; if (Math.abs(p.v - q) < .01) p.v = q; const tr = p.v < 1; for (const m of p.m) { if (m.transparent !== tr) { m.transparent = tr; m.depthWrite = !tr; m.needsUpdate = true; } m.opacity = p.v; } }
  }

  // ---- personas
  esc.add(new HemisphereLight("#dfe8f7", "#b08a63", 2.1)); const sol = new DirectionalLight("#ffeccd", 2.5); sol.position.set(-3, 8, 6); esc.add(sol);
  const cs = document.createElement("canvas"); cs.width = cs.height = 64; const cx = cs.getContext("2d"), gr = cx.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, "rgba(0,0,0,.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
  const matS = new MeshBasicMaterial({ map: new CanvasTexture(cs), transparent: true, depthWrite: false }), geoS = new PlaneGeometry(1, 1);
  const sombra = (s) => { const o = new Mesh(geoS, matS); o.scale.set(s, s, 1); o.rotation.x = -Math.PI / 2; o.position.y = .052; o.renderOrder = 1; return o; };
  const GENTE = {}, OTROS = new Map();
  for (const [k, m] of Object.entries(meta.personas)) { const u = new Muneco(EQUIPO[k]); u.g.position.set(m.x, 0, m.z); u.g.rotation.y = m.ry; u.ry = m.ry; u.sit = m.sit; if (m.sit) u.sentar(); else u.g.add(sombra(1.2)); esc.add(u.g); GENTE[k] = u; }
  const yo = new Muneco(YO.r), ang = Math.random() * 6.3; yo.g.position.set(CASA[0] + Math.sin(ang) * 1.3, 0, CASA[1] + Math.cos(ang) * 1.3); yo.g.rotation.y = Math.PI; esc.add(yo.g);
  const plano = (r0, r1, c, y) => { const o = new Mesh(new RingGeometry(r0, r1, 40), new MeshBasicMaterial({ color: c, toneMapped: false, side: DoubleSide })); o.rotation.x = -Math.PI / 2; o.position.y = y; esc.add(o); return o; };
  const miSombra = sombra(1.25), aro = plano(.46, .52, "#4ade80", .054), meta0 = plano(.16, .24, "#F8CD65", .056); meta0.visible = false; esc.add(miSombra);
  const bola = new Group(); bola.add(new Mesh(geo("ball"), new MeshStandardMaterial({ vertexColors: true, roughness: .5 }))); bola.children[0].position.y = -.2; bola.position.set(ARCO.centro[0], .22, ARCO.centro[1]); esc.add(bola); const vb = new Vector3(), sb = sombra(.55); esc.add(sb);

  // ---- nombres sobre cada uno
  const etiqueta = (t, c, fn) => { const e = document.createElement(fn ? "button" : "span"); if (fn) { e.type = "button"; e.tabIndex = -1; e.addEventListener("click", fn); } e.className = "nombre " + c; e.textContent = t; $("nombres").append(e); return e; };
  const ETI = PUESTOS.filter((p) => GENTE[p.id]).map((p) => { const e = etiqueta(p.nombre, "", () => abrir(p.id)); e.style.color = p.c; return { e, o: GENTE[p.id].g }; });
  const miEti = { e: etiqueta(YO.n, "jugador mio"), o: yo.g }; ETI.push(miEti);

  // ---- los demás
  const contar = (c) => { const n = OTROS.size + 1; $("gente").textContent = c === "bien" ? n1a(n) : c === "pausa" ? "En pausa" : c === "llena" ? "Sala llena" : "Conectando"; $("gente").className = c; estado = c; }; let estado = "mal";
  const n1a = (n) => (n === 1 ? "Solo tú" : `${n} en la oficina`);
  const quita = (i) => { const o = OTROS.get(i); if (!o) return; esc.remove(o.m.g); o.m.limpia(); o.eti.e.remove(); ETI.splice(ETI.indexOf(o.eti), 1); OTROS.delete(i); };
  function pon(p) {
    let o = OTROS.get(p.i); if (!o) { const m = new Muneco(p.r); m.g.position.set(p.x, 0, p.z); m.g.rotation.y = p.g; m.g.add(sombra(1.25)); esc.add(m.g); const eti = { e: etiqueta(p.n, "jugador"), o: m.g }; ETI.push(eti); o = { m, eti, v: 0 }; OTROS.set(p.i, o); } else if (String(sana(p.r)) !== String(o.m.r)) o.m.vestir(p.r);
    o.eti.e.textContent = p.n; Object.assign(o, { n: p.n, s: p.s, x: p.x, z: p.z, r: p.g, e: p.e });
  }
  red = new Red(() => ({ n: YO.n, r: YO.r, s: YO.s, x: +yo.g.position.x.toFixed(2), z: +yo.g.position.z.toFixed(2), g: +(MathUtils.euclideanModulo(silla ? mira : yo.g.rotation.y, Math.PI * 2)).toFixed(2), e: juego ? 1 : silla ? 2 : 0 }), {
    hola(d) { miId = d.i; const hay = new Set(d.L.map((p) => p.i)); for (const i of [...OTROS.keys()]) if (!hay.has(i)) quita(i); d.L.forEach(pon); contar("bien"); D && pinta1("pts"); },
    entra(d) { const nuevo = !OTROS.has(d.p.i); pon(d.p); contar("bien"); if (nuevo) avisar(`Entró ${d.p.n}`); pinta1("pts"); }, cambia(d) { pon(d.p); pinta1("pts"); }, sale(d) { quita(d.i); contar("bien"); pinta1("pts"); },
    m(d) { for (const [i, x, z, g, e] of d.m) { const o = OTROS.get(i); if (o) Object.assign(o, { x, z, r: g, e }); } },
    b(d) { bola.position.x = d.b[0]; bola.position.z = d.b[1]; vb.set(d.b[2], 0, d.b[3]); },
    estado(c) { if (c !== "bien") for (const i of [...OTROS.keys()]) quita(i); contar(c); },
  });

  // ---- sentarse: la vista pasa a primera persona
  let silla = null, mira = 0, baja1 = 0, miId = 0;
  const cercaDe = (q, a) => Math.hypot(q.x - a[0], q.z - a[1]) < .3, ocupa = (a) => [...OTROS.values()].find((o) => o.e === 2 && cercaDe(o, a)), asientoEn = (x, z, d) => { let m = null; for (const a of ASIENTOS) { const k = Math.hypot(x - a[0], z - a[1]); if (k < d && !ocupa(a)) { d = k; m = a; } } return m; };
  function sentarse(a) {
    if (abierta) cerrar(); teclas.clear(); ruta = []; alLlegar = null; meta0.visible = false; silla = a; mira = a[3]; baja1 = -.06; vel = 0; yo.g.position.set(a[0], 0, a[1]); yo.g.rotation.y = a[3]; yo.camina(0, 0, true); yo.sentar(a[2]);
    modo("sentado", true); $("parar").hidden = false; quitarAyuda(); red.pulso();
  }
  function pararse() {
    if (!silla) return; const [x, z, , r] = silla, p = yo.g.position; silla = null; $("parar").hidden = true; modo("sentado", false); yo.camina(0, 0, true); yo.p.head.rotation.set(0, 0, 0);
    // el lugar libre más cercano, primero por delante
    let m = null, md = 9; for (let i = 0; i < 16; i++) for (const d of [.8, 1.1, 1.5]) { const g = r + (i + 1 >> 1) * (i % 2 ? 1 : -1) * Math.PI / 8, q = { x: x - Math.sin(g) * d, z: z - Math.cos(g) * d }; if (d + i * .02 < md && libre(q.x, q.z)) { md = d + i * .02; m = q; } }
    if (m) { p.x = m.x; p.z = m.z; } else empuja(p); giro = r; alza = .62;
  }
  $("parar").addEventListener("click", pararse);

  // ---- máquinas de juego
  const CEL = meta.juegos.cel, MAQ = {}, m4 = new Matrix4(), col = COLORES.map((c) => new Color(c));
  for (const k in JUEGOS) { const [x, z, y] = meta.juegos[k], im = new InstancedMesh(new RoundedBoxGeometry(CEL * .94, CEL * .94, CEL * .8, 2, CEL * .12), new MeshStandardMaterial({ roughness: .35 }), AN * AL + 8); im.position.set(x - CEL * (AN / 2 - .5), y + CEL * (AL - .5), z + .02); im.frustumCulled = false; esc.add(im); MAQ[k] = im; poner(k, REPOSO[k]); }
  function poner(k, L) { const im = MAQ[k]; L.forEach(([x, y, c, s], i) => { im.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(x * CEL, -y * CEL, 0)); im.setColorAt(i, col[c]); }); im.count = L.length; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  let juego = null, cual = null, vistos = "";
  function jugar(k) {
    if (abierta) cerrar(); pararse(); teclas.clear(); ruta = []; meta0.visible = false; cual = k; juego = k === "tetris" ? new Tetris() : new Culebra(); vistos = ""; const [x] = meta.juegos[k]; yo.g.position.set(x, 0, 5.75); yo.g.rotation.y = 0;
    modo("modo-juego", true); $("juego").hidden = false; $("fin").hidden = true; $("casilla").hidden = k !== "tetris"; $("teclas").textContent = tactil ? "" : k === "tetris" ? "Flechas para mover y girar. Espacio para soltar." : "Flechas para moverte."; $("teclas").hidden = tactil; $("mando").hidden = !tactil; mandos(k); document.activeElement?.blur(); red.pulso();
  }
  function salirJuego() { if (!juego) return; poner(cual, REPOSO[cual]); juego = null; $("juego").hidden = true; modo("modo-juego", false); giro = 0; alza = .55; }
  function verJuego() {
    const t = [juego.puntos, juego.nivel, juego.fin].join(); poner(cual, juego.celdas()); if (t === vistos) return; vistos = t; $("puntos").textContent = num(juego.puntos); $("nivel").textContent = juego.nivel;
    const S = juego.siguiente(); if (S) { const c = $("sigue"), x = c.getContext("2d"); x.clearRect(0, 0, 96, 60); const mx = Math.min(...S.map((q) => q[0])), an = Math.max(...S.map((q) => q[0])) - mx + 1, my = Math.min(...S.map((q) => q[1])), al = Math.max(...S.map((q) => q[1])) - my + 1; for (const [a, b, k] of S) { x.fillStyle = COLORES[k]; x.beginPath(); x.roundRect((a - mx) * 22 + (96 - an * 22) / 2 + 1, (b - my) * 22 + (60 - al * 22) / 2 + 1, 20, 20, 4); x.fill(); } }
    if (juego.fin) { const mejor = juego.puntos > YO.s[cual]; if (mejor) { YO.s[cual] = juego.puntos; guardar(); red.avisa(); pinta1("pts"); avisar("Nuevo récord"); } $("fin").hidden = false; if (!tactil) $("otra").focus(); }
    $("record").textContent = num(Math.max(YO.s[cual], juego.puntos));
  }
  $("salir").addEventListener("click", salirJuego); $("otra").addEventListener("click", () => jugar(cual));
  const FLE = { izq: "M15 5l-7 7 7 7", der: "M9 5l7 7-7 7", arr: "M5 15l7-7 7 7", aba: "M5 9l7 7 7-7", cae: "M6 4l6 6 6-6M6 12l6 6 6-6", gira: "M19 12a7 7 0 1 1-2.2-5.1M19 3v5h-5" }, NOM = { izq: "Izquierda", der: "Derecha", arr: "Arriba", aba: "Abajo", cae: "Soltar" };
  function mandos(k) {
    $("mando").replaceChildren(...(k === "tetris" ? ["izq", "der", "arr", "aba", "cae"] : ["izq", "arr", "aba", "der"]).map((a) => {
      const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", k === "tetris" && a === "arr" ? "Girar" : NOM[a]); const g = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path"); for (const [q, v] of [["viewBox", "0 0 24 24"], ["width", 30], ["height", 30]]) g.setAttribute(q, v); for (const [q, v] of [["d", FLE[k === "tetris" && a === "arr" ? "gira" : a]], ["fill", "none"], ["stroke", "currentColor"], ["stroke-width", 2.6], ["stroke-linecap", "round"], ["stroke-linejoin", "round"]]) p.setAttribute(q, v); g.append(p); b.append(g);
      let t = 0; const alto = () => { clearTimeout(t); t = 0; }, rep = () => { juego?.accion(a); t = setTimeout(rep, 65); };
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); juego?.accion(a); if (k === "tetris" && "izq der aba".includes(a)) t = setTimeout(rep, 220); }); for (const e of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(e, alto); return b;
    }));
  }

  // ---- vestidor
  let ropa = false, antesYo = null;
  function vestidor() {
    if (abierta) cerrar(); pararse(); teclas.clear(); ruta = []; ropa = true; antesYo = JSON.stringify(YO); $("nombre").value = YO.n; $("listo").textContent = YO.n ? "Guardar" : "Entrar"; $("vestidor").hidden = false; modo("modo-ropa", true); filas(); if (!tactil) $("nombre").focus();
  }
  const viste = () => { yo.vestir(YO.r); if (yo.g.visible) filas(); };
  function filas() {
    const y = $("ropero").scrollTop, foco = document.activeElement?.dataset?.f; $("ropero").replaceChildren(...ROPERO.map(([, t, L], i) => h("fieldset", {}, h("legend", {}, t), h("div", {}, L.map((o, j) => {
      const c = o[0] === "#", b = h("button", { type: "button", "aria-pressed": String(YO.r[i] === j), "data-f": `${i}-${j}`, c: c ? "color" : "", onclick: () => { YO.r[i] = j; viste(); } }, c ? "" : o); if (c) { b.style.background = o; b.setAttribute("aria-label", `${t} ${j + 1}`); } return b;
    }))))); $("ropero").scrollTop = y; if (foco) $("ropero").querySelector(`[data-f="${foco}"]`)?.focus({ preventScroll: true });
  }
  $("azar").addEventListener("click", () => { YO.r = alAzar(); viste(); });
  $("vestidor").addEventListener("submit", (e) => { e.preventDefault(); const n = $("nombre").value.replace(/[^\p{L}\p{N} ._$-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 16); if (!n) { $("nombre").value = ""; $("nombre").reportValidity(); return; } YO.n = n; guardar(); entrar(); });
  function entrar() {
    ropa = false; $("vestidor").hidden = true; modo("modo-ropa", false); document.activeElement?.blur(); miEti.e.textContent = YO.n; $("yo").hidden = $("puestos").hidden = false; giro = 0; alza = .8; pinta1("pts"); if (!red.activo) { red.entrar(); contar("mal"); ayuda(); } else if (antesYo !== JSON.stringify(YO)) red.avisa();
  }
  $("cambiar").addEventListener("click", vestidor);

  // ---- controles
  const teclas = new Set(), pal = { x: 0, y: 0 }; let giro = 0, alza = .8, zoom = 9.5, ruta = [], alLlegar = null, zona = null, corro = false;
  const TEC = { KeyW: "u", ArrowUp: "u", KeyS: "d", ArrowDown: "d", KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r" }, TJ = { u: "arr", d: "aba", l: "izq", r: "der" };
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || ropa) return; corro = e.shiftKey;
    if (juego) { if (e.key === "Escape") return salirJuego(); if (juego.fin) return; const a = e.code === "Space" ? "cae" : TJ[TEC[e.code]]; if (a) { e.preventDefault(); if (!(e.repeat && (a === "cae" || a === "arr"))) juego.accion(a); } return; }
    if (silla && !abierta && (e.code === "KeyE" || e.key === "Escape")) return pararse();
    if (e.code === "KeyE" && zona && !abierta) return usar();
    const flechas = e.code.startsWith("Arrow"); if (!TEC[e.code] || (abierta && flechas)) return;
    if (abierta) cerrar(); if (silla) pararse(); teclas.add(TEC[e.code]); if (flechas) e.preventDefault(); quitarAyuda();
  });
  addEventListener("keyup", (e) => { corro = e.shiftKey; teclas.delete(TEC[e.code]); }); addEventListener("blur", () => teclas.clear());
  const usar = () => (zona[0] === "#" ? sentarse(ASIENTOS[zona.slice(1)]) : JUEGOS[zona] ? jugar(zona) : abrir(zona)); $("ver").addEventListener("click", () => zona && usar());
  $("palanca").hidden = !tactil; const base = $("palanca"), bolita = base.firstElementChild;
  const moverPal = (e) => { const r = base.getBoundingClientRect(); let x = e.clientX - r.left - 56, y = e.clientY - r.top - 56; const d = Math.hypot(x, y), m = 40; if (d > m) { x *= m / d; y *= m / d; } pal.x = x / m; pal.y = y / m; bolita.style.transform = `translate(${x}px,${y}px)`; };
  base.addEventListener("pointerdown", (e) => { base.setPointerCapture(e.pointerId); moverPal(e); quitarAyuda(); }); base.addEventListener("pointermove", (e) => base.hasPointerCapture(e.pointerId) && moverPal(e));
  const sueltaPal = () => { pal.x = pal.y = 0; bolita.style.transform = ""; }; base.addEventListener("pointerup", sueltaPal); base.addEventListener("pointercancel", sueltaPal);
  const ray = new Raycaster(), suelo = new Plane(new Vector3(0, 1, 0), 0), tmp = new Vector3(), tmp2 = new Vector3(), dedos = new Map(); let arr = null, pinza = 0;
  const acerca = (k) => (zoom = MathUtils.clamp(zoom * k, 3.6, 24));
  lienzo.addEventListener("wheel", (e) => { e.preventDefault(); if (!abierta && !juego && !ropa) acerca(Math.exp(MathUtils.clamp(e.deltaY, -120, 120) * .0012)); }, { passive: false });
  lienzo.addEventListener("pointerdown", (e) => { dedos.set(e.pointerId, [e.clientX, e.clientY]); lienzo.setPointerCapture(e.pointerId); if (dedos.size === 1) arr = { d: 0 }; else { pinza = 0; if (arr) arr.d = 99; } });
  lienzo.addEventListener("pointermove", (e) => {
    const v = dedos.get(e.pointerId); if (!v || !arr) return; const dx = e.clientX - v[0], dy = e.clientY - v[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size > 1) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinza && d) acerca(pinza / d); pinza = d; return; }
    arr.d += Math.hypot(dx, dy); if (arr.d > 6 && silla && !abierta) { mira += dx * .0045; baja1 = MathUtils.clamp(baja1 + dy * .0035, -.9, .8); return; } if (arr.d > 6 && !abierta && !juego) { giro -= dx * .006; alza = MathUtils.clamp(alza + dy * .004, .12, 1.35); }
  });
  lienzo.addEventListener("pointercancel", (e) => { dedos.delete(e.pointerId); arr = null; });
  lienzo.addEventListener("pointerup", (e) => {
    dedos.delete(e.pointerId); if (dedos.size) return; const toque = arr && arr.d < 8; arr = null; if (!toque || ropa || juego) return;
    ray.setFromCamera(new Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam);
    for (const k in GENTE) if (ray.intersectObject(GENTE[k].g, true).length) return abrir(k);
    if (abierta || silla) return; for (const k in MAQ) { const [x, z, y] = meta.juegos[k]; if (ray.ray.intersectPlane(new Plane(new Vector3(0, 0, 1), -z), tmp) && Math.abs(tmp.x - x) < .75 && tmp.y > y && tmp.y < y + 2.8 && cam.position.z > z) return jugar(k); }
    if (ray.ray.intersectPlane(suelo, tmp)) { const p = { x: tmp.x, z: tmp.z }, s = asientoEn(p.x, p.z, .55); if (s) ir({ x: s[0], z: s[1] }, () => !ocupa(s) && sentarse(s)); else { empuja(p); ir(p); } quitarAyuda(); }
  });
  function ir(p, fin) { ruta = camino(yo.g.position, p); alLlegar = fin || null; meta0.visible = !fin && ruta.length > 0; if (ruta.length) { meta0.position.x = ruta.at(-1).x; meta0.position.z = ruta.at(-1).z; } }
  const quitarAyuda = () => $("ayuda").classList.add("fuera"), ayuda = () => { $("ayuda").textContent = tactil ? "Camina con la palanca, desliza para mirar y junta los dedos para acercar." : "Camina con W A S D o clic en el piso. Arrastra para mirar, rueda para acercar."; setTimeout(quitarAyuda, 9000); };

  // ---- cámara
  const ojo = new Vector3(), a = new Vector3(), ojoQ = new Vector3(), aQ = new Vector3(), pies = new Vector3(), cara = new Vector3(); let corre = 0, correQ = 0, corY = 0, corYQ = 0;
  function apuntar() {
    const p = yo.g.position, alto = innerWidth <= 760; correQ = corYQ = 0;
    if (juego) { const [x, z, y] = meta.juegos[cual], c = y + CEL * AL / 2, d = cam.aspect < .8 ? 4.3 : 3.7; ojoQ.set(x, c + 1.05, z + d); aQ.set(x, c, z); if (tactil) corYQ = innerHeight * .05; }
    else if (ropa) { const d = 3.5; ojoQ.set(p.x + .35, 1.75, p.z + d); aQ.set(p.x, .98, p.z); const f = $("vestidor"); if (alto) corYQ = f.offsetHeight / 2; else correQ = f.offsetWidth / 2; if (alto) { tmp.subVectors(ojoQ, aQ).multiplyScalar(1.35); ojoQ.addVectors(aQ, tmp); } }
    else if (silla) { const y = yo.cuerpo.position.y + 1.63, k = Math.cos(baja1), f = silla[4] ? 0 : .16, b = silla[4] ? .24 : 0; ojoQ.set(p.x - Math.sin(mira) * f + Math.sin(silla[3]) * b, y, p.z - Math.cos(mira) * f + Math.cos(silla[3]) * b); aQ.set(ojoQ.x - Math.sin(mira) * k * 4, y + Math.sin(baja1) * 4, ojoQ.z - Math.cos(mira) * k * 4); if (abierta) { if (alto) corYQ = $("ficha").offsetHeight / 2; else correQ = $("ficha").offsetWidth / 2; } }
    else if (abierta) {
      const s = SITIO[abierta]; ojoQ.fromArray(s.ojo); aQ.fromArray(s.a); if (alto) corYQ = $("ficha").offsetHeight / 2; else correQ = $("ficha").offsetWidth / 2;
      tmp.subVectors(ojoQ, aQ).multiplyScalar(cam.aspect < 1 ? 1.5 : cam.aspect < 1.5 ? 1.2 : 1.05); ojoQ.addVectors(aQ, tmp);
    } else { const d = zoom * (cam.aspect < 1 ? 1.15 : 1); aQ.set(p.x, 1.15, p.z); ojoQ.set(p.x + Math.sin(giro) * Math.cos(alza) * d, 1.15 + Math.sin(alza) * d, p.z + Math.cos(giro) * Math.cos(alza) * d); }
  }
  let calidad = 1, pr = 1; const topePR = () => Math.min(devicePixelRatio || 1, tactil ? 1.6 : 1.75);
  function medir() { const w = innerWidth, hh = innerHeight; pr = topePR() * calidad; ren.setPixelRatio(pr); ren.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix(); }
  addEventListener("resize", medir); medir(); apuntar(); ojo.copy(ojoQ); a.copy(aQ);
  /** Si la PC va lenta baja la nitidez. Si bajarla no ayuda (el navegador es el que frena), la devuelve y no insiste. */
  let suma = 0, cuadros = 0, previo = null, libreQ = true;
  function ajusta(ms) {
    if (!libreQ || ms > 250) return; suma += ms; if (++cuadros < 60) return; const m = suma / cuadros; suma = cuadros = 0;
    if (previo && m > previo.m * .92) { calidad = previo.c; previo = null; libreQ = false; medir(); return; }
    previo = null; if (m > 24 && calidad > .5) { previo = { m, c: calidad }; calidad = Math.max(.5, calidad * .8); medir(); }
  }

  const gira = (de, hasta, k) => de + MathUtils.euclideanModulo(hasta - de + Math.PI, Math.PI * 2) * k - Math.PI * k;
  let t = 0, vel = 0, gol = 0;
  function tick(dt) {
    t += dt; const p = yo.g.position; let mx = 0, mz = 0;
    if (silla && !abierta && Math.hypot(pal.x, pal.y) > .5) pararse(); if (!abierta && !juego && !ropa) { mx = (teclas.has("r") - teclas.has("l")) + pal.x; mz = (teclas.has("d") - teclas.has("u")) + pal.y; }
    let L = Math.hypot(mx, mz); const lados = teclas.has("r") - teclas.has("l");
    if (L > .12) { ruta = []; alLlegar = null; meta0.visible = false; const f = Math.min(1, L), c = Math.cos(giro), s = Math.sin(giro); [mx, mz] = [(mx * c + mz * s) / L * f, (mz * c - mx * s) / L * f]; L = f; }
    else if (ruta.length) { const q = ruta[0], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < .14) { ruta.shift(); L = 0; if (!ruta.length) { meta0.visible = false; alLlegar?.(); alLlegar = null; } } else { mx = dx / d; mz = dz / d; L = 1; } }
    else L = 0;
    vel = MathUtils.damp(vel, L > .12 ? (corro || abierta ? 6.4 : 4.1) * L : 0, 12, dt);
    if (L > .12) { p.x += mx / L * vel * dt; p.z += mz / L * vel * dt; empuja(p); yo.g.rotation.y = gira(yo.g.rotation.y, Math.atan2(mx, mz) + Math.PI, 1 - Math.exp(-12 * dt)); }
    if (ropa) yo.g.rotation.y = gira(yo.g.rotation.y, Math.PI + .12 + (quieto ? 0 : Math.sin(t * .8) * .55), 1 - Math.exp(-6 * dt));
    if (!silla) yo.camina(vel, dt, quieto); else { const w = [...OTROS.entries()].find(([i, o]) => i < miId && o.e === 2 && cercaDe(o, silla)); if (w) pararse(); } if (juego) { yo.p.armL.rotation.x = yo.p.armR.rotation.x = 1.1; juego.tick(dt); verJuego(); }
    miSombra.position.x = aro.position.x = p.x; miSombra.position.z = aro.position.z = p.z;
    for (const o of OTROS.values()) { const q = o.m.g.position, x0 = q.x, z0 = q.z; q.x = MathUtils.damp(q.x, o.x, 11, dt); q.z = MathUtils.damp(q.z, o.z, 11, dt); if (Math.hypot(o.x - q.x, o.z - q.z) > 5) { q.x = o.x; q.z = o.z; } o.v = MathUtils.damp(o.v, Math.min(7, Math.hypot(q.x - x0, q.z - z0) / dt), 14, dt); o.m.g.rotation.y = gira(o.m.g.rotation.y, o.r, 1 - Math.exp(-12 * dt)); const as = o.e === 2 && ASIENTOS.find((a) => cercaDe(o, a)); if (as) { q.x = as[0]; q.z = as[1]; o.m.g.rotation.y = as[3]; o.m.sentar(as[2]); o.m.p.head.rotation.y = MathUtils.damp(o.m.p.head.rotation.y, MathUtils.clamp(MathUtils.euclideanModulo(o.r - as[3] + Math.PI, Math.PI * 2) - Math.PI, -1.4, 1.4), 9, dt); } else { o.m.p.head.rotation.y = 0; o.m.camina(o.v < .15 ? 0 : o.v, dt, quieto); } if (o.e === 1) o.m.p.armL.rotation.x = o.m.p.armR.rotation.x = 1.1; }
    // balón
    const o = bola.position, bx = o.x - p.x, bz = o.z - p.z, bd = Math.hypot(bx, bz); if (bd < .55 && vel > .5) { const vx = bx / (bd || 1) * (vel + 2), vz = bz / (bd || 1) * (vel + 2); if (Math.hypot(vx - vb.x, vz - vb.z) > 1.2) red.manda({ t: "b", x: o.x, z: o.z, vx, vz }); vb.set(vx, 0, vz); }
    if (vb.lengthSq() > .0004) { const x0 = o.x, z0 = o.z; o.x += vb.x * dt; o.z += vb.z * dt; const xx = o.x, zz = o.z; if (empuja(o, .2)) { if (vb.x < -.3 && xx < ARCO.x + .75 && Math.abs(zz - ARCO.z) < ARCO.m - .1 && !gol) { gol = 1.6; avisar("¡Gol!"); } if (Math.abs(o.x - xx) > 1e-4) vb.x *= -.6; if (Math.abs(o.z - zz) > 1e-4) vb.z *= -.6; } bola.rotation.x += (o.z - z0) / .2; bola.rotation.z -= (o.x - x0) / .2; vb.multiplyScalar(Math.exp(-1.0 * dt)); }
    if (gol) { gol = Math.max(0, gol - dt); if (!gol) { o.x = ARCO.centro[0]; o.z = ARCO.centro[1]; vb.set(0, 0, 0); } } sb.position.x = o.x; sb.position.z = o.z;
    // el equipo trabaja y te mira si te acercas
    let i = 0; for (const k in GENTE) { const G = GENTE[k], q = G.g.position, b = t + i++ * 1.7, cerca = Math.hypot(p.x - q.x, p.z - q.z) < 3.4;
      let yaw = Math.sin(b * .5) * .14; if (cerca) yaw = MathUtils.clamp(MathUtils.euclideanModulo(Math.atan2(p.x - q.x, p.z - q.z) + Math.PI - G.ry + Math.PI, Math.PI * 2) - Math.PI, -1.15, 1.15);
      G.p.head.rotation.y = MathUtils.damp(G.p.head.rotation.y, yaw, 5, dt); if (quieto) continue;
      if (!G.sit) G.p.armR.rotation.x = .9 + Math.sin(b * 1.3) * .25; else { const w = Math.sin(b * .7) > -.3; G.p.armL.rotation.x = 1.12 + Math.max(0, Math.sin(b * 9)) * .08 * w; G.p.armR.rotation.x = 1.12 + Math.max(0, Math.sin(b * 9 + 2)) * .08 * w; } }
    // quien trabaja ahí deja su silla si alguien se sienta
    for (const a of ASIENTOS) if (a[4]) GENTE[a[4]].g.visible = silla !== a && !ocupa(a);
    // ¿cerca de algo?
    let z = null, md = 2.5; for (const k in ZONA) { const d = Math.hypot(p.x - ZONA[k][0], p.z - ZONA[k][1]) * (JUEGOS[k] ? 1.6 : 1); if (d < md) { md = d; z = k; } } { const s = asientoEn(p.x, p.z, z && JUEGOS[z] ? md : 1.15); if (s) z = "#" + ASIENTOS.indexOf(s); } if (ropa || silla || !red.activo) z = null;
    if (z !== zona) { zona = z; $("ver").hidden = !z; if (z) $("ver").textContent = (z[0] === "#" ? "Sentarme" : JUEGOS[z] ? `Jugar ${JUEGOS[z]}` : `Ver ${PUESTOS.find((x) => x.id === z).nombre}`) + (tactil ? "" : " (E)"); }
    // cámara
    if (!ruta.length && vel > .5 && L > .12 && lados && !teclas.has("d")) giro -= lados * dt * .5;
    const fov = (cam.aspect < 1 ? 66 : 52) + (silla ? (silla[4] ? 20 : 8) : 0); if (Math.abs(cam.fov - fov) > .1) { cam.fov = dt && !quieto ? MathUtils.damp(cam.fov, fov, 6, dt) : fov; cam.updateProjectionMatrix(); }
    apuntar(); const s = quieto || !dt ? 1 : 1 - Math.exp(-(silla ? 14 : abierta || ropa || juego ? 4.5 : 8) * dt); ojo.lerp(ojoQ, s); a.lerp(aQ, s); corre += (correQ - corre) * s; corY += (corYQ - corY) * s; cam.position.copy(ojo); cam.lookAt(a);
    if (Math.abs(corre) > .5 || Math.abs(corY) > .5) cam.setViewOffset(innerWidth, innerHeight, corre, corY, innerWidth, innerHeight); else if (cam.view?.enabled) cam.clearViewOffset();
    yo.g.visible = miSombra.visible = aro.visible = !juego && !silla && !(abierta && Math.hypot(p.x - ojo.x, p.z - ojo.z) < 2.6); aro.visible &&= !ropa; for (const o of OTROS.values()) { const q = o.m.g.position; o.m.g.visible = !((ropa && Math.hypot(q.x - p.x, q.z - p.z - 1.4) < 1.9) || (juego && Math.abs(q.x - ojo.x) < 1.6 && q.z > 4.6 && q.z < ojo.z + 1)); }
    for (const k in MAQ) MAQ[k].visible = !PARTE.pj || PARTE.pj.v > .6;
    cam.updateMatrixWorld();
    pies.set(p.x, .3, p.z); cara.set(p.x, 1.5, p.z); paredes(dt, abierta ? [tmp.copy(a).lerp(ojo, .12)] : [pies, cara]);
    for (const e of ETI) { const q = e.o.position; tmp.set(q.x, 2.12, q.z).project(cam); const ok = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && tmp.y > -1.1 && (1 - tmp.y) / 2 * innerHeight > 96 && !abierta && e.o.visible && !(silla && TAB.some((w) => tapa(w, cam.position, tmp2.set(q.x, 1.4, q.z)))); e.e.hidden = !ok; if (ok) e.e.style.transform = `translate(${((tmp.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - tmp.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; }
  }
  const dibujar = () => ren.render(esc, cam);
  let antes = 0; const vuelta = (ms) => { const real = ms - antes, dt = Math.min(.05, real / 1000 || .016); antes = ms; ajusta(real); tick(dt); dibujar(); };
  lienzo.addEventListener("webglcontextlost", (e) => { e.preventDefault(); ren.setAnimationLoop(null); location.reload(); });
  return {
    pintar, tick, dibujar, jugar, sentarse, pararse, ASIENTOS, silla: () => silla, libre, salirJuego, vestidor, entrar, arrancar: () => ren.setAnimationLoop(vuelta), yo, bola, OTROS, ren, red, camara: (g, h2, z) => { giro = g; alza = h2; zoom = z; }, juego: () => juego, calidad: () => calidad,
    visitar(id) { if (silla) return; teclas.clear(); const [x, z] = SITIO[id].pie, q = { x, z }; empuja(q); ir(q, () => { const s = SITIO[id].a; yo.g.rotation.y = Math.atan2(s[0] - x, s[2] - z) + Math.PI; }); },
    volver() { if (silla) return; ruta = []; meta0.visible = false; const s = ultima; if (s) { giro = s === "cvip" ? .5 : s === "cjz" ? -.5 : 0; alza = .62; } },
  };
}

// ---------------------------------------------------------------- arranque
(async () => {
  const avance = (v) => ($("barra").value = Math.max($("barra").value, v));
  const datos = leer().catch(() => false);
  try { const o = await crear(avance); await datos; if (!D) throw new Error("datos"); o.pintar(); tresD = o; } catch (e) { console.error(e); }
  await datos;
  if (!D) { $("cargando").textContent = "No se pudieron leer los datos. Vuelve a cargar la página."; $("barra").hidden = true; return; }
  if (tresD) { YO.n ? tresD.entrar() : tresD.vestidor(); if (!location.hash.includes("fijo")) tresD.arrancar(); else window.__oficina = { ...tresD, abrir, cerrar, D: () => D }; }
  else { modo("sin3d", true); $("puestos").hidden = false; $("ayuda").textContent = "Tu equipo no puede mostrar la oficina en 3D. Toca un puesto para ver sus datos."; }
  avance(100); $("carga").classList.add("fuera");
  setInterval(async () => { if (document.hidden) return; if (await leer().catch(() => false)) { tresD?.pintar(); if (abierta) { const y = $("cuerpo").scrollTop, ab = [...$("cuerpo").querySelectorAll("details")].map((d) => d.open); $("cuerpo").replaceChildren(...contenido(abierta)); $("cuerpo").querySelectorAll("details").forEach((d, i) => (d.open = ab[i])); $("cuerpo").scrollTop = y; } } }, 30e3);
})();
