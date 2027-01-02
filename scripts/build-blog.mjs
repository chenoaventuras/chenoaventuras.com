/**
 * Compila el blog: content/blog/*.md  ->  HTML estático (SEO máximo).
 *
 * Genera:
 *   - /blog.html            (índice, listado de artículos)
 *   - /mapa.html            (mapa interactivo de los posts con lat/lng)
 *   - /blog/<slug>.html     (una página por artículo)
 *   - /sitemap.xml          (páginas fijas + artículos)
 *
 * Lo ejecuta Vercel en cada despliegue ("buildCommand" en vercel.json).
 * Los .md los crea el panel /admin (Decap CMS) y se commitean al repo.
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import matter from "gray-matter";
import { marked } from "marked";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://www.chenoaventuras.com";
const CONTENT_DIR = join(ROOT, "content", "blog");
// Actividades de Civitatis sin fechas libres ahora mismo (lo genera scripts/actividades-fechas.py): no se muestran
const SIN_FECHAS_FILE = join(ROOT, "content", "actividades-sin-fechas.json");
const SIN_FECHAS = new Set(existsSync(SIN_FECHAS_FILE) ? JSON.parse(readFileSync(SIN_FECHAS_FILE, "utf8")).sinFechas : []);
const conFechas = (u) => !SIN_FECHAS.has((String(u).match(/civitatis\.com\/es\/([a-z0-9-]+\/[a-z0-9-]+)/) || [])[1]);
// En el cuerpo del post: quita las tarjetas y avisos de reserva sin fechas y deja en texto normal los enlaces sueltos
function quitarSinFechas(html) {
  if (!SIN_FECHAS.size || !html.includes("civitatis.com/es/")) return html;
  const caduca = (s) => { const m = s.match(/href="([^"]*civitatis\.com\/es\/[^"]*)"/); return Boolean(m) && !conFechas(m[1]); };
  return html
    .replace(/<div class="article__callout article__callout--booking">(?:(?!<\/?div)[\s\S])*<\/div>/g, (m) => (caduca(m) ? "" : m))
    .replace(/<li>\s*<a (?:(?!<\/li>)[\s\S])*?actbox__name(?:(?!<\/li>)[\s\S])*<\/li>/g, (m) => (caduca(m) ? "" : m))
    .replace(/<a [^>]*civitatis\.com\/es\/[^>]*>([\s\S]*?)<\/a>/g, (m, txt) => (caduca(m) ? txt : m));
}
const OUT_DIR = join(ROOT, "blog");
const DEST_DIR = join(ROOT, "destinos");
const OG_DEFAULT = SITE + "/assets/img/og-portada.jpg";
const TAG_TYPES = ["Curiosidades", "Actividades", "Pueblos", "Spots", "Descuentos"]; // el resto de tags de un post son comunidades autónomas

// Ciudades (u otras etiquetas) que en un post significan su comunidad: si no, saldrían
// como una «comunidad» más en los filtros y el mapa de la portada no sabría situarlas.
// etiqueta → [comunidad, provincia]
const TAG_ALIAS = {
  Barcelona: ["Cataluña", "Barcelona"],
  Bilbao: ["País Vasco", "Bizkaia"],
  "Córdoba": ["Andalucía", "Córdoba"],
  Granada: ["Andalucía", "Granada"],
  Madrid: ["Comunidad de Madrid", "Madrid"],
  "Málaga": ["Andalucía", "Málaga"],
  Mallorca: ["Islas Baleares", ""],
  Murcia: ["Región de Murcia", "Murcia"],
  Naturaleza: ["Aragón", "Huesca"], // solo la lleva el post de estaciones de esquí (punto en Formigal)
  Ourense: ["Galicia", "Ourense"],
  "Santiago de Compostela": ["Galicia", "A Coruña"],
  Segovia: ["Castilla y León", "Segovia"],
  Sevilla: ["Andalucía", "Sevilla"],
  Toledo: ["Castilla-La Mancha", "Toledo"],
  Valencia: ["Comunidad Valenciana", "Valencia"],
};

// color de cada etiqueta del blog: un tono distinto por tag, sin repetir nunca
// entre las etiquetas que de verdad están en uso (se reparten por el círculo de
// color con el ángulo dorado, así aunque se añadan más etiquetas en el futuro
// cada una cae lejos de las demás).
function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h * 6) % 2) - 1));
  const m = l - c / 2;
  let rgb;
  if (h < 1 / 6) rgb = [c, x, 0];
  else if (h < 2 / 6) rgb = [x, c, 0];
  else if (h < 3 / 6) rgb = [0, c, x];
  else if (h < 4 / 6) rgb = [0, x, c];
  else if (h < 5 / 6) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return rgb.map((v) => Math.round((v + m) * 255));
}
function relLuminance([r, g, b]) {
  const f = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
const toHex = ([r, g, b]) => "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
const HUE_START = 205; // arranca en el azul de la marca
const GOLDEN_ANGLE = 137.508; // reparte los tonos lo más lejos posible entre sí
// colores fijos pedidos a mano para etiquetas concretas (el resto sigue siendo automático).
const TAG_COLOR_OVERRIDES = { "La Rioja": { bg: "#7b2d3e", fg: "#ffffff", hue: 347 } };
function hueDistance(a, b) {
  const d = Math.abs(a - b) % 360;
  return Math.min(d, 360 - d);
}
function buildTagColorMap(orderedTags) {
  const map = new Map();
  const overrideHues = Object.values(TAG_COLOR_OVERRIDES).map((c) => c.hue);
  let step = 0;
  orderedTags.forEach((tag) => {
    if (TAG_COLOR_OVERRIDES[tag]) {
      map.set(tag, TAG_COLOR_OVERRIDES[tag]);
      return;
    }
    let hue = (HUE_START + step * GOLDEN_ANGLE) % 360;
    while (overrideHues.some((h) => hueDistance(hue, h) < 20)) {
      step++;
      hue = (HUE_START + step * GOLDEN_ANGLE) % 360;
    }
    step++;
    const rgb = hslToRgb(hue, 0.55, 0.4);
    map.set(tag, { bg: toHex(rgb), fg: relLuminance(rgb) > 0.42 ? "#23231f" : "#ffffff" });
  });
  return map;
}

marked.setOptions({ gfm: true, breaks: false });

const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* ---------- cabecera y pie comunes (idénticos al resto del sitio) ---------- */
const NAV = `
  <header class="site-header site-header--solid">
    <nav class="nav container" data-nav>
      <a class="brand" href="/index.html"><span class="brand__name">Cheno</span><span class="brand__tag">Aventuras</span></a>
      <button class="nav__toggle" type="button" data-nav-toggle aria-label="Abrir menú" aria-expanded="false"><span></span></button>
      <ul class="nav__links">
        <li><a href="/index.html">Inicio</a></li>
        <li><a href="/blog.html"{{CUR_BLOG}}>Blog</a></li>
        <li class="nav__maplink"><a href="/mapa.html"{{CUR_MAPA}}>Mapa</a></li>
        <li><a href="/equipo.html">Mi equipo</a></li>
        <li><a href="/servicios.html">Servicios</a></li>
        <li><a href="/contacto.html">Contacto</a></li>
        <li class="nav__social">
          <a href="https://www.instagram.com/chenoaventuras/" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></a>
          <a href="https://www.tiktok.com/@chenoaventuras" target="_blank" rel="noopener" aria-label="TikTok"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg></a>
          <a href="/mapa.html" class="nav__social--mapa" aria-label="Mapa"><svg viewBox="0 1.4 24 24" fill="currentColor" aria-hidden="true"><path d="M2.0 5.5 L2.0 5.8 L2.4 6.1 L2.6 6.5 L2.9 7.1 L2.7 7.9 L3.0 7.6 L3.8 8.0 L5.6 7.7 L6.4 7.7 L6.9 8.6 L5.9 9.7 L5.8 11.3 L5.3 12.4 L5.6 13.6 L5.7 14.2 L5.5 15.5 L5.0 16.0 L5.0 17.6 L5.7 17.5 L6.8 19.0 L7.9 20.1 L8.3 19.8 L8.6 19.2 L9.7 18.6 L11.2 18.6 L12.8 18.3 L13.3 18.6 L13.7 18.1 L15.2 16.7 L16.0 15.2 L17.1 14.4 L16.3 12.9 L17.4 11.0 L18.1 10.3 L18.7 9.5 L20.2 8.9 L21.8 7.9 L22.0 7.0 L21.8 6.8 L19.9 6.8 L19.0 6.4 L17.8 5.9 L16.7 6.0 L15.5 5.7 L14.4 5.5 L13.9 4.8 L13.6 4.9 L12.1 4.7 L10.7 4.6 L9.2 4.7 L7.8 4.4 L7.5 4.2 L5.6 4.5 L4.6 3.9 L3.4 4.8 L2.1 5.2Z"/></svg></a>
          <a href="/minijuego" aria-label="Minijuego" class="nav__social--game"><img src="/assets/img/minijuego-icono.webp" alt="Minijuego" width="34" height="34" loading="lazy" decoding="async" /></a>
        </li>
      </ul>
    </nav>
  </header>`;

const FOOTER = `
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <span class="brand"><span class="brand__name">Cheno</span><span class="brand__tag">Aventuras</span></span>
          <p>Chenoaventuras — lugares de interés para personas aventureras: rutas, destinos, actividades y curiosidades de viajes.</p>
          <div class="footer-social">
            <a href="https://www.instagram.com/chenoaventuras/" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></a>
            <a href="https://www.youtube.com/channel/UC_IpsXQB1ky-HUaDFePSPFg" target="_blank" rel="noopener" aria-label="YouTube"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9l5 3-5 3z" fill="currentColor" stroke="none"/></svg></a>
            <a href="https://www.tiktok.com/@chenoaventuras" target="_blank" rel="noopener" aria-label="TikTok"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg></a>
            <a href="https://www.facebook.com/Chenoaventuras" target="_blank" rel="noopener" aria-label="Facebook"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.397 20.997v-8.196h2.765l.411-3.209h-3.176V7.548c0-.926.258-1.56 1.587-1.56h1.684V3.127A22.336 22.336 0 0 0 14.201 3c-2.444 0-4.122 1.492-4.122 4.231v2.355H7.332v3.209h2.753v8.202h3.312z"/></svg></a>
          </div>
        </div>
        <div><p class="footer-title">Explorar</p><ul class="footer-links"><li><a href="/blog.html">Blog</a></li><li class="nav__maplink"><a href="/mapa.html">Mapa</a></li><li><a href="/equipo.html">Mi equipo</a></li><li><a href="/servicios.html">Servicios</a></li><li><a href="https://www.instagram.com/chenoaventuras/" target="_blank" rel="noopener">Instagram</a></li></ul></div>
        <div><p class="footer-title">Cheno</p><ul class="footer-links"><li><a href="/contacto.html">Sobre mí y contacto</a></li><li><a href="/servicios.html#dron">Vuelo con dron</a></li><li><a href="/equipo.html#descuentos">Descuentos</a></li><li><a href="/minijuego">Minijuego</a></li><li><a href="/politica-cookies.html">Política de cookies</a></li><li><a href="/politica-privacidad.html">Política de privacidad</a></li></ul></div>
        <div><p class="footer-title">Newsletter</p><p>Rutas y aventuras directas a tu correo.</p><form class="subscribe" data-demo><input type="email" placeholder="Tu email" required aria-label="Tu email" /><button class="btn btn--light" type="submit">Me apunto</button></form><p data-demo-msg hidden class="subscribe__ok">¡Vamos a la aventura!</p><p class="subscribe__legal">Al apuntarte aceptas la <a href="/politica-privacidad.html">política de privacidad</a>.</p></div>
      </div>
      <div class="footer-bottom"><span>© <span data-year>${new Date().getFullYear()}</span> Chenoaventuras. Todos los derechos reservados.</span><span>chenoaventuras.com</span></div>
    </div>
  </footer>
  <script src="/assets/js/main.js?v=20261215b"></script>
  <script defer src="/_vercel/insights/script.js"></script>`;

// Google corta las meta descripciones por encima de ~160 caracteres: las acortamos en el último punto o palabra
function recortarDescripcion(t, max = 160) {
  const txt = String(t || "").replace(/\s+/g, " ").trim();
  if (txt.length <= max) return txt;
  const corte = txt.slice(0, max);
  const punto = Math.max(corte.lastIndexOf(". "), corte.lastIndexOf("? "), corte.lastIndexOf("! "));
  if (punto >= 90) return corte.slice(0, punto + 1);
  const espacio = corte.slice(0, max - 1).lastIndexOf(" ");
  return corte.slice(0, espacio > 0 ? espacio : max - 1).replace(/[,;:\s]+$/, "") + "…";
}

