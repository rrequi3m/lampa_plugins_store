/*
 * Новогодняя / зимняя тема для Lampa + настраиваемый снегопад
 * Настройки: Настройки -> Новый год
 * Установка: Настройки -> Расширения -> Добавить плагин -> URL этого файла
 */
(function () {
  'use strict';
  if (window.ny_theme_ready) return;
  window.ny_theme_ready = true;

  // ---------- Значения по умолчанию ----------
  var DEF = {
    ny_auto: true,        // включаться только в сезон (1 декабря - 20 января)
    ny_theme: 'newyear',  // newyear | winter | off
    ny_garland: true,     // гирлянда сверху
    ny_snow: true,        // снегопад
    ny_count: '60',       // количество снежинок
    ny_speed: '1',        // скорость
    ny_dir: 'down',       // направление
    ny_size: 'mixed',     // размер
    ny_style: 'flake',    // flake | dot | mix
    ny_sway: true,        // покачивание из стороны в сторону
    ny_pause: true,       // пауза снега при просмотре видео
    ny_layer: 'behind',   // behind (за постерами, на фоне) | front (поверх всего)
    ny_frost: 'light',    // off | light | medium | strong
    ny_fps: '30'          // ограничение кадров
  };

  function get(k) {
    var v;
    try { v = Lampa.Storage.get(k, String(DEF[k])); } catch (e) { v = DEF[k]; }
    return v;
  }
  function bool(k) { var v = get(k); return v === true || v === 'true'; }
  function num(k) { var n = parseFloat(get(k)); return isNaN(n) ? parseFloat(DEF[k]) : n; }

  function inSeason() {
    var d = new Date(), m = d.getMonth(), day = d.getDate();
    return m === 11 || (m === 0 && day <= 20);
  }
  function daysToNY() {
    var now = new Date();
    var ny = new Date(now.getFullYear() + 1, 0, 1);
    return Math.ceil((ny - now) / 86400000);
  }
  function active() { return !bool('ny_auto') || inSeason(); }

  // ---------- Тема интерфейса (CSS) ----------
  var PALETTES = {
    newyear: { a: '#c8102e', b: '#0b7a3e', g: '#f4c542', t1: 'rgba(200,16,46,.22)', t2: 'rgba(11,122,62,.20)' },
    winter: { a: '#2f8fff', b: '#6fcbff', g: '#d8efff', t1: 'rgba(80,150,255,.22)', t2: 'rgba(200,235,255,.10)' }
  };

  function themeCss(p) {
    var focusSel = '.menu__item.focus,.settings-folder.focus,.settings-param.focus,.selectbox-item.focus,' +
      '.full-start__button.focus,.full-start-new__button.focus,.simple-button.focus,.head__action.focus,' +
      '.navigation-tabs__button.focus,.settings-param-title.focus,.torrent-item.focus,.online.focus';
    return [
      'body::before{content:"";position:fixed;top:0;left:0;right:0;bottom:0;pointer-events:none;z-index:999;',
      'background:radial-gradient(ellipse at 0% 0%,' + p.t1 + ',transparent 55%),',
      'radial-gradient(ellipse at 100% 100%,' + p.t2 + ',transparent 55%);}',
      focusSel + '{background:linear-gradient(90deg,' + p.a + ',' + p.b + ') !important;color:#fff !important;',
      'box-shadow:0 0 1.2em ' + p.t1 + ' !important;}',
      '.card.focus .card__view::after,.card-more.focus .card-more__box::after,.extensions__item.focus::after{',
      'border-color:' + p.g + ' !important;}',
      '.head__time,.head__title{color:' + p.g + ' !important;}',
      '.ny-garland{position:fixed;top:0;left:0;right:0;height:26px;z-index:1001;pointer-events:none;}',
      '.ny-garland svg{position:absolute;top:0;left:0;width:100%;height:14px;}',
      '.ny-bulb{position:absolute;top:3px;width:8px;height:12px;margin-left:-4px;',
      'border-radius:50% 50% 50% 50%/60% 60% 40% 40%;opacity:.95;}',
      '.ny-bulb.c0{background:#ff3b3b;box-shadow:0 0 8px 2px rgba(255,59,59,.7);}',
      '.ny-bulb.c1{background:#ffd23b;box-shadow:0 0 8px 2px rgba(255,210,59,.7);}',
      '.ny-bulb.c2{background:#3bd16f;box-shadow:0 0 8px 2px rgba(59,209,111,.7);}',
      '.ny-bulb.c3{background:#3b9bff;box-shadow:0 0 8px 2px rgba(59,155,255,.7);}',
      '.ny-garland.blink .ny-bulb{animation:ny-blink 1.6s ease-in-out infinite alternate;}',
      '.ny-garland.blink .ny-bulb.d1{animation-delay:.5s;}',
      '.ny-garland.blink .ny-bulb.d2{animation-delay:1s;}',
      '@keyframes ny-blink{from{opacity:.35;}to{opacity:1;}}'
    ].join('');
  }

  var styleEl = null, garlandEl = null;

  function buildGarland(withBlink) {
    var n = Math.max(10, Math.min(30, Math.round(window.innerWidth / 70)));
    var w = 100 / n, d = 'M0 0';
    for (var i = 0; i < n; i++) d += ' Q' + ((i + 0.5) * w) + ' 7 ' + ((i + 1) * w) + ' 0';
    var html = '<svg viewBox="0 0 100 14" preserveAspectRatio="none"><path d="' + d +
      '" fill="none" stroke="#1d1d1d" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg>';
    for (var j = 0; j < n; j++) {
      html += '<span class="ny-bulb c' + (j % 4) + ' d' + (j % 3) + '" style="left:' + ((j + 0.5) * w) + '%"></span>';
    }
    var el = document.createElement('div');
    el.className = 'ny-garland' + (withBlink ? ' blink' : '');
    el.innerHTML = html;
    return el;
  }

  function applyTheme() {
    var theme = active() ? String(get('ny_theme')) : 'off';
    if (styleEl) { styleEl.parentNode && styleEl.parentNode.removeChild(styleEl); styleEl = null; }
    if (garlandEl) { garlandEl.parentNode && garlandEl.parentNode.removeChild(garlandEl); garlandEl = null; }
    if (theme === 'off' || !PALETTES[theme]) return;

    styleEl = document.createElement('style');
    styleEl.id = 'ny-theme-style';
    styleEl.textContent = themeCss(PALETTES[theme]);
    document.head.appendChild(styleEl);

    if (bool('ny_garland')) {
      // при "экономном" режиме (20 кадров) мигание отключаем: меньше нагрузка на слабые ТВ
      garlandEl = buildGarland(num('ny_fps') > 20);
      document.body.appendChild(garlandEl);
    }
  }

  // ---------- Снегопад ----------
  var canvas = null, ctx = null, raf = 0, flakes = [], W = 0, H = 0;
  var last = 0, lastCheck = 0, paused = false, cleared = false;
  var sprites = { flake: [], dot: [] };

  var DIRS = {
    down: [0, 1], down_left: [-0.6, 1], down_right: [0.6, 1],
    left: [-1, 0.15], right: [1, 0.15], up: [0, -1]
  };
  // базовые размеры спрайтов (дальний, средний, ближний слой), px
  var BASE = { flake: [7, 11, 17], dot: [3, 5, 8] };
  var SCALE = { small: 0.7, medium: 1, large: 1.5, mixed: 1 };

  function makeFlake(px) {
    var c = document.createElement('canvas');
    var s = Math.ceil(px) + 6;
    c.width = c.height = s;
    var g = c.getContext('2d'), m = s / 2, r = px / 2;
    g.translate(m, m);
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,255,0.95)';
    g.lineWidth = Math.max(1, px / 9);
    g.shadowColor = 'rgba(170,215,255,0.9)';
    g.shadowBlur = 3;
    for (var i = 0; i < 6; i++) {
      g.save();
      g.rotate(i * Math.PI / 3);
      g.beginPath();
      g.moveTo(0, 0); g.lineTo(0, -r);
      g.moveTo(0, -r * 0.55); g.lineTo(r * 0.3, -r * 0.8);
      g.moveTo(0, -r * 0.55); g.lineTo(-r * 0.3, -r * 0.8);
      g.stroke();
      g.restore();
    }
    return c;
  }
  function makeDot(px) {
    var c = document.createElement('canvas');
    var s = Math.ceil(px) + 4;
    c.width = c.height = s;
    var g = c.getContext('2d'), m = s / 2;
    var gr = g.createRadialGradient(m, m, 0, m, m, px / 2 + 1);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)');
    gr.addColorStop(0.6, 'rgba(235,245,255,0.75)');
    gr.addColorStop(1, 'rgba(235,245,255,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(m, m, px / 2 + 1, 0, Math.PI * 2); g.fill();
    return c;
  }

  function buildSprites() {
    var k = SCALE[get('ny_size')] || 1;
    sprites.flake = BASE.flake.map(function (b) { return makeFlake(b * k); });
    sprites.dot = BASE.dot.map(function (b) { return makeDot(b * k); });
  }

  function newFlake(randomPos) {
    var layer = Math.random() < 0.5 ? 0 : (Math.random() < 0.6 ? 1 : 2);
    var style = String(get('ny_style'));
    var type = style === 'mix' ? (Math.random() < 0.5 ? 'flake' : 'dot') : style;
    if (!sprites[type]) type = 'flake';
    var size = String(get('ny_size'));
    if (size !== 'mixed') layer = 1;
    return {
      x: randomPos ? Math.random() * W : Math.random() * W,
      y: randomPos ? Math.random() * H : -20,
      layer: layer,
      type: type,
      v: 22 + layer * 16 + Math.random() * 12,       // базовая скорость, px/с
      ph: Math.random() * 6.28,
      sw: 0.6 + Math.random() * 1.2,
      sa: 8 + Math.random() * 14
    };
  }

  function resize() {
    if (!canvas) return;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W; canvas.height = H;
  }

  function adjustCount() {
    var n = Math.round(num('ny_count'));
    while (flakes.length < n) flakes.push(newFlake(true));
    if (flakes.length > n) flakes.length = n;
  }

  function playerOpen() {
    try { return !!(Lampa.Player && Lampa.Player.opened && Lampa.Player.opened()); } catch (e) { return false; }
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    var minDelta = 1000 / Math.max(10, num('ny_fps'));
    if (t - last < minDelta) return;
    var dt = Math.min((t - last) / 1000, 0.1);
    last = t;

    if (t - lastCheck > 500) {
      lastCheck = t;
      paused = document.hidden || playing;
      if (canvas && !canvas.parentNode) placeCanvas();
    }
    if (paused) {
      if (!cleared) { ctx.clearRect(0, 0, W, H); cleared = true; }
      return;
    }
    cleared = false;
    ctx.clearRect(0, 0, W, H);

    var dir = DIRS[get('ny_dir')] || DIRS.down;
    var sp = num('ny_speed');
    var sway = bool('ny_sway');
    var ts = t / 1000, m = 20;

    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i], v = f.v * sp;
      f.x += (dir[0] * v + (sway ? Math.sin(f.ph + ts * f.sw) * f.sa : 0)) * dt;
      f.y += dir[1] * v * dt;
      if (f.y > H + m) { f.y = -m; f.x = Math.random() * W; }
      else if (f.y < -m) { f.y = H + m; f.x = Math.random() * W; }
      if (f.x < -m) { f.x = W + m; if (!dir[1] || Math.abs(dir[0]) > 0.9) f.y = Math.random() * H; }
      else if (f.x > W + m) { f.x = -m; if (!dir[1] || Math.abs(dir[0]) > 0.9) f.y = Math.random() * H; }
      var spr = (sprites[f.type] || sprites.flake)[f.layer];
      ctx.drawImage(spr, f.x - spr.width / 2, f.y - spr.height / 2);
    }
  }

  // Слой снега. "behind": сразу после фона Lampa (.background), значит ПОД постерами и меню.
  // "front": поверх всего интерфейса.
  function placeCanvas() {
    if (!canvas) return;
    var bg = null;
    if (String(get('ny_layer')) === 'behind') bg = document.querySelector('.background');
    if (bg && bg.parentNode) {
      canvas.style.zIndex = '';
      bg.parentNode.insertBefore(canvas, bg.nextSibling);
    } else {
      canvas.style.zIndex = '1000';
      document.body.appendChild(canvas);
    }
  }

  function startSnow() {
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'ny-snow';
      canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;';
      ctx = canvas.getContext('2d');
      placeCanvas();
      resize();
      if (!playing) fadeSnow(true); // первое появление тоже плавное
    } else {
      placeCanvas(); // слой мог измениться в настройках
    }
    buildSprites();
    flakes = [];
    adjustCount();
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function stopSnow() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    canvas = ctx = null; flakes = [];
  }

  function applySnow() {
    if (active() && bool('ny_snow')) startSnow(); else stopSnow();
  }

  function applyAll() { applyTheme(); applySnow(); buildFrost(); }

  // ---------- Заморозка экрана ----------
  var frostEl = null, frostKey = '', baseStyle = null;
  // w: ширина зоны льда (доля от меньшей стороны), n: кристаллы, c: трещины, b: зерно инея, a: плотность
  var FROST = {
    light: { w: 0.065, n: 26, c: 4, b: 1400, a: 0.30 },
    medium: { w: 0.10, n: 46, c: 7, b: 2200, a: 0.42 },
    strong: { w: 0.15, n: 70, c: 11, b: 3200, a: 0.55 }
  };

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // Реалистичный лёд: матовый налёт с неровным краем, папоротниковые кристаллы с блеском,
  // трещины с тенью и бликом, искры на гранях. Рисуется один раз.
  function drawFrost(c, w, h, cfg) {
    var g = c.getContext('2d'), r = rng(2026), d = Math.min(w, h) * cfg.w * 1.6, i;
    g.clearRect(0, 0, w, h);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.fillStyle = 'rgba(160,210,255,0.04)';
    g.fillRect(0, 0, w, h);

    // 1. Основа: тонкий матовый градиент у самого края
    function edge(x0, y0, x1, y1) {
      var gr = g.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, 'rgba(215,238,255,' + (cfg.a * 0.55) + ')');
      gr.addColorStop(1, 'rgba(190,225,255,0)');
      g.fillStyle = gr;
    }
    var bd = d * 0.7;
    edge(0, 0, 0, bd); g.fillRect(0, 0, w, bd);
    edge(0, h, 0, h - bd); g.fillRect(0, h - bd, w, bd);
    edge(0, 0, bd, 0); g.fillRect(0, 0, bd, h);
    edge(w, 0, w - bd, 0); g.fillRect(w - bd, 0, bd, h);

    // 2. Неровный налёт: густо у края, редеет к центру
    for (i = 0; i < cfg.b; i++) {
      var side = Math.floor(r() * 4), depth = d * Math.pow(r(), 2.2), k = 1 - depth / d;
      var px, py;
      if (side === 0) { px = r() * w; py = depth; }
      else if (side === 1) { px = r() * w; py = h - depth; }
      else if (side === 2) { px = depth; py = r() * h; }
      else { px = w - depth; py = r() * h; }
      g.fillStyle = 'rgba(228,244,255,' + (cfg.a * k * (0.2 + r() * 0.5)) + ')';
      g.beginPath(); g.arc(px, py, 1.2 + r() * (5 + 9 * k), 0, Math.PI * 2); g.fill();
    }

    // 3. Кристаллы-папоротники (шестилучевая симметрия, 60 градусов), свечение + яркая жилка
    function seg(x1, y1, x2, y2, wd, al) {
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
      g.strokeStyle = 'rgba(180,220,255,' + (al * 0.25) + ')'; g.lineWidth = wd * 3; g.stroke();
      g.strokeStyle = 'rgba(242,251,255,' + al + ')'; g.lineWidth = wd; g.stroke();
    }
    function fern(x, y, a, len, depth) {
      if (len < 5) return;
      var x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      seg(x, y, x2, y2, Math.max(0.6, (3 - depth) * 0.8), Math.max(0.25, 0.7 - depth * 0.15));
      if (depth >= 2) return;
      var steps = depth === 0 ? Math.max(3, Math.min(10, Math.round(len / 16))) : 1;
      for (var s2 = 1; s2 <= steps; s2++) {
        var t = depth === 0 ? s2 / (steps + 1) : 0.55;
        var bx = x + (x2 - x) * t, by = y + (y2 - y) * t;
        var sl = len * (depth === 0 ? 0.4 * (1 - t * 0.5) : 0.45);
        fern(bx, by, a + Math.PI / 3, sl, depth + 1);
        fern(bx, by, a - Math.PI / 3, sl, depth + 1);
      }
    }
    for (i = 0; i < cfg.n; i++) {
      var sd = Math.floor(r() * 4), len = d * (0.5 + r() * 0.9), j = (r() - 0.5);
      if (sd === 0) fern(r() * w, 0, Math.PI / 2 + j, len, 0);
      else if (sd === 1) fern(r() * w, h, -Math.PI / 2 + j, len, 0);
      else if (sd === 2) fern(0, r() * h, j, len, 0);
      else fern(w, r() * h, Math.PI + j, len, 0);
    }

    // 4. Трещины: рваная линия + тёмная кромка + светлый блик
    function crack(x, y, a, len, depth) {
      var pts = [[x, y]], cx = x, cy = y, cur = a, run = 0;
      while (run < len) {
        var step = 5 + r() * 9;
        cur += (r() - 0.5) * 0.7;
        cx += Math.cos(cur) * step; cy += Math.sin(cur) * step; run += step;
        pts.push([cx, cy]);
        if (depth < 2 && r() < 0.07) crack(cx, cy, cur + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.7), (len - run) * 0.6, depth + 1);
        if (cx < -20 || cy < -20 || cx > w + 20 || cy > h + 20) break;
      }
      function path() {
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
        for (var q = 1; q < pts.length; q++) g.lineTo(pts[q][0], pts[q][1]);
      }
      g.save(); g.translate(1.2, 1.2);
      path(); g.strokeStyle = 'rgba(15,40,70,0.35)'; g.lineWidth = 1.2; g.stroke();
      g.restore();
      path(); g.strokeStyle = 'rgba(190,225,255,0.15)'; g.lineWidth = 3.5; g.stroke();
      path(); g.strokeStyle = 'rgba(235,248,255,' + (0.8 - 0.2 * depth) + ')'; g.lineWidth = Math.max(0.6, 1.1 - 0.3 * depth); g.stroke();
    }
    for (i = 0; i < cfg.c; i++) {
      var s3 = Math.floor(r() * 4), cl = d * (0.7 + r() * 1.1), jj = (r() - 0.5) * 0.8;
      if (s3 === 0) crack(r() * w, 0, Math.PI / 2 + jj, cl, 0);
      else if (s3 === 1) crack(r() * w, h, -Math.PI / 2 + jj, cl, 0);
      else if (s3 === 2) crack(0, r() * h, jj, cl, 0);
      else crack(w, r() * h, Math.PI + jj, cl, 0);
    }

    // 5. Искры (блики на гранях льда)
    for (i = 0; i < 9; i++) {
      var gs = Math.floor(r() * 4), gd = r() * d * 0.8, gx, gy;
      if (gs === 0) { gx = r() * w; gy = gd; } else if (gs === 1) { gx = r() * w; gy = h - gd; }
      else if (gs === 2) { gx = gd; gy = r() * h; } else { gx = w - gd; gy = r() * h; }
      var gl = 4 + r() * 6;
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(gx - gl, gy); g.lineTo(gx + gl, gy); g.moveTo(gx, gy - gl); g.lineTo(gx, gy + gl); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.95)';
      g.beginPath(); g.arc(gx, gy, 1.6, 0, Math.PI * 2); g.fill();
    }
  }

  function buildFrost() {
    var level = String(get('ny_frost'));
    var key = (active() && FROST[level]) ? level + '|' + window.innerWidth + 'x' + window.innerHeight : 'off';
    if (key === frostKey) return; // ничего не поменялось: не перерисовываем и не повторяем анимацию
    frostKey = key;
    if (frostEl && frostEl.parentNode) frostEl.parentNode.removeChild(frostEl);
    frostEl = null;
    if (key === 'off') return;

    if (!baseStyle) {
      baseStyle = document.createElement('style');
      // медленное и плавное появление: сначала проступает, потом "садится" на экран
      baseStyle.textContent = '@keyframes ny-freeze{from{opacity:0;transform:scale(1.06);}to{opacity:1;transform:scale(1);}}';
      document.head.appendChild(baseStyle);
    }
    var c = document.createElement('canvas');
    c.id = 'ny-frost';
    c.width = window.innerWidth; c.height = window.innerHeight;
    c.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:998;' +
      'animation:ny-freeze 9s ease-in-out .3s both;';
    drawFrost(c, c.width, c.height, FROST[level]);
    document.body.appendChild(c);
    frostEl = c;
    if (playing) c.style.visibility = 'hidden';
  }

  function frostHide() {
    if (frostEl) frostEl.style.visibility = 'hidden';
  }
  // после выхода из плеера лёд проступает заново, медленно и с задержкой
  function frostShow() {
    if (!frostEl) return;
    frostEl.style.visibility = 'visible';
    frostEl.style.animation = 'none';
    void frostEl.offsetWidth;
    frostEl.style.animation = 'ny-freeze 9s ease-in-out .8s both';
  }

  // Плавное появление снега и заморозки после просмотра видео
  var playing = false, fadeTimer = 0;
  function fadeSnow(show) {
    if (!canvas) return;
    canvas.style.transition = 'none';
    canvas.style.opacity = '0';
    if (!show) return;
    void canvas.offsetWidth;
    canvas.style.transition = 'opacity 4s ease-in-out';
    canvas.style.opacity = '1';
  }
  function tick() {
    var p = bool('ny_pause') && playerOpen();
    if (p === playing) return;
    playing = p;
    clearTimeout(fadeTimer);
    if (p) {
      fadeSnow(false); frostHide();
    } else {
      if (canvas) { canvas.style.transition = 'none'; canvas.style.opacity = '0'; }
      fadeTimer = setTimeout(function () { fadeSnow(true); frostShow(); }, 700);
    }
  }

  // ---------- Настройки ----------
  var ICON = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">' +
    '<path d="M12 2v20M4.2 7l15.6 10M4.2 17L19.8 7"/><path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5"/></svg>';

  function addSettings() {
    if (!Lampa.SettingsApi) return;
    Lampa.SettingsApi.addComponent({ component: 'newyear', name: 'Новый год', icon: ICON });

    function p(name, type, values, title, descr) {
      var param = { name: name, type: type, default: DEF[name] };
      if (values) param.values = values;
      Lampa.SettingsApi.addParam({
        component: 'newyear',
        param: param,
        field: { name: title, description: descr || '' },
        onChange: function () { applyAll(); }
      });
    }
    function head(title) {
      Lampa.SettingsApi.addParam({ component: 'newyear', param: { type: 'title' }, field: { name: title } });
    }

    head('До Нового года осталось дней: ' + daysToNY());
    p('ny_auto', 'trigger', null, 'Только в сезон', 'Включать эффекты с 1 декабря по 20 января');
    head('Интерфейс');
    p('ny_theme', 'select', { newyear: 'Новый год', winter: 'Зима', off: 'Выключено' }, 'Стиль интерфейса', 'Цвета меню, кнопок и рамок');
    p('ny_garland', 'trigger', null, 'Гирлянда', 'Огоньки сверху экрана');
    head('Снегопад');
    p('ny_snow', 'trigger', null, 'Снег', 'Падающие снежинки');
    p('ny_layer', 'select', { behind: 'На фоне (за постерами)', front: 'Поверх всего' }, 'Слой снега', 'На фоне снег не летит перед постерами и меню');
    p('ny_count', 'select', { '25': 'Мало (25)', '60': 'Средне (60)', '100': 'Много (100)', '160': 'Метель (160)' }, 'Количество снежинок');
    p('ny_speed', 'select', { '0.5': 'Медленно', '1': 'Нормально', '1.6': 'Быстро', '2.5': 'Очень быстро' }, 'Скорость');
    p('ny_dir', 'select', {
      down: 'Вниз', down_left: 'Вниз и влево', down_right: 'Вниз и вправо',
      left: 'Влево', right: 'Вправо', up: 'Вверх'
    }, 'Направление', 'В какую сторону летит снег');
    p('ny_size', 'select', { small: 'Маленькие', medium: 'Средние', large: 'Большие', mixed: 'Разные' }, 'Размер');
    p('ny_style', 'select', { flake: 'Снежинки', dot: 'Точки', mix: 'Микс' }, 'Вид');
    p('ny_sway', 'trigger', null, 'Покачивание', 'Снег слегка колышется из стороны в сторону');
    head('Заморозка экрана');
    p('ny_frost', 'select', { off: 'Выключено', light: 'Лёгкая', medium: 'Средняя', strong: 'Сильная' }, 'Эффект заморозки', 'Иней по краям экрана: как будто он замерзает');
    head('Производительность');
    p('ny_fps', 'select', { '20': 'Экономный (20 кадров)', '30': 'Обычный (30 кадров)', '60': 'Плавный (60 кадров)' }, 'Частота кадров', 'Для слабых ТВ выберите «Экономный»');
    p('ny_pause', 'trigger', null, 'Пауза при видео', 'Останавливать снег во время просмотра, чтобы не нагружать устройство');
  }

  // ---------- Запуск ----------
  var rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { resize(); applyTheme(); buildFrost(); }, 250);
  });

  function start() {
    addSettings();
    applyAll();
    setInterval(tick, 400);
    try {
      Lampa.Storage.listener.follow('change', function (e) {
        if (e && e.name && String(e.name).indexOf('ny_') === 0) setTimeout(applyAll, 50);
      });
    } catch (e) {}
  }

  if (window.appready) start();
  else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
