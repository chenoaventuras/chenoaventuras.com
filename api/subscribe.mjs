/**
 * Formularios de newsletter (index.html y contacto.html).
 * Guarda el email como contacto en Brevo, en la lista "Newsletter Web".
 *
 * Variable de entorno en Vercel:
 *   BREVO_API_KEY
 */
import { ZONE_GUIDES } from "./_guias-zonas.mjs";
import { POST_GUIDES } from "./_guias-posts.mjs";
import { originOk, looksLikeBot, rateLimiter, validEmail } from "./_proteccion.mjs";

const LIST_ID = 3; // "Newsletter Web" en Brevo
const SITE = "https://www.chenoaventuras.com";
// Remitente de los correos a suscriptores: dirección del dominio, autenticado
// en Brevo (DKIM + DMARC en los DNS de Hostinger) para que Gmail muestre la foto.
const SENDER_EMAIL = process.env.BREVO_SENDER_EMAIL || "hola@chenoaventuras.com";
const OWNER_EMAIL = "chenoaventuras@gmail.com";
// Doble confirmación (RGPD): si está configurada la plantilla de Brevo, el
// contacto solo entra en la lista cuando pulsa el enlace del correo, y no se
// manda nada más a ese email hasta entonces.
const DOI_TEMPLATE_ID = Number(process.env.BREVO_DOI_TEMPLATE_ID) || 0;