function shell({ title, description, canonical, image, ogType = "website", jsonld = "", body, extraHead = "", current = "blog", mainClass = "", noindex = false }) {
  const img = image || OG_DEFAULT;
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(recortarDescripcion(description))}" />
  <link rel="preload" href="/assets/fonts/poppins-400.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/assets/fonts/Inter-Black.otf" as="font" type="font/otf" crossorigin />
  <link rel="canonical" href="${esc(canonical)}" />
  <meta name="robots" content="${noindex ? "noindex, follow" : "index, follow, max-image-preview:large"}" />
  <meta name="theme-color" content="#274c78" />
  <link rel="icon" href="/favicon.ico" sizes="32x32" />
  <link rel="icon" type="image/png" sizes="48x48" href="/assets/img/favicon-48.png" />
  <link rel="icon" type="image/png" sizes="96x96" href="/assets/img/favicon-96.png" />
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/img/favicon-192.png" />
  <link rel="apple-touch-icon" href="/assets/img/favicon-180.png" />
  <meta property="og:type" content="${ogType}" />
  <meta property="og:site_name" content="Chenoaventuras" />
  <meta property="og:locale" content="es_ES" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(recortarDescripcion(description))}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="${esc(img)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(recortarDescripcion(description))}" />
  <meta name="twitter:image" content="${esc(img)}" />
  <link rel="stylesheet" href="/assets/css/styles.css?v=20270102a" />${extraHead}
  <script>document.documentElement.classList.add("js");</script>${jsonld ? `\n  <script type="application/ld+json">\n${jsonld}\n  </script>` : ""}
</head>
<body>
${NAV.replace("{{CUR_BLOG}}", current === "blog" ? ' aria-current="page"' : "").replace("{{CUR_MAPA}}", current === "mapa" ? ' aria-current="page"' : "")}

  <main${mainClass ? ` class="${mainClass}"` : ""}>
${body}
  </main>
${FOOTER}
</body>
</html>
`;
}

/* ---------- leer artículos ---------- */
// Posts de temporada (Navidad, fiestas…): al acabar dejan de ofrecerse en el blog, el mapa, el buscador de la
// portada, las guías y los enlaces automáticos. La página sigue viva para quien llegue por Google o por un enlace.
// El último día es «hasta» (AAAA-MM-DD) o, si falta, el fin de eventoInfo. HOY=2027-01-11 npm run build → probar otra fecha.
const HOY = process.env.HOY || new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
const isoDia = (v) => (v instanceof Date ? v.toISOString() : String(v || "")).slice(0, 10);

function readPosts() {
  if (!existsSync(CONTENT_DIR)) return [];
  const posts = [];
  for (const file of readdirSync(CONTENT_DIR)) {
    if (!file.endsWith(".md")) continue;
    const raw = readFileSync(join(CONTENT_DIR, file), "utf8");
    const { data, content } = matter(raw);
    // PREVIEW_DRAFTS=1 npm run build → incluye borradores para revisarlos en local
    if (data.draft && !process.env.PREVIEW_DRAFTS) continue;
    const slug = (data.slug || file.replace(/\.md$/, "")).toLowerCase();
    const date = data.date ? new Date(data.date) : new Date();
    const updated = data.updated ? new Date(data.updated) : date;
    const num = (v) => (v !== undefined && v !== null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
    const title = (data.title || slug).trim();
    const excerpt = (data.excerpt || data.description || "").trim();
    let html = quitarSinFechas(marked.parse(content));
    // tamaño opcional: escribiendo ![texto](ruta.webp#small) o "#medium" en markdown
    html = html.replace(
      /<img([^>]*?)\ssrc="([^"]+?)#(small|medium)"([^>]*)>/g,
      (_m, pre, src, size, post) => `<img${pre} src="${src}" class="article__img--${size}"${post}>`
    );
    // imágenes del cuerpo: carga diferida
    html = html.replace(/<img /g, '<img loading="lazy" decoding="async" ');
    const rawTags = Array.isArray(data.tags)
      ? data.tags.map((t) => String(t).trim()).filter(Boolean)
      : [];
    const tags = [...new Set(rawTags.map((t) => (TAG_ALIAS[t] ? TAG_ALIAS[t][0] : t)))];
    const provAlias = rawTags.map((t) => TAG_ALIAS[t]?.[1]).find(Boolean) || "";
    posts.push({
      slug, title, date, updated,
      lat: num(data.lat), lng: num(data.lng),
      lugar: data.lugar ? String(data.lugar).trim() : "",
      destino: data.destino ? String(data.destino).trim() : "",
      provincia: data.provincia ? String(data.provincia).trim() : PROVINCIAS[slug] || provAlias,
      seoTitle: data.seoTitle ? String(data.seoTitle).trim() : "",
      // meta description para Google (~155 caracteres); si no hay, se usa el extracto
      seoDescription: data.seoDescription ? String(data.seoDescription).trim() : "",
      guia: data.guia ? String(data.guia) : "",
      evento: data.evento === true || data.evento === "true",
      // eventoInfo: { nombre, inicio, fin, lugar, localidad, cp, region, precioMin, precioMax, entradas, organizador, web, artista?, ventaDesde? }
      // → Event en el JSON-LD (fechas en resultados de Google)
      eventoInfo: data.eventoInfo && data.eventoInfo.inicio && data.eventoInfo.lugar ? data.eventoInfo : null,
      hasta: isoDia(data.hasta || (data.evento && data.eventoInfo && data.eventoInfo.fin)),
      guiaTitulo: data.guiaTitulo ? String(data.guiaTitulo) : "",
      excerpt: excerpt || title,
      cover: data.cover ? String(data.cover) : "",
      coverPosition: data.coverPosition ? String(data.coverPosition) : "",
      tags,
      // posts fijados (p.ej. bienvenida, descuentos): se van siempre arriba,
      // por delante de todo lo demás, ordenados por pinnedOrder. El resto
      // sigue ordenándose por fecha como hasta ahora.
      pinnedOrder: typeof data.pinnedOrder === "number" ? data.pinnedOrder : null,
      // noindex: true → sigue en el blog, pero Google no la muestra y no va al sitemap
      noindex: data.noindex === true,
      // wide: true → el cuerpo ocupa todo el ancho del contenedor (guías con tarjetas)
      wide: data.wide === true,
      // coche: true/false fuerza o quita el bloque de alquiler de coche (por defecto, solo en islas)
      coche: typeof data.coche === "boolean" ? data.coche : null,
      cocheMensaje: data.cocheMensaje ? String(data.cocheMensaje) : "",
      // faq: [{ q, a }] → bloque «Preguntas frecuentes» al final y FAQPage en el JSON-LD
      faq: Array.isArray(data.faq)
        ? data.faq.filter((f) => f && f.q && f.a).map((f) => ({ q: String(f.q).trim(), a: String(f.a).trim() }))
        : [],
      faqTitulo: data.faqTitulo ? String(data.faqTitulo).trim() : "",
      // relacionados: [slug, …] → bloque «Más planes de Navidad» con esos posts (sustituye a «Más planes cerca» y «Sigue explorando»)
      relacionados: Array.isArray(data.relacionados) ? data.relacionados.map(String) : [],
      // actividades: [{ t, u }] → bloque «Actividades recomendadas» (Civitatis / GetYourGuide con afiliado)
      // actividadesTitulo: cambia el h2 cuando las actividades no son del propio lugar (p. ej. «Otras actividades en Madrid»)
      actividadesTitulo: data.actividadesTitulo ? String(data.actividadesTitulo).trim() : "",
      // actividadesSoloFinal: true → no se reparten por el post (franja y tarjeta del medio); solo el bloque del final.
      // Para posts de un evento cuyas actividades son de otro sitio y confundirían en mitad del texto.
      actividadesSoloFinal: data.actividadesSoloFinal === true,
      actividades: Array.isArray(data.actividades)
        ? data.actividades.filter((a) => a && a.t && a.u && conFechas(a.u)).map((a) => ({ t: String(a.t).trim(), u: String(a.u).trim() }))
        : [],
      // comer: [{ n, r, o, t, d, u }] → «¿Dónde comer?» (restaurantes mejor valorados en Google Maps)
      comer: Array.isArray(data.comer)
        ? data.comer.filter((c) => c && c.n).map((c) => ({ n: String(c.n).trim(), r: Number(c.r) || 0, o: Number(c.o) || 0, t: c.t ? String(c.t).trim() : "", d: c.d ? String(c.d).trim() : "", u: c.u ? String(c.u).trim() : "" }))
        : [],
      comerFecha: data.comerFecha ? String(data.comerFecha).trim() : "",
      html,
      url: `${SITE}/blog/${slug}.html`,
    });
  }
  for (const p of posts) p.pasado = Boolean(p.hasta) && p.hasta < HOY;
  posts.sort((a, b) => {
    const ap = a.pinnedOrder, bp = b.pinnedOrder;
    if (ap !== null && bp !== null) return ap - bp;
    if (ap !== null) return -1;
    if (bp !== null) return 1;
    return b.date - a.date;
  });
  return posts;
}

/* ---------- página de artículo ---------- */
/* ---------- destinos (páginas que reúnen varios posts de un mismo sitio) ---------- */
function readDestinos(posts) {
  const dir = join(ROOT, "content", "destinos");
  if (!existsSync(dir)) return [];
  const out = [];
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".md")) continue;
    const { data, content } = matter(readFileSync(join(dir, f), "utf8"));
    const slug = f.replace(/\.md$/, "").toLowerCase();
    const mine = posts.filter((p) => p.destino === slug).sort((a, b) => b.date - a.date);
    if (!mine.length) continue;
    const num = (v) => (v !== undefined && v !== null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
    out.push({
      slug,
      title: String(data.title || slug),
      nombre: String(data.nombre || data.title || slug),
      description: String(data.description || ""),
      lat: num(data.lat),
      lng: num(data.lng),
      cover: data.cover ? String(data.cover) : (mine.find((p) => p.cover) || {}).cover || "",
      html: marked.parse(content),
      posts: mine,
      url: `${SITE}/destinos/${slug}.html`,
    });
  }
  return out.sort((a, b) => b.posts.length - a.posts.length || a.nombre.localeCompare(b.nombre, "es"));
}

const PIN_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';

function placeChip(d) {
  return d ? `<a class="placechip" href="/destinos/${d.slug}.html">${PIN_SVG}Más sobre ${esc(d.nombre)}</a>` : "";
}

function authorBox() {
  return `          <aside class="authorbox" aria-label="Sobre el autor">
            <img class="authorbox__img" src="/assets/img/cheno-perfil-192.webp" alt="Cheno, de Chenoaventuras" width="96" height="96" loading="lazy" decoding="async" />
            <div class="authorbox__body">
              <p class="authorbox__name">Cheno · Chenoaventuras</p>
              <p>Lugares de interés para personas aventureras. Visito y pruebo todo lo que cuento: rutas, actividades y curiosidades de viaje por España y más allá.</p>
              <p class="authorbox__links"><a href="https://www.instagram.com/chenoaventuras/" target="_blank" rel="noopener me">Instagram</a> · <a href="https://www.tiktok.com/@chenoaventuras" target="_blank" rel="noopener me">TikTok</a> · <a href="https://www.youtube.com/channel/UC_IpsXQB1ky-HUaDFePSPFg" target="_blank" rel="noopener me">YouTube</a> · <a href="/contacto.html">Contacto</a></p>
            </div>
          </aside>
