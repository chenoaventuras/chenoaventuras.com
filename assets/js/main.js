/* =========================================================================
   CHENO AVENTURAS — JS global
   - Menú responsive
   - Barra "¿Sabías que…?": 3 curiosidades que cambian cada día
   - Últimas publicaciones de Instagram (assets/data/instagram.json)
   - Animación de aparición al hacer scroll
   - Año dinámico y formularios de demostración
   ========================================================================= */
(function () {
  "use strict";

  // Llegada desde el buscador de escapadas: la página aparece fundiéndose.
  try {
    if (sessionStorage.getItem("chenoFade")) {
      sessionStorage.removeItem("chenoFade");
      document.documentElement.classList.add("cheno-fade");
    }
  } catch (e) {}

  document.documentElement.classList.add("js");

  /* ---------- Menú móvil ---------- */
  var nav = document.querySelector("[data-nav]");
  var toggle = document.querySelector("[data-nav-toggle]");
  if (nav && toggle) {
    toggle.addEventListener("click", function () {
      var open = nav.getAttribute("data-open") === "true";
      nav.setAttribute("data-open", String(!open));
      toggle.setAttribute("aria-expanded", String(!open));
    });
  }

  /* ---------- Curiosidades del hero ----------
     Cada día se muestran 3 curiosidades distintas, elegidas de forma
     determinista a partir de la fecha (mismo trío para todo el mundo ese día).
     La barra va alternando entre esas 3.
     Para añadir/editar: toca CURIOSIDADES abajo. Temas: ciudades españolas,
     cultura, fauna, pueblos, demografía... nunca nada ofensivo.
  ------------------------------------------------------------------- */
  var CURIOSIDADES = [
    "España es el país del mundo con más Reservas de la Biosfera de la UNESCO: más de 50.",
    "El Teide (3.715 m) es el pico más alto de España y el tercer mayor volcán del planeta medido desde su base.",
    "El acueducto de Segovia se levantó hace casi 2.000 años solo con encaje de sillares, sin argamasa.",
    "En España se hablan cuatro lenguas oficiales: castellano, catalán, gallego y euskera (más el aranés en su valle).",
    "El lince ibérico pasó de unos 100 ejemplares en 2002 a más de 2.000 dos décadas después.",
    "Doñana es uno de los mayores humedales de Europa y zona de paso de millones de aves migratorias.",
    "Setenil de las Bodegas (Cádiz) tiene calles enteras de casas construidas bajo la roca del desfiladero.",
    "La Alhambra de Granada es el monumento más visitado de España, con más de 2,7 millones de visitas al año.",
    "Almería alberga el único desierto de Europa continental, Tabernas, donde se rodaron cientos de wésterns.",
    "El quebrantahuesos es la única ave que se alimenta casi solo de huesos: los rompe dejándolos caer al vuelo.",
    "Las Casas Colgadas de Cuenca se asoman al vacío sobre la hoz del río Huécar.",
    "Las Médulas (León) son el paisaje que dejó la mayor mina de oro a cielo abierto del Imperio Romano.",
    "El buitre leonado casi desapareció de Europa; hoy España acoge alrededor del 90 % de la población europea.",
    "Ronda (Málaga) está partida por un tajo de más de 100 m que se cruza por el Puente Nuevo.",
    "El oso pardo cantábrico ronda ya los 370 ejemplares tras rozar la extinción en los años 90.",
    "La palabra “siesta” viene del latín “hora sexta”: el mediodía, cuando el calor obligaba a parar.",
    "El Guadalquivir es el único gran río navegable de España: los barcos llegan hasta Sevilla, a 80 km del mar.",
    "España tiene más de 8.100 municipios, y en más de la mitad viven menos de 1.000 personas.",
    "Una de cada tres personas en España vive en Andalucía o en Cataluña.",
    "Trevélez (Granada), a casi 1.500 m, es uno de los municipios más altos de la España peninsular.",
    "La Rioja tiene miles de huellas de dinosaurio repartidas por más de un centenar de yacimientos.",
    "El flamenco fue declarado Patrimonio Cultural Inmaterial de la Humanidad por la UNESCO en 2010.",
    "Genalguacil (Málaga) es un museo al aire libre: casi cada casa del pueblo expone obras de arte.",
    "Albarracín (Teruel) conserva abrigos con arte rupestre de miles de años, Patrimonio de la Humanidad.",
    "La cueva de Altamira (Cantabria) guarda pinturas de bisontes de hace más de 20.000 años.",
    "La sabina de El Hierro crece doblada hasta tocar el suelo por la fuerza constante del viento alisio.",
    "Madrid es una de las capitales más altas de Europa: está a unos 650 m sobre el nivel del mar.",
    "España suma unos 8.000 km de costa y más de 3.500 playas.",
    "El Camino de Santiago no es uno: son decenas de rutas; la Francesa recorre unos 770 km.",
    "Muchos pueblos del interior nacieron alrededor de un balneario y su “agua milagrosa”.",
    "La red “Los Pueblos más Bonitos de España” reúne más de un centenar de localidades de toda la península e islas.",
    "El casco viejo de San Sebastián y su playa de la Concha aparecen cada año entre las mejores playas urbanas del mundo.",
    "Cabo Fisterra, en Galicia, era para los romanos el “finis terrae”: el fin del mundo conocido.",
    "La Tomatina de Buñol (Valencia) lanza cada año unos 120.000 kilos de tomates en poco más de una hora.",
    "Frigiliana (Málaga) es de los pocos lugares de la Europa continental donde todavía se elabora miel de caña.",
    "En Atapuerca (Burgos) se han hallado restos humanos de hasta 1,2 millones de años, entre los más antiguos de Europa.",
    "El Parque Natural de las Sierras de Cazorla, Segura y Las Villas (Jaén) es el espacio protegido más grande de España, con más de 214.000 hectáreas.",
    "Ibiza es una de las pocas declaraciones “mixtas” de la UNESCO: reconoce a la vez su naturaleza y su cultura.",
    "España suma 50 lugares Patrimonio de la Humanidad, la quinta cifra más alta del mundo.",
    "Canarias va una hora por detrás de la península todo el año: comparte huso horario con Portugal y el Reino Unido.",
    "El desierto de Tabernas (Almería) se parece tanto a Marte que la ESA lo usa para probar los róveres que viajarán al planeta rojo.",
    "Las Salinas de Añana (Álava) llevan produciendo sal desde hace más de 7.000 años, una de las salinas en activo más antiguas del mundo.",
    "Úbeda y Baeza (Jaén) comparten un único título de Patrimonio de la Humanidad por su arquitectura renacentista.",
    "El faro de Fisterra marca, para muchos peregrinos, un final simbólico del Camino de Santiago más allá de la propia Compostela.",
    "España tiene la red de tren de alta velocidad más extensa de Europa y la segunda del mundo, solo por detrás de China.",
    "La playa de Rodas, en las Islas Cíes (Galicia), ha sido elegida varias veces mejor playa del mundo por medios internacionales.",
    "Peñíscola (Castellón) ha sido escenario de rodajes tan distintos como “El Cid” y “Juego de Tronos”.",
    "El Parque Nacional de Monfragüe (Cáceres) es uno de los mejores lugares de Europa para ver buitres negros y águilas imperiales en libertad.",
    "Baeza y Úbeda comparten arquitecto: Andrés de Vandelvira firmó buena parte de sus edificios renacentistas.",
    "España es el primer productor mundial de aceite de oliva, con el olivo cultivado en la península desde hace milenios.",
    "La dehesa, con encinas y alcornoques repartidos entre Extremadura, Andalucía y Castilla y León, sostiene la ganadería del cerdo ibérico.",
    "El toro de Osborne, la silueta negra que se ve junto a algunas carreteras, nació en 1956 como cartel publicitario de un brandy.",
    "El Bosque de Secuoyas de Cabezón de la Sal (Cantabria) se plantó en los años 40 con ejemplares traídos de California; hoy supera los 40 metros de altura.",
    "La Laguna de Gallocanta (Aragón) es la mayor laguna salada de interior de España y acoge cada otoño la mayor concentración de grullas migratorias de Europa.",
    "El Torcal de Antequera (Málaga) es uno de los paisajes kársticos más espectaculares de Europa, esculpido por la erosión durante millones de años.",
    "Las Hoces del Río Duratón (Segovia) forman un cañón de más de 20 km y refugian una de las mayores colonias de buitre leonado de España.",
    "El Camino Primitivo, que sale de Oviedo, está considerado el itinerario más antiguo del Camino de Santiago.",
    "Mérida conserva el teatro romano mejor conservado de España, todavía en uso para representaciones cada verano.",
    "El Bosque de Muniellos (Asturias) es una de las masas de robles autóctonos mejor conservadas de Europa, con acceso limitado para protegerlo.",
    "En Sanlúcar de Barrameda (Cádiz) se celebran carreras de caballos sobre la arena de la playa desde el siglo XIX.",
    "Según la tradición, el Monasterio de Santo Toribio de Liébana (Cantabria) guarda el mayor fragmento conocido de la Cruz de Cristo.",
    "El puente de Alcántara, sobre el río Tajo en Cáceres, lleva en pie casi 2.000 años y sigue soportando tráfico.",
    "El Hierro fue, durante siglos, el punto más occidental conocido de Europa y se usó como meridiano cero antes de Greenwich.",
    "Vejer de la Frontera (Cádiz) fue durante siglos un pueblo donde las mujeres salían a la calle cubiertas por completo con un manto negro.",
    "La Ruta del Cares, entre Asturias y León, discurre por una garganta excavada a mano por los canteros en el siglo XX.",
    "El Caminito del Rey (Málaga) pasó de ser considerado la ruta más peligrosa del mundo a una de las más seguras tras su reforma."
  ];

  /* ---------- Efemérides: "un día como hoy" ----------
     Hechos reales con fecha exacta (día y mes), relacionados con viajes,
     naturaleza y patrimonio de España. Si hoy coincide con alguna, sustituye
     a una de las curiosidades del pool general. Todas verificadas.
  ------------------------------------------------------------------- */
  var EFEMERIDES = [
    { m: 1, d: 11, y: 1999, text: "Un día como hoy de 1999 se declaraba el Parque Nacional de Sierra Nevada." },
    { m: 1, d: 22, y: 1954, text: "Un día como hoy de 1954 se creaba el Parque Nacional del Teide, en Tenerife." },
    { m: 3, d: 2, y: 2007, text: "Un día como hoy de 2007 se declaraba el Parque Nacional de Monfragüe, en Cáceres." },
    { m: 3, d: 19, y: 1882, text: "Un día como hoy de 1882 se colocaba la primera piedra de la Sagrada Familia de Barcelona." },
    { m: 3, d: 25, y: 1981, text: "Un día como hoy de 1981 se declaraba el Parque Nacional de Garajonay, en La Gomera." },
    { m: 3, d: 28, y: 2015, text: "Un día como hoy de 2015 reabría el Caminito del Rey (Málaga) tras su reforma." },
    { m: 4, d: 18, y: 2013, text: "Un día como hoy de 2013 se ampliaba la Reserva de la Biosfera de Doñana hasta casi 270.000 hectáreas." },
    { m: 5, d: 9, y: 1984, text: "Un día como hoy de 1984 la Mezquita-Catedral de Córdoba era declarada Patrimonio de la Humanidad." },
    { m: 6, d: 25, y: 2013, text: "Un día como hoy de 2013 se declaraba el Parque Nacional de la Sierra de Guadarrama." },
    { m: 7, d: 1, y: 2002, text: "Un día como hoy de 2002 se declaraba el Parque Nacional de las Islas Atlánticas de Galicia." },
    { m: 7, d: 1, y: 2021, text: "Un día como hoy de 2021 se declaraba el Parque Nacional de la Sierra de las Nieves, en Málaga." },
    { m: 7, d: 22, y: 1918, text: "Un día como hoy de 1918 nacía Covadonga, el primer parque nacional de España." },
    { m: 7, d: 23, y: 2003, text: "Un día como hoy de 2003 los conjuntos renacentistas de Úbeda y Baeza eran declarados Patrimonio de la Humanidad." },
    { m: 8, d: 8, y: 1879, text: "Un día como hoy de 1879 Marcelino Sanz de Sautuola daba a conocer las pinturas de la cueva de Altamira." },
    { m: 8, d: 9, y: 1974, text: "Un día como hoy de 1974 se creaba el Parque Nacional de Timanfaya, en Lanzarote." },
    { m: 8, d: 16, y: 1918, text: "Un día como hoy de 1918 se creaba el Parque Nacional de Ordesa, en el Pirineo aragonés." },
    { m: 9, d: 6, y: 1522, text: "Un día como hoy de 1522 Juan Sebastián Elcano llegaba a Sanlúcar de Barrameda, completando la primera vuelta al mundo." },
    { m: 9, d: 20, y: 1519, text: "Un día como hoy de 1519 la expedición de Magallanes y Elcano zarpaba de Sanlúcar de Barrameda hacia lo desconocido." },
    { m: 10, d: 12, y: 1492, text: "Un día como hoy de 1492 la expedición de Cristóbal Colón avistaba tierra en América." },
    { m: 10, d: 16, y: 1969, text: "Un día como hoy de 1969 se declaraba el Parque Nacional de Doñana." },
    { m: 10, d: 18, y: 1997, text: "Un día como hoy de 1997 abría sus puertas el Museo Guggenheim Bilbao." },
    { m: 10, d: 21, y: 1955, text: "Un día como hoy de 1955 se creaba el Parque Nacional de Aigüestortes i Estany de Sant Maurici, en el Pirineo catalán." },
    { m: 10, d: 23, y: 1987, text: "Un día como hoy de 1987 el Camino de Santiago era declarado primer Itinerario Cultural Europeo." },
    { m: 11, d: 2, y: 1984, text: "Un día como hoy de 1984 la Alhambra y el Generalife de Granada eran declarados Patrimonio de la Humanidad." },
    { m: 11, d: 20, y: 1995, text: "Un día como hoy de 1995 se declaraba el Parque Nacional de Cabañeros, en Castilla-La Mancha." },
    { m: 11, d: 26, y: 1986, text: "Un día como hoy de 1986 Toledo era declarada ciudad Patrimonio de la Humanidad." },
    { m: 12, d: 4, y: 1985, text: "Un día como hoy de 1985 la ciudad vieja de Santiago de Compostela era declarada Patrimonio de la Humanidad." },
    { m: 12, d: 6, y: 1985, text: "Un día como hoy de 1985 Segovia y Ávila eran declaradas Patrimonio de la Humanidad." },
    { m: 12, d: 6, y: 1996, text: "Un día como hoy de 1996 Cuenca era declarada ciudad Patrimonio de la Humanidad." }
  ];

  var bar = document.querySelector("[data-curiosbar]");
  var clock = document.querySelector("[data-curios-clock]");
  if (bar || clock) {
    var out = bar ? bar.querySelector(".curiosbar__text") : null;
    var pool = CURIOSIDADES;
    if (bar) {
      try {
        var fromAttr = bar.getAttribute("data-curiosidades");
        if (fromAttr) {
          var parsed = JSON.parse(fromAttr);
          if (Array.isArray(parsed) && parsed.length) pool = parsed;
        }
      } catch (e) { /* usa el pool por defecto */ }
    }

    // Índice de día LOCAL (mismo criterio que el cronómetro: cambia a medianoche).
    function localDay() {
      var m = new Date(); m.setHours(0, 0, 0, 0);
      return Math.round(m.getTime() / 86400000);
    }
    // Si hoy coincide con alguna efeméride real, la elegimos (determinista si
    // hubiera varias el mismo día) para dejar hueco a las curiosidades del pool.
    function todayEfemeride() {
      var now = new Date();
      var mm = now.getMonth() + 1, dd = now.getDate();
      var matches = [];
      for (var i = 0; i < EFEMERIDES.length; i++) {
        if (EFEMERIDES[i].m === mm && EFEMERIDES[i].d === dd) matches.push(EFEMERIDES[i]);
      }
      if (!matches.length) return null;
      return matches[localDay() % matches.length];
    }
    // Trío del día (determinista a partir de la fecha).
    function pickToday() {
      var day = localDay(), arr = [];
      var efem = todayEfemeride();
      var need = efem ? 2 : 3;
      for (var k = 0; k < Math.min(need, pool.length); k++) {
        arr.push(pool[((day * 3 + k) % pool.length + pool.length) % pool.length]);
      }
      if (efem) arr.unshift(efem.text);
      return arr;
    }

    var today = pickToday();
    var i = 0;
    if (out) {
      // Las 3 frases se apilan en la misma celda: la caja mide lo que la más
      // larga y la página no da saltos al pasar de 2 a 3 líneas.
      out.textContent = "";
      var items = today.map(function (t, k) {
        var s = document.createElement("span");
        s.className = "curiosbar__item" + (k === 0 ? " is-active" : "");
        s.textContent = t;
        if (k) s.setAttribute("aria-hidden", "true");
        out.appendChild(s);
        return s;
      });
      if (today.length > 1) {
        // primero la frase actual se desvanece y se desliza hacia la izquierda; cuando ya no se ve, entra la siguiente
        setInterval(function () {
          var old = items[i];
          old.classList.remove("is-active"); old.classList.add("is-leaving"); old.setAttribute("aria-hidden", "true");
          setTimeout(function () {
            old.classList.remove("is-leaving");
            i = (i + 1) % today.length;
            items[i].classList.add("is-active"); items[i].removeAttribute("aria-hidden");
          }, 520);
        }, 6000);
      }
    }

    // Cronómetro hasta las nuevas curiosidades (próxima medianoche local).
    if (clock) {
      var pad = function (n) { return (n < 10 ? "0" : "") + n; };
      var tick = function () {
        var now = new Date();
        var next = new Date(now); next.setHours(24, 0, 0, 0);
        var diff = next - now;
        if (diff <= 0) {                 // ha cambiado el día: nuevo trío
          today = pickToday(); i = 0;
          if (out) out.textContent = today[0];
          diff = 0;
        }
        var s = Math.floor(diff / 1000);
        clock.textContent =
          pad(Math.floor(s / 3600)) + ":" + pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60);
      };
      tick();
      setInterval(tick, 1000);
    }
  }

  /* ---------- Aparición al hacer scroll ----------
     Elementos con .reveal (bloques) y .reveal--media (imágenes con zoom-out).
     Se puede volver a escanear tras inyectar contenido nuevo (ver Instagram).
  ------------------------------------------------------------------- */
  var REVEAL_SEL = ".reveal, .reveal--media";
  var io = ("IntersectionObserver" in window)
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px 200px 0px", threshold: 0.01 })
    : null;

  function revealScan(root) {
    var els = (root || document).querySelectorAll(REVEAL_SEL);
    if (io) { els.forEach(function (el) { io.observe(el); }); }
    else { els.forEach(function (el) { el.classList.add("is-visible"); }); }
  }
  revealScan(document);
  // Red de seguridad: si el observer no dispara, muestra todo.
  setTimeout(function () {
    document.querySelectorAll(REVEAL_SEL).forEach(function (el) { el.classList.add("is-visible"); });
  }, 3000);

  /* ---------- Últimas publicaciones de Instagram ----------
     Lee assets/data/instagram.json, que actualiza a diario una GitHub Action
     (.github/workflows/instagram.yml). Si no hay datos, se queda el contenido
     de ejemplo que ya está en el HTML.
  ------------------------------------------------------------------- */
  /* ---------- Modal: reproduce el reel/publicación de Instagram sin salir
     de la web (el vídeo lo sirve Instagram, así que las reproducciones
     siguen contando ahí). ---------- */
  var igModal, igModalBox;
  function ensureIgModal() {
    if (igModal) return;
    igModal = document.createElement("div");
    igModal.className = "ig-modal";
    igModal.hidden = true;
    igModal.innerHTML =
      '<button type="button" class="ig-modal__close" aria-label="Cerrar">&times;</button>' +
      '<div class="ig-modal__box"></div>';
    document.body.appendChild(igModal);
    igModalBox = igModal.querySelector(".ig-modal__box");
    igModal.addEventListener("click", function (ev) {
      if (ev.target === igModal) closeIgModal();
    });
    igModal.querySelector(".ig-modal__close").addEventListener("click", closeIgModal);
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && igModal && !igModal.hidden) closeIgModal();
    });
  }
  function closeIgModal() {
    if (!igModal) return;
    igModal.hidden = true;
    igModalBox.innerHTML = "";
    document.body.style.overflow = "";
  }
  function openIgModal(permalink) {
    ensureIgModal();
    igModal.hidden = false;
    document.body.style.overflow = "hidden";
    // Construido con el DOM (no innerHTML) para que el permalink, aunque
    // venga de fuera (assets/data/instagram.json), no pueda inyectar HTML.
    igModalBox.innerHTML = "";
    var quote = document.createElement("blockquote");
    quote.className = "instagram-media";
    quote.setAttribute("data-instgrm-captioned", "");
    quote.setAttribute("data-instgrm-permalink", permalink);
    quote.setAttribute("data-instgrm-version", "14");
    quote.style.margin = "0";
    var loading = document.createElement("div");
    loading.className = "ig-modal__loading";
    var link = document.createElement("a");
    link.href = permalink;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "Cargando publicación de Instagram…";
    loading.appendChild(link);
    quote.appendChild(loading);
    igModalBox.appendChild(quote);
    function process() {
      if (window.instgrm && window.instgrm.Embeds) window.instgrm.Embeds.process();
    }
    if (window.instgrm && window.instgrm.Embeds) {
      process();
    } else {
      var existing = document.getElementById("ig-embed-script");
      if (existing) {
        existing.addEventListener("load", process);
      } else {
        var s = document.createElement("script");
        s.id = "ig-embed-script";
        s.async = true;
        s.src = "https://www.instagram.com/embed.js";
        s.addEventListener("load", process);
        document.body.appendChild(s);
      }
    }
  }

  /* ---------- Enlaces dentro de los posts del blog ----------
     Los reels/publicaciones de Instagram se abren con el mismo modal que
     usa la sección de Aventuras (sin salir de la web), y los de Google Maps
     con un mapa embebido en un modal equivalente. Un enlace con la clase
     "ig-external" (p. ej. el CTA del post del dron) se libra del modal y
     abre Instagram de verdad, tal y como se pide en ese caso concreto.
  ------------------------------------------------------------------- */
  var mapModal, mapModalBox;
  function ensureMapModal() {
    if (mapModal) return;
    mapModal = document.createElement("div");
    mapModal.className = "ig-modal map-modal";
    mapModal.hidden = true;
    mapModal.innerHTML =
      '<button type="button" class="ig-modal__close" aria-label="Cerrar">&times;</button>' +
      '<div class="ig-modal__box"></div>';
    document.body.appendChild(mapModal);
    mapModalBox = mapModal.querySelector(".ig-modal__box");
    mapModal.addEventListener("click", function (ev) {
      if (ev.target === mapModal) closeMapModal();
    });
    mapModal.querySelector(".ig-modal__close").addEventListener("click", closeMapModal);
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && mapModal && !mapModal.hidden) closeMapModal();
    });
  }
  function closeMapModal() {
    if (!mapModal) return;
    mapModal.hidden = true;
    mapModalBox.innerHTML = "";
    document.body.style.overflow = "";
  }
  function openMapModal(mapsUrl) {
    ensureMapModal();
    mapModal.hidden = false;
    document.body.style.overflow = "hidden";
    var query = "";
    try { query = new URL(mapsUrl).searchParams.get("query") || ""; } catch (e) { /* URL no válida, sin query */ }
    var embedSrc = "https://www.google.com/maps?q=" + encodeURIComponent(query) + "&output=embed";
    mapModalBox.innerHTML =
      '<iframe src="' + embedSrc + '" class="map-modal__frame" loading="lazy" ' +
      'referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>';
  }

  var articleLinks = document.querySelectorAll(".article__body a[href]");
  for (var al = 0; al < articleLinks.length; al++) {
    (function (a) {
      var href = a.getAttribute("href") || "";
      if (a.classList.contains("ig-external")) return;
      if (/instagram\.com\/(reel|p)\//.test(href)) {
        a.addEventListener("click", function (ev) {
          ev.preventDefault();
          openIgModal(href);
        });
      } else if (/google\.[a-z.]+\/maps/.test(href)) {
        a.addEventListener("click", function (ev) {
          ev.preventDefault();
          openMapModal(href);
        });
      }
    })(articleLinks[al]);
  }

  var igWraps = document.querySelectorAll("[data-ig-posts]");
  if (igWraps.length && window.fetch) {
    function igCard(p, firstLineOnly) {
      if (!p || !p.permalink) return null;
      var a = document.createElement("a");
      a.className = "placecard reveal reveal--media";
      a.href = p.permalink;
      a.rel = "noopener";
      a.addEventListener("click", function (ev) {
        ev.preventDefault();
        openIgModal(p.permalink);
      });
      var img = document.createElement("img");
      img.src = p.thumb || p.image || "assets/img/blog/cola-de-caballo.webp";
      img.alt = p.caption
        ? p.caption.replace(/\s+/g, " ").slice(0, 100)
        : "Publicación de Chenoaventuras en Instagram";
      if (p.pos) img.style.objectPosition = p.pos;
      img.loading = "lazy";
      img.decoding = "async";
      img.width = 600;
      img.height = 600;
      var body = document.createElement("div");
      body.className = "placecard__body";
      var span = document.createElement("span");
      var caption = "Ver en Instagram";
      if (p.caption) {
        caption = firstLineOnly
          ? p.caption.split("\n")[0].trim()
          : p.caption.replace(/\s+/g, " ").slice(0, 60) + "…";
      }
      span.textContent = caption;
      body.appendChild(span);
      a.appendChild(img);
      a.appendChild(body);
      return a;
    }

    fetch("assets/data/instagram.json", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        var posts = data && Array.isArray(data.posts) ? data.posts : (Array.isArray(data) ? data : null);
        if (!posts || !posts.length) return;
        igWraps.forEach(function (igWrap) {
          // data-ig-posts="all" -> todas las publicaciones (con "Ver más" cargando
          // de "data-ig-step" en "data-ig-step"); si no, solo las 3 últimas.
          var isAll = igWrap.getAttribute("data-ig-posts") === "all";
          var pageSize = isAll ? (Number(igWrap.getAttribute("data-ig-page-size")) || 9) : 4;
          var step = Number(igWrap.getAttribute("data-ig-step")) || 3;
          var moreWrap = igWrap.parentElement ? igWrap.parentElement.querySelector("[data-ig-more-wrap]") : null;
          var moreBtn = moreWrap ? moreWrap.querySelector("[data-ig-more]") : null;
          var shown = 0;
          // "Lo último" (no "all") solo muestra las marcadas con home:true (lista cerrada en scripts/fetch-instagram.mjs).
          var list = isAll ? posts : posts.filter(function (p) { return p.home === true; });

          function renderNext(n) {
            list.slice(shown, shown + n).forEach(function (p) {
              var card = igCard(p, isAll);
              if (card) igWrap.appendChild(card);
            });
            shown = Math.min(shown + n, list.length);
            revealScan(igWrap);
            if (moreWrap) moreWrap.hidden = shown >= list.length;
          }

          igWrap.innerHTML = "";
          renderNext(pageSize);
          if (moreBtn) {
            moreBtn.addEventListener("click", function () { renderNext(step); });
          }
        });
      })
      .catch(function () { /* deja el contenido de ejemplo */ });
  }

  /* ---------- Carrusel de Instagram (inicio) ----------
     Carrusel en 3D: la publicación activa al frente y las vecinas giradas a
     los lados; gira solo a ritmo constante. Lee assets/data/instagram.json.
  ------------------------------------------------------------------- */
  var flow = document.querySelector("[data-ig-flow]");
  if (flow && window.fetch) {
    var flowStage = flow.querySelector("[data-igflow-stage]");
    var flowDots = flow.querySelector("[data-igflow-dots]");


    fetch("assets/data/instagram.json", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        var posts = data && Array.isArray(data.posts) ? data.posts : (Array.isArray(data) ? data : null);
        if (!posts) return;
        posts = posts.filter(function (p) { return p && p.permalink && p.home === true; }).slice(0, 7);
        if (!posts.length) return;
        var n = posts.length, active = -1;
        // Giro continuo: "pos" avanza a ritmo constante (SPEED tarjetas por
        // segundo). Con el ratón encima se para; con flechas, puntos o
        // deslizando, va a esa tarjeta y se queda quieto PAUSE ms.
        var SPEED = 0.16, PAUSE = 5000;
        var pos = 0, target = null, pausedUntil = 0, hovering = false, last = 0;
        var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        var cards = posts.map(function (p, i) {
          var a = document.createElement("a");
          a.className = "igflow__card";
          a.href = p.permalink;
          a.rel = "noopener";
          var img = document.createElement("img");
          img.src = p.thumb || p.image;
          img.alt = p.caption ? p.caption.replace(/\s+/g, " ").slice(0, 100) : "Publicación de Chenoaventuras en Instagram";
          if (p.pos) img.style.objectPosition = p.pos;
          img.loading = i < 3 ? "eager" : "lazy";
          img.decoding = "async";
          a.appendChild(img);
          a.addEventListener("click", function (ev) {
            ev.preventDefault();
            if (i === active) openIgModal(p.permalink); else go(i);
          });
          flowStage.appendChild(a);
          var dot = document.createElement("button");
          dot.type = "button";
          dot.className = "igflow__dot";
          dot.setAttribute("aria-label", "Publicación " + (i + 1));
          dot.addEventListener("click", function () { go(i); });
          flowDots.appendChild(dot);
          return a;
        });
        var dots = flowDots.children;

        function wrap(d) { d = ((d % n) + n) % n; return d > n / 2 ? d - n : d; }
        function render() {
          var now = Math.round(((pos % n) + n) % n) % n;
          cards.forEach(function (c, i) {
            var d = wrap(i - pos), ad = Math.abs(d);
            c.style.setProperty("--d", d.toFixed(4));
            c.style.setProperty("--ad", ad.toFixed(4));
            c.style.zIndex = Math.round(20 - ad * 4);
            c.style.opacity = ad <= 2 ? 1 - ad * 0.18 : Math.max(0, (2.5 - ad) * 2 * 0.64);
            c.style.pointerEvents = ad > 2.2 ? "none" : "";
          });
          if (now !== active) {
            active = now;
            cards.forEach(function (c, i) {
              c.classList.toggle("is-active", i === active);
              c.setAttribute("aria-hidden", i === active ? "false" : "true");
              c.tabIndex = i === active ? 0 : -1;
              dots[i].classList.toggle("is-active", i === active);
            });
          }
        }
        // Va a la tarjeta i por el camino más corto.
        function go(i) {
          target = pos + wrap(i - pos);
          pausedUntil = Infinity;
        }
        function tick(t) {
          var dt = last ? Math.min((t - last) / 1000, 0.1) : 0;
          last = t;
          if (target !== null) {
            pos += (target - pos) * Math.min(1, dt * 5);
            if (Math.abs(target - pos) < 0.002) {
              pos = target; target = null;
              pausedUntil = hovering ? Infinity : performance.now() + PAUSE;
            }
          } else if (!still && !hovering && t > pausedUntil) {
            pos += SPEED * dt;
          }
          render();
          requestAnimationFrame(tick);
        }

        flow.querySelector("[data-igflow-prev]").addEventListener("click", function () { go(Math.round(pos) - 1); });
        flow.querySelector("[data-igflow-next]").addEventListener("click", function () { go(Math.round(pos) + 1); });
        flow.addEventListener("keydown", function (ev) {
          if (ev.key === "ArrowLeft") go(Math.round(pos) - 1);
          if (ev.key === "ArrowRight") go(Math.round(pos) + 1);
        });
        // Ratón encima: se centra en la tarjeta más cercana y se queda quieto.
        flowStage.addEventListener("mouseenter", function () { hovering = true; go(Math.round(pos)); });
        flowStage.addEventListener("mouseleave", function () {
          hovering = false;
          if (target === null) pausedUntil = performance.now();
        });
        // Deslizar con el dedo en el móvil.
        var x0 = null;
        flowStage.addEventListener("touchstart", function (ev) { x0 = ev.touches[0].clientX; }, { passive: true });
        flowStage.addEventListener("touchend", function (ev) {
          if (x0 === null) return;
          var dx = ev.changedTouches[0].clientX - x0;
          if (Math.abs(dx) > 40) go(Math.round(pos) + (dx < 0 ? 1 : -1));
          x0 = null;
        });

        flow.classList.add("is-ready");
        render();
        requestAnimationFrame(tick);
      })
      .catch(function () { /* sin datos: se queda el texto por defecto */ });
  }

  /* ---------- Regalo de «Descuentos»: confeti y la cara con dinero ---------- */
  document.querySelectorAll("[data-gift]").forEach(function (gift) {
    gift.addEventListener("click", function () {
      var r = gift.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var colors = ["#eab308", "#f6c945", "#3f6d9e", "#77854f", "#e4572e", "#ffffff"];
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      for (var i = 0; i < (reduce ? 0 : 70); i++) {
        var c = document.createElement("i");
        c.className = "confeti";
        var ang = Math.random() * Math.PI * 2, dist = 80 + Math.random() * 220;
        c.style.left = cx + "px";
        c.style.top = cy + "px";
        c.style.background = colors[i % colors.length];
        c.style.setProperty("--x", (Math.cos(ang) * dist).toFixed(0) + "px");
        c.style.setProperty("--y", (Math.sin(ang) * dist - 120).toFixed(0) + "px");
        c.style.setProperty("--r", (Math.random() * 720 - 360).toFixed(0) + "deg");
        c.style.animationDuration = (900 + Math.random() * 700).toFixed(0) + "ms";
        document.body.appendChild(c);
        c.addEventListener("animationend", function () { this.remove(); });
      }
      var face = document.createElement("span");
      face.className = "gift-face";
      face.textContent = "🤑";
      face.style.left = cx + "px";
      face.style.top = cy + "px";
      document.body.appendChild(face);
      face.addEventListener("animationend", function () { face.remove(); });
      gift.classList.remove("is-open");
      void gift.offsetWidth;
      gift.classList.add("is-open");
    });
  });

  /* ---------- Antispam de los formularios ----------
     Campo trampa "cheno_hp" invisible (solo lo rellenan los bots) y tiempo desde
     que se abrió la página: el servidor descarta los envíos sospechosos. */
  var pageOpenedAt = Date.now();
  function addTrap(f) {
    if (f.querySelector('input[name="cheno_hp"]')) return;
    var trap = document.createElement("input");
    trap.type = "text"; trap.name = "cheno_hp"; trap.tabIndex = -1; trap.autocomplete = "off";
    trap.setAttribute("aria-hidden", "true");
    trap.style.cssText = "position:absolute;left:-9999px;width:1px;height:1px;opacity:0;";
    f.appendChild(trap);
  }
  function antiSpam(f) {
    var trap = f.querySelector('input[name="cheno_hp"]');
    return { cheno_hp: trap ? trap.value : "", t: Date.now() - pageOpenedAt };
  }

  /* ---------- Página de guías (móvil): el desplegable salta a la comunidad elegida ---------- */
  var zonaSel = document.querySelector("[data-guias-zona]");
  if (zonaSel) {
    zonaSel.addEventListener("change", function () {
      var el = zonaSel.value && document.getElementById(zonaSel.value);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      zonaSel.value = "";
    });
  }

  /* ---------- Página de guías: «Quiero la guía» despliega el formulario ---------- */
  document.querySelectorAll("[data-guide-open]").forEach(function (b) {
    b.addEventListener("click", function () {
      var panel = b.closest(".guideitem").querySelector("[data-guide-box]");
      var open = panel.hidden;
      // solo una guía abierta a la vez: se cierran las demás
      document.querySelectorAll(".guideitem [data-guide-box]").forEach(function (other) {
        if (other === panel || other.hidden) return;
        other.hidden = true;
        var ob = other.closest(".guideitem").querySelector("[data-guide-open]");
        if (ob) ob.setAttribute("aria-expanded", "false");
      });
      panel.hidden = !open;
      b.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) { var i = panel.querySelector("input[type=email]"); if (i) i.focus(); }
    });
  });

  /* ---------- Descarga de guía en PDF a cambio del email ---------- */
  document.querySelectorAll("form[data-guide-source]").forEach(function (f) {
    addTrap(f);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var box = f.closest("[data-guide-box]") || f.parentElement;
      var msg = box.querySelector("[data-guide-msg]");
      var btn = f.querySelector("button[type=submit]");
      var emailInput = f.querySelector('input[type="email"]');
      if (btn) btn.disabled = true;
      fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.assign({
          email: emailInput ? emailInput.value : "",
          source: f.getAttribute("data-guide-source") || ""
        }, antiSpam(f))),
      })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, json: j }; }); })
        .then(function (res) {
          if (msg) { msg.hidden = false; msg.style.color = res.ok ? "" : "#ffb4a9"; }
          if (res.ok) {
            f.hidden = true;
            var legal = box.querySelector(".guidebox__legal");
            if (legal) legal.hidden = true;
            var d = res.json || {};
            var mail = emailInput ? emailInput.value.trim() : "";
            if (msg) {
              // «Te hemos enviado un correo a <email en amarillo>…» + aviso de spam
              msg.textContent = "";
              var linea = function (antes, despues) {
                msg.appendChild(document.createTextNode(antes));
                var em = document.createElement("strong");
                em.className = "guidebox__email";
                em.textContent = mail;
                msg.appendChild(em);
                msg.appendChild(document.createTextNode(despues));
              };
              var spam = function () {
                var s = document.createElement("span");
                s.className = "guidebox__spam";
                s.textContent = "⚠️ Si no lo ves, revisa la carpeta de spam.";
                msg.appendChild(document.createElement("br"));
                msg.appendChild(s);
              };
              if (d.confirm) {
                linea("Te hemos enviado un correo a ", ". Pulsa el botón del correo y recibirás tu guía.");
                spam();
              } else if (d.already) {
                linea("Esta guía ya te la enviamos antes a ", ". Búscala en tu correo.");
                spam();
              } else if (d.sent) {
                linea("Te hemos enviado la guía a ", ".");
                spam();
              } else {
                msg.textContent = "¡Listo! Te has apuntado a la newsletter.";
              }
            }
          } else {
            if (msg) msg.textContent = (res.json && res.json.error) || "No se pudo enviar. Inténtalo de nuevo.";
            if (btn) btn.disabled = false;
          }
        })
        .catch(function () {
          if (msg) { msg.hidden = false; msg.style.color = "#ffb4a9"; msg.textContent = "No se pudo enviar. Inténtalo de nuevo."; }
          if (btn) btn.disabled = false;
        });
    });
  });

  /* ---------- Hero: alterna entre varias fotos cada 5 s ---------- */
  var heroRot = document.querySelector("[data-hero-rotate]");
  var heroReduce =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (heroRot && !heroReduce) {
    var heroImgs = [].slice.call(heroRot.querySelectorAll("img"));
    Promise.all(
      heroImgs.map(function (im) {
        return new Promise(function (res) {
          if (im.complete) return res();
          im.addEventListener("load", res, { once: true });
          im.addEventListener("error", res, { once: true });
        });
      })
    ).then(function () {
      // descarta las que no hayan cargado (p. ej. el archivo aún no existe)
      heroImgs.forEach(function (im) {
        if (im.naturalWidth === 0) im.remove();
      });
      var live = heroImgs.filter(function (im) {
        return im.naturalWidth > 0;
      });
      if (live.length < 2) return;
      heroRot.classList.add("js-rotate");
      var idx = 0;
      live[0].classList.add("is-on");
      setInterval(function () {
        live[idx].classList.remove("is-on");
        idx = (idx + 1) % live.length;
        live[idx].classList.add("is-on");
      }, 7000);
    });
  }

  /* ---------- Senderista: ciclo de fotogramas + sigue el corte del papel roto ---------- */
  var hiker = document.querySelector(".hiker");
  var hikerInner = hiker && hiker.querySelector(".hiker__inner");
  if (hiker && hikerInner && !heroReduce) {
    var hFrames = [].slice.call(hikerInner.querySelectorAll("img"));
    if (hFrames.length) {
      var hIdx = 0;
      hFrames[0].classList.add("on");
      setInterval(function () {
        hFrames[hIdx].classList.remove("on");
        hIdx = (hIdx + 1) % hFrames.length;
        hFrames[hIdx].classList.add("on");
      }, 125);
    }

    // Perfil del borde (assets/img/edges/torn-paper.svg), viewBox 1200x34.
    var EDGE = [
      [0, 15], [24, 19], [47, 9], [72, 17], [98, 7], [128, 18], [156, 10],
      [188, 20], [214, 9], [246, 17], [278, 6], [312, 16], [342, 11], [374, 21],
      [404, 9], [436, 17], [470, 7], [500, 18], [532, 8], [566, 17], [598, 6],
      [632, 15], [664, 10], [698, 19], [728, 8], [762, 16], [794, 6], [828, 17],
      [860, 7], [892, 16], [924, 11], [958, 19], [988, 8], [1020, 16], [1052, 6],
      [1086, 17], [1118, 9], [1150, 18], [1178, 10], [1200, 15]
    ];
    var TILE = 1200, VALLEY = 21; // y máximo del perfil = punto más bajo
    function edgeY(px) {
      for (var i = 0; i < EDGE.length - 1; i++) {
        if (px >= EDGE[i][0] && px <= EDGE[i + 1][0]) {
          var t = (px - EDGE[i][0]) / (EDGE[i + 1][0] - EDGE[i][0]);
          return EDGE[i][1] + t * (EDGE[i + 1][1] - EDGE[i][1]);
        }
      }
      return EDGE[EDGE.length - 1][1];
    }
    var heroEl = hiker.parentElement;
    var MARGIN = Math.max(hiker.offsetWidth + 16, 70);   // px fuera de pantalla antes de reaparecer
    var dir = 1;                      // 1 = hacia la derecha, -1 = hacia la izquierda
    var posX = -hiker.offsetWidth * 0.3;   // empieza pegado al borde izquierdo: entra a su paso normal y se ve en medio segundo
    var last = null;
    // En Contacto el muñeco está lejos de la cabecera: al llegar a él por primera vez, ya aparece a la vista.
    if (hiker.hasAttribute("data-flat") && "IntersectionObserver" in window) {
      var primera = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { posX = -hiker.offsetWidth * 0.3; primera.disconnect(); }
      });
      primera.observe(heroEl);
    }

    // Al pulsar el senderista, se da la vuelta.
    hiker.addEventListener("click", function () {
      dir = -dir;
    });

    (function follow(ts) {
      var her = heroEl.getBoundingClientRect();
      var heroW = her.width;
      if (last == null) last = ts || 0;
      var dt = Math.min(((ts || 0) - last) / 1000, 0.05); // s, con tope anti-saltos
      last = ts || 0;

      var speed = Math.max((heroW + 2 * MARGIN) / 30, 46); // ~30 s de lado a lado en ordenador; en móvil, al menos 46 px/s
      posX += dir * speed * dt;
      if (dir > 0 && posX > heroW + MARGIN) posX = -MARGIN;
      else if (dir < 0 && posX < -MARGIN) posX = heroW + MARGIN;
      hiker.style.transform = "translateX(" + posX + "px)";

      // Altura: seguir el corte del papel roto (patrón repeat-x centrado).
      var footX = her.left + posX + hiker.offsetWidth / 2;
      var origin = her.left + heroW / 2 - TILE / 2;
      var px = (((footX - origin) % TILE) + TILE) % TILE;
      var lift = hiker.hasAttribute("data-flat") ? 0 : VALLEY - edgeY(px); // 0 en el valle, ~15 en la cresta (en línea recta, siempre 0)
      hikerInner.style.transform =
        "translateY(" + -lift + "px) scaleX(" + dir + ")";

      requestAnimationFrame(follow);
    })();
  }

  /* ---------- Secreto: el foco de la imagen de "Equipo con el que viajo" ----------
     Pulsar alterna: normal <-> super encendido. */
  var focoBtn = document.querySelector(".focofx");
  if (focoBtn) {
    var focoBox = focoBtn.closest(".split__media");
    focoBtn.addEventListener("click", function () {
      focoBox.classList.toggle("is-foco-on");
    });
  }

  /* ---------- Libros de guías (inicio): tres guías de ejemplo. La del centro se hojea con cada
     clic (3 hojas; al pasar la tercera aparece «Ver todas las guías» y el clic siguiente la cierra).
     Si pulsan una de las de atrás, pasa al centro y se abre. Al abrirse una, las otras se ocultan. ---------- */
  var stack = document.querySelector("[data-bookstack]");
  if (stack) {
    var makeBook = function (wrap) {
      var bookBtn = wrap.querySelector("[data-book]");
      var cta = wrap.querySelector("[data-book-cta]");
      var leaves = [].slice.call(bookBtn.querySelectorAll("[data-leaf]"));
      var B = { wrap: wrap, btn: bookBtn, flipped: 0, busy: false };
      // posición de cada hoja: Z y z-index fijos según su sitio en la pila (la portada arriba cuando está cerrado)
      var place = function (i, isF, top) {
        var l = leaves[i];
        l.style.zIndex = top ? 100 : (isF ? i + 1 : leaves.length - i);
        l.style.transform = "translateZ(" + (isF ? i * 1.2 : (leaves.length - i) * 1.2) + "px) rotateY(" + (isF ? -180 : 0) + "deg)";
      };
      var layout = function () {
        leaves.forEach(function (l, i) { place(i, i < B.flipped, false); });
        if (cta) cta.tabIndex = B.flipped === leaves.length ? 0 : -1;
      };
      // las páginas se cargan y decodifican de antemano para que no haya un fotograma en blanco al pasarlas
      B.preload = function () {
        [].slice.call(bookBtn.querySelectorAll("img")).forEach(function (im) {
          im.loading = "eager";
          if (im.decode) im.decode().catch(function () {});
        });
      };
      B.isOpen = function () { return B.flipped > 0; };
      B.close = function (done) {
        B.busy = true;
        wrap.classList.remove("is-open");
        if (cta) cta.tabIndex = -1;
        for (var i = leaves.length - 1; i >= 0; i--) {
          (function (idx) {
            setTimeout(function () { place(idx, false, false); }, (leaves.length - 1 - idx) * 90);
          })(i);
        }
        setTimeout(function () { B.flipped = 0; layout(); B.busy = false; if (done) done(); }, 1100);
      };
      B.step = function () {
        if (B.busy) return;
        if (B.flipped < leaves.length) {
          wrap.classList.add("is-open");
          var n = B.flipped;
          B.flipped++;
          B.busy = true;
          place(n, true, true);
          setTimeout(function () { layout(); B.busy = false; }, 760);
        } else {
          B.close();
        }
      };
      layout();
      return B;
    };
    var bookHint = document.querySelector(".guiasinicio__hint");
    var HINT_OPEN = "Pulsa aquí o fuera de la guía para cerrarla", HINT_CLOSED = bookHint ? bookHint.textContent : "";
    var syncHint = function () {
      if (!bookHint) return;
      var open = books.some(function (b) { return b.isOpen(); });
      bookHint.textContent = open ? HINT_OPEN : HINT_CLOSED;
      bookHint.classList.toggle("is-cerrar", open);
    };
    var books = [].slice.call(stack.querySelectorAll("[data-bookwrap]")).map(makeBook);
    setInterval(syncHint, 250);
    var center = function () { return books.filter(function (b) { return b.wrap.getAttribute("data-pos") === "center"; })[0]; };
    var bringFront = function (target) {
      var cur = center();
      if (!cur || cur.busy || target.busy) return;
      var swap = function () {
        var pos = target.wrap.getAttribute("data-pos");
        cur.wrap.setAttribute("data-pos", pos);
        target.wrap.setAttribute("data-pos", "center");
        target.preload();
        // cuando ya está delante, se abre
        setTimeout(function () { target.step(); }, 650);
      };
      if (cur.isOpen()) cur.close(swap); else swap();
    };
    books.forEach(function (b) {
      b.btn.addEventListener("click", function () {
        stack.classList.add("is-tocado");
        if (b.wrap.getAttribute("data-pos") === "center") b.step(); else bringFront(b);
      });
    });
    // pulsar fuera de la guía abierta (o Escape) la cierra
    document.addEventListener("click", function (ev) {
      var cur = center();
      if (!cur || !cur.isOpen() || cur.busy || cur.wrap.contains(ev.target)) return;
      cur.close();
    });
    document.addEventListener("keydown", function (ev) {
      var cur = center();
      if (ev.key === "Escape" && cur && cur.isOpen() && !cur.busy) cur.close();
    });
    // se cargan todas las páginas un poco después de entrar, para que al pulsar no haya huecos
    setTimeout(function () { books.forEach(function (b) { b.preload(); }); }, 2500);
  }

  /* ---------- Mensaje directo de Instagram: deja copiado el texto, avisa y abre el chat ---------- */
  document.querySelectorAll("[data-ig-dm]").forEach(function (a) {
    a.addEventListener("click", function (ev) {
      var txt = a.getAttribute("data-ig-dm");
      try { navigator.clipboard && navigator.clipboard.writeText(txt); } catch (e) { /* sin portapapeles */ }
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return;     // abrir en pestaña nueva: que haga lo normal
      ev.preventDefault();
      var t = document.querySelector(".igtoast");
      if (!t) { t = document.createElement("div"); t.className = "igtoast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
      t.innerHTML = "✅ Texto copiado:<br><b>«" + txt + "»</b><br>Pégalo en el chat de Instagram";
      void t.offsetWidth; t.classList.add("is-on");
      // se abre el chat en esta misma pestaña tras leer el aviso (así el aviso no queda escondido en otra pestaña)
      setTimeout(function () { window.location.href = a.href; }, 2300);
    });
  });

  /* ---------- Año dinámico ---------- */
  var y = document.querySelector("[data-year]");
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- Formularios: contacto (/api/contact) y newsletter (/api/subscribe) ---------- */
  document.querySelectorAll("form[data-demo]").forEach(function (f) {
    var isSubscribe = f.classList.contains("subscribe");
    var endpoint = isSubscribe ? "/api/subscribe" : "/api/contact";
    addTrap(f);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var msg = f.querySelector("[data-demo-msg]") ||
        (f.parentElement && f.parentElement.querySelector("[data-demo-msg]"));
      var btn = f.querySelector("button[type=submit]");
      var data;
      if (isSubscribe) {
        var emailInput = f.querySelector('input[type="email"]');
        data = { email: emailInput ? emailInput.value : "" };
      } else {
        data = {};
        // campos repetidos (p. ej. varios motivos marcados) se juntan en uno
        new FormData(f).forEach(function (v, k) { if (k !== "cheno_hp") data[k] = data[k] ? data[k] + ", " + v : v; });
      }
      data = Object.assign(data, antiSpam(f));
      if (btn) btn.disabled = true;
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, json: j }; }); })
        .then(function (res) {
          if (msg) {
            msg.hidden = false;
            msg.style.color = res.ok ? "" : "#b3261e";
            msg.textContent = res.ok
              ? (isSubscribe
                  ? (res.json && res.json.confirm ? "¡Casi! Revisa tu correo y confirma tu suscripción." : "¡A la aventura! Ya eres parte de la comunidad.")
                  : "¡Mensaje enviado! Te contesto pronto.")
              : "Ha habido un error. Prueba de nuevo o escríbeme a chenoaventuras@gmail.com.";
          }
          if (res.ok) {
            f.reset();
            if (isSubscribe && btn) {
              var originalText = btn.textContent;
              btn.textContent = "¡Listo!";
              btn.classList.remove("btn--light");
              btn.classList.add("btn--gold");
              setTimeout(function () {
                btn.textContent = originalText;
                btn.classList.remove("btn--gold");
                btn.classList.add("btn--light");
                btn.disabled = false;
              }, 5000);
              return; // se queda deshabilitado esos 5 s, ya no hace falta reenviar
            }
          }
          if (btn) btn.disabled = false;
        })
        .catch(function () {
          if (msg) {
            msg.hidden = false;
            msg.style.color = "#b3261e";
            msg.textContent = "Ha habido un error. Prueba de nuevo o escríbeme a chenoaventuras@gmail.com.";
          }
          if (btn) btn.disabled = false;
        });
    });
  });

  /* ---------- Tarjetas de descuento: giro 180º ---------- */
  // En escritorio el giro es por :hover (CSS). En pantallas táctiles, al tocar;
  // y si pasan 10 s sin volver a tocar, se gira sola de vuelta.
  document.querySelectorAll(".dealgrid .deal").forEach(function (d) {
    var flipBackTimer = null;
    d.addEventListener("click", function (e) {
      if (e.target.closest("a, button")) return;
      if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      // al girar una, se cierra la que estuviera girada (como en ordenador)
      document.querySelectorAll(".dealgrid .deal.is-flipped").forEach(function (o) { if (o !== d) o.classList.remove("is-flipped"); });
      var flipped = d.classList.toggle("is-flipped");
      clearTimeout(flipBackTimer);
      if (flipped) {
        flipBackTimer = setTimeout(function () {
          d.classList.remove("is-flipped");
        }, 10000);
      }
    });
  });

  /* ---------- Copiar códigos de descuento ---------- */
  // Sonido "cha-ching" de caja registradora (Web Audio, sin archivos).
  var _actx = null;
  function _getCtx() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!_actx) { try { _actx = new AC(); } catch (e) { return null; } }
    return _actx;
  }
  // iOS/Android exigen desbloquear el audio en la primera interacción del usuario.
  ["pointerdown", "touchend", "click"].forEach(function (ev) {
    document.addEventListener(ev, function unlock() {
      var ctx = _getCtx();
      if (ctx && ctx.state === "suspended") ctx.resume();
    }, { once: true, passive: true });
  });

  function chaChing() {
    var ctx = _getCtx();
    if (!ctx) return;
    var play = function () {
      try {
        var t0 = ctx.currentTime + 0.02;
        // dos campanitas metálicas (ding-ding)
        [[988, 0], [1319, 0.085]].forEach(function (p) {
          var freq = p[0], t = t0 + p[1];
          var g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.42, t + 0.008);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
          g.connect(ctx.destination);
          [1, 2.01, 3.03].forEach(function (mult, i) {
            var o = ctx.createOscillator();
            o.type = i === 0 ? "triangle" : "sine";
            o.frequency.value = freq * mult;
            var og = ctx.createGain();
            og.gain.value = i === 0 ? 1 : 0.35 / i;
            o.connect(og); og.connect(g);
            o.start(t); o.stop(t + 0.5);
          });
        });
        // "clic" corto del cajón al principio
        var nb = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
        var d = nb.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
        var ns = ctx.createBufferSource(); ns.buffer = nb;
        var ng = ctx.createGain(); ng.gain.value = 0.12;
        var flt = ctx.createBiquadFilter(); flt.type = "highpass"; flt.frequency.value = 1500;
        ns.connect(flt); flt.connect(ng); ng.connect(ctx.destination);
        ns.start(t0);
      } catch (e) { /* sin sonido */ }
    };
    if (ctx.state === "suspended") ctx.resume().then(play, function () {});
    else play();
  }

  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", "");
        ta.style.position = "fixed"; ta.style.top = "0"; ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select(); ta.setSelectionRange(0, ta.value.length);
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        ok ? resolve() : reject();
      } catch (e) { reject(e); }
    });
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  document.querySelectorAll("[data-deal-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var row = btn.closest(".deal__code-row") || btn.parentNode;
      var codeEl = row && row.querySelector("[data-deal-code]");
      if (!codeEl) return;
      chaChing();
      var label = btn.textContent;
      copyText(codeEl.textContent.trim()).then(function () {
        btn.textContent = "¡Copiado!";
        btn.classList.add("is-copied");
      }, function () {
        // último recurso: seleccionar el código para copiarlo a mano
        try {
          var sel = window.getSelection(), r = document.createRange();
          r.selectNodeContents(codeEl); sel.removeAllRanges(); sel.addRange(r);
        } catch (e) {}
        btn.textContent = "Selecciónalo y copia";
      }).then(function () {
        setTimeout(function () {
          btn.textContent = label;
          btn.classList.remove("is-copied");
        }, 1900);
      });
    });
  });

  /* ---------- Aviso de cookies ----------
     Sin analítica con cookies ni publicidad: solo se guarda lo necesario para que
     la web funcione (puntuación y tema del minijuego, este mismo aviso). Los reels de
     Instagram y los mapas de Google solo se cargan cuando el visitante los pulsa. */
  (function () {
    var KEY = "cheno-cookies-ok";
    try {
      if (localStorage.getItem(KEY)) return;
    } catch (e) {}
    var bar = document.createElement("div");
    bar.className = "cookiebar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Aviso de cookies");
    bar.innerHTML =
      '<div class="cookiebar__row">' +
      '<img class="cookiebar__img" src="/assets/img/cookies-cheno.webp" width="340" height="254" alt="" />' +
      '<div class="cookiebar__text">' +
      '<p class="cookiebar__title">Una ruta con cookies es mejor</p>' +
      '<p class="cookiebar__msg">Solo guardo lo necesario para que la web funcione.</p>' +
      '<button type="button" class="cookiebar__cta btn" data-cookie-ok>¡Entendido!</button>' +
      '</div></div>' +
      '<p class="cookiebar__links">Más información: <a href="/politica-cookies.html">política de cookies</a> · <a href="/politica-privacidad.html">política de privacidad</a></p>';
    document.body.appendChild(bar);
    bar.querySelector("[data-cookie-ok]").addEventListener("click", function () {
      try { localStorage.setItem(KEY, "1"); } catch (e) {}
      bar.remove();
    });
  })();
})();

