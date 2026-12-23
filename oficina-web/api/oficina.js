// Público: estadísticas de la oficina virtual (sin nombres, montos ni chats). Las sube Jija$ Control a la rama "datos".
const FUENTE = "https://raw.githubusercontent.com/splot207/widgets/datos/data/oficina.json";

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  try {
    const r = await fetch(FUENTE, { cache: "no-store" });
    if (!r.ok) throw new Error("fuente " + r.status);
    res.end(JSON.stringify(await r.json()));
  } catch {
    res.statusCode = 502;
    res.end(JSON.stringify({ ok: false }));
  }
};
