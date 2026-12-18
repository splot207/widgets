// Público: devuelve solo las estadísticas (números, sin nombres).
const FUENTE = "https://raw.githubusercontent.com/splot207/widgets/main/data/estadisticas.json";

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json");
  try {
    const r = await fetch(FUENTE, { cache: "no-store" });
    if (!r.ok) throw new Error("fuente " + r.status);
    res.end(JSON.stringify({ ok: true, datos: await r.json() }));
  } catch {
    res.statusCode = 502;
    res.end(JSON.stringify({ ok: false }));
  }
};
