// Muñecos de bloques: se arman por piezas con la ropa que elige cada uno. El frente mira a -z.
import { BufferAttribute, BoxGeometry, CapsuleGeometry, Color, ConeGeometry, CylinderGeometry, Group, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector2, Euler, Quaternion, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const TELA = ["#2f6fe0", "#e8453c", "#F2B441", "#1f9d63", "#7a4fe0", "#ff7a3d", "#14b8c4", "#f4f6f9", "#1b2230", "#ff4f93", "#7c4a2a", "#8c98a8"];
const PELO = ["#17110e", "#4a2c1a", "#8a5a2b", "#d9a441", "#b8bec8", "#c2452d", "#2f6fe0", "#35b06b"];
/** Cada fila del vestidor: clave, título y opciones. Las que son colores van con #. El orden es el que viaja por la red: solo se agrega al final. */
export const ROPERO = [
  ["piel", "Piel", ["#ffd23f", "#ffdcbd", "#f0b48c", "#d08f62", "#9c6240", "#5e3a26"]],
  ["pelo", "Pelo", ["Corto", "Copete", "Rulos", "Largo", "Mohicano", "Degradado", "Rapado"]],
  ["cpelo", "Color de pelo", PELO],
  ["barba", "Barba", ["Sin barba", "Completa", "Candado", "Bigote", "Larga"]],
  ["lentes", "Lentes", ["Sin lentes", "De medida", "De sol", "Gamer"]],
  ["ropa", "Ropa", ["Polo", "Camisa", "Camiseta 10", "Casaca", "Terno"]],
  ["cropa", "Color de ropa", TELA],
  ["cpant", "Pantalón", ["#25344a", "#12171f", "#6b7686", "#a5713f", "#e9edf2", "#2f6fe0", "#7c1f2b", "#2f5b3c"]],
  ["collar", "Collar", ["Sin collar", "Cadena", "Dije $", "Medalla", "Bufanda"]],
  ["gorro", "Cabeza", ["Nada", "Gorra", "Gorra atrás", "Audífonos", "Chullo", "Corona", "Sombrero"]],
  ["extra", "Accesorio", ["Ninguno", "Reloj", "Mochila", "Capa", "Balón"]],
];
const DEF = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
export const sana = (r) => ROPERO.map(([, , o], i) => (Number.isInteger(r?.[i]) && r[i] >= 0 && r[i] < o.length ? r[i] : DEF[i]));
export const alAzar = () => ROPERO.map(([, , o]) => (Math.random() * o.length) | 0);

const mt = new Matrix4(), qt = new Quaternion(), eu = new Euler(), UNO = new Vector3(1, 1, 1);
/** Pinta y ubica una pieza. */
function pz(g, color, p = [0, 0, 0], rot = [0, 0, 0], esc) {
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute("uv"); const c = new Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute("color", new BufferAttribute(a, 3));
  return g.applyMatrix4(mt.compose(new Vector3(...p), qt.setFromEuler(eu.set(...rot)), esc ? new Vector3(...esc) : UNO));
}
const caja = (w, h, d, c, p, r = .03, rot) => pz(r ? new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) > .2 ? 2 : 1, r) : new BoxGeometry(w, h, d), c, p, rot);
const cil = (r1, r2, h, c, p, rot, n = 20) => pz(new CylinderGeometry(r1, r2, h, n), c, p, rot);
const bola = (r, c, p, e, n = 14) => pz(new SphereGeometry(r, n, Math.max(6, n * .6 | 0)), c, p, [0, 0, 0], e);
const aro = (r, t, c, p, rot, arco = Math.PI * 2, n = 22) => pz(new TorusGeometry(r, t, 7, n, arco), c, p, rot);
const torno = (pts, c, p, n = 24) => pz(new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), n), c, p);
const medio = (r, h, c, p, a0, a1) => pz(new CylinderGeometry(r, r, h, 20, 1, false, a0, a1), c, p);
/** Torso en trapecio, como los muñecos de juguete. */
function trapecio(w0, w1, h, d, c, p, r = .035) {
  const g = new RoundedBoxGeometry(w0, h, d, 3, r), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) * (1 + (w1 / w0 - 1) * (a.getY(i) / h + .5))); g.computeVertexNormals(); return pz(g, c, p);
}
const osc = (c, k) => "#" + new Color(c).multiplyScalar(k).getHexString();
const NEGRO = "#14181f", ORO = "#f0b429", BLANCO = "#f6f8fa";

