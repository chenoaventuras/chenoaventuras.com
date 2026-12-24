/**
 * Ranking del minijuego (tabla `scores` de Supabase).
 *   - Viaje por España (?juego=espana): el juego que se ve ahora en /minijuego.
 *   - juego clásico (sin ?juego): guardado sin enlazar en minijuego-clasico.html.
 *   Los dos escriben en la misma tabla; cada uno con su propia comprobación de puntos.
 * GET            -> top 5 (puntuaciones más altas)
 * GET  ?run=1    -> "ficha" firmada de inicio de partida (la web la pide al empezar)
 * POST { name, score, run } -> valida y guarda una marca
 *
 * El tiempo de partida lo mide el SERVIDOR (desde que se emitió la ficha), no
 * el navegador, así que no se puede fabricar una puntuación alta al instante.
 *
 * Escribe en Supabase con la clave `service_role` (SECRETA, solo en el
 * servidor). Configúrala en Vercel como variables de entorno:
 *   SUPABASE_URL                = https://xxxx.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY   = (clave service_role de Supabase)
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { originOk, rateLimiter } from "./_proteccion.mjs";

const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BASE = SUPABASE_URL ? SUPABASE_URL.replace(/\/+$/, "") + "/rest/v1/" : null;

const MIN_AGE = 4000; // una partida dura al menos 4 s
const MAX_AGE = 30 * 60 * 1000; // y la ficha caduca a los 30 min
const SCORE_MAX = 30000;
const PTS_PER_SEC = 19; // el juego da ~11 pts/s; margen x1.7 para rachas buenas

/* Viaje por España: 14 sellos x1000, 230 monedas x10, 62 enemigos x100, toro 300
   (hasta 3 veces si mueres y repites Navarra) = 23.400 como mucho jugando.
   Al llegar a la meta con los 14 sellos: +6000 menos 10 por segundo, y +500 por vida (3). */
const ES_JUEGO_MAX = 23400;
const ES_FINAL_MAX = 6000 + 1500;
const ES_SCORE_MAX = ES_JUEGO_MAX + ES_FINAL_MAX;
const ES_PTS_PER_SEC = 250; // el jugador más rápido saca unos 150 pts/s antes del extra final
function espanaPosible(score, ageSec) {
  // lo que se gana jugando necesita tiempo; el extra final (como mucho 7.500) va aparte
  return score <= ES_SCORE_MAX && score <= ageSec * ES_PTS_PER_SEC + ES_FINAL_MAX + 25;
}

const tooMany = rateLimiter(5, 30);
const used = new Map(); // fichas ya canjeadas (en memoria): una puntuación por partida

// la ficha va firmada para un juego concreto: no sirve la de un juego en el otro
const sign = (ts, juego) => createHmac("sha256", (juego === "espana" ? "scores:espana:" : "scores:") + SERVICE_KEY).update(String(ts)).digest("base64url");

function readRun(token, juego) {
  if (typeof token !== "string") return null;
  const [t, sig] = token.split(".");
  const ts = Number(t);
  if (!Number.isFinite(ts) || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(ts, juego));
  return a.length === b.length && timingSafeEqual(a, b) ? ts : null;
}

// Nombre visible: sin caracteres de control, sin enlaces, sin insultos y sin la marca acompañada de otras palabras.
const INSULTOS = ["puta", "puto", "mierda", "gilipollas", "cabron", "capullo", "idiota", "imbecil", "subnormal", "maricon", "zorra", "polla", "cono", "joder", "follar", "estafa", "timo", "basura", "asco", "nazi", "pene", "culo", "hdp", "fuck", "shit", "bitch"];
const FUERTES = ["puta", "mierda", "gilipollas", "cabron", "maricon", "subnormal", "fuck"];
const plano = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");

function cleanName(raw) {
  // el nombre de la web se puede usar tal cual, pero no acompañado de otras palabras
  const todo = plano(String(raw || ""));
  if (todo.includes("chenoaventuras") && todo !== "chenoaventuras") return "Anónimo";
  // palabras sueltas que sean insultos (así "Vasco" o "Penélope" no se bloquean), y los más fuertes aunque vayan pegados
  const palabras = String(raw || "").split(/[^\p{L}\p{N}]+/u).map(plano).filter(Boolean);
  if (palabras.some((w) => INSULTOS.includes(w)) || FUERTES.some((w) => todo.includes(w))) return "Anónimo";
  const n = String(raw || "")
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 14);
  if (!n || /https?|www\.|\.com|\.es\b|@/i.test(n)) return "Anónimo";
  return n;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const send = (code, obj) => { res.statusCode = code; res.json(obj); };

  if (!BASE || !SERVICE_KEY) return send(500, { error: "ranking sin configurar" });
  const H = { apikey: SERVICE_KEY, Authorization: "Bearer " + SERVICE_KEY };
  const q = new URL(req.url, "https://x").searchParams;
  const juego = q.get("juego") === "espana" ? "espana" : "clasico";
  const REST = BASE + "scores";

  try {
    if (req.method === "GET") {
      if (q.get("run")) {
        const ts = Date.now();
        return send(200, { run: ts + "." + sign(ts, juego) });
      }
      const r = await fetch(REST + "?select=name,score&order=score.desc&limit=5", { headers: H });
      const data = await r.json();
      return send(200, Array.isArray(data) ? data : []);
    }

    if (req.method === "POST") {
      if (!originOk(req)) return send(403, { error: "envío no permitido" });
      if (tooMany(req)) return send(429, { error: "demasiadas marcas seguidas" });

      let body = req.body;
      if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
      body = body || {};

      const ts = readRun(body.run, juego);
      if (ts === null) return send(400, { error: "partida no válida" });
      const now = Date.now();
      const age = now - ts;
      if (age < MIN_AGE || age > MAX_AGE) return send(400, { error: "partida no válida" });
      for (const [k, exp] of used) if (exp < now) used.delete(k);
      if (used.has(juego + ts)) return send(400, { error: "esa partida ya se guardó" });

      const score = Math.floor(Number(body.score));
      const max = juego === "espana" ? ES_SCORE_MAX : SCORE_MAX;
      if (!Number.isFinite(score) || score < 0 || score > max) return send(400, { error: "puntuación no válida" });
      const posible = juego === "espana" ? espanaPosible(score, age / 1000) : score <= (age / 1000) * PTS_PER_SEC + 25;
      if (!posible) return send(400, { error: "puntuación imposible para el tiempo jugado" });

      const r = await fetch(REST, {
        method: "POST",
        headers: Object.assign({}, H, { "Content-Type": "application/json", Prefer: "return=minimal" }),
        body: JSON.stringify({ name: cleanName(body.name), score }),
      });
      if (!r.ok) return send(502, { error: "no se pudo guardar" });
      used.set(juego + ts, now + MAX_AGE);
      return send(201, { ok: true });
    }

    return send(405, { error: "método no permitido" });
  } catch (e) {
    return send(500, { error: "error interno" });
  }
}
