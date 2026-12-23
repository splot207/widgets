// Público: estadísticas de la oficina virtual (sin nombres, montos ni chats). Las sube Jija$ Control a la rama "datos".
const REPO = "splot207/widgets", RAMA = "refs/heads/datos";

/** Último commit de la rama. Así no se lee la copia de 5 minutos que guarda GitHub. */
async function version() {
  const r = await fetch(`https://github.com/${REPO}/info/refs?service=git-upload-pack`, { cache: "no-store", headers: { "User-Agent": "git/2.40" } });
  const m = r.ok && (await r.text()).match(new RegExp(`([0-9a-f]{40}) ${RAMA}\\n`));
  return m ? m[1] : "datos";
}
module.exports = async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  try {
    const r = await fetch(`https://raw.githubusercontent.com/${REPO}/${await version().catch(() => "datos")}/data/oficina.json`, { cache: "no-store" });
    if (!r.ok) throw new Error("fuente " + r.status);
    const t = JSON.stringify(await r.json());
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate"); res.setHeader("Vercel-CDN-Cache-Control", "s-maxage=20, stale-while-revalidate=40");
    res.end(t);
  } catch {
    res.statusCode = 502; res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify({ ok: false }));
  }
};
