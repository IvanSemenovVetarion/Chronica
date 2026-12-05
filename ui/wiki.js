/* =========================================================
   Chronica — энциклопедия мира (вики)
   Статьи собираются из тех же записей мира: правка в вики
   меняет карточку и наоборот, потому что источник один.
   ========================================================= */
(function () {
  'use strict';
  const MF = window.MF;

  /* ---------- Типы статей ---------- */
  const KINDS = {
    character: { one: 'Персонаж', many: 'Персонажи', group: 'world', icon: 'i-users', field: 'name' },
    location: { one: 'Место', many: 'Места', group: 'world', icon: 'i-pin', field: 'name' },
    region: { one: 'Регион', many: 'Регионы', group: 'world', icon: 'i-region', field: 'name' },
    faction: { one: 'Фракция', many: 'Фракции', group: 'world', icon: 'i-banner', field: 'name' },
    race: { one: 'Народ', many: 'Народы', group: 'lore', icon: 'i-race', field: 'name' },
    lore: { one: 'Предание', many: 'Предания', group: 'lore', icon: 'i-book', field: 'title' },
    book: { one: 'Источник', many: 'Источники', group: 'lore', icon: 'i-scroll', field: 'title' },
    event: { one: 'Событие', many: 'Хроника', group: 'lore', icon: 'i-hourglass', field: 'title' },
    note: { one: 'Заметка', many: 'Заметки', group: 'workshop', icon: 'i-feather', field: 'title' },
    dndSheet: { one: 'Лист D&D', many: 'Листы D&D', group: 'workshop', icon: 'i-shield', field: 'name' },
    catalogItem: { one: 'Запись', many: 'Каталог', group: 'lore', icon: 'i-sparkles', field: 'name' }
  };
  const GROUP_LABELS = { world: 'Мир', lore: 'Летопись', workshop: 'Мастерская' };

  /* ---------- Состояние раздела ---------- */
  function wikiUi() {
    const ui = MF.state.ui;
    if (!ui || typeof ui !== 'object') return { view: 'home', open: null, cat: '', q: '', letter: '' };
    if (!ui.wiki || typeof ui.wiki !== 'object') {
      ui.wiki = { view: 'home', open: null, cat: '', q: '', letter: '' };
    }
    const w = ui.wiki;
    if (!w.view) w.view = 'home';
    if (typeof w.cat !== 'string') w.cat = '';
    if (typeof w.q !== 'string') w.q = '';
    if (typeof w.letter !== 'string') w.letter = '';
    if (w.open && (typeof w.open.type !== 'string' || typeof w.open.id !== 'string')) w.open = null;
    return w;
  }

  function wikiSettings() {
    const data = MF.state.data;
    if (!data.wiki || typeof data.wiki !== 'object') {
      data.wiki = { articles: {}, exportPictures: false };
    }
    if (!data.wiki.articles || typeof data.wiki.articles !== 'object') data.wiki.articles = {};
    return data.wiki;
  }

  function wikiMeta(key) {
    const wiki = wikiSettings();
    if (!wiki.articles[key] || typeof wiki.articles[key] !== 'object') wiki.articles[key] = {};
    return wiki.articles[key];
  }

  /* ---------- Служебные ---------- */
  const ALPHA_RU = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя';
  const ALPHA_EN = 'abcdefghijklmnopqrstuvwxyz';
  function alphaLetters() { return (MF.LANG === 'en' ? ALPHA_EN : ALPHA_RU).toUpperCase().split(''); }
  const TRANSLIT = {
    а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'j',
    к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
    х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya'
  };

  function slugify(value) {
    const text = String(value || '').toLowerCase();
    let out = '';
    for (let i = 0; i < text.length; i++) {
      const ch = text.charAt(i);
      if (TRANSLIT[ch] !== undefined) out += TRANSLIT[ch];
      else if (ch >= 'a' && ch <= 'z') out += ch;
      else if (ch >= '0' && ch <= '9') out += ch;
      else out += '-';
    }
    out = out.replace(/-+/g, '-').replace(/^-|-$/g, '');
    return out || 'article';
  }
  MF.wikiSlug = slugify;

  function firstLetter(name) {
    const text = String(name || '').trim().toLowerCase();
    if (!text) return '';
    const ch = text.charAt(0);
    if (ALPHA_RU.indexOf(ch) !== -1 || ALPHA_EN.indexOf(ch) !== -1) return ch.toUpperCase();
    if (ch >= 'a' && ch <= 'z') return ch.toUpperCase();
    if (ch >= '0' && ch <= '9') return '#';
    return '•';
  }

  function kindOf(type) { return KINDS[type] || KINDS.character; }

  function kindLabel(entry) {
    if (entry.type === 'catalogItem') {
      const meta = MF.catalogMeta ? MF.catalogMeta(entry.item.catalogId) : null;
      return (meta && MF.catalogName(meta)) || MF.t('Каталог');
    }
    return MF.t(kindOf(entry.type).one);
  }

  function shortId(id) { return String(id || '').replace(/[^a-z0-9]/gi, '').slice(-6); }

  function plain(value) {
    return String(value == null ? '' : value).replace(/<[^>]*>/g, ' ').replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1').replace(/\s+/g, ' ').trim();
  }

  function excerpt(value, limit) {
    const text = plain(value);
    if (!text) return '';
    const max = limit || 150;
    return text.length > max ? text.slice(0, max).replace(/[,.;:\s]+\S*$/, '') + '…' : text;
  }

  /* ---------- Записи ---------- */
  function entryFrom(type, item) {
    const kind = kindOf(type);
    const name = String(item[kind.field] || item.name || item.title || '').trim();
    if (!name) return null;
    return {
      key: type + ':' + item.id,
      type: type,
      id: item.id,
      item: item,
      name: name,
      icon: kind.icon,
      group: kind.group,
      letter: firstLetter(name),
      updatedAt: item.updatedAt || item.createdAt || ''
    };
  }

  function findEntry(type, id) {
    const item = MF.getEntity(type, id);
    if (!item) return null;
    const meta = wikiSettings().articles[type + ':' + id];
    const entry = entryFrom(type, item);
    if (!entry) return null;
    if (meta && meta.title) {
      entry.name = meta.title;
      entry.letter = firstLetter(meta.title);
    }
    return entry;
  }

  function allEntries() {
    const data = MF.state.data;
    if (!data) return [];
    const list = [];
    Object.keys(KINDS).forEach(function (type) {
      const items = data[MF.collectionFor(type)] || [];
      items.forEach(function (item) {
        if (!item || !item.id) return;
        const entry = entryFrom(type, item);
        if (entry) {
          const meta = wikiSettings().articles[entry.key];
          if (meta && meta.title) {
            entry.name = meta.title;
            entry.letter = firstLetter(meta.title);
          }
          list.push(entry);
        }
      });
    });
    return list;
  }

  MF.wikiCount = function () {
    try { return allEntries().length; } catch (e) { return 0; }
  };

  function nameOf(type, id) {
    const item = id ? MF.getEntity(type, id) : null;
    if (!item) return '';
    return String(item.name || item.title || '').trim();
  }

  function leadOf(entry) {
    const meta = wikiMeta(entry.key);
    if (meta.lead) return meta.lead;
    return readLead(entry.item, entry.type);
  }

  function categoriesOf(entry, skipTags) {
    const item = entry.item;
    const out = [];
    const push = function (label) {
      const text = String(label || '').trim();
      if (!text || out.indexOf(text) !== -1) return;
      out.push(text);
    };
    push(kindOf(entry.type).many);
    if (entry.type === 'catalogItem') push(kindLabel(entry));
    if (item.category) push(item.category);
    if (item.type) {
      if (entry.type === 'event' && MF.EVENT_TYPES[item.type]) push(MF.EVENT_TYPES[item.type].label);
      else push(item.type);
    }
    if (item.status) push(item.status);
    if (item.factionId) push(nameOf('faction', item.factionId));
    if (item.raceId) push(nameOf('race', item.raceId));
    if (item.regionId) push(nameOf('region', item.regionId));
    if (entry.type === 'note' && item.pinned) push('Закреплено');
    if (!skipTags) (item.tags || []).forEach(push);
    const meta = wikiMeta(entry.key);
    if (meta.categories) meta.categories.forEach(push);
    return out;
  }

  /* ---------- Инфобокс ---------- */
  const ABILITY_SHORT = { str: 'СИЛ', dex: 'ЛОВ', con: 'ТЕЛ', int: 'ИНТ', wis: 'МДР', cha: 'ХАР' };

  function lifeSpan(item) {
    const from = item.birthYear === '' || item.birthYear === undefined ? '' : item.birthYear;
    const to = item.deathYear === '' || item.deathYear === undefined ? '' : item.deathYear;
    if (from === '' && to === '') return '';
    return (from || '?') + ' — ' + (to || 'н. в.');
  }

  function infoboxRows(entry) {
    const item = entry.item;
    const rows = [];
    const add = function (label, value, link) {
      if (value === undefined || value === null || value === '') return;
      rows.push({ label: label, value: String(value), link: link || null });
    };
    const link = function (type, id) { return id ? { type: type, id: id, name: nameOf(type, id) } : null; };

    if (entry.type === 'character') {
      add('Титул', item.title);
      add('Роль', item.role);
      if (item.raceId) add('Народ', nameOf('race', item.raceId), link('race', item.raceId));
      else add('Народ', item.race);
      add('Пол', item.gender);
      add('Статус', item.status);
      if (item.factionId) add('Фракция', nameOf('faction', item.factionId), link('faction', item.factionId));
      if (item.locationId) add('Дом', nameOf('location', item.locationId), link('location', item.locationId));
      if (item.occupation) add('Занятие', item.occupation);
      add('Годы жизни', lifeSpan(item));
      add('Родина', item.birthplace);
    } else if (entry.type === 'location') {
      add('Тип', item.type);
      if (item.regionId) add('Регион', nameOf('region', item.regionId), link('region', item.regionId));
      add('Местность', item.type);
    } else if (entry.type === 'region') {
      add('Тип', item.type);
      add('Климат', item.climate);
    } else if (entry.type === 'faction') {
      add('Тип', item.type);
      add('Статус', item.status);
      if (item.leaderId) add('Лидер', nameOf('character', item.leaderId), link('character', item.leaderId));
      if (item.regionId) add('Регион', nameOf('region', item.regionId), link('region', item.regionId));
      if (item.locationId) add('Оплот', nameOf('location', item.locationId), link('location', item.locationId));
      add('Кредо', item.ideology);
    } else if (entry.type === 'race') {
      add('Народ', item.type || 'Народ');
      add('Черты', item.traits);
    } else if (entry.type === 'lore') {
      add('Категория', item.category);
      if (item.sourceId) add('Источник', nameOf('book', item.sourceId), link('book', item.sourceId));
    } else if (entry.type === 'book') {
      add('Тип', item.type);
      add('Автор', item.author);
      add('Год', item.year);
    } else if (entry.type === 'event') {
      add('Дата', item.dateText);
      add('Эпоха', item.era);
      add('Тип', MF.EVENT_TYPES[item.type] ? MF.EVENT_TYPES[item.type].label : item.type);
      if (item.locationId) add('Место', nameOf('location', item.locationId), link('location', item.locationId));
    } else if (entry.type === 'dndSheet') {
      add('Класс', [item.className, item.subclass].filter(Boolean).join(' · '));
      add('Уровень', item.level);
      add('Вид', item.species);
      add('КД', item.ac);
      add('Хиты', (item.hpCurrent || 0) + ' / ' + (item.hpMax || 0));
      const abilities = item.abilities || {};
      const stats = Object.keys(ABILITY_SHORT).map(function (id) { return ABILITY_SHORT[id] + ' ' + (abilities[id] || 10); }).join(' · ');
      add('Характеристики', stats);
    } else if (entry.type === 'catalogItem') {
      add('Каталог', kindLabel(entry));
      add('Тип', item.type);
    } else if (entry.type === 'note') {
      const color = item.color ? String(item.color) : '';
      add('Цвет', color);
    }

    const meta = wikiMeta(entry.key);
    (meta.infobox || []).forEach(function (row) {
      if (row && row.label && row.value) rows.push({ label: row.label, value: row.value, link: null });
    });
    return rows;
  }

  /* ---------- Разделы статьи ---------- */
  function sectionsOf(entry) {
    const item = entry.item;
    const out = [];
    const add = function (title, text) {
      const body = plain(text);
      if (!body) return;
      out.push({ title: title, text: String(text) });
    };
    if (entry.type === 'character') {
      add('Характер', item.personality);
      add('Внешность', item.appearance);
      add('Секреты', item.secret);
      add('Цели и страхи', [item.goals ? 'Цели: ' + item.goals : '', item.fears ? 'Страхи: ' + item.fears : ''].filter(Boolean).join('\n'));
      const extra = [['Голос', item.voice], ['Одежда', item.attire], ['Приметы', item.distinguishing], ['Вера', item.faith], ['Языки', item.languages], ['Привычки', item.habits]]
        .filter(function (row) { return row[1]; })
        .map(function (row) { return row[0] + ': ' + row[1]; }).join('\n');
      add('Прочее', extra);
    } else if (entry.type === 'location') {
      add('Уклад', item.ideology);
    } else if (entry.type === 'region') {
      add('Нравы', item.ideology);
    } else if (entry.type === 'faction') {
      add('Кредо', item.ideology);
    } else if (entry.type === 'race') {
      add('Черты народа', item.traits);
    } else if (entry.type === 'lore') {
      add('Текст', item.content);
    } else if (entry.type === 'book') {
      add('О книге', item.note);
    } else if (entry.type === 'event') {
      add('Подробности', item.note);
    } else if (entry.type === 'note') {
      add('Текст заметки', /<[a-z][^>]*>/i.test(String(item.content || '')) ? item.content : '');
    } else if (entry.type === 'catalogItem') {
      add('Примечания', item.note);
    } else if (entry.type === 'dndSheet') {
      add('Снаряжение', item.equipment);
      add('Заклинания', item.spells);
      add('Заметки', item.notes);
    }
    const meta = wikiMeta(entry.key);
    (meta.sections || []).forEach(function (section) {
      if (!section || !section.title) return;
      const text = String(section.text || '');
      if (!plain(text)) return;
      out.push({ title: section.title, html: MF.linkify(text) });
    });
    return out;
  }

  /* ---------- Связи ---------- */
  function linksOf(entry) {
    const out = [];
    const seen = {};
    const add = function (type, id) {
      if (!type || !id) return;
      if (type === entry.type && id === entry.id) return;
      const key = type + ':' + id;
      if (seen[key]) return;
      const name = nameOf(type, id);
      if (!name) return;
      seen[key] = true;
      out.push({ type: type, id: id, name: name });
    };
    if (entry.type === 'character' && MF.relationsOf) {
      MF.relationsOf(entry.id).forEach(function (relation) {
        const other = relation.fromId === entry.id ? relation.toId : relation.fromId;
        add('character', other);
      });
    }
    const item = entry.item;
    [['faction', item.factionId], ['race', item.raceId], ['region', item.regionId], ['location', item.locationId],
      ['character', item.leaderId], ['character', item.fatherId], ['character', item.motherId], ['book', item.sourceId]]
      .forEach(function (pair) { if (pair[1]) add(pair[0], pair[1]); });
    (item.spouseIds || []).forEach(function (id) { add('character', id); });
    const meta = wikiMeta(entry.key);
    (meta.links || []).forEach(function (link) {
      if (typeof link === 'string') {
        const parts = link.split(':');
        add(parts[0], parts.slice(1).join(':'));
      } else if (link && link.type) add(link.type, link.id);
    });
    return out;
  }

  /* ---------- Разметка: портал ---------- */
  function statBlock(value, label) {
    return '<div class="wiki-stat"><b>' + MF.esc(String(value)) + '</b><span>' + MF.esc(label) + '</span></div>';
  }

  function featuredEntry(entries) {
    const wiki = wikiSettings();
    if (wiki.featured && wiki.featured.type && wiki.featured.id) {
      const found = entries.filter(function (entry) { return entry.type === wiki.featured.type && entry.id === wiki.featured.id; })[0];
      if (found) return found;
    }
    let best = null;
    let score = -1;
    entries.forEach(function (entry) {
      const item = entry.item;
      const value = (leadOf(entry) || '').length + (item.image ? 60 : 0) + ((item.tags || []).length * 8);
      if (value > score) { score = value; best = entry; }
    });
    return best;
  }

  function quoteOfWorld(entries) {
    const wiki = wikiSettings();
    if (wiki.quote && wiki.quote.text) return { text: wiki.quote.text, source: wiki.quote.source || '' };
    const character = entries.filter(function (entry) { return entry.type === 'character' && entry.item.quote; })[0];
    if (character) return { text: character.item.quote, source: character.name };
    return null;
  }

  function homeView() {
    const entries = allEntries();
    const data = MF.state.data;
    const counts = {
      chars: entries.filter(function (e) { return e.type === 'character'; }).length,
      places: entries.filter(function (e) { return e.type === 'location' || e.type === 'region'; }).length,
      lore: entries.filter(function (e) { return e.type === 'lore'; }).length,
      events: entries.filter(function (e) { return e.type === 'event'; }).length,
      links: (data.relations || []).length
    };
    const empty = !entries.length;
    const featured = featuredEntry(entries);
    const quote = quoteOfWorld(entries);
    const cats = categoryCounts(entries).slice(0, 8);
    const recent = recentArticles(entries).slice(0, 6);

    let html = '<div class="view"><div class="wiki-page"><div class="wiki-portal">';
    html += '<section class="wiki-hero">' +
      '<div class="wiki-kicker">' + MF.esc(MF.t('Энциклопедия мира')) + '</div>' +
      '<h1>' + MF.esc(data.world.name || MF.t('Мой мир')) + '</h1>' +
      '<p class="wiki-lede">' + MF.esc(data.world.tagline || MF.t('Всё, что знают о мире: герои и земли, договоры и предания. Статьи собираются из ваших записей сами — правка в вики сразу меняет карточку.')) + '</p>' +
      '<div class="wiki-stats">' + statBlock(entries.length, MF.t('статей')) + statBlock(counts.chars, MF.t('героев')) +
      statBlock(counts.places, MF.t('земель')) + statBlock(counts.lore, MF.t('преданий')) +
      statBlock(counts.events, MF.t('событий')) + statBlock(counts.links, MF.t('связей')) + '</div>' +
      '<div class="wiki-actions">' +
      '<button class="wiki-btn gold" data-wiki="random">' + MF.icon('i-refresh') + MF.t('Случайная статья') + '</button>' +
      '<button class="wiki-btn" data-wiki="activity">' + MF.icon('i-hourglass') + MF.t('Свежие правки') + '</button>' +
      '<button class="wiki-btn" data-wiki="index">' + MF.icon('i-scroll') + MF.t('Указатель') + '</button>' +
      '<button class="wiki-btn" data-wiki="export-site">' + MF.icon('i-globe') + MF.t('Статическая вики') + '</button>' +
      '<button class="wiki-btn" data-wiki="export-all">' + MF.icon('i-download') + MF.t('Экспорт вики') + '</button>' +
      '</div></section>';

    if (empty) {
      html += '<section class="wiki-card"><div class="wiki-card-head"><h3>' + MF.t('Статей пока нет') + '</h3></div>' +
        '<div class="wiki-card-body"><p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:var(--muted)">' +
        MF.esc(MF.t('Добавьте героя, место или предание — статья появится здесь сама.')) + '</p>' +
        '<button class="wiki-btn gold" data-wiki="new" data-kind="character">' + MF.icon('i-users') + MF.t('Первый персонаж') + '</button></div></section>';
    } else {
      html += '<div class="wiki-cols">';
      if (featured) {
        const art = featured.item.image
          ? '<img src="' + MF.esc(featured.item.image) + '" alt="">'
          : MF.icon(featured.icon);
        html += '<section class="wiki-card"><div class="wiki-card-head"><h3>' + MF.t('Избранная статья') + '</h3><small>' + MF.esc(kindLabel(featured)) + '</small></div>' +
          '<div class="wiki-feat"><div class="wiki-feat-art">' + art + '</div><div>' +
          '<div class="wiki-tagline">' + MF.esc(kindLabel(featured)) + ' · ' + MF.esc(categoriesOf(featured).slice(1, 3).join(' · ')) + '</div>' +
          '<h4><button class="wiki-link" data-wiki="open" data-type="' + MF.esc(featured.type) + '" data-id="' + MF.esc(featured.id) + '" style="background:none;border:0;padding:0;cursor:pointer;color:inherit;font:inherit">' + MF.esc(featured.name) + '</button></h4>' +
          '<p>' + MF.esc(excerpt(leadOf(featured), 300)) + '</p>' +
          '<span class="wiki-tagline">' + MF.icon('i-link') + linksOf(featured).length + ' ' + MF.t('связей') + '</span>' +
          '</div></div></section>';
      }
      if (quote) {
        html += '<section class="wiki-card"><div class="wiki-card-head"><h3>' + MF.t('Цитата дня') + '</h3><small>' + MF.t('из летописи') + '</small></div>' +
          '<div class="wiki-quote">«' + MF.esc(quote.text) + '»<footer>' + MF.esc(quote.source ? '— ' + quote.source : '') + '</footer></div></section>';
      }
      html += '</div>';

      if (cats.length) {
        html += '<section class="wiki-card"><div class="wiki-card-head"><h3>' + MF.t('Категории') + '</h3><small>' + cats.length + ' ' + MF.t('разделов') + '</small></div><div class="wiki-cats">';
        cats.forEach(function (cat) {
          html += '<button class="wiki-cat" data-wiki="category" data-cat="' + MF.esc(cat.label) + '">' + MF.icon(cat.icon) +
            '<span><b>' + MF.esc(cat.text) + '</b><span>' + MF.esc(cat.hint) + '</span></span><em>' + cat.count + '</em></button>';
        });
        html += '</div></section>';
      }

      html += '<div class="wiki-cols">';
      html += '<section class="wiki-card"><div class="wiki-card-head"><h3>' + MF.t('Свежие правки') + '</h3><small>' + MF.t('последние изменения') + '</small></div><div class="wiki-edits">';
      recent.forEach(function (entry) {
        html += '<button class="wiki-edit" data-wiki="open" data-type="' + MF.esc(entry.type) + '" data-id="' + MF.esc(entry.id) + '">' +
          '<time>' + MF.esc(MF.formatDate(entry.updatedAt) || '—') + '</time>' +
          '<b>' + MF.esc(entry.name) + '</b><span>· ' + MF.esc(kindLabel(entry)) + '</span>' +
          '<span class="kind">' + MF.esc(kindLabel(entry)) + '</span></button>';
      });
      if (!recent.length) html += '<div class="wiki-empty">' + MF.t('Правок пока нет') + '</div>';
      html += '</div></section>';

      const orphans = orphanEntries(entries);
      const red = MF.wikiRedLinks ? MF.wikiRedLinks().length : 0;
      const noDesc = entries.filter(function (entry) { return !plain(leadOf(entry)); }).length;
      html += '<section class="wiki-card"><div class="wiki-card-head"><h3>' + MF.t('Порядок в вики') + '</h3><small>' + MF.t('служебное') + '</small></div><div class="wiki-service">' +
        '<button data-wiki="orphans">' + MF.icon('i-link') + MF.t('Сироты — никто не ссылается') + '<b>' + orphans.length + '</b></button>' +
        '<button data-wiki="redlinks">' + MF.icon('i-x') + MF.t('Красные ссылки — статьи нет') + '<b>' + red + '</b></button>' +
        '<button data-wiki="nodesc">' + MF.icon('i-edit') + MF.t('Без описания') + '<b>' + noDesc + '</b></button>' +
        '<button data-wiki="new">' + MF.icon('i-plus') + MF.t('Новая статья') + '<b>+</b></button>' +
        '</div><div class="wiki-hint">' + MF.t('Красная ссылка появляется, когда в тексте упомянут героя, но карточка ещё не создана. Нажмите на неё — откроется форма создания с готовым именем.') + '</div></section>';
      html += '</div>';

      const indexHint = MF.LANG === 'en' ? 'A–Z' : 'A–Я';
      html += '<section class="wiki-card"><div class="wiki-card-head"><h3>' + MF.t('Указатель') + '</h3><small>' + indexHint + '</small></div><div class="wiki-alpha">';
      alphaLetters().forEach(function (letter) {
        const has = entries.some(function (entry) { return entry.letter === letter; });
        html += '<button data-wiki="letter" data-letter="' + letter + '"' + (has ? '' : ' disabled style="opacity:.35"') + '>' + letter + '</button>';
      });
      html += '</div></section>';
    }
    html += '</div></div></div>';
    return html;
  }

  /* ---------- Категории и служебные выборки ---------- */
  const CATEGORY_HINTS = {
    'Персонажи': 'герои и NPC',
    'Места': 'города и земли',
    'Регионы': 'края мира',
    'Фракции': 'дома и ордена',
    'Народы': 'расы и виды',
    'Предания': 'лор и законы',
    'Источники': 'книги и хроники',
    'Хроника': 'события и эпохи',
    'Заметки': 'идеи мастера',
    'Листы D&D': 'статблоки',
    'Каталог': 'артефакты и бестиарий'
  };

  function categoryCounts(entries) {
    const map = {};
    entries.forEach(function (entry) {
      categoriesOf(entry, true).forEach(function (label) {
        if (!map[label]) map[label] = { label: label, count: 0, entry: entry };
        map[label].count++;
      });
    });
    return Object.keys(map).map(function (label) {
      const item = map[label];
      const base = KINDS[entryTypeByMany(label)] || null;
      return {
        label: label,
        text: MF.t(label),
        count: item.count,
        hint: MF.t(CATEGORY_HINTS[label] || 'статьи'),
        icon: base ? base.icon : 'i-scroll',
        type: item.entry.type
      };
    }).sort(function (a, b) { return b.count - a.count; });
  }

  function entryTypeByMany(label) {
    const keys = Object.keys(KINDS);
    for (let i = 0; i < keys.length; i++) if (KINDS[keys[i]].many === label) return keys[i];
    return '';
  }

  function orphanEntries(entries) {
    return entries.filter(function (entry) {
      const back = MF.collectBacklinks ? MF.collectBacklinks(entry.type, entry.id) : [];
      return !linksOf(entry).length && !back.length;
    });
  }

  function recentArticles(entries) {
    return entries.slice().sort(function (a, b) {
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });
  }

  MF.wikiRedLinks = function () {
    const data = MF.state.data;
    const broken = [];
    const seen = {};
    const scan = function (text) {
      if (!text) return;
      const rx = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;
      let match;
      while ((match = rx.exec(String(text)))) {
        const inner = match[1].trim();
        const target = MF.mentionTarget ? MF.mentionTarget(inner) : null;
        if (target) continue;
        // имя без «id|» может ещё найтись среди сущностей по названию
        if (MF.wikiFindByName && MF.wikiFindByName(inner)) continue;
        if (seen[inner]) continue;
        seen[inner] = true;
        broken.push({ name: inner, where: '' });
      }
    };
    Object.keys(KINDS).forEach(function (type) {
      (data[MF.collectionFor(type)] || []).forEach(function (item) {
        ['description', 'content', 'summary', 'note', 'personality', 'appearance'].forEach(function (key) { scan(item[key]); });
      });
    });
    const wiki = wikiSettings();
    Object.keys(wiki.articles).forEach(function (key) {
      scan(wiki.articles[key].lead);
      (wiki.articles[key].sections || []).forEach(function (section) { scan(section.text); });
    });
    return broken;
  };

  MF.wikiFindByName = function (name) {
    const key = String(name || '').trim().toLowerCase();
    if (!key) return null;
    const entries = allEntries();
    for (let i = 0; i < entries.length; i++) {
      if (entries[i].name.toLowerCase() === key) return entries[i];
    }
    return null;
  };

  /* ---------- Списки ---------- */
  function filteredEntries(options) {
    const w = wikiUi();
    const q = String(w.q || '').trim().toLowerCase();
    let list = allEntries();
    if (options && options.category) {
      list = list.filter(function (entry) { return categoriesOf(entry).indexOf(options.category) !== -1; });
    }
    if (options && options.letter) {
      list = list.filter(function (entry) { return entry.letter === options.letter; });
    }
    if (q) {
      list = list.filter(function (entry) {
        return entry.name.toLowerCase().indexOf(q) !== -1 || plain(leadOf(entry)).toLowerCase().indexOf(q) !== -1;
      });
    }
    return list;
  }

  function entryRow(entry) {
    return '<button class="wiki-row" data-wiki="open" data-type="' + MF.esc(entry.type) + '" data-id="' + MF.esc(entry.id) + '">' +
      MF.icon(entry.icon) +
      '<span><b>' + MF.esc(entry.name) + '</b><small>' + MF.esc(excerpt(leadOf(entry), 120) || MF.t('Описание пока не заполнено')) + '</small></span>' +
      '<span class="when">' + MF.esc(kindLabel(entry)) + '</span></button>';
  }

  function rowsHtml(options) {
    const list = filteredEntries(options).sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); });
    if (!list.length) return '<div class="wiki-empty">' + MF.t('Ничего не нашлось. Измените запрос или создайте статью новым персонажем.') + '</div>';
    return list.map(entryRow).join('');
  }

  function listView(w) {
    const category = w.view === 'category' ? w.cat : '';
    const title = w.view === 'category' ? (w.cat || MF.t('Категория')) : w.view === 'index' ? MF.t('Указатель') : MF.t('Все статьи');
    let html = '<div class="view"><div class="wiki-page"><div class="wiki-grid--flat">';
    html += '<aside class="wiki-rail">' + railList(w) + '</aside>';
    html += '<section class="wiki-article">' +
      '<div class="wiki-list-head"><div><div class="wiki-kicker">' + MF.t('Энциклопедия') + '</div><h1>' + MF.esc(MF.t(title)) + '</h1></div>' +
      '<div class="wiki-search">' + MF.icon('i-search') + '<input type="search" data-wiki-search placeholder="' + MF.esc(MF.t('Поиск по статьям')) + '" value="' + MF.esc(w.q) + '"></div></div>';
    if (w.view === 'index') {
      html += '<div class="wiki-alpha" style="padding:0 0 12px">';
      alphaLetters().forEach(function (letter) {
        html += '<button data-wiki="letter" data-letter="' + letter + '"' + (w.letter === letter ? ' class="is-active"' : '') + '>' + letter + '</button>';
      });
      html += '</div>';
    }
    html += '<div class="wiki-actions" style="margin-bottom:14px">' +
      '<button class="wiki-btn gold" data-wiki="new">' + MF.icon('i-plus') + MF.t('Новая статья') + '</button>' +
      '<button class="wiki-btn" data-wiki="home">' + MF.icon('i-compass') + MF.t('Заглавная') + '</button></div>';
    html += '<div class="wiki-rows" id="wikiRows">' + rowsHtml({ category: category, letter: w.view === 'index' ? w.letter : '' }) + '</div>';
    html += '</section></div></div>';
    return html;
  }

  function activityView() {
    const entries = recentArticles(allEntries());
    let html = '<div class="view"><div class="wiki-page"><div class="wiki-grid--flat"><aside class="wiki-rail">' + railList(wikiUi()) + '</aside>' +
      '<section class="wiki-article"><div class="wiki-list-head"><div><div class="wiki-kicker">' + MF.t('Энциклопедия') + '</div><h1>' + MF.t('Свежие правки') + '</h1></div>' +
      '<button class="wiki-btn" data-wiki="home">' + MF.icon('i-arrow-left') + MF.t('Заглавная') + '</button></div>' +
      '<div class="wiki-rows">';
    if (!entries.length) html += '<div class="wiki-empty">' + MF.t('Правок пока нет') + '</div>';
    entries.slice(0, 60).forEach(function (entry) {
      html += '<button class="wiki-row" data-wiki="open" data-type="' + MF.esc(entry.type) + '" data-id="' + MF.esc(entry.id) + '">' + MF.icon(entry.icon) +
        '<span><b>' + MF.esc(entry.name) + '</b><small>' + MF.esc(leadOf(entry).slice(0, 120)) + '</small></span>' +
        '<span class="when">' + MF.esc(MF.formatDate(entry.updatedAt) || '—') + '</span></button>';
    });
    html += '</div></section></div></div>';
    return html;
  }

  function serviceView(kind) {
    const entries = allEntries();
    let title = MF.t('Сироты');
    let list = [];
    let note = '';
    if (kind === 'orphans') {
      list = orphanEntries(entries);
      note = MF.t('На эти статьи нигде нет ссылок. Добавьте упоминание в текст или свяжите их со статьёй.');
    } else if (kind === 'redlinks') {
      title = MF.t('Красные ссылки');
      note = MF.t('Эти имена упоминаются в тексте, но карточки ещё нет.');
      const broken = MF.wikiRedLinks();
      let html = '<div class="view"><div class="wiki-page"><div class="wiki-grid--flat"><aside class="wiki-rail">' + railList(wikiUi()) + '</aside>' +
        '<section class="wiki-article"><div class="wiki-list-head"><div><div class="wiki-kicker">' + MF.t('Энциклопедия') + '</div><h1>' + MF.esc(title) + '</h1><p class="wiki-lede" style="font-size:13px;margin:6px 0 0">' + MF.esc(note) + '</p></div>' +
        '<button class="wiki-btn" data-wiki="home">' + MF.icon('i-arrow-left') + MF.t('Заглавная') + '</button></div><div class="wiki-rows">';
      if (!broken.length) html += '<div class="wiki-empty">' + MF.t('Красных ссылок нет') + '</div>';
      broken.forEach(function (item) {
        html += '<button class="wiki-row" data-wiki="new" data-name="' + MF.esc(item.name) + '">' + MF.icon('i-plus') +
          '<span><b>' + MF.esc(item.name) + '</b><small>' + MF.t('Создать статью с этим именем') + '</small></span><span class="when">' + MF.t('создать') + '</span></button>';
      });
      html += '</div></section></div></div>';
      return html;
    } else {
      title = MF.t('Без описания');
      list = entries.filter(function (entry) { return !plain(leadOf(entry)); });
      note = MF.t('У этих статей пустое описание — добавьте пару строк в карточке или в форме статьи.');
    }
    let html = '<div class="view"><div class="wiki-page"><div class="wiki-grid--flat"><aside class="wiki-rail">' + railList(wikiUi()) + '</aside>' +
      '<section class="wiki-article"><div class="wiki-list-head"><div><div class="wiki-kicker">' + MF.t('Энциклопедия') + '</div><h1>' + MF.esc(title) + '</h1><p class="wiki-lede" style="font-size:13px;margin:6px 0 0">' + MF.esc(note) + '</p></div>' +
      '<button class="wiki-btn" data-wiki="home">' + MF.icon('i-arrow-left') + MF.t('Заглавная') + '</button></div><div class="wiki-rows">';
    if (!list.length) html += '<div class="wiki-empty">' + MF.t('Здесь пусто — всё в порядке') + '</div>';
    list.forEach(function (entry) { html += entryRow(entry); });
    html += '</div></section></div></div>';
    return html;
  }

  /* ---------- Рельс ---------- */
  function railList(w) {
    const entries = allEntries();
    const red = MF.wikiRedLinks().length;
    let html = '<div class="wiki-rail-title">' + MF.t('Энциклопедия') + '</div><div class="wiki-rail-list">';
    html += '<button class="wiki-rail-link' + (w.view === 'home' ? ' is-active' : '') + '" data-wiki="home">' + MF.icon('i-compass') + MF.t('Заглавная') + '</button>';
    html += '<button class="wiki-rail-link' + (w.view === 'list' ? ' is-active' : '') + '" data-wiki="list">' + MF.icon('i-scroll') + MF.t('Все статьи') + '<b>' + entries.length + '</b></button>';
    html += '<button class="wiki-rail-link' + (w.view === 'index' ? ' is-active' : '') + '" data-wiki="index">' + MF.icon('i-scroll') + MF.t('Указатель A–Я') + '</button>';
    html += '<button class="wiki-rail-link' + (w.view === 'activity' ? ' is-active' : '') + '" data-wiki="activity">' + MF.icon('i-hourglass') + MF.t('Свежие правки') + '</button>';
    html += '<button class="wiki-rail-link" data-wiki="random">' + MF.icon('i-refresh') + MF.t('Случайная статья') + '</button>';
    html += '<button class="wiki-rail-link' + (w.view === 'redlinks' ? ' is-active' : '') + '" data-wiki="redlinks">' + MF.icon('i-x') + MF.t('Красные ссылки') + (red ? '<b>' + red + '</b>' : '') + '</button>';
    html += '<button class="wiki-rail-link" data-wiki="export-site">' + MF.icon('i-globe') + MF.t('Скачать вики-сайт') + '</button>';
    html += '<button class="wiki-rail-link" data-wiki="export-all">' + MF.icon('i-download') + MF.t('Экспорт вики') + '</button>';
    html += '</div>';
    return html;
  }

  /* ---------- Статья ---------- */
  function railToc(entry, sections) {
    const w = wikiUi();
    let html = '<div class="wiki-rail-title">' + MF.t('Энциклопедия') + '</div><div class="wiki-rail-list">';
    html += '<button class="wiki-rail-link" data-wiki="home">' + MF.icon('i-compass') + MF.t('Заглавная') + '</button>';
    html += '<button class="wiki-rail-link" data-wiki="list">' + MF.icon('i-scroll') + MF.t('Все статьи') + '</button>';
    html += '<button class="wiki-rail-link" data-wiki="random">' + MF.icon('i-refresh') + MF.t('Случайная') + '</button>';
    html += '</div>';
    if (sections.length) {
      html += '<div class="wiki-rail-sub"><div class="wiki-rail-title" style="margin-bottom:6px">' + MF.t('В этой статье') + '</div>';
      sections.forEach(function (section, index) {
        html += '<button class="wiki-rail-link' + (index === 0 ? ' is-active' : '') + '" data-wiki="toc" data-anchor="wikiSection' + index + '">' + MF.esc(section.title) + '</button>';
      });
      html += '</div>';
    }
    const related = allEntries().filter(function (item) { return item.key !== entry.key && (item.type === entry.type || categoriesOf(item).some(function (cat) { return categoriesOf(entry).indexOf(cat) !== -1; })); }).slice(0, 5);
    if (related.length) {
      html += '<div class="wiki-rail-title" style="margin-top:18px">' + MF.t('Смотрите также') + '</div><div class="wiki-rail-list">';
      related.forEach(function (item) {
        html += '<button class="wiki-rail-link" data-wiki="open" data-type="' + MF.esc(item.type) + '" data-id="' + MF.esc(item.id) + '">' + MF.icon(item.icon) + MF.esc(item.name) + '</button>';
      });
      html += '</div>';
    }
    return html;
  }

  function infoboxCard(entry) {
    const rows = infoboxRows(entry);
    const item = entry.item;
    const image = item.image || item.portrait || item.cover || '';
    let html = '<section class="wiki-card"><div class="wiki-card-head"><h3>' + MF.esc(entry.name) + '</h3><small>' + MF.esc(kindLabel(entry)) + '</small></div>';
    html += '<div class="wiki-portrait">' + (image ? '<img src="' + MF.esc(image) + '" alt="">' : MF.icon(entry.icon)) + '<span>' + MF.esc(kindLabel(entry)) + '</span></div>';
    if (rows.length) {
      html += '<dl class="wiki-infobox" style="margin:0">';
      rows.forEach(function (row) {
        const value = row.link
          ? '<button data-wiki="open" data-type="' + MF.esc(row.link.type) + '" data-id="' + MF.esc(row.link.id) + '">' + MF.esc(row.link.name) + '</button>'
          : MF.esc(row.value);
        html += '<div class="wiki-info-row"><dt>' + MF.esc(row.label) + '</dt><dd>' + value + '</dd></div>';
      });
      html += '</dl>';
    }
    html += '<div class="wiki-foot-note">' + MF.t('Статья собрана из данных мира') + '</div></section>';
    return html;
  }

  function linksCard(entry) {
    const links = linksOf(entry);
    if (!links.length) return '';
    let html = '<section class="wiki-card"><div class="wiki-card-head"><h3>' + MF.t('Связи') + '</h3><small>' + links.length + '</small></div><div class="wiki-rel">';
    links.forEach(function (link) {
      html += '<button data-wiki="open" data-type="' + MF.esc(link.type) + '" data-id="' + MF.esc(link.id) + '"><i></i>' + MF.esc(link.name) + '</button>';
    });
    html += '</div></section>';
    return html;
  }

  function backlinksCard(entry) {
    const list = MF.collectBacklinks ? MF.collectBacklinks(entry.type, entry.id) : [];
    if (!list.length) return '';
    let html = '<section class="wiki-card"><div class="wiki-card-head"><h3>' + MF.t('Упоминается в') + '</h3><small>' + list.length + '</small></div><div class="wiki-backlinks">';
    list.slice(0, 10).forEach(function (item) {
      html += '<button class="wiki-backlink" data-wiki="open" data-type="' + MF.esc(item.type) + '" data-id="' + MF.esc(item.id) + '"><b>' + MF.esc(item.title) + '</b><span>' + MF.esc(item.excerpt || '') + '</span></button>';
    });
    html += '</div></section>';
    return html;
  }

  function articleView(entry) {
    const sections = sectionsOf(entry);
    const cats = categoriesOf(entry);
    const data = MF.state.data;
    let html = '<div class="view"><div class="wiki-page"><div class="wiki-grid">';
    html += '<aside class="wiki-rail">' + railToc(entry, sections) + '</aside>';
    html += '<article class="wiki-article">';
    html += '<div class="wiki-crumbs"><button data-wiki="home">' + MF.t('Заглавная') + '</button><span class="sep">›</span>' +
      '<button data-wiki="list">' + MF.t('Все статьи') + '</button><span class="sep">›</span><span>' + MF.esc(kindLabel(entry)) + '</span></div>';
    html += '<div class="wiki-kicker">' + MF.t('Энциклопедия') + ' · ' + MF.esc(kindLabel(entry)) + '</div>';
    html += '<h1 class="wiki-title">' + MF.esc(entry.name) + '</h1><div class="wiki-title-rule"></div>';
    html += '<div class="wiki-meta">' +
      '<span>' + MF.icon('i-edit') + MF.t('Обновлено') + ' ' + MF.esc(MF.formatDate(entry.updatedAt) || '—') + '</span>' +
      '<span>' + MF.icon('i-link') + linksOf(entry).length + ' ' + MF.t('связей') + '</span>' +
      '<span>' + MF.icon('i-book') + MF.esc(kindLabel(entry)) + '</span></div>';
    html += '<div class="wiki-article-actions">' +
      '<button class="wiki-btn gold" data-wiki="edit" data-type="' + MF.esc(entry.type) + '" data-id="' + MF.esc(entry.id) + '">' + MF.icon('i-edit') + MF.t('Править статью') + '</button>' +
      '<button class="wiki-btn" data-wiki="card" data-type="' + MF.esc(entry.type) + '" data-id="' + MF.esc(entry.id) + '">' + MF.icon('i-doc') + MF.t('Карточка записи') + '</button>' +
      '<button class="wiki-btn" data-wiki="export" data-type="' + MF.esc(entry.type) + '" data-id="' + MF.esc(entry.id) + '">' + MF.icon('i-download') + MF.t('Скачать статью') + '</button>' +
      '<button class="wiki-btn" data-wiki="print" data-type="' + MF.esc(entry.type) + '" data-id="' + MF.esc(entry.id) + '">' + MF.icon('i-scroll') + MF.t('Печать') + '</button>' +
      '</div>';
    const lead = leadOf(entry);
    if (lead) html += '<p class="wiki-lead">' + MF.linkify(lead) + '</p>';
    if (entry.type === 'character' && entry.item.quote) {
      html += '<div class="wiki-quote">«' + MF.esc(entry.item.quote) + '»<footer>— ' + MF.esc(entry.name) + '</footer></div>';
    }
    sections.forEach(function (section, index) {
      html += '<section class="wiki-section" id="wikiSection' + index + '"><h2>' + MF.esc(section.title) + '</h2><div class="wiki-rule"></div>' +
        MF.linkify(section.text).split(/\n+/).filter(Boolean).map(function (line) { return '<p>' + line.replace(/\n/g, '<br>') + '</p>'; }).join('') + '</section>';
    });
    if (!lead && !sections.length) {
      html += '<p class="wiki-lead" style="color:var(--muted-2)">' + MF.t('Статья пока пустая — заполните карточку записи или добавьте текст в форме статьи.') + '</p>';
    }
    if (cats.length) {
      html += '<div class="wiki-cats-line">' + MF.t('Категории') + ':';
      cats.forEach(function (label) {
        html += '<button class="wiki-cat-pill" data-wiki="category" data-cat="' + MF.esc(label) + '">' + MF.esc(MF.t(label)) + '</button>';
      });
      html += '</div>';
    }
    html += '</article>';
    html += '<aside class="wiki-side">' + infoboxCard(entry) + linksCard(entry) + backlinksCard(entry) + '</aside>';
    html += '</div></div></div>';
    return html;
  }

  /* ---------- Рендер страницы ---------- */
  MF.renderWikiPage = function () {
    const w = wikiUi();
    try {
      if (w.view === 'article' && w.open) {
        const entry = findEntry(w.open.type, w.open.id);
        if (entry) return articleView(entry);
        w.view = 'home';
        w.open = null;
      }
      if (w.view === 'list' || w.view === 'index' || w.view === 'category') return listView(w);
      if (w.view === 'activity') return activityView();
      if (w.view === 'orphans' || w.view === 'redlinks' || w.view === 'nodesc') return serviceView(w.view);
      return homeView();
    } catch (error) {
      return '<div class="view"><div class="wiki-page"><div class="wiki-card"><div class="wiki-card-body">' +
        MF.t('Не удалось собрать энциклопедию') + ': ' + MF.esc(error.message || '') + '</div></div></div></div>';
    }
  };

  /* ---------- Действия ---------- */
  function rerender(options) {
    MF.renderCurrentPage(options || { keepScroll: false });
  }

  MF.wikiOpen = function (type, id) {
    if (!MF.state.data) return;
    const w = wikiUi();
    w.open = { type: type, id: id };
    w.view = 'article';
    if (MF.state.page !== 'wiki') {
      MF.navigate('wiki');
      return;
    }
    rerender();
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  MF.wikiHome = function () {
    const w = wikiUi();
    w.open = null;
    w.view = 'home';
    if (MF.state.page !== 'wiki') { MF.navigate('wiki'); return; }
    rerender();
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  MF.wikiRandom = function () {
    const entries = allEntries();
    if (!entries.length) { MF.toast('Пока пусто', 'Добавьте героя, место или предание — статья появится сама.', 'info'); return; }
    const entry = entries[Math.floor(Math.random() * entries.length)];
    MF.wikiOpen(entry.type, entry.id);
  };

  function setView(view) {
    const w = wikiUi();
    w.view = view;
    w.open = null;
    rerender();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function setCategory(label) {
    const w = wikiUi();
    w.cat = label;
    w.view = 'category';
    w.open = null;
    rerender();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function refreshRows() {
    const w = wikiUi();
    const box = MF.$('#wikiRows');
    if (!box) return;
    box.innerHTML = rowsHtml({ category: w.view === 'category' ? w.cat : '', letter: w.view === 'index' ? w.letter : '' });
  }
  MF.wikiRefreshRows = refreshRows;

  function scrollToAnchor(id) {
    const el = MF.$('#' + id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 18;
    window.scrollTo({ top: top, behavior: 'smooth' });
    MF.$$('.wiki-rail-sub .wiki-rail-link').forEach(function (button) {
      button.classList.toggle('is-active', button.getAttribute('data-anchor') === id);
    });
  }

  /* ---------- Форма статьи ---------- */
  function openWikiForm(type, id, presetName) {
    const entry = id ? findEntry(type, id) : null;
    const kind = kindOf(type);
    const meta = entry ? wikiMeta(entry.key) : { lead: '', categories: [], sections: [], infobox: [] };
    const name = entry ? entry.name : (presetName || '');
    const lead = entry ? (meta.lead || leadOf(entry)) : '';
    const customCats = (meta.categories || []).join(', ');
    const sectionsText = (meta.sections || []).map(function (section) { return section.title + ': ' + section.text; }).join('\n');
    const infoboxText = (meta.infobox || []).map(function (row) { return row.label + ': ' + row.value; }).join('\n');

    const typeOptions = Object.keys(KINDS).map(function (key) {
      return '<option value="' + key + '"' + (key === type ? ' selected' : '') + '>' + MF.esc(KINDS[key].one) + '</option>';
    }).join('');

    const body = '<div class="wiki-form"><div class="form-grid">' +
      (entry ? '' : '<div class="form-field"><label class="field-label" for="wikiKind">' + MF.t('Тип статьи') + '</label>' +
        '<select class="select" id="wikiKind" name="kind">' + typeOptions + '</select>' +
        '<span class="field-hint">' + MF.t('Новая запись появится и в обычном разделе приложения.') + '</span></div>') +
      '<div class="form-field"><label class="field-label" for="wikiTitle">' + MF.t('Заголовок статьи') + '</label>' +
      '<input class="input" id="wikiTitle" name="title" value="' + MF.esc(name) + '" placeholder="' + MF.esc(MF.t('Имя героя, название места или предания')) + '"></div>' +
      '<div class="form-field span-full"><label class="field-label" for="wikiLead">' + MF.t('Лид — короткое вступление') + '</label>' +
      '<textarea class="textarea" id="wikiLead" name="lead" rows="6" placeholder="' + MF.esc(MF.t('Два-три предложения, с которых начинается статья.')) + '">' + MF.esc(lead) + '</textarea>' +
      '<span class="field-hint">' + MF.t('Это тот же текст, что и описание в карточке: правка здесь меняет карточку, и наоборот.') + '</span></div>' +
      '<div class="form-field span-full"><label class="field-label" for="wikiCategories">' + MF.t('Свои категории') + '</label>' +
      '<input class="input" id="wikiCategories" name="categories" value="' + MF.esc(customCats) + '" placeholder="' + MF.esc(MF.t('север, договор, легенды')) + '"></div>' +
      '<div class="form-field span-full"><label class="field-label" for="wikiSections">' + MF.t('Дополнительные разделы') + '</label>' +
      '<textarea class="textarea" id="wikiSections" name="sections" rows="5" placeholder="' + MF.esc(MF.t('Один раздел на строку: «Вожаки: текст раздела»')) + '">' + MF.esc(sectionsText) + '</textarea>' +
      '<span class="field-hint">' + MF.t('Формат: «Заголовок: текст». В тексте работают упоминания через @ и [[имя]].') + '</span></div>' +
      '<div class="form-field span-full"><label class="field-label" for="wikiInfobox">' + MF.t('Свои строки инфобокса') + '</label>' +
      '<textarea class="textarea" id="wikiInfobox" name="infobox" rows="4" placeholder="' + MF.esc(MF.t('Один пункт на строку: «Обитание: Вересковая пустошь»')) + '">' + MF.esc(infoboxText) + '</textarea></div>' +
      '</div></div>';

    const footer = '<button type="button" class="btn btn-ghost" data-action="close-overlay">' + MF.t('Отмена') + '</button>' +
      (entry ? '<button type="button" class="btn btn-ghost" data-wiki-delete data-type="' + MF.esc(type) + '" data-id="' + MF.esc(entry.id) + '">' + MF.icon('i-trash') + MF.t('Удалить статью') + '</button>' : '') +
      '<button type="button" class="btn btn-primary" data-wiki-save data-type="' + MF.esc(type) + '" data-id="' + MF.esc(entry ? entry.id : '') + '" data-name="' + MF.esc(name) + '">' + MF.icon('i-check') + MF.t('Сохранить статью') + '</button>';

    const overlay = MF.openWikiOverlay({
      title: entry ? MF.t('Править статью') : MF.t('Новая статья'),
      eyebrow: MF.t('Энциклопедия'),
      subtitle: entry ? MF.t('Правки сразу попадут в карточку записи.') : MF.t('Статья и запись создаются вместе.'),
      body: body,
      footer: footer,
      focus: '#wikiTitle'
    });
    return overlay;
  }
  MF.openWikiForm = openWikiForm;

  /* Своё окно: modalShell/appendOverlay живут внутри forms.js, поэтому повторяем разметку */
  MF.openWikiOverlay = function (opts) {
    const root = MF.$('#modalRoot');
    if (!root) return null;
    const html = '<div class="overlay" data-overlay><div class="modal modal--wide" role="dialog" aria-modal="true" aria-label="' + MF.esc(opts.title) + '">' +
      '<div class="modal-header"><div class="modal-heading"><div class="modal-eyebrow">' + MF.esc(opts.eyebrow || '') + '</div>' +
      '<h2 class="modal-title">' + MF.esc(opts.title) + '</h2>' +
      (opts.subtitle ? '<p class="modal-subtitle">' + MF.esc(opts.subtitle) + '</p>' : '') + '</div>' +
      '<button type="button" class="icon-btn modal-close" data-action="close-overlay" aria-label="' + MF.t('Закрыть') + '">' + MF.icon('i-x') + '</button></div>' +
      '<div class="modal-body">' + opts.body + '</div>' +
      '<div class="modal-footer">' + opts.footer + '</div></div></div>';
    root.insertAdjacentHTML('beforeend', html);
    const overlay = root.lastElementChild;
    if (MF.localizeDom) MF.localizeDom(overlay);
    document.body.classList.add('has-overlay');
    if (opts.focus) {
      const target = overlay.querySelector(opts.focus);
      setTimeout(function () { try { target.focus({ preventScroll: true }); } catch (e) {} }, 30);
    }
    return overlay;
  };

  function parseLines(text) {
    return String(text || '').split(/\n+/).map(function (line) {
      const index = line.indexOf(':');
      if (index <= 0) return null;
      const label = line.slice(0, index).trim();
      const value = line.slice(index + 1).trim();
      if (!label || !value) return null;
      return { label: label, value: value };
    }).filter(Boolean);
  }

  function saveWikiArticle(button) {
    const overlay = button.closest('.overlay');
    const form = overlay ? overlay.querySelector('.wiki-form') : null;
    if (!form) return;
    const titleEl = form.querySelector('[name=title]');
    const leadEl = form.querySelector('[name=lead]');
    const catsEl = form.querySelector('[name=categories]');
    const sectionsEl = form.querySelector('[name=sections]');
    const infoboxEl = form.querySelector('[name=infobox]');
    const kindEl = form.querySelector('[name=kind]');
    const title = String(titleEl.value || '').trim();
    const lead = String(leadEl.value || '').trim();
    const type = button.getAttribute('data-type') || (kindEl ? kindEl.value : 'character');
    const id = button.getAttribute('data-id') || '';
    if (!title) {
      titleEl.setAttribute('aria-invalid', 'true');
      titleEl.focus();
      MF.toast('Заголовок обязателен', 'Назовите статью — без имени запись не сохранится.', 'error');
      return;
    }
    titleEl.removeAttribute('aria-invalid');
    try {
      if (!id) {
        createEntityForWiki(type, title, lead, catsEl ? catsEl.value : '');
        return;
      }
      const entry = findEntry(type, id);
      if (!entry) throw new Error('Статья не найдена');
      const item = entry.item;
      const kind = kindOf(type);
      item[kind.field] = title;
      if (type === 'book') item.name = title;
      writeLead(type, item, lead);
      const meta = wikiMeta(entry.key);
      meta.lead = lead;
      meta.title = title;
      meta.categories = String(catsEl ? catsEl.value : '').split(',').map(function (tag) { return tag.trim(); }).filter(Boolean);
      meta.sections = parseLines(sectionsEl ? sectionsEl.value : '').map(function (row) { return { title: row.label, text: row.value }; });
      meta.infobox = parseLines(infoboxEl ? infoboxEl.value : '').map(function (row) { return { label: row.label, value: row.value }; });
      item.updatedAt = MF.nowISO();
      if (type === 'book') {
        MF.state.data.lore.forEach(function (article) {
          if (article.sourceId === id) article.sourceTitle = title;
        });
      }
      if (MF.addActivity) MF.addActivity('update', type, id, 'Статья «' + title + '» обновлена');
      closeAndSave(entry);
      MF.toast('Статья сохранена', '«' + title + '» · изменения уже в карточке записи.', 'success');
    } catch (error) {
      MF.toast('Не удалось сохранить', error.message || '', 'error');
    }
  }

  /* Лид статьи и описание карточки — один и тот же текст */
  function writeLead(type, item, lead) {
    if (type === 'lore') { item.summary = lead; return; }
    if (type === 'note') {
      /* заметки могут быть с форматированием — его не затираем */
      if (/<[a-z][^>]*>/i.test(String(item.content || ''))) return;
      item.content = lead;
      return;
    }
    item.description = lead;
  }

  function readLead(item, type) {
    if (type === 'lore') return item.summary || item.description || '';
    if (type === 'note') return item.content || '';
    return item.summary || item.description || item.content || '';
  }

  function createEntityForWiki(type, title, lead, categories) {
    const now = MF.nowISO();
    const data = MF.state.data;
    const collection = MF.collectionFor(type);
    if (!collection) throw new Error('Неизвестный тип статьи');
    const item = { id: MF.uid(prefixFor(type)), createdAt: now, updatedAt: now, tags: [] };
    item[kindOf(type).field] = title;
    if (type === 'book') item.name = title;
    writeLead(type, item, lead || '');
    if (type === 'character') {
      item.status = 'Неизвестно';
      item.gender = 'Не указан';
      item.spouseIds = [];
      item.gallery = [];
      item.palette = [];
      item.audio = [];
      item.portrait = '';
    }
    if (type === 'dndSheet') item.name = title;
    const tags = String(categories || '').split(',').map(function (tag) { return tag.trim(); }).filter(Boolean);
    if (tags.length) item.tags = tags;
    data[collection].push(item);
    if (MF.addActivity) MF.addActivity('create', type, item.id, 'Создана статья «' + title + '»');
    const entry = entryFrom(type, item);
    if (entry) {
      const meta = wikiMeta(entry.key);
      meta.lead = lead || '';
      meta.title = title;
    }
    closeAndSave(entry);
    MF.toast('Статья создана', '«' + title + '» · запись появилась и в разделе «' + kindOf(type).many + '».', 'success');
    return entry;
  }

  function prefixFor(type) {
    if (type === 'character') return 'ch';
    if (type === 'location') return 'loc';
    if (type === 'region') return 'rg';
    if (type === 'faction') return 'fa';
    if (type === 'race') return 'ra';
    if (type === 'lore') return 'lr';
    if (type === 'book') return 'book';
    if (type === 'event') return 'ev';
    if (type === 'note') return 'n';
    if (type === 'dndSheet') return 'dnd';
    return 'ci';
  }

  function closeAndSave(entry) {
    if (MF.closeAllOverlays) MF.closeAllOverlays();
    MF.commit({ touchWorld: true }).then(function () {
      if (entry) {
        MF.wikiOpen(entry.type, entry.id);
      } else if (MF.state.page === 'wiki') {
        MF.renderCurrentPage({ keepScroll: true });
      }
    }).catch(function () {
      if (MF.state.page === 'wiki') MF.renderCurrentPage({ keepScroll: true });
    });
  }

  function deleteWikiArticle(button) {
    const type = button.getAttribute('data-type');
    const id = button.getAttribute('data-id');
    if (!type || !id) return;
    const entry = findEntry(type, id);
    if (!entry) return;
    const name = entry.name;
    if (!MF.deleteEntity) return;
    MF.deleteEntity(type, id);
    /* после подтверждения возвращаемся на заглавную вики */
    const started = Date.now();
    const timer = setInterval(function () {
      const gone = !MF.getEntity(type, id);
      if (gone || Date.now() - started > 8000) {
        clearInterval(timer);
        if (!gone) return;
        if (MF.toast) MF.toast(MF.t('Статья удалена'), '«' + name + '» ' + MF.t('удалена из энциклопедии.'), 'success');
        if (MF.state.page === 'wiki') {
          const w = wikiUi();
          if (w.open && w.open.type === type && w.open.id === id) MF.wikiHome();
          else MF.renderCurrentPage({ keepScroll: true });
        }
        if (MF.refreshNavCounts) MF.refreshNavCounts();
      }
    }, 250);
  }

  /* ---------- Экспорт и печать ---------- */
  const EXPORT_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1"/><path d="M12 3.2 L13.6 10.4 L20.8 12 L13.6 13.6 L12 20.8 L10.4 13.6 L3.2 12 L10.4 10.4 Z" fill="none" stroke="currentColor" stroke-width=".9"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>';

  function exportCss(worldName) {
    return [
      ':root{color-scheme:light}',
      '*{box-sizing:border-box}',
      'body{margin:0;background:#efe7d8;color:#241f18;font-family:Georgia,"Times New Roman",serif;font-size:17px;line-height:1.75}',
      '.sheet{max-width:1000px;margin:0 auto;padding:56px 40px 64px;background:#fbf7ee;min-height:100vh;box-shadow:0 0 60px rgba(60,42,20,.18)}',
      '.top{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-bottom:14px;border-bottom:1px solid #cdbfa6}',
      '.brand{display:flex;align-items:center;gap:10px;color:#8a6f3d;font-size:12px;letter-spacing:.18em;text-transform:uppercase;font-family:-apple-system,"Segoe UI",Roboto,sans-serif}',
      '.brand svg{width:24px;height:24px}',
      '.tools{display:flex;gap:8px}',
      '.tools button{font:inherit;font-size:12px;padding:6px 12px;border:1px solid #cdbfa6;background:#fff;border-radius:8px;cursor:pointer;color:#4a3f30}',
      '.tools button:hover{border-color:#9c7b3d}',
      '.kicker{margin:34px 0 8px;font-family:-apple-system,"Segoe UI",Roboto,sans-serif;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#9c7b3d}',
      'h1{font-family:Georgia,serif;font-weight:400;font-size:44px;line-height:1.05;margin:0 0 12px;letter-spacing:.01em}',
      '.meta{display:flex;flex-wrap:wrap;gap:14px;font-family:-apple-system,"Segoe UI",Roboto,sans-serif;font-size:11.5px;color:#7d7160}',
      '.lead{font-size:19px;line-height:1.66;margin:20px 0 26px;color:#332b22}',
      '.layout{display:grid;grid-template-columns:minmax(0,1fr) 290px;gap:40px;align-items:start}',
      'h2{font-weight:400;font-size:26px;margin:34px 0 6px}',
      '.rule{height:1px;background:#c9b89c;margin-bottom:12px}',
      'p{margin:0 0 12px}',
      '.quote{margin:20px 0;padding:2px 0 2px 16px;border-left:2px solid #b08a4a;font-style:italic;color:#4b4033}',
      '.infobox{border:1px solid #d8cbb2;border-radius:12px;background:#fffaf0;overflow:hidden}',
      '.infobox h3{margin:0;padding:12px 14px;font-weight:400;font-size:19px;border-bottom:1px solid #e4d8c1;background:#f6eedd}',
      '.infobox dl{margin:0;padding:6px 14px 12px}',
      '.infobox div{display:grid;grid-template-columns:96px 1fr;gap:8px;padding:5px 0;border-bottom:1px dashed #e4d8c1;font-size:13px}',
      '.infobox div:last-child{border-bottom:0}',
      '.infobox dt{color:#8a7c66}.infobox dd{margin:0;color:#332b22}',
      '.cats{display:flex;flex-wrap:wrap;gap:7px;margin-top:30px;padding-top:14px;border-top:1px solid #d8cbb2}',
      '.cat{padding:3px 10px;border:1px solid #d8cbb2;border-radius:99px;font-size:12px;color:#5b4f3e;background:#fffdf7}',
      '.links{margin-top:26px;font-size:14px}',
      '.links h3{font-weight:400;font-size:19px;margin:0 0 8px}',
      '.links ul{margin:0;padding-left:18px}',
      '.links li{margin-bottom:4px}',
      'blockquote{margin:16px 0;padding-left:16px;border-left:2px solid #b08a4a;font-style:italic}',
      'a{color:#7a5a22}',
      '.foot{margin-top:52px;padding-top:14px;border-top:1px solid #d8cbb2;font-family:-apple-system,"Segoe UI",Roboto,sans-serif;font-size:11px;color:#8a7c66;display:flex;justify-content:space-between;gap:12px}',
      '@media (max-width:820px){.layout{grid-template-columns:1fr}.sheet{padding:28px 18px}h1{font-size:32px}}',
      '@media print{body{background:#fff}.sheet{box-shadow:none;max-width:none;padding:0;min-height:0}.tools{display:none}.layout{grid-template-columns:minmax(0,1fr) 240px;gap:26px}@page{margin:18mm}}'
    ].join('\n');
  }

  function stripMentionButtons(html) {
    return String(html || '').replace(/<button[^>]*class="[^"]*mention[^"]*"[^>]*>([\s\S]*?)<\/button>/g, '<span class="mention">$1</span>');
  }

  function wikiDocument(entry) {
    const world = MF.state.data.world || {};
    const cats = categoriesOf(entry);
    const rows = infoboxRows(entry);
    const sections = sectionsOf(entry);
    const links = linksOf(entry);
    const quote = entry.type === 'character' && entry.item.quote ? entry.item.quote : '';
    const meta = [];
    meta.push(MF.t('Обновлено') + ' ' + (MF.formatDate(entry.updatedAt) || '—'));
    meta.push(kindLabel(entry));
    if (entry.type === 'event' && entry.item.dateText) meta.unshift(entry.item.dateText);

    let body = '';
    body += '<div class="top"><div class="brand">' + EXPORT_ICON + '<span>' + MF.esc(world.name || 'Chronica') + ' · ' + MF.t('энциклопедия') + '</span></div>' +
      '<div class="tools"><button type="button" onclick="window.print()">' + MF.t('Печать') + '</button></div></div>';
    body += '<div class="kicker">' + MF.esc(MF.t('Энциклопедия') + ' · ' + kindLabel(entry)) + '</div>';
    body += '<h1>' + MF.esc(entry.name) + '</h1>';
    body += '<div class="meta">' + meta.map(function (item) { return '<span>' + MF.esc(item) + '</span>'; }).join('') + '</div>';
    const lead = leadOf(entry);
    if (lead) body += '<p class="lead">' + stripMentionButtons(MF.linkify(lead)) + '</p>';
    body += '<div class="layout"><article>';
    sections.forEach(function (section) {
      body += '<h2>' + MF.esc(section.title) + '</h2><div class="rule"></div>';
      body += stripMentionButtons(MF.linkify(section.text)).split(/\n+/).filter(Boolean).map(function (line) {
        return '<p>' + line.replace(/\n/g, '<br>') + '</p>';
      }).join('');
    });
    if (quote) body += '<blockquote>«' + MF.esc(quote) + '»</blockquote>';
    if (links.length) {
      body += '<div class="links"><h3>' + MF.t('Связи') + '</h3><ul>' +
        links.map(function (link) { return '<li>' + MF.esc(link.name) + ' — ' + MF.esc(kindOf(link.type).one) + '</li>'; }).join('') + '</ul></div>';
    }
    if (cats.length) {
      body += '<div class="cats">' + cats.map(function (label) { return '<span class="cat">' + MF.esc(label) + '</span>'; }).join('') + '</div>';
    }
    body += '</article><aside>';
    if (rows.length || entry.item.image) {
      body += '<div class="infobox"><h3>' + MF.esc(entry.name) + '</h3>';
      if (entry.item.image) body += '<img src="' + MF.esc(entry.item.image) + '" alt="" style="width:100%;display:block">';
      body += '<dl>' + rows.map(function (row) {
        return '<div><dt>' + MF.esc(row.label) + '</dt><dd>' + MF.esc(row.value) + '</dd></div>';
      }).join('') + '</dl></div>';
    }
    body += '</aside></div>';
    body += '<div class="foot"><span>' + MF.esc(world.name || 'Chronica') + ' · ' + MF.esc(MF.t('энциклопедия мира')) + '</span><span>' + MF.esc(MF.formatDate(new Date().toISOString())) + ' · Chronica</span></div>';

    return '<!DOCTYPE html><html lang="' + (MF.LANG || 'ru') + '"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<title>' + MF.esc(entry.name + ' — ' + (world.name || 'Chronica')) + '</title>' +
      '<style>' + exportCss() + '</style></head><body><div class="sheet">' + body + '</div></body></html>';
  }
  MF.wikiDocument = function (type, id) {
    const entry = findEntry(type, id);
    return entry ? wikiDocument(entry) : '';
  };

  function downloadBlob(html, fileName) {
    try {
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    } catch (error) {
      MF.toast('Не удалось скачать', error.message || '', 'error');
    }
  }

  MF.wikiExportArticle = async function (type, id) {
    const entry = findEntry(type, id);
    if (!entry) return;
    const html = wikiDocument(entry);
    const fileName = slugify(entry.name) + '.html';
    if (!MF.isNative) { downloadBlob(html, fileName); return; }
    try {
      const result = await MF.invoke('exportHtml', { html: html, name: slugify(entry.name) }, { timeoutMs: 120000 });
      if (result && result.path) MF.toast('Статья выгружена', result.path, 'success');
    } catch (error) {
      MF.toast('Не удалось выгрузить', error.message || '', 'error');
    }
  };

  MF.wikiExportAll = async function () {
    const entries = allEntries();
    if (!entries.length) { MF.toast('Пока нечего выгружать', 'Создайте хотя бы одну статью.', 'info'); return; }
    const world = MF.state.data.world || {};
    const indexItems = entries.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); });
    const body = '<div class="top"><div class="brand">' + EXPORT_ICON + '<span>' + MF.esc(world.name || 'Chronica') + '</span></div></div>' +
      '<div class="kicker">' + MF.t('Энциклопедия мира') + '</div><h1>' + MF.esc(world.name || MF.t('Мой мир')) + '</h1>' +
      (world.tagline ? '<p class="lead">' + MF.esc(world.tagline) + '</p>' : '') +
      '<div class="layout" style="display:block"><ul style="columns:2;column-gap:40px;padding-left:18px">' +
      indexItems.map(function (entry) {
        return '<li style="margin-bottom:5px">' + MF.esc(entry.name) + ' <span style="color:#8a7c66">— ' + MF.esc(kindLabel(entry)) + '</span></li>';
      }).join('') + '</ul></div>' +
      '<div class="foot"><span>' + MF.esc(world.name || 'Chronica') + '</span><span>' + MF.esc(MF.formatDate(new Date().toISOString())) + ' · Chronica</span></div>';
    const html = '<!DOCTYPE html><html lang="' + (MF.LANG || 'ru') + '"><head><meta charset="utf-8"><title>' + MF.esc(world.name || 'Chronica') + '</title>' +
      '<style>' + exportCss() + '</style></head><body><div class="sheet">' + body + '</div></body></html>';
    if (!MF.isNative) { downloadBlob(html, 'wiki-' + slugify(world.name || 'chronica') + '.html'); return; }
    try {
      const result = await MF.invoke('exportHtml', { html: html, name: 'wiki-' + slugify(world.name || 'chronica') }, { timeoutMs: 120000 });
      if (result && result.path) MF.toast('Энциклопедия выгружена', result.path, 'success');
    } catch (error) {
      MF.toast('Не удалось выгрузить', error.message || '', 'error');
    }
  };

  /* Печатная версия: использует существующие стили тела записи */
  MF.printWiki = function (type, id) {
    const entry = findEntry(type, id);
    if (!entry) return;
    if (!MF.printHtml) return;
    const world = MF.state.data.world || {};
    const rows = infoboxRows(entry);
    const sections = sectionsOf(entry);
    const cats = categoriesOf(entry);
    let html = '<div class="print-doc">' +
      '<div class="print-head"><div class="print-kicker">' + MF.esc(MF.t('Энциклопедия') + ' · ' + kindLabel(entry)) + '</div>' +
      '<h1>' + MF.esc(entry.name) + '</h1>' +
      '<div class="print-subtitle">' + MF.esc(world.name || '') + '</div>' +
      '<div class="print-meta">' + MF.esc(MF.formatDate(entry.updatedAt) || '') + '</div></div>';
    const lead = leadOf(entry);
    if (lead) html += '<div class="print-block"><p>' + stripMentionButtons(MF.linkify(lead)) + '</p></div>';
    if (rows.length) {
      html += '<div class="print-block"><h2>' + MF.t('Сведения') + '</h2><dl class="print-facts">' +
        rows.map(function (row) {
          return '<div><dt>' + MF.esc(row.label) + '</dt><dd>' + MF.esc(row.value) + '</dd></div>';
        }).join('') + '</dl></div>';
    }
    sections.forEach(function (section) {
      const lines = stripMentionButtons(MF.linkify(section.text)).split(/\n+/).filter(Boolean);
      html += '<div class="print-block"><h2>' + MF.esc(section.title) + '</h2>' +
        lines.map(function (line) { return '<p>' + line + '</p>'; }).join('') + '</div>';
    });
    if (entry.type === 'character' && entry.item.quote) {
      html += '<div class="print-quote">«' + MF.esc(entry.item.quote) + '»</div>';
    }
    if (cats.length) html += '<div class="print-block"><p style="color:#666">' + MF.esc(MF.t('Категории') + ': ' + cats.join(' · ')) + '</p></div>';
    html += '<div class="print-foot">' + MF.esc(world.name || 'Chronica') + ' · ' + MF.esc(MF.formatDate(new Date().toISOString())) + '</div></div>';
    MF.printHtml(html);
  };

  /* ---------- Статический вики-сайт ---------- */
  function assignSlugs(entries) {
    const map = {};
    const used = {};
    entries.forEach(function (entry) {
      const base = slugify(entry.name);
      let slug = base;
      if (used[slug]) slug = base + '-' + shortId(entry.id).toLowerCase();
      let index = 2;
      while (used[slug]) { slug = base + '-' + index; index++; }
      used[slug] = true;
      map[entry.key] = slug;
    });
    return map;
  }

  function siteCss() {
    return exportCss() + [
      '.site-top{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-bottom:14px;border-bottom:1px solid #cdbfa6;margin-bottom:28px}',
      '.site-nav{display:flex;gap:16px;font-family:-apple-system,"Segoe UI",Roboto,sans-serif;font-size:12.5px}',
      '.site-nav a{color:#6b5637;text-decoration:none;border-bottom:1px solid transparent}',
      '.site-nav a:hover{border-bottom-color:#b08a4a}',
      '.hero{padding:8px 0 26px;border-bottom:1px solid #e0d3ba;margin-bottom:26px}',
      '.hero h1{font-size:52px;margin:6px 0 0}',
      '.hero .lede{font-size:18px;color:#4b4033;max-width:640px;margin:10px 0 0}',
      '.stats{display:flex;flex-wrap:wrap;gap:26px;margin-top:20px;font-family:-apple-system,"Segoe UI",Roboto,sans-serif}',
      '.stats div b{display:block;font-family:Georgia,serif;font-size:24px;font-weight:400;color:#241f18}',
      '.stats div span{display:block;margin-top:2px;font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:#8a7c66}',
      '.search{display:flex;align-items:center;gap:10px;margin:22px 0 16px}',
      '.search input{flex:1;max-width:420px;font:inherit;font-size:15px;padding:9px 12px;border:1px solid #cdbfa6;border-radius:9px;background:#fffdf7;color:#241f18}',
      '.letters{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 18px}',
      '.letters button{font:inherit;font-size:12px;width:26px;height:26px;border-radius:7px;border:1px solid #d8cbb2;background:#fffdf7;color:#6b5637;cursor:pointer}',
      '.letters button.on{border-color:#9c7b3d;background:#f3e8d2;color:#241f18}',
      '.list{list-style:none;margin:0;padding:0}',
      '.list li{padding:11px 0;border-bottom:1px solid #e7dbc5}',
      '.list li:last-child{border-bottom:0}',
      '.list a{font-size:19px;color:#7a5a22;text-decoration:none}',
      '.list a:hover{text-decoration:underline}',
      '.list .k{margin-left:10px;font-family:-apple-system,"Segoe UI",Roboto,sans-serif;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:#9c7b3d}',
      '.list p{margin:3px 0 0;font-size:13.5px;color:#5b4f3e}',
      '.list .empty{color:#8a7c66;font-size:13.5px}',
      '.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px;margin:8px 0 26px}',
      '.card{border:1px solid #d8cbb2;border-radius:11px;background:#fffaf0;padding:12px 14px;text-decoration:none;color:#241f18}',
      '.card:hover{border-color:#b08a4a}',
      '.card b{display:block;font-size:14px}',
      '.card span{display:block;margin-top:2px;font-family:-apple-system,"Segoe UI",Roboto,sans-serif;font-size:11px;color:#8a7c66}',
      '.back{display:inline-block;margin:26px 0 0;font-size:12.5px;color:#7a5a22;text-decoration:none}',
      '.back:hover{text-decoration:underline}'
    ].join('\n');
  }

  const SITE_SIGIL = '<svg viewBox="0 0 48 48" width="26" height="26" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-width="1"/><path d="M24 6.5 L27.6 20.4 L41.5 24 L27.6 27.6 L24 41.5 L20.4 27.6 L6.5 24 L20.4 20.4 Z" fill="none" stroke="currentColor" stroke-width=".9"/><circle cx="24" cy="24" r="2.4" fill="currentColor"/></svg>';

  function siteHead(world, title, depth) {
    const prefix = depth ? '../' : '';
    return '<!DOCTYPE html><html lang="' + (MF.LANG || 'ru') + '"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<title>' + MF.esc(title) + ' — ' + MF.esc(world.name || 'Chronica') + '</title>' +
      '<link rel="stylesheet" href="' + prefix + 'assets/wiki.css"></head><body><div class="sheet">' +
      '<div class="site-top"><div class="brand">' + SITE_SIGIL + '<span>' + MF.esc(world.name || 'Chronica') + ' · ' + MF.esc(MF.t('энциклопедия')) + '</span></div>' +
      '<nav class="site-nav"><a href="' + prefix + 'index.html">' + MF.esc(MF.t('Заглавная')) + '</a>' +
      '<a href="' + prefix + 'categories.html">' + MF.esc(MF.t('Категории')) + '</a>' +
      '<a href="' + prefix + 'index.html#all">' + MF.esc(MF.t('Все статьи')) + '</a></nav></div>';
  }

  function siteText(text, slugs, depth) {
    const prefix = depth ? '../' : '';
    const source = String(text || '');
    let out = '';
    let last = 0;
    const rx = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
    let match;
    while ((match = rx.exec(source))) {
      out += MF.esc(source.slice(last, match.index));
      const inner = match[1].trim();
      const label = (match[2] || inner).trim();
      const target = MF.mentionTarget ? MF.mentionTarget(inner) : null;
      const slug = target ? slugs[target.type + ':' + target.id] : null;
      if (slug) out += '<a href="' + prefix + 'articles/' + slug + '.html">' + MF.esc(label) + '</a>';
      else out += '<span class="broken" style="border-bottom:1px dotted #b08a4a">' + MF.esc(label) + '</span>';
      last = match.index + match[0].length;
    }
    out += MF.esc(source.slice(last));
    return out.replace(/\n/g, '<br>');
  }

  function siteArticle(entry, slugs, entries, categories) {
    const world = MF.state.data.world || {};
    const sections = sectionsOf(entry);
    const rows = infoboxRows(entry);
    const links = linksOf(entry);
    const lead = leadOf(entry);
    const cats = categoriesOf(entry);
    const backlinks = MF.collectBacklinks ? MF.collectBacklinks(entry.type, entry.id) : [];
    let html = siteHead(world, entry.name, true);
    html += '<a class="back" href="../index.html">← ' + MF.esc(MF.t('Заглавная')) + '</a>';
    html += '<div class="kicker" style="margin-top:18px">' + MF.esc(MF.t('Энциклопедия') + ' · ' + kindLabel(entry)) + '</div>';
    html += '<h1>' + MF.esc(entry.name) + '</h1>';
    html += '<div class="meta"><span>' + MF.esc(MF.t('Обновлено') + ' ' + (MF.formatDate(entry.updatedAt) || '—')) + '</span><span>' + MF.esc(kindLabel(entry)) + '</span></div>';
    if (lead) html += '<p class="lead">' + siteText(lead, slugs, true) + '</p>';
    html += '<div class="layout"><article>';
    sections.forEach(function (section) {
      html += '<h2>' + MF.esc(MF.t(section.title)) + '</h2><div class="rule"></div>';
      html += siteText(section.text, slugs, true).split(/<br>/).map(function (line) { return '<p>' + line + '</p>'; }).join('');
    });
    if (entry.type === 'character' && entry.item.quote) html += '<blockquote>«' + MF.esc(entry.item.quote) + '»</blockquote>';
    if (links.length) {
      html += '<div class="links"><h3>' + MF.esc(MF.t('Связи')) + '</h3><ul>';
      links.forEach(function (link) {
        const slug = slugs[link.type + ':' + link.id];
        html += '<li>' + (slug ? '<a href="../articles/' + slug + '.html">' + MF.esc(link.name) + '</a>' : MF.esc(link.name)) +
          ' <span style="color:#8a7c66;font-size:12px">· ' + MF.esc(kindOf(link.type).one) + '</span></li>';
      });
      html += '</ul></div>';
    }
    if (backlinks.length) {
      html += '<div class="links"><h3>' + MF.esc(MF.t('Упоминается в')) + '</h3><ul>';
      backlinks.slice(0, 12).forEach(function (item) {
        const slug = slugs[item.type + ':' + item.id];
        html += '<li>' + (slug ? '<a href="../articles/' + slug + '.html">' + MF.esc(item.title) + '</a>' : MF.esc(item.title)) + '</li>';
      });
      html += '</ul></div>';
    }
    html += '</article><aside>';
    if (rows.length || entry.item.image) {
      html += '<div class="infobox"><h3>' + MF.esc(entry.name) + '</h3>';
      if (entry.item.image && String(entry.item.image).indexOf('data:') === 0) {
        html += '<img src="' + MF.esc(entry.item.image) + '" alt="" style="width:100%;display:block">';
      }
      html += '<dl>' + rows.map(function (row) {
        return '<div><dt>' + MF.esc(MF.t(row.label)) + '</dt><dd>' + MF.esc(row.value) + '</dd></div>';
      }).join('') + '</dl></div>';
    }
    html += '</aside></div>';
    if (cats.length) {
      html += '<div class="cats">';
      cats.forEach(function (label) {
        html += '<a class="cat" href="../categories.html#' + slugify(label) + '" style="text-decoration:none">' + MF.esc(MF.t(label)) + '</a>';
      });
      html += '</div>';
    }
    html += '<div class="foot"><span>' + MF.esc(world.name || 'Chronica') + ' · ' + MF.esc(MF.t('энциклопедия мира')) + '</span>' +
      '<span>' + MF.esc(MF.formatDate(new Date().toISOString())) + ' · Chronica</span></div></div></body></html>';
    return html;
  }

  function siteIndex(entries, slugs) {
    const world = MF.state.data.world || {};
    const counts = {
      chars: entries.filter(function (e) { return e.type === 'character'; }).length,
      places: entries.filter(function (e) { return e.type === 'location' || e.type === 'region'; }).length,
      lore: entries.filter(function (e) { return e.type === 'lore'; }).length,
      events: entries.filter(function (e) { return e.type === 'event'; }).length
    };
    const cats = categoryCounts(entries).slice(0, 12);
    const items = entries.map(function (entry) {
      return {
        t: entry.name,
        u: slugs[entry.key],
        k: kindLabel(entry),
        l: entry.letter,
        s: excerpt(leadOf(entry), 160)
      };
    });
    /* Буквы берём из самих статей: в мире могут соседствовать русские и латинские имена */
    const presentLetters = {};
    entries.forEach(function (entry) { if (entry.letter) presentLetters[entry.letter] = true; });
    const letters = Object.keys(presentLetters).sort(function (a, b) {
      return a.localeCompare(b, MF.LANG === 'en' ? 'en' : 'ru');
    });
    let html = siteHead(world, MF.t('Заглавная'), false);
    html += '<section class="hero"><div class="kicker">' + MF.esc(MF.t('Энциклопедия мира')) + '</div>' +
      '<h1>' + MF.esc(world.name || MF.t('Мой мир')) + '</h1>' +
      (world.tagline ? '<p class="lede">' + MF.esc(world.tagline) + '</p>' : '') +
      '<div class="stats"><div><b>' + entries.length + '</b><span>' + MF.esc(MF.t('статей')) + '</span></div>' +
      '<div><b>' + counts.chars + '</b><span>' + MF.esc(MF.t('героев')) + '</span></div>' +
      '<div><b>' + counts.places + '</b><span>' + MF.esc(MF.t('земель')) + '</span></div>' +
      '<div><b>' + counts.lore + '</b><span>' + MF.esc(MF.t('преданий')) + '</span></div>' +
      '<div><b>' + counts.events + '</b><span>' + MF.esc(MF.t('событий')) + '</span></div></div></section>';
    if (cats.length) {
      html += '<div class="cards">';
      cats.forEach(function (cat) {
        html += '<a class="card" href="categories.html#' + slugify(cat.label) + '"><b>' + MF.esc(cat.text) + '</b><span>' + cat.count + ' · ' + MF.esc(cat.hint) + '</span></a>';
      });
      html += '</div>';
    }
    html += '<div class="search"><input id="q" type="search" placeholder="' + MF.esc(MF.t('Найти статью…')) + '" aria-label="' + MF.esc(MF.t('Поиск')) + '"></div>' +
      '<div class="letters" id="letters">' + letters.map(function (letter) {
        return '<button type="button" data-letter="' + letter + '">' + letter + '</button>';
      }).join('') + '</div>' +
      '<ul class="list" id="wikiList"></ul>' +
      '<div class="foot"><span>' + MF.esc(world.name || 'Chronica') + ' · ' + MF.esc(MF.t('энциклопедия мира')) + '</span><span>' + MF.esc(MF.t('Собрано в Chronica')) + '</span></div>' +
      '<script>window.WIKI_ARTICLES = ' + JSON.stringify(items).replace(/<\//g, '<\\/') + ';</script>' +
      '<script>' +
      '(function(){var data=window.WIKI_ARTICLES||[];var q=document.getElementById("q");var list=document.getElementById("wikiList");var box=document.getElementById("letters");var letter="";' +
      'function esc(v){return String(v==null?"":v).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c];});}' +
      'function render(){var needle=(q.value||"").toLowerCase().trim();var out=data.filter(function(item){if(needle&&(item.t+" "+item.s).toLowerCase().indexOf(needle)===-1)return false;if(letter&&item.l!==letter)return false;return true;}).sort(function(a,b){return a.t.localeCompare(b.t,"ru");});' +
      'list.innerHTML=out.map(function(item){return "<li><a href=\\"articles/"+item.u+".html\\">"+esc(item.t)+"</a><span class=\\"k\\">"+esc(item.k)+"</span>"+(item.s?"<p>"+esc(item.s)+"</p>":"")+"</li>";}).join("")||"<li class=\\"empty\\">' + MF.esc(MF.t('Ничего не найдено')) + '</li>";}' +
      'q.addEventListener("input",render);box.addEventListener("click",function(e){var b=e.target.closest("button[data-letter]");if(!b)return;letter=b.getAttribute("data-letter")===letter?"":b.getAttribute("data-letter");Array.prototype.forEach.call(box.querySelectorAll("button"),function(x){x.classList.toggle("on",x.getAttribute("data-letter")===letter);});render();});render();})();' +
      '</script></div></body></html>';
    return html;
  }

  function siteCategories(entries, slugs) {
    const world = MF.state.data.world || {};
    const map = {};
    entries.forEach(function (entry) {
      categoriesOf(entry, true).forEach(function (label) {
        if (!map[label]) map[label] = [];
        map[label].push(entry);
      });
    });
    const labels = Object.keys(map).sort(function (a, b) { return map[b].length - map[a].length; });
    let html = siteHead(world, MF.t('Категории'), false);
    html += '<h1 style="margin-top:6px">' + MF.esc(MF.t('Категории')) + '</h1><div class="rule"></div>';
    labels.forEach(function (label) {
      html += '<h2 id="' + slugify(label) + '">' + MF.esc(MF.t(label)) + ' <span style="font-family:-apple-system,sans-serif;font-size:12px;color:#8a7c66">' + map[label].length + '</span></h2>' +
        '<ul class="list">' + map[label].sort(function (a, b) { return a.name.localeCompare(b.name, 'ru'); }).map(function (entry) {
          return '<li><a href="articles/' + slugs[entry.key] + '.html">' + MF.esc(entry.name) + '</a><span class="k">' + MF.esc(kindLabel(entry)) + '</span></li>';
        }).join('') + '</ul>';
    });
    html += '<div class="foot"><span>' + MF.esc(world.name || 'Chronica') + '</span><span>Chronica</span></div></div></body></html>';
    return html;
  }

  function buildWikiSite() {
    const entries = allEntries();
    const slugs = assignSlugs(entries);
    const files = [];
    const add = function (path, content) { files.push({ path: path, content: content }); };
    add('assets/wiki.css', siteCss());
    entries.forEach(function (entry) {
      add('articles/' + slugs[entry.key] + '.html', siteArticle(entry, slugs, entries));
    });
    add('categories.html', siteCategories(entries, slugs));
    add('index.html', siteIndex(entries, slugs));
    return { files: files, entries: entries };
  }
  MF.wikiBuildSite = buildWikiSite;

  MF.wikiExportSite = async function () {
    const built = buildWikiSite();
    if (!built.entries.length) { MF.toast(MF.t('Пока нечего выгружать'), MF.t('Создайте хотя бы одну статью.'), 'info'); return; }
    const world = MF.state.data.world || {};
    const name = 'wiki-' + slugify(world.name || 'chronica');
    if (!MF.isNative) {
      downloadBlob(siteSingle(built), name + '.html');
      return;
    }
    try {
      const result = await MF.invoke('exportWiki', { name: name, files: built.files }, { timeoutMs: 180000 });
      if (result && result.path) MF.toast(MF.t('Вики-сайт сохранён'), result.path + ' · ' + result.files + ' файлов', 'success');
    } catch (error) {
      MF.toast(MF.t('Не удалось выгрузить'), error.message || '', 'error');
    }
  };

  /* Один файл со всеми статьями — запасной вариант для браузера/мобильного */
  function siteSingle(built) {
    const world = MF.state.data.world || {};
    const entries = built.entries;
    const slugs = assignSlugs(entries);
    let html = siteHead(world, world.name || MF.t('Мой мир'), false);
    html += '<section class="hero"><div class="kicker">' + MF.esc(MF.t('Энциклопедия мира')) + '</div><h1>' + MF.esc(world.name || MF.t('Мой мир')) + '</h1>' +
      (world.tagline ? '<p class="lede">' + MF.esc(world.tagline) + '</p>' : '') + '</section>';
    entries.forEach(function (entry) {
      html += '<article id="' + slugs[entry.key] + '" style="border-bottom:1px solid #e7dbc5;padding-bottom:22px;margin-bottom:22px">';
      html += '<div class="kicker">' + MF.esc(kindLabel(entry)) + '</div><h2>' + MF.esc(entry.name) + '</h2>';
      const lead = leadOf(entry);
      if (lead) html += '<p class="lead">' + siteText(lead, slugs, false) + '</p>';
      sectionsOf(entry).forEach(function (section) {
        html += '<h3>' + MF.esc(MF.t(section.title)) + '</h3>' + siteText(section.text, slugs, false).split(/<br>/).map(function (line) { return '<p>' + line + '</p>'; }).join('');
      });
      html += '</article>';
    });
    html += '<div class="foot"><span>' + MF.esc(MF.t('Собрано в Chronica')) + '</span></div></div></body></html>';
    return html;
  }

  /* ---------- Обработчики ---------- */
  function handleAction(element) {
    const action = element.getAttribute('data-wiki');
    if (!action) return false;
    const type = element.getAttribute('data-type');
    const id = element.getAttribute('data-id');
    if (action === 'home') { MF.wikiHome(); return true; }
    if (action === 'list') { setView('list'); return true; }
    if (action === 'index') { setView('index'); return true; }
    if (action === 'activity') { setView('activity'); return true; }
    if (action === 'random') { MF.wikiRandom(); return true; }
    if (action === 'open') { MF.wikiOpen(type, id); return true; }
    if (action === 'category') { setCategory(element.getAttribute('data-cat') || ''); return true; }
    if (action === 'letter') {
      const w = wikiUi();
      w.letter = element.getAttribute('data-letter') || '';
      w.view = 'index';
      w.open = null;
      rerender();
      window.scrollTo({ top: 0, behavior: 'auto' });
      return true;
    }
    if (action === 'toc') { scrollToAnchor(element.getAttribute('data-anchor')); return true; }
    if (action === 'edit') { openWikiForm(type, id); return true; }
    if (action === 'new') { openWikiForm('character', '', element.getAttribute('data-name') || ''); return true; }
    if (action === 'card') {
      if (type === 'dndSheet' && MF.openDndSheetForm) MF.openDndSheetForm(id);
      else if (MF.openEntity) MF.openEntity(type, id);
      return true;
    }
    if (action === 'export') { MF.wikiExportArticle(type, id); return true; }
    if (action === 'export-site') { MF.wikiExportSite(); return true; }
    if (action === 'export-all') { MF.wikiExportAll(); return true; }
    if (action === 'print') { MF.printWiki(type, id); return true; }
    if (action === 'orphans' || action === 'redlinks' || action === 'nodesc') { setView(action); return true; }
    return false;
  }

  document.addEventListener('click', function (event) {
    /* Упоминания внутри вики ведут в статьи, а не в боковую карточку */
    const mention = event.target && event.target.closest ? event.target.closest('[data-action="open-mention"]') : null;
    if (mention && MF.state.page === 'wiki') {
      event.preventDefault();
      event.stopPropagation();
      MF.wikiOpen(mention.getAttribute('data-kind'), mention.getAttribute('data-id'));
      return;
    }
    const target = event.target && event.target.closest ? event.target.closest('[data-wiki]') : null;
    if (target) {
      event.preventDefault();
      handleAction(target);
      return;
    }
    const save = event.target.closest ? event.target.closest('[data-wiki-save]') : null;
    if (save) { event.preventDefault(); saveWikiArticle(save); return; }
    const remove = event.target.closest ? event.target.closest('[data-wiki-delete]') : null;
    if (remove) { event.preventDefault(); deleteWikiArticle(remove); return; }
  });

  document.addEventListener('input', function (event) {
    const input = event.target;
    if (!input || !input.hasAttribute || !input.hasAttribute('data-wiki-search')) return;
    const w = wikiUi();
    w.q = input.value || '';
    refreshRows();
  });

  MF.bindWikiPage = function () {
    /* Всё через делегирование: отдельные обработчики не нужны. */
  };
})();
