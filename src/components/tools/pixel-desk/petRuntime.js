// pixel-desk · motor de la mascota (vanilla, sin three.js ni dependencias).
//
// El mismo código impulsa la vista previa del editor (portfolio) y el archivo
// .html generado: ahí va incrustado tal cual. Consume:
//
//   window.PixelDeskData   cuadros, animaciones y paleta de origen  (catData.js)
//   window.PixelDeskDesigns  gatos: paleta + retoques por píxel
//   img                    cat.png (ruta pública o data: URL)
//
// Las rutinas son las de pixel-desk (mini/main.c): sentado, siesta de 8 min
// (toda la noche si toca), panza arriba, estiramiento al despertar, vistazos
// nocturnos, parpadeo… más un paseo a otro punto de la pantalla.
(function () {
  'use strict';

  // ── Datos ────────────────────────────────────────────────────────────────
  function parseData(D) {
    var frames = D.frames.split(';').map(function (s) {
      var v = s.split(',');
      return { x: +v[0], y: +v[1], w: +v[2], h: +v[3], ox: +v[4], oy: +v[5] };
    });
    return { frames: frames, anims: D.anims, base: D.base.map(hex2rgb), aw: D.aw, ah: D.ah, z: D.z, walk: D.walk };
  }

  /** Decodifica las dos hojas de cat.png a rejillas: zona y sombra (píxel / base) por píxel. */
  function decode(img, P) {
    var cv = document.createElement('canvas');
    cv.width = img.naturalWidth || img.width;
    cv.height = img.naturalHeight || img.height;
    var cx = cv.getContext('2d');
    cx.drawImage(img, 0, 0);
    var id = cx.getImageData(0, 0, cv.width, cv.height).data;
    var grids = P.frames.map(function (f) {
      var n = f.w * f.h;
      var role = new Uint8Array(n);
      var fac = new Float64Array(n * 3);
      for (var yy = 0; yy < f.h; yy++) {
        for (var xx = 0; xx < f.w; xx++) {
          var si = ((f.y + yy) * cv.width + (f.x + xx)) * 4;
          var i = yy * f.w + xx;
          if (id[si + 3] < 128) { role[i] = 255; continue; }
          var v = id[si + P.ah * cv.width * 4] - 1;   // la hoja de zonas va justo debajo
          if (v < 0 || v > 5) { role[i] = 255; continue; }
          role[i] = v;
          for (var ch = 0; ch < 3; ch++) fac[i * 3 + ch] = id[si + ch] / P.base[v][ch];
        }
      }
      return { role: role, fac: fac };
    });
    return grids;
  }

  function hex2rgb(h) {
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }

  /** Color final de un píxel: base del rol * factor de la luz de la escena. */
  function shade(base, r, g, b) {
    return [
      Math.min(255, Math.max(0, Math.round(base[0] * r))),
      Math.min(255, Math.max(0, Math.round(base[1] * g))),
      Math.min(255, Math.max(0, Math.round(base[2] * b)))
    ];
  }

  /** Paleta resuelta: 6 roles + colores extra (índices 6+). */
  function resolvePalette(design) {
    var p = design.palette.map(hex2rgb);
    (design.extra || []).forEach(function (h) { p.push(hex2rgb(h)); });
    return p;
  }

  /** Renderiza la hoja con los frames recoloreados + retoques. */
  function prerender(design, P, grids) {
    var pal = resolvePalette(design);
    var cv = document.createElement('canvas');
    cv.width = P.aw;
    cv.height = P.ah;
    var cx = cv.getContext('2d');
    P.frames.forEach(function (f, fi) {
      var g = grids[fi];
      var id = cx.createImageData(f.w, f.h);
      var dd = id.data;
      var ov = design.ov && design.ov[fi];
      for (var i = 0; i < f.w * f.h; i++) {
        var o = i * 4;
        var v = g.role[i];
        if (v === 255) continue;                 // transparente
        var c;
        if (v < 6) {
          var base = pal[v];
          c = shade(base, g.fac[i * 3], g.fac[i * 3 + 1], g.fac[i * 3 + 2]);
        } else {
          c = pal[v] || pal[0];                   // color extra, plano
        }
        dd[o] = c[0]; dd[o + 1] = c[1]; dd[o + 2] = c[2]; dd[o + 3] = 255;
      }
      if (ov) {
        for (var k = 0; k < ov.length; k++) {
          var px = ov[k];
          var i2 = px[1] * f.w + px[0];
          if (px[0] < 0 || px[0] >= f.w || px[1] < 0 || px[1] >= f.h) continue;
          var o2 = i2 * 4;
          if (px[2] === 0) { dd[o2 + 3] = 0; continue; }   // 0 = borrar
          var c2 = pal[px[2] - 1] || pal[0];               // v = índice de paleta + 1
          if (px[3] && g.role[i2] !== 255) c2 = shade(c2, g.fac[i2 * 3], g.fac[i2 * 3 + 1], g.fac[i2 * 3 + 2]);   // pintado en el modelo
          dd[o2] = c2[0]; dd[o2 + 1] = c2[1]; dd[o2 + 2] = c2[2]; dd[o2 + 3] = 255;
        }
      }
      cx.putImageData(id, f.x, f.y);
    });
    return cv;
  }

  // ── PRNG con semilla ─────────────────────────────────────────────────────
  function mulberry(seed) {
    var t = seed >>> 0;
    return function () {
      t += 0x6d2b79f5;
      var r = t;
      r = Math.imul(r ^ (r >>> 15), r | 1);
      r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  var rnd = function (r, a, b) { return a + r() * (b - a); };

  // ── Estados (como mini/main.c) ───────────────────────────────────────────
  var SIT = 0, NAP_IN = 1, SLEEP = 2, NAP_OUT = 3, BELLY_IN = 4, BELLY = 5, BELLY_OUT = 6, WALK = 7;
  var AFTER = {};
  AFTER[NAP_IN] = SLEEP; AFTER[NAP_OUT] = SIT; AFTER[BELLY_IN] = BELLY;
  AFTER[BELLY] = BELLY_OUT; AFTER[BELLY_OUT] = SIT; AFTER[WALK] = SIT;

  function isNight() {
    var h = new Date().getHours();
    return h >= 22 || h < 7;
  }

  // La «Z» de dormir (5x5), como en cat.js.
  var Z_PX = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [3, 1], [2, 2], [1, 3],
              [0, 4], [1, 4], [2, 4], [3, 4], [4, 4]];

  function init(opts) {
    var P = parseData(opts.data || window.PixelDeskData);
    // pantalla: usa el canvas del documento; vista previa: el que le pasen
    var canvas = opts.canvas || document.getElementById('pd-canvas');
    var container = opts.container || (canvas && canvas.parentNode) || document.body;
    var screen = opts.mode !== 'preview';
    var labels = opts.labels || {};
    var maxCats = opts.maxCats || 8;
    var grids = null, sheets = {};        // id -> { hash, cv }
    var hashes = new WeakMap();           // diseño -> hash (no viaja con las copias {...d})
    var cats = [];
    var paused = false, timer = null, dead = false;
    var dpr = (window.devicePixelRatio || 1) >= 2 ? 2 : 1;
    var scale = opts.scale || 0;
    var W = 0, H = 0, floorTop = 0, floorDepth = 0;
    var ctx = canvas ? canvas.getContext('2d') : null;

    // ── hoja por gato (caché por diseño; se recalcula si cambia) ──
    function sheetOf(design) {
      if (!grids) return null;
      var hash = hashes.get(design);
      if (!hash) {
        hash = JSON.stringify([design.palette, design.extra, design.ov]);
        hashes.set(design, hash);
      }
      var s = sheets[design.id];
      if (!s || s.hash !== hash) {
        s = { hash: hash, cv: prerender(design, P, grids) };
        sheets[design.id] = s;
      }
      return s.cv;
    }

    // ── gato ──
    function makeCat(di, ax, d, seed, first) {
      var r = mulberry(seed);
      var c = {
        di: di, ax: ax, d: d, r: r, mode: SIT, k: 0, until: 0,
        blinkAt: 0, peek: -1, peekAt: 0, loops: 0,
        frame: 0, z: -1, targetX: 0, dir: 1
      };
      enter(c, SIT, now(), first);
      return c;
    }

    function enter(c, mode, t, first) {
      c.mode = mode; c.k = 0; c.peek = -1;
      if (mode === SIT) {
        c.until = t + (first ? rnd(c.r, 6, 26) : isNight() ? rnd(c.r, 20, 60) : rnd(c.r, 90, 240));
        c.blinkAt = t + rnd(c.r, 2, 6);
      } else if (mode === SLEEP) {
        c.until = t + 8 * 60;
        c.peekAt = t + rnd(c.r, 40, 120);
      } else if (mode === BELLY) {
        c.loops = 4 + Math.floor(c.r() * 4);
      } else if (mode === WALK) {
        var margin = 24 * scale;
        c.targetX = margin + c.r() * Math.max(margin, W - margin * 2);
        if (Math.abs(c.targetX - c.ax) < 40) c.targetX = c.ax < W / 2 ? c.ax + 140 * scale : c.ax - 140 * scale;
        c.targetX = Math.max(margin, Math.min(W - margin, c.targetX));
        c.dir = c.targetX > c.ax ? 1 : -1;
      }
    }

    function tick(c, t) {
      var night = isNight();
      if (c.mode === SIT) {
        if (t >= c.until) enter(c, night || c.r() < 0.45 ? NAP_IN : c.r() < 0.78 ? BELLY_IN : WALK, t);
      } else if (c.mode === SLEEP) {
        if (t >= c.until && !night) enter(c, NAP_OUT, t);
      } else if (c.mode === WALK) {
        c.ax += c.dir * 2 * scale;
        if ((c.dir > 0 && c.ax >= c.targetX) || (c.dir < 0 && c.ax <= c.targetX)) {
          c.ax = c.targetX;
          enter(c, SIT, t);
        }
      } else {
        var a = P.anims[animOf(c.mode)];
        if (c.k >= a.length * (c.mode === BELLY ? c.loops : 1)) enter(c, AFTER[c.mode], t);
      }

      c.z = -1;
      var frame = -1;
      if (c.mode === SIT) {
        frame = P.anims.sit[c.k % P.anims.sit.length];
        if (t >= c.blinkAt) {                  // un paso con los ojos cerrados y la cola donde estaba
          frame = P.anims.blink[c.k % P.anims.blink.length];
          c.blinkAt = t + rnd(c.r, 3, 7);
        }
      } else if (c.mode === SLEEP) {
        frame = P.anims.sleep[c.k % P.anims.sleep.length];
        if (night && c.peek < 0 && t >= c.peekAt) c.peek = 0;
        if (c.peek < 8 || c.peek > 23) c.z = c.k % 24;
        if (c.peek >= 0) {
          frame = P.anims.peek[c.peek % P.anims.peek.length];
          c.z = -1;
          if (++c.peek >= P.anims.peek.length) { c.peek = -1; c.peekAt = t + rnd(c.r, 40, 120); }
        }
      } else if (c.mode === WALK) {
        frame = P.walk[c.k % P.walk.length];
      } else {
        var a2 = P.anims[animOf(c.mode)];
        frame = a2[c.k % a2.length];
      }
      c.k++;
      c.frame = frame;
    }

    function animOf(mode) {
      return ['sit', 'napIn', 'sleep', 'napOut', 'bellyIn', 'bellyLoop', 'bellyOut', 'walk'][mode];
    }

    // ── dibujo ──
    function resize() {
      var cw = container.clientWidth || window.innerWidth;
      var ch = container.clientHeight || window.innerHeight;
      W = cw; H = ch;
      if (!scale) scale = cw < 700 ? 2 : 3;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      canvas.style.width = cw + 'px';
      canvas.style.height = ch + 'px';
      ctx.imageSmoothingEnabled = false;
      floorTop = Math.round(H * 0.74);
      floorDepth = Math.max(0, H - floorTop - 12 * scale);   // las patas quedan 12 px bajo el ancla
    }

    function draw() {
      if (!grids) return;                    // el atlas aún no decodifica
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = opts.bg || '#0b0b0b';
      ctx.fillRect(0, 0, W, H);
      // franja de suelo, como la repisa de pixel-desk
      ctx.fillStyle = '#161616';
      ctx.fillRect(0, floorTop, W, floorDepth);
      ctx.fillStyle = '#2e2e2e';
      ctx.fillRect(0, floorTop, W, Math.max(1, scale / 3));
      for (var i = cats.length - 1; i >= 0; i--) drawCat(cats[i]);
    }

    function drawCat(c) {
      var f = P.frames[c.frame];
      var designs = opts.designs || window.PixelDeskDesigns || [];
      var design = designs[c.di];
      var sheet = design ? sheetOf(design) : null;
      if (!sheet || !f) return;
      var ax = Math.round(c.ax);
      var ay = Math.round(floorTop + c.d * floorDepth);
      var dx = ax + f.ox * scale, dy = ay + f.oy * scale;
      if (c.dir < 0 && c.mode === WALK) {
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.scale(-1, 1);
        ctx.translate(-2 * ax, 0);
        ctx.drawImage(sheet, f.x, f.y, f.w, f.h, dx, dy, f.w * scale, f.h * scale);
        ctx.restore();
      } else {
        ctx.drawImage(sheet, f.x, f.y, f.w, f.h, dx, dy, f.w * scale, f.h * scale);
      }
      if (c.z >= 0) drawZs(c, ax, ay);
    }

    function drawZs(c, ax, ay) {
      var design = (opts.designs || window.PixelDeskDesigns || [])[c.di];
      var pal = resolvePalette(design);
      ctx.fillStyle = 'rgb(' + pal[2].join(',') + ')';
      for (var i = 0; i < 2; i++) {
        var k = (c.z + i * 12) % 24;
        var cell = Math.max(1, Math.round(scale * (i ? 0.8 : 1)));
        var zx = ax + P.z[i][0] * scale + (k >> 3) * scale;
        var zy = ay + P.z[i][1] * scale - (k >> 1) * scale;
        for (var j = 0; j < Z_PX.length; j++) {
          ctx.fillRect(Math.round(zx + Z_PX[j][0] * cell),
                       Math.round(zy + Z_PX[j][1] * cell), cell, cell);
        }
      }
    }

    // ── ciclo ──
    function now() { return Date.now() / 1000; }

    function step() {
      if (paused || dead) return;
      var t = now();
      for (var i = 0; i < cats.length; i++) tick(cats[i], t);
      draw();
    }

    function spawnAll(list) {
      var designs = list || opts.designs || window.PixelDeskDesigns || [];
      cats = [];
      var n = Math.min(designs.length, opts.cats != null ? opts.cats : designs.length);
      for (var i = 0; i < n; i++) {
        var r = mulberry((Date.now() & 0xffff) + i * 7919 + 13);
        cats.push(makeCat(
          i,
          W * (0.18 + 0.64 * ((i + rnd(r, 0, 0.35)) / Math.max(1, n))),
          rnd(r, 0.05, 0.92),
          Math.floor(r() * 1e9) + i,
          true
        ));
      }
    }

    /** Re-spawnea solo si cambia el número de gatos; si no, conservan su sitio. */
    function syncDesigns(list) {
      var want = Math.min(list.length, opts.cats != null ? opts.cats : list.length);
      if (cats.length !== want) { spawnAll(list); return; }
      for (var i = 0; i < cats.length; i++) cats[i].di = Math.min(cats[i].di, list.length - 1);
    }

    // ── API ──
    var api = {
      setDesigns: function (list) {
        opts.designs = list;
        syncDesigns(list);
        draw();
      },
      addCat: function () {
        if (cats.length >= maxCats) return false;
        var r = mulberry(Date.now() & 0xffff);
        cats.push(makeCat(
          Math.floor(r() * opts.designs.length),
          rnd(r, 40 * scale, Math.max(60 * scale, W - 40 * scale)),
          rnd(r, 0.05, 0.92),
          Math.floor(r() * 1e9)
        ));
        return true;
      },
      removeCat: function () { if (cats.length > 1) { cats.pop(); draw(); } },
      catCount: function () { return cats.length; },
      pause: function () { paused = true; },
      resume: function () { paused = false; },
      destroy: function () {
        dead = true;
        if (timer) clearInterval(timer);
        if (opts.ondestroy) opts.ondestroy();
      },
      sheets: sheets
    };

    // ── arranque ──
    var img = new Image();
    img.onload = function () {
      if (dead) return;
      grids = decode(img, P);
      resize();
      spawnAll();
      step();
      if (!timer) timer = setInterval(step, 125);       // 8 fps, como pixel-desk
      if (opts.onready) opts.onready(api);
      bindUI(api);
    };
    img.onerror = function () { if (opts.onerror) opts.onerror(); };
    img.src = opts.img;

    if (screen) {
      window.addEventListener('resize', function () {
        if (dead) return;
        resize();
        for (var i = 0; i < cats.length; i++) {
          cats[i].ax = Math.max(20, Math.min(W - 20, cats[i].ax));
        }
        draw();
      });
    }

    return api;
  }

  // ── UI del archivo generado (solo modo pantalla) ───────────────────────────
  function bindUI(api) {
    var gear = document.getElementById('pd-gear');
    if (!gear) return;
    var panel = document.getElementById('pd-panel');
    var modal = document.getElementById('pd-modal');
    var toast = document.getElementById('pd-toast');
    var counts = document.getElementById('pd-count');
    var paused = false;

    gear.addEventListener('click', function () {
      panel.classList.toggle('pd-open');
    });

    function msg(t) {
      if (!toast) return;
      toast.textContent = t;
      toast.classList.add('pd-show');
      setTimeout(function () { toast.classList.remove('pd-show'); }, 2600);
    }

    function copyText(text, done) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); },
          function () { legacyCopy(text, done); });
      } else legacyCopy(text, done);
    }
    function legacyCopy(text, done) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      done(ok);
    }

    function petSource() {
      return window.__PET_SRC || '';
    }

    function withSource(fn) {
      var src = petSource();
      if (src) { fn(src); return; }
      // sin copia previa (p. ej. vista previa): reconstruye el documento
      fn('<!DOCTYPE html>\n' + document.documentElement.outerHTML);
    }

    function on(id, fn) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    }

    on('pd-copy', function () {
      withSource(function (src) {
        copyText(src, function (ok) {
          msg(ok ? '¡Copiado! Guárdalo como gato.html y ábrelo donde quieras.'
                : 'Tu navegador no dejó copiar: usa «Ver el código» y cópialo a mano.');
        });
      });
    });

    on('pd-download', function () {
      withSource(function (src) {
        var a = document.createElement('a');
        var blob = new Blob([src], { type: 'text/html' });
        a.href = URL.createObjectURL(blob);
        a.download = 'pixel-desk-gato.html';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      });
    });

    on('pd-code', function () {
      withSource(function (src) {
        var ta = document.getElementById('pd-src');
        ta.value = src;
        modal.classList.add('pd-open');
        ta.focus();
        ta.select();
      });
    });

    on('pd-close', function () { modal.classList.remove('pd-open'); });
    on('pd-copycode', function () {
      var ta = document.getElementById('pd-src');
      copyText(ta.value, function (ok) { msg(ok ? '¡Código copiado!' : 'Selecciónalo y cópialo con Ctrl+C.'); });
    });

    on('pd-add', function () {
      if (!api.addCat()) msg('Ya hay bastantes gatos por hoy.');
      if (counts) counts.textContent = api.catCount();
    });
    on('pd-less', function () {
      api.removeCat();
      if (counts) counts.textContent = api.catCount();
    });
    on('pd-pause', function () {
      paused = !paused;
      if (paused) api.pause(); else api.resume();
      this.textContent = paused ? 'Reanudar' : 'Pausar';
    });

    if (counts) counts.textContent = api.catCount();
  }

  // ── export ──
  window.PixelDeskPet = {
    init: init,
    utils: { decode: decode, parseData: parseData, prerender: prerender,
             resolvePalette: resolvePalette, shade: shade, hex2rgb: hex2rgb,
             mulberry: mulberry, Z_PX: Z_PX }
  };
})();