`;
}

/* ---------- tarjetas, posts relacionados y bloque de guía ---------- */
// <title> de Google: ~60 caracteres. Con marca si cabe; si no, el seoTitle del
// post (campo opcional) o el título solo.
function seoTitleOf(p) {
  if (p.seoTitle) return p.seoTitle;
  const full = `${p.title} | Chenoaventuras`;
  return full.length <= 62 ? full : p.title;
}

const norm = (s = "") =>String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const fmtEs = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });
function dateLine(p) {
  const t = (d) => `<time datetime="${d.toISOString().slice(0, 10)}">${fmtEs.format(d)}</time>`;
  const changed = Math.abs(p.updated - p.date) > 24 * 3600 * 1000;
  // Si se ha actualizado, solo se muestra la fecha de actualización (que el lector no vea una fecha vieja de publicación).
  return changed
    ? `<p class="article__date">Actualizado el ${t(p.updated)}</p>`
    : `<p class="article__date">Publicado el ${t(p.date)}</p>`;
}

// Miniatura de 640 px (si existe) para tarjetas y mapa; el hero del post usa la original.
function thumbOf(cover) {
  if (!cover || !/^\/assets\/img\/.+\.(webp|jpe?g|png)$/i.test(cover) || /-640\.webp$/.test(cover)) return cover;
  const t = cover.replace(/\.(webp|jpe?g|png)$/i, "-640.webp");
  return existsSync(join(ROOT, t.slice(1))) ? t : cover;
}

function provOf(p) {
  const r = regionOf(p);
  if (ISLAS[r]) return islaOf(r, p.lat, p.lng);
  return p.provincia || PROVINCIAS[p.slug] || "";
}

// Post «Qué ver en X…»: su «hub» es X (sirve para que, al buscar X, salga el primero)
function hubOf(p) {
  const m = /^(?:qu[eé] (?:ver|hacer) en|gu[ií]a de)\s+(.+?)(?:\s*[:–—-]\s|$)/i.exec(p.title.trim());
  return m ? norm(m[1]) : "";
}

function blogCard(p, { level = 2, search = false, eager = false } = {}) {
  const attrs = search
    ? ` data-hub="${esc(hubOf(p))}" data-tags="${esc(p.tags.join("|"))}" data-prov="${esc(provOf(p))}" data-search="${esc(norm([p.title, p.excerpt, p.tags.map((x) => REGION_LABEL[x] || x).join(" "), provOf(p)].join(" ")))}"${p.hasta ? ` data-hasta="${p.hasta}"` : ""}${p.pasado ? " hidden" : ""}`
    : "";
  return `          <a class="blogcard reveal" href="/blog/${p.slug}.html"${attrs}>
            ${
              p.cover
                ? `<div class="blogcard__media"><img src="${esc(thumbOf(p.cover))}" alt="${esc(p.title)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"${p.coverPosition ? ` style="object-position: ${esc(p.coverPosition)}"` : ""} /></div>`
                : `<div class="blogcard__media blogcard__media--empty"></div>`
            }
            <div class="blogcard__body">
              <h${level}>${esc(p.title)}</h${level}>
              <p>${esc(p.excerpt)}</p>
            </div>
          </a>`;
}

function kmBetween(a, b) {
  const R = 6371, rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

// «Más planes cerca»: los lugares publicados más cercanos de verdad, por
// distancia en línea recta. Hasta 3 a menos de 100 km; si no llega a 2, se
// amplía a 150 km. Si no hay ninguno (islas, Marruecos…), no se muestra.
function nearbyPosts(p, posts) {
  if (p.lat === null || p.lng === null) return [];
  const all = posts
    .filter((q) => q.slug !== p.slug && q.lat !== null && q.lng !== null && !q.tags.includes("Descuentos") && !q.evento)
    .map((q) => ({ q, km: kmBetween(p, q) }))
    .sort((a, b) => a.km - b.km);
  // en las islas (Canarias, Baleares) solo la misma isla: nada de cruzar el mar
  if (isIsland(p)) return all.filter((x) => x.km <= 60).slice(0, 3);
  const near = all.filter((x) => x.km <= 100).slice(0, 3);
  return near.length >= 2 ? near : all.filter((x) => x.km <= 150).slice(0, 3);
}
function isIsland(p) {
  const canarias = p.lng < -12 && p.lat < 30;
  const baleares = p.lng > 1.1 && p.lng < 4.5 && p.lat > 38.6 && p.lat < 40.2;
  return canarias || baleares;
}

// Botón «Sígueme en Instagram»: uno hacia la mitad del post y otro al final.
const IG_SVG = '<svg class="ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>';

function igFollowBox(p, pos) {
  const que = p.tags.includes("Pueblos") ? "pueblos con encanto" : p.tags.includes("Actividades") ? "actividades y aventuras" : p.tags.includes("Spots") ? "rincones y miradores" : p.tags.includes("Curiosidades") ? "curiosidades de España" : "planes y lugares por España";
  const lead = pos === "mid" ? "¿Te está gustando?" : "¿Quieres descubrir más?";
  return `<aside class="igfollow igfollow--${pos}" aria-label="Sígueme en Instagram"><p class="igfollow__txt"><strong>${lead}</strong> Sígueme en Instagram para descubrir más ${que}.</p><a class="btn igfollow__btn" href="https://www.instagram.com/chenoaventuras/" target="_blank" rel="noopener me">${IG_SVG}Sígueme en Instagram</a></aside>\n`;
}

function withIg(p, html) {
  if (p.tags.includes("Descuentos") || p.noindex) return html;
  const cands = [];
  const re = /\n(?=<h2>|<div class="guide__head">)/g;
  let m;
  while ((m = re.exec(html))) cands.push(m.index + 1);
  let out = html;
  if (cands.length >= 4) {
    const half = html.length / 2;
    const ok = cands.filter((i) => i > html.length * 0.35 && i < html.length * 0.65);
    if (ok.length) {
      const at = ok.reduce((a, b) => (Math.abs(b - half) < Math.abs(a - half) ? b : a));
      out = html.slice(0, at) + igFollowBox(p, "mid") + html.slice(at);
    }
  }
  return out + "\n" + igFollowBox(p, "end");
}

function withNearby(body, box) {
  if (!box) return body;
  const i = body.indexOf('<div class="guide__cta">');
  return i === -1 ? body + "\n" + box : body.slice(0, i) + box + "\n" + body.slice(i);
}

function relacionadosBox(slugs, posts) {
  const list = slugs.map((sl) => posts.find((q) => q.slug === sl)).filter((q) => q && !q.pasado);
  if (!list.length) return "";
  const navidad = list.every((q) => /navid|reyes|nochevieja|belen|cortylandia|pistas-de-hielo|ferrero/.test(q.slug));
  return `<div class="guide__head"><span class="eyebrow"><span class="eyebrow__emoji" aria-hidden="true">${navidad ? "🎄" : "🧭"}</span><span>Sigue explorando</span></span><h2>${navidad ? "Más planes de Navidad" : "Más planes que te pueden gustar"}</h2></div>
<ul class="nearby" style="--n:${list.length}">${list
    .map((q) => `<li><a href="/blog/${q.slug}.html"><img src="${esc(thumbOf(q.cover))}" alt="${esc(q.title.split(":")[0])}" loading="lazy" decoding="async" /><span>${esc(q.title.split(":")[0])}</span></a></li>`)
    .join("")}</ul>
`;
}

function nearbyBox(list, current) {
  if (!list.length) return "";
  // nombre corto (el «lugar»); si se repite entre las tarjetas, el título del post
  const lugares = list.map(({ q }) => q.lugar);
  const name = (q) => (q.lugar && q.lugar !== current.lugar && lugares.filter((l) => l === q.lugar).length === 1 ? q.lugar : q.title.split(":")[0]);
  const dist = (km) => (km < 1 ? "al lado" : `a ${km < 10 ? km.toFixed(1).replace(".", ",") : Math.round(km)} km`);
  return `<div class="guide__head"><span class="eyebrow"><span class="eyebrow__emoji" aria-hidden="true">🧭</span><span>Sigue explorando</span></span><h2>Más planes cerca</h2></div>
<ul class="nearby" style="--n:${list.length}">${list
    .map(({ q, km }) => `<li><a href="/blog/${q.slug}.html"><img src="${esc(thumbOf(q.cover))}" alt="${esc(name(q))}" loading="lazy" decoding="async" /><span>${esc(name(q))}<small>${dist(km)}</small></span></a></li>`)
    .join("")}</ul>
`;
}

// misma comunidad > cerca en el mapa > mismo tipo; los descuentos solo salen
// como relacionados de otro descuento.
function relatedPosts(p, posts, n = 3, skip = []) {
  const region = p.tags.find((t) => !TAG_TYPES.includes(t));
  const type = p.tags.find((t) => TAG_TYPES.includes(t));
  const isDisc = p.tags.includes("Descuentos");
  return posts
    .filter((q) => q.slug !== p.slug && !skip.includes(q.slug) && q.tags.length && !q.evento && q.tags.includes("Descuentos") === isDisc)
    .map((q) => {
      let score = 0;
      if (region && q.tags.includes(region)) score += 3;
      if (type && q.tags.includes(type)) score += 2;
      if (p.lat !== null && q.lat !== null) {
        const km = kmBetween(p, q);
        if (km < 50) score += 4;
        else if (km < 150) score += 2;
      }
      return { q, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.q.date - a.q.date)
    .slice(0, n)
    .map((x) => x.q);
}

function guideBox(p) {
  if (!p.guia) return "";
  const name = p.guiaTitulo || "Descarga la guía en PDF";
  return `<aside class="guidebox" id="guia-gratis" data-guide-box>
  <div class="guidebox__text">
    <p class="guidebox__title">📱 ${esc(name)}</p>
    <p>Gratis: recíbela en tu correo y llévala en el móvil.</p>
  </div>
  <div class="guidebox__action">
    <form class="guideform" data-guide-source="${esc(p.slug)}">
      <input type="email" placeholder="Tu email" required aria-label="Tu email" autocomplete="email" />
      <button class="btn" type="submit">¡La quiero!</button>
    </form>
    <p class="guidebox__legal">Al apuntarte aceptas recibir mi newsletter. Puedes darte de baja cuando quieras. <a href="/politica-privacidad.html">Política de privacidad</a>.</p>
    <p class="guidebox__msg" data-guide-msg hidden></p>
  </div>
</aside>
`;
}

// texto plano para el JSON-LD (sin markdown)
const plain = (s) => marked.parseInline(s).replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

// recomendación de DiscoverCars (afiliado) en los posts donde moverse en coche es casi obligatorio
const CAR_TAGS = ["Canarias", "Islas Baleares"];
function carBox(p) {
  const isIsland = p.tags.some((t) => CAR_TAGS.includes(t));
  // por defecto sale en las islas y en todo post con sección «Cómo llegar» o con consejos «En coche»; coche: false lo quita
  const hasHow = /C[oó]mo llegar|<strong>En coche/.test(p.html || "");
  if (!(p.coche ?? (isIsland || hasHow))) return "";
  const urban = !isIsland && /evita el coche|dif[ií]cil aparcar|bajas emisiones|calles peatonales/i.test(p.html || "");
  const intro = p.cocheMensaje ? p.cocheMensaje : urban
    ? "<strong>Para las excursiones fuera de la ciudad, un coche de alquiler te da libertad.</strong> Yo comparo precios en DiscoverCars: ves todas las compañías juntas, con el precio final y cancelación gratis."
    : `<strong>${isIsland ? "Para moverte por la isla" : "Para llegar y moverte por la zona"}, lo más cómodo es alquilar coche.</strong> Yo comparo precios en DiscoverCars: ves todas las compañías juntas, con el precio final y cancelación gratis.`;
  return `
<div class="article__callout article__callout--booking">🚗 ${intro} <a class="btn" href="https://www.discovercars.com/?a_aid=chenoaventuras" target="_blank" rel="sponsored noopener">Ver coches en DiscoverCars</a></div>
`;
}

// enlaces de afiliado: se añaden aquí para poder cambiarlos en un solo sitio
const AFF = {
  civitatis: { name: "Civitatis", params: "aid=110968" },
  getyourguide: { name: "GetYourGuide", params: "partner_id=PEUGCO9&utm_medium=online_publisher" },
};
const GYG_CODE = "CHENOAVENTURAS5";
function affLink(u) {
  const key = /civitatis\.com/.test(u) ? "civitatis" : /getyourguide\./.test(u) ? "getyourguide" : null;
  if (!key) return { href: u, plat: "" };
  const clean = u.split("?")[0];
  return { href: `${clean}?${AFF[key].params}`, plat: AFF[key].name };
}
// Actividades repartidas por el post (además de la caja de abajo): una franja
// arriba, tras «Lo que vas a encontrar», y una tarjeta en medio, tras la lista
// de «Qué ver». El objetivo es que se vean sin tener que llegar al final.
function actStrip(p, items) {
  const a = items[0];
  const all = items.length > 1 ? `<a class="actstrip__all" href="#actividades">Ver los ${items.length} planes &darr;</a>` : "";
  return `<div class="actstrip"><span class="actstrip__ico" aria-hidden="true">🎟️</span><div class="actstrip__txt"><span class="actstrip__k">Plan para reservar</span><a href="${esc(a.href)}" target="_blank" rel="sponsored noopener">${esc(a.t)} &rarr;</a></div>${all}</div>\n`;
}
function actMid(p, items) {
  const a = items[1] || items[0];
  return `<a class="actmid" href="${esc(a.href)}" target="_blank" rel="sponsored noopener"><span class="actmid__k">🎟️ ¿Te apetece ir con guía?</span><span class="actmid__t">${esc(a.t)}</span><span class="actmid__row"><span class="actbox__plat actbox__plat--${a.plat === "Civitatis" ? "civ" : "gyg"}">${esc(a.plat)}</span><span class="actmid__btn">Ver disponibilidad &rarr;</span></span></a>\n`;
}
// Final de la lista (<ol> o <ul>) que contiene la posición i de su etiqueta de apertura
function finDeLista(html, i) {
  const tag = html.slice(html.lastIndexOf("<", i) + 1, i).split(/\s/)[0];
  if (tag !== "ol" && tag !== "ul") return -1;
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, "g");
  re.lastIndex = html.lastIndexOf("<", i);
  for (let n = 0, m; (m = re.exec(html)); ) if ((n += m[1] ? -1 : 1) === 0) return re.lastIndex;
  return -1;
}
function spreadActivities(html, p) {
  if (!p.actividades.length || p.actividadesSoloFinal) return html;
  const items = p.actividades.map((a) => ({ ...a, ...affLink(a.u) }));
  // franja de arriba
  const et = html.match(/<div class="etiles">[^\n]*\n/);
  if (et) html = html.replace(et[0], et[0] + actStrip(p, items));
  else {
    const i = html.indexOf("</p>");
    if (i > -1) html = html.slice(0, i + 4) + "\n" + actStrip(p, items) + html.slice(i + 4);
  }
  // tarjeta en medio
  const g = html.indexOf('class="guide__grid');
  let pos = g > -1 ? finDeLista(html, g) : -1;
  if (pos === -1) {
    const heads = [...html.matchAll(/<div class="guide__head"/g)].map((m) => m.index);
    if (heads.length >= 3) pos = heads[Math.floor(heads.length / 2)];
  }
  if (pos > -1) html = html.slice(0, pos) + "\n" + actMid(p, items) + html.slice(pos);
  return html;
}
function activitiesBox(p) {
  if (!p.actividades.length) return "";
  const items = p.actividades.map((a) => ({ ...a, ...affLink(a.u) }));
  const hasGyg = items.some((a) => a.plat === "GetYourGuide");
  return `
