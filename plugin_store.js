/*
 * Магазин плагинов для Lampa
 * Каталог собран с https://lampaguide.com/plugins (только рабочие, статус на 12.12.2026)
 * Установка: Настройки -> Расширения -> Добавить плагин -> URL этого файла
 */
(function () {
  'use strict';
  if (window.plugin_store_ready) return;
  window.plugin_store_ready = true;

  // Сюда можно вписать URL JSON-файла с доп. плагинами (например, из Lampa Uncensored).
  // Формат: [{"cat":"online","name":"...","url":"...","desc":"..."}]
  var EXTRA_JSON = '';

  var CATS = {
    important: '🌟 Важные (TMDB Proxy)',
    online: '🎬 Онлайн-просмотр',
    torrent: '🌐 Торренты',
    tv: '📺 IPTV и ТВ',
    interface: '🎨 Интерфейс',
    tools: '🛠️ Инструменты и управление',
    integration: '🔌 Интеграции',
    media: '🗄️ Медиасерверы',
    anime: '🎌 Аниме',
    radio: '📻 Радио',
    stores: '🏪 Другие магазины'
  };

  // [категория, название, url, описание]
  var RAW = [
    ['important', 'TMDB Proxy', 'https://plugin.rootu.top/tmdb.js', 'Постеры и метаданные через прокси'],
    ['important', 'Торренты (torr.to)', 'http://torr.to', 'Открывает скрытые разделы торрентов'],

    ['online', 'Cinema', 'https://bylampa.github.io/cinema.js', 'Онлайн-просмотр от bylampa'],
    ['online', "MODS's", 'http://lampa.stream/modss', 'Балансеры и источники'],
    ['online', 'Онлайн МОД', 'https://nb557.github.io/plugins/online_mod.js', 'Много балансеров'],
    ['online', 'Showy', 'http://showy.online/m.js', 'Источник с современным интерфейсом'],
    ['online', 'Stream 2', 'http://llpp.in/v/vod.js', 'Альтернативный источник'],
    ['online', 'NB557 Free', 'https://nb557.github.io/plugins/free.js', 'Бесплатные онлайн-источники'],
    ['online', 'NMPRS', 'https://num.jac-red.ru/plugin/nmprs.js', 'Источник с 4K'],
    ['online', 'Smotret24', 'http://smotret24.ru/online.js', 'Онлайн-просмотр в Full HD'],
    ['online', 'Synology NAS', 'https://and7ey.github.io/lampa/synology_nas.js', 'Видео с вашего Synology NAS'],

    ['torrent', 'Free TorrServer', 'https://bylampa.github.io/freetorr.js', 'Публичные TorrServer'],
    ['torrent', 'Jackett', 'https://bylampa.github.io/jackett.js', 'Подключение Jackett'],
    ['torrent', 'PubTorr', 'https://lampame.github.io/main/pubtorr.js', 'Публичные парсеры'],
    ['torrent', 'Torrent Manager', 'https://lampame.github.io/main/td.js', 'qBittorrent, Transmission'],
    ['torrent', 'Torrents Search', 'https://github.freebie.tom.ru/torrents.js', 'Расширенный поиск торрентов'],
    ['torrent', 'TorrServer Etor', 'http://cub.red/plugin/etor', 'Настройки TorrServer в меню'],
    ['torrent', 'Tracks', 'http://cub.red/plugin/tracks', 'Названия дорожек и субтитров'],
    ['torrent', 'TS Preload', 'https://plugin.rootu.top/ts-preload.js', 'Индикатор предзагрузки'],
    ['torrent', 'TS Bridge', 'https://zgoly.github.io/lampa-plugins/ts-bridge.js', 'Обход блокировки запросов TorrServer'],
    ['torrent', 'WebOS/Tizen Torrents', 'https://bylampa.github.io/etor.js', 'Торренты на LG и Samsung'],
    ['torrent', 'Concert Search', 'https://lampame.github.io/main/cts.js', 'Поиск концертов в торрентах'],
    ['torrent', 'Infuse Saver', 'https://lampame.github.io/main/infuseSave.js', 'Ссылки TorrServer в Infuse'],

    ['tv', 'Cinema Archive / Cinema by Wolf', 'https://bywolf88.github.io/lampa-plugins/cinemabywolf.js', 'Архив каналов RU, UA, ENG'],
    ['tv', 'Diesel TV', 'https://andreyurl54.github.io/diesel5/diesel.js', 'ТВ-каналы'],
    ['tv', 'Hack TV', 'https://bylampa.github.io/tv.js', 'Бесплатные ТВ-каналы'],
    ['tv', 'IPTV Custom (M3U)', 'https://plugin.rootu.top/tv.js', 'Свой m3u-плейлист по URL'],
    ['tv', 'Kulik TV', 'http://cdn.kulik.uz/cors', 'Узбекские и региональные каналы'],

    ['interface', 'Categories', 'https://lampame.github.io/main/newcategory.js', 'Дополнительные категории'],
    ['interface', 'Collections', 'https://cub.red/plugin/collections', 'Подборки и коллекции'],
    ['interface', 'Golden Theme', 'https://bazzzilius.github.io/scripts/gold_theme.js', 'Золотая тема'],
    ['interface', 'Interface Enhancement', 'https://bylampa.github.io/interface.js', 'Улучшения интерфейса'],
    ['interface', 'Interface Mod', 'https://bywolf88.github.io/lampa-plugins/interface_mod.js', 'Модификация интерфейса'],
    ['interface', 'Logo Instead Title', 'https://lampaplugins.github.io/store/logo.js', 'Логотипы вместо названий'],
    ['interface', 'New Interface', 'https://bywolf88.github.io/lampa-plugins/interface_mod_new.js', 'Новый дизайн'],
    ['interface', 'Source Enhancement', 'https://bylampa.github.io/source.js', 'Доп. источники постеров'],
    ['interface', 'Start Screen', 'https://bylampa.github.io/start.js', 'Стартовый экран'],
    ['interface', 'TV Buttons', 'https://apxubatop.github.io/lmpPlugs/tvbutton.js', 'Иконки в выборе источника'],
    ['interface', 'Настройка шапки', 'https://and7ey.github.io/lampa/head_filter.js', 'Скрыть элементы шапки'],
    ['interface', 'Скрыть AI', 'https://and7ey.github.io/lampa/hide_ai.js', 'Скрывает элементы ИИ'],
    ['interface', 'No Shots', 'https://and7ey.github.io/lampa/noshots.js', 'Убирает Shots'],
    ['interface', 'Цветной статус сериалов', 'https://levende.github.io/lampa-plugins/tv-status-color.js', 'Цвет статуса сериала'],
    ['interface', 'Alt Search', 'https://nb557.github.io/plugins/alt_search.js', 'Поиск через IMDb'],
    ['interface', 'Surs (Aviamovie)', 'https://aviamovie.github.io/surs.js', 'Подборки Aviamovie'],
    ['interface', 'Cardify', 'https://bylampa.github.io/cardify.js', 'Карточки в стиле Netflix'],
    ['interface', 'Color Vote', 'https://bylampa.github.io/color_vote.js', 'Цвет рейтинга'],
    ['interface', 'CUB Rating', 'https://plugin.rootu.top/cub-rating.js', 'Рейтинг CUB'],
    ['interface', 'Fix Size', 'https://nb557.github.io/plugins/fix_size.js', 'Увеличение элементов'],
    ['interface', 'In Quality', 'https://bylampa.github.io/in_quality.js', 'Раздел 4K и высокого качества'],
    ['interface', 'New Category', 'https://lampame.github.io/main/nc/nc.js', 'Настраиваемые категории'],
    ['interface', 'Podborki', 'https://lampaplugins.github.io/store/p.js', 'Подборки стримингов'],
    ['interface', 'Rate Lampa', 'https://bylampa.github.io/rate_lampa.js', 'Рейтинг сообщества'],
    ['interface', 'Rating (IMDb/КП)', 'https://nb557.github.io/plugins/rating.js', 'Рейтинги IMDb и Кинопоиск'],
    ['interface', 'Rus Movie', 'https://bylampa.github.io/rus_movie.js', 'Российский контент'],
    ['interface', 'Seasons and Episodes', 'https://bylampa.github.io/seas_and_eps.js', 'Сезон и серия на карточке'],
    ['interface', 'Themes', 'https://bylampa.github.io/themes.js', 'Цветовые темы'],
    ['interface', 'Trailers iTunes', 'https://plugin.rootu.top/trailers.js', 'Трейлеры iTunes'],
    ['interface', 'Maxsm Ratings', 'https://tvigl.github.io/plugins/maxsm_ratings.js', 'Стильные рейтинги'],
    ['interface', 'Rating OMDB', 'https://tvigl.github.io/plugins/rating_omdb.js', 'IMDb, Metacritic, Rotten Tomatoes'],
    ['interface', 'Rutube трейлеры', 'https://tvigl.github.io/plugins/rutube.js', 'Трейлеры Rutube'],
    ['interface', 'Surs Quality', 'https://tvigl.github.io/plugins/surs_quality.js', 'Качество на карточках'],
    ['interface', 'Top Bar', 'https://tvigl.github.io/plugins/top_bar.js', 'Верхняя панель'],
    ['interface', 'Редактор кнопок в карточке', 'https://bylampa.github.io/card_buttons_editor.js', 'Порядок и вид кнопок'],
    ['interface', 'Продолжить просмотр', 'https://bylampa.github.io/continue_all.js', 'Лента на главной'],
    ['interface', 'Фильтр контента', 'https://bylampa.github.io/filter_content.js', 'Фильтр карточек'],
    ['interface', 'Time2End', 'https://bylampa.github.io/time2end.js', 'Время окончания фильма'],

    ['tools', 'Управление онлайн', 'https://tvigl.github.io/plugins/source_sort.js', 'Сортировка онлайн-источников'],
    ['tools', 'Source Filter (tvigl)', 'https://tvigl.github.io/plugins/src-filter.js', 'Фильтр источников'],
    ['tools', 'Lampac фильтр источников', 'https://levende.github.io/lampa-plugins/lampac-src-filter.js', 'Фильтр источников Lampac'],
    ['tools', 'Очистка балансеров', 'https://levende.github.io/lampa-plugins/balancer-sanitizer.js', 'Убирает нерабочие балансеры'],
    ['tools', 'Select Weapon', 'https://nemiroff.github.io/lampa/select_weapon.js', 'Пульт, мышь или сенсор'],
    ['tools', 'Hotkeys', 'https://nnmdd.github.io/lampa_hotkeys/hotkeys.js', 'Кнопки пульта в плеере'],
    ['tools', 'Яндекс Пульт', 'https://and7ey.github.io/lampa/yandex_module_remote.js', 'Голосовое управление'],
    ['tools', 'Not Mobile', 'https://nb557.github.io/plugins/not_mobile.js', 'Отключить сенсорное управление'],
    ['tools', 'Want Menu', 'https://github.freebie.tom.ru/want.js', 'Старое меню закладок'],
    ['tools', 'Account Sync', 'https://bylampa.github.io/account.js', 'Синхронизация настроек'],
    ['tools', 'CUB Disable', 'https://bylampa.github.io/cub_off.js', 'Убрать баннеры CUB'],
    ['tools', 'Server Redirect', 'https://bylampa.github.io/redirect.js', 'Смена сервера приложения'],
    ['tools', 'Tricks', 'https://andreyurl54.github.io/diesel5/tricks.js', 'Мелкие улучшения'],
    ['tools', 'Anti DMCA', 'https://levende.github.io/lampa-plugins/anti-dmca.js', 'Обход DMCA-ограничений'],
    ['tools', 'Синхронизация закладок', 'https://levende.github.io/lampa-plugins/bookmarks-sync.js', 'Закладки из CUB'],
    ['tools', 'Пользовательские закладки', 'https://levende.github.io/lampa-plugins/custom-favs.js', 'Свои типы закладок'],
    ['tools', 'My Bookmarks', 'https://bylampa.github.io/my_bookmarks.js', 'Свои папки закладок'],
    ['tools', 'Фильтр истории', 'https://levende.github.io/lampa-plugins/history-filter.js', 'Управление историей'],
    ['tools', 'LNUM', 'https://levende.github.io/lampa-plugins/lnum.js', 'Нумерация и навигация'],
    ['tools', 'Профили', 'https://levende.github.io/lampa-plugins/profiles.js', 'Профили без CUB'],
    ['tools', 'Статистика', 'https://and7ey.github.io/lampa/stats.js', 'Статистика просмотров'],
    ['tools', 'Фильтр корзины', 'https://levende.github.io/lampa-plugins/trash-filter.js', 'Управление корзиной'],
    ['tools', 'Ads Blocker', 'https://xiaomishka.github.io/lampa/ads.js', 'Блокировка рекламы в плеере'],
    ['tools', 'Exit', 'https://tsynik.github.io/lampa/e.js', 'Кнопка выхода'],
    ['tools', 'WS Off', 'https://plugin.rootu.top/wsoff.js', 'Для старых Android'],
    ['tools', 'Reset Subtitles', 'https://nb557.github.io/plugins/reset_subs.js', 'Сброс субтитров (LG)'],
    ['tools', 'Speedtest', 'https://bylampa.github.io/speedtest.js', 'Замер скорости'],
    ['tools', 'Remove Anime', 'http://llpp.in/ur/noanime.js', 'Убрать раздел аниме'],
    ['tools', 'Remove Trailers', 'http://llpp.in/ur/notrailer.js', 'Убрать трейлеры'],
    ['tools', 'No Trailers (tvigl)', 'https://tvigl.github.io/plugins/notrailers.js', 'Убрать трейлеры с карточек'],
    ['tools', 'Случайный контент', 'https://levende.github.io/lampa-plugins/random-scheduled.js', 'Случайный контент по расписанию'],

    ['integration', 'Кинопоиск Оценки', 'https://and7ey.github.io/lampa/kinopoisk_rating.js', 'Оценки Кинопоиска'],
    ['integration', 'Кинопоиск', 'https://and7ey.github.io/lampa/kinopoisk.js', 'Списки Кинопоиска'],
    ['integration', 'TMDB Платформы', 'https://levende.github.io/lampa-plugins/tmdb-networks.js', 'Кнопки стриминговых платформ'],
    ['integration', 'TraktTV', 'https://lampame.github.io/main/trakttv.js', 'Синхронизация с Trakt'],
    ['integration', 'Movie Enhancer', 'https://lampame.github.io/main/lme.js', 'Доп. информация о фильмах'],

    ['media', 'Synology DLNA', 'https://and7ey.github.io/lampa/synology_dlna.js', 'DLNA Synology'],
    ['media', 'DLNA', 'http://cub.red/plugin/dlna', 'Просмотр по локальной сети'],

    ['anime', 'Anime', 'https://bylampa.github.io/anime.js', 'Категория аниме (TMDB)'],
    ['anime', 'Shikimori', 'https://lampame.github.io/main/Shikimori/Shikimori.js', 'Каталог аниме Shikimori'],

    ['radio', 'Radio Record', 'https://lampaplugins.github.io/store/record.js', 'Radio Record'],
    ['radio', 'SomaFM', 'https://tsynik.github.io/lampa/soma.js', 'SomaFM'],

    ['stores', 'ByLampa Store', 'https://bylampa.github.io/addon.js', 'Магазин ByLampa'],
    ['stores', 'K03Mad Store', 'https://k03mad.github.io/lampa/plugins/add-store.js', 'Магазин k03mad'],
    ['stores', 'LampaPlugins Store', 'https://lampaplugins.github.io/store/store.js', 'Расширенный каталог'],
    ['stores', 'SkazTV / Pirates Store', 'https://skaztv.online/store.js', 'Магазин SkazTV']
  ];

  var LIST = RAW.map(function (r) {
    return { cat: r[0], name: r[1], url: r[2], desc: r[3] };
  });

  function plugins() {
    var l = Lampa.Storage.get('plugins', '[]');
    return Array.isArray(l) ? l : [];
  }
  function isOn(url) {
    return plugins().some(function (p) { return p.url === url; });
  }
  function install(item) {
    var l = plugins();
    if (!isOn(item.url)) {
      l.push({ url: item.url, status: 1, name: item.name, author: 'store' });
      Lampa.Storage.set('plugins', l);
    }
    try { Lampa.Utils.putScriptAsync([item.url], function () {}); } catch (e) {}
    Lampa.Noty.show('Установлено: ' + item.name + '. Перезапустите Lampa');
  }
  function remove(item) {
    Lampa.Storage.set('plugins', plugins().filter(function (p) { return p.url !== item.url; }));
    Lampa.Noty.show('Удалено: ' + item.name + '. Перезапустите Lampa');
  }

  function back() {
    try { Lampa.Controller.toggle('content'); } catch (e) {}
  }

  function openCat(cat) {
    var items = LIST.filter(function (p) { return p.cat === cat; }).map(function (p) {
      return { title: (isOn(p.url) ? '✅ ' : '➕ ') + p.name, subtitle: p.desc, plugin: p };
    });
    Lampa.Select.show({
      title: CATS[cat],
      items: items,
      onBack: openMain,
      onSelect: function (a) {
        if (isOn(a.plugin.url)) remove(a.plugin); else install(a.plugin);
        openCat(cat);
      }
    });
  }

  function openMain() {
    var items = Object.keys(CATS).map(function (k) {
      var all = LIST.filter(function (p) { return p.cat === k; });
      if (!all.length) return null;
      var on = all.filter(function (p) { return isOn(p.url); }).length;
      return { title: CATS[k], subtitle: 'Установлено ' + on + ' из ' + all.length, cat: k };
    }).filter(Boolean);
    Lampa.Select.show({
      title: 'Магазин плагинов (' + LIST.length + ')',
      items: items,
      onBack: back,
      onSelect: function (a) { openCat(a.cat); }
    });
  }

  function loadExtra() {
    if (!EXTRA_JSON) return;
    try {
      fetch(EXTRA_JSON).then(function (r) { return r.json(); }).then(function (arr) {
        arr.forEach(function (p) {
          if (p && p.url && p.name && CATS[p.cat] && !LIST.some(function (x) { return x.url === p.url; })) {
            LIST.push({ cat: p.cat, name: p.name, url: p.url, desc: p.desc || '' });
          }
        });
      }).catch(function () {});
    } catch (e) {}
  }

  function addMenu() {
    if ($('.menu .plugin-store-btn').length) return;
    var btn = $('<li class="menu__item selector plugin-store-btn"><div class="menu__ico">' +
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
      '<path d="M3 9l1-5h16l1 5M3 9v11h18V9M3 9h18M9 14h6"/></svg></div>' +
      '<div class="menu__text">Магазин плагинов</div></li>');
    btn.on('hover:enter', openMain);
    $('.menu .menu__list').eq(0).append(btn);
  }

  function start() {
    loadExtra();
    addMenu();
    if (Lampa.SettingsApi) {
      Lampa.SettingsApi.addParam({
        component: 'more',
        param: { name: 'plugin_store_open', type: 'static' },
        field: { name: 'Магазин плагинов', description: 'Каталог рабочих плагинов' },
        onRender: function (item) {
          item.on('hover:enter', function () { openMain(); });
        }
      });
    }
  }

  if (window.appready) start();
  else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();
