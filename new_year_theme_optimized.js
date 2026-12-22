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
    ny_tint: true,        // цветная подсветка по углам экрана (скрывается при видео)
    ny_frost: 'light',    // off | light | medium | strong
    ny_fstyle: 'lines',   // lines | grunge | hoar | window | fern
    ny_fps: '30'          // ограничение кадров
  };

  function get(k) {
    var v;
    try { v = Lampa.Storage.get(k, String(DEF[k])); } catch (e) { v = DEF[k]; }
    return v;
  }
  function bool(k) { var v = get(k); return v === true || v === 'true'; }
  function num(k) {
    var n = parseFloat(get(k));
    if (isNaN(n)) n = parseFloat(DEF[k]);
    if (k === 'ny_count') n = Math.max(5, Math.min(180, n));
    if (k === 'ny_speed') n = Math.max(0.2, Math.min(3, n));
    if (k === 'ny_fps') n = Math.max(12, Math.min(60, n));
    return n;
  }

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
  function themeCss(p, k, tint) {
    k = isNaN(k) ? 0.32 : Math.max(0.1, Math.min(1, k));
    var focusSel = '.menu__item.focus,.settings-folder.focus,.settings-param.focus,.selectbox-item.focus,' +
      '.full-start__button.focus,.full-start-new__button.focus,.simple-button.focus,.head__action.focus,' +
      '.navigation-tabs__button.focus,.settings-param-title.focus,.torrent-item.focus,.online.focus';
    // Подсветка по углам (слева сверху и справа снизу). Во время видео плавно гаснет,
    // чтобы не мешать тёмным сценам.
    var tintCss = tint ? [
      'body::before{content:"";position:fixed;top:0;left:0;right:0;bottom:0;pointer-events:none;z-index:999;',
      'transition:opacity 1.2s ease-in-out;',
      'background:radial-gradient(ellipse at 0% 0%,' + p.t1 + ',transparent 55%),',
      'radial-gradient(ellipse at 100% 100%,' + p.t2 + ',transparent 55%);}',
      'body.ny-playing::before{opacity:0 !important;}'
    ].join('') : '';
    return [
      tintCss,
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
      '@keyframes ny-breathe{from{opacity:.8;transform:scale(1);}to{opacity:1;transform:scale(1.015);}}',
      '@keyframes ny-unfreeze{from{opacity:1;transform:scale(1);}to{opacity:0;transform:scale(1.03);}}',
      '@keyframes ny-drift{from{transform:translate(0,0) scale(1.03);}to{transform:translate(-8px,5px) scale(1.03);}}'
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
    styleEl.textContent = themeCss(PALETTES[theme], num('ny_focus'), bool('ny_tint'));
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
    try { if (Lampa.Player && Lampa.Player.opened && Lampa.Player.opened()) return true; } catch (e) {}
    // запасной способ: видимый слой плеера в DOM (на случай другой версии Lampa)
    try {
      var el = document.querySelector('.player');
      if (el && window.getComputedStyle) {
        var cs = window.getComputedStyle(el);
        if (cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().width > 0) return true;
      }
    } catch (e) {}
    return false;
  }

  function frame(t) {
    if (document.hidden) {
      raf = 0;
      return;
    }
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
  // Стили льда (выбираются в настройках):
  //  lines  - тонкие линии, трещины и точки, которые растут от краёв
  //  grunge - ледяной гранж: синий лёд с царапинами и брызгами
  //  hoar   - мелкий иней: густые крошечные кристаллы
  //  window - морозное окно: пушистая белая рамка со снежными комочками и искрами
  //  fern   - ледяные узоры: перистые кристаллы, которые вырастают от краёв, и капли конденсата
  var frostEl = null, frostGX = null, frostGW = 0, frostGH = 0, frostKey = '';
  var frostOps = [], frostRaf = 0, frostStart = null, frostLast = 0, frostDelay = 0, frostFirst = 0;
  var frostSX = null, frostSparks = [], frostSRaf = 0, frostSLast = 0, frostHideTimer = 0;
  var FROST_T = 8; // секунд на рост линий
  var FROST_STYLES = { lines: 1, grunge: 1, hoar: 1, window: 1, fern: 1 };
  var FROST = {
    light: { w: 0.05, veins: 40, cracks: 3, dots: 120, a: 0.30, den: 1, fl: 0.12, ferns: 32, fans: 10 },
    medium: { w: 0.075, veins: 70, cracks: 5, dots: 220, a: 0.42, den: 1.8, fl: 0.18, ferns: 54, fans: 18 },
    strong: { w: 0.11, veins: 110, cracks: 8, dots: 340, a: 0.55, den: 2.8, fl: 0.26, ferns: 80, fans: 26 }
  };

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // --- общие помощники рисования ---
  // Случайная точка у края экрана. pw > 1: плотнее у самого края. dep: фиксированная глубина.
  function sideSample(r, w, h, d, pw, dep) {
    var u = r() * (2 * w + 2 * h), x, y, sd;
    if (dep === undefined) dep = d * Math.pow(r(), pw);
    if (u < w) { sd = 0; x = u; y = dep; }
    else if (u < 2 * w) { sd = 1; x = u - w; y = h - dep; }
    else if (u < 2 * w + h) { sd = 2; x = dep; y = u - 2 * w; }
    else { sd = 3; x = w - dep; y = u - 2 * w - h; }
    return { x: x, y: y, dep: dep, k: 1 - dep / d, sd: sd };
  }
  function edgeGrad(g, w, h, d, stops) {
    function mk(x0, y0, x1, y1) {
      var gr = g.createLinearGradient(x0, y0, x1, y1);
      for (var i = 0; i < stops.length; i++) gr.addColorStop(stops[i][0], stops[i][1]);
      g.fillStyle = gr;
    }
    mk(0, 0, 0, d); g.fillRect(0, 0, w, d);
    mk(0, h, 0, h - d); g.fillRect(0, h - d, w, d);
    mk(0, 0, d, 0); g.fillRect(0, 0, d, h);
    mk(w, 0, w - d, 0); g.fillRect(w - d, 0, d, h);
  }
  function blob(g, x, y, rad, col, a) {
    var gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(' + col + ',' + a + ')');
    gr.addColorStop(1, 'rgba(' + col + ',0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  }
  // кристалл-звёздочка из трёх линий (60 градусов) в плоский массив отрезков
  function addStar(arr, x, y, size, ang) {
    for (var m = 0; m < 3; m++) {
      var a = ang + m * Math.PI / 3, dx = Math.cos(a) * size, dy = Math.sin(a) * size;
      arr.push(x - dx, y - dy, x + dx, y + dy);
    }
  }
  // пучок-пёрышко: иголка и две боковые ветки (даёт тонкую "перистую" фактуру инея)
  function addTuft(arr, x, y, size, ang) {
    var ca = Math.cos(ang), sa = Math.sin(ang), bx = x + ca * size * 0.5, by = y + sa * size * 0.5;
    arr.push(x, y, x + ca * size, y + sa * size);
    for (var m = -1; m <= 1; m += 2) {
      var ba = ang + m * 0.7;
      arr.push(bx, by, bx + Math.cos(ba) * size * 0.5, by + Math.sin(ba) * size * 0.5);
    }
  }
  // отрисовка пачек отрезков одним вызовом stroke на группу: быстро на слабых ТВ
  function flushSegs(g, groups, styles) {
    for (var i = 0; i < groups.length; i++) {
      var sg = groups[i];
      if (!sg.length) continue;
      g.beginPath();
      for (var j = 0; j < sg.length; j += 4) { g.moveTo(sg[j], sg[j + 1]); g.lineTo(sg[j + 2], sg[j + 3]); }
      g.strokeStyle = styles[i][0]; g.lineWidth = styles[i][1]; g.stroke();
    }
  }

  // --- стиль "lines": мягкий сине-белый иней ---
  function drawFrostBase(c, w, h, cfg) {
    var g = c.getContext('2d'), r = rng(7), d = Math.min(w, h) * cfg.w * 2.1, i;
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(160,210,255,0.04)';
    g.fillRect(0, 0, w, h);
    edgeGrad(g, w, h, d, [
      [0, 'rgba(240,248,255,' + cfg.a + ')'], [0.35, 'rgba(190,225,255,' + (cfg.a * 0.6) + ')'],
      [0.7, 'rgba(130,190,255,' + (cfg.a * 0.25) + ')'], [1, 'rgba(130,190,255,0)']
    ]);
    for (i = 0; i < cfg.dots * 3; i++) {
      var sp = sideSample(r, w, h, d, 2);
      g.fillStyle = 'rgba(235,246,255,' + (cfg.a * sp.k * 0.25) + ')';
      g.beginPath(); g.arc(sp.x, sp.y, 1 + r() * 4 * sp.k, 0, Math.PI * 2); g.fill();
    }
  }

  // --- стиль "grunge": синий лёд с царапинами ---
  function drawGrunge(c, w, h, cfg) {
    var g = c.getContext('2d'), r = rng(11), d = Math.min(w, h) * cfg.w * 2.6, den = cfg.den;
    var A = Math.min(0.7, cfg.a * 1.25), i, s2;
    g.clearRect(0, 0, w, h); g.lineCap = 'round';
    edgeGrad(g, w, h, d, [
      [0, 'rgba(60,120,190,' + A + ')'], [0.4, 'rgba(100,165,225,' + (A * 0.55) + ')'], [1, 'rgba(150,200,240,0)']
    ]);
    // светлое пятно внизу слева, как на референсе
    blob(g, w * 0.08, h * 0.93, d * 1.6, '235,245,255', A * 0.5);
    var cols = ['30,80,150', '120,175,230', '235,245,255', '20,55,115'];
    for (i = 0; i < 36 * den; i++) { // крупные потёки
      s2 = sideSample(r, w, h, d, 1.1);
      blob(g, s2.x, s2.y, 40 + r() * 80, cols[Math.floor(r() * 3)], (0.08 + r() * 0.18) * (0.4 + s2.k));
    }
    for (i = 0; i < 140 * den; i++) { // мелкая пятнистость: даёт фактуру замёрзшего льда
      s2 = sideSample(r, w, h, d, 1.2);
      blob(g, s2.x, s2.y, 7 + r() * 22, cols[Math.floor(r() * 4)], (0.12 + r() * 0.22) * (0.4 + s2.k));
    }
    // царапины пучками в общем направлении
    var g1 = [], g2 = [], g3 = [], clusters = 4 + Math.round(den * 1.6);
    for (var cc = 0; cc < clusters; cc++) {
      var ce = sideSample(r, w, h, d, 1), th = r() * Math.PI;
      for (i = 0; i < 30 * den; i++) {
        var sx = ce.x + (r() - 0.5) * 140, sy = ce.y + (r() - 0.5) * 140, an = th + (r() - 0.5) * 0.5;
        var ln = r() < 0.08 ? 150 + r() * 150 : 20 + r() * 110;
        var arr = r() < 0.5 ? g1 : (r() < 0.6 ? g2 : g3);
        arr.push(sx, sy, sx + Math.cos(an) * ln, sy + Math.sin(an) * ln);
      }
    }
    flushSegs(g, [g1, g2, g3], [['rgba(245,250,255,0.7)', 0.9], ['rgba(200,225,250,0.5)', 1.1], ['rgba(255,255,255,0.22)', 2.4]]);
    for (i = 0; i < 130 * den; i++) { // брызги и крапинки
      s2 = sideSample(r, w, h, d, 1.3);
      g.fillStyle = r() < 0.6 ? 'rgba(240,248,255,' + (0.25 + r() * 0.45) + ')' : 'rgba(35,85,150,' + (0.2 + r() * 0.3) + ')';
      g.beginPath(); g.arc(s2.x, s2.y, 0.8 + Math.pow(r(), 3) * 5, 0, Math.PI * 2); g.fill();
    }
  }

  // --- стиль "hoar": густой мелкий иней ---
  function drawHoar(c, w, h, cfg) {
    var g = c.getContext('2d'), r = rng(13), d = Math.min(w, h) * cfg.w * 2.4, den = cfg.den, A = cfg.a, i, s2;
    g.clearRect(0, 0, w, h); g.lineCap = 'round';
    edgeGrad(g, w, h, d, [
      [0, 'rgba(190,210,230,' + Math.min(0.9, A * 1.1) + ')'], [0.5, 'rgba(125,155,190,' + (A * 0.5) + ')'], [1, 'rgba(120,150,185,0)']
    ]);
    for (i = 0; i < 26 * den; i++) { // тёмные участки для контраста
      s2 = sideSample(r, w, h, d, 1.2);
      blob(g, s2.x, s2.y, 20 + r() * 50, '12,28,48', 0.14 + r() * 0.12);
    }
    var G = [[], [], [], []], N = Math.round(7000 * den);
    for (i = 0; i < N; i++) {
      s2 = sideSample(r, w, h, d, 1.4);
      if (r() > 0.4 + 0.6 * s2.k) continue;
      var size = 2 + r() * (2.5 + 3.5 * s2.k);
      // направление плавно меняется по экрану, поэтому иней собирается в "потоки", как на фото
      var ang = Math.sin(s2.x * 0.013 + Math.cos(s2.y * 0.011) * 2) * 1.5 + Math.cos(s2.y * 0.017 + Math.sin(s2.x * 0.009) * 1.7) * 1.2 + (r() - 0.5) * 0.8;
      addTuft(G[r() < 0.08 ? 3 : Math.floor(r() * 3)], s2.x, s2.y, size, ang);
    }
    flushSegs(g, G, [['rgba(235,245,255,0.55)', 0.8], ['rgba(190,215,240,0.45)', 0.8], ['rgba(150,180,210,0.4)', 0.9], ['rgba(255,255,255,0.85)', 0.7]]);
  }

  // --- стиль "window": морозное окно ---
  function drawWindow(c, w, h, cfg) {
    var g = c.getContext('2d'), r = rng(17), d = Math.min(w, h) * cfg.w * 2.4, den = cfg.den, A = cfg.a, i, s2;
    g.clearRect(0, 0, w, h); g.lineCap = 'round';
    edgeGrad(g, w, h, d, [
      [0, 'rgba(255,255,255,' + Math.min(0.9, A * 1.2) + ')'], [0.35, 'rgba(235,245,255,' + (A * 0.6) + ')'],
      [0.7, 'rgba(215,232,250,' + (A * 0.2) + ')'], [1, 'rgba(215,232,250,0)']
    ]);
    for (i = 0; i < 70 * den; i++) { // пушистые облака инея
      s2 = sideSample(r, w, h, d, 1.2);
      blob(g, s2.x, s2.y, 25 + r() * 55 * (0.4 + s2.k), '255,255,255', (0.1 + r() * 0.18) * (0.3 + s2.k));
    }
    for (i = 0; i < 110 * den; i++) { // снежные комочки на внутренней границе: много мелких крупинок
      s2 = sideSample(r, w, h, d, 1, d * (0.5 + r() * 0.45));
      var m = 8 + Math.floor(r() * 8);
      for (var j = 0; j < m; j++) {
        g.fillStyle = 'rgba(255,255,255,' + (0.25 + r() * 0.5) + ')';
        g.beginPath(); g.arc(s2.x + (r() - 0.5) * 20, s2.y + (r() - 0.5) * 20, 0.8 + r() * 2.6, 0, Math.PI * 2); g.fill();
      }
    }
    var G = [[], []];
    for (i = 0; i < 2200 * den; i++) {
      s2 = sideSample(r, w, h, d, 1, d * (0.3 + r() * 0.65));
      addTuft(G[r() < 0.2 ? 1 : 0], s2.x, s2.y, 2 + r() * 4, r() * 6.28);
    }
    flushSegs(g, G, [['rgba(240,248,255,0.55)', 0.8], ['rgba(255,255,255,0.9)', 0.8]]);
  }

  // --- стиль "fern": подложка (дымка, мелкий иней, капли конденсата) ---
  function drawFernBase(c, w, h, cfg) {
    var g = c.getContext('2d'), r = rng(19), d = Math.min(w, h) * cfg.w * 2.6, den = cfg.den, A = cfg.a, i, s2;
    g.clearRect(0, 0, w, h); g.lineCap = 'round';
    edgeGrad(g, w, h, d, [
      [0, 'rgba(215,232,250,' + (A * 0.9) + ')'], [0.4, 'rgba(150,190,235,' + (A * 0.55) + ')'], [1, 'rgba(110,160,215,0)']
    ]);
    var G = [[], []];
    for (i = 0; i < 1500 * den; i++) {
      s2 = sideSample(r, w, h, d, 1.6);
      addStar(G[r() < 0.25 ? 1 : 0], s2.x, s2.y, 2 + r() * 3, r() * 3.14);
    }
    flushSegs(g, G, [['rgba(200,225,250,0.4)', 0.7], ['rgba(245,250,255,0.7)', 0.7]]);
    // капли конденсата у нижнего края
    for (i = 0; i < 30 * den; i++) {
      var x = r() * w, y = h - Math.pow(r(), 1.5) * d * 0.9, rad = 2 + r() * 3.5;
      g.fillStyle = 'rgba(190,220,245,0.14)';
      g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(235,248,255,0.5)'; g.lineWidth = 0.8; g.stroke();
      g.strokeStyle = 'rgba(20,50,90,0.3)';
      g.beginPath(); g.arc(x, y, rad * 0.8, 0.1, 1.4); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.beginPath(); g.arc(x - rad * 0.3, y - rad * 0.3, Math.max(0.5, rad * 0.28), 0, Math.PI * 2); g.fill();
    }
  }

  // --- рост: элементы-линии ---
  function buildOps(w, h, cfg) { // стиль "lines"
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
    function addDot(x, y, rad, t0) { ops.push({ k: 'd', x: x, y: y, rad: rad, t0: t0, done: false }); }
    function segAngle(pts, idx) {
      var p = pts[idx], q = pts[Math.min(idx + 1, pts.length - 1)];
      return Math.atan2(q[1] - p[1], q[0] - p[0]);
    }
    function fork(kind, pts, t0, dur, len) {
      var idx = Math.floor((pts.length - 1) * (0.35 + r() * 0.35)), st = pts[idx];
      var fp = walk(st[0], st[1], segAngle(pts, idx) + (r() < 0.5 ? -1 : 1) * (0.4 + r() * 0.5), len * 0.45, 0.6);
      addPoly(kind, fp, t0 + dur * (idx / pts.length), 1 + r());
    }
    for (i = 0; i < cfg.veins; i++) {
      var e = edgePoint(), len = d * (0.25 + r() * 0.65);
      var pts = walk(e.x, e.y, e.a + (r() - 0.5) * 0.9, len, 0.7);
      var t0 = r() * 0.55 * T, dur = 1.4 + r() * 2.2;
      addPoly('v', pts, t0, dur);
      if (r() < 0.2) fork('v', pts, t0, dur, len);
      var end = pts[pts.length - 1];
      addDot(end[0], end[1], 1.2 + r() * 1.6, t0 + dur);
    }
    for (i = 0; i < cfg.cracks; i++) {
      var e2 = edgePoint(), cl = d * (0.4 + r() * 0.5);
      var cp = walk(e2.x, e2.y, e2.a + (r() - 0.5) * 0.8, cl, 0.8);
      var ct = T * 0.2 + r() * T * 0.5, cd = 2 + r() * 1.5;
      addPoly('c', cp, ct, cd);
      if (r() < 0.5) fork('c', cp, ct, cd, cl);
    }
    for (i = 0; i < cfg.dots; i++) {
      var sp = sideSample(r, w, h, d, 1.8);
      addDot(sp.x, sp.y, 0.7 + r() * 1.8, (sp.dep / d) * 0.45 * T + r() * 0.4 * T);
    }
    ops.sort(function (a, b) { return a.t0 - b.t0; });
    return ops;
  }

  // --- рост: перистые ледяные узоры (стиль "fern") ---
  function buildFernOps(w, h, cfg) {
    var r = rng(2027), ops = [], d = Math.min(w, h) * cfg.w * 2.6, T = 10, SP = 75, i;
    var L0 = Math.min(w, h) * cfg.fl, INWARD = [Math.PI / 2, -Math.PI / 2, 0, Math.PI];
    function mk(kind, pts, t0, tw) {
      var cum = [0];
      for (var k = 1; k < pts.length; k++) {
        var dx = pts[k][0] - pts[k - 1][0], dy = pts[k][1] - pts[k - 1][1];
        cum.push(cum[k - 1] + Math.sqrt(dx * dx + dy * dy));
      }
      var total = cum[cum.length - 1];
      var op = { k: kind, pts: pts, cum: cum, total: total, t0: t0, dur: Math.max(0.5, total / SP), drawn: 0, done: false, tw: tw || null, ti: 0 };
      ops.push(op);
      return op;
    }
    function curve(x, y, a, len, bend, jit) {
      var pts = [[x, y]], run = 0, cur = a, step = 6;
      while (run < len) {
        cur += bend * step + (r() - 0.5) * jit;
        x += Math.cos(cur) * step; y += Math.sin(cur) * step; run += step;
        pts.push([x, y]);
      }
      return pts;
    }
    function angleAt(pts, k) {
      var p = pts[Math.max(0, k - 1)], q = pts[Math.min(k, pts.length - 1)];
      return Math.atan2(q[1] - p[1], q[0] - p[0]);
    }
    function branch(px, py, a, bl, t0, side) {
      var bpts = curve(px, py, a, bl, side * 0.012, 0.25);
      if (bpts.length < 2) return;
      var tw = [], nt = Math.floor(bl / 9), op = mk('b', bpts, t0, tw);
      for (var u = 1; u <= nt; u++) {
        var pos = op.total * u / (nt + 1), pa = pointAt(op, pos);
        var ang = angleAt(bpts, pa[2]) + (u % 2 ? 1 : -1) * (0.7 + r() * 0.35);
        var tl = bl * 0.26 * (1 - u / (nt + 1) * 0.6) * (0.6 + r() * 0.8);
        tw.push({ pos: pos, x1: pa[0], y1: pa[1], x2: pa[0] + Math.cos(ang) * tl, y2: pa[1] + Math.sin(ang) * tl });
      }
    }
    function fern(x, y, a, len, t0) {
      var stem = mk('s', curve(x, y, a, len, (r() - 0.5) * 0.01, 0.15), t0);
      var n = Math.max(3, Math.round(len / 14));
      for (var q = 1; q <= n; q++) {
        var t = q / (n + 1), pa = pointAt(stem, stem.total * t), sa = angleAt(stem.pts, pa[2]);
        for (var sd = -1; sd <= 1; sd += 2) {
          if (r() < 0.18) continue; // асимметрия: перо растёт не везде
          var bl = len * (0.1 + 0.26 * Math.pow(1 - t, 0.7)) * (0.6 + r() * 0.7);
          branch(pa[0], pa[1], sa + sd * (0.55 + r() * 0.5), bl, t0 + stem.dur * t + r() * 0.2, sd);
        }
      }
    }
    function fan(x, y, a, len, t0) {
      var m = 10 + Math.floor(r() * 8);
      for (var q = 0; q < m; q++) {
        var off = (q / (m - 1) - 0.5) * 2.4, bl = len * (0.5 + r() * 0.6) * (1 - Math.abs(off) * 0.25);
        branch(x, y, a + off + (r() - 0.5) * 0.15, bl, t0 + r() * 0.5, 0);
      }
    }
    for (i = 0; i < cfg.ferns; i++) {
      var s1 = sideSample(r, w, h, d, 1, d * r() * 0.15);
      fern(s1.x, s1.y, INWARD[s1.sd] + (r() - 0.5) * 1.3, L0 * (0.6 + r() * 0.7), r() * 0.5 * T);
    }
    for (i = 0; i < cfg.fans; i++) {
      var s3 = sideSample(r, w, h, d, 1, d * r() * 0.2);
      fan(s3.x, s3.y, INWARD[s3.sd], L0 * 0.55, r() * 0.5 * T);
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
    } else if (op.k === 's') {
      path(); g.strokeStyle = 'rgba(170,215,255,0.2)'; g.lineWidth = 3; g.stroke();
      path(); g.strokeStyle = 'rgba(228,244,255,0.92)'; g.lineWidth = 1.6; g.stroke();
    } else if (op.k === 'b') {
      path();
      while (op.ti < op.tw.length && op.tw[op.ti].pos <= L) { // веточки появляются, когда до них дорастает перо
        var t = op.tw[op.ti++];
        g.moveTo(t.x1, t.y1); g.lineTo(t.x2, t.y2);
      }
      g.strokeStyle = 'rgba(215,238,255,0.88)'; g.lineWidth = 1.1; g.stroke();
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
    if (document.hidden) {
      frostRaf = 0;
      return;
    }
    frostRaf = requestAnimationFrame(frostFrame);
    if (frostStart === null) frostStart = now + frostDelay * 1000;
    if (now - frostLast < 1000 / Math.min(24, Math.max(10, num('ny_fps')))) return; // рост медленный: 24 кадров хватает
    frostLast = now;
    var el = (now - frostStart) / 1000;
    if (el < 0 || !frostGX) return;
    while (frostFirst < frostOps.length && frostOps[frostFirst].done) frostFirst++;
    var finished = true;
    for (var i = frostFirst; i < frostOps.length; i++) {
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
    if (!frostGX || !frostOps.length) return;
    frostGX.clearRect(0, 0, frostGW, frostGH);
    frostOps.forEach(function (o) { o.drawn = 0; o.done = false; o.ti = 0; });
    frostStart = null; frostDelay = delay; frostLast = 0; frostFirst = 0;
    frostRaf = requestAnimationFrame(frostFrame);
  }

  // --- мерцание: искры на гранях и снежинки (негромкая анимация) ---
  function genSparks(style, w, h, cfg) {
    var r = rng(31), d = Math.min(w, h) * cfg.w * 2.6, list = [], i, n = Math.round(18 * cfg.den) + 10, s2;
    for (i = 0; i < n; i++) {
      s2 = sideSample(r, w, h, d, 1.3);
      list.push({ x: s2.x, y: s2.y, s: 4 + r() * 6, ph: r() * 6.28, sp: 0.8 + r() * 1.8, k: 'g' });
    }
    if (style === 'window') { // снежинки в центре, как на фото морозного окна
      for (i = 0; i < 60; i++) list.push({ x: r() * w, y: r() * h, s: 1 + r() * 1.2, ph: r() * 6.28, sp: 0.3 + r() * 0.9, k: 'p' });
    }
    return list;
  }
  function sparkFrame(now) {
    if (document.hidden) {
      frostSRaf = 0;
      return;
    }
    frostSRaf = requestAnimationFrame(sparkFrame);
    if (now - frostSLast < 85) return; // около 12 кадров в секунду: хватает для мерцания
    frostSLast = now;
    var g = frostSX, t = now / 1000;
    if (!g) return;
    for (var i = 0; i < frostSparks.length; i++) {
      var sp = frostSparks[i], a = (Math.sin(t * sp.sp + sp.ph) + 1) / 2, m = sp.s + 3;
      a = a * a * a;
      g.clearRect(sp.x - m, sp.y - m, m * 2, m * 2);
      if (a < 0.05) continue;
      if (sp.k === 'p') {
        g.fillStyle = 'rgba(255,255,255,' + (0.15 + 0.75 * a) + ')';
        g.beginPath(); g.arc(sp.x, sp.y, sp.s, 0, Math.PI * 2); g.fill();
      } else {
        var l = sp.s * (0.4 + 0.6 * a);
        g.strokeStyle = 'rgba(255,255,255,' + (a * 0.8) + ')'; g.lineWidth = 0.8;
        g.beginPath(); g.moveTo(sp.x - l, sp.y); g.lineTo(sp.x + l, sp.y); g.moveTo(sp.x, sp.y - l); g.lineTo(sp.x, sp.y + l); g.stroke();
        g.fillStyle = 'rgba(255,255,255,' + a + ')';
        g.beginPath(); g.arc(sp.x, sp.y, 1.3, 0, Math.PI * 2); g.fill();
      }
    }
  }
  function stopSpark() {
    if (frostSRaf) { cancelAnimationFrame(frostSRaf); frostSRaf = 0; }
  }
  function startSpark() {
    stopSpark();
    if (!frostSX || !frostSparks.length || num('ny_fps') <= 20) return; // в экономном режиме не мерцаем
    frostSX.clearRect(0, 0, frostGW, frostGH);
    frostSLast = 0;
    frostSRaf = requestAnimationFrame(sparkFrame);
  }

  // старый слой плавно тает и только потом удаляется
  function removeFrost(el) {
    if (!el || !el.parentNode) return;
    el.style.animation = 'ny-unfreeze 1.6s ease-in-out both';
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1700);
  }

  function buildFrost() {
    var level = String(get('ny_frost')), style = String(get('ny_fstyle'));
    if (!FROST_STYLES[style]) style = 'lines';
    var key = (active() && FROST[level]) ? level + '|' + style + '|' + window.innerWidth + 'x' + window.innerHeight : 'off';
    if (key === frostKey) return; // ничего не поменялось: не перерисовываем и не повторяем анимацию
    frostKey = key;
    stopGrow(); stopSpark();
    removeFrost(frostEl);
    frostEl = null; frostGX = null; frostSX = null; frostOps = []; frostSparks = [];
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
    var anim = '';
    if (num('ny_fps') > 20) { // лёгкая постоянная анимация слоя (в экономном режиме отключена)
      anim = 'animation:' + ({
        lines: 'ny-breathe 8s', grunge: 'ny-drift 26s', hoar: 'ny-breathe 10s',
        window: 'ny-breathe 9s', fern: 'ny-breathe 12s'
      })[style] + ' ease-in-out infinite alternate;';
    }
    var base = layer(anim), grow = null, spark = null;
    wrap.appendChild(base);

    if (style === 'lines') {
      drawFrostBase(base, w, h, cfg);
      frostOps = buildOps(w, h, cfg);
    } else if (style === 'fern') {
      drawFernBase(base, w, h, cfg);
      frostOps = buildFernOps(w, h, cfg);
    } else if (style === 'grunge') {
      drawGrunge(base, w, h, cfg);
    } else if (style === 'hoar') {
      drawHoar(base, w, h, cfg);
    } else {
      drawWindow(base, w, h, cfg);
    }
    frostGW = w; frostGH = h;
    if (frostOps.length) { grow = layer(); wrap.appendChild(grow); frostGX = grow.getContext('2d'); }
    if (style !== 'lines') {
      frostSparks = genSparks(style, w, h, cfg);
      spark = layer(); wrap.appendChild(spark); frostSX = spark.getContext('2d');
    }
    document.body.appendChild(wrap);
    frostEl = wrap;
    if (playing) wrap.style.visibility = 'hidden'; else { startGrow(1.2); startSpark(); }
  }

  // при старте видео лёд плавно растворяется, после выхода проступает заново
  function frostHide() {
    stopGrow(); stopSpark();
    if (!frostEl) return;
    var el = frostEl;
    el.style.animation = 'ny-unfreeze 1.2s ease-in-out both';
    clearTimeout(frostHideTimer);
    frostHideTimer = setTimeout(function () { el.style.visibility = 'hidden'; }, 1250);
  }
  function frostShow() {
    if (!frostEl) return;
    clearTimeout(frostHideTimer);
    frostEl.style.visibility = 'visible';
    frostEl.style.animation = 'none';
    void frostEl.offsetWidth;
    frostEl.style.animation = 'ny-freeze 9s ease-in-out .8s both';
    startGrow(1.5); startSpark();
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
    try {
      if (document.body.classList) {
        if (p) document.body.classList.add('ny-playing'); else document.body.classList.remove('ny-playing');
      }
    } catch (e) {}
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
    p('ny_tint', 'trigger', null, 'Подсветка по углам', 'Цветное свечение слева сверху и справа снизу. Во время видео гаснет');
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
    p('ny_fstyle', 'select', { lines: 'Линии и точки', grunge: 'Ледяной гранж', hoar: 'Мелкий иней', window: 'Морозное окно', fern: 'Ледяные узоры' }, 'Вид заморозки', 'Стиль льда. Появляется и тает плавно, с лёгкой анимацией');
    p('ny_frost', 'select', { off: 'Выключено', light: 'Лёгкая', medium: 'Средняя', strong: 'Сильная' }, 'Эффект заморозки', 'Иней, линии, трещины и точки постепенно раскрываются от краёв экрана');
    head('Производительность');
    p('ny_fps', 'select', { '20': 'Экономный (20 кадров)', '30': 'Обычный (30 кадров)', '60': 'Плавный (60 кадров)' }, 'Частота кадров', 'Для слабых ТВ выберите «Экономный»');
    p('ny_pause', 'trigger', null, 'Пауза при видео', 'Останавливать снег во время просмотра, чтобы не нагружать устройство');
  }

  // ---------- Запуск ----------
  var rt = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      resize();
      applyGarland();
      buildFrost();
    }, 300);
  });
  // Возобновляем анимацию после возврата на вкладку, не тратя CPU в фоне.
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      if (bool('ny_snow') && !raf) startSnow();
      if (frostOps.length && !frostRaf) startGrow(0);
      if (frostSparks.length && !frostSRaf) startSpark();
    }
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
