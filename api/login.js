const { igual, crearSesion, cookie, HORAS } = require("./_auth");

const intentos = new Map(); // freno simple contra quien prueba muchas contraseñas
const espera = ms => new Promise(r => setTimeout(r, ms));

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.statusCode = 405; return res.end(); }
  if (!process.env.JIJAS_USER || !process.env.JIJAS_PASS) { res.statusCode = 503; return res.end(JSON.stringify({ ok: false })); }
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "?";
  const ahora = Date.now(), reg = intentos.get(ip) || { n: 0, desde: ahora };
  if (ahora - reg.desde > 15 * 60000) { reg.n = 0; reg.desde = ahora; }
  if (reg.n >= 8) { res.statusCode = 429; return res.end(JSON.stringify({ ok: false })); }

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const usuario = String((body && body.usuario) || "").trim();
  const clave = String((body && body.clave) || "");
  const ok = igual(usuario.toUpperCase(), process.env.JIJAS_USER.toUpperCase()) & igual(clave, process.env.JIJAS_PASS);
  if (!ok) {
    reg.n += 1; intentos.set(ip, reg);
    await espera(800);
    res.statusCode = 401;
    return res.end(JSON.stringify({ ok: false }));
  }
  intentos.delete(ip);
  res.setHeader("Set-Cookie", cookie(crearSesion(), HORAS * 3600));
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ ok: true }));
};
