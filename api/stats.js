// Solo con sesión: devuelve las estadísticas (números, sin nombres).
const { sesionValida } = require("./_auth");
const FUENTE = "https://raw.githubusercontent.com/splot207/widgets/main/data/estadisticas.json";

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");
  if (!sesionValida(req)) { res.statusCode = 401; return res.end(JSON.stringify({ ok: false })); }
  try {
    const r = await fetch(FUENTE, { cache: "no-store" });
    if (!r.ok) throw new Error("fuente " + r.status);
    const d = await r.json();
    res.end(JSON.stringify({ ok: true, datos: d }));
  } catch {
    res.statusCode = 502;
    res.end(JSON.stringify({ ok: false }));
  }
};
