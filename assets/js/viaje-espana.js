/* ============================================================
   Minijuego "Viaje por España": nivel de plataformas continuo.
   Cheno cruza España hasta la meta; el orden de los lugares cambia en cada partida.
   Vanilla JS + canvas. Sin dependencias.
   ============================================================ */
(function () {
  "use strict";
  var canvas = document.getElementById("viaje-game");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var DPR = Math.min(window.devicePixelRatio || 1, 2);

  /* ---------- tamaño: alto lógico fijo, ancho según pantalla ---------- */
  var VH = 320, VW = 560, scale = 1;
  var T = 32, GY = 256;               // tamaño de casilla y altura del suelo
  function resize() {
    var cw = canvas.clientWidth, ch = canvas.clientHeight;
    scale = ch / VH;
    VW = Math.round(cw / scale);
    canvas.width = Math.round(cw * DPR);
    canvas.height = Math.round(ch * DPR);
    ctx.setTransform(DPR * scale, 0, 0, DPR * scale, 0, 0);
    ctx.imageSmoothingEnabled = true;
  }

  /* ---------- sprites del senderista (los mismos del inicio) ---------- */
  var frames = [];
  for (var fi = 1; fi <= 8; fi++) { var im = new Image(); im.src = "assets/img/walker/" + fi + ".webp"; frames.push(im); }

  /* ---------- zonas ---------- */
  var ZW = 60 * T; // ancho de cada zona
  var ZONES = [
    { id: "lanzarote",name: "Lanzarote",  sub: "Volcanes de Timanfaya",       bg: "lanzarote-bn",              sky: ["#f4b183", "#fff0d6"], ground: "picon" },
    { id: "sevilla",  name: "Sevilla",    sub: "Giralda y Plaza de España",   bg: "sevilla-bn",                sky: ["#f7c66b", "#fff3d1"], ground: "albero" },
    { id: "granada",  name: "Granada",    sub: "A los pies de la Alhambra",   bg: "granada-bn",                sky: ["#e79b7a", "#fde3d0"], ground: "arena" },
    { id: "mancha",   name: "La Mancha",  sub: "Molinos de Consuegra",        bg: "consuegra-bn",              sky: ["#7cc6f5", "#fbe7b5"], ground: "tierra" },
    { id: "toledo",   name: "Toledo",     sub: "Ciudad de las tres culturas", bg: "toledo-bn",                 sky: ["#9cc7ea", "#f6ecd2"], ground: "losa" },
    { id: "madrid",   name: "Madrid",     sub: "Puerta del Sol",              bg: "madrid-bn",                 sky: ["#86b8ef", "#eef3ff"], ground: "adoquin" },
    { id: "salamanca",name: "Salamanca",  sub: "Catedrales y Puente Romano",  bg: "salamanca-bn",              sky: ["#f2b56b", "#fdeacb"], ground: "losa" },
    { id: "asturias", name: "Asturias",   sub: "Lagos de Covadonga",          bg: "asturias-bn",               sky: ["#a9cfe0", "#eef6ee"], ground: "prado" },
    { id: "cantabria",name: "Cantabria",  sub: "Bahía de Santander",          bg: "cantabria-bn",              sky: ["#8ec3e6", "#e8f4fb"], ground: "prado" },
    { id: "euskadi",  name: "País Vasco", sub: "Costa del flysch",            bg: "pais-vasco-bn",             sky: ["#8fc9c0", "#e3f3ea"], ground: "hierba" },
    { id: "navarra",  name: "Navarra",    sub: "Bardenas y el encierro",      bg: "navarra-bardenas-bn",       sky: ["#f2a48f", "#fde2cf"], ground: "arena" },
    { id: "rioja",    name: "La Rioja",   sub: "Viñedos de Cuzcurrita",       bg: "cuzcurrita-bn",             sky: ["#f6a96b", "#ffe7c4"], ground: "rioja" },
    { id: "valencia", name: "Valencia",   sub: "Ciudad de las Artes",         bg: "valencia-oceanographic-bn", sky: ["#f08a5a", "#ffd9a0"], ground: "azulejo" },
    { id: "barcelona",name: "Barcelona",  sub: "Hasta la Sagrada Familia",    bg: "barcelona-bn",              sky: ["#141d44", "#4a4f8f"], ground: "trencadis" }
  ];
  var NZ = ZONES.length;           // número de zonas (y de sellos)
  var TIME_BONUS = 500 * NZ - 1000; // extra de rapidez al llegar con todos los sellos (menos 10 por segundo)
  function zIndex(id) { for (var i = 0; i < NZ; i++) if (ZONES[i].id === id) return i; return -1; }
  var LEVEL_END = ZONES.length * ZW;
  var META_X = (NZ - 1) * ZW + 52 * T;

  /* fondos ilustrados, coloreados con el cielo de cada zona */
  ZONES.forEach(function (z) {
    var img = new Image();
    img.onload = function () {
      var c = document.createElement("canvas");
      c.width = img.width; c.height = img.height;
      var g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = "multiply";
      var gr = g.createLinearGradient(0, 0, 0, c.height);
      gr.addColorStop(0, z.sky[0]); gr.addColorStop(1, z.sky[1]);
      g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
      z.tinted = c;
    };
    img.src = "assets/img/minijuego-fondos/" + z.bg + ".webp";
  });

  /* ---------- baldosas del suelo (patrones) ---------- */
  function makeTile(kind) {
    var c = document.createElement("canvas"); c.width = c.height = 32;
    var g = c.getContext("2d");
    function f(col, x, y, w, h) { g.fillStyle = col; g.fillRect(x, y, w, h); }
    switch (kind) {
      case "tierra":
        f("#c98b4a", 0, 0, 32, 32); f("#b0733a", 4, 8, 6, 3); f("#b0733a", 20, 20, 8, 3); f("#d9a066", 14, 4, 4, 2); f("#a8682f", 8, 24, 3, 3); break;
      case "rioja":
        f("#9b4a33", 0, 0, 32, 32); f("#82392a", 2, 6, 10, 3); f("#82392a", 18, 18, 10, 3); f("#b25d43", 22, 4, 4, 3); f("#b25d43", 6, 22, 4, 3); break;
      case "arena":
        f("#d9a27a", 0, 0, 32, 32); f("#c78e66", 0, 10, 32, 2); f("#c78e66", 0, 22, 32, 2); f("#e6b791", 8, 4, 6, 2); f("#e6b791", 20, 15, 6, 2); break;
      case "hierba":
        f("#7a6a58", 0, 0, 32, 32); f("#6a5b4b", 0, 15, 32, 2); f("#8a7a66", 6, 6, 8, 5); f("#8a7a66", 18, 22, 9, 5); break;
      case "adoquin":
        f("#7f858c", 0, 0, 32, 32);
        g.fillStyle = "#a3a9b0"; [[1,1,14,14],[17,1,14,14],[9,17,14,14],[-7,17,14,14],[25,17,14,14]].forEach(function (r) { g.fillRect(r[0], r[1], r[2], r[3]); }); break;
      case "azulejo":
        f("#f4efe4", 0, 0, 32, 32); f("#2f5fa8", 0, 0, 16, 16); f("#2f5fa8", 16, 16, 16, 16);
        f("#f4efe4", 6, 6, 4, 4); f("#f4efe4", 22, 22, 4, 4); f("#e0a43a", 22, 6, 4, 4); f("#e0a43a", 6, 22, 4, 4);
        f("#c9c2b4", 0, 15, 32, 1); f("#c9c2b4", 15, 0, 1, 32); break;
      case "picon": // lapilli volcánico de Lanzarote
        f("#3a3433", 0, 0, 32, 32); f("#4d4544", 4, 6, 5, 4); f("#2a2524", 18, 3, 6, 4); f("#56302a", 24, 20, 5, 4); f("#4d4544", 8, 22, 6, 4); f("#2a2524", 14, 14, 4, 3); break;
      case "albero": // albero sevillano
        f("#e0b04a", 0, 0, 32, 32); f("#cf9c3a", 3, 8, 7, 2); f("#cf9c3a", 18, 22, 9, 2); f("#ecc56a", 20, 6, 5, 2); f("#ecc56a", 6, 18, 4, 2); break;
      case "losa": // piedra dorada (Toledo, Salamanca)
        f("#c9a26a", 0, 0, 32, 32); f("#b08850", 0, 15, 32, 2); f("#b08850", 15, 0, 2, 15); f("#b08850", 6, 17, 2, 15); f("#b08850", 24, 17, 2, 15); f("#dcb882", 3, 3, 8, 3); f("#dcb882", 19, 21, 3, 3); break;
      case "prado": // tierra del norte
        f("#6b5036", 0, 0, 32, 32); f("#5a432c", 3, 9, 8, 3); f("#5a432c", 19, 22, 9, 3); f("#7c5e40", 20, 5, 5, 3); f("#7c5e40", 7, 23, 4, 3); break;
      case "trencadis":
        f("#2b3566", 0, 0, 32, 32);
        var cols = ["#e0b23c", "#c9483f", "#4f8c5b", "#e8e2d5", "#3f8fc9", "#e07b39"];
        for (var i = 0; i < 9; i++) { g.fillStyle = cols[(i * 5) % cols.length]; g.beginPath(); var x = (i % 3) * 11 + 1, y = Math.floor(i / 3) * 11 + 1; g.moveTo(x, y + 2); g.lineTo(x + 8, y); g.lineTo(x + 9, y + 7); g.lineTo(x + 2, y + 9); g.closePath(); g.fill(); }
        break;
    }
    return ctx.createPattern(c, "repeat");
  }
  var TOP = { picon: "#5a4e4c", albero: "#f0c86a", losa: "#e2c08c", prado: "#5c9a3e", tierra: "#7c9a3c", rioja: "#5f8a34", arena: "#e9bf95", hierba: "#4f9a52", adoquin: "#c7ccd2", azulejo: "#e0a43a", trencadis: "#e8e2d5" };
  var tiles = {};
  ["picon", "albero", "losa", "prado", "tierra", "rioja", "arena", "hierba", "adoquin", "azulejo", "trencadis"].forEach(function (k) { tiles[k] = makeTile(k); });

  /* ---------- construcción del nivel ---------- */
  var solids, plats, coins, enemies, stamps, decos, water, triggers;
  function buildLevel() {
    solids = []; plats = []; coins = []; enemies = []; stamps = []; decos = []; water = []; triggers = {};
    var base = 0, zi = 0;
    function zone(id) { zi = zIndex(id); base = zi * ZW; }
    function X(t) { return base + t * T; }
    function ground(a, b) { solids.push({ x: X(a), y: GY, w: (b - a) * T, h: VH - GY + 40, kind: "ground", z: zi }); }
    function gapWater(a, b) { water.push({ x: X(a), w: (b - a) * T, z: zi }); }
    function plat(t, h, w, kind) { plats.push({ x: X(t), y: GY - h * T, w: w * T, h: 12, kind: kind || ZONES[zi].ground, z: zi }); }
    function block(t, h, w, kind, hh) { // bloque sólido apoyado en el suelo
      var ht = hh || 1;
      solids.push({ x: X(t), y: GY - (h + ht - 1) * T - (ht - 1) * 0, w: (w || 1) * T, h: ht * T, kind: kind, z: zi });
    }
    function stack(t, n, kind) { for (var k = 0; k < n; k++) solids.push({ x: X(t), y: GY - (k + 1) * T, w: T, h: T, kind: kind, z: zi }); }
    function coinRow(t, h, n) { for (var k = 0; k < n; k++) coins.push({ x: X(t) + k * 24 + 8, y: GY - h * T - 16, taken: false }); }
    function coinArc(t, h, n) { for (var k = 0; k < n; k++) { var a = k / (n - 1); coins.push({ x: X(t) + k * 24 + 8, y: GY - h * T - 16 - Math.sin(a * Math.PI) * 40, taken: false }); } }
    function enemy(kind, t, h, o) { var e = { kind: kind, x: X(t), y: GY - (h || 0) * T, vx: 0, vy: 0, alive: true, dead: 0, t: Math.random() * 6, z: zi }; for (var k in o || {}) e[k] = o[k]; enemies.push(e); }
    function stamp(t, h) { stamps.push({ x: X(t) + 6, y: GY - h * T - 24, z: zi, taken: false }); }
    function deco(kind, t, o) { var d = { kind: kind, x: X(t), z: zi }; for (var k in o || {}) d[k] = o[k]; decos.push(d); }

    /* Lanzarote: lava entre volcanes (empieza suave) */
    zone("lanzarote");
    ground(0, 16); gapWater(16, 19); ground(19, 38); gapWater(38, 41); ground(41, 60);
    deco("cartel", 5); deco("palmera", 2); deco("casita", 22); deco("palmera", 33); deco("palmera", 48); deco("casita", 53);
    coinRow(7, 1, 4); coinArc(15, 1, 5);
    enemy("roca", 12); enemy("roca", 28); enemy("gaviota", 35, 3); enemy("roca", 47); enemy("roca", 56);
    plat(26, 3, 4, "piedra"); coinRow(26, 4, 5); plat(30, 5, 2, "piedra"); stamp(30.5, 6); coinArc(37, 1, 5); coinRow(50, 1, 4);

    /* Sevilla */
    zone("sevilla");
    ground(0, 25); ground(27, 60);
    deco("cartel", 5); deco("naranjo", 2); deco("palmera", 14); deco("naranjo", 30); deco("palmera", 44); deco("naranjo", 56);
    enemy("naranja", 12); enemy("naranja", 20); enemy("paloma", 31, 3); enemy("naranja", 41); enemy("paloma", 48, 2.5); enemy("naranja", 55);
    plat(16, 3, 4, "toldo"); coinRow(16, 4, 5); plat(34, 3, 3, "toldo"); plat(38, 5, 3, "toldo"); stamp(39, 6);
    coinRow(7, 1, 4); coinArc(24, 1, 5); coinRow(46, 1, 4);

    /* Granada */
    zone("granada");
    ground(0, 20); ground(23, 44); ground(46, 60);
    deco("cartel", 5); deco("cipres", 2); deco("cipres", 12); deco("fuente", 27); deco("cipres", 40); deco("cipres", 55);
    stack(9, 1, "muro"); stack(15, 2, "muro"); stack(34, 1, "muro"); stack(35, 2, "muro");
    enemy("fruta", 13); enemy("fruta", 26); enemy("paloma", 31, 3); enemy("fruta", 39); enemy("fruta", 50);
    plat(20.5, 2, 2, "piedra"); plat(47, 3, 3, "piedra"); plat(50.5, 5, 2, "piedra"); stamp(51, 6);
    coinRow(4, 1, 4); coinArc(19, 1, 5); coinRow(35, 3, 2); coinArc(43, 1, 4);

    /* Toledo: cruzar el Tajo */
    zone("toledo");
    ground(0, 30); gapWater(30, 33); ground(33, 60);
    deco("cartel", 5); deco("olivo", 2); deco("cipres", 19); deco("olivo", 39); deco("cipres", 51);
    stack(12, 1, "muro"); stack(13, 2, "muro"); stack(14, 3, "muro"); coinRow(14, 4, 2); plat(17, 3, 3, "piedra");
    enemy("armadura", 23, 0, { min: X(18), max: X(29) }); enemy("paloma", 26, 3); enemy("oveja", 38, 0, { min: X(34), max: X(42) }); enemy("armadura", 53, 0, { min: X(49), max: X(58) });
    plat(31, 2, 1, "piedra"); plat(43, 3, 3, "piedra"); plat(47, 5, 2, "piedra"); stamp(47.5, 6);
    coinRow(6, 1, 4); coinArc(29, 1, 5); coinRow(54, 1, 3);

    /* Salamanca: el Tormes y la rana */
    zone("salamanca");
    ground(0, 18); gapWater(18, 21); ground(21, 42); gapWater(42, 45); ground(45, 60);
    deco("cartel", 5); deco("farola", 2); deco("farola", 14); deco("farola", 30); deco("farola", 52);
    plat(19, 2, 1, "piedra"); plat(43, 2, 1, "piedra");
    enemy("rana", 11); enemy("rana", 27); enemy("paloma", 34, 3); enemy("rana", 38); enemy("rana", 53);
    plat(28, 3, 4, "losa"); coinRow(28, 4, 5); plat(32, 5, 2, "losa"); stamp(32.5, 6);
    coinRow(6, 1, 4); coinArc(17, 1, 5); coinArc(41, 1, 5); coinRow(50, 1, 3);

    /* Asturias */
    zone("asturias");
    ground(0, 14); gapWater(14, 17); ground(17, 36); gapWater(36, 39); ground(39, 60);
    deco("cartel", 5); deco("naranjo", 2, { fruit: "#c9483f" }); deco("horreo", 22); deco("naranjo", 43, { fruit: "#c9483f" }); deco("naranjo", 55, { fruit: "#8fbf3a" });
    enemy("vaca", 10, 0, { min: X(1), max: X(13) }); enemy("manzana", 27); enemy("vaca", 32, 0, { min: X(18), max: X(35) }); enemy("manzana", 45); enemy("manzana", 53);
    plat(15, 2, 1, "piedra"); plat(37, 2, 1, "piedra"); plat(46, 3, 3, "madera"); plat(50, 5, 3, "madera"); stamp(51, 6);
    coinRow(5, 1, 4); coinArc(20, 1, 4); coinRow(28, 2, 3); coinRow(55, 1, 3);

    /* Cantabria */
    zone("cantabria");
    ground(0, 20); gapWater(20, 23); ground(23, 40); gapWater(40, 43); ground(43, 60);
    deco("cartel", 5); deco("naranjo", 14, { fruit: "#c9483f" }); deco("naranjo", 30, { fruit: "#c9483f" }); deco("faro", 52);
    plat(8, 3, 3, "madera"); plat(12, 5, 2, "madera"); stamp(12.5, 6); coinRow(8, 4, 3);
    plat(21, 2, 1, "piedra"); plat(41, 2, 1, "piedra");
    enemy("queso", 16); enemy("gaviota", 22, 3); enemy("queso", 28); enemy("vaca", 35, 0, { min: X(24), max: X(39) }); enemy("gaviota", 44, 2.5); enemy("queso", 50);
    coinArc(25, 1, 4); coinRow(45, 1, 5);

    /* La Mancha */
    zone("mancha");
    ground(0, 22); ground(24, 40); ground(42, 60);
    deco("cartel", 5); deco("molino", 10, { s: 1.2 }); deco("olivo", 15); deco("molino", 29, { s: 1 }); deco("olivo", 36); deco("molino", 52, { s: 1.35 }); deco("quijote", 54);
    coinRow(7, 1, 4); plat(15, 3, 4); coinRow(15, 4, 5);
    stack(18, 1, "paja"); stack(27, 2, "paja"); stack(28, 1, "paja");
    enemy("paja", 14); enemy("oveja", 33, 0, { min: X(30), max: X(38) }); enemy("paja", 47); enemy("oveja", 56, 0, { min: X(43), max: X(58) });
    coinArc(21, 1, 4); plat(44, 3, 3); plat(48, 5, 3); stamp(49, 6); coinRow(40, 2, 3);

    /* La Rioja */
    zone("rioja");
    ground(0, 14); ground(17, 34); ground(36, 60);
    deco("cartel", 5); deco("vina", 3); deco("vina", 20); deco("bodega", 26); deco("vina", 40); deco("vina", 52);
    stack(6, 1, "barril"); stack(9, 2, "barril"); stack(12, 3, "barril"); coinRow(12, 4, 2);
    plat(14, 3, 3, "madera"); coinRow(14, 4, 3);
    stack(24, 2, "barril"); stack(44, 1, "barril"); stack(46, 2, "barril"); stack(48, 3, "barril");
    enemy("barril", 21); enemy("barril", 30); enemy("barril", 41); enemy("barril", 55);
    plat(50, 5, 3, "madera"); stamp(51, 6); coinArc(34, 1, 4); coinRow(29, 2, 3);

    /* Navarra: el encierro */
    zone("navarra");
    ground(0, 60);
    deco("cartel", 5); deco("chimenea", 30); deco("chimenea", 46, { s: .8 }); deco("corral", 55);
    [12, 20, 27, 34, 40].forEach(function (t) { block(t, 1, 1, "valla"); });
    coinArc(11, 1, 4); coinArc(19, 1, 4); coinArc(26, 1, 4); coinArc(33, 1, 4); coinArc(39, 1, 4);
    plat(45, 3, 3); plat(49, 4, 2); stamp(49.5, 5);
    triggers.toroStart = X(4); triggers.toroEnd = X(53);

    /* País Vasco */
    zone("euskadi");
    ground(0, 10); gapWater(10, 13); ground(13, 22); gapWater(22, 25); ground(25, 38); gapWater(38, 41); ground(41, 60);
    deco("cartel", 5); deco("ermita", 6); deco("caserio", 50);
    plat(11, 2, 1, "piedra"); plat(23, 2, 1, "piedra"); plat(39, 2, 1, "piedra");
    block(16, 1, 1, "harri"); block(45, 1, 1, "harri");
    enemy("queso", 20); enemy("queso", 31); enemy("queso", 35); enemy("queso", 48); enemy("queso", 56);
    coinRow(3, 1, 4); coinArc(13, 1, 4); plat(30, 3, 4); coinRow(30, 4, 5); plat(33, 5, 2); stamp(33.5, 6); coinArc(52, 1, 4);

    /* Madrid */
    zone("madrid");
    ground(0, 28); ground(30, 60);
    deco("cartel", 5); deco("km0", 6); deco("farola", 10); deco("farola", 40); deco("farola", 54);
    block(19, 1, 2, "pedestal", 2); deco("oso", 19); plat(20.2, 4.7, 1.8, "copa"); stamp(20.6, 5.7);
    enemy("paloma", 12, 3); enemy("paloma", 26, 2.5); enemy("paloma", 38, 3.5); enemy("paloma", 50, 2.5);
    enemy("chulapo", 44, 0, { min: X(31), max: X(58) });
    coinRow(8, 1, 4); plat(34, 3, 4, "toldo"); coinRow(34, 4, 5); coinArc(26, 1, 5); coinRow(48, 2, 4);

    /* Valencia */
    zone("valencia");
    ground(0, 18); gapWater(18, 21); ground(21, 60);
    deco("cartel", 5); deco("hemisferic", 7); deco("naranjo", 15); deco("naranjo", 27); deco("falla", 46); deco("naranjo", 55);
    plat(18.3, 2, 2.4, "paella"); plat(24, 2, 3, "paella"); plat(30, 4, 3, "paella"); plat(36, 2, 3, "paella");
    enemy("naranja", 10); enemy("naranja", 28); enemy("naranja", 43); enemy("naranja", 52);
    coinRow(4, 1, 4); coinRow(24, 3, 3); coinRow(30, 5, 3); stamp(31, 6); coinRow(36, 3, 3);
    triggers.mascleta = [X(40), X(52)];

    /* Barcelona */
    zone("barcelona");
    ground(0, 24); ground(26, 60);
    deco("cartel", 5); deco("casa", 5); deco("farola", 12); deco("casa", 20); deco("sagrada", 55); deco("castell", 48);
    block(8, 1, 3, "banco"); block(17, 1, 3, "banco");
    plat(28, 3, 3); plat(33, 5, 3); stamp(34, 6); coinRow(28, 4, 3);
    enemy("gaviota", 14, 3); enemy("gaviota", 31, 2.5); enemy("gaviota", 40, 3); enemy("patinete", 43, 0, { min: X(26), max: X(50) });
    coinRow(5, 1, 3); coinArc(23, 1, 5); coinRow(42, 1, 5);

    /* la meta, al final del último lugar del recorrido */
    zone(ZONES[NZ - 1].id); deco("meta", 52);
  }

  /* ---------- estado ---------- */
  var player, camX, keys = { l: false, r: false, j: false }, jumpHeld = false, jumpBuf = 0;
  var state = "intro"; // intro | play | dead | over | win
  var score, nCoins, nStamps, nEn = 0, nToro = 0, lives, timeT, checkpoint, toro, sparks, sparkT, msg, msgT, zoneShown, particles, winT, best = 0, deadT;
  try { best = parseInt(localStorage.getItem("cheno-viaje-best") || "0", 10) || 0; } catch (e) {}

  /* El orden de los lugares cambia en cada partida, para que no se vean siempre
     los mismos al principio. Navarra nunca va la última: el encierro acaba pasada la meta. */
  function shuffleZones() {
    for (var i = NZ - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = ZONES[i]; ZONES[i] = ZONES[j]; ZONES[j] = t; }
    if (ZONES[NZ - 1].id === "navarra") { var k = Math.floor(Math.random() * (NZ - 1)), t2 = ZONES[k]; ZONES[k] = ZONES[NZ - 1]; ZONES[NZ - 1] = t2; }
  }
  function newGame() {
    shuffleZones();
    buildLevel();
    score = 0; nCoins = 0; nStamps = 0; nEn = 0; nToro = 0; lives = 3; winBonus = { time: 0, lives: 0, full: false }; timeT = 0; checkpoint = 2 * T;
    sparks = []; sparkT = 0; particles = []; msg = ""; msgT = 0; zoneShown = -1; winT = 0;
    spawnPlayer();
  }
  function spawnPlayer() {
    player = { x: checkpoint, y: GY - 56, w: 22, h: 56, vx: 0, vy: 0, onGround: false, face: 1, frame: 0, frameT: 0, coyote: 0, inv: 1.2 };
    camX = Math.max(0, checkpoint - 120);
    toro = { active: false, done: toro && toro.done && checkpoint > triggers.toroEnd, x: 0, y: GY - 38, w: 56, h: 38, vy: 0, onGround: true };
    // los enemigos vuelven a su sitio al reaparecer
  }

  /* ---------- sonido muy simple ---------- */
  var actx = null, muted = false;
  function beep(freq, dur, type, vol, slide) {
    if (muted) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime;
      o.type = type || "square"; o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
      g.gain.setValueAtTime(vol || 0.05, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + dur);
    } catch (e) {}
  }
  var sfx = {
    jump: function () { beep(380, .16, "square", .035, 720); },
    coin: function () { beep(988, .07, "square", .03); setTimeout(function () { beep(1319, .12, "square", .03); }, 60); },
    stomp: function () { beep(220, .12, "triangle", .08, 90); },
    hurt: function () { beep(300, .35, "sawtooth", .05, 70); },
    stamp: function () { [523, 659, 784, 1047].forEach(function (f, i) { setTimeout(function () { beep(f, .12, "square", .035); }, i * 80); }); },
    ole: function () { [392, 494, 587, 784].forEach(function (f, i) { setTimeout(function () { beep(f, .16, "triangle", .07); }, i * 110); }); }
  };

  /* ---------- utilidades ---------- */
  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function zoneAt(x) { return Math.max(0, Math.min(ZONES.length - 1, Math.floor(x / ZW))); }
  function say(t, d) { msg = t; msgT = d || 1.6; }
  function puff(x, y, col, n) { for (var i = 0; i < (n || 8); i++) particles.push({ x: x, y: y, vx: (Math.random() - .5) * 220, vy: -Math.random() * 220, t: .6, col: col || "#fff" }); }

  function moveBody(b, dt, isPlayer) {
    var prevBottom = b.y + b.h;
    b.x += b.vx * dt;
    for (var i = 0; i < solids.length; i++) {
      var s = solids[i];
      if (s.x > b.x + 80 || s.x + s.w < b.x - 80) continue;
      if (overlap(b, s)) {
        if (b.vx > 0) b.x = s.x - b.w; else if (b.vx < 0) b.x = s.x + s.w;
        b.hitWall = true;
      }
    }
    b.vy += 1900 * dt; if (b.vy > 900) b.vy = 900;
    b.y += b.vy * dt;
    b.onGround = false;
    for (i = 0; i < solids.length; i++) {
      s = solids[i];
      if (s.x > b.x + 80 || s.x + s.w < b.x - 80) continue;
      if (overlap(b, s)) {
        if (b.vy > 0) { b.y = s.y - b.h; b.vy = 0; b.onGround = true; }
        else if (b.vy < 0) { b.y = s.y + s.h; b.vy = 0; }
      }
    }
    if (b.vy >= 0) {
      for (i = 0; i < plats.length; i++) {
        var p = plats[i];
        if (b.x + b.w > p.x + 2 && b.x < p.x + p.w - 2 && prevBottom <= p.y + 1 && b.y + b.h >= p.y) {
          b.y = p.y - b.h; b.vy = 0; b.onGround = true;
        }
      }
    }
  }

  function hurt() {
    if (player.inv > 0 || state !== "play") return;
    lives--; sfx.hurt();
    state = "dead"; deadT = 1.3;
    player.vy = -520; player.vx = 0;
  }

  /* ---------- actualización ---------- */
  function update(dt) {
    if (msgT > 0) msgT -= dt;
    particles.forEach(function (p) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; });
    particles = particles.filter(function (p) { return p.t > 0; });

    if (state === "dead") {
      deadT -= dt; player.vy += 1900 * dt; player.y += player.vy * dt;
      if (deadT <= 0) {
        if (lives <= 0) { state = "over"; winT = 0; finish(); }
        else { spawnPlayer(); state = "play"; }
      }
      return;
    }
    if (state === "over") { winT += dt; return; }
    if (state === "win") { winT += dt; player.vx = 60; player.frameT += dt; if (player.x < META_X + 70) player.x += 60 * dt; else player.vx = 0; return; }
    if (state !== "play") return;

    timeT += dt;
    var P = player;
    /* movimiento lateral con inercia */
    var target = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
    var acc = P.onGround ? 1500 : 1000, maxV = 210;
    if (target) { P.vx += target * acc * dt; P.face = target; } else { var fr = (P.onGround ? 1600 : 500) * dt; P.vx = Math.abs(P.vx) <= fr ? 0 : P.vx - Math.sign(P.vx) * fr; }
    if (P.vx > maxV) P.vx = maxV; if (P.vx < -maxV) P.vx = -maxV;
    /* salto con margen (coyote) y búfer */
    if (jumpBuf > 0) jumpBuf -= dt;
    P.coyote = P.onGround ? 0.09 : P.coyote - dt;
    if (jumpBuf > 0 && P.coyote > 0) { P.vy = -660; P.coyote = 0; jumpBuf = 0; sfx.jump(); }
    if (!jumpHeld && P.vy < -260) P.vy = -260; // salto corto si sueltas
    moveBody(P, dt, true);
    if (P.x < camX) { P.x = camX; if (P.vx < 0) P.vx = 0; }
    if (P.x > LEVEL_END - P.w) P.x = LEVEL_END - P.w;
    if (P.inv > 0) P.inv -= dt;
    /* animación */
    P.frameT += dt * Math.abs(P.vx) / 22;
    /* caída al agua o al vacío */
    if (P.y > VH + 30) { P.inv = 0; hurt(); return; }

    /* cámara: sigue al jugador hacia delante y también hacia atrás
       (se puede volver a por un sello olvidado; el tiempo sigue corriendo) */
    var ahead = P.x - VW * 0.38, back = P.x - VW * 0.28;
    if (ahead > camX) camX = ahead;
    else if (back < camX) camX = Math.max(0, back);
    if (camX > LEVEL_END - VW) camX = LEVEL_END - VW;

    /* checkpoint al entrar en cada zona */
    var z = zoneAt(P.x + P.w / 2);
    if (z !== zoneShown) { zoneShown = z; if (z * ZW + 2 * T > checkpoint) checkpoint = z * ZW + 2 * T; }

    /* monedas y sellos */
    for (var i = 0; i < coins.length; i++) { var c = coins[i]; if (!c.taken && Math.abs(c.x + 8 - (P.x + P.w / 2)) < 18 && Math.abs(c.y + 8 - (P.y + P.h / 2)) < 34) { c.taken = true; nCoins++; score += 10; sfx.coin(); } }
    for (i = 0; i < stamps.length; i++) { var s = stamps[i]; if (!s.taken && overlap(P, { x: s.x, y: s.y, w: 22, h: 22 })) { s.taken = true; nStamps++; score += 1000; sfx.stamp(); say("¡Sello de " + ZONES[s.z].name + "! +1000", 2); puff(s.x + 11, s.y + 11, "#e0b23c", 14); } }

    /* enemigos */
    enemies.forEach(function (e) {
      if (!e.alive) { e.dead -= dt; e.y += e.vy * dt; e.vy += 900 * dt; e.x += e.vx * dt; return; }
      if (e.x > camX + VW + 200 || e.x < camX - 300) return;
      e.t += dt;
      var def = EN[e.kind];
      e.w = def.w; e.h = def.h;
      if (!e.init) { e.init = true; e.y = e.y - e.h; e.baseY = e.y; e.vx = -def.speed; }
      if (def.fly) {
        e.x += e.vx * dt; e.y = e.baseY + Math.sin(e.t * 2.4) * 18;
      } else {
        if (def.hop && e.onGround && e.t > (e.nextHop || 1)) { e.vy = -470; e.nextHop = e.t + 1.1 + Math.random() * 0.6; }
        e.hitWall = false; moveBody(e, dt);
        if (e.hitWall) e.vx = -e.vx;
        if (e.min !== undefined) { if (e.x < e.min) e.vx = Math.abs(e.vx); if (e.x > e.max) e.vx = -Math.abs(e.vx); }
        if (e.y > VH + 50) e.alive = false;
      }
      if (P.inv > 0) return;
      if (overlap(P, e)) {
        var stomp = P.vy > 60 && P.y + P.h - e.y < 20 && def.stomp !== false;
        if (stomp) {
          e.alive = false; e.dead = 1.5; e.vy = def.fly ? -200 : -260; e.vx = def.fly ? 160 : 0;
          P.vy = jumpHeld ? -560 : -400; score += 100; nEn++; sfx.stomp(); puff(e.x + e.w / 2, e.y, def.puff, 10);
          if (def.say) say(def.say, 1);
        } else hurt();
      }
    });

    /* el toro del encierro */
    if (!toro.done && !toro.active && P.x > triggers.toroStart && P.x < triggers.toroEnd) {
      toro.active = true; toro.x = camX - 70; toro.vy = 0; toro.y = GY - toro.h; say("¡Corre, que viene el toro!", 2);
    }
    if (toro.active) {
      // Siempre a la vista: si te alejas, acelera para no quedarse fuera de pantalla
      var gap = P.x - (toro.x + toro.w);
      toro.vx = gap > 200 ? 260 : gap > 110 ? 215 : 168;
      var tb = { x: toro.x, y: toro.y, w: toro.w, h: toro.h, vx: toro.vx, vy: toro.vy };
      // salta las vallas cuando las tiene delante (y si se atasca en algo)
      if (toro.onGround) {
        if (toro.stuck > 0.08) tb.vy = -600;
        else for (i = 0; i < solids.length; i++) { var v = solids[i]; if (v.kind === "valla" && v.x - (toro.x + toro.w) < 34 && v.x - (toro.x + toro.w) > 0) { tb.vy = -560; break; } }
      }
      var bx = toro.x;
      moveBody(tb, dt); toro.x = tb.x; toro.y = tb.y; toro.vy = tb.vy; toro.onGround = tb.onGround;
      toro.stuck = toro.x - bx < toro.vx * dt * 0.3 ? (toro.stuck || 0) + dt : 0;
      if (toro.y > GY + 40) { toro.x = camX - 20; toro.y = GY - toro.h; toro.vy = 0; } // si cae a un hueco, vuelve a salir
      if (toro.x < camX - 24) toro.x = camX - 24; // nunca se queda escondido detrás de la pantalla
      if (overlap(P, { x: toro.x + 8, y: toro.y + 4, w: toro.w - 10, h: toro.h - 4 })) hurt();
      if (P.x > triggers.toroEnd) { toro.active = false; toro.done = true; toro.gone = 1.5; score += 300; nToro++; sfx.ole(); say("¡Olé! El toro entra al corral +300", 2.2); }
    }
    if (toro.gone > 0) { toro.gone -= dt; toro.x += 140 * dt; }

    /* mascletà: petardos que caen en Valencia */
    var m = triggers.mascleta;
    if (P.x > m[0] && P.x < m[1]) {
      sparkT -= dt;
      if (sparkT <= 0) { sparkT = 0.55 + Math.random() * 0.4; sparks.push({ x: P.x + 30 + Math.random() * 220, y: -20, warn: 0.75, vy: 0 }); }
      if (!P.mascleta) { P.mascleta = true; say("¡Mascletà! Ojo con los petardos", 2); }
    }
    sparks.forEach(function (s) {
      if (s.warn > 0) { s.warn -= dt; return; }
      s.vy += 1400 * dt; s.y += s.vy * dt;
      if (s.y > GY - 8 && !s.boom) { s.boom = 0.3; beep(90, .15, "sawtooth", .05, 40); puff(s.x, GY - 4, "#ffcf4a", 8); }
      if (!s.boom && overlap(P, { x: s.x - 6, y: s.y - 6, w: 12, h: 12 })) hurt();
      if (s.boom) s.boom -= dt;
    });
    sparks = sparks.filter(function (s) { return !(s.boom !== undefined && s.boom <= 0); });

    /* meta */
    if (P.x > META_X) {
      state = "win"; winT = 0;
      finish(); sfx.ole();
      for (i = 0; i < 60; i++) particles.push({ x: META_X + Math.random() * 200 - 60, y: 40 + Math.random() * 60, vx: (Math.random() - .5) * 200, vy: -Math.random() * 150, t: 2.5, col: ["#e0b23c", "#c9483f", "#4f8c5b", "#3f8fc9", "#fff"][i % 5] });
    }
  }
  var winBonus = { time: 0, lives: 0, full: false };
  /* Fin de partida (meta o sin vidas): las vidas que queden valen 500 cada una;
     el extra de rapidez (TIME_BONUS menos 10 por segundo) solo con todos los sellos y en la meta. */
  function finish() {
    var full = state === "win" && nStamps === NZ;
    winBonus = { time: full ? Math.max(0, TIME_BONUS - Math.floor(timeT) * 10) : 0, lives: lives * 500, full: full };
    score += winBonus.time + winBonus.lives; saveBest();
    if (typeof window.onViajeEnd === "function") { try { window.onViajeEnd(score); } catch (e) {} }
  }
  function breakdown() {
    var r = [
      ["Sellos", nStamps + " × 1000", "+" + nStamps * 1000],
      ["Monedas", nCoins + " × 10", "+" + nCoins * 10],
      ["Enemigos pisados", nEn + " × 100", "+" + nEn * 100]
    ];
    if (nToro) r.push(["Escapar del toro", nToro + " × 300", "+" + nToro * 300]);
    r.push(["Vidas que te quedan", lives + " × 500", "+" + winBonus.lives]);
    if (winBonus.full) {
      r.push(["Extra de rapidez", "", "+" + TIME_BONUS]);
      r.push(["Tiempo", Math.floor(timeT) + " s × 10", "−" + (TIME_BONUS - winBonus.time)]);
    } else r.push(["Extra de rapidez", state === "win" ? "faltan " + (NZ - nStamps) + " sellos" : "no llegaste a la meta", "0"]);
    return r;
  }
  function saveBest() { if (score > best) { best = score; try { localStorage.setItem("cheno-viaje-best", String(best)); } catch (e) {} } }

  /* ---------- enemigos: tamaños y dibujo ---------- */
  var EN = {
    paja:     { w: 26, h: 24, speed: 70,  puff: "#e6c46a" },
    oveja:    { w: 34, h: 26, speed: 40,  puff: "#ffffff", say: "¡Beeee!" },
    barril:   { w: 26, h: 28, speed: 95,  puff: "#7a4a26" },
    queso:    { w: 30, h: 28, speed: 85,  puff: "#e6c46a" },
    paloma:   { w: 26, h: 18, speed: 55,  puff: "#c7ccd2", fly: true },
    chulapo:  { w: 22, h: 46, speed: 55,  puff: "#555", say: "¡Ay, chulapo!" },
    naranja:  { w: 22, h: 22, speed: 105, puff: "#f08a2a" },
    gaviota:  { w: 30, h: 18, speed: 70,  puff: "#ffffff", fly: true },
    patinete: { w: 30, h: 40, speed: 120, puff: "#3f8fc9" },
    roca:     { w: 26, h: 26, speed: 80,  puff: "#5a4e4c" },
    fruta:    { w: 24, h: 24, speed: 90,  puff: "#c9483f" },
    manzana:  { w: 22, h: 22, speed: 100, puff: "#8fbf3a" },
    armadura: { w: 24, h: 46, speed: 50,  puff: "#9aa0a6", say: "¡Clonc!" },
    rana:     { w: 26, h: 20, speed: 60,  puff: "#6fae3e", hop: true, say: "¡Croac!" },
    vaca:     { w: 42, h: 32, speed: 35,  puff: "#ffffff", say: "¡Muuu!" }
  };
  function outline() { ctx.strokeStyle = "#1f2430"; ctx.lineWidth = 2; ctx.stroke(); }
  function circle(x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  function drawEnemy(e) {
    var x = e.x, y = e.y, w = e.w, h = e.h, t = e.t, dir = e.vx > 0 ? 1 : -1;
    ctx.save();
    if (!e.alive) { ctx.globalAlpha = Math.max(0, e.dead / 1.5); }
    switch (e.kind) {
      case "paja": case "queso": case "naranja": case "barril": case "roca": case "fruta": case "manzana": {
        var r = h / 2, cx = x + w / 2, cy = y + r, rot = -e.x / r;
        ctx.translate(cx, cy); ctx.rotate(rot);
        if (e.kind === "paja") { circle(0, 0, r, "#e3bd5c"); ctx.strokeStyle = "#b08a33"; ctx.lineWidth = 2; for (var k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(0, 0, r - 3 - k * 3, k, k + 3.5); ctx.stroke(); } ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); outline(); }
        if (e.kind === "queso") { circle(0, 0, r, "#e2b45a"); circle(0, 0, r - 5, "#f4d38a"); ctx.strokeStyle = "#8a6423"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-r + 5, 0); ctx.lineTo(r - 5, 0); ctx.moveTo(0, -r + 5); ctx.lineTo(0, r - 5); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); outline(); }
        if (e.kind === "naranja") { circle(0, 0, r, "#f08a2a"); circle(-3, -4, 3, "#ffb565"); ctx.fillStyle = "#3f7a33"; ctx.fillRect(-2, -r - 3, 4, 5); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); outline(); }
        if (e.kind === "roca") { circle(0, 0, r, "#4a4241"); circle(-4, -5, 3, "#6a605e"); circle(5, 4, 2.5, "#2e2928"); circle(4, -6, 2, "#c9483f"); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); outline(); }
        if (e.kind === "fruta") { circle(0, 0, r, "#b8323a"); circle(-4, -4, 3, "#e0646a"); ctx.fillStyle = "#7a1f26"; ctx.beginPath(); ctx.moveTo(-4, -r - 4); ctx.lineTo(0, -r + 2); ctx.lineTo(4, -r - 4); ctx.lineTo(2, -r - 1); ctx.lineTo(-2, -r - 1); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); outline(); }
        if (e.kind === "manzana") { circle(0, 0, r, "#8fbf3a"); circle(-3, -4, 3, "#c2e07a"); ctx.fillStyle = "#6b4a30"; ctx.fillRect(-1, -r - 4, 2, 5); ctx.fillStyle = "#4f8c3b"; ctx.fillRect(1, -r - 3, 5, 3); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); outline(); }
        if (e.kind === "barril") { circle(0, 0, r, "#8a5530"); ctx.strokeStyle = "#3b2a1c"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r - 4, 0, 7); ctx.stroke(); ctx.fillStyle = "#5a361c"; ctx.fillRect(-2, -r + 3, 4, 2 * r - 6); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); outline(); }
        ctx.restore();
        // ojos fijos (no giran) para que se vea que son "malos"
        if (e.alive) { circle(cx - 5, cy - 3, 3.2, "#fff"); circle(cx + 5, cy - 3, 3.2, "#fff"); circle(cx - 5 + dir, cy - 2, 1.6, "#1f2430"); circle(cx + 5 + dir, cy - 2, 1.6, "#1f2430"); ctx.strokeStyle = "#1f2430"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx - 8, cy - 8); ctx.lineTo(cx - 2, cy - 6); ctx.moveTo(cx + 8, cy - 8); ctx.lineTo(cx + 2, cy - 6); ctx.stroke(); }
        return;
      }
      case "oveja": {
        var leg = Math.sin(t * 10) * 3;
        ctx.fillStyle = "#3a3330"; ctx.fillRect(x + 7, y + 18, 4, 8 + leg); ctx.fillRect(x + 23, y + 18, 4, 8 - leg);
        ctx.beginPath(); for (var k2 = 0; k2 < 5; k2++) ctx.arc(x + 6 + k2 * 5.5, y + 10 + (k2 % 2) * 3, 8, 0, 7); ctx.fillStyle = "#fbf8f0"; ctx.fill(); ctx.strokeStyle = "#1f2430"; ctx.lineWidth = 1.5; ctx.stroke();
        var hx = dir < 0 ? x - 2 : x + w - 8; rr(hx, y + 4, 11, 12, 4); ctx.fillStyle = "#3a3330"; ctx.fill();
        circle(hx + (dir < 0 ? 3 : 7), y + 9, 1.4, "#fff");
        ctx.restore(); return;
      }
      case "paloma": case "gaviota": {
        var flap = Math.sin(t * 14) * 7, body = e.kind === "paloma" ? "#8d95a1" : "#f4f4f0";
        ctx.translate(x + w / 2, y + h / 2); if (dir > 0) ctx.scale(-1, 1);
        ctx.beginPath(); ctx.ellipse(0, 2, w / 2 - 2, h / 2 - 3, 0, 0, 7); ctx.fillStyle = body; ctx.fill(); outline();
        ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(6, -10 - flap); ctx.lineTo(12, 0); ctx.closePath(); ctx.fillStyle = e.kind === "paloma" ? "#6f7884" : "#cfd6dd"; ctx.fill(); outline();
        circle(-w / 2 + 3, -1, 5, body); circle(-w / 2 + 2, -2, 1.4, "#1f2430");
        ctx.beginPath(); ctx.moveTo(-w / 2 - 2, -1); ctx.lineTo(-w / 2 - 7, 1); ctx.lineTo(-w / 2 - 2, 2); ctx.fillStyle = "#e0a43a"; ctx.fill();
        ctx.restore(); return;
      }
      case "chulapo": case "armadura": case "vaca": case "patinete": case "rana": {
        var SZ = { chulapo: 52, armadura: 52, vaca: 42, patinete: 56, rana: 26 }[e.kind];
        var bob = e.kind === "rana" ? 0 : Math.abs(Math.sin(t * 9)) * 2;
        var sq = e.kind === "rana" && e.onGround === false ? 1.12 : 1;
        drawSpr(e.kind, x + w / 2, y + h + 2 - bob, SZ * sq, dir > 0);
        ctx.restore(); return;
      }
    }
    ctx.restore();
  }

  function drawToro(tx, ty, w, h, run) {
    var leg = run ? Math.sin(performance.now() / 50) * 4 : 0;
    ctx.save(); ctx.translate(tx, ty);
    ctx.fillStyle = "#2b2320";
    ctx.fillRect(w * .28, h * .74, 6, h * .3 + leg); ctx.fillRect(w * .66, h * .74, 6, h * .3 - leg);
    ctx.beginPath(); ctx.ellipse(w * .45, h * .55, w * .38, h * .34, 0, 0, 7); ctx.fill(); outline();
    ctx.beginPath(); ctx.ellipse(w * .86, h * .42, w * .15, h * .22, 0, 0, 7); ctx.fill(); outline();
    ctx.strokeStyle = "#efe7d4"; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(w * .82, h * .24); ctx.quadraticCurveTo(w * .78, h * .02, w * .9, -h * .04); ctx.moveTo(w * .94, h * .26); ctx.quadraticCurveTo(w * 1.05, h * .08, w * 1.02, -h * .02); ctx.stroke();
    ctx.lineCap = "butt";
    circle(w * .92, h * .4, 2, "#fff"); ctx.fillStyle = "#c9483f"; ctx.fillRect(w * .5, h * .2, 6, 6); // divisa
    ctx.strokeStyle = "#2b2320"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(w * .08, h * .45); ctx.quadraticCurveTo(-4, h * .5, w * .02, h * .8); ctx.stroke();
    ctx.restore();
  }

  /* ---------- decorados ---------- */
  /* figuras ilustradas (assets/img/minijuego-sprites) */
  var SPR = {};
  ["falla", "chulapo", "quijote", "castell", "oso", "armadura", "rana", "vaca", "patinete"].forEach(function (k) { var im = new Image(); im.src = "assets/img/minijuego-sprites/" + k + ".webp"; SPR[k] = im; });
  function sprOk(k) { var im = SPR[k]; return im && im.complete && im.naturalWidth; }
  // dibuja la figura con la base en (cx, bottom) y alto dh; flip la gira (las figuras miran a la izquierda)
  function drawSpr(k, cx, bottom, dh, flip) {
    if (!sprOk(k)) return false;
    var im = SPR[k], dw = dh * im.naturalWidth / im.naturalHeight;
    ctx.save(); ctx.translate(cx, bottom); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(im, -dw / 2, -dh, dw, dh); ctx.restore(); return true;
  }
  function drawDeco(d) {
    var x = d.x, s = d.s || 1, g = GY;
    switch (d.kind) {
      case "cartel": {
        ctx.fillStyle = "#6b4a30"; ctx.fillRect(x + 20, g - 46, 5, 46);
        rr(x - 14, g - 70, 74, 30, 4); ctx.fillStyle = "#f4ead2"; ctx.fill(); outline();
        ctx.fillStyle = "#274c78"; ctx.font = "800 10px Poppins, sans-serif"; ctx.textAlign = "center";
        ctx.fillText(ZONES[d.z].name.toUpperCase(), x + 23, g - 58); ctx.font = "600 7px Poppins, sans-serif"; ctx.fillText((d.z + 1) + " / " + NZ, x + 23, g - 47); ctx.textAlign = "left";
        return;
      }
      case "molino": {
        var H = 120 * s, W = 46 * s, cx = x + W / 2, top = g - H;
        ctx.beginPath(); ctx.moveTo(x, g); ctx.lineTo(x + W, g); ctx.lineTo(x + W * .84, top + H * .25); ctx.lineTo(x + W * .16, top + H * .25); ctx.closePath(); ctx.fillStyle = "#f7f3ea"; ctx.fill(); outline();
        ctx.beginPath(); ctx.moveTo(x + W * .08, top + H * .26); ctx.lineTo(x + W * .92, top + H * .26); ctx.lineTo(cx, top + H * .06); ctx.closePath(); ctx.fillStyle = "#5b4a3a"; ctx.fill(); outline();
        rr(cx - 5, g - 22 * s, 10, 22 * s, 4); ctx.fillStyle = "#274c78"; ctx.fill();
        ctx.fillStyle = "#274c78"; ctx.fillRect(cx - 4, top + H * .45, 8, 9);
        var ang = performance.now() / 900, hy = top + H * .2;
        for (var a = 0; a < 4; a++) {
          var an = ang + a * Math.PI / 2, L = H * .55;
          ctx.save(); ctx.translate(cx, hy); ctx.rotate(an);
          ctx.fillStyle = "#6b4a30"; ctx.fillRect(0, -1.5, L, 3);
          ctx.strokeStyle = "#6b4a30"; ctx.lineWidth = 1; ctx.strokeRect(L * .3, 1.5, L * .7, 9 * s);
          ctx.fillStyle = "rgba(247,243,234,.85)"; ctx.fillRect(L * .3, 1.5, L * .7, 9 * s);
          ctx.restore();
        }
        circle(cx, hy, 3.5, "#3a2a1c");
        return;
      }
      case "quijote": { // Don Quijote a caballo, cargando contra el molino
        var qb = Math.abs(Math.sin(performance.now() / 120)) * 3;
        drawSpr("quijote", x + 40, g + 2 - qb, 84, false);
        return;
      }
      case "olivo": {
        ctx.fillStyle = "#6b4a30"; ctx.fillRect(x + 18, g - 30, 7, 30);
        [[10, -40, 16], [28, -44, 18], [20, -56, 16]].forEach(function (c) { circle(x + c[0], g + c[1], c[2], "#7c9a3c"); });
        circle(x + 14, g - 46, 6, "#91b04c"); return;
      }
      case "vina": {
        for (var v = 0; v < 6; v++) { var vx = x + v * 40; ctx.fillStyle = "#6b4a30"; ctx.fillRect(vx + 10, g - 22, 3, 22); circle(vx + 11, g - 26, 10, "#5f8a34"); circle(vx + 4, g - 20, 7, "#6f9c3e"); circle(vx + 18, g - 20, 7, "#6f9c3e"); circle(vx + 14, g - 14, 3, "#5b2a5c"); circle(vx + 17, g - 13, 3, "#5b2a5c"); }
        return;
      }
      case "bodega": {
        ctx.beginPath(); ctx.moveTo(x, g); ctx.lineTo(x, g - 60); ctx.quadraticCurveTo(x + 60, g - 110, x + 120, g - 60); ctx.lineTo(x + 120, g); ctx.closePath(); ctx.fillStyle = "#c9a27a"; ctx.fill(); outline();
        ctx.beginPath(); ctx.moveTo(x + 36, g); ctx.lineTo(x + 36, g - 40); ctx.arc(x + 60, g - 40, 24, Math.PI, 0); ctx.lineTo(x + 84, g); ctx.closePath(); ctx.fillStyle = "#3b2a1c"; ctx.fill();
        ctx.fillStyle = "#f4ead2"; ctx.font = "800 9px Poppins, sans-serif"; ctx.textAlign = "center"; ctx.fillText("BODEGA", x + 60, g - 72); ctx.textAlign = "left";
        return;
      }
      case "chimenea": { // Castildetierra (Bardenas)
        ctx.save(); ctx.translate(x, g); ctx.scale(s, s);
        ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(-20, -60); ctx.lineTo(-12, -110); ctx.lineTo(12, -110); ctx.lineTo(20, -60); ctx.lineTo(50, 0); ctx.closePath(); ctx.fillStyle = "#e0a47c"; ctx.fill(); outline();
        ctx.beginPath(); ctx.ellipse(0, -114, 22, 8, 0, 0, 7); ctx.fillStyle = "#b9785a"; ctx.fill(); outline();
        ctx.strokeStyle = "rgba(150,90,60,.5)"; ctx.lineWidth = 2; [-30, -50, -80].forEach(function (yy) { ctx.beginPath(); ctx.moveTo(-40 - yy * .3, yy); ctx.lineTo(40 + yy * .3, yy); ctx.stroke(); });
        ctx.restore(); return;
      }
      case "corral": {
        ctx.fillStyle = "#7a5a36"; for (var cxx = 0; cxx < 5; cxx++) ctx.fillRect(x + cxx * 16, g - 40, 5, 40);
        ctx.fillRect(x - 2, g - 34, 84, 5); ctx.fillRect(x - 2, g - 18, 84, 5);
        ctx.fillStyle = "#c9483f"; ctx.fillRect(x + 20, g - 58, 40, 14); ctx.fillStyle = "#fff"; ctx.font = "800 8px Poppins, sans-serif"; ctx.fillText("CORRAL", x + 23, g - 48);
        return;
      }
      case "ermita": { // San Juan de Gaztelugatxe / ermita en la costa
        ctx.beginPath(); ctx.moveTo(x - 20, g); ctx.quadraticCurveTo(x + 40, g - 90, x + 100, g); ctx.closePath(); ctx.fillStyle = "#6f8b5a"; ctx.fill(); outline();
        rr(x + 26, g - 82, 30, 22, 2); ctx.fillStyle = "#f4f1ea"; ctx.fill(); outline();
        ctx.beginPath(); ctx.moveTo(x + 22, g - 82); ctx.lineTo(x + 41, g - 96); ctx.lineTo(x + 60, g - 82); ctx.closePath(); ctx.fillStyle = "#b34a3a"; ctx.fill(); outline();
        return;
      }
      case "caserio": {
        rr(x, g - 64, 110, 64, 2); ctx.fillStyle = "#f4f1ea"; ctx.fill(); outline();
        ctx.beginPath(); ctx.moveTo(x - 10, g - 62); ctx.lineTo(x + 55, g - 100); ctx.lineTo(x + 120, g - 62); ctx.closePath(); ctx.fillStyle = "#b34a3a"; ctx.fill(); outline();
        ctx.fillStyle = "#6b4a30"; ctx.fillRect(x + 10, g - 50, 90, 4); ctx.fillRect(x + 44, g - 36, 22, 36);
        ctx.fillStyle = "#4f7a3a"; ctx.fillRect(x + 14, g - 40, 14, 12); ctx.fillRect(x + 82, g - 40, 14, 12);
        return;
      }
      case "km0": {
        rr(x, g - 4, 40, 6, 2); ctx.fillStyle = "#e0b23c"; ctx.fill(); outline();
        rr(x + 50, g - 110, 70, 110, 2); ctx.fillStyle = "#e9d9c0"; ctx.fill(); outline(); // Casa de Correos
        ctx.fillStyle = "#8a6a42"; for (var wi = 0; wi < 3; wi++) { ctx.fillRect(x + 58 + wi * 20, g - 80, 10, 16); ctx.fillRect(x + 58 + wi * 20, g - 46, 10, 16); }
        rr(x + 75, g - 140, 20, 30, 2); ctx.fillStyle = "#e9d9c0"; ctx.fill(); outline(); circle(x + 85, g - 128, 6, "#fff"); ctx.beginPath(); ctx.arc(x + 85, g - 128, 6, 0, 7); outline();
        ctx.fillStyle = "#1f2430"; ctx.font = "700 7px Poppins, sans-serif"; ctx.fillText("KM 0", x + 10, g - 7);
        return;
      }
      case "farola": {
        ctx.fillStyle = "#2b2b2b"; ctx.fillRect(x + 6, g - 70, 4, 70); ctx.fillRect(x + 2, g - 6, 12, 6);
        rr(x, g - 84, 16, 16, 3); ctx.fillStyle = ZONES[d.z].id === "barcelona" ? "#ffe08a" : "#f4ead2"; ctx.fill(); outline();
        if (ZONES[d.z].id === "barcelona") { ctx.fillStyle = "rgba(255,224,138,.18)"; ctx.beginPath(); ctx.arc(x + 8, g - 76, 30, 0, 7); ctx.fill(); }
        return;
      }
      case "oso": { // el oso y el madroño sobre su pedestal; la copa es una plataforma (plat "copa")
        drawSpr("oso", x + 44, g - 2 * T + 2, 104, false);
        return;
      }
      case "hemisferic": {
        ctx.beginPath(); ctx.ellipse(x + 90, g - 2, 100, 46, 0, Math.PI, 0); ctx.fillStyle = "#f4f4f0"; ctx.fill(); outline();
        ctx.beginPath(); ctx.ellipse(x + 90, g - 8, 44, 26, 0, Math.PI, 0); ctx.fillStyle = "#9bc3d9"; ctx.fill(); outline();
        ctx.strokeStyle = "rgba(31,36,48,.35)"; ctx.lineWidth = 1.5; for (var r2 = 0; r2 < 6; r2++) { ctx.beginPath(); ctx.moveTo(x + 90, g - 8); ctx.lineTo(x + 50 + r2 * 16, g - 34); ctx.stroke(); }
        ctx.fillStyle = "rgba(63,143,201,.5)"; ctx.fillRect(x - 10, g - 4, 200, 4);
        return;
      }
      case "naranjo": { // con d.fruit es un manzano
        ctx.fillStyle = "#6b4a30"; ctx.fillRect(x + 14, g - 28, 6, 28);
        circle(x + 17, g - 44, 22, d.fruit ? "#4f8c3b" : "#3f7a33"); [[-10, -6], [8, -10], [12, 6], [-6, 8], [0, -16]].forEach(function (c) { circle(x + 17 + c[0], g - 44 + c[1], 3.5, d.fruit || "#f08a2a"); });
        return;
      }
      case "palmera": {
        ctx.strokeStyle = "#8a6a42"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x + 14, g); ctx.quadraticCurveTo(x + 6, g - 50, x + 20, g - 96); ctx.stroke();
        ctx.strokeStyle = "#6b4a30"; ctx.lineWidth = 1.5; for (var pk = 0; pk < 9; pk++) { var py = g - 8 - pk * 10; ctx.beginPath(); ctx.moveTo(x + 8 + pk * .4, py); ctx.lineTo(x + 17 + pk * .4, py - 2); ctx.stroke(); }
        ctx.fillStyle = "#4f8c3b";
        [[-1, -.2], [1, -.2], [-1, .6], [1, .6], [-.5, -.9], [.5, -.9]].forEach(function (f) { ctx.beginPath(); ctx.moveTo(x + 20, g - 96); ctx.quadraticCurveTo(x + 20 + f[0] * 24, g - 114 + f[1] * 16, x + 20 + f[0] * 40, g - 90 + f[1] * 26); ctx.quadraticCurveTo(x + 20 + f[0] * 20, g - 100 + f[1] * 10, x + 20, g - 93); ctx.fill(); });
        circle(x + 18, g - 92, 3, "#7a4a26"); circle(x + 23, g - 91, 3, "#7a4a26");
        return;
      }
      case "casita": { // casa blanca de Lanzarote, puerta y ventanas verdes
        rr(x, g - 50, 70, 50, 2); ctx.fillStyle = "#f7f5ef"; ctx.fill(); outline();
        ctx.fillStyle = "#f7f5ef"; ctx.fillRect(x + 44, g - 64, 18, 16); ctx.strokeStyle = "#1f2430"; ctx.lineWidth = 2; ctx.strokeRect(x + 44, g - 64, 18, 16);
        ctx.fillStyle = "#3f8a4f"; ctx.fillRect(x + 28, g - 30, 14, 30); ctx.fillRect(x + 8, g - 36, 12, 12); ctx.fillRect(x + 50, g - 36, 12, 12);
        return;
      }
      case "cipres": {
        ctx.beginPath(); ctx.moveTo(x + 12, g - 110); ctx.quadraticCurveTo(x + 26, g - 60, x + 20, g - 6); ctx.lineTo(x + 4, g - 6); ctx.quadraticCurveTo(x - 2, g - 60, x + 12, g - 110); ctx.fillStyle = "#3f6a3a"; ctx.fill(); outline();
        ctx.fillStyle = "#6b4a30"; ctx.fillRect(x + 10, g - 8, 4, 8);
        return;
      }
      case "fuente": { // fuente de los Leones
        ctx.fillStyle = "#e8dfcf"; rr(x, g - 18, 110, 18, 3); ctx.fill(); outline();
        for (var lk = 0; lk < 4; lk++) { var lx = x + 12 + lk * 24; rr(lx, g - 34, 18, 16, 5); ctx.fillStyle = "#d8c7a4"; ctx.fill(); outline(); circle(lx + 4, g - 30, 1.5, "#1f2430"); }
        ctx.fillStyle = "#d8c7a4"; ctx.fillRect(x + 50, g - 66, 10, 32);
        ctx.beginPath(); ctx.ellipse(x + 55, g - 66, 30, 6, 0, 0, 7); ctx.fillStyle = "#e8dfcf"; ctx.fill(); outline();
        ctx.strokeStyle = "rgba(63,143,201,.8)"; ctx.lineWidth = 2; var wv = Math.sin(performance.now() / 200) * 2;
        ctx.beginPath(); ctx.moveTo(x + 55, g - 72); ctx.quadraticCurveTo(x + 40, g - 90 + wv, x + 28, g - 66); ctx.moveTo(x + 55, g - 72); ctx.quadraticCurveTo(x + 70, g - 90 - wv, x + 82, g - 66); ctx.stroke();
        return;
      }
      case "horreo": { // hórreo asturiano
        ctx.fillStyle = "#8a8f94"; [6, 34, 62, 90].forEach(function (px) { ctx.fillRect(x + px, g - 30, 8, 30); ctx.fillRect(x + px - 3, g - 34, 14, 4); });
        rr(x - 4, g - 76, 112, 42, 2); ctx.fillStyle = "#8a5a32"; ctx.fill(); outline();
        ctx.strokeStyle = "#5a3a1e"; ctx.lineWidth = 1.5; for (var hk = 1; hk < 8; hk++) { ctx.beginPath(); ctx.moveTo(x - 4 + hk * 14, g - 76); ctx.lineTo(x - 4 + hk * 14, g - 34); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(x - 16, g - 74); ctx.lineTo(x + 50, g - 108); ctx.lineTo(x + 116, g - 74); ctx.closePath(); ctx.fillStyle = "#b5533a"; ctx.fill(); outline();
        ctx.fillStyle = "#e0b23c"; for (var mk = 0; mk < 5; mk++) circle(x + 10 + mk * 9, g - 40, 3, "#e0b23c"); // maíz colgado
        return;
      }
      case "faro": {
        ctx.beginPath(); ctx.moveTo(x, g); ctx.lineTo(x + 8, g - 130); ctx.lineTo(x + 32, g - 130); ctx.lineTo(x + 40, g); ctx.closePath(); ctx.fillStyle = "#f4f1ea"; ctx.fill(); outline();
        ctx.fillStyle = "#c9483f"; ctx.fillRect(x + 4, g - 50, 32, 14); ctx.fillRect(x + 7, g - 100, 26, 14);
        rr(x + 6, g - 152, 28, 22, 3); ctx.fillStyle = "#ffe08a"; ctx.fill(); outline();
        ctx.beginPath(); ctx.moveTo(x + 4, g - 152); ctx.lineTo(x + 20, g - 166); ctx.lineTo(x + 36, g - 152); ctx.closePath(); ctx.fillStyle = "#c9483f"; ctx.fill(); outline();
        var beam = (Math.sin(performance.now() / 600) + 1) / 2;
        ctx.fillStyle = "rgba(255,230,140," + (0.25 * beam) + ")"; ctx.beginPath(); ctx.moveTo(x + 20, g - 141); ctx.lineTo(x - 120, g - 170); ctx.lineTo(x - 120, g - 112); ctx.closePath(); ctx.fill();
        return;
      }
      case "falla": { // ninot ilustrado
        drawSpr("falla", x + 45, g + 2, 150, false);
        return;
      }
      case "casa": { // fachada modernista
        rr(x, g - 120, 80, 120, 2); ctx.fillStyle = "#3f5f8a"; ctx.fill(); outline();
        ctx.beginPath(); ctx.moveTo(x, g - 120); ctx.quadraticCurveTo(x + 40, g - 150, x + 80, g - 120); ctx.fillStyle = "#4f8c5b"; ctx.fill(); outline();
        for (var fy = 0; fy < 4; fy++) for (var fx = 0; fx < 3; fx++) { rr(x + 10 + fx * 22, g - 108 + fy * 26, 14, 16, 6); ctx.fillStyle = (fx + fy) % 3 ? "#ffe08a" : "#1d2b5a"; ctx.fill(); }
        return;
      }
      case "sagrada": {
        var bx = x, towers = [[0, 150], [22, 190], [44, 210], [66, 190], [88, 150], [110, 120]];
        rr(bx - 10, g - 90, 140, 90, 2); ctx.fillStyle = "#c9a27a"; ctx.fill(); outline();
        towers.forEach(function (tw) {
          var tx = bx + tw[0], th = tw[1];
          ctx.beginPath(); ctx.moveTo(tx, g - 80); ctx.lineTo(tx + 4, g - th); ctx.quadraticCurveTo(tx + 9, g - th - 18, tx + 14, g - th); ctx.lineTo(tx + 18, g - 80); ctx.closePath(); ctx.fillStyle = "#d8b48a"; ctx.fill(); outline();
          circle(tx + 9, g - th - 14, 3, "#e0b23c");
          ctx.fillStyle = "rgba(90,60,40,.45)"; for (var hh = 0; hh < 5; hh++) ctx.fillRect(tx + 6, g - 90 - hh * (th - 90) / 5, 6, 3);
        });
        ctx.fillStyle = "#3b2a1c"; ctx.beginPath(); ctx.moveTo(bx + 40, g); ctx.lineTo(bx + 40, g - 40); ctx.arc(bx + 60, g - 40, 20, Math.PI, 0); ctx.lineTo(bx + 80, g); ctx.fill();
        return;
      }
      case "castell": { // torre humana: se levanta al llegar a la meta
        if (state !== "win" || !sprOk("castell")) return;
        var up = Math.min(1, winT / 2.5), ch = 180, cw = ch * SPR.castell.naturalWidth / SPR.castell.naturalHeight;
        ctx.save(); ctx.beginPath(); ctx.rect(x + 40 - cw, g - ch * up, cw * 2, ch * up + 4); ctx.clip();
        drawSpr("castell", x + 40, g + 2, ch, false); ctx.restore();
        return;
      }
      case "meta": {
        ctx.fillStyle = "#e8e2d5"; ctx.fillRect(x, g - 150, 5, 150); outline();
        var wave = Math.sin(performance.now() / 200) * 3;
        ctx.beginPath(); ctx.moveTo(x + 5, g - 150); ctx.lineTo(x + 62, g - 144 + wave); ctx.lineTo(x + 62, g - 116 + wave); ctx.lineTo(x + 5, g - 122); ctx.closePath(); ctx.fillStyle = "#274c78"; ctx.fill(); outline();
        ctx.fillStyle = "#fff"; ctx.font = "800 11px Poppins, sans-serif"; ctx.fillText("META", x + 14, g - 130 + wave / 2);
        circle(x + 2.5, g - 152, 5, "#e0b23c");
        return;
      }
    }
  }

  /* ---------- sólidos y plataformas ---------- */
  function drawSolid(s) {
    switch (s.kind) {
      case "ground": {
        var gk = ZONES[s.z].ground;
        ctx.fillStyle = tiles[gk]; ctx.save(); ctx.translate(0, 0); ctx.fillRect(s.x, s.y, s.w, s.h); ctx.restore();
        ctx.fillStyle = TOP[gk]; ctx.fillRect(s.x, s.y, s.w, 6);
        ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(s.x, s.y + 6, s.w, 2);
        ctx.strokeStyle = "#1f2430"; ctx.lineWidth = 2; ctx.strokeRect(s.x, s.y, s.w, s.h);
        return;
      }
      case "paja": rr(s.x + 1, s.y + 2, s.w - 2, s.h - 2, 4); ctx.fillStyle = "#e3bd5c"; ctx.fill(); outline(); ctx.strokeStyle = "#b08a33"; ctx.lineWidth = 1.5; for (var i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(s.x + 4, s.y + i * 8); ctx.lineTo(s.x + s.w - 4, s.y + i * 8 + 1); ctx.stroke(); } ctx.fillStyle = "#8a6a42"; ctx.fillRect(s.x + 10, s.y + 2, 3, s.h - 2); return;
      case "barril": rr(s.x + 1, s.y + 1, s.w - 2, s.h - 2, 8); ctx.fillStyle = "#8a5530"; ctx.fill(); outline(); ctx.fillStyle = "#3b2a1c"; ctx.fillRect(s.x + 1, s.y + 8, s.w - 2, 3); ctx.fillRect(s.x + 1, s.y + s.h - 11, s.w - 2, 3); ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fillRect(s.x + 6, s.y + 12, 3, s.h - 24); return;
      case "valla": ctx.fillStyle = "#8a6a42"; ctx.fillRect(s.x + 2, s.y, 6, s.h); ctx.fillRect(s.x + s.w - 8, s.y, 6, s.h); ctx.fillRect(s.x - 2, s.y + 5, s.w + 4, 6); ctx.fillRect(s.x - 2, s.y + 19, s.w + 4, 6); ctx.strokeStyle = "#1f2430"; ctx.lineWidth = 1.5; ctx.strokeRect(s.x - 2, s.y + 5, s.w + 4, 6); ctx.strokeRect(s.x - 2, s.y + 19, s.w + 4, 6); return;
      case "harri": ctx.beginPath(); ctx.moveTo(s.x + 2, s.y + s.h); ctx.lineTo(s.x + 4, s.y + 6); ctx.quadraticCurveTo(s.x + s.w / 2, s.y - 4, s.x + s.w - 4, s.y + 6); ctx.lineTo(s.x + s.w - 2, s.y + s.h); ctx.closePath(); ctx.fillStyle = "#9aa0a6"; ctx.fill(); outline(); return;
      case "muro": rr(s.x + 1, s.y + 1, s.w - 2, s.h - 2, 2); ctx.fillStyle = "#c9a26a"; ctx.fill(); outline(); ctx.fillStyle = "#b08850"; ctx.fillRect(s.x + 1, s.y + 15, s.w - 2, 2); ctx.fillRect(s.x + 15, s.y + 1, 2, 14); ctx.fillRect(s.x + 7, s.y + 17, 2, 14); ctx.fillRect(s.x + 23, s.y + 17, 2, 14); return;
      case "pedestal": rr(s.x, s.y, s.w, s.h, 2); ctx.fillStyle = "#c7ccd2"; ctx.fill(); outline(); ctx.fillStyle = "#9aa0a6"; ctx.fillRect(s.x, s.y, s.w, 6); return;
      case "banco": {
        ctx.beginPath(); ctx.moveTo(s.x, s.y + s.h); ctx.lineTo(s.x, s.y + 8);
        for (var k = 0; k <= 6; k++) ctx.quadraticCurveTo(s.x + k * s.w / 6 - s.w / 12, s.y - 4 * (k % 2 ? 1 : -1), s.x + k * s.w / 6, s.y + 6);
        ctx.lineTo(s.x + s.w, s.y + s.h); ctx.closePath(); ctx.fillStyle = tiles.trencadis; ctx.fill(); outline();
        return;
      }
    }
  }
  function drawPlat(p) {
    var x = p.x, y = p.y, w = p.w;
    switch (p.kind) {
      case "madera": ctx.fillStyle = "#8a6a42"; ctx.fillRect(x, y, w, 10); ctx.strokeStyle = "#1f2430"; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, 10); ctx.fillStyle = "#6b4a30"; for (var i = 0; i < w; i += 16) ctx.fillRect(x + i, y, 2, 10); return;
      case "piedra": rr(x - 2, y, w + 4, 14, 6); ctx.fillStyle = "#9aa0a6"; ctx.fill(); outline(); return;
      case "copa": return; // la copa del madroño ya se dibuja con el oso
      case "toldo": for (var j = 0; j < w; j += 16) { ctx.fillStyle = (j / 16) % 2 ? "#f4f1ea" : "#c9483f"; ctx.fillRect(x + j, y, 16, 12); } ctx.strokeStyle = "#1f2430"; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, 12); return;
      case "paella": ctx.beginPath(); ctx.ellipse(x + w / 2, y + 6, w / 2, 9, 0, 0, 7); ctx.fillStyle = "#4a4f56"; ctx.fill(); outline(); ctx.beginPath(); ctx.ellipse(x + w / 2, y + 4, w / 2 - 6, 5, 0, 0, 7); ctx.fillStyle = "#e8b84a"; ctx.fill(); circle(x + w * .3, y + 4, 2.5, "#c9483f"); circle(x + w * .6, y + 3, 2.5, "#4f8c5b"); circle(x + w * .75, y + 5, 2.5, "#c9483f"); return;
      default: {
        var gk = p.kind; ctx.fillStyle = tiles[gk] || "#888"; ctx.fillRect(x, y, w, 14); ctx.fillStyle = TOP[gk] || "#aaa"; ctx.fillRect(x, y, w, 4); ctx.strokeStyle = "#1f2430"; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, 14);
      }
    }
  }

  function drawCoin(c) {
    var sq = Math.abs(Math.cos(performance.now() / 260 + c.x * 0.01));
    ctx.save(); ctx.translate(c.x + 8, c.y + 8); ctx.scale(Math.max(.15, sq), 1);
    circle(0, 0, 8, "#e0b23c"); circle(0, 0, 5.5, "#f2cf63"); ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.strokeStyle = "#8a6423"; ctx.lineWidth = 1.5; ctx.stroke();
    if (sq > .5) { ctx.fillStyle = "#8a6423"; ctx.font = "800 8px Poppins, sans-serif"; ctx.textAlign = "center"; ctx.fillText("C", 0, 3); ctx.textAlign = "left"; }
    ctx.restore();
  }
  function drawStamp(s) {
    var bob = Math.sin(performance.now() / 300) * 3;
    ctx.save(); ctx.translate(s.x + 11, s.y + 11 + bob); ctx.rotate(-0.12);
    ctx.fillStyle = "rgba(224,178,60,.25)"; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fill();
    rr(-12, -12, 24, 24, 3); ctx.fillStyle = "#f4ead2"; ctx.fill(); ctx.strokeStyle = "#c9483f"; ctx.lineWidth = 2; ctx.setLineDash([3, 2]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#c9483f"; ctx.font = "800 7px Poppins, sans-serif"; ctx.textAlign = "center"; ctx.fillText(ZONES[s.z].name.split(" ").pop().slice(0, 6).toUpperCase(), 0, 2); ctx.font = "800 5px Poppins, sans-serif"; ctx.fillText("SELLO", 0, 9); ctx.textAlign = "left";
    ctx.restore();
  }

  function drawPlayer() {
    var P = player, img;
    var moving = Math.abs(P.vx) > 10;
    if (state === "dead") img = frames[3];
    else if (!P.onGround && state === "play") img = frames[3];
    else if (moving || state === "win") img = frames[Math.floor(P.frameT) % 8];
    else img = frames[0];
    if (!img || !img.complete || !img.naturalWidth) { ctx.fillStyle = "#c97a2b"; ctx.fillRect(P.x, P.y, P.w, P.h); return; }
    if (P.inv > 0 && state === "play" && Math.floor(P.inv * 12) % 2) return; // parpadeo
    var dh = 66, dw = dh * 0.8, cx = P.x + P.w / 2, by = P.y + P.h + 3;
    ctx.save(); ctx.translate(cx, by - dh);
    if (P.face < 0 && state !== "win") { ctx.scale(-1, 1); }
    if (state === "dead") { ctx.translate(0, dh / 2); ctx.rotate(Math.PI * Math.min(1, (1.3 - deadT) * 2) * .5); ctx.translate(0, -dh / 2); }
    ctx.drawImage(img, -dw / 2 + 2, 0, dw, dh);
    ctx.restore();
  }

  /* ---------- fondo ---------- */
  function drawBackground() {
    var cxw = camX + VW / 2, z = zoneAt(cxw), local = cxw - z * ZW, blend = 0, other = z;
    var band = 260;
    if (local > ZW - band && z < ZONES.length - 1) { other = z + 1; blend = (local - (ZW - band)) / band * .5; }
    else if (local < band && z > 0) { other = z - 1; blend = (band - local) / band * .5; }
    paintZoneBg(ZONES[z], 1);
    if (blend > 0) paintZoneBg(ZONES[other], blend);
  }
  function paintZoneBg(zn, alpha) {
    ctx.save(); ctx.globalAlpha = alpha;
    var gr = ctx.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, zn.sky[0]); gr.addColorStop(1, zn.sky[1]);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH);
    if (zn.id === "barcelona") { ctx.fillStyle = "#fff"; for (var i = 0; i < 40; i++) { var sx = (i * 97 - camX * .05) % VW; if (sx < 0) sx += VW; ctx.fillRect(sx, (i * 53) % 150, 1.5, 1.5); } circle(VW - 80, 50, 16, "#f4ead2"); circle(VW - 74, 46, 14, zn.sky[0]); }
    else circle(VW - 90, 60, 20, "rgba(255,248,220,.75)");
    if (zn.tinted) {
      var ih = 230, iw = ih * zn.tinted.width / zn.tinted.height, off = -((camX * .25) % iw), y0 = GY - ih + 30;
      ctx.globalAlpha = alpha * (zn.id === "barcelona" ? .7 : .9);
      for (var x = off; x < VW; x += iw) ctx.drawImage(zn.tinted, x, y0, iw, ih);
    }
    // nubes
    if (zn.id !== "barcelona") { ctx.globalAlpha = alpha * .9; for (var c = 0; c < 4; c++) { var nx = ((c * 260 - camX * .12) % (VW + 200)); if (nx < -100) nx += VW + 200; cloud(nx, 30 + c * 17); } }
    ctx.restore();
  }
  function cloud(x, y) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.arc(x + 14, y - 6, 14, 0, 7); ctx.arc(x + 30, y, 11, 0, 7); ctx.rect(x, y, 30, 10); ctx.fill(); }

  function drawWater() {
    water.forEach(function (w) {
      if (w.x > camX + VW || w.x + w.w < camX) return;
      var top = GY + 26, gr = ctx.createLinearGradient(0, top, 0, VH);
      var zid = ZONES[w.z].id, lava = zid === "lanzarote";
      if (lava) { gr.addColorStop(0, "#ff9a3c"); gr.addColorStop(1, "#b8321f"); }
      else { gr.addColorStop(0, zid === "valencia" ? "#4a9ac9" : "#2f7f9a"); gr.addColorStop(1, "#16465e"); }
      ctx.fillStyle = gr; ctx.fillRect(w.x, top, w.w, VH - top);
      ctx.strokeStyle = lava ? "rgba(255,226,120,.9)" : "rgba(255,255,255,.6)"; ctx.lineWidth = 2; ctx.beginPath();
      for (var x = w.x; x <= w.x + w.w; x += 8) ctx.lineTo(x, top + Math.sin(x * .2 + performance.now() / 300) * 2);
      ctx.stroke();
    });
  }

  /* ---------- HUD y pantallas ---------- */
  function txt(s, x, y, size, col, align, weight) { ctx.font = (weight || 800) + " " + size + "px Poppins, sans-serif"; ctx.textAlign = align || "left"; ctx.fillStyle = col || "#fff"; ctx.fillText(s, x, y); ctx.textAlign = "left"; }
  function shadowTxt(s, x, y, size, col, align) { txt(s, x + 1.5, y + 1.5, size, "rgba(0,0,0,.45)", align); txt(s, x, y, size, col, align); }
  function drawHud() {
    var z = ZONES[zoneAt(player.x)];
    var dark = z.id === "barcelona";
    ctx.fillStyle = dark ? "rgba(0,0,0,.3)" : "rgba(255,255,255,.55)"; rr(8, 8, VW - 16, 34, 8); ctx.fill();
    var c1 = dark ? "#fff" : "#274c78", c2 = dark ? "#cfd6e6" : "#55564d";
    var cols = [["PUNTOS", String(score).padStart(6, "0")], ["MONEDAS", "×" + nCoins], ["SELLOS", nStamps + "/" + NZ], ["ZONA", z.name], ["TIEMPO", String(Math.floor(timeT))]];
    var step = (VW - 60) / cols.length;
    cols.forEach(function (c, i) { txt(c[0], 18 + i * step, 21, 7, c2, "left", 700); txt(c[1], 18 + i * step, 35, 11, c1); });
    for (var l = 0; l < 3; l++) heart(VW - 30 - l * 16, 24, l < lives);
  }
  function heart(x, y, full) {
    ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.moveTo(0, 4); ctx.bezierCurveTo(-8, -2, -5, -9, 0, -4); ctx.bezierCurveTo(5, -9, 8, -2, 0, 4); ctx.fillStyle = full ? "#c9483f" : "rgba(0,0,0,.2)"; ctx.fill(); ctx.restore();
  }
  function panel(h) { var w = Math.min(VW - 40, 380), x = (VW - w) / 2, y = (VH - h) / 2; ctx.fillStyle = "rgba(20,26,40,.78)"; rr(x, y, w, h, 14); ctx.fill(); return { x: x, y: y, w: w }; }

  function drawScreens() {
    var zi = zoneAt(player.x), lz = player.x - zi * ZW;
    if (state === "play" && lz < 9 * T && lz > 1 * T) { // nombre de la zona al entrar
      var a = Math.min(1, (lz - T) / 60, (9 * T - lz) / 60);
      ctx.save(); ctx.globalAlpha = a; shadowTxt(ZONES[zi].name.toUpperCase(), VW / 2, 82, 22, "#fff", "center"); shadowTxt(ZONES[zi].sub, VW / 2, 100, 10, "#fff", "center"); ctx.restore();
    }
    if (msgT > 0 && state === "play") { ctx.save(); ctx.globalAlpha = Math.min(1, msgT * 2); shadowTxt(msg, VW / 2, 126, 12, "#ffe08a", "center"); ctx.restore(); }
    if (state === "intro") {
      var p = panel(178);
      txt("VIAJE POR ESPAÑA", VW / 2, p.y + 34, 20, "#ffe08a", "center");
      txt("Recorre España y descubre todo lo que esconde.", VW / 2, p.y + 56, 9.5, "#fff", "center", 600);
      txt("Recoge monedas y busca el sello escondido de cada zona.", VW / 2, p.y + 72, 9.5, "#fff", "center", 600);
      txt("Salta encima de los enemigos. ¡Y cuidado con el toro!", VW / 2, p.y + 88, 9.5, "#fff", "center", 600);
      txt(touch ? "Izquierda: andar ◀ ▶ · Derecha: saltar" : "← → para andar · ESPACIO o ↑ para saltar", VW / 2, p.y + 114, 9.5, "#cfd6e6", "center", 700);
      var pulse = .75 + Math.sin(performance.now() / 250) * .25; ctx.save(); ctx.globalAlpha = pulse;
      txt(touch ? "TOCA PARA EMPEZAR" : "PULSA ESPACIO PARA EMPEZAR", VW / 2, p.y + 150, 12, "#ffe08a", "center"); ctx.restore();
      if (best) txt("Récord: " + best, VW / 2, p.y + 168, 8, "#cfd6e6", "center", 600);
    }
    if ((state === "over" && winT > 0.4) || (state === "win" && winT > 2.6)) {
      var rows = breakdown(), h = 96 + rows.length * 15;
      var p3 = panel(h), y0 = p3.y + 52;
      txt(state === "win" ? "¡HAS CRUZADO ESPAÑA!" : "FIN DEL VIAJE", VW / 2, p3.y + 28, 17, "#ffe08a", "center");
      txt(state === "win" ? (winBonus.full ? "¡Pasaporte completo!" : "Has llegado a la meta") : "Has llegado hasta " + ZONES[zi].name, VW / 2, p3.y + 42, 8.5, "#cfd6e6", "center", 600);
      rows.forEach(function (r, k) {
        var y = y0 + k * 15, neg = r[2].charAt(0) === "−";
        txt(r[0], p3.x + 22, y, 9, "#cfd6e6", "left", 600);
        txt(r[1], p3.x + p3.w - 82, y, 9, "#cfd6e6", "right", 600);
        txt(r[2], p3.x + p3.w - 22, y, 10, neg ? "#ff8a7a" : r[2] === "0" ? "#9aa3b5" : "#9fe09a", "right");
      });
      var ty = y0 + rows.length * 15 + 6;
      ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(p3.x + 22, ty - 10, p3.w - 44, 1);
      txt("TOTAL", p3.x + 22, ty + 6, 13, "#fff", "left"); txt(String(score), p3.x + p3.w - 22, ty + 6, 15, "#ffe08a", "right");
      txt((touch ? "Toca para jugar otra vez" : "ESPACIO para jugar otra vez") + (best ? "  ·  Récord: " + best : ""), VW / 2, ty + 26, 8.5, "#ffe08a", "center", 600);
    }
  }

  /* ---------- bucle ---------- */
  function render() {
    ctx.clearRect(0, 0, VW, VH);
    drawBackground();
    ctx.save(); ctx.translate(-Math.round(camX), 0);
    var L = camX - 260, R = camX + VW + 60;
    decos.forEach(function (d) { if (d.kind !== "cartel" && d.x > L && d.x < R) drawDeco(d); });
    decos.forEach(function (d) { if (d.kind === "cartel" && d.x > L && d.x < R) drawDeco(d); }); // carteles siempre delante
    drawWater();
    plats.forEach(function (p) { if (p.x < R && p.x + p.w > L) drawPlat(p); });
    solids.forEach(function (s) { if (s.x < R && s.x + s.w > L) drawSolid(s); });
    coins.forEach(function (c) { if (!c.taken && c.x > L && c.x < R) drawCoin(c); });
    stamps.forEach(function (s) { if (!s.taken && s.x > L && s.x < R) drawStamp(s); });
    enemies.forEach(function (e) { if (e.init && (e.alive || e.dead > 0) && e.x > L && e.x < R) drawEnemy(e); });
    sparks.forEach(function (s) {
      if (s.warn > 0) { ctx.globalAlpha = .5 + Math.sin(performance.now() / 40) * .3; ctx.fillStyle = "#c9483f"; ctx.beginPath(); ctx.ellipse(s.x, GY - 2, 10, 3, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; return; }
      if (s.boom) { circle(s.x, GY - 6, 14 * (1 - s.boom / .3) + 4, "rgba(255,207,74,.7)"); return; }
      ctx.strokeStyle = "#ffcf4a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x, s.y - 14); ctx.lineTo(s.x, s.y); ctx.stroke(); circle(s.x, s.y, 4, "#c9483f");
    });
    if (toro.active || toro.gone > 0) drawToro(toro.x, toro.y, toro.w, toro.h, true);
    drawPlayer();
    particles.forEach(function (p) { ctx.globalAlpha = Math.max(0, Math.min(1, p.t * 2)); ctx.fillStyle = p.col; ctx.fillRect(p.x - 2, p.y - 2, 4, 4); });
    ctx.globalAlpha = 1;
    ctx.restore();
    if (state !== "intro") drawHud();
    if (touch && state === "play") drawTouchHints();
    drawScreens();
  }
  function drawTouchHints() {
    var y = VH - 34, on = function (b) { return b ? "rgba(255,255,255,.55)" : "rgba(255,255,255,.22)"; };
    ctx.save();
    ctx.fillStyle = on(keys.l); ctx.beginPath(); ctx.arc(VW * 0.1, y, 22, 0, 7); ctx.fill();
    ctx.fillStyle = on(keys.r); ctx.beginPath(); ctx.arc(VW * 0.33, y, 22, 0, 7); ctx.fill();
    ctx.fillStyle = on(jumpHeld); ctx.beginPath(); ctx.arc(VW * 0.86, y - 4, 27, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(VW / 2, 60); ctx.lineTo(VW / 2, VH - 10); ctx.stroke();
    ctx.restore();
    txt("◀", VW * 0.1, y + 6, 16, "rgba(31,36,48,.7)", "center");
    txt("▶", VW * 0.33, y + 6, 16, "rgba(31,36,48,.7)", "center");
    txt("SALTAR", VW * 0.86, y, 10, "rgba(31,36,48,.75)", "center");
  }
  var last = 0;
  function loop(t) {
    var dt = Math.min(0.033, (t - last) / 1000 || 0); last = t;
    update(dt); render();
    requestAnimationFrame(loop);
  }

  /* ---------- controles ---------- */
  var touch = matchMedia("(pointer: coarse)").matches;
  function press() {
    if (state === "intro" || (state === "over" && winT > 1) || (state === "win" && winT > 2.6)) { newGame(); state = "play"; if (typeof window.onViajeStart === "function") { try { window.onViajeStart(); } catch (e) {} } return true; }
    return false;
  }
  function jumpDown() { if (press()) return; jumpHeld = true; jumpBuf = 0.12; }
  function jumpUp() { jumpHeld = false; }
  function typing(e) { var t = e.target; return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA"); }
  window.addEventListener("keydown", function (e) {
    if (typing(e)) return;
    var k = e.key;
    if (k === "ArrowLeft" || k === "a" || k === "A") { keys.l = true; e.preventDefault(); }
    else if (k === "ArrowRight" || k === "d" || k === "D") { keys.r = true; e.preventDefault(); }
    else if (k === " " || k === "ArrowUp" || k === "w" || k === "W" || k === "z" || k === "Z") { if (!e.repeat) jumpDown(); e.preventDefault(); }
  });
  window.addEventListener("keyup", function (e) {
    if (typing(e)) return;
    var k = e.key;
    if (k === "ArrowLeft" || k === "a" || k === "A") keys.l = false;
    else if (k === "ArrowRight" || k === "d" || k === "D") keys.r = false;
    else if (k === " " || k === "ArrowUp" || k === "w" || k === "W" || k === "z" || k === "Z") jumpUp();
  });
  window.addEventListener("blur", function () { keys.l = keys.r = false; jumpHeld = false; });
  /* Táctil: la propia pantalla del juego es el mando.
     Mitad izquierda = andar (izquierda ◀ / derecha ▶, se puede deslizar el dedo),
     mitad derecha = saltar (mantener para saltar más alto). Varios dedos a la vez. */
  var ptrs = {};
  function zoneOf(e) { var r = canvas.getBoundingClientRect(), f = (e.clientX - r.left) / r.width; return f < 0.25 ? "l" : f < 0.5 ? "r" : "j"; }
  function syncPtrs() {
    var l = false, r = false, j = false;
    for (var id in ptrs) { if (ptrs[id] === "l") l = true; else if (ptrs[id] === "r") r = true; else j = true; }
    keys.l = l; keys.r = r;
    if (j && !jumpHeld) jumpDown(); else if (!j && jumpHeld) jumpUp();
  }
  canvas.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    if (press()) { if (touch) canvas.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    if (e.pointerType === "mouse") return;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    ptrs[e.pointerId] = zoneOf(e); syncPtrs();
  });
  canvas.addEventListener("pointermove", function (e) {
    var z = ptrs[e.pointerId]; if (!z || z === "j") return;
    var nz = zoneOf(e); if (nz !== "j") { ptrs[e.pointerId] = nz; syncPtrs(); }
  });
  ["pointerup", "pointercancel"].forEach(function (ev) { canvas.addEventListener(ev, function (e) { if (ptrs[e.pointerId]) { delete ptrs[e.pointerId]; syncPtrs(); } }); });
  canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  function bindBtn(id, down, up) {
    var b = document.getElementById(id); if (!b) return;
    b.addEventListener("pointerdown", function (e) { e.preventDefault(); b.setPointerCapture && b.setPointerCapture(e.pointerId); down(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) { b.addEventListener(ev, function () { up(); }); });
    b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }
  bindBtn("vj-left", function () { press(); keys.l = true; }, function () { keys.l = false; });
  bindBtn("vj-right", function () { press(); keys.r = true; }, function () { keys.r = false; });
  bindBtn("vj-jump", jumpDown, jumpUp);
  var muteBtn = document.getElementById("vj-mute");
  if (muteBtn) muteBtn.addEventListener("click", function () { muted = !muted; muteBtn.textContent = muted ? "🔇" : "🔊"; muteBtn.setAttribute("aria-pressed", String(muted)); });

  window.addEventListener("resize", resize);
  resize();
  newGame();
  requestAnimationFrame(loop);
})();
