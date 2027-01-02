/* Mapa de aventuras: el mapa ilustrado de la portada (assets/data/mapa-espana.svg).
   España → comunidad → provincia o isla; los puntos de cada plan solo salen al llegar a la
   provincia, y al lado van la guía en PDF y la lista de planes de la zona elegida.
   Los datos los inserta scripts/build-blog.mjs (#mapa-data y #mapa-extra). */
(async function () {
  const el = document.getElementById("mapa"), panel = document.getElementById("mapa-panel"), dataEl = document.getElementById("mapa-data");
  if (!el || !panel || !dataEl) return;
  const todos = JSON.parse(dataEl.textContent), extra = JSON.parse(document.getElementById("mapa-extra").textContent);
  // los planes de temporada desaparecen al día siguiente de acabar
  const hoy = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
  const posts = todos.filter((p) => p.region !== "Otros destinos" && !(p.hasta && p.hasta < hoy));
  document.querySelectorAll(".maplist [data-hasta]").forEach((n) => { if (n.dataset.hasta < hoy) n.remove(); });
  const COLORS = { Actividades: "#274c78", Pueblos: "#77854f", Spots: "#d9a406", Curiosidades: "#8a5a9e" };
  const TODO = { Canarias: "Todas las islas", "Islas Baleares": "Todas las islas", "Aragón": "Todo Aragón", "País Vasco": "Todo el País Vasco", Marruecos: "Todo Marruecos" };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const movil = () => innerWidth <= 860;
  const label = (r) => extra.labels[r] || r;
  const chico = () => el.clientWidth < 560; // mapa pequeño (móvil)
  const planes = (n) => n + (n === 1 ? " plan" : " planes");
  const orden = (a, b) => a.localeCompare(b, "es");

  const svgTxt = await fetch("/assets/data/mapa-espana.svg?v=4").then((r) => r.text());
  el.innerHTML = svgTxt + '<div class="mapa__capa"></div><button type="button" class="mapback" hidden></button><div class="mapa__tag" aria-live="polite"></div><div class="mapa__dedo" aria-hidden="true">👆🏻</div><div class="mcard" hidden></div>';
  const map = el.querySelector("svg.esmap"), capa = el.querySelector(".mapa__capa"), back = el.querySelector(".mapback"), tag = el.querySelector(".mapa__tag"), card = el.querySelector(".mcard");
  const regionSel = document.getElementById("map-region"), provSel = document.getElementById("map-prov");
  const noticeEl = document.getElementById("map-notice"), countEl = document.getElementById("map-count");
  const chips = [...document.querySelectorAll("[data-map-type]")];
  const qs = new URLSearchParams(location.search);
  const state = { types: [], region: "", prov: "", destino: qs.get("destino") || "", entera: false };

  // Formas del mapa: una por provincia o isla, y los países de fuera que tienen planes (Marruecos).
  const formas = [...map.querySelectorAll("path[data-c]")].map((n) => ({ n, c: n.dataset.c, p: n.dataset.p }));
  map.querySelectorAll("path[data-pais]").forEach((n) => {
    if (!posts.some((p) => p.region === n.dataset.pais)) return;
    n.classList.add("es-zona"); formas.push({ n, c: n.dataset.pais, p: "", fuera: true });
  });
  // Centro de cada forma (el de su trozo más grande), para colocar el número o el nombre.
  formas.forEach((f) => {
    let mejor = 0;
    f.n.getAttribute("d").split("Z").forEach((s) => {
      const q = s.split(/[ML]/).filter((v) => v.trim()).map((v) => v.split(",").map(Number));
      let a = 0, x = 0, y = 0;
      q.forEach(([x1, y1], i) => { const [x0, y0] = q[(i || q.length) - 1], k = x0 * y1 - x1 * y0; a += k; x += (x0 + x1) * k; y += (y0 + y1) * k; });
      if (Math.abs(a) > mejor) { mejor = Math.abs(a); f.centro = [x / (3 * a), y / (3 * a)]; f.area = mejor; }
    });
    if (!f.centro) { const b = f.n.getBBox(); f.centro = [b.x + b.width / 2, b.y + b.height / 2]; f.area = 1; }
  });

  const filtra = (r, p) => posts.filter((x) => (!state.types.length || state.types.includes(x.type)) && (!r || x.region === r) && (!p || x.prov === p) && (!state.destino || x.destino === state.destino));
  const provsDe = (r) => [...new Set(posts.filter((p) => p.region === r && p.prov).map((p) => p.prov))].sort(orden);
  // Una comunidad de una sola provincia (o Marruecos) enseña los puntos directamente.
  const verPuntos = () => !!(state.destino || state.prov || (state.region && provsDe(state.region).length < 2));

  /* ---------- encuadre ---------- */
  const caja = (ns) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; ns.forEach((b) => { x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }); return [x0, y0, x1, y1]; };
  const bb = (f) => { const b = f.n.getBBox(); return [b.x, b.y, b.x + b.width, b.y + b.height]; };
  function encaja([x0, y0, x1, y1], pad, min) {
    const r = el.clientWidth / el.clientHeight || 1.4, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    let w = Math.max(x1 - x0, min || 0) * pad, h = Math.max(y1 - y0, min || 0) * pad;
    if (w / h > r) h = w / r; else w = h * r;
    return [cx - w / 2, cy - h / 2, w, h];
  }
  function destinoVB() {
    const lista = filtra(state.region, state.prov), pts = lista.map((p) => [p.xy[0], p.xy[1], p.xy[0], p.xy[1]]);
    if (state.destino && pts.length) return encaja(caja(pts), 1.5, 34);
    if (!state.region) return encaja(caja(formas.filter((f) => !f.fuera).map(bb)), 1.05);
    const sel = formas.filter((f) => f.c === state.region && !f.fuera && (!state.prov || f.p === state.prov)).map(bb);
    return encaja(caja(verPuntos() || !sel.length ? sel.concat(pts) : sel), verPuntos() ? 1.3 : 1.15, 34);
  }
  let vb = destinoVB(), anim = 0;
  const pon = () => map.setAttribute("viewBox", vb.map((v) => v.toFixed(2)).join(" "));
  pon();
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function mueve(to, sinAnim) {
    const id = ++anim, from = vb, t0 = performance.now(), ms = sinAnim || reduce || document.hidden ? 0 : 1000;
    capa.classList.remove("on");
    const fin = () => { vb = to; pon(); pinta(); capa.classList.add("on"); };
    if (!ms) return fin();
    (function paso(now) {
      if (id !== anim) return;
      const t = Math.min(1, Math.max(0, (now - t0) / ms));
      if (t >= 1) return fin();
      const e = ease(t); vb = from.map((v, i) => v + (to[i] - v) * e); pon();
      requestAnimationFrame(paso);
    })(t0);
  }
  const aPx = ([x, y]) => [(x - vb[0]) / vb[2] * el.clientWidth, (y - vb[1]) / vb[3] * el.clientHeight];

  /* ---------- botones sobre el mapa ---------- */
  function boton(cls, xy, html, nombre, clic) {
    const b = document.createElement("button");
    b.type = "button"; b.className = cls; b.innerHTML = html; b.setAttribute("aria-label", nombre);
    b.style.left = xy[0].toFixed(1) + "px"; b.style.top = xy[1].toFixed(1) + "px";
    b.addEventListener("click", clic); capa.appendChild(b); return b;
  }
  function pinta() {
    capa.textContent = "";
    if (verPuntos()) return puntos();
    if (!state.region) {
      if (chico()) return; // en el móvil no caben los números: se toca la comunidad y luego la provincia
      formas.forEach((f) => {
        const n = filtra(f.c, f.p).length; if (!n) return;
        let xy = aPx(f.centro);
        if (f.fuera) { const q = aPx([205, 700]); xy = [q[0], Math.min(el.clientHeight - 24, q[1])]; }
        const nombre = f.p || label(f.c);
        const b = boton(f.fuera ? "mnum mnum--nombre" : "mnum", xy, f.fuera ? `${nombre}<b>${n}</b>` : n, `${nombre}: ${planes(n)}`, () => directo(f));
        b.dataset.c = f.c; if (f.p) b.dataset.p = f.p;
      });
      separa();
      return;
    }
    formas.filter((f) => f.c === state.region).forEach((f) => {
      const n = filtra(f.c, f.p).length; if (!n) return;
      const b = boton("mnum mnum--nombre", aPx(f.centro), `${f.p}<b>${n}</b>`, `${f.p}: ${planes(n)}`, () => elige(f.c, f.p));
      b.dataset.c = f.c; b.dataset.p = f.p;
    });
    separa();
  }
  // Si dos nombres se pisan (islas juntas, provincias pequeñas), se apartan en vertical.
  function separa() {
    const bs = [...capa.children].map((b) => ({ b, x: parseFloat(b.style.left), y: parseFloat(b.style.top), w: b.offsetWidth, h: b.offsetHeight }));
    for (let k = 0; k < 40; k++) {
      let mov = false;
      bs.forEach((a, i) => bs.slice(i + 1).forEach((c) => {
        const ox = (a.w + c.w) / 2 + 3 - Math.abs(a.x - c.x), oy = (a.h + c.h) / 2 + 3 - Math.abs(a.y - c.y);
        if (ox <= 0 || oy <= 0) return;
        const d = (a.y <= c.y ? 1 : -1) * oy / 2; a.y -= d; c.y += d; mov = true;
      }));
      if (!mov) break;
    }
    bs.forEach((a) => {
      a.b.style.left = Math.min(el.clientWidth - a.w / 2 - 4, Math.max(a.w / 2 + 4, a.x)) + "px";
      a.b.style.top = Math.min(el.clientHeight - a.h / 2 - 4, Math.max(a.h / 2 + 4, a.y)) + "px";
    });
  }
  function puntos() {
    // los lugares que quedarían unos encima de otros se juntan en un círculo con su número
    const grupos = [];
    filtra(state.region, state.prov).map((p) => ({ xy: aPx(p.xy), ps: [p] })).forEach((g) => {
      const cerca = grupos.find((h) => Math.hypot(h.xy[0] - g.xy[0], h.xy[1] - g.xy[1]) < 30);
      if (!cerca) return grupos.push(g);
      const n = cerca.ps.length;
      cerca.xy = cerca.xy.map((v, i) => (v * n + g.xy[i]) / (n + 1)); cerca.ps.push(g.ps[0]);
    });
    for (let i = 0; i < grupos.length; i++) for (let j = i + 1; j < grupos.length; j++) { // al juntarse, dos grupos pueden acabar pegados
      const a = grupos[i], c = grupos[j];
      if (Math.hypot(a.xy[0] - c.xy[0], a.xy[1] - c.xy[1]) >= 28) continue;
      const n = a.ps.length, m = c.ps.length;
      a.xy = a.xy.map((v, k) => (v * n + c.xy[k] * m) / (n + m)); a.ps = a.ps.concat(c.ps); grupos.splice(j, 1); j = i;
    }
    grupos.sort((a, b) => a.xy[1] - b.xy[1]).forEach((g) => {
      const varios = g.ps.length > 1;
      const b = boton("mpin" + (varios ? " mpin--group" : ""), g.xy, varios ? g.ps.length : "", varios ? planes(g.ps.length) + " en este punto" : g.ps[0].title, () => abre(g.ps, b));
      b.style.setProperty("--c", varios ? "#274c78" : COLORS[g.ps[0].type] || "#274c78");
      if (!varios) b.title = g.ps[0].title;
      b._ps = g.ps;
    });
  }

  /* ---------- tarjeta al tocar un punto ---------- */
  function plan(p) {
    const a = document.createElement("a");
    a.className = "mplan"; a.href = p.url;
    const img = document.createElement("img"); img.alt = ""; img.loading = "lazy"; img.width = img.height = 62; if (p.cover) img.src = p.cover;
    const d = document.createElement("span"), s = document.createElement("strong"), m = document.createElement("small"), i = document.createElement("i");
    s.textContent = p.title; i.style.background = COLORS[p.type] || "#274c78";
    m.append(i, p.type || "Plan"); d.append(s, m); a.append(img, d);
    return a;
  }
  function abre(ps, b) {
    capa.querySelectorAll(".is-on").forEach((n) => n.classList.remove("is-on"));
    b.classList.add("is-on");
    card.textContent = "";
    const x = document.createElement("button");
    x.type = "button"; x.className = "mcard__x"; x.setAttribute("aria-label", "Cerrar"); x.innerHTML = "&times;";
    x.addEventListener("click", () => { cierra(); if (b.isConnected) b.focus(); });
    card.appendChild(x);
    if (ps.length > 1) { const t = document.createElement("p"); t.className = "mcard__mas"; t.textContent = planes(ps.length) + " en este punto"; card.appendChild(t); }
    ps.forEach((p) => card.appendChild(plan(p)));
    card.classList.toggle("mcard--arriba", ps.length === 1 && parseFloat(b.style.top) > el.clientHeight * .5); // que no tape el punto tocado
    card.hidden = false; card.scrollTop = 0; tag.hidden = true;
  }
  function cierra() {
    card.hidden = true; tag.hidden = false;
    capa.querySelectorAll(".is-on").forEach((n) => n.classList.remove("is-on"));
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !card.hidden) cierra(); });

  /* ---------- panel de la zona ---------- */
  function enlaceGuia(href, texto) {
    const a = document.createElement("a"); a.className = "mguia"; a.href = href;
    const s = document.createElement("span"); s.setAttribute("aria-hidden", "true"); s.textContent = "📲"; a.append(s, texto); return a;
  }
  function pintaPanel() {
    panel.textContent = ""; panel.scrollTop = 0;
    const h = document.createElement("h2"), n = document.createElement("p"); n.className = "mapapanel__n";
    const lista = filtra(state.region, state.prov);
    if (!state.region && !state.destino) {
      h.textContent = "¿Dónde quieres ir?"; n.textContent = "Toca el mapa o elige una zona:";
      const ul = document.createElement("ul"); ul.className = "mzonas";
      [...new Set(posts.map((p) => p.region))].sort((a, b) => orden(label(a), label(b))).forEach((r) => {
        const k = filtra(r).length; if (!k) return;
        const li = document.createElement("li"), b = document.createElement("button"), s = document.createElement("span");
        b.type = "button"; s.textContent = k;
        if (extra.flags[r]) { const im = document.createElement("img"); im.src = extra.flags[r]; im.alt = ""; im.loading = "lazy"; b.appendChild(im); }
        b.append(label(r), s); b.addEventListener("click", () => elige(r, "", true));
        b.addEventListener("mouseenter", () => resalta(r)); b.addEventListener("mouseleave", () => resalta(""));
        li.appendChild(b); ul.appendChild(li);
      });
      panel.append(h, n, ul); return;
    }
    h.textContent = state.destino ? (lista[0] || {}).destinoNombre || "Mapa" : state.prov || label(state.region);
    n.textContent = lista.length ? planes(lista.length) : "No hay planes de este tipo aquí. Prueba con otro.";
    panel.append(h, n);
    if (!state.destino) {
      const slug = state.region.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-");
      const gs = extra.guias.filter((g) => g.r === state.region && (!state.prov || g.p.includes(state.prov)));
      if (gs.length && gs.length <= 2) gs.forEach((g) => panel.appendChild(enlaceGuia("/guias.html#guia-" + g.k, g.t + " en PDF, gratis")));
      else if (gs.length) panel.appendChild(enlaceGuia("/guias.html#" + slug, `${gs.length} guías gratis en PDF de ${state.prov || label(state.region)}`));
    }
    const ord = lista.slice().sort((a, b) => /^qué ver en/i.test(b.title) - /^qué ver en/i.test(a.title));
    const tope = state.entera ? 1e9 : movil() ? 8 : 20;
    ord.slice(0, tope).forEach((p) => {
      const a = plan(p);
      const pin = (on) => capa.querySelectorAll(".mpin").forEach((b) => { if (b._ps.includes(p)) b.classList.toggle("is-hover", on); });
      a.addEventListener("mouseenter", () => pin(true)); a.addEventListener("mouseleave", () => pin(false));
      panel.appendChild(a);
    });
    if (ord.length > tope) {
      const b = document.createElement("button"); b.type = "button"; b.className = "mapapanel__mas"; b.textContent = `Ver los ${ord.length} planes`;
      b.addEventListener("click", () => { const y = panel.scrollTop; state.entera = true; pintaPanel(); panel.scrollTop = y; const a = panel.querySelectorAll(".mplan")[tope]; if (a) a.focus({ preventScroll: true }); });
      panel.appendChild(b);
    }
  }

  /* ---------- estado ---------- */
  function resalta(c, p) {
    const multi = p !== undefined;
    formas.forEach((f) => f.n.classList.toggle("is-hover", !!c && f.c === c && (!multi || f.p === p)));
    capa.querySelectorAll(".mnum").forEach((b) => b.classList.toggle("is-hover", !!c && b.dataset.c === c && (!multi || !b.dataset.p || b.dataset.p === p)));
  }
  function etiqueta(c, p) {
    const r = c || state.region, q = c ? p : state.prov;
    tag.textContent = state.destino ? `${planes(filtra().length)}` : r ? `📍 ${q || label(r)} · ${planes(filtra(r, q).length)}` : chico() ? "Toca una comunidad" : "Toca una provincia";
  }
  function fillProv() {
    const ps = state.region ? provsDe(state.region) : [];
    provSel.textContent = "";
    provSel.add(new Option(TODO[state.region] || "Toda " + label(state.region), ""));
    ps.forEach((p) => provSel.add(new Option(p, p)));
    if (!state.region) provSel.options[0].text = "Provincia o isla";
    provSel.disabled = ps.length < 2; provSel.value = state.prov;
  }
  function actualiza(sinAnim) {
    cierra(); resalta("");
    map.classList.toggle("has-sel", !!state.region);
    map.classList.toggle("ext", state.region === "Marruecos");
    formas.forEach((f) => {
      const c = f.c === state.region, p = c && !!state.prov && f.p === state.prov;
      f.n.classList.toggle("is-c", c && !p); f.n.classList.toggle("is-p", p);
    });
    if ((regionSel.value || "") !== state.region || (regionSel.selectedOptions[0] && "ciudad" in regionSel.selectedOptions[0].dataset)) regionSel.selectedIndex = [...regionSel.options].findIndex((o) => o.value === state.region && !("ciudad" in o.dataset));
    fillProv();
    const n = filtra(state.region, state.prov).length;
    countEl.textContent = n + (n === 1 ? " lugar" : " lugares");
    noticeEl.hidden = !(state.destino && n);
    if (!noticeEl.hidden) noticeEl.innerHTML = 'Mostrando solo un destino. <a href="/mapa.html">Ver todos los lugares</a>';
    const arriba = state.prov && provsDe(state.region).length > 1;
    back.hidden = !state.region && !state.destino;
    back.textContent = "← " + (arriba ? label(state.region) : "Toda España");
    etiqueta(); pintaPanel(); mueve(destinoVB(), sinAnim);
  }
  function guardaURL() {
    const q = new URLSearchParams(); if (state.region) q.set("comunidad", state.region); if (state.prov) q.set("provincia", state.prov);
    history.replaceState(history.state, "", location.pathname + (q.toString() ? "?" + q : ""));
  }
  function elige(r, p, desdePanel) {
    state.region = r; state.prov = p || ""; state.destino = ""; state.entera = false;
    guardaURL(); actualiza();
    // en el móvil la lista de zonas va debajo: se vuelve a subir al mapa para ver el acercamiento
    if (desdePanel && el.getBoundingClientRect().top < 70) { const y = el.getBoundingClientRect().top + scrollY - 90; scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" }); }
  }
  // En el ordenador se entra directamente en la provincia o isla tocada.
  const directo = (f) => elige(f.c, provsDe(f.c).length > 1 && provsDe(f.c).includes(f.p) ? f.p : "");
  back.addEventListener("click", () => { if (state.prov && provsDe(state.region).length > 1) elige(state.region, ""); else elige("", ""); });
  regionSel.addEventListener("change", () => { const o = regionSel.selectedOptions[0]; elige(o.value, o.dataset.prov || ""); });
  provSel.addEventListener("change", () => elige(state.region, provSel.value));
  const forma = (e) => { const n = e.target.closest && e.target.closest("path"); return n && formas.find((f) => f.n === n); };
  map.addEventListener("click", (e) => {
    const f = forma(e);
    if (!card.hidden) return cierra();
    if (!f) return;
    if (f.c === state.region && f.p && provsDe(f.c).length > 1) { if (f.p !== state.prov && provsDe(f.c).includes(f.p)) elige(f.c, f.p); }
    else if (f.c !== state.region) { if (chico()) elige(f.c, ""); else directo(f); }
  });
  if (matchMedia("(hover: hover)").matches) {
    map.addEventListener("mousemove", (e) => {
      const f = forma(e); if (!f) { resalta(""); etiqueta(); return; }
      if (f.p && (f.c === state.region || !chico())) { resalta(f.c, f.p); etiqueta(f.c, f.p); } else { resalta(f.c); etiqueta(f.c, ""); }
    });
    map.addEventListener("mouseleave", () => { resalta(""); etiqueta(); });
  }
  chips.forEach((b) => b.addEventListener("click", () => {
    const t = b.getAttribute("data-map-type") || "";
    if (!t) state.types = [];
    else state.types = state.types.includes(t) ? state.types.filter((x) => x !== t) : state.types.concat(t);
    chips.forEach((c) => { const ct = c.getAttribute("data-map-type") || "", on = ct ? state.types.includes(ct) : !state.types.length; c.classList.toggle("is-active", on); c.setAttribute("aria-pressed", on ? "true" : "false"); });
    state.entera = false; actualiza(true);
  }));

  /* ---------- con España entera, un dedo recorre el mapa e ilumina por donde pasa ----------
     Enseña que se puede tocar. Se aparta en cuanto hay ratón o dedo encima y vuelve al irse. */
  const dedo = el.querySelector(".mapa__dedo");
  const RUTA = ["A Coruña", "León", "Burgos", "Zaragoza", "Barcelona", "Valencia", "Cuenca", "Madrid", "Cáceres", "Sevilla", "Granada", "Ciudad Real", "Salamanca"].map((p) => formas.find((f) => f.p === p)).filter(Boolean);
  let dVisto = false, dEncima = false, dT = 0, dPrev = 0, dForma = null, dRaf = 0;
  const TRAMO = 1500; // ms por tramo: avanza y al llegar hace el gesto de tocar
  const ilumina = (f) => { if (f === dForma) return; if (dForma) dForma.n.classList.remove("is-demo"); dForma = f; if (f) f.n.classList.add("is-demo"); };
  const dPuede = () => dVisto && !dEncima && !state.region && !state.destino && capa.classList.contains("on");
  function dPaso(now) {
    dRaf = requestAnimationFrame(dPaso);
    if (!dPuede()) { dedo.classList.remove("on"); ilumina(null); dPrev = 0; return; }
    dT += dPrev ? Math.min(60, now - dPrev) : 0; dPrev = now;
    const i = Math.floor(dT / TRAMO) % RUTA.length, a = RUTA[i].centro, b = RUTA[(i + 1) % RUTA.length].centro, k = (dT % TRAMO) / TRAMO;
    const e = ease(Math.min(1, k / .72)), toca = k > .74 && k < .92;
    const xy = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e], [x, y] = aPx(xy), pt = map.createSVGPoint();
    pt.x = xy[0]; pt.y = xy[1];
    dedo.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${toca ? .82 : 1})`;
    dedo.classList.add("on");
    ilumina(formas.find((f) => !f.fuera && f.n.isPointInFill(pt)) || null);
  }
  if (!reduce && window.IntersectionObserver && RUTA.length) {
    new IntersectionObserver((es) => {
      dVisto = es[es.length - 1].isIntersecting;
      if (dVisto && !dRaf) dRaf = requestAnimationFrame(dPaso);
      if (!dVisto) { cancelAnimationFrame(dRaf); dRaf = 0; dPrev = 0; dedo.classList.remove("on"); ilumina(null); }
    }, { threshold: .35 }).observe(el);
    let vuelve = 0;
    el.addEventListener("pointerenter", (e) => { clearTimeout(vuelve); dEncima = true; if (e.pointerType !== "mouse") vuelve = setTimeout(() => { dEncima = false; }, 3500); });
    el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { clearTimeout(vuelve); vuelve = setTimeout(() => { dEncima = false; }, 900); } });
    el.addEventListener("focusin", () => { dEncima = true; });
    el.addEventListener("focusout", () => { dEncima = false; });
  }

  // Al llegar con ?comunidad=…&provincia=… (o volver atrás desde un artículo) se recupera la zona.
  const c0 = qs.get("comunidad"), p0 = qs.get("provincia");
  if (state.destino && !filtra().length) state.destino = "";
  if (!state.destino && c0 && posts.some((p) => p.region === c0)) { state.region = c0; if (p0 && provsDe(c0).includes(p0)) state.prov = p0; }
  actualiza(true);
  if (window.ResizeObserver) { let w = el.clientWidth, h = el.clientHeight; new ResizeObserver(() => { if (!el.clientWidth || (w === el.clientWidth && h === el.clientHeight)) return; w = el.clientWidth; h = el.clientHeight; mueve(destinoVB(), true); }).observe(el); }
})();
