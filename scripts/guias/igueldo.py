#!/usr/bin/env python3
"""Guía PDF del Monte Igueldo, sacada del propio post para que precios y horarios coincidan siempre.

Uso: python3 scripts/guias/igueldo.py [salida.pdf]   (sin salida, sobrescribe la de assets/guias)
"""
import pathlib, re, subprocess, sys, tempfile

from gen import AUTHOR, CHROME, HERE, OUT, ROOT

md = (ROOT / "content/blog/guia-monte-igueldo.md").read_text()
body = md[md.index("\n---\n", 4) + 5:]


def cut(a, b, src=body):
    i = src.index(a)
    return src[i:src.index(b, i)]


def strong(t):
    return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)


paras = [p for p in body.split("\n\n") if p.strip()]
intro, sin_pulsera = strong(paras[0]), strong(paras[1])
story = cut('<div class="guide__story">', "<!--guia-->")
legend = cut('<div class="guide__legend">', '<div class="guide__tips">')
info = cut('<div class="guide__tips">', '<div class="guide__head"><span class="eyebrow">En un vistazo')
cards = cut('<div class="guide__head">\n<span class="eyebrow">Las 19', '<div class="guide__calendar">')
cal = cut('<div class="guide__calendar">', '<div class="gcal__next">') + "</div>"
plan = cut('<div class="guide__plan">', "<p>Si estás por la zona")
nota = cut('<p class="guide__note">', "</p>") + "</p>"
video = re.search(r'https://www\.instagram\.com/p/[^"]+', cut('<div class="guide__cta">', "</div>"))[0]

head, grid = cards.split('<ol class="guide__grid">')
lis = re.findall(r"<li class=\"gcard.*?</li>", grid, re.S)
# sin el mes ya pasado: en la guía solo el calendario más reciente
meses = re.findall(r'<div class="gcal__m">.*?</div></div>', cal, re.S)
for m in meses[:-1]:
    cal = cal.replace(m, "")
for clase in re.findall(r'<li><i class="(t-\w)"></i>', cal):  # leyenda: solo los colores que salen en ese mes
    if f'class="{clase}"' not in meses[-1]:
        cal = re.sub(rf'<li><i class="{clase}"></i>.*?</li>', "", cal)

doc = f"""<!doctype html><html lang="es"><head><meta charset="utf-8"><base href="{ROOT.as_uri()}/" />
<title>Guía Monte Igueldo · Chenoaventuras</title>
<link rel="stylesheet" href="assets/css/styles.css" />
<style>{(HERE / 'guia.css').read_text()}
.cover img {{ object-position: center 58%; }} .cover h1 {{ font-size: 5rem; }}
.reveal {{ opacity: 1 !important; transform: none !important; }}
.guide__calendar {{ margin: 26px 0 0; break-inside: avoid; }} .gcal__months {{ grid-template-columns: minmax(0, 340px); justify-content: center; }}
.article__body .guide__grid {{ display: grid !important; grid-template-columns: repeat(3, 1fr) !important; margin: 0; }}
.article__body .guide__grid--4 {{ grid-template-columns: repeat(4, 1fr) !important; }}
.gcal__m, .authorbox, .authorbox__img {{ box-shadow: none !important; border: 1px solid var(--line); }} .authorbox__img {{ border: 0 !important; }}
.gcal__intro {{ margin-bottom: 14px; }} .gcal__intro h2 {{ font-size: 1.9rem !important; max-width: none !important; }} .gcal__intro p {{ font-size: .9rem; }}
.fin .guide__note {{ max-width: none; margin: 22px 0 !important; }}
.article__body .guide__grid .gcard {{ grid-column: auto !important; width: auto !important; max-width: none !important; margin: 0 !important; }}
</style></head><body>
<section class="cover"><img src="assets/img/blog/monte-igueldo/portada-rio-misterioso-cheno.webp" alt="" />
<div class="cover__in"><span class="eyebrow">Guía Chenoaventuras</span><h1>Monte Igueldo</h1><p>Historia, horarios, cómo llegar y las 19 atracciones con su precio.</p></div>
<div class="cover__foot"><span class="brand"><span class="brand__name">Cheno</span><span class="brand__tag">Aventuras</span></span><small>@chenoaventuras<br>chenoaventuras.com</small></div></section>
<section class="pg story article__body"><p class="intro">{intro}</p>{story}{legend}</section>
<section class="pg article__body"><div class="pg__head"><span class="eyebrow">Antes de subir</span><h2>Info práctica</h2></div>{info}</section>
<section class="pg article__body">{head}<p>{sin_pulsera}</p><ol class="guide__grid">{"".join(lis[:6])}</ol></section>
<section class="pg article__body"><ol class="guide__grid">{"".join(lis[6:15])}</ol></section>
<section class="pg article__body"><ol class="guide__grid guide__grid--4">{"".join(lis[15:])}</ol>{cal}</section>
<section class="pg article__body"><div class="fin">{plan}<p style="text-align:center;margin:26px 0 0"><a class="btn guide__btn" href="{video}">▶ Ver vídeo</a></p>{nota}{AUTHOR}</div></section>
</body></html>"""
doc = doc.replace('src="/assets/', 'src="assets/').replace('href="/blog/', 'href="https://www.chenoaventuras.com/blog/').replace(' loading="lazy"', "")

out = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else OUT / "guia-monte-igueldo-chenoaventuras.pdf"
with tempfile.TemporaryDirectory() as tmp:
    def jpg(m):
        ancho = 1500 if "portada" in m[1] else 520
        o = pathlib.Path(tmp) / (pathlib.Path(m[1]).stem + ".jpg")
        subprocess.run(["sips", "-Z", str(ancho), "-s", "format", "jpeg", "-s", "formatOptions", "85" if ancho > 900 else "65", str(ROOT / m[1]), "--out", str(o)], capture_output=True)
        return f'src="{o.as_uri()}"'

    doc = re.sub(r'src="(assets/img/blog/[^"]+)"', jpg, doc)
    hp = pathlib.Path(tmp) / "igueldo.html"
    hp.write_text(doc)
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--allow-file-access-from-files",
                    "--virtual-time-budget=15000", f"--print-to-pdf={out}", hp.as_uri()], capture_output=True, timeout=180, check=True)
print(out, out.stat().st_size // 1024, "KB")
