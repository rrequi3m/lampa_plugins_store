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
    ny_focus: '0.32',     // насыщенность выделения (прозрачность): 0.2 | 0.32 | 0.5 | 1
    ny_gpos: 'top',       // гирлянда: off | top | bottom | top_bottom | sides | all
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

  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  // k = насыщенность выделения: чем меньше, тем прозрачнее и спокойнее
  function themeCss(p, k) {
    k = isNaN(k) ? 0.32 : Math.max(0.1, Math.min(1, k));
    var focusSel = '.menu__item.focus,.settings-folder.focus,.settings-param.focus,.selectbox-item.focus,' +
      '.full-start__button.focus,.full-start-new__button.focus,.simple-button.focus,.head__action.focus,' +
      '.navigation-tabs__button.focus,.settings-param-title.focus,.torrent-item.focus,.online.focus';
    return [
      'body::before{content:"";position:fixed;top:0;left:0;right:0;bottom:0;pointer-events:none;z-index:999;',
      'background:radial-gradient(ellipse at 0% 0%,' + p.t1 + ',transparent 55%),',
      'radial-gradient(ellipse at 100% 100%,' + p.t2 + ',transparent 55%);}',
      focusSel + '{background:linear-gradient(90deg,' + rgba(p.a, k) + ',' + rgba(p.b, k * 0.8) + ') !important;color:#fff !important;',
      // тонкая светлая кромка вместо яркой заливки: минималистично
      'box-shadow:inset 0 0 0 1px rgba(255,255,255,' + (0.1 + k * 0.2) + '),0 0 1em ' + rgba(p.a, k * 0.3) + ' !important;}',
      '.card.focus .card__view::after,.card-more.focus .card-more__box::after,.extensions__item.focus::after{',
      'border-color:' + p.g + ' !important;}',
      '.head__time,.head__title{color:' + p.g + ' !important;}'
    ].join('');
  }

  var styleEl = null, garlandEls = [], baseStyle = null;

  // Общие стили (гирлянда, анимации льда): нужны независимо от выбранной темы
  function ensureBaseStyle() {
    if (baseStyle) return;
    baseStyle = document.createElement('style');
    baseStyle.id = 'ny-base-style';
    baseStyle.textContent = [
      '.ny-garland{position:fixed;height:26px;z-index:1001;pointer-events:none;}',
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
      '@keyframes ny-blink{from{opacity:.35;}to{opacity:1;}}',
      '@keyframes ny-freeze{from{opacity:0;transform:scale(1.06);}to{opacity:1;transform:scale(1);}}',
      '@keyframes ny-breathe{from{opacity:.8;transform:scale(1);}to{opacity:1;transform:scale(1.015);}}'
    ].join('');
    document.head.appendChild(baseStyle);
  }

  // Какие стороны экрана украшаем
  var GSIDES = {
    top: ['top'], bottom: ['bottom'], top_bottom: ['top', 'bottom'],
    sides: ['left', 'right'], all: ['top', 'bottom', 'left', 'right']
  };

  function buildGarlandSide(side, withBlink) {
    var vertical = side === 'left' || side === 'right';
    var len = vertical ? window.innerHeight : window.innerWidth;
    var n = Math.max(10, Math.min(30, Math.round(len / 70)));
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
    var st = el.style;
    if (side === 'top') {
      st.top = '0'; st.left = '0'; st.right = '0';
    } else if (side === 'bottom') {
      st.bottom = '0'; st.left = '0'; st.right = '0'; st.transform = 'scaleY(-1)';
    } else if (side === 'left') {
      // повёрнутая на -90 градусов верхняя гирлянда: огоньки смотрят вправо
      st.left = '0'; st.top = window.innerHeight + 'px'; st.width = window.innerHeight + 'px';
      st.transformOrigin = '0 0'; st.transform = 'rotate(-90deg)';
    } else {
      st.left = window.innerWidth + 'px'; st.top = '0'; st.width = window.innerHeight + 'px';
      st.transformOrigin = '0 0'; st.transform = 'rotate(90deg)';
    }
    return el;
  }

  function applyGarland() {
    garlandEls.forEach(function (e) { if (e.parentNode) e.parentNode.removeChild(e); });
    garlandEls = [];
    var pos = String(get('ny_gpos'));
    if (!active() || !GSIDES[pos]) return;
    ensureBaseStyle();
    var blink = num('ny_fps') > 20; // в экономном режиме не мигаем
    GSIDES[pos].forEach(function (sd) {
      var el = buildGarlandSide(sd, blink);
      document.body.appendChild(el);
      garlandEls.push(el);
      if (playing) { el.style.visibility = 'hidden'; el.style.opacity = '0'; }
    });
  }
  function garlandHide() {
    garlandEls.forEach(function (e) { e.style.transition = 'none'; e.style.opacity = '0'; e.style.visibility = 'hidden'; });
  }
  function garlandShow() {
    garlandEls.forEach(function (e) {
      e.style.visibility = 'visible'; e.style.transition = 'none'; e.style.opacity = '0';
      void e.offsetWidth;
      e.style.transition = 'opacity 3s ease-in-out'; e.style.opacity = '1';
    });
  }

  function applyTheme() {
    var theme = active() ? String(get('ny_theme')) : 'off';
    if (styleEl) { styleEl.parentNode && styleEl.parentNode.removeChild(styleEl); styleEl = null; }
    if (theme === 'off' || !PALETTES[theme]) return;
    styleEl = document.createElement('style');
    styleEl.id = 'ny-theme-style';
    styleEl.textContent = themeCss(PALETTES[theme], num('ny_focus'));
    document.head.appendChild(styleEl);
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

  function applyAll() { applyTheme(); applyGarland(); applySnow(); buildFrost(); }

  // ---------- Заморозка экрана ----------
  // Два слоя: мягкий сине-белый иней по краям (рисуется один раз) и слой роста,
  // где линии, трещины и точки "раскрываются" от краёв экрана внутрь.
  var frostEl = null, frostGX = null, frostGW = 0, frostGH = 0, frostKey = '';
  var frostOps = [], frostRaf = 0, frostStart = null, frostLast = 0, frostDelay = 0;
  var FROST_T = 8; // секунд на полный рост
  var FROST = {
    light: { w: 0.05, veins: 40, cracks: 3, dots: 120, a: 0.30 },
    medium: { w: 0.075, veins: 70, cracks: 5, dots: 220, a: 0.42 },
    strong: { w: 0.11, veins: 110, cracks: 8, dots: 340, a: 0.55 }
  };

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // Слой 1: мягкий сине-белый иней
  function drawFrostBase(c, w, h, cfg) {
    var g = c.getContext('2d'), r = rng(7), d = Math.min(w, h) * cfg.w * 2.1, i;
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(160,210,255,0.04)';
    g.fillRect(0, 0, w, h);
    function edge(x0, y0, x1, y1) {
      var gr = g.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, 'rgba(240,248,255,' + cfg.a + ')');
      gr.addColorStop(0.35, 'rgba(190,225,255,' + (cfg.a * 0.6) + ')');
      gr.addColorStop(0.7, 'rgba(130,190,255,' + (cfg.a * 0.25) + ')');
      gr.addColorStop(1, 'rgba(130,190,255,0)');
      g.fillStyle = gr;
    }
    edge(0, 0, 0, d); g.fillRect(0, 0, w, d);
    edge(0, h, 0, h - d); g.fillRect(0, h - d, w, d);
    edge(0, 0, d, 0); g.fillRect(0, 0, d, h);
    edge(w, 0, w - d, 0); g.fillRect(w - d, 0, d, h);
    // лёгкое зерно, чтобы иней не выглядел гладким
    for (i = 0; i < cfg.dots * 3; i++) {
      var sd = Math.floor(r() * 4), dep = d * Math.pow(r(), 2), k = 1 - dep / d, px, py;
      if (sd === 0) { px = r() * w; py = dep; } else if (sd === 1) { px = r() * w; py = h - dep; }
      else if (sd === 2) { px = dep; py = r() * h; } else { px = w - dep; py = r() * h; }
      g.fillStyle = 'rgba(235,246,255,' + (cfg.a * k * 0.25) + ')';
      g.beginPath(); g.arc(px, py, 1 + r() * 4 * k, 0, Math.PI * 2); g.fill();
    }
  }

  // Слой 2: список элементов роста (короткие линии, трещины, точки)
  function buildOps(w, h, cfg) {
    var r = rng(2026), d = Math.min(w, h) * cfg.w * 1.6, ops = [], T = FROST_T, i;
    function edgePoint() {
      var sd = Math.floor(r() * 4);
      if (sd === 0) return { x: r() * w, y: 0, a: Math.PI / 2 };
      if (sd === 1) return { x: r() * w, y: h, a: -Math.PI / 2 };
      if (sd === 2) return { x: 0, y: r() * h, a: 0 };
      return { x: w, y: r() * h, a: Math.PI };
    }
    function walk(x, y, a, len, jit) {
      var pts = [[x, y]], run = 0, cur = a;
      while (run < len) {
        var step = 4 + r() * 7;
        cur += (r() - 0.5) * jit;
        x += Math.cos(cur) * step; y += Math.sin(cur) * step; run += step;
        pts.push([x, y]);
      }
      return pts;
    }
    function addPoly(kind, pts, t0, dur) {
      var cum = [0];
      for (var k = 1; k < pts.length; k++) {
        var dx = pts[k][0] - pts[k - 1][0], dy = pts[k][1] - pts[k - 1][1];
        cum.push(cum[k - 1] + Math.sqrt(dx * dx + dy * dy));
      }
      ops.push({ k: kind, pts: pts, cum: cum, total: cum[cum.length - 1], t0: t0, dur: dur, drawn: 0, done: false });
    }
    function addDot(x, y, rad, t0) {
      ops.push({ k: 'd', x: x, y: y, rad: rad, t0: t0, done: false });
    }
    function segAngle(pts, idx) {
      var p = pts[idx], q = pts[Math.min(idx + 1, pts.length - 1)];
      return Math.atan2(q[1] - p[1], q[0] - p[0]);
    }
    function fork(kind, pts, t0, dur, len) {
      var idx = Math.floor((pts.length - 1) * (0.35 + r() * 0.35));
      var st = pts[idx];
      var fp = walk(st[0], st[1], segAngle(pts, idx) + (r() < 0.5 ? -1 : 1) * (0.4 + r() * 0.5), len * 0.45, 0.6);
      addPoly(kind, fp, t0 + dur * (idx / pts.length), 1 + r());
    }

    // тонкие линии "изморози"
    for (i = 0; i < cfg.veins; i++) {
      var e = edgePoint(), len = d * (0.25 + r() * 0.65);
      var pts = walk(e.x, e.y, e.a + (r() - 0.5) * 0.9, len, 0.7);
      var t0 = r() * 0.55 * T, dur = 1.4 + r() * 2.2;
      addPoly('v', pts, t0, dur);
      if (r() < 0.2) fork('v', pts, t0, dur, len);
      var end = pts[pts.length - 1];
      addDot(end[0], end[1], 1.2 + r() * 1.6, t0 + dur);
    }
    // небольшие трещины
    for (i = 0; i < cfg.cracks; i++) {
      var e2 = edgePoint(), cl = d * (0.4 + r() * 0.5);
      var cp = walk(e2.x, e2.y, e2.a + (r() - 0.5) * 0.8, cl, 0.8);
      var ct = T * 0.2 + r() * T * 0.5, cd = 2 + r() * 1.5;
      addPoly('c', cp, ct, cd);
      if (r() < 0.5) fork('c', cp, ct, cd, cl);
    }
    // точки: чем ближе к краю, тем раньше и больше
    for (i = 0; i < cfg.dots; i++) {
      var sd = Math.floor(r() * 4), dep = d * Math.pow(r(), 1.8), px, py;
      if (sd === 0) { px = r() * w; py = dep; } else if (sd === 1) { px = r() * w; py = h - dep; }
      else if (sd === 2) { px = dep; py = r() * h; } else { px = w - dep; py = r() * h; }
      addDot(px, py, 0.7 + r() * 1.8, (dep / d) * 0.45 * T + r() * 0.4 * T);
    }
    ops.sort(function (a, b) { return a.t0 - b.t0; });
    return ops;
  }

  function pointAt(op, L) {
    var c = op.cum, p = op.pts, k = 1;
    while (k < c.length - 1 && c[k] < L) k++;
    var seg = (c[k] - c[k - 1]) || 1, t = Math.min(1, Math.max(0, (L - c[k - 1]) / seg));
    return [p[k - 1][0] + (p[k][0] - p[k - 1][0]) * t, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * t, k];
  }

  function growOp(g, op, L) {
    var a = pointAt(op, op.drawn), b = pointAt(op, L);
    function path() {
      g.beginPath(); g.moveTo(a[0], a[1]);
      for (var q = a[2]; q < b[2]; q++) g.lineTo(op.pts[q][0], op.pts[q][1]);
      g.lineTo(b[0], b[1]);
    }
    if (op.k === 'c') {
      g.save(); g.translate(1.2, 1.2);
      path(); g.strokeStyle = 'rgba(15,40,70,0.35)'; g.lineWidth = 1.2; g.stroke();
      g.restore();
      path(); g.strokeStyle = 'rgba(190,225,255,0.15)'; g.lineWidth = 3.2; g.stroke();
      path(); g.strokeStyle = 'rgba(235,248,255,0.85)'; g.lineWidth = 1; g.stroke();
    } else {
      path(); g.strokeStyle = 'rgba(170,215,255,0.18)'; g.lineWidth = 2.4; g.stroke();
      path(); g.strokeStyle = 'rgba(238,249,255,0.8)'; g.lineWidth = 0.9; g.stroke();
    }
    op.drawn = L;
  }

  function drawDot(g, op) {
    g.fillStyle = 'rgba(180,220,255,0.18)';
    g.beginPath(); g.arc(op.x, op.y, op.rad * 2.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(245,252,255,0.95)';
    g.beginPath(); g.arc(op.x, op.y, op.rad, 0, Math.PI * 2); g.fill();
  }

  function frostFrame(now) {
    frostRaf = requestAnimationFrame(frostFrame);
    if (frostStart === null) frostStart = now + frostDelay * 1000;
    if (now - frostLast < 1000 / Math.max(10, num('ny_fps'))) return;
    frostLast = now;
    var el = (now - frostStart) / 1000;
    if (el < 0 || !frostGX) return;
    var finished = true;
    for (var i = 0; i < frostOps.length; i++) {
      var op = frostOps[i];
      if (op.done) continue;
      if (el < op.t0) { finished = false; break; } // список отсортирован по времени старта
      if (op.k === 'd') { drawDot(frostGX, op); op.done = true; continue; }
      var p = Math.min(1, (el - op.t0) / op.dur), L = op.total * p;
      if (L > op.drawn) growOp(frostGX, op, L);
      if (p >= 1) op.done = true; else finished = false;
    }
    if (finished) { cancelAnimationFrame(frostRaf); frostRaf = 0; }
  }

  function stopGrow() {
    if (frostRaf) { cancelAnimationFrame(frostRaf); frostRaf = 0; }
  }
  function startGrow(delay) {
    stopGrow();
    if (!frostGX) return;
    frostGX.clearRect(0, 0, frostGW, frostGH);
    frostOps.forEach(function (o) { o.drawn = 0; o.done = false; });
    frostStart = null; frostDelay = delay; frostLast = 0;
    frostRaf = requestAnimationFrame(frostFrame);
  }

  function buildFrost() {
    var level = String(get('ny_frost'));
    var key = (active() && FROST[level]) ? level + '|' + window.innerWidth + 'x' + window.innerHeight : 'off';
    if (key === frostKey) return; // ничего не поменялось: не перерисовываем и не повторяем анимацию
    frostKey = key;
    stopGrow();
    if (frostEl && frostEl.parentNode) frostEl.parentNode.removeChild(frostEl);
    frostEl = null; frostGX = null; frostOps = [];
    if (key === 'off') return;
    ensureBaseStyle();

    var w = window.innerWidth, h = window.innerHeight, cfg = FROST[level];
    var wrap = document.createElement('div');
    wrap.id = 'ny-frost';
    wrap.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:998;' +
      'animation:ny-freeze 9s ease-in-out .3s both;';
    function layer(extra) {
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;' + (extra || '');
      return c;
    }
    var base = layer(num('ny_fps') > 20 ? 'animation:ny-breathe 8s ease-in-out infinite alternate;' : '');
    var grow = layer();
    drawFrostBase(base, w, h, cfg);
    frostOps = buildOps(w, h, cfg);
    frostGX = grow.getContext('2d'); frostGW = w; frostGH = h;
    wrap.appendChild(base); wrap.appendChild(grow);
    document.body.appendChild(wrap);
    frostEl = wrap;
    if (playing) wrap.style.visibility = 'hidden'; else startGrow(1.2);
  }

  function frostHide() {
    stopGrow();
    if (frostEl) frostEl.style.visibility = 'hidden';
  }
  // после выхода из плеера лёд проступает заново, медленно и с задержкой
  function frostShow() {
    if (!frostEl) return;
    frostEl.style.visibility = 'visible';
    frostEl.style.animation = 'none';
    void frostEl.offsetWidth;
    frostEl.style.animation = 'ny-freeze 9s ease-in-out .8s both';
    startGrow(1.5);
  }

  // Плавное появление снега, гирлянды и заморозки после просмотра видео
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
      fadeSnow(false); frostHide(); garlandHide();
    } else {
      if (canvas) { canvas.style.transition = 'none'; canvas.style.opacity = '0'; }
      fadeTimer = setTimeout(function () { fadeSnow(true); frostShow(); garlandShow(); }, 700);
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
    p('ny_focus', 'select', { '0.2': 'Очень лёгкое', '0.32': 'Лёгкое (по умолчанию)', '0.5': 'Среднее', '1': 'Яркое (как раньше)' }, 'Прозрачность выделения', 'Насколько заметна цветная подсветка выбранного элемента');
    p('ny_theme', 'select', { newyear: 'Новый год', winter: 'Зима', off: 'Выключено' }, 'Стиль интерфейса', 'Цвета меню, кнопок и рамок');
    p('ny_gpos', 'select', { off: 'Выключена', top: 'Сверху', bottom: 'Снизу', top_bottom: 'Сверху и снизу', sides: 'По бокам', all: 'Везде (по всему краю)' }, 'Гирлянда', 'Где показывать огоньки. Во время видео скрывается');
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
    p('ny_frost', 'select', { off: 'Выключено', light: 'Лёгкая', medium: 'Средняя', strong: 'Сильная' }, 'Эффект заморозки', 'Иней, линии, трещины и точки постепенно раскрываются от краёв экрана');
    head('Производительность');
    p('ny_fps', 'select', { '20': 'Экономный (20 кадров)', '30': 'Обычный (30 кадров)', '60': 'Плавный (60 кадров)' }, 'Частота кадров', 'Для слабых ТВ выберите «Экономный»');
    p('ny_pause', 'trigger', null, 'Пауза при видео', 'Останавливать снег во время просмотра, чтобы не нагружать устройство');
  }

  // ---------- Запуск ----------
  var rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { resize(); applyGarland(); buildFrost(); }, 250);
  });

  function start() {
    ensureBaseStyle();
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