<div class="guide__head" id="actividades"><span class="eyebrow"><span class="eyebrow__emoji" aria-hidden="true">🎟️</span><span>Planes para reservar</span></span><h2>${esc(p.actividadesTitulo || "Actividades recomendadas")}</h2></div>
<ul class="actbox">${items
    .map(
      (a) => `<li><a href="${esc(a.href)}" target="_blank" rel="sponsored noopener"><span class="actbox__plat actbox__plat--${a.plat === "Civitatis" ? "civ" : "gyg"}">${esc(a.plat)}</span><span class="actbox__name">${esc(a.t)}</span><span class="actbox__go" aria-hidden="true">Ver &rarr;</span></a></li>`
    )
    .join("")}</ul>
${hasGyg ? `<p class="actbox__code">🎟️ En GetYourGuide usa el código <strong>${GYG_CODE}</strong> y llévate un 5% de descuento.</p>\n` : ""}${items.length >= 4 ? `<p class="actbox__aviso">Algunos de estos enlaces son de afiliado: si reservas desde ellos recibo una pequeña comisión, sin coste extra para ti.</p>\n` : ""}
`;
}

function eatBox(p) {
  if (!p.comer.length) return "";
  const num = (x, d = 0) => x.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d });
  const maps = (c) => c.u || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([c.n, c.d, p.lugar].filter(Boolean).join(", "))}`;
  return `
<div class="guide__head" id="donde-comer"><span class="eyebrow"><span class="eyebrow__emoji" aria-hidden="true">🍽️</span><span>Dónde comer</span></span><h2>¿Dónde comer en ${esc(p.lugar || p.title.split(":")[0])}?</h2><p>Restaurantes con las mejores opiniones de la zona.</p></div>
<ul class="eatbox">${p.comer
    .map(
      (c) => `<li><h3>${esc(c.n)}</h3>${c.r ? `<p class="eatbox__rate">⭐ ${num(c.r, 1)}${c.o ? ` <span>(${num(c.o)} opiniones)</span>` : ""}</p>` : ""}${c.t ? `<p class="eatbox__type">${esc(c.t)}</p>` : ""}${c.d ? `<p class="eatbox__addr">${esc(c.d)}</p>` : ""}<a class="eatbox__go" href="${esc(maps(c))}" target="_blank" rel="noopener">Ver en Google Maps &rarr;</a></li>`
    )
    .join("")}</ul>
<p class="eatbox__note">Valoraciones de Google Maps${p.comerFecha ? ` consultadas en ${esc(p.comerFecha)}` : ""}. Pueden cambiar: mira las opiniones recientes antes de ir.</p>
`;
}