function piezas(r) {
  const v = Object.fromEntries(ROPERO.map(([k, , o], i) => [k, o[r[i]][0] === "#" ? o[r[i]] : r[i]]));
  const { piel, cpelo: P, cropa: T, cpant: Q } = v, torso = [], cab = [], bi = [], bd = [], pierna = [];
  // ---- piernas (el eje está en la cadera)
  pierna.push(caja(.285, .5, .3, Q, [0, -.27, 0], .03), caja(.285, .13, .42, osc(Q, .55), [0, -.575, -.06], .035), cil(.15, .15, .285, Q, [0, 0, 0], [0, 0, Math.PI / 2]));
  // ---- torso
  const terno = v.ropa === 4, tela = terno && T === "#f4f6f9" ? "#dfe4ea" : T, zf = -.185;
  torso.push(caja(.6, .1, .3, osc(Q, .85), [0, .02, 0], .02), trapecio(.62, .47, .56, .34, tela, [0, .33, 0]), cil(.1, .1, .08, piel, [0, .63, 0]));
  if (v.ropa === 0) torso.push(aro(.115, .026, osc(T, .75), [0, .605, 0], [Math.PI / 2, 0, 0]));
  if (v.ropa === 1) { torso.push(caja(.05, .5, .02, osc(T, .82), [0, .33, zf + .012], .005)); for (let i = 0; i < 4; i++) torso.push(bola(.014, T === "#f4f6f9" ? "#8c98a8" : BLANCO, [0, .16 + i * .11, zf - .003], [1, 1, .5], 8)); for (const s of [-1, 1]) torso.push(caja(.13, .035, .1, osc(T, 1.12), [s * .075, .595, -.13], .012, [-.35, s * .45, s * -.35])); torso.push(caja(.12, .1, .012, osc(T, .85), [-.13, .42, zf + .012], .004)); }
  if (v.ropa === 2) { const c = T === "#f4f6f9" ? "#1b2230" : BLANCO; torso.push(aro(.115, .024, c, [0, .605, 0], [Math.PI / 2, 0, 0])); for (const z of [zf, .185]) { torso.push(caja(.035, .22, .014, c, [z < 0 ? .085 : -.085, .33, z], .003), aro(.07, .018, c, [z < 0 ? -.04 : .04, .33, z], [0, 0, 0])); torso.push(aro(.07, .018, c, [z < 0 ? -.04 : .04, .37, z], [0, 0, 0])); } for (const s of [-1, 1]) torso.push(caja(.03, .5, .345, c, [s * .235, .33, 0], .008, [0, 0, s * .13])); }
  if (v.ropa === 3) { torso.push(caja(.15, .54, .02, NEGRO, [0, .33, zf + .012], .005), caja(.63, .07, .35, osc(T, .6), [0, .085, 0], .02), torno([[.17, 0], [.15, .1], [.12, .1], [.12, 0]], osc(T, .7), [0, .56, 0])); for (const s of [-1, 1]) torso.push(caja(.02, .5, .03, "#c6ced8", [s * .08, .34, zf + .006], .004)); }
  if (terno) { torso.push(caja(.17, .3, .02, BLANCO, [0, .46, zf + .012], .004), caja(.05, .06, .03, "#c22f3a", [0, .56, zf], .01), pz(new ConeGeometry(.045, .26, 4), "#c22f3a", [0, .41, zf], [Math.PI, Math.PI / 4, 0], [1, 1, .4])); for (const s of [-1, 1]) torso.push(caja(.075, .36, .025, osc(tela, .72), [s * .115, .45, zf + .004], .008, [0, 0, s * .28])); torso.push(bola(.015, NEGRO, [0, .2, zf], [1, 1, .5], 8)); }
  if (v.collar === 1 || v.collar === 2) torso.push(aro(.155, .017, ORO, [0, .52, -.1], [1.18, 0, 0]));
  if (v.collar === 2) torso.push(cil(.062, .062, .025, ORO, [0, .37, zf - .02], [Math.PI / 2, 0, 0]), caja(.016, .09, .012, "#7a4d06", [0, .37, zf - .036], 0), ...[-1, 1].map((s) => aro(.021, .008, "#7a4d06", [0, .37 + s * .02, zf - .036], [0, 0, s > 0 ? -1.4 : Math.PI - 1.4], 4.3, 12)));
  if (v.collar === 3) torso.push(...[-1, 1].map((s) => caja(.035, .27, .012, s < 0 ? "#e8453c" : BLANCO, [s * .05, .47, zf - .004], .003, [0, 0, s * -.33])), cil(.07, .07, .025, ORO, [0, .31, zf - .018], [Math.PI / 2, 0, 0]), cil(.045, .045, .03, "#ffd76a", [0, .31, zf - .02], [Math.PI / 2, 0, 0]));
  if (v.collar === 4) torso.push(aro(.135, .06, "#e8453c", [0, .6, 0], [Math.PI / 2, 0, 0]), caja(.1, .3, .05, "#e8453c", [.1, .44, zf - .03], .02, [0, 0, .1]), caja(.102, .045, .052, BLANCO, [.114, .34, zf - .031], .01, [0, 0, .1]));
  if (v.extra === 2) torso.push(caja(.42, .46, .18, "#e8453c", [0, .34, .26], .05), caja(.28, .18, .06, "#b3322b", [0, .25, .36], .03), ...[-1, 1].map((s) => caja(.055, .5, .37, "#b3322b", [s * .165, .36, 0], .015)));
  if (v.extra === 3) torso.push(pz(new CylinderGeometry(.3, .5, .98, 16, 1, false, -.9, 1.8), "#c22f3a", [0, .1, -.08]), aro(.13, .03, ORO, [0, .6, 0], [Math.PI / 2, 0, 0]));
  // ---- brazos (el eje está en el hombro)
  const manga = v.ropa === 0 || v.ropa === 2;
  for (const [L, s] of [[bi, -1], [bd, 1]]) {
    L.push(bola(.1, tela, [s * .01, 0, 0], [1, 1, 1.05]), pz(new CapsuleGeometry(.082, .13, 4, 12), tela, [s * .045, -.12, 0], [0, 0, s * .2]), pz(new CapsuleGeometry(.074, .16, 4, 12), manga ? piel : tela, [s * .085, -.29, -.04], [.28, 0, s * .12]));
    if (v.ropa === 1 || terno) L.push(cil(.08, .08, .05, terno ? BLANCO : osc(T, .8), [s * .1, -.385, -.068], [.28, 0, s * .12]));
    L.push(cil(.045, .045, .06, piel, [s * .1, -.42, -.075], [.28, 0, 0]), aro(.062, .034, piel, [s * .1, -.5, -.1], [.28 + Math.PI / 2, 0, -Math.PI / 2 - 2.4], 4.8, 14));
  }
  if (v.extra === 1) bi.push(aro(.078, .02, "#c6ced8", [-.098, -.375, -.066], [Math.PI / 2 + .28, 0, 0]), cil(.05, .05, .03, ORO, [-.175, -.375, -.07], [0, 0, Math.PI / 2]), cil(.036, .036, .034, "#12345a", [-.177, -.375, -.07], [0, 0, Math.PI / 2]));
  if (v.extra === 4) { bd.push(bola(.15, BLANCO, [.12, -.62, -.2], undefined, 18)); for (const d of [[0, 0, -1], [0, 1, 0], [1, 0, 0], [0, -1, 0], [-.6, .3, -.75], [.6, -.5, -.6]]) { const w = new Vector3(...d).normalize().multiplyScalar(.112); bd.push(bola(.052, NEGRO, [.12 + w.x, -.62 + w.y, -.2 + w.z], undefined, 8)); } }
  // ---- cabeza (el eje está en el cuello)
  const RC = .205, HC = .37;
  cab.push(torno([[0, 0], [.13, 0], [.185, .02], [RC, .06], [RC, HC - .06], [.185, HC - .02], [.13, HC], [0, HC]], piel, [0, 0, 0], 28));
  const conGorro = v.gorro === 1 || v.gorro === 2 || v.gorro === 4 || v.gorro === 6;
  if (v.pelo === 6 && !conGorro) cab.push(cil(.1, .1, .06, piel, [0, HC + .025, 0]));
  for (const s of [-1, 1]) { cab.push(bola(.03, NEGRO, [s * .075, .215, -.193], [1, 1.15, .45], 12), bola(.0095, BLANCO, [s * .075 + .01, .228, -.208], undefined, 6)); cab.push(caja(.07, .016, .02, v.pelo === 6 ? NEGRO : osc(P, .8), [s * .077, .278, -.192], .006, [0, s * -.38, s * -.12])); }
  cab.push(aro(.062, .009, "#5b1f1a", [0, .125, -.2], [.1, 0, Math.PI + .5], Math.PI - 1, 14));
  const B = osc(P, .92);
  if (v.barba === 1 || v.barba === 4) { cab.push(medio(RC + .014, .105, B, [0, .05, 0], Math.PI - 1.45, 2.9)); for (const s of [-1, 1]) cab.push(caja(.05, .16, .11, B, [s * .19, .15, -.055], .015)); cab.push(caja(.17, .03, .045, B, [0, .158, -.198], .012)); }
  if (v.barba === 4) cab.push(pz(new ConeGeometry(.15, .26, 14), B, [0, -.07, -.13], [Math.PI, 0, 0], [1, 1, .62]));
  if (v.barba === 2) cab.push(caja(.15, .028, .04, B, [0, .158, -.198], .01), ...[-1, 1].map((s) => caja(.026, .11, .04, B, [s * .073, .11, -.19], .01)), caja(.13, .06, .05, B, [0, .05, -.193], .02));
  if (v.barba === 3) for (const s of [-1, 1]) cab.push(caja(.1, .038, .045, B, [s * .047, .16, -.2], .016, [0, s * -.2, s * -.22]));
  if (v.lentes === 1) { for (const s of [-1, 1]) cab.push(aro(.056, .011, NEGRO, [s * .078, .215, -.216], [0, 0, 0]), caja(.012, .014, .2, NEGRO, [s * .2, .222, -.11], .003)); cab.push(caja(.045, .013, .012, NEGRO, [0, .222, -.222], .003)); }
  if (v.lentes === 2) { for (const s of [-1, 1]) cab.push(caja(.125, .082, .022, "#0c0f14", [s * .076, .212, -.219], .01), caja(.014, .02, .22, "#0c0f14", [s * .2, .23, -.11], .004), caja(.04, .012, .006, "#5b7ea8", [s * .076 - .02, .232, -.231], 0, [0, 0, .6])); cab.push(caja(.3, .018, .022, "#0c0f14", [0, .245, -.219], .004)); }
  if (v.lentes === 3) { cab.push(caja(.33, .1, .06, NEGRO, [0, .215, -.195], .025), caja(.28, .055, .03, "#38c6ff", [0, .215, -.218], .012), caja(.43, .04, .24, NEGRO, [0, .215, -.09], .02)); }
  // pelo: con gorro queda solo la parte de abajo
  if (v.pelo !== 6) {
    const casco = (y0, r = .228, c = P) => cab.push(medio(r, HC - y0 + .01, c, [0, (HC + y0) / 2, 0], -1.95, 3.9)), tapa = (c = P, h = .07) => cab.push(torno([[.226, 0], [.226, h * .4], [.19, h * .85], [.1, h], [0, h]], c, [0, HC - .055, 0]));
    if (conGorro) { cab.push(medio(.222, v.pelo === 3 ? .3 : .13, P, [0, v.pelo === 3 ? .1 : .19, 0], -1.55, 3.1)); }
    else if (v.pelo === 0) { casco(.16); tapa(P, .11); cab.push(caja(.36, .06, .08, P, [.02, .345, -.175], .025, [0, 0, .08])); }
    else if (v.pelo === 1) { casco(.18); tapa(P, .1); cab.push(caja(.38, .13, .2, P, [0, .43, -.12], .055, [.35, 0, 0]), caja(.3, .1, .12, osc(P, 1.25), [.02, .475, -.16], .045, [.4, 0, .06])); }
    else if (v.pelo === 2) { casco(.16); for (let i = 0; i < 26; i++) { const a = i * 2.4, k = Math.sqrt(i / 26), y = HC + .07 - k * k * .12; cab.push(bola(.075, i % 3 ? P : osc(P, 1.2), [Math.sin(a) * k * .2, y, Math.cos(a) * k * .2], undefined, 8)); } }
    else if (v.pelo === 3) { casco(-.08, .235); tapa(P, .11); cab.push(caja(.42, .36, .1, P, [0, .05, .185], .045)); for (const s of [-1, 1]) cab.push(caja(.1, .08, .12, P, [s * .1, .345, -.16], .03, [0, 0, s * -.35])); }
    else if (v.pelo === 4) { casco(.2, .211, osc(P, .8)); for (let i = 0; i < 6; i++) cab.push(caja(.075, .15 + (i === 2 || i === 1 ? .04 : 0), .085, i % 2 ? osc(P, 1.15) : P, [0, HC + .045 - Math.abs(i - 2) * .012, -.17 + i * .07], .025, [-.15 + i * .1, 0, 0])); }
    else if (v.pelo === 5) { casco(.2, .211, osc(P, .75)); tapa(P, .09); cab.push(caja(.36, .075, .34, P, [0, .39, -.03], .03)); }
  }
  const G = "#e8453c";
  if (v.gorro === 1 || v.gorro === 2) { const k = v.gorro === 1 ? -1 : 1; cab.push(torno([[.232, 0], [.232, .05], [.2, .12], [.12, .165], [0, .175]], T === G ? "#2f6fe0" : G, [0, .29, 0]), cil(.17, .17, .022, NEGRO, [0, .3, k * .17], [k * -.1, 0, 0]), bola(.025, NEGRO, [0, .465, 0], [1, .6, 1], 8), caja(.1, .06, .02, BLANCO, [0, .36, -.222], .008, [.2, 0, 0])); }
  if (v.gorro === 3) { cab.push(aro(.245, .024, NEGRO, [0, .2, 0], [0, 0, 0], Math.PI)); for (const s of [-1, 1]) cab.push(cil(.085, .085, .06, NEGRO, [s * .245, .19, 0], [0, 0, Math.PI / 2]), aro(.06, .012, "#38c6ff", [s * .278, .19, 0], [0, Math.PI / 2, 0])); cab.push(pz(new CapsuleGeometry(.01, .16, 3, 6), NEGRO, [-.17, .1, -.17], [1.35, .55, 0]), bola(.022, NEGRO, [-.1, .085, -.23], undefined, 8)); }
  if (v.gorro === 4) { const c = ["#e8453c", "#F2B441", "#1f9d63"]; for (let i = 0; i < 5; i++) cab.push(cil(.235 - [0, .003, .02, .07, .14][i], .236 - [0, 0, .003, .02, .07][i], .056, c[i % 3], [0, .285 + i * .054, 0])); cab.push(bola(.055, BLANCO, [0, .57, 0], undefined, 10)); for (const s of [-1, 1]) cab.push(caja(.05, .17, .13, c[0], [s * .218, .2, 0], .02), pz(new CapsuleGeometry(.013, .14, 3, 6), c[1], [s * .23, .05, 0])); }
  if (v.gorro === 5) { const y = v.pelo === 6 ? .34 : .4; cab.push(cil(.2, .19, .07, ORO, [0, y, 0])); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; cab.push(pz(new ConeGeometry(.055, .12, 4), ORO, [Math.sin(a) * .175, y + .085, Math.cos(a) * .175]), bola(.018, i % 2 ? "#e8453c" : "#38c6ff", [Math.sin(a) * .2, y, Math.cos(a) * .2], undefined, 8)); } }
  if (v.gorro === 6) cab.push(cil(.36, .36, .022, "#e8d2a0", [0, .32, 0], undefined, 28), torno([[.225, 0], [.215, .12], [.18, .165], [0, .15]], "#efdcb0", [0, .32, 0]), cil(.23, .23, .045, NEGRO, [0, .35, 0]));
  return { torso, cab, bi, bd, pierna };
}

