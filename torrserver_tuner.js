/*
 * TorrServer без лагов для Lampa
 *  - применяет к вашему TorrServer готовый профиль (кэш, предзагрузка, соединения)
 *  - запоминает прежние значения и умеет вернуть их обратно
 *  - профили для плагина EasyTorrent: «без лагов (1080p)» и «максимум качества (4K)»
 * Настройки: Настройки -> TorrServer без лагов
 * Работает с TorrServer, адрес которого указан в настройках Lampa (Торренты).
 * Публичные чужие серверы менять не получится.
 */
(function () {
  'use strict';
  if (window.ts_tuner_ready) return;
  window.ts_tuner_ready = true;

  var MB = 1024 * 1024;

  var PROFILES = {
    weak: {
      title: 'Слабое устройство',
      descr: 'ТВ-бокс или телевизор с 1–2 ГБ памяти',
      set: { CacheSize: 128 * MB, ReaderReadAHead: 90, PreloadCache: 20, ConnectionsLimit: 25, RetrackersMode: 1 }
    },
    normal: {
      title: 'Обычный',
      descr: 'ТВ-бокс или мини-ПК, 2–4 ГБ памяти',
      set: { CacheSize: 256 * MB, ReaderReadAHead: 95, PreloadCache: 40, ConnectionsLimit: 40, RetrackersMode: 1 }
    },
    strong: {
      title: 'Мощный',
      descr: 'ПК или NAS, от 8 ГБ памяти, 4K',
      set: { CacheSize: 1024 * MB, ReaderReadAHead: 95, PreloadCache: 60, ConnectionsLimit: 60, RetrackersMode: 1 }
    }
  };

  var NAMES = {
    CacheSize: 'Кэш', ReaderReadAHead: 'Упреждающее чтение', PreloadCache: 'Предзагрузка',
    ConnectionsLimit: 'Соединений', RetrackersMode: 'Ретрекеры'
  };

  function fmt(k, v) {
    if (k === 'CacheSize') return Math.round(v / MB) + ' МБ';
    if (k === 'ReaderReadAHead' || k === 'PreloadCache') return v + '%';
    if (k === 'RetrackersMode') return ({ 0: 'выкл', 1: 'добавлять', 2: 'удалять', 3: 'заменять' })[v] || String(v);
    return String(v);
  }

  // ---------- Связь с TorrServer ----------
  function base() {
    var one = Lampa.Storage.get('torrserver_url', ''), two = Lampa.Storage.get('torrserver_url_two', '');
    var use = Lampa.Storage.get('torrserver_use_link', 'one');
    var u = String((use === 'two' && two ? two : (one || two)) || '').trim();
    if (!u) return '';
    if (!/^https?:\/\//i.test(u)) u = 'http://' + u;
    return u.replace(/\/+$/, '');
  }

  function headers() {
    var h = { 'Content-Type': 'application/json' };
    try {
      var on = Lampa.Storage.get('torrserver_auth', '');
      if (on === true || on === 'true') {
        var l = Lampa.Storage.get('torrserver_login', ''), p = Lampa.Storage.get('torrserver_password', '');
        h.Authorization = 'Basic ' + btoa(unescape(encodeURIComponent(l + ':' + p)));
      }
    } catch (e) {}
    return h;
  }

  function call(body, ok, fail) {
    var b = base();
    if (!b) { fail('Адрес TorrServer не указан в настройках Lampa'); return; }
    fetch(b + '/settings', { method: 'POST', headers: headers(), body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { var d = null; try { d = JSON.parse(t); } catch (e) {} ok(d); })
      .catch(function (e) {
        fail('TorrServer не ответил (' + ((e && e.message) || 'ошибка') + '). Если Lampa открыта по https, а TorrServer по http, браузер блокирует запрос.');
      });
  }

  function getSettings(ok, fail) {
    call({ action: 'get' }, function (d) {
      if (d && typeof d === 'object') ok(d); else fail('Неожиданный ответ TorrServer');
    }, fail);
  }
  function setSettings(obj, ok, fail) { call({ action: 'set', sets: obj }, function () { ok(); }, fail); }

  function back() { try { Lampa.Controller.toggle('settings_component'); } catch (e) {} }
  function noty(m) { Lampa.Noty.show(m); }

  // ---------- Действия ----------
  function showCurrent() {
    getSettings(function (cur) {
      var items = Object.keys(NAMES).filter(function (k) { return k in cur; }).map(function (k) {
        return { title: NAMES[k], subtitle: fmt(k, cur[k]), noselect: true };
      });
      if (!items.length) { noty('Не нашёл нужных параметров в этой версии TorrServer'); return; }
      Lampa.Select.show({ title: 'Текущие настройки TorrServer', items: items, onBack: back });
    }, noty);
  }

  function applyProfile(key) {
    var prof = PROFILES[key];
    getSettings(function (cur) {
      var changes = [], updates = {}, old = {};
      Object.keys(prof.set).forEach(function (k) {
        if (!(k in cur)) return; // параметры, которых нет в этой версии, не трогаем
        if (cur[k] !== prof.set[k]) { changes.push(k); updates[k] = prof.set[k]; old[k] = cur[k]; }
      });
      if (!changes.length) { noty('Уже настроено так, как в этом профиле'); return; }
      var items = changes.map(function (k) {
        return { title: NAMES[k], subtitle: fmt(k, old[k]) + '  →  ' + fmt(k, updates[k]), noselect: true };
      });
      items.push({ title: 'Применить', ok: true });
      items.push({ title: 'Отмена', cancel: true });
      Lampa.Select.show({
        title: prof.title, items: items, onBack: back,
        onSelect: function (a) {
          if (!a.ok) { back(); return; }
          try { Lampa.Storage.set('ts_tuner_backup', JSON.stringify(old)); } catch (e) {}
          var next = {};
          Object.keys(cur).forEach(function (k) { next[k] = cur[k]; });
          Object.keys(updates).forEach(function (k) { next[k] = updates[k]; });
          setSettings(next, function () {
            noty('Готово. Запустите торрент заново, чтобы настройки вступили в силу');
            back();
          }, noty);
        }
      });
    }, noty);
  }

  function pickProfile() {
    var items = Object.keys(PROFILES).map(function (k) {
      return { title: PROFILES[k].title, subtitle: PROFILES[k].descr, key: k };
    });
    Lampa.Select.show({ title: 'Профиль TorrServer', items: items, onBack: back, onSelect: function (a) { applyProfile(a.key); } });
  }

  function restore() {
    var raw = Lampa.Storage.get('ts_tuner_backup', '');
    var old = null;
    try { old = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) {}
    if (!old || !Object.keys(old).length) { noty('Сохранённых прежних настроек нет'); return; }
    getSettings(function (cur) {
      var next = {};
      Object.keys(cur).forEach(function (k) { next[k] = cur[k]; });
      Object.keys(old).forEach(function (k) { next[k] = old[k]; });
      setSettings(next, function () { noty('Прежние настройки возвращены'); back(); }, noty);
    }, noty);
  }

  // ---------- Профили для EasyTorrent ----------
  // формат из плагина EasyTorrent (версия конфига 2.0)
  var VOICES = ['Дубляж RU', 'MVO HDRezka', 'MVO LostFilm', 'MVO Кубик в Кубе', 'MVO NewStudio', 'Original'];
  var ET_NOLAG = {
    version: '2.0',
    device: { type: 'tv_fhd', supported_hdr: ['hdr10'], supported_audio: ['stereo', 'surround_51'] },
    network: { speed: 'normal', stability: 'stable' },
    parameter_priority: ['audio_track', 'availability', 'resolution', 'bitrate', 'hdr', 'audio_quality'],
    audio_track_priority: VOICES,
    preferences: { min_seeds: 5, recommendation_count: 3 },
    scoring_rules: {
      weights: { audio_track: 100, resolution: 85, availability: 80, bitrate: 60, hdr: 10, audio_quality: 25 },
      resolution: { '480': -60, '720': -10, '1080': 45, '1440': 10, '2160': -15 },
      hdr: { dolby_vision: 0, hdr10plus: 0, hdr10: 0, sdr: 0 },
      bitrate_bonus: {
        thresholds: [{ min: 0, max: 5, bonus: -10 }, { min: 5, max: 20, bonus: 25 }, { min: 20, max: 35, bonus: 5 }, { min: 35, max: 60, bonus: -25 }, { min: 60, max: 999, bonus: -45 }],
        weight: 0.6
      },
      availability: { weight: 0.8, min_seeds: 5 },
      audio_quality: { weight: 0.25 },
      audio_track: { weight: 1 }
    }
  };
  var ET_QUALITY = {
    version: '2.0',
    device: { type: 'tv_4k', supported_hdr: ['hdr10', 'hdr10plus'], supported_audio: ['stereo', 'surround_51'] },
    network: { speed: 'very_fast', stability: 'stable' },
    parameter_priority: ['audio_track', 'resolution', 'availability', 'bitrate', 'hdr', 'audio_quality'],
    audio_track_priority: VOICES,
    preferences: { min_seeds: 3, recommendation_count: 3 },
    scoring_rules: {
      weights: { audio_track: 100, resolution: 85, availability: 70, bitrate: 55, hdr: 40, audio_quality: 25 },
      resolution: { '480': -60, '720': -30, '1080': 17, '1440': 42.5, '2160': 85 },
      hdr: { dolby_vision: 24, hdr10plus: 40, hdr10: 40, sdr: -14 },
      bitrate_bonus: {
        thresholds: [{ min: 0, max: 15, bonus: 0 }, { min: 15, max: 30, bonus: 15 }, { min: 30, max: 60, bonus: 30 }, { min: 60, max: 999, bonus: 35 }],
        weight: 0.55
      },
      availability: { weight: 0.7, min_seeds: 2 },
      audio_quality: { weight: 0.25 },
      audio_track: { weight: 1 }
    }
  };

  function setEasyTorrent(cfg, label) {
    var c = JSON.parse(JSON.stringify(cfg));
    c.generated = new Date().toISOString();
    Lampa.Storage.set('easytorrent_config_json', JSON.stringify(c));
    noty(label + '. Перезапустите Lampa. Плагин EasyTorrent должен быть установлен');
  }

  // ---------- Настройки ----------
  var ICON = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">' +
    '<path d="M4 17l6-6 4 4 6-8"/><path d="M4 21h16"/></svg>';

  function addSettings() {
    if (!Lampa.SettingsApi) return;
    Lampa.SettingsApi.addComponent({ component: 'ts_tuner', name: 'TorrServer без лагов', icon: ICON });
    function row(name, descr, fn) {
      Lampa.SettingsApi.addParam({
        component: 'ts_tuner',
        param: { name: 'ts_tuner_' + name, type: 'static' },
        field: { name: name, description: descr },
        onRender: function (item) { item.on('hover:enter', fn); }
      });
    }
    function title(t) { Lampa.SettingsApi.addParam({ component: 'ts_tuner', param: { type: 'title' }, field: { name: t } }); }
    title('Ваш TorrServer');
    row('Показать текущие настройки', 'Кэш, предзагрузка, число соединений', showCurrent);
    row('Настроить без лагов', 'Выберите профиль по мощности устройства, перед применением покажу, что изменится', pickProfile);
    row('Вернуть прежние настройки', 'Откатывает то, что изменил этот плагин', restore);
    title('EasyTorrent');
    row('Профиль: без лагов (1080p)', 'Рекомендует 1080p с умеренным битрейтом и большим числом сидов', function () { setEasyTorrent(ET_NOLAG, 'Профиль «без лагов» записан'); });
    row('Профиль: максимум качества (4K)', 'Рекомендует 4K и HDR, нужен быстрый интернет и мощный ТВ', function () { setEasyTorrent(ET_QUALITY, 'Профиль «максимум качества» записан'); });
  }

  function start() { addSettings(); }

  if (window.appready) start();
  else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