function faqBox(p) {
  if (!p.faq.length) return "";
  const title = p.faqTitulo || `Dudas sobre ${p.lugar || p.title}`;
  return `
<div class="guide__head" id="preguntas-frecuentes"><span class="eyebrow"><span class="eyebrow__emoji" aria-hidden="true">❓</span><span>Preguntas frecuentes</span></span><h2>${esc(title)}</h2></div>
<div class="faq">${p.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${marked.parseInline(f.a)}</p></details>`).join("")}</div>
`;
}

// Enlaces internos automáticos: la primera vez que un post nombra un lugar
// que tiene post propio (content/enlaces.json), se enlaza. Un enlace por
// destino, máximo LINK_MAX por post, nunca dentro de títulos ni de otros enlaces.
// Con data-sin-enlaces en una etiqueta, lo de dentro no se enlaza («Cristo de Burgos»).
const LINK_MAX = 8;
const LINK_SKIP = new Set(["a", "h1", "h2", "h3", "h4", "h5", "h6", "script", "style", "figcaption", "button", "summary"]);
// «calle Vitoria» o «Puerta de Alicante» son calles, no la ciudad: no se enlazan
const CALLE = "(?<!\\b(?:[Cc]alles?|[Aa]venidas?|[Aa]vda\\.|[Aa]v\\.|[Pp]laza|[Pp]aseo|[Pp]uerta|[Cc]arretera|[Rr]onda|[Rr]úa|[Cc]arrer|[Cc]amino) (?:de |del |de la )?)";
function loadLinkMap(posts) {
  const f = join(ROOT, "content", "enlaces.json");
  if (!existsSync(f)) return [];
  const published = new Set(posts.filter((p) => !p.pasado).map((p) => p.slug));
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return Object.entries(JSON.parse(readFileSync(f, "utf8")))
    .filter(([slug]) => published.has(slug))
    .flatMap(([slug, phrases]) => phrases.map((ph) => ({ slug, re: new RegExp(`(?<![\\p{L}\\p{N}])${CALLE}${reEsc(ph)}(?![\\p{L}\\p{N}])`, "u"), len: ph.length })));
}
function autoLink(html, self, map) {
  // los destinos que el post ya enlaza a mano no se repiten
  const used = new Set([self, ...[...html.matchAll(/href="\/blog\/([a-z0-9-]+)\.html/g)].map((m) => m[1])]);
  let count = 0;
  const stack = [];
  return html.replace(/(<[^>]+>)|([^<]+)/g, (m, tag, text) => {
    if (tag) {
      const t = tag.match(/^<(\/?)([a-zA-Z0-9]+)/);
      if (t && !tag.endsWith("/>")) {
        const name = t[2].toLowerCase();
        if (t[1]) { const i = stack.findLastIndex((s) => s.name === name); if (i !== -1) stack.length = i; }
        else if (!/^(br|img|hr|input|meta|link|source|wbr)$/.test(name)) stack.push({ name, skip: LINK_SKIP.has(name) || /class="[^"]*(eyebrow|guide__head)|data-sin-enlaces/.test(tag) });
      }
      return tag;
    }
    if (count >= LINK_MAX || stack.some((s) => s.skip)) return text;
    let out = "", rest = text;
    while (count < LINK_MAX) {
      let best = null;
      for (const e of map) {
        if (used.has(e.slug)) continue;
        const r = e.re.exec(rest);
        if (r && (!best || r.index < best.i || (r.index === best.i && e.len > best.len))) best = { i: r.index, len: r[0].length, slug: e.slug, s: r[0] };
      }
      if (!best) break;
      used.add(best.slug); count++;
      out += rest.slice(0, best.i) + `<a href="/blog/${best.slug}.html">${best.s}</a>`;
      rest = rest.slice(best.i + best.len);
    }
    return out + rest;
  });
}

// Filas de fotos sueltas (rejilla de 3): cada foto lleva a la guía del sitio que
// enseña. Primero manda el pie (content/fotos-enlaces.json); si no, el post del
// que sale la imagen. Las fotos del propio post se quedan como están.
function enlazarFotos(html, self, published, pies) {
  if (!html.includes("repeat(3,1fr)")) return html;
  return html.replace(/<div style="display:grid;grid-template-columns:repeat\(3,1fr\)[^>]*>[\s\S]*?<\/div>/g, (fila) =>
    fila.replace(/<figure[^>]*>[\s\S]*?<\/figure>/g, (fig) => {
      if (fig.includes("<a ")) return fig;
      const pie = (fig.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/)?.[1] || "").replace(/<[^>]+>/g, "").replace(/&#39;/g, "'").trim();
      const img = fig.match(/\/assets\/img\/blog\/([a-z0-9-]+)\//)?.[1];
      const slug = [pies[pie], img, img && img + "-que-ver"].find((x) => x && x !== self && published.has(x));
      if (!slug) return fig;
      return fig
        .replace(/(<figure[^>]*>)([\s\S]*)(<\/figure>)/, `$1<a class="foto-guia" href="/blog/${slug}.html">$2</a>$3`)
        .replace("</figcaption>", `<span class="foto-guia__ver">Ver la guía →</span></figcaption>`);
    })
  );
}

// Aviso arriba del post cuando la temporada ya ha terminado, con enlace a lo que hay ahora en esa zona.
function avisoPasado(p) {
  if (!p.hasta) return "";
  const r = p.tags.find((t) => !TAG_TYPES.includes(t)), prov = r ? provOf(p) : "";
  const url = "/blog.html" + (r ? `?comunidad=${encodeURIComponent(r)}${prov ? `&provincia=${encodeURIComponent(prov)}` : ""}` : "");
  return `          <div class="article__callout" id="aviso-pasado"${p.pasado ? "" : " hidden"}>📅 <strong>Esta edición ya ha terminado.</strong> Dejamos la información como referencia para la próxima. <a href="${url}">Mira los planes que hay ahora${r ? ` en ${esc(prov || REGION_LABEL[r] || r)}` : ""}</a>.</div>
          <script>if(new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Madrid"})>"${p.hasta}")document.getElementById("aviso-pasado").hidden=false</script>
`;
}

function renderPost(p, tagColorMap, nextPost, related = [], destino = null, nearby = []) {
  const coverAbs = p.cover ? (p.cover.startsWith("http") ? p.cover : SITE + p.cover) : "";
  const regionTag = p.tags.find((t) => !TAG_TYPES.includes(t));
  const jsonld = JSON.stringify(
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "BlogPosting",
          headline: p.title,
          description: p.seoDescription || p.excerpt,
          datePublished: p.date.toISOString(),
          dateModified: p.updated.toISOString(),
          image: coverAbs || OG_DEFAULT,
          url: p.url,
          mainEntityOfPage: p.url,
          inLanguage: "es",
          keywords: p.tags.join(", "),
          ...(regionTag ? { about: { "@type": "Place", name: regionTag } } : {}),
          ...(p.lat !== null && p.lng !== null
            ? {
                contentLocation: {
                  "@type": "Place",
                  name: p.lugar || regionTag || p.title,
                  geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lng },
                  address: {
                    "@type": "PostalAddress",
                    ...(regionTag ? { addressRegion: regionTag } : {}),
                    addressCountry: p.lat < 35.5 && p.lng > -10.5 ? "MA" : "ES",
                  },
                },
              }
            : {}),
          author: {
            "@type": "Person",
            name: "Cheno",
            url: SITE + "/contacto.html",
            sameAs: [
              "https://www.instagram.com/chenoaventuras/",
              "https://www.tiktok.com/@chenoaventuras",
              "https://www.youtube.com/channel/UC_IpsXQB1ky-HUaDFePSPFg",
            ],
          },
          publisher: {
            "@type": "Person",
            name: "Chenoaventuras",
            logo: { "@type": "ImageObject", url: SITE + "/assets/img/favicon-512.png" },
          },
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Inicio", item: SITE + "/index.html" },
            { "@type": "ListItem", position: 2, name: "Blog", item: SITE + "/blog.html" },
            { "@type": "ListItem", position: 3, name: p.title, item: p.url },
          ],
        },
        ...(p.eventoInfo
          ? [
              {
                "@type": "Event",
                name: String(p.eventoInfo.nombre || p.lugar || p.title),
                description: p.seoDescription || p.excerpt,
                startDate: String(p.eventoInfo.inicio),
                ...(p.eventoInfo.fin ? { endDate: String(p.eventoInfo.fin) } : {}),
                eventStatus: "https://schema.org/EventScheduled",
                eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
                image: coverAbs || OG_DEFAULT,
                location: {
                  "@type": "Place",
                  name: String(p.eventoInfo.lugar),
                  address: {
                    "@type": "PostalAddress",
                    ...(p.eventoInfo.direccion ? { streetAddress: String(p.eventoInfo.direccion) } : {}),
                    ...(p.eventoInfo.localidad ? { addressLocality: String(p.eventoInfo.localidad) } : {}),
                    ...(p.eventoInfo.cp ? { postalCode: String(p.eventoInfo.cp) } : {}),
                    ...(p.eventoInfo.region ? { addressRegion: String(p.eventoInfo.region) } : {}),
                    addressCountry: "ES",
                  },
                  ...(p.lat !== null && p.lng !== null ? { geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lng } } : {}),
                },
                ...(p.eventoInfo.precioMin != null
                  ? {
                      offers: {
                        "@type": "AggregateOffer",
                        lowPrice: Number(p.eventoInfo.precioMin),
                        highPrice: Number(p.eventoInfo.precioMax ?? p.eventoInfo.precioMin),
                        priceCurrency: "EUR",
                        availability: "https://schema.org/InStock",
                        validFrom: new Date(p.eventoInfo.ventaDesde || p.date).toISOString(),
                        url: String(p.eventoInfo.entradas || p.eventoInfo.web || p.url),
                      },
                    }
                  : {}),
                ...(p.eventoInfo.artista || p.eventoInfo.organizador ? { performer: { "@type": p.eventoInfo.artista ? "PerformingGroup" : "Organization", name: String(p.eventoInfo.artista || p.eventoInfo.organizador) } } : {}),
                ...(p.eventoInfo.organizador ? { organizer: { "@type": "Organization", name: String(p.eventoInfo.organizador), ...(p.eventoInfo.web ? { url: String(p.eventoInfo.web) } : {}) } } : {}),
              },
            ]
          : []),
        ...(p.faq.length
          ? [
              {
                "@type": "FAQPage",
                mainEntity: p.faq.map((f) => ({
                  "@type": "Question",
                  name: f.q,
                  acceptedAnswer: { "@type": "Answer", text: plain(f.a) },
                })),
              },
            ]
          : []),
      ],
    },
    null,
    2
  );

  const heroStyle = p.coverPosition ? ` style="object-position: ${esc(p.coverPosition)}"` : "";
  const heroMedia = p.cover
    ? `<div class="pagehead__media"><img src="${esc(p.cover)}" alt="${esc(p.title)}" decoding="async" fetchpriority="high"${heroStyle} /></div>`
    : "";
  const tagsHtml = p.tags.length
    ? `<div class="article__tags">${p.tags
        .map((t) => {
          const c = tagColorMap.get(t) || { bg: "#4a5568", fg: "#ffffff" };
          return `<span class="tagchip" style="background:${c.bg};color:${c.fg}">${esc(REGION_LABEL[t] || t)}</span>`;
        })
        .join("")}</div>`
    : "";

  const body = `    <article class="article" data-post="${esc(p.lugar || p.title.split(":")[0])}">
      <section class="pagehead pagehead--blog torn-bottom" style="background:linear-gradient(120deg,#1f3e64,#3c6aa3 55%,#5a90cf);">
        ${heroMedia}
        <div class="pagehead__inner container">
          <p class="article__meta article__meta--nav">
            <a href="/blog.html" data-back-link>&larr; Blog</a>
            ${nextPost ? `<a href="/blog/${nextPost.slug}.html" class="article__next" title="${esc(nextPost.title)}">Siguiente &rarr;</a>` : ""}
          </p>
          <h1>${esc(p.title)}</h1>
          ${tagsHtml}
          ${p.tags.includes("Descuentos") || !p.tags.length ? "" : dateLine(p)}
          ${placeChip(destino)}
        </div>
      </section>

      <section class="section">
        <div class="container">
${avisoPasado(p)}${guideBox(p)}          <div class="article__body${p.wide ? " article__body--wide" : ""}">
${withIg(p, withNearby(spreadActivities(p.html.includes("<!--faq-->") ? p.html : p.html + "<!--faq-->", p).replace("<!--guia-->", "").replace("<!--actividades-->", () => activitiesBox(p)).replace("<!--faq-->", () => (p.html.includes("<!--actividades-->") ? "" : activitiesBox(p)) + carBox(p) + eatBox(p) + faqBox(p)), p.relBox || nearbyBox(nearby, p)))}
          </div>
${authorBox()}${
  related.length
    ? `          <section class="related">
            <h2 class="related__title">Sigue explorando</h2>
${destino ? `            <p class="related__more"><a href="/destinos/${destino.slug}.html">Ver todo sobre ${esc(destino.nombre)} &rarr;</a></p>\n` : ""}            <div class="bloglist bloglist--related">
${related.map((r) => blogCard(r, { level: 3 })).join("\n")}
            </div>
          </section>
`
    : ""
}          <p class="article__back" style="margin-top:40px;"><a class="btn btn--ghost" href="/blog.html">Ver más artículos</a></p>
        </div>
      </section>
    </article>`;

  return shell({
    title: seoTitleOf(p),
    description: p.seoDescription || p.excerpt,
    canonical: p.url,
    image: coverAbs,
    ogType: "article",
    jsonld,
    body,
    noindex: p.noindex,
  });
}

/* ---------- índice del blog ---------- */
function renderIndex(posts, destinos = []) {
  // las de temporada que ya han pasado van al final y ocultas: solo sirven para sugerir otros planes de su zona
  const todas = [...posts.filter((p) => !p.pasado), ...posts.filter((p) => p.pasado)];
  posts = posts.filter((p) => !p.pasado);
  const cards = todas.map((p, i) => blogCard(p, { search: true, eager: i < 2 })).join("\n");

  const empty = `<p class="lead center" style="margin-inline:auto;">Todavía no hay artículos publicados. Vuelve pronto.</p>`;

  // dos desplegables que se combinan: Comunidad Autónoma y Tipo (Curiosidades,
  // Pueblos…), solo con las etiquetas que de verdad tienen posts.
  const allTags = [...new Set(posts.flatMap((p) => p.tags))];
  const typeTags = TAG_TYPES.filter((t) => allTags.includes(t));
  const regionTags = allTags.filter((t) => !TAG_TYPES.includes(t)).sort((a, b) => (REGION_LABEL[a] || a).localeCompare(REGION_LABEL[b] || b, "es"));
  // Sugerencias del buscador: comunidades, provincias/islas y el nombre corto de cada lugar
  const sugerencias = [...new Set([
    ...regionTags.map((t) => REGION_LABEL[t] || t),
    ...posts.map(provOf).filter(Boolean),
    ...posts.filter((p) => p.tags.length && !p.tags.includes("Descuentos")).map((p) => p.lugar || p.title.split(":")[0].trim()),
  ])].sort((a, b) => a.localeCompare(b, "es"));
  const filterBar = `        <div class="blogfilter">
          <div class="blogfilter__search">
            <input id="blog-search" type="search" placeholder="Buscar: Cuenca, snorkel, cascada…" aria-label="Buscar en el blog" autocomplete="off" list="blog-sugerencias" />
            <datalist id="blog-sugerencias">${sugerencias.map((s) => `<option value="${esc(s)}"></option>`).join("")}</datalist>
          </div>
          ${
            typeTags.length || regionTags.length
              ? `<div class="blogfilter__select">
            <label for="blog-region">Filtrar por</label>
            ${regionTags.length ? `<select id="blog-region" aria-label="Comunidad autónoma">
              <option value="">Todas las comunidades</option>
              ${regionTags.map((t) => `<option value="${esc(t)}">${esc(REGION_LABEL[t] || t)}</option>`).join("")}
            </select>
            <select id="blog-prov" aria-label="Provincia o isla" hidden><option value="">Toda la zona</option></select>` : ""}
            ${typeTags.length ? `<select id="blog-type" aria-label="Tipo de post">
              <option value="">Todos los tipos</option>
              ${typeTags.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("")}
            </select>` : ""}
          </div>`
              : ""
          }
          <p class="blogfilter__count" id="blog-count" aria-live="polite"></p>
        </div>\n`;

  const body = `    <section class="pagehead pagehead--bloghome pagehead--mapa">
      <div class="pagehead__inner">
        <div class="mapahead__card">
          <span class="eyebrow"><span class="eyebrow__emoji" aria-hidden="true">✍️</span><span>Blog</span></span>
          <h1>Cuaderno de <span class="accent">aventuras</span></h1>
          <p>Mis viajes, descubrimientos y recomendaciones para ayudarte a organizar tu próxima escapada.</p>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
${filterBar}${posts.length ? `        <div class="bloglist" id="bloglist">\n${cards}\n        </div>\n        <p class="lead center" id="blogfilter-empty" hidden style="margin-inline:auto;">Ningún post coincide con tu búsqueda todavía.</p>` : `        ${empty}`}
      </div>
    </section>
    <script>
      (function () {
        var reg = document.getElementById("blog-region");
        var prov = document.getElementById("blog-prov");
        var typ = document.getElementById("blog-type");
        var q = document.getElementById("blog-search");
        if (!reg && !typ && !q) return;
        var hoy = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
        var pasadas = [];
        var cards = Array.prototype.slice.call(document.querySelectorAll("#bloglist .blogcard")).filter(function (c) {
          var h = c.getAttribute("data-hasta");
          if (!h || h >= hoy) return true;
          c.hidden = true; pasadas.push(c); return false;
        });
        cards.forEach(function (c, i) { c._i = i; });
        var emptyMsg = document.getElementById("blogfilter-empty");
        var countEl = document.getElementById("blog-count");
        function norm(t) { return (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
        function tagsOf(c) { return (c.getAttribute("data-tags") || "").split("|"); }
        function has(c, v) { return !v || tagsOf(c).indexOf(v) !== -1; }
        // desactiva las opciones que no tendrían ningún post con lo elegido en el otro desplegable
        function counts(select, other) {
          if (!select) return;
          var ov = other ? other.value : "";
          Array.prototype.slice.call(select.options).forEach(function (o) {
            if (!o.value) return;
            if (!o.dataset.label) o.dataset.label = o.textContent;
            var n = cards.filter(function (c) { return has(c, ov) && has(c, o.value); }).length;
            o.textContent = o.dataset.label;
            o.disabled = n === 0 && select.value !== o.value;
          });
        }
        var TODO = { "Canarias": "Todas las islas", "Islas Baleares": "Todas las islas", "Aragón": "Todo Aragón", "País Vasco": "Todo el País Vasco" };
        function fillProv(keep) {
          if (!prov) return;
          var r = reg ? reg.value : "";
          var seen = {};
          cards.forEach(function (c) { var p = c.getAttribute("data-prov"); if (r && p && has(c, r)) seen[p] = (seen[p] || 0) + 1; });
          var names = Object.keys(seen).sort(function (a, b) { return a.localeCompare(b, "es"); });
          prov.innerHTML = "";
          var o0 = document.createElement("option"); o0.value = ""; o0.textContent = TODO[r] || ("Toda " + r); prov.appendChild(o0);
          names.forEach(function (n) { var o = document.createElement("option"); o.value = n; o.textContent = n; prov.appendChild(o); });
          prov.hidden = names.length < 2;
          if (keep && seen[keep]) prov.value = keep;
        }
        function apply(updateUrl) {
          var r = reg ? reg.value : "";
          var pv = prov && !prov.hidden ? prov.value : "";
          var t = typ ? typ.value : "";
          var terms = q ? norm(q.value).split(/\\s+/).filter(Boolean) : [];
          var visible = 0;
          cards.forEach(function (c) {
            var hay = c.getAttribute("data-search") || "";
            var show = has(c, r) && has(c, t) && (!pv || c.getAttribute("data-prov") === pv) && terms.every(function (x) { return hay.indexOf(x) !== -1; });
            c.hidden = !show;
            if (show) visible++;
          });
          // solo coincide algo que ya ha pasado (p. ej. una Navidad): se ofrecen los planes de su provincia
          var aviso = "";
          if (!visible && terms.length) {
            var ya = pasadas.filter(function (c) {
              var hay = c.getAttribute("data-search") || "";
              return c.getAttribute("data-prov") && has(c, r) && (!pv || c.getAttribute("data-prov") === pv) && terms.every(function (x) { return hay.indexOf(x) !== -1; });
            })[0];
            if (ya) {
              var zona = ya.getAttribute("data-prov");
              cards.forEach(function (c) { if (has(c, t) && c.getAttribute("data-prov") === zona) { c.hidden = false; visible++; } });
              if (visible) aviso = "Ahora no hay nada de «" + q.value.trim() + "». Aquí tienes otros planes en " + zona + ":";
            }
          }
          // si hay búsqueda o provincia/isla elegida, el «Qué ver en…» de ese destino va el primero
          var need = (q ? norm(q.value).trim() : "") || (pv ? norm(pv) : "");
          if (need) {
            var score = function (c) {
              var h = c.getAttribute("data-hub") || "";
              if (h) {
                if (h === need) return 100;
                if (h.indexOf(need) === 0 || need.indexOf(h) === 0) return 60;
                if (h.indexOf(need) !== -1) return 30;
              }
              return 0;
            };
            cards.slice().sort(function (a, b) { return score(b) - score(a) || a._i - b._i; })
              .forEach(function (c) { c.parentNode.appendChild(c); });
          } else {
            cards.slice().sort(function (a, b) { return a._i - b._i; }).forEach(function (c) { c.parentNode.appendChild(c); });
          }
          counts(reg, typ);
          counts(typ, reg);
          if (emptyMsg) emptyMsg.hidden = visible !== 0;
          if (countEl) countEl.textContent = aviso ? aviso : (r || t || pv || terms.length) ? visible + (visible === 1 ? " artículo" : " artículos") : "";
          if (updateUrl && window.history && history.replaceState) {
            var ps = new URLSearchParams();
            if (q && q.value.trim()) ps.set("q", q.value.trim());
            if (r) ps.set("comunidad", r);
            if (pv) ps.set("provincia", pv);
            if (t) ps.set("tipo", t);
            var qs = ps.toString();
            history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
          }
        }
        function pick(select, value) {
          if (!select || !value) return false;
          var ok = Array.prototype.slice.call(select.options).some(function (o) { return o.value === value; });
          if (ok) select.value = value;
          return ok;
        }
        var params = new URLSearchParams(location.search);
        // enlaces antiguos con una ciudad como comunidad (?comunidad=Madrid)
        var alias = ${JSON.stringify(Object.fromEntries(Object.entries(TAG_ALIAS).map(([k, v]) => [k, v[0]])))};
        ["comunidad", "tag"].forEach(function (k) { if (alias[params.get(k)]) params.set(k, alias[params.get(k)]); });
        pick(reg, params.get("comunidad"));
        pick(typ, params.get("tipo"));
        // enlaces antiguos con ?tag=: puede ser una comunidad o un tipo
        if (params.get("tag") && !pick(reg, params.get("tag"))) pick(typ, params.get("tag"));
        if (q && params.get("q")) q.value = params.get("q");
        fillProv(params.get("provincia"));
        if (reg) reg.addEventListener("change", function () { fillProv(""); apply(true); });
        if (prov) prov.addEventListener("change", function () { apply(true); });
        if (typ) typ.addEventListener("change", function () { apply(true); });
        if (q) q.addEventListener("input", function () { apply(true); });
        apply(false);
      })();
    </script>`;

  return shell({
    title: "Blog de viajes y rutas por España | Chenoaventuras",
    description:
      "Artículos de Chenoaventuras: rutas, consejos de viaje y rincones de España para preparar tu próxima escapada.",
    canonical: `${SITE}/blog.html`,
    mainClass: "fondo-acuarela",
    body,
  });
}

/* ---------- mapa interactivo ---------- */
const MAP_TYPES = ["Actividades", "Pueblos", "Spots", "Curiosidades"];
const MAP_COLORS = { Actividades: "#274c78", Pueblos: "#77854f", Spots: "#d9a406", Curiosidades: "#8a5a9e" };

function regionOf(p) {
  const r = p.tags.find((t) => !TAG_TYPES.includes(t));
  if (r) return r;
  return p.lat !== null && p.lat < 35.5 && p.lng > -10.5 ? "Marruecos" : "Otros destinos";
}

// Islas: en Canarias y Baleares la lista del mapa se agrupa por isla (en vez de por provincia).
const ISLAS = {
  Canarias: [
    ["La Graciosa", (la, ln) => la > 29.2 && ln < -13.47],
    ["Lanzarote", (la, ln) => la > 28.8 && ln > -14],
    ["Fuerteventura", (la, ln) => la > 28 && la < 28.8 && ln > -14.6 && ln < -13.7],
    ["Gran Canaria", (la, ln) => la > 27.7 && la < 28.2 && ln > -15.9 && ln < -15.3],
    ["Tenerife", (la, ln) => la > 27.95 && la < 28.62 && ln > -16.95 && ln < -16.05],
    ["La Gomera", (la, ln) => la > 27.95 && la < 28.25 && ln > -17.4 && ln < -17.05],
    ["La Palma", (la, ln) => la > 28.4 && ln < -17.6],
    ["El Hierro", (la, ln) => la < 27.9 && ln < -17.85],
  ],
  "Islas Baleares": [
    ["Mallorca", (la, ln) => la > 39.2 && la < 40 && ln > 2.2 && ln < 3.5],
    ["Menorca", (la, ln) => la > 39.75 && ln >= 3.7],
    ["Ibiza", (la, ln) => la > 38.82 && la < 39.15 && ln < 1.7],
    ["Formentera", (la, ln) => la <= 38.82 && ln < 1.7],
  ],
};
const ISLAS_ORDEN = { Canarias: ["Lanzarote", "La Graciosa", "Fuerteventura", "Gran Canaria", "Tenerife", "La Gomera", "La Palma", "El Hierro"], "Islas Baleares": ["Mallorca", "Menorca", "Ibiza", "Formentera"] };
const CIUDADES = [
  ["Barcelona", "Cataluña", "Barcelona"], ["Bilbao", "País Vasco", "Bizkaia"], ["Cádiz", "Andalucía", "Cádiz"],
  ["Córdoba", "Andalucía", "Córdoba"], ["Granada", "Andalucía", "Granada"], ["Madrid", "Comunidad de Madrid", "Madrid"],
  ["Málaga", "Andalucía", "Málaga"], ["Mallorca", "Islas Baleares", "Mallorca"], ["Salamanca", "Castilla y León", "Salamanca"],
  ["San Sebastián", "País Vasco", "Gipuzkoa"], ["Santiago de Compostela", "Galicia", "A Coruña"], ["Segovia", "Castilla y León", "Segovia"],
  ["Sevilla", "Andalucía", "Sevilla"], ["Tenerife", "Canarias", "Tenerife"], ["Toledo", "Castilla-La Mancha", "Toledo"],
  ["Valencia", "Comunidad Valenciana", "Valencia"], ["Zaragoza", "Aragón", "Zaragoza"],
];
const REGION_LABEL = { Canarias: "Islas Canarias" };
// Comunidades y ciudades autónomas de España (lo demás es un destino de fuera).
const ESPANA = new Set(["Andalucía", "Aragón", "Asturias", "Canarias", "Cantabria", "Castilla y León", "Castilla-La Mancha", "Cataluña", "Ceuta", "Comunidad de Madrid", "Comunidad Valenciana", "Extremadura", "Galicia", "Islas Baleares", "La Rioja", "Melilla", "Navarra", "País Vasco", "Región de Murcia"]);
function islaOf(region, la, ln) {
  const list = ISLAS[region];
  if (!list || la === null || ln === null) return "";
  const hit = list.find(([, f]) => f(la, ln));
  return hit ? hit[0] : "";
}

// Provincia de cada post: campo "provincia" del post o, si falta, content/provincias.json.
const PROVINCIAS = (() => {
  try {
    return JSON.parse(readFileSync(join(ROOT, "content", "provincias.json"), "utf8"));
  } catch {
    return {};
  }
})();

// Posición de un lugar en el mapa ilustrado (assets/data/mapa-espana.svg). La fórmula de la península
// y Marruecos va guardada en el propio SVG; Canarias está en un recuadro aparte, con su propia escala.
const MAPA_PROY = (() => {
  const svg = readFileSync(join(ROOT, "assets", "data", "mapa-espana.svg"), "utf8");
  const [px, py] = ["px", "py"].map((k) => svg.match(new RegExp(`data-${k}="([^"]+)"`))[1].split(",").map(Number));
  return (la, ln, region) => {
    if (region === "Canarias") return [592.7 + 46.4 * ln, 504 + (29.24 - la) * 53].map((v) => +v.toFixed(1));
    const f = [1, ln, la, ln * ln, la * la, ln * la];
    return [px, py].map((c) => +f.reduce((a, v, i) => a + v * c[i], 0).toFixed(1));
  };
})();

