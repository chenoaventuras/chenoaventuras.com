/**
 * Versión en inglés (piloto). Lee content/en/*.md y genera:
 *   - /en/blog/<slug>.html   (cada guía en inglés)
 *   - /en/index.html         (lista de guías en inglés)
 * Además, en la versión española de cada guía (blog/<es>.html, que ya ha
 * generado build-blog.mjs) añade las etiquetas hreflang y un enlace
 * «Read this guide in English», y mete las URL en inglés en sitemap.xml.
 *
 * Frontmatter de content/en/*.md:
 *   title, seoTitle, seoDescription, excerpt, es (slug del post en español),
 *   date, cover, coverPosition, lugar, lat, lng, actividadesTitulo,
 *   actividades [{t,u}], faqTitulo, faq [{q,a}]
 * Se ejecuta después de build-blog.mjs (npm run build).
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { marked } from "marked";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://www.chenoaventuras.com";
const SRC = join(ROOT, "content", "en");
const OUT = join(ROOT, "en");
const OG_DEFAULT = SITE + "/assets/img/og-portada.jpg";

const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const plain = (s) => String(s ?? "").replace(/<[^>]+>/g, "").replace(/\*\*/g, "");

function cut(t, max = 160) {
  const txt = String(t || "").replace(/\s+/g, " ").trim();
  if (txt.length <= max) return txt;
  const c = txt.slice(0, max - 1);
  const sp = c.lastIndexOf(" ");
  return c.slice(0, sp > 0 ? sp : max - 1).replace(/[,;:\s]+$/, "") + "…";
}

const AFF = {
  civitatis: { name: "Civitatis", params: "aid=110968" },
  getyourguide: { name: "GetYourGuide", params: "partner_id=PEUGCO9&utm_medium=online_publisher" },
};
function affLink(u) {
  const key = /civitatis\.com/.test(u) ? "civitatis" : /getyourguide\./.test(u) ? "getyourguide" : null;
  if (!key) return { href: u, plat: "" };
  return { href: `${u.split("?")[0]}?${AFF[key].params}`, plat: AFF[key].name };
}

const NAV = `
  <header class="site-header site-header--solid">
    <nav class="nav container" data-nav>
      <a class="brand" href="/en/"><span class="brand__name">Cheno</span><span class="brand__tag">Aventuras</span></a>
      <button class="nav__toggle" type="button" data-nav-toggle aria-label="Open menu" aria-expanded="false"><span></span></button>
      <ul class="nav__links">
        <li><a href="/en/"{{CUR}}>Guides in English</a></li>
        <li><a href="/blog.html" hreflang="es" lang="es">Blog (Español)</a></li>
        <li class="nav__maplink"><a href="/mapa.html" hreflang="es">Map</a></li>
        <li><a href="/contacto.html" hreflang="es">Contact</a></li>
        <li class="nav__social">
          <a href="https://www.instagram.com/chenoaventuras/" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></a>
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
          <p>Chenoaventuras — places for adventurous people in Spain: routes, hidden spots, activities and travel curiosities.</p>
        </div>
        <div><p class="footer-title">Explore</p><ul class="footer-links"><li><a href="/en/">Guides in English</a></li><li><a href="/blog.html" hreflang="es">Blog (Español)</a></li><li><a href="https://www.instagram.com/chenoaventuras/" target="_blank" rel="noopener">Instagram</a></li></ul></div>
        <div><p class="footer-title">Cheno</p><ul class="footer-links"><li><a href="/contacto.html" hreflang="es">About me and contact</a></li><li><a href="/politica-cookies.html" hreflang="es">Cookie policy</a></li><li><a href="/politica-privacidad.html" hreflang="es">Privacy policy</a></li></ul></div>
      </div>
      <div class="footer-bottom"><span>© <span data-year>${new Date().getFullYear()}</span> Chenoaventuras. All rights reserved.</span><span>chenoaventuras.com</span></div>
    </div>
  </footer>
  <script src="/assets/js/main.js?v=20261215b"></script>
  <script defer src="/_vercel/insights/script.js"></script>`;

