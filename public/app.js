(() => {
  const $ = id => document.getElementById(id);
  const n = v => new Intl.NumberFormat("es-PE", { maximumFractionDigits: 0 }).format(Math.round(v || 0));
  const s = v => "S/ " + n(v);
  const ventas = k => k + (k === 1 ? " venta" : " ventas");

  function pintar(d) {
    const h = d.hoy || {}, m = d.mes || {};
    $("hoy").textContent = s(h.ingresos);
    $("sub").textContent = ventas(h.ventas || 0) + " · " + (h.consultas || 0) + " personas escribieron";
    $("vip").textContent = s(h.vip && h.vip.ingresos) + " · " + ((h.vip && h.vip.ventas) || 0);
    $("jz").textContent = s(h.jijazo && h.jijazo.ingresos) + " · " + ((h.jijazo && h.jijazo.ventas) || 0);
    const pct = m.meta > 0 ? Math.min(100, (m.ingresos || 0) / m.meta * 100) : 0;
    $("mes").textContent = s(m.ingresos) + " de " + s(m.meta) + " · " + Math.round(pct) + "%";
    $("barra").style.width = pct + "%";
    const sem = (d.semana || []).slice(-7), hi = Math.max(1, ...sem.map(x => x.ingresos || 0)), caja = $("semana");
    caja.replaceChildren(...sem.map((x, i) => {
      const col = document.createElement("div"); col.className = "dia" + (i === sem.length - 1 ? " hoy" : "");
      const b = document.createElement("div"); b.className = "b"; b.style.height = Math.max(6, (x.ingresos || 0) / hi * 100) + "px";
      const v = document.createElement("span"); v.textContent = n(x.ingresos);
      const l = document.createElement("span"); l.textContent = new Date(x.dia + "T12:00:00Z").toLocaleDateString("es-PE", { weekday: "short", timeZone: "UTC" });
      col.append(v, b, l); return col;
    }));
    $("act").textContent = d.dia ? "Datos del " + d.dia + (d.actualizado ? " · " + new Date(d.actualizado).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" }) : "") : "Esperando datos de la PC";
  }

  async function cargar() {
    const r = await fetch("/api/stats", { cache: "no-store" }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (j.ok) pintar(j.datos); else $("act").textContent = "No se pudo leer los datos";
  }

  cargar();
  setInterval(cargar, 5 * 60000);
})();
