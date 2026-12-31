/* Aviso temporal: recap de 2026. Lo carga main.js solo hasta el 2 de enero de 2027.
   Para quitarlo: borrar este archivo, assets/img/recap/ y el bloque «Recap 2026» de main.js.
   Lleva solo la miniatura, sin vídeo: que el recap se vea entero en Instagram, donde cuenta.
   Para probarlo sin esperar: añadir ?recap=1 a la dirección. */
(function () {
  "use strict";
  var CLAVE = "cheno-recap-2026";
  var REEL = "https://www.instagram.com/p/DhlWZEwxPuT/";
  var prueba = /[?&]recap=1/.test(location.search);
  var ruta = location.pathname;

  function visto() { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } }
  function marcar() { try { localStorage.setItem(CLAVE, "1"); } catch (e) {} }
  if (!prueba && visto()) return;

  // Contador: se apunta como una «página» en las estadísticas de Vercel (sin cookies).
  // En el panel: /popup-recap/aparece, /popup-recap/ver y /popup-recap/seguir.
  function contar(que) {
    if (prueba) return;
    window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
    window.va("pageview", { path: "/popup-recap/" + que });
  }

  // En los artículos sale como tarjeta en la esquina: no tapa lo que se está leyendo
  // (Google penaliza los avisos que cubren el contenido al llegar desde el buscador).
  var esquina = /^\/(blog|destinos)\/./.test(ruta);

  var css =
    ".recap{position:fixed;inset:0;z-index:1200;display:grid;place-items:center;padding:16px;background:rgba(15,25,40,.72);opacity:0;transition:opacity .3s}" +
    ".recap.on{opacity:1}" +
    ".recap__box{position:relative;width:min(340px,100%,calc((100dvh - 210px)*.5625 + 28px));min-width:250px;padding:14px;border-radius:20px;background:#fff;color:#23231f;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.35);transform:translateY(16px);transition:transform .3s}" +
    ".recap.on .recap__box{transform:none}" +
    ".recap__x{position:absolute;top:-10px;right:-10px;z-index:2;width:44px;height:44px;border:0;border-radius:50%;background:#23231f;color:#fff;font:400 26px/1 Arial,sans-serif;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.3)}" +
    ".recap__v{position:relative;display:block;aspect-ratio:9/16;border-radius:12px;overflow:hidden;background:#cfe0da}" +
    ".recap__v img{display:block;width:100%;height:100%;object-fit:cover}" +
    ".recap__chip{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);padding:8px 14px;border-radius:99px;background:rgba(0,0,0,.72);color:#fff;font-size:.82rem;font-weight:600;white-space:nowrap}" +
    ".recap__t{margin:12px 0 2px;font-size:1.15rem;line-height:1.25;font-weight:700}" +
    ".recap__p{margin:0 0 12px;font-size:.92rem;line-height:1.35;color:#55564d}" +
    ".recap .btn{display:flex;width:100%;justify-content:center;cursor:pointer}" +
    ".recap a:focus-visible,.recap button:focus-visible{outline:3px solid #3c6aa3;outline-offset:2px}" +
    ".recap--esq{inset:auto 16px 16px auto;display:block;padding:0;background:none}" +
    ".recap--esq .recap__box{display:grid;grid-template-columns:96px 1fr;grid-template-rows:auto 1fr auto;column-gap:12px;width:min(340px,calc(100vw - 32px));padding:10px;text-align:left}" +
    ".recap--esq .recap__v{grid-row:1/4}" +
    ".recap--esq .recap__chip{left:14px;right:14px;bottom:4px;transform:none;padding:3px 4px;font-size:.66rem;line-height:1.2;text-align:center}" +
    ".recap--esq .recap__t{margin:4px 26px 2px 0;font-size:1rem}" +
    ".recap--esq .recap__p{margin:0;font-size:.84rem}" +
    ".recap--esq .btn{align-self:end;padding:10px 12px;font-size:.85rem}" +
    "@media (prefers-reduced-motion:reduce){.recap,.recap__box{transition:none}}";

  function abrir() {
    var st = document.createElement("style");
    st.textContent = css;
    document.head.appendChild(st);

    var el = document.createElement("div");
    el.className = "recap" + (esquina ? " recap--esq" : "");
    el.innerHTML =
      '<div class="recap__box" role="dialog" aria-labelledby="recap-t"' + (esquina ? "" : ' aria-modal="true"') + ">" +
        '<button type="button" class="recap__x" aria-label="Cerrar">&times;</button>' +
        '<a class="recap__v ig-external" href="' + REEL + '" target="_blank" rel="noopener" aria-label="Ver el reel en Instagram">' +
          '<img src="/assets/img/recap/recap-portada.webp" width="680" height="1208" alt="Recap de los viajes de Cheno en 2026" />' +
          '<span class="recap__chip">' + (esquina ? "Ver reel" : "▶ Ver en Instagram") + "</span>" +
        "</a>" +
        '<p class="recap__t" id="recap-t">Este ha sido mi 2026</p>' +
        '<p class="recap__p">No te pierdas las aventuras de 2027</p>' +
        '<a class="btn ig-external" href="' + REEL + '" target="_blank" rel="noopener">Seguir en Instagram</a>' +
      "</div>";
    document.body.appendChild(el);
    marcar();
    contar("aparece");
    // La tarjeta de la esquina se apoya encima del aviso de cookies mientras esté abierto.
    var barra = esquina && document.querySelector(".cookiebar");
    if (barra) {
      el.style.bottom = barra.offsetHeight + 32 + "px";
      barra.querySelector("[data-cookie-ok]").addEventListener("click", function () { el.style.bottom = ""; });
    }

    var antes = document.activeElement;
    var x = el.querySelector(".recap__x");
    var scroll = document.body.style.overflow;
    if (!esquina) { document.body.style.overflow = "hidden"; x.focus({ preventScroll: true }); }
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("on"); }); });

    function cerrar() {
      document.removeEventListener("keydown", tecla);
      el.remove();
      if (!esquina) {
        document.body.style.overflow = scroll;
        if (antes && antes.focus) antes.focus({ preventScroll: true });
      }
    }
    function tecla(ev) {
      if (ev.key === "Escape") return cerrar();
      if (ev.key !== "Tab" || esquina) return;
      var f = el.querySelectorAll("a,button"), pri = f[0], ult = f[f.length - 1];
      if (ev.shiftKey && document.activeElement === pri) { ev.preventDefault(); ult.focus(); }
      else if (!ev.shiftKey && document.activeElement === ult) { ev.preventDefault(); pri.focus(); }
    }
    document.addEventListener("keydown", tecla);
    x.addEventListener("click", cerrar);
    el.addEventListener("click", function (ev) {
      var a = ev.target.closest("a");
      if (a) contar(a.classList.contains("btn") ? "seguir" : "ver");
      if (a || ev.target === el) cerrar();
    });
  }

  // No interrumpe: si están escribiendo, con otra ventana abierta o en otra pestaña, espera.
  function intentar() {
    var a = document.activeElement;
    var ocupado = document.hidden || document.body.style.overflow === "hidden" ||
      // en móvil, dos avisos juntos taparían media pantalla
      (esquina && innerWidth < 700 && document.querySelector(".cookiebar")) ||
      (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
    if (ocupado) { setTimeout(intentar, 3000); return; }
    if (!prueba && visto()) return;
    abrir();
  }
  setTimeout(intentar, prueba ? 500 : 5000);
})();
