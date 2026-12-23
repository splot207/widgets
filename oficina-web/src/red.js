// Conexión con los demás: manda dónde estás y recibe dónde están ellos.
const VUELTA = 270e3, QUIETO = 180e3, SENTADO = 600e3, OCULTO = 15e3;
export class Red {
  /** yo(): mis datos. al: lo que pasa cuando llega algo (hola, entra, cambia, sale, m, b, estado). */
  constructor(yo, al) {
    this.yo = yo; this.al = al; this.sid = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, "0")).join("");
    this.ws = null; this.falla = 0; this.activo = false; this.ultima = Date.now(); this.antes = "";
    const mueve = () => { this.ultima = Date.now(); if (this.activo && !this.ws && !this.espera) this.abre(); };
    for (const e of ["pointerdown", "keydown", "touchstart", "wheel"]) addEventListener(e, mueve, { passive: true });
    document.addEventListener("visibilitychange", () => { clearTimeout(this.tapa); if (document.hidden) this.tapa = setTimeout(() => this.corta(), OCULTO); else mueve(); });
    setInterval(() => this.pulso(), 100);
  }
  entrar() { this.activo = true; this.abre(); }
  abre() {
    clearTimeout(this.espera); this.espera = null; const ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/ws`); let lista = false; if (!this.ws) this.ws = ws;
    ws.onopen = () => ws.send(JSON.stringify({ t: "hola", sid: this.sid, ...this.yo() }));
    ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.t === "hola") { const v = this.ws; this.ws = ws; if (v !== ws) v?.close(); lista = true; this.falla = 0; clearTimeout(this.gira); this.gira = setTimeout(() => this.ws === ws && this.abre(), VUELTA); this.al.estado("bien"); } if (d.t === "llena") { this.activo = false; this.al.estado("llena"); } if (this.ws === ws) this.al[d.t]?.(d); };
    ws.onclose = () => { if (this.ws !== ws) return; this.ws = null; clearTimeout(this.gira); if (!this.activo) return; if (this.dormida) return; this.al.estado("mal"); if (!lista) this.falla++; this.espera = setTimeout(() => { this.espera = null; if (!document.hidden) this.abre(); }, Math.min(30e3, 600 * 2 ** this.falla) * (.7 + Math.random() * .6)); };
  }
  /** Se desconecta para no gastar mientras nadie mira; vuelve con el primer toque. */
  corta() { if (!this.ws) return; this.dormida = true; const v = this.ws; this.ws = null; clearTimeout(this.gira); v.close(); this.dormida = false; this.al.estado("pausa"); }
  manda(o) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(o)); }
  avisa() { this.manda({ t: "yo", ...this.yo() }); }
  pulso() {
    if (!this.ws) return; const y = this.yo(); if (Date.now() - this.ultima > (y.e === 2 ? SENTADO : QUIETO)) return this.corta();
    const m = JSON.stringify({ t: "m", x: y.x, z: y.z, g: y.g, e: y.e }); if (m !== this.antes && this.ws.readyState === 1) { this.antes = m; this.ws.send(m); }
  }
}
