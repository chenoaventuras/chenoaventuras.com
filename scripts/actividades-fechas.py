#!/usr/bin/env python3
"""Comprueba qué actividades de Civitatis enlazadas en los posts tienen fechas libres.

Escribe content/actividades-sin-fechas.json; build-blog.mjs oculta esas tarjetas y, al volver
a pasar el script, las que recuperan fechas vuelven a salir solas. Uso (unos 2-3 minutos):
    python3 scripts/actividades-fechas.py
"""
import glob, json, os, re, subprocess
from concurrent.futures import ThreadPoolExecutor
from datetime import date

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
C = "https://www.civitatis.com"

def get(url):
    r = subprocess.run(["curl", "-sL", "--compressed", "-m", "25", "-A", "Mozilla/5.0", "-w", "\n%{http_code}", url],
                       capture_output=True, text=True, errors="replace").stdout
    body, _, code = r.rpartition("\n")
    return code, body

def fechas(ruta):
    """Número de fechas; None si no se puede saber (error, página de categoría…)."""
    code, html = get(f"{C}/es/{ruta}/")
    m = re.search(r"""["'&;\\]activityId[^0-9]{1,12}(\d+)""", html)
    if code != "200" or not m:
        return ruta, None
    code, cal = get(f"{C}/pdp/api/activities/{m[1]}/calendar?lang=es&currency=EUR&activityId={m[1]}")
    if code != "200" or '"calendar"' not in cal:
        return ruta, None
    return ruta, len(set(re.findall(r"20\d\d-\d\d-\d\d", cal)))

rutas = sorted({m for f in glob.glob(os.path.join(ROOT, "content/blog/*.md"))
                for m in re.findall(r"civitatis\.com/es/([a-z0-9-]+/[a-z0-9-]+)", open(f, encoding="utf8").read())})
with ThreadPoolExecutor(6) as ex:
    res = dict(ex.map(fechas, rutas))
sin = [r for r in rutas if res[r] == 0]
raros = sum(v is None for v in res.values())
print(f"{len(rutas)} actividades, {len(sin)} sin fechas, {raros} sin comprobar")
# Las «sin comprobar» son páginas de categoría o actividades que Civitatis ha renombrado o retirado: cambiar el enlace
for r in rutas:
    if res[r] is None:
        print("  revisar:", r)
# Si falla media web es un problema de conexión, no de fechas: no tocar el fichero
if raros > len(rutas) * 0.1 or len(sin) > len(rutas) * 0.3:
    raise SystemExit("Demasiados fallos: no se actualiza el fichero")
with open(os.path.join(ROOT, "content/actividades-sin-fechas.json"), "w", encoding="utf8") as f:
    json.dump({"comprobado": date.today().isoformat(), "sinFechas": sin}, f, ensure_ascii=False, indent=2)
    f.write("\n")