/* ---------- Volver al post anterior ----------
   Si llegas a un post desde otro post del blog (p. ej. de «Qué ver en Tenerife» al Arco de Tajao),
   el enlace «← Blog» pasa a «← Volver a Tenerife» y aparece un botón flotante al bajar.
   Usa el «atrás» del navegador para volver al mismo punto de la página. */
(function () {
  var art = document.querySelector("article[data-post]");
  if (!art) return;
  var KEY = "chenoPrevPost";
  var prev = null;
  try { prev = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) {}
  try { sessionStorage.setItem(KEY, JSON.stringify({ url: location.pathname, title: art.getAttribute("data-post") })); } catch (e) {}

  var ref = null;
  try { ref = document.referrer ? new URL(document.referrer) : null; } catch (e) {}
  var norm = function (u) { return u.replace(/\.html$/, "").replace(/\/$/, ""); };
  if (!prev || !ref || ref.origin !== location.origin) return;
  if (norm(ref.pathname) !== norm(prev.url) || norm(prev.url) === norm(location.pathname)) return;

  var label = "Volver a " + prev.title;
  var goBack = function (ev) {
    if (history.length > 1) { ev.preventDefault(); history.back(); }
  };
  var top = document.querySelector("[data-back-link]");
  if (top) {
    top.href = prev.url;
    top.textContent = "← " + label;
    top.classList.add("article__back");
    top.addEventListener("click", goBack);
  }
  var fab = document.createElement("a");
  fab.className = "backfab";
  fab.href = prev.url;
  fab.innerHTML = '<span aria-hidden="true">←</span> ' + label.replace(/[<>&]/g, "");
  fab.addEventListener("click", goBack);
  document.body.appendChild(fab);
  var onScroll = function () { fab.classList.toggle("is-visible", window.scrollY > 500); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();

/* ---------- Portada: buscador de escapadas ----------
   La ilustración de Cheno en su escritorio: al elegir zona, la cámara entra en la pantalla
   y el mapa (assets/data/mapa-espana.svg) se acerca a la zona; fuera de España, un avión
   vuela desde Madrid. «Ver planes» lleva al blog filtrado con un zoom a la pantalla.
   Datos: assets/data/zonas.json (lo genera scripts/build-blog.mjs). */
(async function () {
  const TODO = { Canarias: "Todas las islas", "Islas Baleares": "Todas las islas", "Aragón": "Todo Aragón", "País Vasco": "Todo el País Vasco" };
  const box = document.querySelector("[data-esc]");
  if (!box || !window.fetch) return;
  const [z, svg] = await Promise.all([fetch("/assets/data/zonas.json", { cache: "no-cache" }).then(r => r.json()), fetch("/assets/data/mapa-espana.svg?v=3").then(r => r.text())]);
  box.querySelector("[data-map]").innerHTML = svg;
  const map = box.querySelector("svg.esmap"), cam = box.querySelector("[data-cam]"), screen = box.querySelector("[data-screen]"), stage = box.querySelector(".esc__stage");
  const zs = box.querySelector("[data-zona]"), ps = box.querySelector("[data-prov]");
  const ts = box.querySelector("[data-tipo]");
  const count = box.querySelector("[data-count]"), go = box.querySelector("[data-go]"), tag = box.querySelector("[data-tag]");
  zs.innerHTML = '<option value="">Cualquier zona</option>' + z.zonas.map((x) => `<option value="${x.v}">${x.l || x.v}</option>`).join("");
  if (ts) ts.innerHTML = '<option value="">De todo</option>' + (z.tipos || []).map((x) => `<option value="${x.v}">${x.v}</option>`).join("");
  function fillProv() {
    const zona = z.zonas.find((x) => x.v === zs.value);
    ps.innerHTML = zona ? `<option value="">${TODO[zona.v] || "Toda " + (zona.l || zona.v)}</option>` + zona.provs.map((p) => `<option value="${p.v}">${p.v}</option>`).join("") : '<option value="">Elige antes la zona</option>';
    ps.disabled = !zona || zona.provs.length < 2;
  }
  // Cámara: en reposo centra el escritorio; con zona elegida, la pantalla llena el escenario.
  function camera(zoom) {
    const W = stage.clientWidth, H = stage.clientHeight, side = Math.round(Math.min(W * 0.95, H * 1.08, 620));
    cam.style.width = cam.style.height = side + "px";
    const cw = side, ch = side;
    // En reposo, las botas quedan apoyadas cerca del borde inferior, con algo de sombra (85,8 % de la ilustración).
    if (!zoom) { cam.style.transform = `translate(${-cw / 2}px, ${H / 2 - ch * 0.858}px) scale(1)`; return; }
    const sx = screen.offsetLeft, sy = screen.offsetTop, sw = screen.offsetWidth, sh = screen.offsetHeight;
    const s = Math.min(W * 0.96 / sw, H * 0.96 / sh);
    // la cámara está anclada en el centro del escenario: llevamos el centro de la pantalla allí
    const tx = -(sx + sw / 2) * s, ty = -(sy + sh / 2) * s;
    cam.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
  }
  // El mapa se acerca animando su viewBox, con la misma duración y curva que la cámara.
  // Encaje: el mapa entero centrado en la pantalla del ordenador, con el mismo margen por todos lados.
  const glass = box.querySelector("[data-glass]");
  const ratio = () => glass.offsetWidth / glass.offsetHeight || 1.5;
  function fit(x0, y0, x1, y1, pad) {
    let w = (x1 - x0) * pad, h = (y1 - y0) * pad, r = ratio();
    if (w / h > r) h = w / r; else w = h * r;
    return [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h];
  }
  // Encaje inicial: solo España (no los países vecinos de fondo).
  const all = (() => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; map.querySelectorAll("path[data-c]").forEach((p) => { const b = p.getBBox(); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); }); return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }; })();
  const FULL = () => fit(all.x, all.y, all.x + all.width, all.y + all.height, 1.32);
  let vb = FULL(), anim = 0;
  map.setAttribute("viewBox", vb.join(" "));
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function zoomBox(x0, y0, x1, y1) { animarVB(fit(x0, y0, x1, y1, 1)); }
  function zoomMap(paths) {
    let to = FULL();
    if (paths.length) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      paths.forEach((p) => { const b = p.getBBox(); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); });
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = Math.max(x1 - x0, 90) / 2, hh = Math.max(y1 - y0, 72) / 2;
      to = fit(cx - hw, cy - hh, cx + hw, cy + hh, 1.6);
    }
    animarVB(to);
  }
  function animarVB(to) {
    const from = vb.slice(), t0 = performance.now(), id = ++anim;
    (function frame(now) {
      if (id !== anim) return;
      const t = Math.min(1, (now - t0) / 1300), e = ease(t);
      vb = from.map((v, i) => v + (to[i] - v) * e);
      map.setAttribute("viewBox", vb.map((v) => v.toFixed(1)).join(" "));
      if (t < 1) requestAnimationFrame(frame);
    })(t0);
  }
  // Proyección aproximada (lat/lng → mapa) guardada en el SVG.
  const PX = map.dataset.px.split(",").map(Number), PY = map.dataset.py.split(",").map(Number);
  const proj = (la, ln) => { const f = [1, ln, la, ln * ln, la * la, ln * la]; return [f.reduce((a, v, i) => a + v * PX[i], 0), f.reduce((a, v, i) => a + v * PY[i], 0)]; };
  const NS = "http://www.w3.org/2000/svg";
  let vuelo = null;
  function volar(zona) {
    map.querySelectorAll(".ruta,.avion,.destino").forEach((n) => n.remove());
    cancelAnimationFrame(vuelo);
    if (!zona || !zona.ext) return null;
    const [x0, y0] = proj(40.42, -3.7); // Madrid
    let [x1, y1] = proj(zona.ext.lat, zona.ext.lng);
    const lejos = zona.ext.lat < 20 || zona.ext.lat > 50 || zona.ext.lng < -25 || zona.ext.lng > 20;
    if (lejos) { // muy lejos: el avión sale por el borde en esa dirección
      const ang = Math.atan2(-(zona.ext.lat - 40.42), zona.ext.lng + 3.7);
      x1 = x0 + Math.cos(ang) * 900; y1 = y0 + Math.sin(ang) * 900;
    }
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, len = Math.hypot(x1 - x0, y1 - y0);
    const cx = mx + (y1 - y0) * 0.25, cy = my - (x1 - x0) * 0.25 - len * 0.1;
    const ruta = document.createElementNS(NS, "path");
    ruta.setAttribute("class", "ruta");
    map.appendChild(ruta);
    // Punto y tramo de la curva hasta t (de Casteljau), para que la estela vaya apareciendo tras el avión.
    const B = (t) => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1];
    const tramo = (t) => { const qx = x0 + (cx - x0) * t, qy = y0 + (cy - y0) * t, [ex, ey] = B(t); return `M${x0} ${y0} Q${qx} ${qy} ${ex} ${ey}`; };
    const avion = document.createElementNS(NS, "path");
    avion.setAttribute("class", "avion");
    avion.setAttribute("d", "M14 0 L4 -2 L-2 -10 L-5 -10 L-1 -2 L-8 -1.5 L-11 -5 L-13 -5 L-11 0 L-13 5 L-11 5 L-8 1.5 L-1 2 L-5 10 L-2 10 L4 2 Z");
    map.appendChild(avion);
    const k = Math.max(len, 300) / 150;
    let dest = null;
    if (!lejos) {
      dest = document.createElementNS(NS, "g"); dest.setAttribute("class", "destino"); dest.style.opacity = 0;
      dest.innerHTML = `<circle cx="${x1}" cy="${y1}" r="9"/><text x="${x1 + 14}" y="${y1 + 8}">${zona.l || zona.v}</text>`;
      map.appendChild(dest);
    }
    const t0 = performance.now() + 900, D = 1800;
    (function frame(now) {
      const t = Math.max(0, Math.min(1, (now - t0) / D)), e = ease(t);
      ruta.setAttribute("d", tramo(e));
      const [px, py] = B(e), [qx, qy] = B(Math.min(1, e + .01));
      const a = Math.atan2(qy - py, qx - px) * 180 / Math.PI;
      avion.setAttribute("transform", `translate(${px} ${py}) rotate(${a}) scale(${k})`);
      if (t >= 1 && dest) dest.style.transition = "opacity .5s", dest.style.opacity = 1;
      if (t < 1) vuelo = requestAnimationFrame(frame);
    })(performance.now());
    return lejos ? [x0, y0, x0, y0] : [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)];
  }
  function paint() {
    const c = zs.value, p = ps.value;
    map.classList.toggle("has-sel", !!c);
    const sel = [];
    map.querySelectorAll("path[data-c]").forEach((el) => {
      const isC = el.dataset.c === c, isP = !!p && el.dataset.p === p;
      el.classList.toggle("is-c", isC && !isP); el.classList.toggle("is-p", isP);
      if (isP || (isC && !p)) sel.push(el);
    });
    map.querySelectorAll("path[data-pais]").forEach((el) => el.classList.toggle("is-c", el.dataset.pais === c));
    const zona = z.zonas.find((x) => x.v === c);
    const n = !zona ? z.total : p ? (zona.provs.find((x) => x.v === p) || {}).n : zona.n;
    const name = p || (zona ? zona.l || zona.v : "España");
    count.innerHTML = `<b>${n}</b> planes en ${name}`;
    tag.textContent = "📍 " + name; tag.classList.toggle("on", !!c);
    const qs = new URLSearchParams(); if (c) qs.set("comunidad", c); if (p) qs.set("provincia", p); if (ts && ts.value) qs.set("tipo", ts.value);
    go.href = "/blog" + (qs.toString() ? "?" + qs : "");
    box.classList.toggle("zoom", !!c);
    camera(!!c);
    map.classList.toggle("ext", !!(zona && zona.ext));
    const caja = volar(zona);
    if (caja) { // destino de fuera: encuadre que incluye Madrid y el destino
      const [a, b, cc, d] = caja, ex = Math.max(cc - a, 200) * .3, ey = Math.max(d - b, 160) * .3;
      zoomBox(a - ex, b - ey, cc + ex, d + ey);
    } else zoomMap(sel);
  }
  // Cada vez que eliges algo, Cheno teclea.
  const mano = box.querySelector("[data-mano]");
  const teclear = () => { if (!mano) return; mano.classList.remove("tecleo"); void mano.offsetWidth; mano.classList.add("tecleo"); };
  zs.addEventListener("change", () => { teclear(); fillProv(); paint(); });
  ps.addEventListener("change", () => { teclear(); paint(); });
  if (ts) ts.addEventListener("change", () => { teclear(); paint(); });
  map.addEventListener("click", (e) => {
    const el = e.target.closest("path[data-c]"); if (!el) return;
    const zona = z.zonas.find((x) => x.v === el.dataset.c); if (!zona) return;
    if (zs.value === zona.v && zona.provs.some((p) => p.v === el.dataset.p)) ps.value = el.dataset.p;
    else { zs.value = zona.v; fillProv(); }
    paint();
  });
  box.querySelector("[data-back]").addEventListener("click", () => { zs.value = ""; fillProv(); paint(); });
  window.addEventListener("resize", () => camera(!!zs.value));
  // Si la caja cambia de alto (fuentes o fotos que terminan de cargar), se recoloca la escena.
  if (window.ResizeObserver) new ResizeObserver(() => { const t = cam.style.transition; cam.style.transition = "none"; camera(!!zs.value); cam.offsetWidth; cam.style.transition = t; }).observe(stage);
  // «Ver planes»: la cámara entra del todo en la pantalla y se funde con la página siguiente.
  const veil = document.createElement("div"); veil.className = "esc-veil"; document.body.appendChild(veil);
  go.addEventListener("click", (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
    ev.preventDefault();
    teclear();
    const href = go.href;
    if (!zs.value) { box.classList.add("zoom"); camera(true); }
    const r = screen.getBoundingClientRect();
    const k = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.15;
    setTimeout(() => {
      stage.style.overflow = "visible"; box.style.overflow = "visible"; box.style.zIndex = 50;
      const form = box.querySelector(".esc__form"); form.style.transition = "opacity .3s"; form.style.opacity = 0; stage.style.zIndex = 3;
      const sr = screen.getBoundingClientRect(), dx = innerWidth / 2 - (sr.left + sr.width / 2), dy = innerHeight / 2 - (sr.top + sr.height / 2);
      stage.style.transition = "transform .9s cubic-bezier(.65,0,.25,1)";
      stage.style.transformOrigin = `${sr.left + sr.width / 2 - stage.getBoundingClientRect().left}px ${sr.top + sr.height / 2 - stage.getBoundingClientRect().top}px`;
      stage.style.transform = `translate(${dx}px, ${dy}px) scale(${Math.max(innerWidth / sr.width, innerHeight / sr.height) * 1.1})`;
      setTimeout(() => veil.classList.add("on"), 550);
      setTimeout(() => { try { sessionStorage.setItem("chenoFade", "1"); } catch (e) {} location.href = href; }, 1000);
    }, zs.value ? 0 : 1300);
  });
  window.addEventListener("pageshow", (ev) => { if (!ev.persisted) return; veil.classList.remove("on"); stage.style.transform = ""; stage.style.transition = ""; box.querySelector(".esc__form").style.opacity = ""; });
  cam.style.transition = "none"; fillProv(); paint(); cam.offsetWidth; cam.style.transition = "";

  // Dibujos de fondo
  const dibs = [...box.querySelectorAll(".dibujos img")], dn = box.querySelector("[data-dib-name]");
  let k = 0;
  // Cada foto se descarga justo antes de mostrarse (antes bajaban las 8 a la vez al abrir la página)
  const cargaDib = (d) => { if (d && d.dataset.src) { d.loading = "eager"; d.src = d.dataset.src; d.removeAttribute("data-src"); } };
  function nextDib() { cargaDib(dibs[k]); dibs.forEach((d, i) => d.classList.toggle("on", i === k)); dn.textContent = dibs[k].dataset.name; k = (k + 1) % dibs.length; setTimeout(() => cargaDib(dibs[k]), 2500); }
  nextDib(); setInterval(nextDib, 5000);
})();