async function renderMap(posts, destinos = []) {
  const located = posts.filter((p) => !p.pasado && p.lat !== null && p.lng !== null && p.tags.length && !p.tags.includes("Descuentos"));
  const data = located.map((p) => ({
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    cover: thumbOf(p.cover),
    url: `/blog/${p.slug}.html`,
    type: p.tags.find((t) => MAP_TYPES.includes(t)) || "",
    region: regionOf(p),
    provincia: p.provincia || PROVINCIAS[p.slug] || "",
    prov: provOf(p), // provincia o isla, igual que en el filtro del blog
    destino: p.destino || "",
    destinoNombre: (destinos.find((d) => d.slug === p.destino) || {}).nombre || "",
    lat: p.lat,
    lng: p.lng,
    xy: MAPA_PROY(p.lat, p.lng, regionOf(p)),
    ...(p.hasta ? { hasta: p.hasta } : {}),
  }));
  const guias = (await listaGuias(posts)).map((g) => ({ k: g.key, t: g.title, r: g.region, p: g.provs }));
  const jsonSafe = (o) => JSON.stringify(o).replace(/</g, "\\u003c");
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  const regions = [...new Set(data.map((d) => d.region))].sort((a, b) => (REGION_LABEL[a] || a).localeCompare(REGION_LABEL[b] || b, "es"));
  const zonas = regions.filter((r) => r !== "Otros destinos"); // los posts de toda España no tienen un punto en el mapa
  const types = MAP_TYPES.filter((t) => data.some((d) => d.type === t));

  // Lista visual: una tarjeta por comunidad con su bandera y puntos con el nombre corto del lugar.
  const regionSlug = (r) => norm(r).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const shortTitle = (t) => {
    const i = t.indexOf(":");
    return (i > 8 ? t.slice(0, i) : t).trim();
  };
  const flagOf = (r) => {
    const f = `/assets/img/flags/${regionSlug(r)}.webp`;
    return existsSync(join(ROOT, f.slice(1))) ? f : "";
  };
  const byRegion = regions
    .map((r) => {
      const items = data.filter((d) => d.region === r).sort((a, b) => a.title.localeCompare(b.title, "es"));
      const li = (d) => `<li${d.hasta ? ` data-hasta="${d.hasta}"` : ""}><a href="${d.url}" title="${esc(d.title)}">${esc(shortTitle(d.title))}</a></li>`;
      const list = (arr) => `<ul class="regioncard__list">${arr.map(li).join("")}</ul>`;
      if (ISLAS[r]) {
        // islas en orden geográfico y el post «Qué ver en…» de cada isla el primero
        for (const d of items) d.provincia = islaOf(r, d.lat, d.lng) || d.provincia;
        items.sort((a, b) => /^qué ver en/i.test(b.title) - /^qué ver en/i.test(a.title) || a.title.localeCompare(b.title, "es"));
      }
      const order = ISLAS_ORDEN[r] || null;
      const provs = [...new Set(items.map((d) => d.provincia).filter(Boolean))].sort((a, b) =>
        order ? order.indexOf(a) - order.indexOf(b) : a.localeCompare(b, "es"));
      let body;
      if (provs.length > 1) {
        const groups = provs.map((pv) => ({ name: pv, items: items.filter((d) => d.provincia === pv) }));
        const sin = items.filter((d) => !d.provincia);
        if (sin.length) groups.push({ name: "Otros lugares", items: sin });
        body = groups
          .map((g) => `<section class="provblock${g.items.length > 8 ? " provblock--long" : ""}"><h4>${esc(g.name)}</h4>${list(g.items)}</section>`)
          .join("");
      } else {
        body = `<section class="provblock provblock--single">${list(items)}</section>`;
      }
      const flag = flagOf(r);
      return `          <article class="regionband">
            <header class="regioncard__head">${flag ? `<img src="${flag}" alt="" width="34" height="23" loading="lazy" decoding="async" />` : ""}<h3>${esc(REGION_LABEL[r] || r)}</h3></header>
            <div class="regionband__body">${body}</div>
          </article>`;
    })
    .join("\n");

  const body = `    <section class="pagehead pagehead--bloghome pagehead--mapa">
      <div class="pagehead__inner">
        <div class="mapahead__card">
          <h1>Mapa de <span class="accent">aventuras</span></h1>
          <p>Todos los lugares de los que te he hablado, en un solo mapa.<span class="mapahead__l2">Elige una zona y te enseño los planes que hay.</span></p>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <!-- El mapa va dentro de una «tableta» sujeta por dos manos -->
        <div class="tablet-scene">
        <div class="tablet">
        <div class="mapbar">
          <div class="mapbar__chips" role="group" aria-label="Filtrar por tipo">
            <button type="button" class="mapchip is-active" data-map-type="">Todos</button>
${types.map((t) => `            <button type="button" class="mapchip" data-map-type="${esc(t)}"><i style="background:${MAP_COLORS[t]}"></i>${esc(t)}</button>`).join("\n")}
          </div>
          <div class="mapbar__right">
            <label for="map-region" class="sr-only">Comunidad o zona</label>
            <select id="map-region" aria-label="Comunidad o zona">
              <option value="">Todas las zonas</option>
              <optgroup label="Ciudades y destinos">
${CIUDADES.filter(([, c, pv]) => data.some((d) => d.region === c && d.prov === pv)).map(([l, c, pv]) => `                <option value="${esc(c)}" data-prov="${esc(pv)}" data-ciudad>${esc(l)}</option>`).join("\n")}
              </optgroup>
              <optgroup label="Comunidades">
${zonas.map((r) => `                <option value="${esc(r)}">${esc(REGION_LABEL[r] || r)}</option>`).join("\n")}
              </optgroup>
            </select>
            <label for="map-prov" class="sr-only">Provincia o isla</label>
            <select id="map-prov" aria-label="Provincia o isla" disabled><option value="">Provincia o isla</option></select>
            <span class="mapbar__count sr-only" id="map-count" aria-live="polite"></span>
          </div>
        </div>
        <p class="mapnotice" id="map-notice" hidden></p>
        <div class="mapaview">
          <div id="mapa" class="mapa" role="region" aria-label="Mapa interactivo de aventuras"></div>
          <div class="mapapanel" id="mapa-panel" aria-label="Planes de la zona"></div>
        </div>
        </div>
        <!-- Las manos van encima, con el pulgar sobre el marco de la tableta -->
        <img class="tablet__mano tablet__mano--izq" src="/assets/img/mapa/mano-izq.webp" alt="" aria-hidden="true" width="350" height="700" />
        <img class="tablet__mano tablet__mano--der" src="/assets/img/mapa/mano-der.webp" alt="" aria-hidden="true" width="352" height="700" />
        </div>
        <noscript><p class="lead">El mapa necesita JavaScript. Mientras tanto, aquí tienes todos los lugares en la lista de abajo.</p></noscript>
        <script type="application/json" id="mapa-data">${json}</script>
        <script type="application/json" id="mapa-extra">${jsonSafe({ guias, flags: Object.fromEntries(zonas.map((z) => [z, flagOf(z)])), labels: REGION_LABEL })}</script>

        <div class="mapbottom">
        <div class="mapguias">
          <a class="btn" href="/guias.html"><span aria-hidden="true">📲</span> Guías gratis</a>
        </div>

        <div class="maplist">
          <h2>Todos los lugares</h2>
          <div class="regiongrid">
${byRegion}
          </div>
        </div>
        </div>
      </div>
    </section>
    <script src="/assets/js/mapa.js?v=20270102c"></script>`;

  return shell({
    title: "Mapa de aventuras por España y Marruecos | Chenoaventuras",
    description:
      "Mapa interactivo con todos los lugares de Chenoaventuras: pueblos, cascadas, actividades de aventura y curiosidades por España y Marruecos.",
    canonical: `${SITE}/mapa.html`,
    jsonld: JSON.stringify(
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Mapa de aventuras",
        url: `${SITE}/mapa.html`,
        inLanguage: "es",
        mainEntity: {
          "@type": "ItemList",
          itemListElement: data.map((d, i) => ({ "@type": "ListItem", position: i + 1, url: SITE + d.url, name: d.title })),
        },
      },
      null,
      2
    ),
    current: "mapa",
    body,
  });
}

