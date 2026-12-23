// Sala de la oficina: cada persona ve caminar a las demás. Todo vive en memoria y se borra al salir; no se guardan nombres ni direcciones IP.
const http = require("http");
const { WebSocketServer } = require("ws");

const MAX = 40, RITMO = 100, ESPERA = 5000, LIM = [16, 10.5];
const sala = new Map(); // sesión -> persona
let turno = 0, reloj = null;

const num = (v, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v * 100) / 100)) : 0);
const nombre = (v) => String(v || "").replace(/[^\p{L}\p{N} ._$-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 16) || "Invitado";
const traje = (v) => (Array.isArray(v) ? v.slice(0, 16).map((n) => num(Math.trunc(n), 0, 15)) : []);
const puntos = (v) => ({ tetris: Math.trunc(num(v && v.tetris, 0, 9999999)), culebra: Math.trunc(num(v && v.culebra, 0, 9999999)) });
const ver = (p) => ({ i: p.i, n: p.n, r: p.r, x: p.x, z: p.z, g: p.g, e: p.e, s: p.s });

const manda = (p, m) => { if (p.ws && p.ws.readyState === 1 && p.ws.bufferedAmount < 65536) p.ws.send(m); };
const todos = (o, menos) => { const m = JSON.stringify(o); for (const p of sala.values()) if (p !== menos) manda(p, m); };

function pulso() {
  const mov = [], ya = Date.now();
  for (const [k, p] of sala) {
    if (p.fuera && ya - p.fuera > ESPERA) { sala.delete(k); todos({ t: "sale", i: p.i }); } else if (p.sucio) { p.sucio = false; mov.push([p.i, p.x, p.z, p.g, p.e]); }
  }
  if (mov.length) todos({ t: "m", m: mov });
  if (!sala.size) { clearInterval(reloj); reloj = null; }
}

function entra(ws, d) {
  const sid = String(d.sid || "").slice(0, 40); if (sid.length < 8) return null;
  let p = sala.get(sid); const nueva = !p;
  if (nueva) { if (sala.size >= MAX) { ws.send('{"t":"llena"}'); ws.close(); return null; } p = { i: ++turno }; sala.set(sid, p); }
  const antes = p.ws; Object.assign(p, { ws, fuera: 0, n: nombre(d.n), r: traje(d.r), s: puntos(d.s), x: num(d.x, -LIM[0], LIM[0]), z: num(d.z, -LIM[1], LIM[1]), g: num(d.g, -7, 7), e: [1, 2].includes(d.e) ? d.e : 0 });
  if (antes && antes !== ws) antes.close();
  manda(p, JSON.stringify({ t: "hola", i: p.i, L: [...sala.values()].filter((q) => q !== p).map(ver) }));
  todos({ t: nueva ? "entra" : "cambia", p: ver(p) }, p);
  reloj = reloj || setInterval(pulso, RITMO);
  return p;
}

const server = http.createServer((q, r) => { r.statusCode = 426; r.setHeader("Cache-Control", "no-store"); r.end("Solo WebSocket"); });
const wss = new WebSocketServer({
  server, maxPayload: 1024,
  verifyClient: ({ origin, req }) => { try { return [req.headers.host, req.headers["x-forwarded-host"]].includes(new URL(origin).host); } catch { return false; } },
});
wss.on("connection", (ws) => {
  let p = null, cupo = 60, ult = Date.now();
  const plazo = setTimeout(() => p || ws.close(), 8000);
  ws.on("error", () => {});
  ws.on("message", (b) => {
    const ya = Date.now(); cupo = Math.min(60, cupo + (ya - ult) * .03); ult = ya; if (--cupo < 0) return ws.close();
    let d; try { d = JSON.parse(b); } catch { return; }
    if (!d || typeof d !== "object") return;
    if (d.t === "hola") { if (!p) p = entra(ws, d); return; }
    if (!p || p.ws !== ws) return;
    if (d.t === "m") { p.x = num(d.x, -LIM[0], LIM[0]); p.z = num(d.z, -LIM[1], LIM[1]); p.g = num(d.g, -7, 7); p.e = [1, 2].includes(d.e) ? d.e : 0; p.sucio = true; }
    else if (d.t === "yo") { p.n = nombre(d.n); p.r = traje(d.r); p.s = puntos(d.s); todos({ t: "cambia", p: ver(p) }, p); }
    else if (d.t === "b") todos({ t: "b", b: [num(d.x, -LIM[0], LIM[0]), num(d.z, -LIM[1], LIM[1]), num(d.vx, -9, 9), num(d.vz, -9, 9)] }, p);
  });
  // Si se cortó la red (1006) se le espera un momento; si cerró la página, sale al toque.
  ws.on("close", (c) => { clearTimeout(plazo); if (p && p.ws === ws) { p.ws = null; p.fuera = c === 1006 ? Date.now() : 1; } });
});

module.exports = server;