/* ---------- Portada: profundidad al bajar (parallax) ---------- */
(function () {
  var hero = document.querySelector("[data-parallax]");
  if (!hero || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
  var media = hero.querySelector(".hero__media");
  var inner = hero.querySelector(".hero__inner");
  var ticking = false;
  function update() {
    ticking = false;
    var h = hero.offsetHeight || 1;
    var y = Math.min(window.scrollY, h);
    // Se mueven las fotos, no su contenedor: así el borde de acuarela (máscara del contenedor) se queda quieto.
    if (media) {
      media.style.setProperty("--py", (y * 0.4).toFixed(1) + "px");
      media.style.setProperty("--ps", (1 + y / h * 0.08).toFixed(3));
    }
    if (inner) {
      inner.style.transform = "translate3d(0," + (y * 0.15).toFixed(1) + "px,0)";
      inner.style.opacity = Math.max(0, 1 - y / (h * 0.75)).toFixed(3);
    }
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
})();

/* ---------- Contacto: carné de piloto colgando de una cinta ----------
   Cuerda con física sencilla (verlet): se arrastra, rebota y con un clic se da la vuelta. */
(function () {
  const root = document.querySelector("[data-lan]");
  if (!root) return;
  const card = root.querySelector("[data-card]"), path = root.querySelector("#strapPath");
  // Cinta corta; en el móvil, más corta todavía y el carné más pequeño.
  const movil = window.matchMedia("(max-width: 760px)").matches;
  const D = root.dataset;
  const N = +D.n || (movil ? 5 : 6), SEG = +D.seg || (movil ? 17 : 24), SC0 = +D.sc || (movil ? .72 : 1), SCMAX = +D.scMax || SC0, STRETCH = +D.stretch || 0, G = 0.6, DAMP = 0.985;
  // Con data-sc-max el carné cuelga pequeño y, al tirar de él, la cinta se estira y crece para poder leerlo.
  let SC = SC0, SEGC = SEG, prog = 0;
  const brazo = root.querySelector(".cc-over");
  const pequeno = window.matchMedia("(max-width: 900px)").matches && D.axM;
  let W = root.clientWidth, ax = pequeno ? +D.axM : (D.ax ? +D.ax : W / 2), ay = pequeno ? +D.ayM : (D.ay ? +D.ay : 22);
  const hook = root.querySelector("[data-hook]"), pin = root.querySelector("[data-hook-pin]");
  const pts = Array.from({ length: N }, (_, i) => ({ x: ax + i * 3, y: ay + i * SEG, px: ax + i * 3 - 6, py: ay + i * SEG }));
  let drag = null, angle = 0, av = 0, moved = 0;
  function step() {
    W = root.clientWidth; if (!D.ax && !pequeno) ax = W / 2;
    if (SCMAX !== SC0) {
      const rx = ax, ry = ay + (N - 1) * SEG, want = drag ? Math.max(0, Math.min(1, (Math.hypot(drag.x - rx, drag.y - ry) - 10) / 70)) : 0;
      prog += (want - prog) * (drag ? .14 : .05);
      SC = SC0 + (SCMAX - SC0) * prog; SEGC = SEG * (1 + STRETCH * prog);
    }
    for (let i = 1; i < N; i++) {
      const p = pts[i];
      if (drag && i === N - 1) { p.px = p.x; p.py = p.y; p.x += (drag.x - p.x) * .5; p.y += (drag.y - p.y) * .5; continue; }
      const vx = (p.x - p.px) * DAMP, vy = (p.y - p.py) * DAMP;
      p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + G;
    }
    pts[0].x = ax; pts[0].y = ay;
    for (let it = 0; it < 12; it++) {
      for (let i = 0; i < N - 1; i++) {
        const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, diff = (d - SEGC) / d;
        if (i === 0) { b.x -= dx * diff; b.y -= dy * diff; }
        else if (drag && i + 1 === N - 1) { a.x += dx * diff; a.y += dy * diff; }
        else { a.x += dx * diff * .5; a.y += dy * diff * .5; b.x -= dx * diff * .5; b.y -= dy * diff * .5; }
      }
      pts[0].x = ax; pts[0].y = ay;
    }
    const e = pts[N - 1], q = pts[N - 2];
    const target = Math.max(-.9, Math.min(.9, Math.atan2(e.x - q.x, Math.abs(e.y - q.y)) * -1));
    av = av * 0.86 + (target - angle) * 0.12; angle += av;
    const vx = e.x - e.px;
    // Al tirar (tarjeta grande) se mantiene recta para poder leerla; al soltar vuelve a balancearse.
    const recta = SCMAX !== SC0 ? Math.max(0, 1 - prog * 1.6) : 1;
    if (brazo) root.classList.toggle("is-pulled", prog > .12);
    card.style.transform = `translate(${e.x - 110}px, ${e.y - 8 * SC}px) rotate(${angle * recta}rad) scale(${SC}) rotateY(${Math.max(-35, Math.min(35, vx * 2.2)) * recta}deg)`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < N - 1; i++) { const m = pts[i], n = pts[i + 1]; d += ` Q ${m.x} ${m.y} ${(m.x + n.x) / 2} ${(m.y + n.y) / 2}`; }
    d += ` L ${e.x} ${e.y}`;
    path.setAttribute("d", d);
    if (hook) { hook.setAttribute("cx", ax); hook.setAttribute("cy", ay - 4); pin.setAttribute("x", ax - 3); pin.setAttribute("y", ay - 28); }
    requestAnimationFrame(step);
  }
  function pos(ev) { const r = root.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top + 8 * SC }; }
  card.addEventListener("pointerdown", (ev) => { drag = pos(ev); moved = 0; card.setPointerCapture(ev.pointerId); });
  card.addEventListener("pointermove", (ev) => { if (!drag) return; if (ev.pointerType === "mouse" && ev.buttons === 0) { drag = null; return; } const p = pos(ev); moved += Math.abs(p.x - drag.x) + Math.abs(p.y - drag.y); drag = p; });
  card.addEventListener("pointerup", () => { if (moved < 6 && SCMAX === SC0) card.classList.toggle("flip"); drag = null; });
  // Si se pierde el puntero (sale de la ventana, cambia de pestaña…), se suelta el carné.
  ["pointercancel", "lostpointercapture"].forEach((t) => card.addEventListener(t, () => { drag = null; }));
  window.addEventListener("blur", () => { drag = null; });
  // Con el scroll, la tarjeta se mueve un poco (como si colgara de verdad) para que se entienda que se puede coger.
  if (SCMAX !== SC0) {
    let lastY = window.scrollY;
    window.addEventListener("scroll", () => {
      const d = window.scrollY - lastY; lastY = window.scrollY;
      if (drag || !d) return;
      const k = Math.max(-.06, Math.min(.06, d * .0012));
      for (let i = 1; i < N; i++) { pts[i].px -= k * (i / N); pts[i].py -= Math.abs(k) * .35 * (i / N); }
    }, { passive: true });
  }
  requestAnimationFrame(step);
})();