/* ---------- página de guías gratis ---------- */
// Guías hechas a mano (no salen de scripts/guias/zonas.py): clave del formulario, título y comunidad.
// "provs": provincias o islas que cubre (para enlazarlas desde el mapa).
const GUIAS_MANUALES = [
  { key: "guia-cuenca", title: "Guía de Cuenca (la ciudad)", region: "Castilla-La Mancha", provs: ["Cuenca"] },
  { key: "guia-cantabria", title: "Guía Cantabria", region: "Cantabria", provs: ["Cantabria"] },
  { key: "pirineo-aragones-que-ver", title: "Guía del Pirineo Aragonés", region: "Aragón", provs: ["Huesca"] },
  { key: "guia-monte-igueldo", title: "Guía del Monte Igueldo", region: "País Vasco", provs: ["Gipuzkoa"] },
];

async function listaGuias(posts) {
  const { ZONE_GUIDES } = await import(pathToFileURL(join(ROOT, "api", "_guias-zonas.mjs")).href);
  const postBySlug = Object.fromEntries(posts.map((p) => [p.slug, p]));
  // una guía por PDF; su comunidad es la más frecuente entre los posts que incluye
  const byFile = new Map();
  for (const [slug, g] of Object.entries(ZONE_GUIDES)) {
    const e = byFile.get(g.file) || { key: slug, title: g.title, regions: {}, provs: {}, n: 0, vivos: 0 };
    if (!postBySlug[slug]?.pasado) e.vivos++; // la guía de un evento que ya pasó no se ofrece
    const r = postBySlug[slug] && regionOf(postBySlug[slug]);
    const pv = postBySlug[slug] && provOf(postBySlug[slug]);
    if (pv) { e.provs[pv] = (e.provs[pv] || 0) + 1; e.n++; }
    if (r) e.regions[r] = (e.regions[r] || 0) + 1;
    byFile.set(g.file, e);
  }
  const guides = [...byFile.values()].filter((e) => e.vivos).map((e) => ({
    key: e.key,
    title: e.title,
    region: Object.entries(e.regions).sort((a, b) => b[1] - a[1])[0]?.[0] || "Otros destinos",
    provs: Object.entries(e.provs).filter(([, n]) => n / e.n >= 0.2).sort((a, b) => b[1] - a[1]).map(([pv]) => pv),
  }));
  return [...guides, ...GUIAS_MANUALES];
}

async function renderGuias(posts) {
  const guides = await listaGuias(posts);

  const regionSlug = (r) => norm(r).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const flagOf = (r) => {
    const f = `/assets/img/flags/${regionSlug(r)}.webp`;
    return existsSync(join(ROOT, f.slice(1))) ? f : "";
  };
  const regions = [...new Set(guides.map((g) => g.region))].sort((a, b) => {
    const ea = ESPANA.has(a), eb = ESPANA.has(b);
    if (ea !== eb) return ea ? -1 : 1;
    return (REGION_LABEL[a] || a).localeCompare(REGION_LABEL[b] || b, "es");
  });
  const item = (g) => `<li class="guideitem" id="guia-${esc(g.key)}">
              <div class="guideitem__row"><span class="guideitem__name">${esc(g.title)}</span><button type="button" class="btn guideitem__btn" data-guide-open aria-expanded="false">¡La quiero!</button></div>
              <div class="guideitem__panel" data-guide-box hidden>
                <form class="guideform" data-guide-source="${esc(g.key)}">
                  <input type="email" placeholder="Tu email" required aria-label="Tu email" autocomplete="email" />
                  <button class="btn" type="submit">Enviármela</button>
                </form>
                <p class="guidebox__legal">Al apuntarte aceptas recibir mi newsletter. Puedes darte de baja cuando quieras. <a href="/politica-privacidad.html">Política de privacidad</a>.</p>
                <p class="guidebox__msg" data-guide-msg hidden></p>
              </div>
            </li>`;
  const bands = regions
    .map((r) => {
      const items = guides.filter((g) => g.region === r).sort((a, b) => a.title.localeCompare(b.title, "es"));
      const flag = flagOf(r);
      return `        <article class="regionband" id="${regionSlug(r)}">
          <header class="regioncard__head">${flag ? `<img src="${flag}" alt="" width="34" height="23" loading="lazy" decoding="async" />` : ""}<h2>${esc(REGION_LABEL[r] || r)}</h2><span class="regioncard__count">${items.length}</span></header>
          <ul class="guidelist">
            ${items.map(item).join("\n            ")}
          </ul>
        </article>`;
    })
    .join("\n");
  const chips = regions.map((r) => `<a class="mapchip" href="#${regionSlug(r)}">${esc(REGION_LABEL[r] || r)}</a>`).join("\n          ");

  const body = `    <section class="pagehead pagehead--bloghome torn-bottom" style="background:linear-gradient(120deg,#1f3e64,#3c6aa3 55%,#5a90cf);">
      <div class="pagehead__inner container">
        <span class="eyebrow" style="color:var(--gold-soft)"><span class="eyebrow__emoji" aria-hidden="true">📘</span><span>Guías gratis</span></span>
        <h1>Guías de viaje en PDF</h1>
        <p>Una guía por provincia o isla con todos los lugares de los que te he hablado, para llevarla en el móvil. Elige la tuya y te la mando al correo.</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <nav class="guiasnav" aria-label="Ir a una comunidad">
          ${chips}
        </nav>
        <label class="sr-only" for="guias-zona">Elegir zona</label>
        <select class="guiasselect" id="guias-zona" data-guias-zona>
          <option value="">Elegir zona…</option>
${regions.map((r) => `          <option value="${regionSlug(r)}">${esc(REGION_LABEL[r] || r)}</option>`).join("\n")}
        </select>
        <div class="regiongrid guiasgrid">
${bands}
        </div>
      </div>
    </section>`;

  return shell({
    title: "Guías de viaje gratis en PDF por provincias | Chenoaventuras",
    description: "Descarga gratis mis guías de viaje en PDF, una por provincia o isla de España: qué ver, cómo llegar y dónde comer. Te las envío al correo.",
    canonical: `${SITE}/guias.html`,
    current: "guias",
    body,
  });
}

/* ---------- página de destino ---------- */
function renderDestino(d) {
  const cards = d.posts.map((p) => blogCard(p, { level: 3 })).join("\n");
  const jsonld = JSON.stringify(
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          name: d.title,
          description: d.description,
          url: d.url,
          inLanguage: "es",
          ...(d.lat !== null && d.lng !== null
            ? {
                about: {
                  "@type": "Place",
                  name: d.nombre,
                  geo: { "@type": "GeoCoordinates", latitude: d.lat, longitude: d.lng },
                  address: { "@type": "PostalAddress", addressCountry: d.lat < 35.5 && d.lng > -10.5 ? "MA" : "ES" },
                },
              }
            : {}),
          mainEntity: {
            "@type": "ItemList",
            itemListElement: d.posts.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: p.url, name: p.title })),
          },
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Inicio", item: SITE + "/index.html" },
            { "@type": "ListItem", position: 2, name: "Blog", item: SITE + "/blog.html" },
            { "@type": "ListItem", position: 3, name: d.nombre, item: d.url },
          ],
        },
      ],
    },
    null,
    2
  );
  const body = `    <section class="pagehead pagehead--bloghome torn-bottom" style="background:linear-gradient(120deg,#1f3e64,#3c6aa3 55%,#5a90cf);">
      <div class="pagehead__inner container">
        <span class="eyebrow" style="color:var(--gold-soft)"><span class="eyebrow__emoji" aria-hidden="true">📍</span><span>Destino</span></span>
        <h1>${esc(d.title)}</h1>
        <p>${esc(d.description)}</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="article__body">
${d.html}
        </div>
        <h2 class="related__title" style="margin-top:36px;">Artículos sobre ${esc(d.nombre)}</h2>
        <div class="bloglist bloglist--related">
${cards}
        </div>
        <p class="article__back" style="margin-top:36px;display:flex;gap:12px;flex-wrap:wrap;">
          <a class="btn" href="/mapa.html?destino=${d.slug}">Ver en el mapa</a>
          <a class="btn btn--ghost" href="/blog.html">Todos los artículos</a>
        </p>
      </div>
    </section>`;
  return shell({
    title: d.title.length + 16 <= 62 ? `${d.title} | Chenoaventuras` : d.title,
    description: d.description,
    canonical: d.url,
    image: d.cover ? (d.cover.startsWith("http") ? d.cover : SITE + d.cover) : "",
    jsonld,
    body,
  });
}

