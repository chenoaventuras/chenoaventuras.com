"""Encoge solo las fotos JPEG de un PDF. No usa rewrite_images de PyMuPDF: borra los fondos
degradados de algunas páginas y deja texto blanco sobre blanco (pasó en 8 guías, ene-2027)."""
import io

import fitz
from PIL import Image


def comprime(src, dst, ppp=100, calidad=62):
    fitz.TOOLS.mupdf_display_errors(False)
    d = fitz.open(src)
    lado = {}  # ancho máximo (en puntos) al que se ve cada foto
    for p in d:
        for im in p.get_image_info(xrefs=True):
            if im["xref"]:
                x0, y0, x1, y1 = im["bbox"]
                lado[im["xref"]] = max(lado.get(im["xref"], 0), (x1 - x0) / im["width"], (y1 - y0) / im["height"])
    for x, esc in lado.items():
        if d.xref_get_key(x, "Filter")[1] not in ("/DCTDecode", "[/DCTDecode]", "[ /DCTDecode ]"):
            continue
        raw = d.xref_stream_raw(x)
        im = Image.open(io.BytesIO(raw))
        if im.mode != "RGB":
            continue
        f = min(1, esc * ppp / 72)
        if f < 0.85:
            im = im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.LANCZOS)
        b = io.BytesIO()
        im.save(b, "JPEG", quality=calidad, optimize=True, progressive=True)
        if len(b.getvalue()) >= len(raw):
            continue
        d.update_stream(x, b.getvalue(), new=False, compress=False)
        d.xref_set_key(x, "Filter", "/DCTDecode")
        d.xref_set_key(x, "DecodeParms", "null")
        d.xref_set_key(x, "Width", str(im.width))
        d.xref_set_key(x, "Height", str(im.height))
    d.save(dst, garbage=4, deflate=True, deflate_images=True, deflate_fonts=True)
    d.close()


def textos_invisibles(pdf):
    """Páginas con texto blanco sobre fondo blanco (aviso de que algo se ha roto)."""
    d, mal = fitz.open(pdf), []
    for p in d:
        cajas = [s["bbox"] for b in p.get_text("dict")["blocks"] for l in b.get("lines", []) for s in l["spans"]
                 if s["color"] == 0xFFFFFF and len(s["text"].strip()) > 12]
        if not cajas:
            continue
        px = p.get_pixmap(dpi=36)
        for x0, y0, x1, y1 in cajas:
            pts = [px.pixel(min(px.width - 1, int((x0 + (x1 - x0) * q) / 2)), min(px.height - 1, int((y0 + y1) / 4)))
                   for q in (.1, .3, .5, .7, .9)]
            if all(min(c) > 235 for c in pts):
                mal.append(p.number + 1)
                break
    return mal