const MAT = new MeshStandardMaterial({ vertexColors: true, roughness: .38 });
/** Arma (o vuelve a vestir) un muñeco. */
export class Muneco {
  constructor(r) {
    this.g = new Group(); this.cuerpo = new Group(); this.g.add(this.cuerpo); this.p = {}; this.fase = 0; this.sienta = 0;
    for (const [n, x, y, z] of [["torso", 0, .73, 0], ["head", 0, 1.385, 0], ["armL", -.275, 1.245, 0], ["armR", .275, 1.245, 0], ["legL", -.152, .64, 0], ["legR", .152, .64, 0]]) { const m = new Mesh(undefined, MAT); m.position.set(x, y, z); this.p[n] = m; this.cuerpo.add(m); }
    this.vestir(r);
  }
  vestir(r) {
    this.r = sana(r); const q = piezas(this.r), une = (L) => { const g = mergeGeometries(L); L.forEach((x) => x.dispose()); return g; };
    this.limpia(); const pi = une(q.pierna), g = { torso: une(q.torso), head: une(q.cab), armL: une(q.bi), armR: une(q.bd), legL: pi, legR: pi }; for (const n in g) this.p[n].geometry = g[n];
  }
  limpia() { for (const n in this.p) this.p[n].geometry?.dispose(); }
  /** vel en m/s; hace la caminata. */
  camina(vel, dt, quieto) {
    this.fase += vel * dt * 2.7; const am = Math.min(1, vel / 3), S = Math.sin(this.fase) * am, q = this.p;
    q.legL.rotation.x = S * .8; q.legR.rotation.x = -S * .8; q.armL.rotation.x = -S * .75; q.armR.rotation.x = S * .75; q.head.rotation.z = S * .03;
    this.cuerpo.position.y = quieto ? 0 : Math.abs(Math.cos(this.fase)) * .05 * am; this.cuerpo.rotation.z = quieto ? 0 : S * .035;
  }
  /** Sentado en un asiento de esa altura (m). */
  sentar(alto = .65) { const q = this.p; q.legL.rotation.x = q.legR.rotation.x = Math.PI / 2; this.cuerpo.position.y = alto - .53; this.cuerpo.rotation.z = q.head.rotation.z = 0; q.armL.rotation.x = q.armR.rotation.x = 1.12; }
}