/* ---------- llms.txt (para que los asistentes de IA entiendan y citen la web) ---------- */
function renderLlms(posts) {
  const vis = posts.filter((p) => !p.noindex);
  const grupos = new Map();
  for (const p of vis) {
    const k = REGION_LABEL[regionOf(p)] || regionOf(p) || "Otros";
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(p);
  }
  const clean = (t) => String(t || "").replace(/\s+/g, " ").trim();
  const out = [
    "# Chenoaventuras",
    "",
    "> Guías de viajes por España hechas por Cheno (Chenoaventuras): qué ver, rutas, pueblos, naturaleza, curiosidades, planes de Navidad y actividades reservables. Datos revisados con fuentes oficiales; cada post indica la fecha de actualización.",
    "",
    "Web: " + SITE + "/ · Instagram: @chenoaventuras · Idioma: español",
    "",
    "## Páginas principales",
    "",
    `- [Blog con todos los posts](${SITE}/blog.html)`,
    `- [Mapa de lugares](${SITE}/mapa.html)`,
    `- [Guías PDF gratuitas por provincia](${SITE}/guias.html)`,
    `- [Navidad en España 2026](${SITE}/blog/navidad-en-espana-2026.html): programas oficiales por ciudades`,
    `- [Cabalgata de Reyes 2027 por ciudades](${SITE}/blog/cabalgata-de-reyes-2027.html)`,
    `- [Pueblo de Navidad Ferrero Rocher 2026](${SITE}/blog/pueblo-navidad-ferrero-rocher-2026.html)`,
    "",
  ];
  for (const [k, ps] of [...grupos].sort((a, b) => a[0].localeCompare(b[0], "es"))) {
    out.push(`## ${k}`, "");
    for (const p of ps.sort((a, b) => a.title.localeCompare(b.title, "es"))) {
      out.push(`- [${clean(p.title)}](${p.url}): ${clean(p.excerpt).slice(0, 200)}`);
    }
    out.push("");
  }
  return out.join("\n");
}

/* ---------- sitemap ---------- */
function renderSitemap(posts, destinos = []) {
  // Solo se pone lastmod donde es verdad: el blog y el mapa cambian cuando
  // cambia el último post. En el resto no se pone (poner "hoy" en cada
  // despliegue hace que Google deje de fiarse de las fechas del sitemap).
  const latest = posts.reduce((m, p) => (p.updated > m ? p.updated : m), new Date(0)).toISOString().slice(0, 10);
  const fixed = [
    ["/", "1.0", "weekly", null],
    ["/blog.html", "0.8", "weekly", latest],
    ["/mapa.html", "0.8", "weekly", latest],
    ["/guias.html", "0.7", "weekly", latest],
    ["/servicios.html", "0.7", "monthly", null],
    ["/equipo.html", "0.6", "monthly", null],
    ["/contacto.html", "0.6", "monthly", null],
    ["/politica-privacidad.html", "0.3", "yearly", null],
  ];
  const rows = [
    ...fixed.map(
      ([loc, pr, cf, lm]) =>
        `  <url><loc>${SITE}${loc}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ""}<changefreq>${cf}</changefreq><priority>${pr}</priority></url>`
    ),
    ...destinos.map((d) => {
      const lm = d.posts.reduce((m, p) => (p.updated > m ? p.updated : m), new Date(0)).toISOString().slice(0, 10);
      return `  <url><loc>${d.url}</loc><lastmod>${lm}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`;
    }),
    ...posts.filter((p) => !p.noindex).map(
      (p) =>
        `  <url><loc>${p.url}</loc><lastmod>${p.updated.toISOString().slice(0, 10)}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`
    ),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</urlset>\n`;
}

/* ---------- build ---------- */
const posts = readPosts();
// Posts fuera de España sin etiqueta de zona (p. ej. Marruecos): se les pone su país
// para que salgan en los filtros del blog y en el buscador de escapadas.
for (const p of posts) {
  if (p.lat === null || p.tags.includes("Descuentos") || p.tags.some((t) => !TAG_TYPES.includes(t))) continue;
  const r = regionOf(p);
  if (r === "Marruecos") p.tags.push(r);
}
// Toda etiqueta que no sea un tipo tiene que ser una comunidad (o Marruecos). Si alguien pone una
// ciudad («Barcelona», «Madrid»), el buscador de la portada la saca como zona suelta con un solo plan.
for (const p of posts) {
  const raras = p.tags.filter((t) => !TAG_TYPES.includes(t) && !ESPANA.has(t) && t !== "Marruecos");
  if (raras.length) {
    console.warn(`[blog] AVISO ${p.slug}: etiqueta de zona no válida (${raras.join(", ")}). Usa la comunidad y pon la ciudad en «provincia».`);
    p.tags = p.tags.filter((t) => !raras.includes(t));
  }
}
const destinos = readDestinos(posts);
const destinoOf = (p) => destinos.find((d) => d.slug === p.destino) || null;

// mismo orden que el desplegable de filtro (tipo, luego comunidad autónoma
// alfabético) para que la asignación de colores sea estable entre builds.
const allTagsUsed = [...new Set(posts.flatMap((p) => p.tags))];
const orderedTags = [
  ...TAG_TYPES.filter((t) => allTagsUsed.includes(t)),
  ...allTagsUsed.filter((t) => !TAG_TYPES.includes(t)).sort((a, b) => a.localeCompare(b, "es")),
];
const tagColorMap = buildTagColorMap(orderedTags);

rmSync(OUT_DIR, { recursive: true, force: true });
mkdirSync(OUT_DIR, { recursive: true });
const linkMap = loadLinkMap(posts);
const slugsPublicados = new Set(posts.map((p) => p.slug));
const piesFotos = JSON.parse(readFileSync(join(ROOT, "content", "fotos-enlaces.json"), "utf8"));
for (let i = 0; i < posts.length; i++) {
  const p = posts[i];
  p.html = enlazarFotos(p.html, p.slug, slugsPublicados, piesFotos);
  p.html = autoLink(p.html, p.slug, linkMap);
  const nextPost = posts.slice(i + 1).find((q) => !q.pasado) || null;
  p.relBox = p.relacionados.length ? relacionadosBox(p.relacionados, posts) : "";
  const fijos = Boolean(p.relBox); // si todos los relacionados ya han pasado, salen los planes cercanos
  const nearby = fijos ? [] : nearbyPosts(p, posts);
  writeFileSync(join(OUT_DIR, `${p.slug}.html`), renderPost(p, tagColorMap, nextPost, fijos ? [] : relatedPosts(p, posts, 3, nearby.map((x) => x.q.slug)), destinoOf(p), nearby));
}
rmSync(DEST_DIR, { recursive: true, force: true });
mkdirSync(DEST_DIR, { recursive: true });
for (const d of destinos) writeFileSync(join(DEST_DIR, `${d.slug}.html`), renderDestino(d));
writeFileSync(join(ROOT, "blog.html"), renderIndex(posts, destinos));
// Portada: buscador «¿Organizamos tu siguiente escapada?» (comunidades y tipos con nº de posts).
mkdirSync(join(ROOT, "assets", "data"), { recursive: true });
{
  const visibles = posts.filter((p) => p.tags.length && !p.tags.includes("Descuentos"));
  const actuales = visibles.filter((p) => !p.pasado);
  const count = (tag) => actuales.filter((p) => p.tags.includes(tag)).length;
  const zonas = [...new Set(actuales.flatMap((p) => p.tags).filter((t) => !TAG_TYPES.includes(t)))]
    .map((t) => {
      const ps = actuales.filter((p) => p.tags.includes(t));
      const provs = [...new Set(ps.map(provOf).filter(Boolean))]
        .map((v) => ({ v, n: ps.filter((p) => provOf(p) === v).length }))
        .sort((a, b) => (ISLAS_ORDEN[t] ? ISLAS_ORDEN[t].indexOf(a.v) - ISLAS_ORDEN[t].indexOf(b.v) : a.v.localeCompare(b.v, "es")));
      const fuera = !ESPANA.has(t) && ps.filter((p) => p.lat !== null);
      const ext = fuera && fuera.length ? { lat: +(fuera.reduce((a, p) => a + p.lat, 0) / fuera.length).toFixed(3), lng: +(fuera.reduce((a, p) => a + p.lng, 0) / fuera.length).toFixed(3) } : undefined;
      return { v: t, l: REGION_LABEL[t] || t, n: ps.length, provs: ext ? [] : provs, ext };
    })
    .sort((a, b) => a.l.localeCompare(b.l, "es"));
  // Accesos directos del buscador: eliges la ciudad y se rellenan solas la comunidad y la provincia o isla.
  const ciudades = CIUDADES.filter(([, c, p]) => zonas.some((z) => z.v === c && z.provs.some((x) => x.v === p)))
    .map(([l, c, p]) => ({ l, c, p })).sort((a, b) => a.l.localeCompare(b.l, "es"));
  const tipos = TAG_TYPES.filter((t) => t !== "Descuentos").map((t) => ({ v: t, n: count(t) })).filter((x) => x.n);
  writeFileSync(join(ROOT, "assets", "data", "zonas.json"), JSON.stringify({ zonas, ciudades, tipos, total: actuales.length }));
  // Cobertura por provincia/isla (la usa scripts/zona-del-dia.mjs para los posts diarios automáticos).
  const cobertura = {};
  for (const p of visibles) {
    const k = provOf(p);
    if (!k) continue;
    (cobertura[k] ||= { comunidad: regionOf(p), posts: [] }).posts.push({ slug: p.slug, title: p.title, lugar: p.lugar || "", guia: p.guia || "" });
  }
  writeFileSync(join(ROOT, "assets", "data", "cobertura.json"), JSON.stringify(cobertura, null, 1));
}
writeFileSync(join(ROOT, "mapa.html"), await renderMap(posts, destinos));
writeFileSync(join(ROOT, "guias.html"), await renderGuias(posts));
{
  // Post -> guía PDF que manda el formulario (api/subscribe.mjs): la misma que anuncia el post en su campo "guia".
  const { ZONE_GUIDES } = await import(pathToFileURL(join(ROOT, "api", "_guias-zonas.mjs")).href);
  const titulos = Object.fromEntries(Object.values(ZONE_GUIDES).map((g) => [g.file, g.title]));
  const mapa = {};
  for (const p of [...posts].sort((a, b) => (a.slug < b.slug ? -1 : 1))) {
    if (!p.guia) continue;
    if (!existsSync(join(ROOT, p.guia.slice(1)))) { console.warn(`[blog] AVISO: ${p.slug} ofrece una guía que no existe: ${p.guia}`); continue; }
    mapa[p.slug] = { title: titulos[p.guia] || p.guiaTitulo.replace(/ en PDF$/, "") || "Guía Chenoaventuras", file: p.guia };
  }
  const filas = Object.entries(mapa).map(([s, g]) => `  ${JSON.stringify(s)}: ${JSON.stringify(g)}`).join(",\n");
  writeFileSync(join(ROOT, "api", "_guias-posts.mjs"), `// Generado por scripts/build-blog.mjs a partir del campo "guia" de cada post. No editar a mano.\nexport const POST_GUIDES = {\n${filas}\n};\n`);
}
writeFileSync(join(ROOT, "sitemap.xml"), renderSitemap(posts, destinos));
writeFileSync(join(ROOT, "llms.txt"), renderLlms(posts));

/* ---------- minijuego ----------
   /minijuego usa la misma página que el 404, pero con su propio título, descripción e imagen
   para que al compartir el enlace (WhatsApp, redes) no salga "Página no encontrada". */
{
  const game = readFileSync(join(ROOT, "404.html"), "utf8");
  const GT = "Minijuego: Viaje por España · Chenoaventuras";
  const GD = "Ayuda a Cheno a recorrer España en este minijuego de plataformas: consigue los 14 sellos de su pasaporte y entra en el TOP 5.";
  const IMG = "https://www.chenoaventuras.com/assets/img/og-minijuego.jpg";
  const head = `<title>${GT}</title>
  <meta name="description" content="${GD}" />
  <link rel="canonical" href="https://www.chenoaventuras.com/minijuego" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Chenoaventuras" />
  <meta property="og:url" content="https://www.chenoaventuras.com/minijuego" />
  <meta property="og:title" content="${GT}" />
  <meta property="og:description" content="${GD}" />
  <meta property="og:image" content="${IMG}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${GT}" />
  <meta name="twitter:description" content="${GD}" />
  <meta name="twitter:image" content="${IMG}" />`;
  const out = game
    .replace(/<title>[\s\S]*?<\/title>\s*<meta name="description"[^>]*>\s*<meta name="robots"[^>]*>/, head)
    .replace("(404(?:\\.html)?|minijuego)", "(404(?:\\.html)?|minijuego(?:\\.html)?)");
  if (out === game || !out.includes("og:image")) throw new Error("minijuego.html: no se pudo adaptar la cabecera de 404.html");
  writeFileSync(join(ROOT, "minijuego.html"), out);
}

console.log(`Blog compilado: ${posts.length} artículo(s), ${destinos.length} destino(s).`);
for (const p of posts) console.log(`  /blog/${p.slug}.html  ·  ${p.title}`);