function shell({ title, description, canonical, alternateEs, image, ogType = "website", jsonld = "", body, current = false }) {
  const img = image || OG_DEFAULT;
  const d = esc(cut(description));
  const alt = alternateEs
    ? `\n  <link rel="alternate" hreflang="en" href="${esc(canonical)}" />\n  <link rel="alternate" hreflang="es" href="${esc(alternateEs)}" />\n  <link rel="alternate" hreflang="x-default" href="${esc(alternateEs)}" />`
    : "";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${d}" />
  <link rel="preload" href="/assets/fonts/poppins-400.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="canonical" href="${esc(canonical)}" />${alt}
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <meta name="theme-color" content="#274c78" />
  <link rel="icon" href="/favicon.ico" sizes="32x32" />
  <link rel="icon" type="image/png" sizes="192x192" href="/assets/img/favicon-192.png" />
  <link rel="apple-touch-icon" href="/assets/img/favicon-180.png" />
  <meta property="og:type" content="${ogType}" />
  <meta property="og:site_name" content="Chenoaventuras" />
  <meta property="og:locale" content="en_GB" />
  <meta property="og:locale:alternate" content="es_ES" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${d}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:image" content="${esc(img)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="stylesheet" href="/assets/css/styles.css?v=20270102a" />
  <script>document.documentElement.classList.add("js");</script>${jsonld ? `\n  <script type="application/ld+json">\n${jsonld}\n  </script>` : ""}
</head>
<body>
${NAV.replace("{{CUR}}", current ? ' aria-current="page"' : "")}

  <main>
${body}
  </main>
${FOOTER}
</body>
</html>
`;
}

function activitiesBox(p) {
  if (!p.actividades.length) return "";
  const items = p.actividades.map((a) => ({ ...a, ...affLink(a.u) }));
  const hasGyg = items.some((a) => a.plat === "GetYourGuide");
  return `
<div class="guide__head" id="activities"><span class="eyebrow"><span class="eyebrow__emoji" aria-hidden="true">🎟️</span><span>Book ahead</span></span><h2>${esc(p.actividadesTitulo || "Recommended activities")}</h2></div>
<ul class="actbox">${items
    .map(
      (a) => `<li><a href="${esc(a.href)}" target="_blank" rel="sponsored noopener"><span class="actbox__plat actbox__plat--${a.plat === "Civitatis" ? "civ" : "gyg"}">${esc(a.plat)}</span><span class="actbox__name">${esc(a.t)}</span><span class="actbox__go" aria-hidden="true">See &rarr;</span></a></li>`
    )
    .join("")}</ul>
${hasGyg ? `<p class="actbox__code">🎟️ On GetYourGuide, use the code <strong>CHENOAVENTURAS5</strong> for a 5% discount.</p>\n` : ""}<p class="actbox__aviso">Some of these are affiliate links: if you book through them I get a small commission, at no extra cost to you.</p>
`;
}

function faqBox(p) {
  if (!p.faq.length) return "";
  return `
<div class="guide__head" id="faq"><span class="eyebrow"><span class="eyebrow__emoji" aria-hidden="true">❓</span><span>FAQ</span></span><h2>${esc(p.faqTitulo || "Frequently asked questions")}</h2></div>
<div class="faq">${p.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${marked.parseInline(String(f.a))}</p></details>`).join("")}</div>
`;
}

function readPosts() {
  if (!existsSync(SRC)) return [];
  return readdirSync(SRC)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const { data, content } = matter(readFileSync(join(SRC, f), "utf8"));
      const slug = f.replace(/\.md$/, "");
      return {
        slug,
        url: `${SITE}/en/blog/${slug}.html`,
        title: String(data.title),
        seoTitle: data.seoTitle ? String(data.seoTitle) : String(data.title),
        description: String(data.seoDescription || data.excerpt || ""),
        excerpt: String(data.excerpt || data.seoDescription || ""),
        es: data.es ? String(data.es) : "",
        date: new Date(data.date || Date.now()),
        cover: data.cover ? String(data.cover) : "",
        coverPosition: data.coverPosition ? String(data.coverPosition) : "",
        lugar: data.lugar ? String(data.lugar) : "",
        lat: typeof data.lat === "number" ? data.lat : null,
        lng: typeof data.lng === "number" ? data.lng : null,
        actividadesTitulo: data.actividadesTitulo || "",
        actividades: Array.isArray(data.actividades) ? data.actividades : [],
        faqTitulo: data.faqTitulo || "",
        faq: Array.isArray(data.faq) ? data.faq : [],
        html: marked.parse(content),
      };
    })
    .sort((a, b) => b.date - a.date);
}