/* ---------- Botón «Ver perfil»: los ojos siguen al ratón ---------- */
(function () {
  var btn = document.querySelector("[data-ojos]");
  if (!btn) return;
  var pupilas = btn.querySelectorAll(".ojos b");
  var raf = 0, mx = 0, my = 0;
  function mirar() {
    raf = 0;
    pupilas.forEach(function (b) {
      var r = b.parentNode.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var a = Math.atan2(my - cy, mx - cx), d = Math.min(3.2, Math.hypot(mx - cx, my - cy) / 25);
      b.style.transform = "translate(" + (Math.cos(a) * d * .8).toFixed(1) + "px," + (Math.sin(a) * d * 1.2).toFixed(1) + "px)";
    });
  }
  document.addEventListener("pointermove", function (e) {
    mx = e.clientX; my = e.clientY;
    if (!raf) raf = requestAnimationFrame(mirar);
  }, { passive: true });
})();

/* ---------- Pie de página: cielo nocturno ----------
   Degradado muy oscuro con estrellas que parpadean y, de vez en cuando, una estrella
   fugaz. Canvas 2D propio; solo se anima cuando el pie está a la vista. */
(function () {
  var foot = document.querySelector(".site-footer");
  if (!foot) return;
  var cv = document.createElement("canvas"); cv.className = "footer-cielo"; cv.setAttribute("aria-hidden", "true");
  var ctx = cv.getContext("2d");
  if (!ctx) return;
  foot.insertBefore(cv, foot.firstChild); foot.classList.add("has-cielo");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var dpr = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0, estrellas = [], cometa = null, proximo = 0, visible = false, raf = 0;
  function preparar() {
    W = foot.clientWidth; H = foot.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(160, W * H / 9000));
    estrellas = [];
    for (var i = 0; i < n; i++) estrellas.push({ x: Math.random() * W, y: Math.random() * H, r: .4 + Math.random() * 1.2, f: Math.random() * 6.28, v: .6 + Math.random() * 1.4 });
  }
  function dibuja(now) {
    var t = now / 1000;
    var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0a0e27"); g.addColorStop(1, "#000000");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    estrellas.forEach(function (s) {
      var a = reduce ? .8 : .35 + .65 * (.5 + .5 * Math.sin(t * s.v * 1.6 + s.f));
      ctx.globalAlpha = a; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
    });
    ctx.globalAlpha = 1;
    if (reduce) return;
    if (!cometa && now > proximo) {
      var x0 = Math.random() * W * .7 + W * .2, y0 = Math.random() * H * .4;
      cometa = { x0: x0, y0: y0, dx: -(220 + Math.random() * 180), dy: 120 + Math.random() * 80, t0: now, d: 1100 };
    }
    if (cometa) {
      var k = (now - cometa.t0) / cometa.d;
      if (k >= 1) { cometa = null; proximo = now + 5000 + Math.random() * 4000; }
      else {
        var hx = cometa.x0 + cometa.dx * k, hy = cometa.y0 + cometa.dy * k, tx = hx - cometa.dx * .28, ty = hy - cometa.dy * .28;
        var cg = ctx.createLinearGradient(hx, hy, tx, ty); cg.addColorStop(0, "rgba(255,255,255," + (1 - k) + ")"); cg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.strokeStyle = cg; ctx.lineWidth = 1.6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
      }
    }
  }
  function bucle(now) { raf = 0; if (!visible) return; dibuja(now); raf = requestAnimationFrame(bucle); }
  preparar(); proximo = performance.now() + 2500; dibuja(performance.now());
  window.addEventListener("resize", function () { preparar(); dibuja(performance.now()); });
  if (reduce) return;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(bucle); }).observe(foot);
  } else { visible = true; raf = requestAnimationFrame(bucle); }
})()
;

