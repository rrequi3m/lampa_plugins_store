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
    ['important', 'Торренты (torr.to)', 'http://torr.to', 'Делает видимыми настройки TorrServer'],

    ['online', 'Cinema', 'https://bylampa.github.io/cinema.js', 'Онлайн-просмотр от bylampa'],
    ['online', "MODS's", 'http://lampa.stream/modss', 'Балансеры и источники'],
    ['online', 'Онлайн МОД', 'https://nb557.github.io/plugins/online_mod.js', 'Много балансеров'],
    ['online', 'Showy', 'http://showy.online/m.js', 'Источник с современным интерфейсом'],
    ['online', 'Stream 2', 'http://llpp.in/v/vod.js', 'Альтернативный источник'],
    ['online', 'NB557 Free', 'https://nb557.github.io/plugins/free.js', 'Бесплатные онлайн-источники'],
    ['online', 'NMPRS', 'https://num.jac-red.ru/plugin/nmprs.js', 'Источник с 4K'],
    ['online', 'Smotret24', 'http://smotret24.ru/online.js', 'Онлайн-просмотр в Full HD'],
    ['online', 'Synology NAS', 'https://and7ey.github.io/lampa/synology_nas.js', 'Видео с вашего Synology NAS'],

    ['torrent', 'EasyTorrent', 'https://darkestclouds.github.io/plugins/easytorrent/easytorrent.min.js', 'Рекомендации торрентов: качество, озвучка, сиды, битрейт'],
    ['torrent', 'TorrServer без лагов', 'https://rrequi3m.github.io/lampa_plugins_store/torrserver_tuner.js', 'Профили настройки TorrServer и профиль EasyTorrent без лагов'],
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
    ['stores', 'SkazTV / Pirates Store', 'https://skaztv.online/store.js', 'Магазин SkazTV'],

    // --- Добавлено по скриншотам ---
    ['online', 'Rutube Фильмы', 'https://rrequi3m.github.io/lampa_plugins_store/rutube_movies.js', 'Rutube: карточки с превью, сериалы и аниме по сериям, сезон подряд. Без аккаунта'],
    ['online', 'Смотреть 4K', 'http://smotretk.com/online.js', 'Онлайн-просмотр 4K'],
    ['online', 'Showy WTCH (free)', 'http://wtch.ch/m', 'Showy, бесплатная версия'],
    ['online', 'Онлайн Filmix', 'https://bylampa.github.io/fx.js', 'Источник Filmix'],
    ['online', 'Онлайн BWA', 'http://bwa.ad/rc', 'Источник BWA'],
    ['online', 'Онлайн МОД (ByLampa)', 'https://bylampa.github.io/online_mod.js', 'Онлайн МОД, зеркало ByLampa'],
    ['online', 'Источник ByLAMPA', 'http://pl.bylampa.online/bylampa_source.js', 'Источник ByLampa'],
    ['online', 'Источник КП', 'https://bylampa.github.io/kp_source.js', 'Источник Кинопоиск'],
    ['online', 'Комментарии Rezka', 'https://bylampa.github.io/rezka_comments.js', 'Комментарии Rezka'],

    ['torrent', 'Torrents Style', 'https://bylampa.github.io/torrents_style.js', 'Стиль списка торрентов'],
    ['torrent', 'Tracks (ByLampa)', 'https://bylampa.github.io/tracks.js', 'Названия дорожек, версия ByLampa'],
    ['torrent', 'Remove TS', 'https://bylampa.github.io/remove_ts.js', 'Убрать элементы TS'],

    ['interface', 'Новый год: тема и снег', 'https://rrequi3m.github.io/lampa_plugins_store/new_year_theme.js', 'Новогодняя тема, гирлянда и настраиваемый снег'],
    ['interface', 'Nova Plus', 'https://bylampa.github.io/nova_plus.js', 'Nova Plus от ByLampa'],
    ['interface', 'Picker', 'https://mragasferon.github.io/lampa-picker/picker.js', 'Picker (выбор контента)'],
    ['interface', 'Лейбл сериала', 'https://bylampa.github.io/lable_serial.js', 'Метка на карточке сериала'],
    ['interface', 'Card Elems Center', 'https://bylampa.github.io/full_center.js', 'Элементы карточки по центру'],
    ['interface', 'Quality (ByLampa)', 'https://bylampa.github.io/quality.js', 'Качество на карточках'],
    ['interface', 'Источник рейтинга (rate_on_main)', 'https://bylampa.github.io/rate_on_main.js', 'Рейтинг на главной'],
    ['interface', 'Orig Title', 'https://bylampa.github.io/orig_title.js', 'Оригинальное название (ByLampa)'],
    ['interface', 'Анимированные реакции', 'https://bylampa.github.io/animated_reaction.js', 'Анимация реакций'],
    ['interface', 'Top ByLAMPA', 'https://bylampa.github.io/top.js', 'Топ от ByLampa'],
    ['interface', 'Статус на старой карточке', 'https://bylampa.github.io/old_card_status.js', 'Статус на старом виде карточки'],
    ['interface', 'Зарубежные подборки', 'https://bylampa.github.io/inter_movie.js', 'Подборки зарубежных фильмов'],
    ['interface', 'Лого вместо названия (ByLampa)', 'https://bylampa.github.io/logo_title.js', 'Логотип вместо названия'],
    ['interface', 'Трейлеры (ByLampa)', 'https://bylampa.github.io/trailers.js', 'Трейлеры на карточке'],
    ['interface', 'Trailer Off', 'https://bylampa.github.io/trailer_off.js', 'Отключить трейлеры'],
    ['interface', 'Трейлеры Rutube (rootu)', 'https://plugin.rootu.top/rutube.js', 'Трейлеры Rutube'],
    ['interface', 'Мультфильмы', 'https://bylampa.github.io/mult.js', 'Раздел мультфильмов'],
    ['interface', 'Снег', 'https://bylampa.github.io/snow.js', 'Падающий снег'],
    ['interface', 'Рейтинг КП и IMDB (ByLampa)', 'https://bylampa.github.io/rating.js', 'Рейтинги КП и IMDb'],
    ['interface', 'Погода (pl.bylampa)', 'http://pl.bylampa.online/weather.js', 'Виджет погоды'],

    ['tools', 'CUB Sync', 'https://bylampa.github.io/cub_sync.js', 'Синхронизация CUB'],
    ['tools', 'Перезагрузка приложения', 'https://bylampa.github.io/reload.js', 'Кнопка перезагрузки'],
    ['tools', 'Sort Main Menu', 'https://bylampa.github.io/sort_main_menu.js', 'Сортировка главного меню'],
    ['tools', 'Меню Выход', 'https://bylampa.github.io/backmenu.js', 'Выход через меню'],

    ['media', 'DLNA (ByLampa)', 'https://bylampa.github.io/dlna.js', 'DLNA, версия ByLampa'],

    ['important', 'TMDB Proxy (ByLampa)', 'https://bylampa.github.io/tmdb-proxy.js', 'TMDB Proxy, версия ByLampa']
  ];

  var LIST = [], seen = {};
  RAW.forEach(function (r) {
    if (seen[r[2]]) return; // убираем дубли по URL
    seen[r[2]] = 1;
    LIST.push({ cat: r[0], name: r[1], url: r[2], desc: r[3] });
  });
  var BYNAME = {};
  LIST.forEach(function (p) { BYNAME[p.name] = p; });

  // Рекомендованные: небольшой набор без конфликтов друг с другом
  var RECOMMENDED = [
    'TMDB Proxy', 'Торренты (torr.to)', 'Онлайн МОД', 'Cinema', 'Jackett',
    'Free TorrServer', 'Rating (IMDb/КП)', 'Продолжить просмотр', 'Hotkeys'
  ];

  // Правила совместимости. b = null: любые два плагина из a конфликтуют между собой.
  // Иначе конфликтуют плагины из a с плагинами из b.
  // Правила основаны на пересечении функций плагинов, в самой Lampa они не проверялись.
  var CONFLICTS = [
    { a: ['TMDB Proxy', 'TMDB Proxy (ByLampa)'], b: null, why: 'две версии TMDB Proxy' },
    { a: ['Онлайн МОД', 'Онлайн МОД (ByLampa)'], b: null, why: 'одинаковый плагин, дубль' },
    { a: ['Rating (IMDb/КП)', 'Рейтинг КП и IMDB (ByLampa)', 'Maxsm Ratings', 'Rating OMDB', 'Источник рейтинга (rate_on_main)'], b: null, why: 'рисуют рейтинг на одном месте карточки' },
    { a: ['In Quality', 'Surs Quality', 'Quality (ByLampa)'], b: null, why: 'оба показывают качество на карточке' },
    { a: ['Logo Instead Title', 'Лого вместо названия (ByLampa)'], b: null, why: 'оба заменяют название логотипом' },
    { a: ['Interface Mod', 'New Interface', 'Interface Enhancement', 'Cardify', 'Nova Plus'], b: null, why: 'оба перерисовывают интерфейс или карточку' },
    { a: ['Themes', 'Golden Theme'], b: null, why: 'оба меняют цветовую тему' },
    { a: ['Seasons and Episodes', 'Лейбл сериала', 'Статус на старой карточке', 'Цветной статус сериалов'], b: null, why: 'оба показывают статус сериала' },
    { a: ['Remove Trailers', 'No Trailers (tvigl)', 'Trailer Off'], b: null, why: 'дублируют друг друга' },
    { a: ['Remove Trailers', 'No Trailers (tvigl)', 'Trailer Off'], b: ['Trailers iTunes', 'Rutube трейлеры', 'Трейлеры (ByLampa)', 'Трейлеры Rutube (rootu)'], why: 'один убирает трейлеры, другой добавляет' },
    { a: ['Rutube трейлеры', 'Трейлеры Rutube (rootu)'], b: null, why: 'одинаковый плагин, дубль' },
    { a: ['Remove Anime'], b: ['Anime', 'Shikimori'], why: 'один убирает аниме, другой добавляет' },
    { a: ['Lampac фильтр источников', 'Source Filter (tvigl)'], b: null, why: 'оба фильтруют источники' },
    { a: ['Exit', 'Меню Выход'], b: null, why: 'оба добавляют выход в меню' },
    { a: ['Select Weapon', 'Not Mobile'], b: null, why: 'оба меняют тип управления' },
    { a: ['My Bookmarks', 'Пользовательские закладки'], b: null, why: 'оба меняют закладки' },
    { a: ['DLNA', 'DLNA (ByLampa)'], b: null, why: 'одинаковый плагин, дубль' },
    { a: ['Tracks', 'Tracks (ByLampa)'], b: null, why: 'одинаковый плагин, дубль' },
    { a: ['Torrent Manager', 'TorrServer Etor'], b: ['WebOS/Tizen Torrents'], why: 'дублируют настройки торрентов на ТВ' }
  ];

  function plugins() {
    var l = Lampa.Storage.get('plugins', '[]');
    return Array.isArray(l) ? l : [];
  }
  function norm(u) {
    return String(u || '').toLowerCase().replace(/^https?:\/\//, '').replace(/[?#].*$/, '').replace(/\/$/, '');
  }
  // Плагины, синхронизированные из аккаунта CUB (ключи хранилища зависят от версии Lampa)
  function cubList() {
    var out = [];
    function take(l) {
      if (!Array.isArray(l)) return;
      l.forEach(function (p) {
        var u = typeof p === 'string' ? p : (p && p.url);
        if (u) out.push({ url: u, name: p && p.name });
      });
    }
    ['account_plugins', 'cub_plugins', 'plugins_cub'].forEach(function (k) {
      try { take(Lampa.Storage.get(k, '[]')); } catch (e) {}
    });
    try { if (Lampa.Account && Array.isArray(Lampa.Account.plugins)) take(Lampa.Account.plugins); } catch (e) {}
    return out;
  }
  // Реально загруженные в приложение скрипты (ловит и плагины из CUB, и встроенные)
  function loadedList() {
    try {
      return [].slice.call(document.scripts).map(function (x) { return x.src; }).filter(Boolean);
    } catch (e) { return []; }
  }
  // 'local' (память Lampa) | 'cub' (аккаунт CUB) | 'loaded' (загружен, источник неизвестен) | null
  function sourceOf(url) {
    var n = norm(url);
    if (plugins().some(function (p) { return norm(p.url) === n; })) return 'local';
    if (cubList().some(function (p) { return norm(p.url) === n; })) return 'cub';
    if (loadedList().some(function (u) { return norm(u) === n; })) return 'loaded';
    return null;
  }
  function isOn(url) { return !!sourceOf(url); }
  function onByName(n) { return BYNAME[n] && isOn(BYNAME[n].url); }

  function conflictsFor(item) {
    var res = [];
    CONFLICTS.forEach(function (r) {
      var inA = r.a.indexOf(item.name) > -1;
      var inB = r.b ? r.b.indexOf(item.name) > -1 : false;
      var others = [];
      if (!r.b && inA) others = r.a;
      else if (inA) others = r.b;
      else if (inB) others = r.a;
      others.forEach(function (n) {
        if (n !== item.name && onByName(n)) res.push({ name: n, why: r.why });
      });
    });
    return res;
  }

  function allConflicts() {
    var out = [], used = {};
    CONFLICTS.forEach(function (r) {
      var pairs = [];
      if (!r.b) {
        for (var i = 0; i < r.a.length; i++) for (var j = i + 1; j < r.a.length; j++) pairs.push([r.a[i], r.a[j]]);
      } else {
        r.a.forEach(function (x) { r.b.forEach(function (y) { pairs.push([x, y]); }); });
      }
      pairs.forEach(function (p) {
        if (!onByName(p[0]) || !onByName(p[1])) return;
        var key = [p[0], p[1]].sort().join('|');
        if (used[key]) return;
        used[key] = 1;
        out.push({ a: p[0], b: p[1], why: r.why });
      });
    });
    return out;
  }

  function install(item, silent) {
    var l = plugins();
    if (sourceOf(item.url)) {
      if (!silent) Lampa.Noty.show(item.name + ' уже установлен');
      return;
    }
    if (!isOn(item.url)) {
      l.push({ url: item.url, status: 1, name: item.name, author: 'store' });
      Lampa.Storage.set('plugins', l);
    }
    try { Lampa.Utils.putScriptAsync([item.url], function () {}); } catch (e) {}
    if (!silent) Lampa.Noty.show('Установлено: ' + item.name + '. Перезапустите Lampa');
  }
  function remove(item) {
    var src = sourceOf(item.url);
    if (src && src !== 'local') {
      Lampa.Noty.show(src === 'cub'
        ? item.name + ' установлен через CUB: удалите его в аккаунте CUB'
        : item.name + ' загружен не из магазина: удалить можно в Настройки → Расширения');
      return;
    }
    Lampa.Storage.set('plugins', plugins().filter(function (p) { return p.url !== item.url; }));
    Lampa.Noty.show('Удалено: ' + item.name + '. Перезапустите Lampa');
  }

  function tryInstall(item, done) {
    var c = conflictsFor(item);
    if (!c.length) { install(item); done(); return; }
    Lampa.Select.show({
      title: 'Возможный конфликт',
      items: [
        { title: '⚠️ Конфликт с: ' + c.map(function (x) { return x.name; }).join(', '), subtitle: c[0].why, no: true },
        { title: 'Всё равно установить', ok: true },
        { title: 'Отмена', no: true }
      ],
      onBack: done,
      onSelect: function (a) {
        if (a.ok) install(item);
        done();
      }
    });
  }

  function back() {
    try { Lampa.Controller.toggle('content'); } catch (e) {}
  }

  // ---------- Интерфейс ----------
  var NOTES = {
    'Торренты (torr.to)': 'Для работы TorrServer нужен личный адрес вида torr.to/ваш_ключ из бота. Без него возможна ошибка доступа.',
    'Rutube Фильмы': 'Аккаунт не нужен. Не проверена на реальном Rutube. Если видео открывается не на весь экран, выключите превью: Настройки → Rutube. Часть видео может быть недоступна в вашем регионе.',
    'EasyTorrent': 'Пересортирует список торрентов по баллам. По умолчанию рассчитан на 4K-ТВ и быстрый интернет, для плавности поставьте профиль «без лагов» из плагина TorrServer без лагов. Окно настройки по QR-коду обращается к внешнему серверу автора.',
    'TorrServer без лагов': 'Меняет настройки вашего TorrServer через его API (прежние значения сохраняются). Чужие публичные серверы не поддерживаются. Не проверялся на реальном TorrServer.',
    'Jackett': 'Нужен адрес вашего парсера (Jackett/Prowlarr) в настройках Lampa.',
    'Free TorrServer': 'Публичные серверы нестабильны: могут пропадать и тормозить.',
    'Torrent Manager': 'Нужен свой qBittorrent или Transmission.',
    'Synology NAS': 'Нужен Synology NAS в вашей сети.',
    'Synology DLNA': 'Нужен Synology NAS в вашей сети.',
    'IPTV Custom (M3U)': 'Нужна ссылка на ваш m3u-плейлист.',
    'TraktTV': 'Нужен аккаунт Trakt.',
    'CUB Sync': 'Нужен аккаунт CUB.',
    'Account Sync': 'Нужен аккаунт CUB.',
    'TMDB Proxy': 'Помогает, если TMDB (постеры, описания) не грузится у провайдера.',
    'TMDB Proxy (ByLampa)': 'Помогает, если TMDB не грузится. Не ставьте вместе с другим TMDB Proxy.',
    'Яндекс Пульт': 'Нужно устройство с Яндекс Алисой.'
  };
  var PAYWALL = ["MODS's", 'Showy', 'Showy WTCH (free)', 'Онлайн BWA', 'Смотреть 4K', 'Smotret24', 'NMPRS', 'Stream 2'];
  var hinted = false;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function partnersOf(item) {
    var res = [];
    CONFLICTS.forEach(function (r) {
      var inA = r.a.indexOf(item.name) > -1;
      var inB = r.b ? r.b.indexOf(item.name) > -1 : false;
      var others = [];
      if (!r.b && inA) others = r.a;
      else if (inA) others = r.b;
      else if (inB) others = r.a;
      others.forEach(function (n) {
        if (n !== item.name && res.indexOf(n) < 0) res.push(n);
      });
    });
    return res;
  }

  function infoHtml(p) {
    var on = isOn(p.url);
    var rows = [
      ['Статус', ({ local: '✅ Установлен (память Lampa)', cub: '☁️ Установлен через CUB', loaded: '▶️ Загружен в приложении (источник неизвестен)' })[sourceOf(p.url)] || '➕ Не установлен'],
      ['Раздел', p.cat && CATS[p.cat] ? CATS[p.cat] : 'Не из каталога'],
      ['Описание', p.desc || '—'],
      ['Ссылка', p.url]
    ];
    if (NOTES[p.name]) rows.push(['Нужно', NOTES[p.name]]);
    if (PAYWALL.indexOf(p.name) > -1) rows.push(['Внимание', '💰 Источник может требовать подписку или ограничивать доступ. Не проверено.']);
    if (/^http:\/\//.test(p.url)) rows.push(['Внимание', '⚠️ Ссылка http: на некоторых устройствах может не загрузиться.']);
    var pr = partnersOf(p);
    if (pr.length) rows.push(['Не ставить вместе с', pr.join(', ')]);
    var html = rows.map(function (r) {
      return '<div style="margin-bottom:1em"><div style="opacity:.6;font-size:.85em">' + esc(r[0]) +
        '</div><div style="word-break:break-word">' + esc(r[1]) + '</div></div>';
    }).join('');
    return $('<div>' + html + '</div>');
  }

  function showInfo(p, reopen) {
    try { Lampa.Select.close(); } catch (e) {}
    if (!Lampa.Modal) { Lampa.Noty.show(p.name + ': ' + (p.desc || '')); return; }
    var close = function () { Lampa.Modal.close(); reopen(); };
    Lampa.Modal.open({
      title: p.name,
      html: infoHtml(p),
      size: 'medium',
      buttons: [
        {
          name: !isOn(p.url) ? 'Установить' : (sourceOf(p.url) === 'local' ? 'Удалить' : (sourceOf(p.url) === 'cub' ? 'Удаляется в CUB' : 'Установлен не из магазина')),
          onSelect: function () {
            Lampa.Modal.close();
            if (isOn(p.url)) { remove(p); reopen(); } else tryInstall(p, reopen);
          }
        }
      ],
      onBack: close
    });
  }

  function itemRow(p) {
    var warn = !isOn(p.url) && conflictsFor(p).length ? ' ⚠️' : '';
    var paid = PAYWALL.indexOf(p.name) > -1 ? ' 💰' : '';
    var ic = { local: '✅ ', cub: '☁️ ', loaded: '▶️ ' }[sourceOf(p.url)] || '➕ ';
    return { title: ic + p.name + paid + warn, subtitle: p.desc, plugin: p };
  }

  // Показ списка с долгим нажатием (удержание OK, долгий тап или правая кнопка мыши) = информация
  // reopen(i) открывает тот же список заново и ставит курсор на строку i: список не прыгает наверх
  function showSelect(title, items, reopen, onSelect, startIdx) {
    if (startIdx !== undefined && items[startIdx]) items[startIdx].selected = true;
    Lampa.Select.show({
      title: title,
      items: items,
      onBack: openMain,
      onSelect: function (a) { onSelect(a, items.indexOf(a)); }
    });
    setTimeout(function () {
      $('.selectbox-item').each(function (i) {
        var it = items[i];
        if (!it || !it.plugin) return;
        $(this).on('hover:long contextmenu', function (e) {
          if (e && e.preventDefault) e.preventDefault();
          showInfo(it.plugin, function () { reopen(i); });
        });
      });
    }, 200);
    if (!hinted && items.some(function (x) { return x.plugin; })) {
      hinted = true;
      Lampa.Noty.show('Удерживайте OK на плагине, чтобы увидеть информацию');
    }
  }

  function openCat(cat, idx) {
    var list = LIST.filter(function (p) { return p.cat === cat; });
    var on = list.filter(function (p) { return isOn(p.url); }).length;
    var again = function (i) { openCat(cat, i); };
    showSelect(CATS[cat] + ' · ' + on + '/' + list.length, list.map(itemRow), again, function (a, i) {
      if (isOn(a.plugin.url)) { remove(a.plugin); again(i); }
      else tryInstall(a.plugin, function () { again(i); });
    }, idx);
  }

  function openRecommended(idx) {
    var list = RECOMMENDED.map(function (n) { return BYNAME[n]; }).filter(Boolean);
    var items = [{ title: '⭐ Установить все рекомендованные', all: true, subtitle: 'Плагины с конфликтами будут пропущены' }]
      .concat(list.map(itemRow));
    showSelect('⭐ Рекомендованные', items, openRecommended, function (a, i) {
      if (a.all) {
        var added = 0, skipped = 0;
        list.forEach(function (p) {
          if (isOn(p.url)) return;
          if (conflictsFor(p).length) { skipped++; return; }
          install(p, true); added++;
        });
        Lampa.Noty.show('Установлено: ' + added + (skipped ? ', пропущено из-за конфликтов: ' + skipped : '') + '. Перезапустите Lampa');
        openRecommended(i);
      } else if (isOn(a.plugin.url)) { remove(a.plugin); openRecommended(i); }
      else tryInstall(a.plugin, function () { openRecommended(i); });
    }, idx);
  }

  function openInstalled(idx) {
    var seenU = {};
    var list = plugins().concat(cubList()).filter(function (s) {
      var k = norm(s.url);
      if (seenU[k]) return false;
      seenU[k] = 1; return true;
    }).map(function (s) {
      var known = null;
      LIST.forEach(function (p) { if (norm(p.url) === norm(s.url)) known = p; });
      return known || { name: s.name || s.url, url: s.url, desc: 'Установлен вне магазина', cat: null };
    });
    if (!list.length) { Lampa.Noty.show('Установленных плагинов пока нет'); return openMain(); }
    showSelect('📦 Установленные · ' + list.length, list.map(itemRow), openInstalled, function (a, i) {
      showInfo(a.plugin, function () { openInstalled(i); });
    }, idx);
  }

  function openConflicts() {
    var list = allConflicts();
    if (!list.length) { Lampa.Noty.show('Конфликтов между установленными плагинами не найдено'); return openMain(); }
    Lampa.Select.show({
      title: '⚠️ Конфликты (' + list.length + ')',
      items: list.map(function (c) { return { title: c.a + '  ⇄  ' + c.b, subtitle: c.why, pair: c }; }),
      onBack: openMain,
      onSelect: function (x) {
        var c = x.pair;
        Lampa.Select.show({
          title: 'Что удалить?',
          items: [
            { title: 'Удалить ' + c.a, rm: c.a },
            { title: 'Удалить ' + c.b, rm: c.b },
            { title: 'Назад', rm: null }
          ],
          onBack: openConflicts,
          onSelect: function (y) {
            if (y.rm) remove(BYNAME[y.rm]);
            openConflicts();
          }
        });
      }
    });
  }

  function openMain() {
    var cn = allConflicts().length;
    var total = plugins().length;
    var cubN = cubList().length;
    var items = [
      { title: '⭐ Рекомендованные', subtitle: 'Самые полезные плагины, начните отсюда', rec: true },
      { title: '📦 Установленные', subtitle: (total || cubN) ? 'Память: ' + total + (cubN ? ' · CUB: ' + cubN : '') + ' · ✅ память ☁️ CUB ▶️ загружен' : 'Пока ничего не установлено', inst: true },
      { title: '⚠️ Проверка конфликтов', subtitle: cn ? 'Найдено конфликтов: ' + cn : 'Конфликтов не найдено', conf: true }
    ];
    Object.keys(CATS).forEach(function (k) {
      var all = LIST.filter(function (p) { return p.cat === k; });
      if (!all.length) return;
      var on = all.filter(function (p) { return isOn(p.url); }).length;
      items.push({ title: CATS[k], subtitle: 'Установлено ' + on + ' из ' + all.length, cat: k });
    });
    Lampa.Select.show({
      title: 'Магазин плагинов · ' + LIST.length,
      items: items,
      onBack: back,
      onSelect: function (a) {
        if (a.rec) openRecommended();
        else if (a.inst) openInstalled();
        else if (a.conf) openConflicts();
        else openCat(a.cat);
      }
    });
  }

  function loadExtra() {
    if (!EXTRA_JSON) return;
    try {
      fetch(EXTRA_JSON).then(function (r) { return r.json(); }).then(function (arr) {
        arr.forEach(function (p) {
          if (p && p.url && p.name && CATS[p.cat] && !seen[p.url]) {
            seen[p.url] = 1;
            var e = { cat: p.cat, name: p.name, url: p.url, desc: p.desc || '' };
            LIST.push(e); BYNAME[e.name] = e;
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
