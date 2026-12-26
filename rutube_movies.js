/*
 * Rutube для Lampa: поиск фильма в Rutube и просмотр, без аккаунта и токена
 * Кнопка «Rutube» появляется на карточке фильма или сериала.
 * Первая версия: сеть Rutube из этого кода не проверялась, см. описание в ответе.
 */
(function () {
  'use strict';
  if (window.rutube_movies_ready) return;
  window.rutube_movies_ready = true;

  function conf(k, d) { try { return Lampa.Storage.get(k, d); } catch (e) { return d; } }
  function flag(k, d) { var v = conf(k, d); return v === true || v === 'true'; }

  // ---------- Запросы ----------
  // Сначала обычный fetch, при ошибке (например, CORS) запрос через встроенный сетевой модуль Lampa
  function getJSON(url, ok, fail) {
    function viaNative() {
      try {
        var net = new Lampa.Reguest();
        net.native(url, function (t) {
          try { ok(typeof t === 'string' ? JSON.parse(t) : t); } catch (e) { fail(); }
        }, function () { fail(); }, false, { dataType: 'text' });
      } catch (e) { fail(); }
    }
    try {
      fetch(url, { credentials: 'omit' })
        .then(function (r) { return r.json(); })
        .then(ok)
        .catch(viaNative);
    } catch (e) { viaNative(); }
  }

  // ---------- Поиск ----------
  function fmtDur(sec) {
    sec = Math.max(0, parseInt(sec, 10) || 0);
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    return h ? h + ' ч ' + (m < 10 ? '0' : '') + m + ' мин' : m + ' мин';
  }
  function fmtViews(n) {
    n = parseInt(n, 10) || 0;
    return n >= 1000000 ? (n / 1000000).toFixed(1) + ' млн' : n >= 1000 ? Math.round(n / 1000) + ' тыс' : String(n);
  }

  function search(movie, done, fail) {
    var year = String(movie.release_date || movie.first_air_date || '').slice(0, 4);
    var title = movie.title || movie.name || '';
    var orig = movie.original_title || movie.original_name || '';
    var min = parseInt(conf('rt_minlen', '40'), 10) || 0;
    var queries = [(title + ' ' + year).trim()];
    if (orig && orig !== title) queries.push((orig + ' ' + year).trim());

    var results = [], seen = {}, pending = queries.length, failed = 0;
    function finish() {
      if (--pending > 0) return;
      if (!results.length && failed === queries.length) fail(); else done(results);
    }
    queries.forEach(function (q) {
      var url = 'https://rutube.ru/api/search/video/?query=' + encodeURIComponent(q) + '&page=1&format=json';
      getJSON(url, function (r) {
        ((r && r.results) || []).forEach(function (v) {
          if (!v || !v.id || seen[v.id]) return;
          if (v.is_hidden || v.is_adult || v.is_livestream) return;
          if (min && (parseInt(v.duration, 10) || 0) < min * 60) return;
          seen[v.id] = 1;
          results.push(v);
        });
        finish();
      }, function () { failed++; finish(); });
    });
  }

  // ---------- Получение потока ----------
  function resolve(item, ok, fail) {
    var url = 'https://rutube.ru/api/play/options/' + item.id + '/?no_404=true&referer&pver=v2&format=json';
    getJSON(url, function (p) {
      if (p && p.detail && p.detail.type === 'blocking_rule') { fail('Видео недоступно в вашем регионе'); return; }
      var b = p && p.video_balancer;
      var m3u8 = b && (b.m3u8 || b.default);
      if (!m3u8) { fail('Rutube не отдал ссылку на поток'); return; }
      ok(m3u8);
    }, function () { fail('Не удалось связаться с Rutube'); });
  }

  function play(item) {
    Lampa.Noty.show('Открываем видео...');
    resolve(item, function (m3u8) {
      Lampa.Player.play({ url: m3u8, title: item.title });
      Lampa.Player.playlist([{ url: m3u8, title: item.title }]);
    }, function (msg) { Lampa.Noty.show(msg); });
  }

  // ---------- Интерфейс ----------
  function back() { try { Lampa.Controller.toggle('content'); } catch (e) {} }

  function openResults(movie, list) {
    if (!list.length) { Lampa.Noty.show('В Rutube ничего не найдено. Попробуйте уменьшить минимальную длительность'); return; }
    var items = list.map(function (v) {
      var t = String(v.title || 'Без названия');
      var author = v.author && v.author.name ? v.author.name : '';
      return {
        title: t.length > 70 ? t.slice(0, 67) + '...' : t,
        subtitle: fmtDur(v.duration) + ' · ' + fmtViews(v.hits) + ' просм.' + (author ? ' · ' + author : ''),
        video: v
      };
    });
    Lampa.Select.show({
      title: 'Rutube · ' + (movie.title || movie.name),
      items: items,
      onBack: back,
      onSelect: function (a) { play(a.video); }
    });
  }

  function open(movie) {
    Lampa.Noty.show('Ищем в Rutube...');
    search(movie, function (list) { openResults(movie, list); },
      function () { Lampa.Noty.show('Не удалось связаться с Rutube (возможно, ограничение браузера)'); });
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
    Lampa.SettingsApi.addParam({
      component: 'rutube_movies',
      param: { name: 'rt_minlen', type: 'select', values: { '0': 'Любая', '20': 'От 20 минут', '40': 'От 40 минут', '70': 'От 70 минут' }, default: '40' },
      field: { name: 'Минимальная длительность', description: 'Чтобы в поиске не было коротких роликов и трейлеров' }
    });
  }

  function start() {
    addSettings();
    Lampa.Listener.follow('full', function (e) { if (e.type === 'complite') addButton(e); });
  }

  if (window.appready) start();
  else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
