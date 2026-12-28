/*
 * Rutube для Lampa, версия 3
 *  - минималистичная страница с карточками вместо окошка справа
 *  - превью: через несколько секунд на карточке идёт ролик с 25% длины
 *  - сериалы и аниме: выбор сезона, серии по очереди, «Смотреть сезон подряд»
 *  - поиск по русскому, оригинальному и английскому названию, ручной поиск
 *  - исправлено: превью больше не мешает основному видео открываться на весь экран
 * Аккаунт не нужен. Сеть Rutube из этого кода не проверялась.
 */
(function () {
  'use strict';
  if (window.rutube_movies_ready) return;
  window.rutube_movies_ready = true;

  // ---------- Настройки ----------
  var DEF = { rt_minlen: '40', rt_voice: 'ru', rt_preview: true, rt_delay: '5', rt_pos: '25', rt_quality: 'max' };
  function conf(k) { try { return Lampa.Storage.get(k, String(DEF[k])); } catch (e) { return DEF[k]; } }
  function flag(k) { var v = conf(k); return v === true || v === 'true'; }
  function num(k) { var n = parseFloat(conf(k)); return isNaN(n) ? parseFloat(DEF[k]) : n; }

  var cache = { search: {}, play: {}, en: {} };

  // ---------- Сеть ----------
  function getJSON(url, ok, fail) {
    var finished = false;
    function good(d) { if (!finished) { finished = true; ok(d); } }
    function bad() { if (!finished) { finished = true; fail(); } }
    function viaNative() {
      try {
        var net = new Lampa.Reguest();
        net.native(url, function (t) {
          try { good(typeof t === 'string' ? JSON.parse(t) : t); } catch (e) { bad(); }
        }, bad, false, { dataType: 'text' });
      } catch (e) { bad(); }
    }
    try {
      fetch(url, { credentials: 'omit' }).then(function (r) { return r.json(); }).then(good).catch(viaNative);
    } catch (e) { viaNative(); }
  }

  // ---------- Разбор названий ----------
  function norm(s) {
    return String(s || '').toLowerCase().replace(/ё/g, 'е')
      .replace(/[^a-zа-я0-9\u3040-\u30ff\u4e00-\u9fff]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function words(s) { return norm(s).split(' ').filter(function (w) { return w.length > 1; }); }
  function overlap(tw, title) {
    var set = {};
    words(title).forEach(function (w) { set[w] = 1; });
    var hit = 0;
    tw.forEach(function (w) { if (set[w]) hit++; });
    return tw.length ? hit / tw.length : 0;
  }

  // серия, сезон и «пакет» (несколько серий в одном видео) из названия ролика.
  // Внимание: \b в JS не работает с кириллицей, поэтому границы слов заданы через (?![a-zа-я]).
  function parseEp(title) {
    var s = String(title).toLowerCase().replace(/ё/g, 'е'), ep = null, season = null, range = null, m;
    m = /(\d{1,4})\s*[-–—]\s*(\d{1,4})\s*(?:серии|серий|эпизод[а-я]*|episodes?|eps?)(?![a-zа-я])/.exec(s) ||
        /(?:серии|серий|эпизоды|episodes?)\s*(\d{1,4})\s*[-–—]\s*(\d{1,4})/.exec(s);
    if (m) range = [parseInt(m[1], 10), parseInt(m[2], 10)];
    if (!range) {
      m = /(\d{1,4})\s*(?:-?я|-?й)?\s*(?:серия|серии|эпизод|series|episode|ep)(?![a-zа-я])/.exec(s);
      if (m) ep = parseInt(m[1], 10);
      else {
        m = /(?:^|[^a-zа-я])(?:серия|эпизод|episode|ep)\.?\s*[№#]?\s*(\d{1,4})/.exec(s) || /#\s*(\d{1,3})/.exec(s) || /\[(\d{1,3})\]/.exec(s);
        if (m) ep = parseInt(m[1], 10);
      }
    }
    m = /(\d{1,2})\s*(?:-?й|-?я)?\s*сезон/.exec(s) || /сезон\s*(\d{1,2})/.exec(s) || /season\s*(\d{1,2})/.exec(s);
    if (m) season = parseInt(m[1], 10);
    var sxe = /(?:^|[^a-z])s(\d{1,2})\s*e(\d{1,3})(?![a-z0-9])/.exec(s);
    if (sxe) { season = parseInt(sxe[1], 10); ep = parseInt(sxe[2], 10); }
    var all = /все\s+серии|полностью|целиком|full\s+season|complete/.test(s);
    return { ep: ep, season: season, range: range, pack: !!range || all };
  }

  function tagsOf(title) {
    var s = String(title).toLowerCase(), t = [];
    if (/озвуч|дубляж|дублир|русск[а-я]* язык/.test(s)) t.push('RU озвучка');
    if (/субтитр|\bsubs?\b/.test(s)) t.push('Субтитры');
    if (/оригинал|original|\bjpn\b|японск/.test(s)) t.push('Оригинал');
    if (/2160|\b4k\b/.test(s)) t.push('4K');
    else if (/1080/.test(s)) t.push('1080p');
    else if (/720/.test(s)) t.push('720p');
    else if (/480/.test(s)) t.push('480p');
    return t;
  }

  // оценка ролика: чем выше, тем лучше подходит
  function score(v, ctx) {
    var t = v.title || '', low = t.toLowerCase(), info = parseEp(t), tags = tagsOf(t), sc = 0;
    var dur = parseInt(v.duration, 10) || 0, ov = 0;
    ctx.tw.forEach(function (w) { ov = Math.max(ov, overlap(w, t)); });
    sc += ov * 6;
    if (ov < 0.5) sc -= 6;
    if (ctx.year && t.indexOf(ctx.year) > -1) sc += 1.5;
    if (ctx.ep) {
      if (info.ep === ctx.ep) sc += 6; else if (info.ep !== null) sc -= 6;
      if (info.range && ctx.ep >= info.range[0] && ctx.ep <= info.range[1]) sc += 1;
      if (info.season !== null && ctx.season) sc += info.season === ctx.season ? 2 : -4;
      if (dur && dur < 240) sc -= 10; else if (dur && dur < 480) sc -= 4; // клипы и нарезки не подходят как серия
      if (dur >= 900 && dur <= 4200) sc += 1;
      if (info.pack && info.ep === null) sc -= 8; // сезон целиком не подходит как одна серия
    } else if (ctx.isMovie) {
      if (dur >= 3600) sc += 2; else if (dur < 1800) sc -= 3;
    }
    var voice = ctx.voice;
    if (voice === 'ru' && /озвуч|дубляж|дублир/.test(low)) sc += 2;
    if (voice === 'sub' && /субтитр|\bsubs?\b|оригинал|original/.test(low)) sc += 2;
    if (tags.indexOf('4K') > -1) sc += 2;
    else if (tags.indexOf('1080p') > -1) sc += 1.5;
    else if (tags.indexOf('720p') > -1) sc += 1;
    else if (tags.indexOf('480p') > -1) sc += 0.3;
    sc += Math.min(1, Math.log((parseInt(v.hits, 10) || 0) + 1) / Math.log(1e6));
    return { sc: sc, info: info, tags: tags };
  }

  // ---------- Названия: русское, оригинальное, английское ----------
  function getEnglish(movie, cb) {
    var type = movie.name || movie.number_of_seasons ? 'tv' : 'movie', key = type + movie.id, done = false;
    if (cache.en[key] !== undefined) { cb(cache.en[key]); return; }
    function fin(v) { if (done) return; done = true; cache.en[key] = v; cb(v); }
    setTimeout(function () { fin(''); }, 4000);
    try {
      var url = Lampa.TMDB.api(type + '/' + movie.id + '?api_key=' + Lampa.TMDB.key() + '&language=en-US');
      getJSON(url, function (d) { fin((d && (d.title || d.name)) || ''); }, function () { fin(''); });
    } catch (e) { fin(''); }
  }

  function namesOf(movie, cb) {
    var ru = movie.title || movie.name || '', orig = movie.original_title || movie.original_name || '';
    getEnglish(movie, function (en) {
      var n = { ru: ru, orig: orig, en: en && en !== ru && en !== orig ? en : '' };
      n.tw = [];
      [n.ru, n.orig, n.en].forEach(function (x) { var w = words(x); if (w.length) n.tw.push(w); });
      cb(n);
    });
  }

  function isAnime(movie) {
    var g = (movie.genres || []).some(function (x) { return x.id === 16; });
    var jp = movie.original_language === 'ja' || (movie.origin_country || []).indexOf('JP') > -1;
    return g && jp;
  }

  // ---------- Поиск ----------
  function searchRaw(q, cb) {
    q = String(q).trim();
    if (cache.search[q]) { cb(cache.search[q]); return; }
    var url = 'https://rutube.ru/api/search/video/?query=' + encodeURIComponent(q) + '&page=1&format=json';
    getJSON(url, function (r) {
      var list = ((r && r.results) || []).filter(function (v) {
        return v && v.id && !v.is_hidden && !v.is_adult && !v.is_livestream;
      });
      cache.search[q] = list;
      cb(list);
    }, function () { cb(null); });
  }

  // запросы по очереди; если уже есть очень хороший результат, остальные не нужны
  function gather(queries, ctx, stopAt, cb) {
    var seen = {}, all = [], i = 0, failed = 0, uq = [];
    queries.forEach(function (q) { if (q && uq.indexOf(q) < 0) uq.push(q); });
    function done() { cb(all, failed === uq.length && !all.length); }
    function next() {
      if (i >= uq.length) { done(); return; }
      searchRaw(uq[i++], function (list) {
        if (list === null) failed++;
        else list.forEach(function (v) {
          if (seen[v.id]) return;
          seen[v.id] = 1;
          var s = score(v, ctx);
          all.push({ v: v, sc: s.sc, info: s.info, tags: s.tags });
        });
        all.sort(function (a, b) { return b.sc - a.sc; });
        if (stopAt && all.length && all[0].sc >= stopAt) { done(); return; }
        next();
      });
    }
    next();
  }

  function findMovie(movie, cb) {
    namesOf(movie, function (n) {
      var year = String(movie.release_date || movie.first_air_date || '').slice(0, 4);
      var min = (parseInt(conf('rt_minlen'), 10) || 0) * 60;
      var ctx = { tw: n.tw, year: year, isMovie: true, voice: String(conf('rt_voice')) };
      var qs = [n.ru, n.orig, n.en].filter(Boolean).map(function (x) { return x + ' ' + year; });
      qs.push(n.ru + ' ' + year + ' фильм');
      gather(qs, ctx, 0, function (all, failed) {
        var list = all.filter(function (x) { return !min || (parseInt(x.v.duration, 10) || 0) >= min; });
        cb(list, failed);
      });
    });
  }

  function findEpisode(movie, season, ep, cb) {
    var key = movie.id + '_' + season + '_' + ep + '_' + conf('rt_voice');
    if (cache.search['ep:' + key]) { cb(cache.search['ep:' + key]); return; }
    namesOf(movie, function (n) {
      var ctx = { tw: n.tw, season: season, ep: ep, voice: String(conf('rt_voice')) };
      var sp = season > 1 ? season + ' сезон ' : '';
      var other = n.en || n.orig;
      var qs = [
        n.ru + ' ' + sp + ep + ' серия',
        other ? other + ' ' + (season > 1 ? 'season ' + season + ' ' : '') + 'episode ' + ep : '',
        isAnime(movie) ? n.ru + ' аниме ' + ep + ' серия' : n.ru + ' серия ' + ep,
        season > 1 ? n.ru + ' ' + ep + ' серия' : ''
      ];
      gather(qs, ctx, 11, function (all) {
        cache.search['ep:' + key] = all;
        cb(all);
      });
    });
  }

  function findPacks(movie, season, cb) {
    namesOf(movie, function (n) {
      var ctx = { tw: n.tw, season: season, voice: String(conf('rt_voice')) };
      gather([n.ru + ' ' + season + ' сезон все серии', n.ru + ' все серии', (n.en || n.orig) + ' full season'], ctx, 0, function (all) {
        cb(all.filter(function (x) { return x.info.pack || (parseInt(x.v.duration, 10) || 0) >= 7200; }));
      });
    });
  }

  // ---------- Получение потока ----------
  function resolve(item, ok, fail) {
    if (cache.play[item.id]) { ok(cache.play[item.id]); return; }
    var url = 'https://rutube.ru/api/play/options/' + item.id + '/?no_404=true&referer&pver=v2&format=json';
    getJSON(url, function (p) {
      if (p && p.detail && p.detail.type === 'blocking_rule') { fail('Видео недоступно в вашем регионе'); return; }
      var b = p && p.video_balancer, m3u8 = b && (b.m3u8 || b.default);
      if (!m3u8) { fail('Rutube не отдал ссылку на поток'); return; }
      cache.play[item.id] = m3u8;
      ok(m3u8);
    }, function () { fail('Не удалось связаться с Rutube'); });
  }

  // ---------- Качество (4K, 1080p, 720p...) ----------
  // Rutube отдаёт общий адаптивный поток; плеер Lampa сам не знает, какие качества в нём есть.
  // Поэтому читаем список вариантов из мастер-плейлиста и отдаём плееру готовый выбор.
  function getText(url, ok, fail) {
    var finished = false;
    function good(t) { if (!finished) { finished = true; ok(t); } }
    function bad() { if (!finished) { finished = true; fail(); } }
    function viaNative() {
      try {
        var net = new Lampa.Reguest();
        net.native(url, function (t) { good(typeof t === 'string' ? t : ''); }, bad, false, { dataType: 'text' });
      } catch (e) { bad(); }
    }
    try {
      fetch(url, { credentials: 'omit' }).then(function (r) { return r.text(); }).then(good).catch(viaNative);
    } catch (e) { viaNative(); }
  }

  function absUrl(u, base) {
    var url;
    if (/^https?:/i.test(u)) url = u;
    else {
      try { url = new URL(u, base).href; }
      catch (e) {
        var b = base.replace(/[?#].*$/, '');
        url = u.charAt(0) === '/' ? b.replace(/^(https?:\/\/[^\/]+).*$/, '$1') + u : b.replace(/[^\/]*$/, '') + u;
      }
    }
    // у некоторых CDN токен доступа лежит в запросе мастер-плейлиста
    var q = /\?(.*)$/.exec(base);
    if (q && url.indexOf('?') < 0) url += '?' + q[1];
    return url;
  }

  function heightLabel(w, h) {
    var x = Math.max(h, Math.round(w * 9 / 16)), ladder = [2160, 1440, 1080, 720, 480, 360, 240, 144], best = ladder[0], d = 1e9;
    ladder.forEach(function (v) { if (Math.abs(v - x) < d) { d = Math.abs(v - x); best = v; } });
    return best;
  }

  // список качеств от лучшего к худшему: [{h, label, url, bw}]
  function parseMaster(text, base) {
    var lines = String(text).split(/\r?\n/), by = {};
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].trim();
      if (l.indexOf('#EXT-X-STREAM-INF') !== 0) continue;
      var res = /RESOLUTION=(\d+)x(\d+)/i.exec(l), bw = /(?:^|[:,])BANDWIDTH=(\d+)/i.exec(l), uri = '';
      for (var j = i + 1; j < lines.length; j++) {
        var u = lines[j].trim();
        if (u && u.charAt(0) !== '#') { uri = u; break; }
      }
      if (!res || !uri) continue; // дорожки без картинки (только звук) пропускаем
      var h = heightLabel(parseInt(res[1], 10), parseInt(res[2], 10)), b = bw ? parseInt(bw[1], 10) : 0;
      if (!by[h] || b > by[h].bw) by[h] = { h: h, label: h >= 2160 ? '4K' : h + 'p', url: absUrl(uri, base), bw: b };
    }
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (x, y) { return y.h - x.h; });
  }

  function loadQualities(m3u8, cb) {
    if (cache.q && cache.q[m3u8]) { cb(cache.q[m3u8]); return; }
    getText(m3u8, function (t) {
      var list = parseMaster(t, m3u8);
      cache.q = cache.q || {};
      cache.q[m3u8] = list;
      cb(list);
    }, function () { cb([]); });
  }

  // выбор по настройке: max, 1080, 720; auto возвращает null (оставляем адаптивный поток)
  function pickQuality(list, mode) {
    if (!list.length || mode === 'auto') return null;
    if (mode === 'max' || mode === 'ask') return list[0];
    var target = parseInt(mode, 10) || 1080;
    for (var i = 0; i < list.length; i++) if (list[i].h <= target) return list[i];
    return list[list.length - 1];
  }

  // набор качеств для переключателя в плеере Lampa
  function qualityMap(list, master) {
    var q = {};
    list.forEach(function (x) { q[x.label] = x.url; });
    q['Авто'] = master;
    return q;
  }

  function askQuality(list, master, cb) {
    var items = list.map(function (x) {
      return { title: x.label, subtitle: x.bw ? (Math.round(x.bw / 100000) / 10) + ' Мбит/с' : '', pick: x };
    });
    items.push({ title: 'Авто (адаптивное)', subtitle: 'качество подстраивается под скорость', pick: { url: master } });
    Lampa.Select.show({
      title: 'Качество', items: items,
      onBack: function () { try { Lampa.Controller.toggle('content'); } catch (e) {} },
      onSelect: function (a) { cb(a.pick); }
    });
  }

  // после того как узнали реальное качество, показываем его на карточке (4K, 1080p...)
  function probeQuality(card, item) {
    resolve(item, function (m3u8) {
      loadQualities(m3u8, function (list) {
        if (!list.length) return;
        var lab = list[0].label, q = card.find('.rt-card__q');
        if (q.length) q.text(lab); else card.find('.rt-card__thumb').append('<div class="rt-card__q">' + lab + '</div>');
      });
    }, function () {});
  }

  // Перед запуском плеера полностью освобождаем превью и ждём. На ТВ (LG, Samsung) аппаратный
  // видеодекодер один: пока его держит ролик-превью, основное видео не получает весь экран.
  function launch(fn) {
    stopAllPreviews();
    setTimeout(fn, 700);
  }

  function playOne(item, title) {
    stopAllPreviews();
    Lampa.Noty.show('Открываем видео...');
    var name = title || item.title;
    resolve(item, function (m3u8) {
      loadQualities(m3u8, function (list) {
        function start(url, quality) {
          launch(function () {
            Lampa.Player.play({ url: url, title: name, quality: quality });
            Lampa.Player.playlist([{ url: url, title: name, quality: quality }]);
          });
        }
        if (!list.length) { start(m3u8); return; } // список качеств недоступен: адаптивный поток
        var mode = String(conf('rt_quality')), map = qualityMap(list, m3u8);
        if (mode === 'ask') { askQuality(list, m3u8, function (sel) { start(sel.url, map); }); return; }
        var sel = pickQuality(list, mode);
        start(sel ? sel.url : m3u8, map);
      });
    }, function (msg) { Lampa.Noty.show(msg); });
  }

  // ручной поиск по любой строке
  function findManual(q, cb) {
    gather([q], { tw: [words(q)], voice: String(conf('rt_voice')) }, 0, function (all, failed) { cb(all, failed); });
  }

  // ---------- Форматирование ----------
  function fmtDur(sec) {
    sec = Math.max(0, parseInt(sec, 10) || 0);
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h ? h + ':' + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s : m + ':' + (s < 10 ? '0' : '') + s;
  }
  function fmtViews(n) {
    n = parseInt(n, 10) || 0;
    return n >= 1000000 ? (n / 1000000).toFixed(1) + ' млн' : n >= 1000 ? Math.round(n / 1000) + ' тыс' : String(n);
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  // ---------- Превью ----------
  var preview = null;

  // полное освобождение видеоэлемента: без этого на ТВ декодер остаётся занятым
  function releaseVideo(v, hls) {
    try { v.pause(); } catch (e) {}
    try { if (hls) hls.destroy(); } catch (e) {}
    try { v.removeAttribute('src'); v.src = ''; v.load(); } catch (e) {}
    try { if (v.parentNode) v.parentNode.removeChild(v); } catch (e) {}
  }

  function stopAllPreviews() {
    if (!preview) return;
    var p = preview; preview = null;
    clearTimeout(p.timer);
    releaseVideo(p.v, p.hls);
    try { p.card.removeClass('previewing'); } catch (e) {}
  }

  // превью на карточке: с позиции rt_pos процентов, без звука, до 25 секунд
  function startPreview(card, item) {
    stopAllPreviews();
    if (!flag('rt_preview') || !item) return;
    var me = preview = { card: card, v: document.createElement('video') };
    resolve(item, function (m3u8) {
      if (preview !== me) return;
      var thumb = card.find('.rt-card__thumb')[0];
      if (!thumb) { stopAllPreviews(); return; }
      var v = me.v, seeked = false, pos = num('rt_pos') / 100;
      v.muted = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto';
      v.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .6s;';
      function seek() {
        if (seeked || !isFinite(v.duration) || v.duration < 30) return;
        seeked = true; v.currentTime = v.duration * pos;
      }
      v.addEventListener('loadedmetadata', seek);
      v.addEventListener('durationchange', seek);
      v.addEventListener('playing', function () { v.style.opacity = '1'; card.addClass('previewing'); });
      v.addEventListener('error', function () { if (preview === me) stopAllPreviews(); });
      thumb.appendChild(v);
      function go() { var pr = v.play(); if (pr && pr.catch) pr.catch(function () { if (preview === me) stopAllPreviews(); }); }
      var nativeHls = v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl');
      if (nativeHls) { v.src = m3u8; go(); }
      else if (window.Hls && window.Hls.isSupported && window.Hls.isSupported()) {
        me.hls = new window.Hls();
        me.hls.loadSource(m3u8);
        me.hls.attachMedia(v);
        me.hls.on(window.Hls.Events.MANIFEST_PARSED, go);
      } else { stopAllPreviews(); return; }
      me.timer = setTimeout(function () { if (preview === me) stopAllPreviews(); }, 25000);
    }, function () { if (preview === me) preview = null; });
  }

  // ---------- Стили (минимализм: без плашек и лишних рамок) ----------
  var styleEl = null;
  function ensureStyle() {
    if (styleEl) return;
    styleEl = document.createElement('style');
    styleEl.textContent = [
      '.rt{padding:0 1.5em 2em;}',
      '.rt-bar{margin:.4em 0 .6em;}',
      '.rt-chip{display:inline-block;padding:.4em 1em;margin:0 .5em .5em 0;border-radius:2em;border:1px solid rgba(255,255,255,.22);font-size:1.05em;opacity:.85;}',
      '.rt-chip.focus{background:#fff;color:#000;border-color:#fff;opacity:1;}',
      '.rt-hint{opacity:.45;font-size:.95em;margin:0 0 1.1em;min-height:1.2em;}',
      '.rt-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(20em,1fr));grid-gap:1.7em 1.4em;}',
      '.rt-card{transition:transform .18s;}',
      '.rt-card.focus{transform:scale(1.04);}',
      '.rt-card__thumb{position:relative;padding-top:56.25%;border-radius:.7em;background:#1c1c20;overflow:hidden;transition:box-shadow .18s;}',
      '.rt-card.focus .rt-card__thumb{box-shadow:0 0 0 .2em #fff;}',
      '.rt-card__thumb img{position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;}',
      '.rt-card__num{position:absolute;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;font-size:3em;opacity:.2;}',
      '.rt-card__ep,.rt-card__best,.rt-card__q,.rt-card__badge,.rt-card__prev{position:absolute;z-index:2;background:rgba(0,0,0,.72);border-radius:.4em;padding:.1em .5em;font-size:.85em;}',
      '.rt-card__ep{left:.4em;top:.4em;}',
      '.rt-card__best{left:.4em;top:.4em;background:rgba(60,170,100,.85);}',
      '.rt-card__q{right:.4em;top:.4em;}',
      '.rt-card__badge{right:.4em;bottom:.4em;}',
      '.rt-card__prev{left:.4em;bottom:.4em;display:none;}',
      '.rt-card.previewing .rt-card__prev{display:block;}',
      '.rt-card__title{margin-top:.6em;font-size:1.1em;line-height:1.25;max-height:2.5em;overflow:hidden;}',
      '.rt-card__meta{opacity:.5;font-size:.9em;margin-top:.25em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.rt-card--none .rt-card__thumb{background:transparent;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);}',
      '.rt-card--none .rt-card__title{opacity:.5;}',
      '.rt-card--warn .rt-card__meta{color:#e8a548;opacity:.9;}'
    ].join('');
    document.head.appendChild(styleEl);
  }

  // ---------- Карточка ----------
  function qualityOf(tags) {
    for (var i = 0; i < (tags || []).length; i++) if (/^(4K|1080p|720p|480p)$/.test(tags[i])) return tags[i];
    return '';
  }
  function metaOf(x) {
    var parts = [fmtViews(x.v.hits) + ' просм.'];
    (x.tags || []).forEach(function (t) { if (/озвучка|Субтитры|Оригинал/.test(t)) parts.push(t); });
    var author = x.v.author && x.v.author.name ? x.v.author.name : '';
    if (author) parts.push(author);
    return parts.join(' · ');
  }

  function makeCard(extraThumb) {
    return $('<div class="rt-card selector"><div class="rt-card__thumb">' + (extraThumb || '') +
      '<div class="rt-card__q"></div><div class="rt-card__badge"></div><div class="rt-card__prev">▶ превью</div></div>' +
      '<div class="rt-card__title"></div><div class="rt-card__meta"></div></div>');
  }

  // opts: title (своё название), best (метка «Лучшее»), warn (серия под вопросом)
  function setCardData(card, x, opts) {
    opts = opts || {};
    var v = x.v, thumb = card.find('.rt-card__thumb');
    thumb.find('.rt-card__num').remove();
    if (v.thumbnail_url && !thumb.find('img').length) {
      var img = document.createElement('img');
      img.src = v.thumbnail_url;
      thumb.append(img);
    }
    card.find('.rt-card__badge').text(fmtDur(v.duration));
    var q = qualityOf(x.tags);
    card.find('.rt-card__q').text(q);
    if (!q) card.find('.rt-card__q').remove();
    if (opts.best) thumb.append('<div class="rt-card__best">★ Лучшее</div>');
    card.find('.rt-card__title').text(opts.title || v.title || '');
    card.find('.rt-card__meta').text(opts.warn ? 'Возможно, не та серия · ' + metaOf(x) : metaOf(x));
    if (opts.warn) card.addClass('rt-card--warn');
  }

  // ---------- Компонент: страница с карточками ----------
  function RtView(object) {
    var scroll = new Lampa.Scroll({ mask: true, over: true, step: 250 });
    var html = $('<div class="rt"></div>');
    var bar = $('<div class="rt-bar"></div>');
    var hint = $('<div class="rt-hint"></div>');
    var grid = $('<div class="rt-grid"></div>');
    var st = object.state || {};
    var last = null, focusTimer = 0, prevTimer = 0, probeTimer = 0, dead = false, lastEp = 1, prefetchId = 0, playChip = null;
    var self = this;

    function back() { try { Lampa.Controller.toggle('content'); } catch (e) {} }

    function chip(text, fn) {
      var c = $('<div class="rt-chip selector"></div>');
      c.text(text);
      c.on('hover:enter', fn);
      bar.append(c);
      return c;
    }

    function bindCard(card, getItem, onEnter, onLong, onFocusExtra) {
      card.on('hover:focus', function () {
        last = card[0];
        try { scroll.update(card, true); } catch (e) {}
        stopAllPreviews();
        clearTimeout(focusTimer); clearTimeout(prevTimer); clearTimeout(probeTimer);
        probeTimer = setTimeout(function () {
          if (dead || last !== card[0]) return;
          var pi = getItem();
          if (pi) probeQuality(card, pi);
        }, 900);
        if (onFocusExtra) focusTimer = setTimeout(function () { if (!dead) onFocusExtra(); }, 500);
        prevTimer = setTimeout(function () {
          if (dead) return;
          var it = getItem();
          if (it) startPreview(card, it);
          else if (onFocusExtra) onFocusExtra(function () { var it2 = getItem(); if (it2 && last === card[0]) startPreview(card, it2); });
        }, num('rt_delay') * 1000);
      });
      card.on('hover:enter', function () {
        clearTimeout(focusTimer); clearTimeout(prevTimer); clearTimeout(probeTimer);
        stopAllPreviews();
        onEnter();
      });
      if (onLong) card.on('hover:long', function () { clearTimeout(prevTimer); stopAllPreviews(); onLong(); });
    }

    // ----- список: фильмы, результаты ручного поиска, пакеты серий -----
    function buildList(list, failed) {
      grid.empty();
      if (failed) { hint.text('Не удалось связаться с Rutube (возможно, ограничение браузера). Попробуйте «Поиск».'); return; }
      if (!list.length) { hint.text('Ничего не найдено. Попробуйте «Поиск» и введите название вручную.'); return; }
      hint.text('OK: смотреть · задержитесь на карточке: превью');
      list.slice(0, 36).forEach(function (x, i) {
        var card = makeCard('');
        setCardData(card, x, { best: st.mode === 'movie' && i === 0 });
        bindCard(card, function () { return x.v; }, function () { playOne(x.v); }, null, null);
        grid.append(card);
      });
    }

    // ----- сериал: сезон, серии, плейлист -----
    function seasonsOf() {
      var m = st.movie || {}, out = [];
      (m.seasons || []).forEach(function (s) { if (s.season_number > 0 && s.episode_count) out.push({ n: s.season_number, count: s.episode_count }); });
      if (!out.length) { for (var i = 1; i <= (m.number_of_seasons || 1); i++) out.push({ n: i, count: 12 }); }
      return out;
    }
    function curSeason() {
      var seasons = seasonsOf();
      return seasons.filter(function (s) { return s.n === st.season; })[0] || seasons[0];
    }

    function episodeOf(season, ep, cb) {
      findEpisode(st.movie, season, ep, function (all) { cb(all && all[0] && all[0].sc >= 4 ? all[0] : null, all); });
    }

    function fillEpisode(card, ep, x, all) {
      if (!x) {
        card.addClass('rt-card--none');
        card.find('.rt-card__meta').text('Не найдена · удерживайте OK, чтобы выбрать вручную');
        card.data_rt = { state: 'none', all: all };
        return;
      }
      card.data_rt = { state: 'ok', x: x, all: all };
      setCardData(card, x, { title: 'Серия ' + ep, warn: x.sc < 7 });
    }

    function buildEpisodes() {
      grid.empty();
      var cur = curSeason();
      st.season = cur.n;
      hint.text('Сезон ' + cur.n + ' · серий: ' + cur.count + ' · удерживайте OK на серии: другая озвучка');
      var cards = [];
      for (var e = 1; e <= cur.count; e++) (function (ep) {
        var card = makeCard('<div class="rt-card__num">' + ep + '</div><div class="rt-card__ep">' + ep + '</div>');
        card.find('.rt-card__title').text('Серия ' + ep);
        card.find('.rt-card__meta').text('Поиск...');
        card.data_rt = { state: 'idle' };
        function ensure(cb) {
          var d = card.data_rt;
          if (d.state === 'ok' || d.state === 'none') { if (cb) cb(); return; }
          if (d.state === 'loading') { d.wait = d.wait || []; if (cb) d.wait.push(cb); return; }
          d.state = 'loading'; d.wait = cb ? [cb] : [];
          var waiters = d.wait;
          episodeOf(cur.n, ep, function (best, all) {
            if (dead) return;
            fillEpisode(card, ep, best, all);
            waiters.forEach(function (f) { f(); });
          });
        }
        card.ensure = ensure;
        function epTitle() { return (st.movie.title || st.movie.name) + ' · серия ' + ep; }
        bindCard(card,
          function () { return card.data_rt.state === 'ok' ? card.data_rt.x.v : null; },
          function () {
            lastEp = ep; updatePlayChip();
            ensure(function () {
              var d = card.data_rt;
              if (d.state !== 'ok') { Lampa.Noty.show('Серия ' + ep + ' не найдена. Удерживайте OK, чтобы выбрать вручную'); return; }
              playOne(d.x.v, epTitle());
            });
          },
          function () { // долгое нажатие: другая озвучка или версия
            ensure(function () {
              var d = card.data_rt;
              if (!d.all || !d.all.length) { Lampa.Noty.show('Других вариантов нет'); return; }
              var items = d.all.slice(0, 10).map(function (y) {
                return { title: (y.v.title || '').slice(0, 70), subtitle: fmtDur(y.v.duration) + ' · ' + (y.tags.join(', ') || 'без пометок'), y: y };
              });
              Lampa.Select.show({
                title: 'Серия ' + ep + ': варианты', items: items, onBack: back,
                onSelect: function (a) { playOne(a.y.v, epTitle()); }
              });
            });
          },
          function (cb) { lastEp = ep; updatePlayChip(); ensure(cb); });
        grid.append(card);
        cards.push({ card: card, ensure: ensure });
      })(e);

      // фоновая подгрузка серий по очереди, чтобы быстро заполнить сезон
      var pid = ++prefetchId, i = 0;
      (function nextOne() {
        if (dead || pid !== prefetchId || i >= cards.length) return;
        cards[i++].ensure(function () { setTimeout(nextOne, 700); });
      })();
    }

    function updatePlayChip() { if (playChip) playChip.text('▶ Подряд с серии ' + lastEp); }

    // подряд: собираем найденные серии в плейлист и запускаем с выбранной
    function playSeason() {
      var cur = curSeason();
      var from = Math.min(Math.max(1, lastEp), cur.count), missing = [], idx = from, active = 0, total = cur.count - from + 1, done = 0, results = {};
      Lampa.Noty.show('Собираем серии...');
      stopAllPreviews();
      function finish() {
        var out = [];
        for (var e = from; e <= cur.count; e++) if (results[e]) out.push(results[e]); else missing.push(e);
        if (!out.length) { Lampa.Noty.show('Серии не найдены'); return; }
        if (missing.length) Lampa.Noty.show('Не найдены серии: ' + missing.join(', '));
        launch(function () { Lampa.Player.play(out[0]); Lampa.Player.playlist(out); });
      }
      function work() {
        while (active < 3 && idx <= cur.count) (function (ep) {
          idx++; active++;
          episodeOf(cur.n, ep, function (best) {
            if (best && best.sc >= 7) {
              resolve(best.v, function (m3u8) {
                loadQualities(m3u8, function (list) {
                  var sel = pickQuality(list, String(conf('rt_quality'))); // в плейлисте «спрашивать» работает как максимум
                  results[ep] = {
                    url: sel ? sel.url : m3u8,
                    quality: list.length ? qualityMap(list, m3u8) : undefined,
                    title: (st.movie.title || st.movie.name) + ' · серия ' + ep, season: cur.n, episode: ep
                  };
                  step();
                });
              }, step);
            } else step();
          });
        })(idx);
      }
      function step() { active--; done++; if (done >= total) finish(); else work(); }
      work();
    }

    function pickSeason() {
      var items = seasonsOf().map(function (s) { return { title: 'Сезон ' + s.n, subtitle: 'серий: ' + s.count, n: s.n, selected: s.n === st.season }; });
      Lampa.Select.show({
        title: 'Сезон', items: items, onBack: back,
        onSelect: function (a) { st.season = a.n; lastEp = 1; rebuildBar(); buildEpisodes(); back(); }
      });
    }

    function voiceLabel() {
      return ({ ru: 'Озвучка: русская', sub: 'Оригинал и субтитры', any: 'Озвучка: любая' })[String(conf('rt_voice'))] || 'Озвучка';
    }

    function pickVoice() {
      var items = [
        { title: 'Русская озвучка', v: 'ru' },
        { title: 'Оригинал и субтитры', v: 'sub' },
        { title: 'Любая', v: 'any' }
      ];
      items.forEach(function (i) { i.selected = String(conf('rt_voice')) === i.v; });
      Lampa.Select.show({
        title: 'Предпочитаемая озвучка', items: items, onBack: back,
        onSelect: function (a) {
          try { Lampa.Storage.set('rt_voice', a.v); } catch (e) {}
          cache.search = {};
          rebuildBar(); reload(); back();
        }
      });
    }

    function showPacks() {
      Lampa.Noty.show('Ищем сезон целиком...');
      findPacks(st.movie, st.season, function (list) {
        if (!list.length) { Lampa.Noty.show('Сезон целиком одним видео не найден'); return; }
        Lampa.Activity.push({ url: '', title: 'Rutube · сезон ' + st.season, component: 'rt_view', page: 1, state: { mode: 'list', movie: st.movie, items: list.slice(0, 40) } });
      });
    }

    function manualSearch() {
      try {
        Lampa.Input.edit({ title: 'Поиск в Rutube', value: '', free: true, nosave: true }, function (q) {
          q = String(q || '').trim();
          if (!q) { back(); return; }
          Lampa.Noty.show('Ищем: ' + q);
          findManual(q, function (list, failed) {
            if (failed) { Lampa.Noty.show('Не удалось связаться с Rutube'); return; }
            if (!list.length) { Lampa.Noty.show('Ничего не найдено'); return; }
            Lampa.Activity.push({ url: '', title: 'Rutube · ' + q, component: 'rt_view', page: 1, state: { mode: 'list', movie: st.movie, items: list.slice(0, 40) } });
          });
        });
      } catch (e) { Lampa.Noty.show('Ввод текста недоступен на этом устройстве'); }
    }

    function rebuildBar() {
      bar.empty(); playChip = null;
      if (st.mode === 'list') return;
      if (st.mode === 'series') {
        chip('Сезон ' + st.season, pickSeason);
        playChip = chip('▶ Подряд с серии ' + lastEp, playSeason);
      }
      chip(voiceLabel(), pickVoice);
      if (st.mode === 'series') chip('Сезон целиком', showPacks);
      if (Lampa.Input && Lampa.Input.edit) chip('Поиск', manualSearch);
    }

    function loadMovie(ready) {
      grid.empty();
      hint.text('Ищем в Rutube...');
      findMovie(st.movie, function (list, failed) {
        if (dead) return;
        buildList(list, failed);
        if (ready) ready();
      });
    }

    function reload() {
      if (st.mode === 'series') buildEpisodes();
      else if (st.mode === 'movie') loadMovie();
    }

    // ----- жизненный цикл компонента -----
    this.create = function () {
      ensureStyle();
      try { scroll.minus(); } catch (e) {}
      html.append(scroll.render());
      scroll.append(bar); scroll.append(hint); scroll.append(grid);
      try { this.activity.loader(true); } catch (e) {}
      function ready() { try { self.activity.loader(false); self.activity.toggle(); } catch (e) {} }
      if (st.mode === 'series') {
        st.season = st.season || (seasonsOf()[0] || { n: 1 }).n;
        rebuildBar(); buildEpisodes(); ready();
      } else if (st.mode === 'list') {
        rebuildBar(); buildList(st.items || [], false); ready();
      } else {
        rebuildBar(); loadMovie(ready);
      }
      return this.render();
    };

    this.start = function () {
      try { if (Lampa.Activity.active().activity !== this.activity) return; } catch (e) {}
      Lampa.Controller.add('content', {
        toggle: function () {
          Lampa.Controller.collectionSet(scroll.render());
          Lampa.Controller.collectionFocus(last || false, scroll.render());
        },
        left: function () { if (Navigator.canmove('left')) Navigator.move('left'); else Lampa.Controller.toggle('menu'); },
        right: function () { Navigator.move('right'); },
        up: function () { if (Navigator.canmove('up')) Navigator.move('up'); else Lampa.Controller.toggle('head'); },
        down: function () { if (Navigator.canmove('down')) Navigator.move('down'); },
        back: function () { Lampa.Activity.backward(); }
      });
      Lampa.Controller.toggle('content');
    };
    this.pause = function () { stopAllPreviews(); };
    this.stop = function () { stopAllPreviews(); };
    this.render = function () { return html; };
    this.destroy = function () {
      dead = true; prefetchId++;
      clearTimeout(focusTimer); clearTimeout(prevTimer); clearTimeout(probeTimer);
      stopAllPreviews();
      try { scroll.destroy(); } catch (e) {}
      html.remove();
    };
  }

  // ---------- Запуск со страницы фильма ----------
  function open(movie) {
    var series = !!(movie.name || movie.number_of_seasons);
    try {
      Lampa.Activity.push({
        url: '', title: 'Rutube · ' + (movie.title || movie.name), component: 'rt_view', page: 1,
        state: { mode: series ? 'series' : 'movie', movie: movie, season: 1 }
      });
    } catch (e) { Lampa.Noty.show('Не удалось открыть страницу Rutube'); }
  }

  var ICON = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">' +
    '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z" fill="currentColor"/></svg>';

  function addButton(e) {
    try {
      var render = e.object.activity.render();
      if (render.find('.view--rutube').length) return;
      var btn = $('<div class="full-start__button selector view--rutube">' + ICON + '<span>Rutube</span></div>');
      btn.on('hover:enter', function () { open(e.data.movie); });
      var after = render.find('.view--torrent');
      if (after.length) after.after(btn);
      else render.find('.full-start-new__buttons, .full-start__buttons').first().append(btn);
    } catch (err) {}
  }

  function addSettings() {
    if (!Lampa.SettingsApi) return;
    Lampa.SettingsApi.addComponent({ component: 'rutube_movies', name: 'Rutube', icon: ICON });
    function p(name, type, values, title, descr) {
      var param = { name: name, type: type, default: DEF[name] };
      if (values) param.values = values;
      Lampa.SettingsApi.addParam({ component: 'rutube_movies', param: param, field: { name: title, description: descr || '' } });
    }
    p('rt_minlen', 'select', { '0': 'Любая', '20': 'От 20 минут', '40': 'От 40 минут', '70': 'От 70 минут' }, 'Минимальная длительность фильма', 'Чтобы в поиске не было трейлеров и коротких роликов');
    p('rt_voice', 'select', { ru: 'Русская озвучка', sub: 'Оригинал и субтитры', any: 'Любая' }, 'Предпочитаемая озвучка', 'Такие ролики будут выше в списке');
    p('rt_quality', 'select', { max: 'Максимальное (4K, если есть)', '1080': 'До 1080p', '720': 'До 720p', auto: 'Авто (адаптивное)', ask: 'Спрашивать каждый раз' }, 'Качество видео', 'В плеере качество можно переключить в любой момент');
    p('rt_preview', 'trigger', null, 'Превью на карточке', 'Через несколько секунд на карточке идёт ролик без звука. Если видео открывается не на весь экран, выключите');
    p('rt_delay', 'select', { '3': '3 секунды', '5': '5 секунд', '8': '8 секунд' }, 'Через сколько секунд превью');
    p('rt_pos', 'select', { '15': 'С 15% ролика', '25': 'С 25% ролика', '40': 'С 40% ролика' }, 'С какого места превью');
  }

  function start() {
    try { Lampa.Component.add('rt_view', RtView); } catch (e) {}
    addSettings();
    Lampa.Listener.follow('full', function (e) { if (e.type === 'complite') addButton(e); });
  }

  if (window.appready) start();
  else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