/* ---------- Textos que entran al hacer scroll ----------
   Antetítulos desde la izquierda, títulos desde arriba, párrafos desde abajo y botones con
   un pequeño zoom. Solo fuera de la portada grande y de bloques que ya tienen su animación. */
(function () {
  if (!("IntersectionObserver" in window) || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
  var main = document.querySelector("main");
  if (!main) return;
  var tipos = [[".eyebrow", "izq"], [".title", "baja"], [".lead", "sube"], [".section .container > p", "sube"], [".btn", "zoom"]];
  var lista = [];
  tipos.forEach(function (t) {
    main.querySelectorAll(t[0]).forEach(function (el) {
      if (el.closest(".hero, .reveal, .anim, .esc, .deal, .placecard, .blogcard, .article__body, [data-anim-no]") || el.classList.contains("anim")) return;
      el.classList.add("anim", "anim--" + t[1]); lista.push(el);
    });
  });
  // Pequeño escalonado entre los textos de un mismo bloque.
  var porPadre = new Map();
  lista.forEach(function (el) { var k = el.parentElement, n = porPadre.get(k) || 0; el.style.setProperty("--anim-d", (n * .09).toFixed(2) + "s"); porPadre.set(k, n + 1); });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { threshold: .15, rootMargin: "0px 0px -6% 0px" });
  lista.forEach(function (el) { io.observe(el); });
})();


