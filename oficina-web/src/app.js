import { WebGLRenderer, Scene, PerspectiveCamera, Color, Group, Mesh, BufferGeometry, BufferAttribute, MeshBasicMaterial, MeshStandardMaterial, TextureLoader, SRGBColorSpace,
  RepeatWrapping, AgXToneMapping, HemisphereLight, DirectionalLight, Vector3, Raycaster, Vector2, Plane, PlaneGeometry, RingGeometry, CanvasTexture, MathUtils, DoubleSide } from "three";
import { PUESTOS, ficha, hora, fecha } from "./fichas.js";
import { pantalla } from "./pantallas.js";

const $ = (i) => document.getElementById(i), R = "/oficina/", tactil = matchMedia("(pointer:coarse)").matches, quieto = matchMedia("(prefers-reduced-motion:reduce)").matches;
let D = null, abierta = null, ultima = null, tresD = null;

// ---------------------------------------------------------------- datos (solo estadísticas)
async function leer() {
  const pedir = async (u) => { const r = await fetch(u, { cache: "no-store" }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const L = await Promise.allSettled([pedir("/api/oficina"), D ? Promise.reject() : pedir(R + "datos.json")]);
  const ok = L.filter((x) => x.status === "fulfilled" && x.value && x.value.dias).map((x) => x.value).sort((a, b) => (a.generado < b.generado ? 1 : -1))[0];
  if (!ok || (D && ok.generado <= D.generado)) return false;
  D = ok; $("act").textContent = `Datos del ${fecha(D.hoy).toLowerCase()}, ${hora(D.generado.slice(0, 16))}`; return true;
}

// ---------------------------------------------------------------- ficha de cada puesto
const botones = {};
for (const p of PUESTOS) {
  const b = document.createElement("button"); b.type = "button"; b.textContent = p.nombre; b.style.setProperty("--c", p.c); b.setAttribute("aria-pressed", "false");
  b.addEventListener("click", () => (abierta === p.id ? cerrar() : abrir(p.id))); $("puestos").append(b); botones[p.id] = b;
}
function abrir(id) {
  if (!D) return;
  abierta = ultima = id; $("cuerpo").replaceChildren(...ficha(id, D)); $("ficha").style.setProperty("--c", PUESTOS.find((p) => p.id === id).c);
  $("ficha").hidden = false; $("cuerpo").scrollTop = 0; document.body.classList.add("con-ficha"); for (const k in botones) botones[k].setAttribute("aria-pressed", String(k === id));
  tresD?.visitar(id);
}
function cerrar() {
  const id = abierta; abierta = null; $("ficha").hidden = true; document.body.classList.remove("con-ficha"); for (const k in botones) botones[k].setAttribute("aria-pressed", "false");
  tresD?.volver(); (id && botones[id])?.focus({ preventScroll: true });
}
$("cerrar").addEventListener("click", cerrar);
addEventListener("keydown", (e) => { if (e.key === "Escape" && abierta) cerrar(); });

// ---------------------------------------------------------------- oficina 3D
/** Dónde te paras (x, z), desde dónde mira la cámara y hacia dónde. */
const SITIO = {
  vip: { pie: [-6.35, -1.0], ojo: [-3.0, 2.75, 1.7], a: [-5.1, 2.0, -4.2] }, jz: { pie: [3.1, -1.0], ojo: [6.3, 2.75, 1.7], a: [5.1, 2.0, -4.2] },
  cvip: { pie: [-3.2, 4.5], ojo: [-1.75, 2.75, 3.6], a: [-5.4, 1.35, 1.9] }, cjz: { pie: [3.2, 4.5], ojo: [1.75, 2.75, 3.6], a: [5.4, 1.35, 1.9] },
  est: { pie: [-1.7, -1.9], ojo: [.2, 2.7, 1.6], a: [.25, 1.95, -4.6] }, rep: { pie: [2.1, 4.3], ojo: [.4, 2.9, 1.2], a: [0, 2.2, 6.3] },
};
const ZONA = { vip: [-5.1, -2.6], jz: [5.1, -2.6], cvip: [-4.9, 2.6], cjz: [4.9, 2.6], est: [.6, -3.5], rep: [0, 5.2] };
/** Muebles: [x, z, medio ancho, medio fondo] o [x, z, radio]. */
const CHOCA = [[-5.15, -3.1, 1.55, 1.3], [5.15, -3.1, 1.55, 1.3], [-5.35, 2.35, 1.35], [5.35, 2.35, 1.35], [-1.2, -3.75, .8, .4], [1.45, -3.4, .42], [0, 3.65, 1.4, .55], [0, 4.95, .7, .35],
  [-7.3, -4.35, .5], [7.3, -4.35, .5], [-2.55, -4.45, .4], [2.95, -4.45, .4], [-7, 5.8, .5], [7, 5.8, .5]];
const LIM = { x: 7.25, z0: -4.65, z1: 6.05 }, RAD = .34;
function empuja(p, r = RAD) {
  let toca = false;
  for (const c of CHOCA) {
    if (c.length === 3) { const dx = p.x - c[0], dz = p.z - c[1], d = Math.hypot(dx, dz) || .001, m = c[2] + r; if (d < m) { p.x = c[0] + dx / d * m; p.z = c[1] + dz / d * m; toca = true; } }
    else { const dx = p.x - c[0], dz = p.z - c[1], ax = c[2] + r - Math.abs(dx), az = c[3] + r - Math.abs(dz); if (ax > 0 && az > 0) { toca = true; ax < az ? (p.x += Math.sign(dx || 1) * ax) : (p.z += Math.sign(dz || 1) * az); } }
  }
  const x = MathUtils.clamp(p.x, -LIM.x + r, LIM.x - r), z = MathUtils.clamp(p.z, LIM.z0 + r, LIM.z1 - r); if (x !== p.x || z !== p.z) toca = true; p.x = x; p.z = z; return toca;
}
const libre = (x, z) => { const p = { x, z }; return !empuja(p, RAD - .04); };
/** Camino corto por la oficina rodeando los muebles (cuadrícula de 30 cm). */
function camino(a, b) {
  const G = .3, N = 60, O = -9, i = (v) => Math.round((v - O) / G), k = (x, z) => x + z * N, v = (n) => n * G + O;
  const ini = k(i(a.x), i(a.z)); let fin = null, mejor = 1e9; const de = new Map([[ini, -1]]), cola = [ini];
  for (let q = 0; q < cola.length; q++) {
    const n = cola[q], x = n % N, z = (n / N) | 0, d = Math.hypot(v(x) - b.x, v(z) - b.z); if (d < mejor) { mejor = d; fin = n; if (d < G * .75) break; }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = k(x + dx, z + dz); if (x + dx >= 0 && x + dx < N && z + dz >= 0 && z + dz < N && !de.has(m) && libre(v(x + dx), v(z + dz))) { de.set(m, n); cola.push(m); } }
  }
  const L = []; for (let n = fin; n !== -1; n = de.get(n)) L.push({ x: v(n % N), z: v((n / N) | 0) }); L.reverse(); if (mejor < G) L.push({ x: b.x, z: b.z });
  const recto = (p, q) => { const d = Math.hypot(q.x - p.x, q.z - p.z), s = Math.ceil(d / .15); for (let t = 1; t <= s; t++) if (!libre(p.x + (q.x - p.x) * t / s, p.z + (q.z - p.z) * t / s)) return false; return true; };
  const out = []; let p = a, j = 0; while (j < L.length) { let e = L.length - 1; while (e > j && !recto(p, L[e])) e--; out.push(L[e]); p = L[e]; j = e + 1; } return out;
}

async function crear(avance) {
  const lienzo = $("escena"), ren = new WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: "high-performance" });
  ren.toneMapping = AgXToneMapping; ren.toneMappingExposure = 1.55; const esc = new Scene(); esc.background = new Color("#7c93b2");
  const cam = new PerspectiveCamera(52, 1, .1, 60);
  let listo = 0; const paso = (x) => { avance(10 + 85 * ++listo / 8); return x; };
  const tl = new TextureLoader(), foto = (n, s = true) => tl.loadAsync(R + n).then((t) => { if (s) t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return paso(t); });
  const [meta, bin, luzP, luzC, luzS, piso, ciudad] = await Promise.all([fetch(R + "oficina.json").then((r) => r.json()).then(paso), fetch(R + "oficina.bin").then((r) => { if (!r.ok) throw new Error("bin"); return r.arrayBuffer(); }).then(paso),
    foto("luz-cosas.webp"), foto("luz-cuarto.webp"), foto("luz-piso.webp"), foto("piso.webp"), foto("ciudad.webp"), document.fonts.load("700 20px Poppins").then(() => document.fonts.load("800 20px Poppins")).catch(() => 0).then(paso)]);

  const aLineal = Array.from({ length: 256 }, (_, i) => { const c = i / 255; return Math.round(65535 * (c < .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)); });
  function geo(n) {
    const m = meta.partes[n], v = new DataView(bin, m.v), P = new Float32Array(m.nv * 3), N = new Int8Array(m.nv * 4), U = new Uint16Array(m.nv * 2), C = new Uint16Array(m.nv * 4);
    for (let i = 0; i < m.nv; i++) { const o = i * 20; for (let k = 0; k < 3; k++) { P[i * 3 + k] = m.lo[k] + v.getUint16(o + k * 2, true) / 65535 * m.sz[k]; N[i * 4 + k] = v.getInt8(o + 12 + k); C[i * 4 + k] = aLineal[v.getUint8(o + 16 + k)]; } C[i * 4 + 3] = 65535; U[i * 2] = v.getUint16(o + 8, true); U[i * 2 + 1] = v.getUint16(o + 10, true); }
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(P, 3)); g.setAttribute("normal", new BufferAttribute(N, 4, true)); g.setAttribute("color", new BufferAttribute(C, 4, true)); g.setAttribute("uv", new BufferAttribute(U, 2, true)); g.setIndex(new BufferAttribute(new Uint32Array(bin.slice(m.i, m.i + m.ni * 4)), 1)); return g;
  }
  const FUERZA = meta.luz * Math.PI;
  const fijo = (n, luz, extra = {}) => { const g = geo(n); esc.add(new Mesh(g, new MeshBasicMaterial({ vertexColors: true, lightMap: luz, lightMapIntensity: FUERZA, ...extra }))); return g; };
  fijo("props", luzP); fijo("room", luzC);
  luzS.channel = 1; piso.wrapS = piso.wrapT = RepeatWrapping; const gp = fijo("floor", luzS, { vertexColors: false, map: piso }), pp = gp.attributes.position;
  gp.setAttribute("uv1", gp.attributes.uv); gp.setAttribute("uv", new BufferAttribute(new Float32Array(Array.from({ length: pp.count }, (_, i) => [pp.getX(i) / 7.6, pp.getZ(i) / 5.7]).flat()), 2));
  esc.add(new Mesh(geo("emis"), new MeshBasicMaterial({ vertexColors: true, color: new Color(1.7, 1.7, 1.7) })));
  // pantallas y ventanas
  const PAN = {};
  for (const q of meta.pantallas) {
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(q.c.flat()), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new MeshBasicMaterial({ toneMapped: false }); if (q.n === "win") m.map = ciudad; else PAN[q.n] = m; esc.add(new Mesh(g, m));
  }
  const pintar = () => { for (const n in PAN) { PAN[n].map?.dispose(); PAN[n].map = pantalla(n, D); PAN[n].needsUpdate = true; } };
  // personas
  esc.add(new HemisphereLight("#dfe8f7", "#b08a63", 2.1)); const sol = new DirectionalLight("#ffeccd", 2.5); sol.position.set(-3, 8, 6); esc.add(sol);
  const piel = new MeshStandardMaterial({ vertexColors: true, roughness: .62 }), GENTE = {};
  for (const [k, m] of Object.entries(meta.personas)) {
    const g = new Group(), partes = {}; g.position.set(m.x, 0, m.z); g.rotation.y = m.ry; g.scale.setScalar(m.s);
    for (const n in meta.partes) if (n.startsWith(k + ":")) { const o = new Mesh(geo(n), piel); o.position.fromArray(meta.partes[n].piv); partes[n.split(":")[1]] = o; g.add(o); }
    esc.add(g); GENTE[k] = { g, p: partes, ry: m.ry };
  }
  const yo = GENTE.tu; yo.g.position.set(0, 0, 1.6);
  const cs = document.createElement("canvas"); cs.width = cs.height = 64; const cx = cs.getContext("2d"), gr = cx.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, "rgba(0,0,0,.55)"); gr.addColorStop(1, "rgba(0,0,0,0)"); cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
  const sombra = (s) => { const o = new Mesh(new PlaneGeometry(s, s), new MeshBasicMaterial({ map: new CanvasTexture(cs), transparent: true, depthWrite: false })); o.rotation.x = -Math.PI / 2; o.position.y = .034; o.renderOrder = 1; esc.add(o); return o; };
  const miSombra = sombra(1.25), aro = new Mesh(new RingGeometry(.5, .56, 48), new MeshBasicMaterial({ color: "#4ade80", toneMapped: false })); aro.rotation.x = -Math.PI / 2; aro.position.y = .036; esc.add(aro);
  const meta0 = new Mesh(new RingGeometry(.16, .24, 32), new MeshBasicMaterial({ color: "#F8CD65", toneMapped: false, side: DoubleSide })); meta0.rotation.x = -Math.PI / 2; meta0.position.y = .038; meta0.visible = false; esc.add(meta0);
  const bola = new Group(); bola.add(new Mesh(geo("ball"), piel)); bola.children[0].position.y = -.2; bola.position.set(2.5, .2, 1.4); esc.add(bola); const vb = new Vector3(), sb = sombra(.55);

  // nombres sobre cada uno
  const ETI = PUESTOS.filter((p) => p.id !== "rep").map((p) => { const e = document.createElement("button"); e.type = "button"; e.tabIndex = -1; e.addEventListener("click", () => abrir(p.id)); e.className = "nombre"; e.textContent = p.nombre; e.style.color = p.c; $("nombres").append(e); return { ...p, e, ancho: e.offsetWidth / 2 + 6, dx: p.id === "est" ? .95 : 0, alto: p.id === "est" ? 1.2 : 2.42 }; });

  // ---- controles
  const teclas = new Set(), pal = { x: 0, y: 0 }; let giro = 0, alza = .3, ruta = [], alLlegar = null, zona = null;
  const TEC = { KeyW: "u", ArrowUp: "u", KeyS: "d", ArrowDown: "d", KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r" };
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "KeyE" && zona && !abierta) return abrir(zona);
    const flechas = e.code.startsWith("Arrow"); if (!TEC[e.code] || (abierta && flechas)) return;
    if (abierta) cerrar(); teclas.add(TEC[e.code]); if (flechas) e.preventDefault(); quitarAyuda();
  });
  addEventListener("keyup", (e) => teclas.delete(TEC[e.code])); addEventListener("blur", () => teclas.clear());
  $("palanca").hidden = !tactil; const base = $("palanca"), bolita = base.firstElementChild;
  const moverPal = (e) => { const r = base.getBoundingClientRect(); let x = e.clientX - r.left - 56, y = e.clientY - r.top - 56; const d = Math.hypot(x, y), m = 40; if (d > m) { x *= m / d; y *= m / d; } pal.x = x / m; pal.y = y / m; bolita.style.transform = `translate(${x}px,${y}px)`; };
  base.addEventListener("pointerdown", (e) => { base.setPointerCapture(e.pointerId); moverPal(e); quitarAyuda(); }); base.addEventListener("pointermove", (e) => base.hasPointerCapture(e.pointerId) && moverPal(e));
  const sueltaPal = () => { pal.x = pal.y = 0; bolita.style.transform = ""; }; base.addEventListener("pointerup", sueltaPal); base.addEventListener("pointercancel", sueltaPal);
  const ray = new Raycaster(), suelo = new Plane(new Vector3(0, 1, 0), 0), tmp = new Vector3(); let arr = null;
  lienzo.addEventListener("pointerdown", (e) => { if (arr) return; arr = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0 }; lienzo.setPointerCapture(e.pointerId); });
  lienzo.addEventListener("pointermove", (e) => { if (!arr || arr.id !== e.pointerId) return; const dx = e.clientX - arr.x, dy = e.clientY - arr.y; arr.d += Math.hypot(dx, dy); arr.x = e.clientX; arr.y = e.clientY; if (arr.d > 6 && !abierta) { giro -= dx * .006; alza = MathUtils.clamp(alza + dy * .004, .12, .95); } });
  lienzo.addEventListener("pointercancel", () => (arr = null));
  lienzo.addEventListener("pointerup", (e) => {
    if (!arr || arr.id !== e.pointerId) return; const toque = arr.d < 8; arr = null; if (!toque) return;
    ray.setFromCamera(new Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam);
    for (const k in GENTE) if (k !== "tu" && ray.intersectObject(GENTE[k].g, true).length) return abrir(k);
    if (abierta) return;
    if (ray.ray.intersectPlane(suelo, tmp)) { const p = { x: tmp.x, z: tmp.z }; empuja(p); ir(p); quitarAyuda(); }
  });
  function ir(p, fin) { ruta = camino(yo.g.position, p); alLlegar = fin || null; meta0.visible = !fin && ruta.length > 0; if (ruta.length) meta0.position.set(ruta.at(-1).x, .038, ruta.at(-1).z); }
  $("ayuda").textContent = tactil ? "Camina con la palanca, desliza para mirar." : "Camina con W A S D o haz clic en el piso. Arrastra para mirar.";
  const quitarAyuda = () => $("ayuda").classList.add("fuera"); setTimeout(quitarAyuda, 12000);
  $("ver").addEventListener("click", () => zona && abrir(zona));

  // ---- cámara
  const ojo = new Vector3(), a = new Vector3(), ojoQ = new Vector3(), aQ = new Vector3(); let corre = 0, correQ = 0, corY = 0, corYQ = 0;
  function apuntar() {
    if (abierta) {
      const s = SITIO[abierta]; ojoQ.fromArray(s.ojo); aQ.fromArray(s.a); const alto = innerWidth <= 760; correQ = alto ? 0 : $("ficha").offsetWidth / 2; corYQ = alto ? $("ficha").offsetHeight / 2 : 0;
      if (cam.aspect < 1) { tmp.subVectors(ojoQ, aQ).multiplyScalar(abierta[0] === "c" ? 1.35 : 1.65); ojoQ.addVectors(aQ, tmp); }
    } else {
      correQ = corYQ = 0; const p = yo.g.position, d = cam.aspect < 1 ? 6.4 : 5.6; aQ.set(p.x, 1.75, p.z);
      ojoQ.set(p.x + Math.sin(giro) * Math.cos(alza) * d, 1.75 + Math.sin(alza) * d, p.z + Math.cos(giro) * Math.cos(alza) * d);
      // si la cámara se sale del cuarto, se acerca
      let k = 1; for (const [v, o, lo, hi] of [[ojoQ.x, p.x, -7.2, 7.2], [ojoQ.z, p.z, -4.6, 6.1], [ojoQ.y, 1.75, .4, 4.5]]) { if (v > hi) k = Math.min(k, (hi - o) / (v - o)); if (v < lo) k = Math.min(k, (lo - o) / (v - o)); }
      ojoQ.lerpVectors(aQ, ojoQ, Math.max(.3, k));
    }
  }
  function medir() { const w = innerWidth, hh = innerHeight; ren.setPixelRatio(Math.min(devicePixelRatio || 1, tactil ? 1.75 : 2)); ren.setSize(w, hh, false); cam.aspect = w / hh; cam.fov = w < hh ? 62 : 52; cam.updateProjectionMatrix(); }
  addEventListener("resize", medir); medir(); apuntar(); ojo.copy(ojoQ); a.copy(aQ);

  const gira = (de, hasta, k) => de + MathUtils.euclideanModulo(hasta - de + Math.PI, Math.PI * 2) * k - Math.PI * k;
  let t = 0, fase = 0, vel = 0;
  function tick(dt) {
    t += dt; const p = yo.g.position; let mx = 0, mz = 0;
    if (!abierta) { mx = (teclas.has("r") - teclas.has("l")) + pal.x; mz = (teclas.has("d") - teclas.has("u")) + pal.y; }
    let L = Math.hypot(mx, mz);
    if (L > .12) { ruta = []; alLlegar = null; meta0.visible = false; const f = Math.min(1, L), c = Math.cos(giro), s = Math.sin(giro); [mx, mz] = [(mx * c + mz * s) / L * f, (mz * c - mx * s) / L * f]; L = f; }
    else if (ruta.length) { const q = ruta[0], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < .12) { ruta.shift(); L = 0; if (!ruta.length) { meta0.visible = false; alLlegar?.(); alLlegar = null; } } else { mx = dx / d; mz = dz / d; L = 1; } }
    else L = 0;
    vel = MathUtils.damp(vel, L > .12 ? 3.6 * L : 0, 12, dt);
    if (L > .12) { p.x += mx / L * vel * dt; p.z += mz / L * vel * dt; empuja(p); yo.g.rotation.y = gira(yo.g.rotation.y, Math.atan2(mx, mz) + Math.PI, 1 - Math.exp(-12 * dt)); }
    fase += vel * dt * 2.9; const am = Math.min(1, vel / 3.2), S = Math.sin(fase) * am, q = yo.p; q.legL.rotation.x = S * .75; q.legR.rotation.x = -S * .75; q.armL.rotation.x = -S * .6; q.armR.rotation.x = S * .6; yo.g.position.y = quieto ? 0 : Math.abs(Math.cos(fase)) * .05 * am;
    miSombra.position.x = aro.position.x = p.x; miSombra.position.z = aro.position.z = p.z;
    // balón
    const bx = bola.position.x - p.x, bz = bola.position.z - p.z, bd = Math.hypot(bx, bz); if (bd < .55 && vel > .5) { vb.x = bx / (bd || 1) * (vel + 1.8); vb.z = bz / (bd || 1) * (vel + 1.8); }
    if (vb.lengthSq() > .0004) { const o = bola.position, x0 = o.x, z0 = o.z; o.x += vb.x * dt; o.z += vb.z * dt; const xx = o.x, zz = o.z; if (empuja(o, .2)) { if (Math.abs(o.x - xx) > 1e-4) vb.x *= -.6; if (Math.abs(o.z - zz) > 1e-4) vb.z *= -.6; } bola.rotation.x += (o.z - z0) / .2; bola.rotation.z -= (o.x - x0) / .2; vb.multiplyScalar(Math.exp(-1.1 * dt)); } sb.position.x = bola.position.x; sb.position.z = bola.position.z;
    // los demás trabajan y te miran si te acercas
    let i = 0; for (const k in GENTE) { if (k === "tu") continue; const G = GENTE[k], b = t + i++ * 1.7, cerca = Math.hypot(p.x - G.g.position.x, p.z - G.g.position.z) < 3.6;
      let yaw = Math.sin(b * .5) * .12; if (cerca) yaw = MathUtils.clamp(MathUtils.euclideanModulo(Math.atan2(p.x - G.g.position.x, p.z - G.g.position.z) + Math.PI - G.ry + Math.PI, Math.PI * 2) - Math.PI, -.95, .95);
      G.p.head.rotation.y = MathUtils.damp(G.p.head.rotation.y, yaw, 5, dt); if (quieto) continue; G.p.head.rotation.x = Math.sin(b * .9) * .03;
      if (k === "est") { G.p.armR.rotation.x = Math.sin(b * 1.3) * .14; } else { G.p.armL.rotation.x = Math.max(0, Math.sin(b * 9)) * .07 * (Math.sin(b * .7) > -.3); G.p.armR.rotation.x = Math.max(0, Math.sin(b * 9 + 2)) * .07 * (Math.sin(b * .7) > -.3); } }
    // ¿cerca de un puesto?
    let z = null, md = 2.6; for (const k in ZONA) { const d = Math.hypot(p.x - ZONA[k][0], p.z - ZONA[k][1]); if (d < md) { md = d; z = k; } }
    if (z !== zona) { zona = z; $("ver").hidden = !z; if (z) $("ver").textContent = `Ver ${PUESTOS.find((x) => x.id === z).nombre}` + (tactil ? "" : " (E)"); }
    // cámara
    if (!abierta && ruta.length === 0 && vel > .5 && L > .12 && Math.abs(teclas.has("r") - teclas.has("l")) && !teclas.has("d")) giro -= (teclas.has("r") - teclas.has("l")) * dt * .55;
    apuntar(); const s = quieto ? 1 : 1 - Math.exp(-(abierta ? 4 : 7) * dt); ojo.lerp(ojoQ, s); a.lerp(aQ, s); corre += (correQ - corre) * s; corY += (corYQ - corY) * s; cam.position.copy(ojo); cam.lookAt(a);
    if (corre > .5 || corY > .5) cam.setViewOffset(innerWidth, innerHeight, corre, corY, innerWidth, innerHeight); else if (cam.view?.enabled) cam.clearViewOffset();
    yo.g.visible = miSombra.visible = aro.visible = !(abierta && Math.hypot(p.x - ojo.x, p.z - ojo.z) < 1.6);
    cam.updateMatrixWorld();
    for (const e of ETI) { const o = GENTE[e.id].g.position; tmp.set(o.x + e.dx, e.alto, o.z).project(cam); const ok = tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1 && !abierta; e.e.hidden = !ok; if (ok) e.e.style.transform = `translate(${Math.min(innerWidth - e.ancho, Math.max(e.ancho, (tmp.x + 1) / 2 * innerWidth)).toFixed(1)}px,${((1 - tmp.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; }
  }
  const dibujar = () => ren.render(esc, cam);
  let antes = 0; const vuelta = (ms) => { const dt = Math.min(.05, (ms - antes) / 1000 || .016); antes = ms; tick(dt); dibujar(); };
  lienzo.addEventListener("webglcontextlost", (e) => { e.preventDefault(); ren.setAnimationLoop(null); location.reload(); });
  return {
    pintar, tick, dibujar, arrancar: () => ren.setAnimationLoop(vuelta), yo, bola,
    visitar(id) { teclas.clear(); const [x, z] = SITIO[id].pie; ir({ x, z }, () => { const s = SITIO[id].a; yo.g.rotation.y = Math.atan2(s[0] - x, s[2] - z) + Math.PI; }); },
    volver() { ruta = []; meta0.visible = false; const s = ultima; if (s) { const [x, , z] = SITIO[s].a, p = yo.g.position; giro = Math.atan2(p.x - x, p.z - z); alza = .36; } },
  };
}

// ---------------------------------------------------------------- arranque
(async () => {
  const avance = (v) => ($("barra").value = Math.max($("barra").value, v));
  const datos = leer().catch(() => false);
  try { const o = await crear(avance); await datos; if (!D) throw new Error("datos"); o.pintar(); tresD = o; } catch (e) { console.error(e); }
  await datos;
  if (!D) { $("cargando").textContent = "No se pudieron leer los datos. Vuelve a cargar la página."; $("barra").hidden = true; return; }
  avance(100); $("carga").classList.add("fuera");
  if (tresD) { if (!location.hash.includes("fijo")) tresD.arrancar(); else window.__oficina = { ...tresD, abrir, cerrar }; }
  else { document.body.classList.add("sin3d"); $("ayuda").textContent = "Tu equipo no puede mostrar la oficina en 3D. Toca un puesto para ver sus datos."; }
  setInterval(async () => { if (document.hidden) return; if (await leer().catch(() => false)) { tresD?.pintar(); if (abierta) { const y = $("cuerpo").scrollTop; $("cuerpo").replaceChildren(...ficha(abierta, D)); $("cuerpo").scrollTop = y; } } }, 5 * 60000);
})();