function renderPost(p) {
  const esUrl = p.es ? `${SITE}/blog/${p.es}.html` : "";
  const coverAbs = p.cover ? SITE + p.cover : "";
  const jsonld = JSON.stringify(
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "BlogPosting",
          headline: p.title,
          description: p.description,
          datePublished: p.date.toISOString(),
          image: coverAbs || OG_DEFAULT,
          url: p.url,
          mainEntityOfPage: p.url,
          inLanguage: "en",
          ...(esUrl ? { translationOfWork: { "@id": esUrl } } : {}),
          ...(p.lat !== null && p.lng !== null
            ? { contentLocation: { "@type": "Place", name: p.lugar || p.title, geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lng }, address: { "@type": "PostalAddress", addressCountry: "ES" } } }
            : {}),
          author: { "@type": "Person", name: "Cheno", url: SITE + "/contacto.html", sameAs: ["https://www.instagram.com/chenoaventuras/"] },
          publisher: { "@type": "Person", name: "Chenoaventuras", logo: { "@type": "ImageObject", url: SITE + "/assets/img/favicon-512.png" } },
        },
        ...(p.faq.length
          ? [{ "@type": "FAQPage", mainEntity: p.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: plain(f.a) } })) }]
          : []),
      ],
    },
    null,
    2
  );
  const heroStyle = p.coverPosition ? ` style="object-position: ${esc(p.coverPosition)}"` : "";
  const hero = p.cover ? `<div class="pagehead__media"><img src="${esc(p.cover)}" alt="${esc(p.title)}" decoding="async" fetchpriority="high"${heroStyle} /></div>` : "";
  let html = p.html.includes("<!--faq-->") ? p.html : p.html + "<!--faq-->";
  html = html.includes("<!--actividades-->")
    ? html.replace("<!--actividades-->", () => activitiesBox(p)).replace("<!--faq-->", () => faqBox(p))
    : html.replace("<!--faq-->", () => activitiesBox(p) + faqBox(p));
  const esLink = esUrl ? ` · <a href="/blog/${esc(p.es)}.html" hreflang="es" lang="es" style="color:inherit;text-decoration:underline;">🇪🇸 Leer en español</a>` : "";
  const body = `    <article class="article">
      <section class="pagehead pagehead--blog torn-bottom" style="background:linear-gradient(120deg,#1f3e64,#3c6aa3 55%,#5a90cf);">
        ${hero}
        <div class="pagehead__inner container">
          <p class="article__meta article__meta--nav"><a href="/en/">&larr; Guides in English</a></p>
          <h1>${esc(p.title)}</h1>
          <p class="article__meta">By Cheno · ${p.date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}${esLink}</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="article__body article__body--wide">
${html}
          </div>
          <p class="article__back" style="margin-top:40px;"><a class="btn btn--ghost" href="/en/">More guides in English</a></p>
        </div>
      </section>
    </article>`;
  return shell({ title: p.seoTitle, description: p.description, canonical: p.url, alternateEs: esUrl, image: coverAbs, ogType: "article", jsonld, body });
}

function renderIndex(posts) {
  const cards = posts
    .map(
      (p) => `<article class="blogcard"><a class="blogcard__link" href="/en/blog/${p.slug}.html">${p.cover ? `<div class="blogcard__media"><img src="${esc(p.cover)}" alt="${esc(p.title)}" loading="lazy" decoding="async" /></div>` : ""}<div class="blogcard__body"><h2 class="blogcard__title">${esc(p.title)}</h2><p class="blogcard__excerpt">${esc(cut(p.excerpt, 150))}</p></div></a></article>`
    )
    .join("\n");
  const body = `    <section class="pagehead pagehead--blog torn-bottom" style="background:linear-gradient(120deg,#1f3e64,#3c6aa3 55%,#5a90cf);">
      <div class="pagehead__inner container">
        <h1>Spain for adventurous travellers</h1>
        <p>Hidden villages, wild beaches and curious places in Spain, now in English. More guides coming soon.</p>
      </div>
    </section>
    <section class="section">
      <div class="container">
        <div class="bloglist">
${cards}
        </div>
        <p style="margin-top:32px;">Hundreds more guides (in Spanish) on the <a href="/blog.html" hreflang="es" lang="es">blog</a>.</p>
      </div>
    </section>`;
  return shell({ title: "Chenoaventuras in English: travel guides to Spain", description: "Travel guides to Spain in English by Chenoaventuras: hidden villages, beaches, castles and curious places, with tips and activities.", canonical: SITE + "/en/", body, current: true });
}

const posts = readPosts();
rmSync(OUT, { recursive: true, force: true });
if (posts.length) {
  mkdirSync(join(OUT, "blog"), { recursive: true });
  for (const p of posts) writeFileSync(join(OUT, "blog", `${p.slug}.html`), renderPost(p));
  writeFileSync(join(OUT, "index.html"), renderIndex(posts));

  // hreflang + enlace en la versión española
  for (const p of posts) {
    if (!p.es) continue;
    const f = join(ROOT, "blog", `${p.es}.html`);
    if (!existsSync(f)) {
      console.warn(`  [en] ${p.slug}: no existe blog/${p.es}.html`);
      continue;
    }
    let h = readFileSync(f, "utf8");
    const esUrl = `${SITE}/blog/${p.es}.html`;
    h = h.replace(
      /(<link rel="canonical" href="[^"]*" \/>)/,
      `$1\n  <link rel="alternate" hreflang="es" href="${esUrl}" />\n  <link rel="alternate" hreflang="en" href="${p.url}" />\n  <link rel="alternate" hreflang="x-default" href="${esUrl}" />`
    );
    h = h.replace(
      /(<p class="article__date">[\s\S]*?)(<\/p>)/,
      `$1 · <a href="/en/blog/${p.slug}.html" hreflang="en" lang="en" style="color:inherit;text-decoration:underline;">🇬🇧 Read in English</a>$2`
    );
    writeFileSync(f, h);
  }

  // sitemap
  const sm = join(ROOT, "sitemap.xml");
  if (existsSync(sm)) {
    const rows = [`  <url><loc>${SITE}/en/</loc></url>`, ...posts.map((p) => `  <url><loc>${p.url}</loc><lastmod>${p.date.toISOString().slice(0, 10)}</lastmod></url>`)];
    writeFileSync(sm, readFileSync(sm, "utf8").replace("</urlset>", rows.join("\n") + "\n</urlset>"));
  }
}
console.log(`[en] ${posts.length} guías en inglés`);
