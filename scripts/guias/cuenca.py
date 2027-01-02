#!/usr/bin/env python3
"""Guía PDF corta de Cuenca (ciudad, aventuras y Serranía), sacada del propio post para que los precios coincidan siempre.

Uso: python3 scripts/guias/cuenca.py [salida.pdf]   (sin salida, sobrescribe la de assets/guias)
"""
import pathlib, re, subprocess, sys, tempfile

from gen import AUTHOR, CHROME, HERE, OUT, ROOT

md = (ROOT / "content/blog/guia-cuenca.md").read_text()
body = md[md.index("\n---\n", 4) + 5:]


def cut(a, b, src=body):
    i = src.index(a)
    return src[i:src.index(b, i)]


def strong(t):
    return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)


paras = [p.strip() for p in body.split("\n\n") if p.strip()]
intro = "".join(f"<p>{strong(p).replace(' 👇', '.')}</p>" for p in paras[:2])


def bloque(eyebrow, cols):
    """Cabecera y rejilla de tarjetas de una sección del post."""
    b = cut(f'<div class="guide__head"><span class="eyebrow">{eyebrow}', "</ol>")
    head, grid = b.split('<ol class="guide__grid guide__grid--cuenca">')
    return f'{head}<ol class="guide__grid cols{cols}">{grid}</ol>'


plan = cut('<div class="guide__plan">', "<p>Para ampliar")
exp = cut('<div class="guide__howto guide__exp">', "</div>") + "</div>"
nota = cut('<p class="guide__note">', "</p>") + "</p>"

doc = f"""<!doctype html><html lang="es"><head><meta charset="utf-8"><base href="{ROOT.as_uri()}/" />
<title>Guía Cuenca · Chenoaventuras</title>
<link rel="stylesheet" href="assets/css/styles.css" />
<style>{(HERE / 'guia.css').read_text()}
.cover h1 {{ font-size: 5rem; }} .cover img {{ object-position: 62% center; }}
.article__body .cols2 .gcard__media {{ aspect-ratio: 16 / 10.6; }} .article__body .cols3 .gcard__media {{ aspect-ratio: 1.1; }}
.guide__exp {{ box-shadow: none !important; margin: 20px 0 0; max-width: none; }}
.reveal {{ opacity: 1 !important; transform: none !important; }}
.article__body .guide__grid {{ display: grid !important; margin: 0; }}
.article__body .cols3 {{ grid-template-columns: repeat(3, 1fr) !important; }}
.article__body .cols2 {{ grid-template-columns: repeat(2, 1fr) !important; }}
.article__body .guide__grid .gcard {{ grid-column: auto !important; width: auto !important; max-width: none !important; margin: 0 !important; }}
.authorbox, .authorbox__img {{ box-shadow: none !important; border: 1px solid var(--line); }} .authorbox__img {{ border: 0 !important; }}
.fin .guide__note {{ max-width: none; margin: 22px 0 !important; }}
</style></head><body>
<section class="cover"><img src="assets/img/blog/barranquismo-en-cuenca/canon.webp" alt="" />
<div class="cover__in"><span class="eyebrow">Guía Chenoaventuras</span><h1>Cuenca</h1><p>Qué ver en la ciudad, mis aventuras y la Serranía: precios, cómo llegar y mi ruta en 3 días.</p></div>
<div class="cover__foot"><span class="brand"><span class="brand__name">Cheno</span><span class="brand__tag">Aventuras</span></span><small>@chenoaventuras<br>chenoaventuras.com</small></div></section>
<section class="pg story article__body"><div class="pg__head"><span class="eyebrow">Antes de nada</span><h2>Cuenca, mucho más que Casas Colgadas</h2></div><div class="intro">{intro}</div>{plan}{exp}</section>
<section class="pg article__body">{bloque("La ciudad", 3)}</section>
<section class="pg article__body">{bloque("Mis aventuras", 2)}</section>
<section class="pg article__body">{bloque("La Serranía", 2)}</section>
<section class="pg article__body"><div class="fin"><div class="pg__head"><span class="eyebrow">Gracias por leer</span><h2>¿Nos vemos en la próxima?</h2></div><p style="text-align:center;margin:26px 0 0"><a class="btn guide__btn" href="https://www.instagram.com/chenoaventuras/">▶ Ver vídeos</a></p>{nota}{AUTHOR}</div></section>
</body></html>"""
doc = doc.replace('src="/assets/', 'src="assets/').replace('href="/blog/', 'href="https://www.chenoaventuras.com/blog/').replace(' loading="lazy"', "")

out = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else OUT / "guia-cuenca-chenoaventuras.pdf"
with tempfile.TemporaryDirectory() as tmp:
    fotos = {}

    def jpg(m):
        ancho = 1600 if m[1].endswith("barranquismo-en-cuenca/canon.webp") else 760
        o = pathlib.Path(tmp) / f"{fotos.setdefault(m[1], len(fotos))}.jpg"
        subprocess.run(["sips", "-Z", str(ancho), "-s", "format", "jpeg", "-s", "formatOptions", "85" if ancho > 900 else "70", str(ROOT / m[1]), "--out", str(o)], capture_output=True, check=True)
        return f'src="{o.as_uri()}"'

    doc = re.sub(r'src="(assets/img/[^"]+\.webp)"', jpg, doc)
    hp = pathlib.Path(tmp) / "cuenca.html"
    hp.write_text(doc)
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--allow-file-access-from-files",
                    "--virtual-time-budget=15000", f"--print-to-pdf={out}", hp.as_uri()], capture_output=True, timeout=180, check=True)
print(out, out.stat().st_size // 1024, "KB")