// Guías en PDF: valor de "source" del formulario -> título y archivo.
// "extra" (opcional): más PDFs que se envían en el mismo correo.
const GUIDES = {
  ...ZONE_GUIDES, // guías por zonas (scripts/guias/gen.py)
  ...POST_GUIDES, // la guía que anuncia cada post (se rehace en cada build)
  "carnaval-del-toro-ciudad-rodrigo-2027": { title: "Guía Salamanca", file: "/assets/guias/guia-salamanca-chenoaventuras.pdf" },
  "pueblo-navidad-ferrero-rocher-2026": { title: "Guía Salamanca (Ciudad Rodrigo)", file: "/assets/guias/guia-salamanca-chenoaventuras.pdf", extra: [{ title: "Guía Jaén (Cazorla)", file: "/assets/guias/guia-jaen-chenoaventuras.pdf" }] },
  "guia-monte-igueldo": { title: "Guía del Monte Igueldo", file: "/assets/guias/guia-monte-igueldo-chenoaventuras.pdf" },
  "guia-soria": { title: "Guía Soria", file: "/assets/guias/guia-soria-chenoaventuras.pdf" },
  "guia-cantabria": { title: "Guía Cantabria", file: "/assets/guias/guia-cantabria-chenoaventuras.pdf" },
  "guia-cuenca": { title: "Guía de Cuenca", file: "/assets/guias/guia-cuenca-chenoaventuras.pdf" },
  "ciudad-encantada-cuenca": { title: "Guía de Cuenca", file: "/assets/guias/guia-cuenca-chenoaventuras.pdf" },
  "laguna-de-una-cuenca": { title: "Guía de Cuenca", file: "/assets/guias/guia-cuenca-chenoaventuras.pdf" },
  "nacimiento-rio-cuervo": { title: "Guía de Cuenca", file: "/assets/guias/guia-cuenca-chenoaventuras.pdf" },
  "barranquismo-en-cuenca": { title: "Guía de Cuenca", file: "/assets/guias/guia-cuenca-chenoaventuras.pdf" },
  "tirolina-cuenca": { title: "Guía de Cuenca", file: "/assets/guias/guia-cuenca-chenoaventuras.pdf" },
  "via-ferrata-ventano-del-diablo": { title: "Guía de Cuenca", file: "/assets/guias/guia-cuenca-chenoaventuras.pdf" },
  "ruta-quads-serrania-de-cuenca": { title: "Guía de Cuenca", file: "/assets/guias/guia-cuenca-chenoaventuras.pdf" },
  "guia-ibiza-formentera": { title: "Guía Ibiza y Formentera", file: "/assets/guias/guia-ibiza-formentera-chenoaventuras.pdf" },
  "guia-caceres": { title: "Guía Cáceres", file: "/assets/guias/guia-caceres-chenoaventuras.pdf" },
  "guia-huesca": { title: "Guía Huesca", file: "/assets/guias/guia-huesca-chenoaventuras.pdf" },
  "guia-cuenca-provincia": { title: "Guía Cuenca", file: "/assets/guias/guia-cuenca-provincia-chenoaventuras.pdf" },
  "mirador-ventano-del-diablo": { title: "Guía de Cuenca", file: "/assets/guias/guia-cuenca-chenoaventuras.pdf" },
  "pirineo-aragones-que-ver": { title: "Guía del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-chenoaventuras.pdf", extra: [{ title: "Guía ilustrada del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-ilustrada-chenoaventuras.pdf" }] },
  "ruta-cola-de-caballo-ordesa": { title: "Guía del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-chenoaventuras.pdf", extra: [{ title: "Guía ilustrada del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-ilustrada-chenoaventuras.pdf" }] },
  "senda-de-los-cazadores-ordesa": { title: "Guía del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-chenoaventuras.pdf", extra: [{ title: "Guía ilustrada del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-ilustrada-chenoaventuras.pdf" }] },
  "ibon-de-anayet": { title: "Guía del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-chenoaventuras.pdf", extra: [{ title: "Guía ilustrada del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-ilustrada-chenoaventuras.pdf" }] },
  "cascada-del-sorrosal-broto": { title: "Guía del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-chenoaventuras.pdf", extra: [{ title: "Guía ilustrada del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-ilustrada-chenoaventuras.pdf" }] },
  "ainsa-que-ver": { title: "Guía del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-chenoaventuras.pdf", extra: [{ title: "Guía ilustrada del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-ilustrada-chenoaventuras.pdf" }] },
  "lanuza-pueblo-embalse-huesca": { title: "Guía del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-chenoaventuras.pdf", extra: [{ title: "Guía ilustrada del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-ilustrada-chenoaventuras.pdf" }] },
  "estacion-de-canfranc": { title: "Guía del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-chenoaventuras.pdf", extra: [{ title: "Guía ilustrada del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-ilustrada-chenoaventuras.pdf" }] },
  "pasarelas-de-panticosa": { title: "Guía del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-chenoaventuras.pdf", extra: [{ title: "Guía ilustrada del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-ilustrada-chenoaventuras.pdf" }] },
  "balneario-de-panticosa": { title: "Guía del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-chenoaventuras.pdf", extra: [{ title: "Guía ilustrada del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-ilustrada-chenoaventuras.pdf" }] },
  "avistamiento-de-buitres-sierra-de-guara": { title: "Guía del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-chenoaventuras.pdf", extra: [{ title: "Guía ilustrada del Pirineo Aragonés", file: "/assets/guias/guia-pirineo-aragones-ilustrada-chenoaventuras.pdf" }] },
};

