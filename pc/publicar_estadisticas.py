"""Publica SOLO estadísticas de Jija$ Control (sin nombres) para el widget de iPhone.

Cada 10 minutos lee jijas.db (solo lectura) y sube data/estadisticas.json al repo
github.com/splot207/widgets (la página JIJA$ Widgets en Vercel y el widget lo leen de ahí).

Qué se publica: ventas de hoy (S/ y cantidad), VIP y JIJAZOS, personas que escribieron hoy,
ventas del mes contra la meta y los últimos 7 días. Nada de nombres, usuarios ni chats.

Necesita en la misma carpeta:
  estadisticas_token.txt  -> un token de GitHub con permiso Contents (leer y escribir) solo en el repo widgets (no lo compartas)
  estadisticas_meta.txt   -> (opcional) meta del mes en soles, por defecto 120400
"""
import base64, datetime as dt, json, os, sqlite3, sys, time, urllib.request, urllib.error

AQUI = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(AQUI, "jijas.db")
REPO = "widgets"
ARCHIVO = "data/estadisticas.json"
CADA_MIN = 10


def leer(nombre, defecto=""):
    try:
        with open(os.path.join(AQUI, nombre), encoding="utf-8") as f:
            return f.read().strip()
    except OSError:
        return defecto


def calcular():
    con = sqlite3.connect("file:" + DB.replace("\\", "/") + "?mode=ro", uri=True, timeout=10)
    try:
        hoy = dt.date.today()
        ini_mes = hoy.replace(day=1).isoformat()
        ini_sem = (hoy - dt.timedelta(days=6)).isoformat()
        h = hoy.isoformat()

        def ventas(desde, hasta):
            q = ("SELECT producto, COUNT(*), COALESCE(SUM(monto),0) FROM ventas "
                 "WHERE COALESCE(monto,0) > 0 AND fecha >= ? AND fecha <= ? GROUP BY producto")
            r = {"jijas": [0, 0.0], "jijazo": [0, 0.0]}
            for prod, n, s in con.execute(q, (desde + " 00:00:00", hasta + " 23:59:59")):
                if prod in r:
                    r[prod] = [n, float(s)]
            return r

        def bloque(v):
            vip = {"ventas": v["jijas"][0], "ingresos": round(v["jijas"][1], 2)}
            jz = {"ventas": v["jijazo"][0], "ingresos": round(v["jijazo"][1], 2)}
            return vip, jz

        vh = ventas(h, h)
        vip_h, jz_h = bloque(vh)
        personas = con.execute("SELECT COUNT(DISTINCT user_id) FROM consultas WHERE fecha >= ? AND fecha <= ?",
                               (h + " 00:00:00", h + " 23:59:59")).fetchone()[0]
        vm = ventas(ini_mes, h)
        vip_m, jz_m = bloque(vm)
        dias = {r[0]: float(r[1]) for r in con.execute(
            "SELECT substr(fecha,1,10), SUM(monto) FROM ventas WHERE COALESCE(monto,0) > 0 AND fecha >= ? "
            "GROUP BY substr(fecha,1,10)", (ini_sem + " 00:00:00",))}
        semana = [{"dia": (hoy - dt.timedelta(days=6 - i)).isoformat(),
                   "ingresos": round(dias.get((hoy - dt.timedelta(days=6 - i)).isoformat(), 0.0), 2)} for i in range(7)]
    finally:
        con.close()
    try:
        meta = float(leer("estadisticas_meta.txt", "120400"))
    except ValueError:
        meta = 120400.0
    return {
        "dia": h,
        "hoy": {"ingresos": round(vip_h["ingresos"] + jz_h["ingresos"], 2), "ventas": vip_h["ventas"] + jz_h["ventas"],
                "consultas": personas, "vip": vip_h, "jijazo": jz_h},
        "mes": {"ingresos": round(vip_m["ingresos"] + jz_m["ingresos"], 2), "meta": meta, "vip": vip_m, "jijazo": jz_m},
        "semana": semana,
    }


def gh(token, metodo, ruta, datos=None):
    req = urllib.request.Request("https://api.github.com" + ruta, method=metodo,
                                 data=json.dumps(datos).encode() if datos is not None else None,
                                 headers={"Authorization": "Bearer " + token, "Accept": "application/vnd.github+json",
                                          "User-Agent": "jija-estadisticas"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        return e.code, {}


def publicar(token, usuario, datos, sha_anterior):
    contenido = json.dumps(datos, ensure_ascii=False, indent=1).encode("utf-8")
    ruta = f"/repos/{usuario}/{REPO}/contents/{ARCHIVO}"
    st, actual = gh(token, "GET", ruta)
    if st != 200:
        actual = {}
    if actual.get("content") and base64.b64decode(actual["content"]) == contenido:
        return "sin cambios"
    cuerpo = {"message": "estadísticas " + datos["dia"], "content": base64.b64encode(contenido).decode()}
    if actual.get("sha"):
        cuerpo["sha"] = actual["sha"]
    st, _ = gh(token, "PUT", ruta, cuerpo)
    return "subido" if st in (200, 201) else f"error {st}"


def main():
    token = leer("estadisticas_token.txt")
    if not token:
        print("Falta estadisticas_token.txt con tu token de GitHub (Contents de leer y escribir en el repo widgets).")
        input("Enter para salir")
        sys.exit(1)
    usuario = "splot207"
    st, _ = gh(token, "GET", f"/repos/{usuario}/{REPO}")
    if st != 200:
        print(f"El token no puede ver el repo {REPO} (GitHub respondió {st}).")
        input("Enter para salir")
        sys.exit(1)
    print(f"Publicando estadísticas en github.com/{usuario}/{REPO} cada {CADA_MIN} min. Cierra esta ventana para parar.")
    while True:
        try:
            datos = calcular()
            print(time.strftime("%H:%M"), publicar(token, usuario, datos, None),
                  f"- hoy S/ {datos['hoy']['ingresos']:.0f}, {datos['hoy']['ventas']} ventas, {datos['hoy']['consultas']} personas")
        except Exception as e:  # sigue intentando en la próxima vuelta
            print(time.strftime("%H:%M"), "error:", e)
        time.sleep(CADA_MIN * 60)


if __name__ == "__main__":
    main()