/* Enlaces a #hablemos: la página crece al cargar (mapa, fotos) y el salto se quedaba corto; se recoloca hasta que el usuario se mueva */
(function () {
  if (location.hash !== '#hablemos') return;
  var moved = false;
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (t) { window.addEventListener(t, function () { moved = true; }, { passive: true, once: true }); });
  function go() { var el = document.getElementById('hablemos'); if (el && !moved) el.scrollIntoView({ block: 'start' }); }
  window.addEventListener('load', function () { go(); [300, 900, 1800].forEach(function (ms) { setTimeout(go, ms); }); });
})();

/* Ampliar fotos de los artículos: clic = grande, clic otra vez (o fuera, o Esc) = cerrar */
(function () {
  var body = document.querySelector(".article__body");
  if (!body) return;
  var ov = null, big = null;
  function close() { if (ov) { ov.remove(); ov = null; document.body.style.overflow = ""; } }
  function open(src, alt) {
    close();
    ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;overflow:auto;cursor:zoom-out;padding:12px";
    var im = document.createElement("img");
    im.src = src; im.alt = alt || "";
    big = false;
    function fit() { im.style.cssText = "max-width:100%;max-height:100%;margin:auto;border-radius:8px;cursor:zoom-out;display:block"; ov.style.alignItems = "center"; }
    function real() { im.style.cssText = "max-width:none;max-height:none;margin:auto;cursor:zoom-out;display:block"; ov.style.alignItems = "flex-start"; }
    fit();
    im.addEventListener("click", close);
    ov.addEventListener("click", close);
    ov.appendChild(im);
    document.body.appendChild(ov);
    document.body.style.overflow = "hidden";
  }
  body.addEventListener("click", function (e) {
    var img = e.target.closest("img");
    if (!img || img.closest("a")) return;
    open(img.currentSrc || img.src, img.alt);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  body.querySelectorAll("figure img").forEach(function (i) { i.style.cursor = "zoom-in"; });
})();