// Límite por IP: evita usar el formulario para mandar correos a terceros.
const tooMany = rateLimiter(3, 15);

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.end("Method not allowed");
    return;
  }

  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    res.statusCode = 500;
    res.json({ error: "Falta BREVO_API_KEY" });
    return;
  }

  if (!originOk(req)) {
    res.statusCode = 403;
    res.json({ error: "Envío no permitido" });
    return;
  }
  if (tooMany(req)) {
    res.statusCode = 429;
    res.json({ error: "Demasiados intentos seguidos, espera un minuto." });
    return;
  }

  const body = req.body || {};
  const { email, source } = body;
  // A los bots se les responde "ok" para que no insistan, pero no se hace nada.
  if (looksLikeBot(body)) {
    res.statusCode = 200;
    res.json({ ok: true });
    return;
  }
  // Origen opcional (p. ej. la guía descargada); solo letras, números y guiones.
  const src = typeof source === "string" && /^[a-z0-9-]{1,60}$/.test(source) ? source : "";
  if (!validEmail(email)) {
    res.statusCode = 400;
    res.json({ error: "Email no válido" });
    return;
  }

  try {
    const guide = GUIDES[src];

    // Atributo GUIAS del contacto: zonas de las guías que ha pedido, separadas
    // por comas (p. ej. "Cuenca, Segovia"), para poder escribir en Brevo solo
    // a quien pidió una guía concreta (segmento "GUIAS contiene Cuenca").
    // Contacto actual en Brevo (si ya existe): guías previas y si ya está en la lista.
    let existing = null;
    try {
      const c = await fetch(`https://api.brevo.com/v3/contacts/${encodeURIComponent(email)}`, {
        headers: { accept: "application/json", "api-key": apiKey },
      });
      if (c.ok) existing = await c.json();
    } catch (e) {}
    const confirmed = Boolean(existing && Array.isArray(existing.listIds) && existing.listIds.includes(LIST_ID));

    const attributes = {};
    let alreadyHadGuide = false;
    if (guide) {
      const zona = guide.title.replace(/^Guía (de la |del |de )?/, "");
      const previas = String(existing?.attributes?.GUIAS || "").split(",").map((x) => x.trim()).filter(Boolean);
      alreadyHadGuide = previas.includes(zona);
      if (!alreadyHadGuide) previas.push(zona);
      attributes.GUIAS = previas.join(", ");
    }

    const saveContact = (attrs) =>
      fetch("https://api.brevo.com/v3/contacts", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
          "api-key": apiKey,
        },
        body: JSON.stringify({ email, listIds: [LIST_ID], updateEnabled: true, attributes: attrs }),
      });
    if (attributes.GUIAS) {
      // Brevo ignora en silencio los atributos que no existen, así que se crea
      // GUIAS por si acaso (si ya existe, Brevo responde 400 y no pasa nada).
      try {
        await fetch("https://api.brevo.com/v3/contacts/attributes/normal/GUIAS", {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json", "api-key": apiKey },
          body: JSON.stringify({ type: "text" }),
        });
      } catch (e) {}
    }
    if (DOI_TEMPLATE_ID && !confirmed) {
      // Aún no ha confirmado: Brevo le manda el correo de "confirma tu
      // suscripción" y lo apunta a la lista solo cuando pulsa el enlace.
      const d = await fetch("https://api.brevo.com/v3/contacts/doubleOptinConfirmation", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json", "api-key": apiKey },
        body: JSON.stringify({
          email,
          includeListIds: [LIST_ID],
          templateId: DOI_TEMPLATE_ID,
          redirectionUrl: guide ? SITE + guide.file : SITE + "/",
          attributes,
        }),
      });
      if (!d.ok) {
        res.statusCode = 502;
        res.json({ error: "No se pudo apuntar el email. Inténtalo de nuevo." });
        return;
      }
      // Aviso a Cheno ya en la solicitud: hasta que el visitante confirma no
      // aparece en Brevo, así que sin este correo no te enterarías de nada.
      await avisarAlDueno(
        apiKey,
        guide ? `Solicitud de guía (pendiente de confirmar): ${guide.title}` : "Solicitud de newsletter (pendiente de confirmar)",
        `<p><strong>${escapeHtml(email)}</strong> ha pedido ${guide ? `la guía <strong>${escapeHtml(guide.title)}</strong>` : "apuntarse a la newsletter"}.</p>` +
          `<p>Aún tiene que pulsar el botón del correo de confirmación; hasta entonces no aparece en Brevo. Si no confirma, no pasa nada: no se le envía nada más.</p>`
      );
      res.statusCode = 200;
      res.json({ ok: true, confirm: true });
      return;
    }

    let r = await saveContact(attributes);
    // Si falla con el atributo, se guarda sin él: lo importante es el alta.
    if (!r.ok && attributes.GUIAS) r = await saveContact({});
    if (!r.ok) {
      res.statusCode = 502;
      res.json({ error: "No se pudo apuntar el email. Inténtalo de nuevo." });
      return;
    }

    // Si pidió una guía, se le manda por correo el enlace de descarga (si el
    // envío falla, no rompe la suscripción: la web también le muestra el botón).
    // La misma guía no se reenvía al mismo email: así nadie puede usar el
    // formulario para llenarle el buzón a otra persona.
    if (guide && !alreadyHadGuide) {
      try {
        await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json", "api-key": apiKey },
          body: JSON.stringify({
            sender: { name: "Chenoaventuras", email: SENDER_EMAIL },
            replyTo: { name: "Cheno", email: OWNER_EMAIL },
            to: [{ email }],
            subject: `Tu guía: ${guide.title}`,
            htmlContent:
              `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;color:#222;line-height:1.55;">` +
              `<p>¡Hola!<br>Ya he visto que estás planeando una nueva escapada. Aquí tienes la guía:</p>` +
              `<p><a href="${SITE}${guide.file}" style="display:inline-block;background:#274c78;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">Descargar ${guide.title} (PDF)</a></p>` +
              (guide.extra || []).map((x) => `<p><a href="${SITE}${x.file}" style="display:inline-block;background:#eab308;color:#1f3e64;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">Descargar ${x.title} (PDF)</a></p>`).join("") +
              `<p>Nos vemos en las próximas aventuras y si tienes alguna duda escríbeme por Instagram <a href="https://www.instagram.com/chenoaventuras/" style="color:#274c78;font-weight:bold;">@chenoaventuras</a></p>` +
              `<p>¡Un saludo!<br>Cheno - Chenoaventuras</p>` +
              `<p style="color:#888;font-size:12px;">Si no has pedido esta guía, ignora este mensaje.</p>` +
              `</div>`,
          }),
        });
      } catch (e) {}
    }

    // Brevo devuelve 201 si el contacto es nuevo y 204 si ya existía (lo
    // actualiza). Si pidió una guía, Cheno recibe siempre un aviso (también si
    // ya estaba en la lista); si solo se apunta, solo cuando es nuevo, para no
    // recibir un correo cada vez que alguien repite su email.
    const isNewContact = r.status === 201;
    if (guide) {
      await avisarAlDueno(
        apiKey,
        `Guía solicitada: ${guide.title}`,
        `<p><strong>${escapeHtml(email)}</strong> ha pedido <strong>${escapeHtml(guide.title)}</strong> (${isNewContact ? "suscriptor nuevo" : "ya estaba en la lista"}).` +
          `${alreadyHadGuide ? " Ya la tenía de antes: no se le ha reenviado." : ""}</p>`
      );
    } else if (isNewContact) {
      await avisarAlDueno(apiKey, "Nueva suscripción a la newsletter", `<p>Nuevo suscriptor: <strong>${escapeHtml(email)}</strong>${src ? ` (origen: ${escapeHtml(src)})` : ""}</p>`);
    }

    res.statusCode = 200;
    // La ruta del PDF NO se devuelve a la web: la guía solo llega por correo, así
    // que no sirve inventarse un email para descargarla al momento.
    res.json({ ok: true, ...(guide ? (alreadyHadGuide ? { already: true } : { sent: true }) : {}) });
  } catch (e) {
    res.statusCode = 500;
    res.json({ error: "Fallo al guardar el contacto" });
  }
}

// Tope de avisos a Cheno por hora (en memoria): si alguien abusara del
// formulario, tu buzón no se llena; el alta y el correo al visitante siguen igual.
let avisosHora = [];
const MAX_AVISOS_HORA = 20;

// Correo de aviso a Cheno; si falla, no rompe nada.
async function avisarAlDueno(apiKey, subject, htmlContent) {
  const ahora = Date.now();
  avisosHora = avisosHora.filter((t) => ahora - t < 3600000);
  if (avisosHora.length >= MAX_AVISOS_HORA) return;
  avisosHora.push(ahora);
  try {
    await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json", "api-key": apiKey },
      body: JSON.stringify({
        sender: { name: "Web Chenoaventuras", email: SENDER_EMAIL },
        to: [{ email: OWNER_EMAIL, name: "Cheno" }],
        subject,
        htmlContent,
      }),
    });
  } catch (e) {}
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
