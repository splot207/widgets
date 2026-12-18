// Sesión firmada sin guardar nada en el navegador que se pueda leer con F12 (cookie HttpOnly).
// El usuario y la contraseña viven SOLO en las variables de Vercel JIJAS_USER y JIJAS_PASS.
const crypto = require("crypto");

const HORAS = 12;
const USER = () => (process.env.JIJAS_USER || "").trim();
const PASS = () => (process.env.JIJAS_PASS || "").trim();
const llave = () => crypto.createHash("sha256").update("jija|" + USER() + "|" + PASS()).digest();
const firmar = txt => crypto.createHmac("sha256", llave()).update(txt).digest("base64url");

function igual(a, b) {
  const x = crypto.createHash("sha256").update(String(a)).digest();
  const y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

function crearSesion() {
  const vence = Date.now() + HORAS * 3600 * 1000;
  const cuerpo = vence + "." + crypto.randomBytes(16).toString("base64url");
  return cuerpo + "." + firmar(cuerpo);
}

function sesionValida(req) {
  if (!USER() || !PASS()) return false;
  const m = /(?:^|;\s*)__Host-jija=([^;]+)/.exec(req.headers.cookie || "");
  if (!m) return false;
  const partes = m[1].split(".");
  if (partes.length !== 3) return false;
  const cuerpo = partes[0] + "." + partes[1];
  if (!igual(firmar(cuerpo), partes[2])) return false;
  return Number(partes[0]) > Date.now();
}

const cookie = (valor, segundos) =>
  `__Host-jija=${valor}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${segundos}`;

module.exports = { USER, PASS, igual, crearSesion, sesionValida, cookie, HORAS };
