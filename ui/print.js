/* =========================================================
   Chronica — печать карточек и летописи
   ========================================================= */
(function () {
  'use strict';
  const MF = window.MF;

  function text(value) {
    return MF.esc(MF.stripMentions(String(value || ''))).replace(/\r?\n/g, '<br>');
  }

  function block(title, value) {
    if (!value) return '';
    return '<section class="print-block"><h3>' + MF.esc(title) + '</h3><p>' + text(value) + '</p></section>';
  }

  function facts(rows) {
    const list = rows.filter(function (row) { return row && row[1] !== '' && row[1] !== null && row[1] !== undefined && row[1] !== '-'; });
    if (!list.length) return '';
    return '<dl class="print-facts">' + list.map(function (row) {
      return '<div><dt>' + MF.esc(row[0]) + '</dt><dd>' + text(row[1]) + '</dd></div>';
    }).join('') + '</dl>';
  }

  function characterHtml(character) {
    const tree = (MF.state.data.trees || []).find(function (item) { return item.id === character.treeId; });
    const family = [];
    const father = character.fatherId ? MF.getCharacter(character.fatherId) : null;
    const mother = character.motherId ? MF.getCharacter(character.motherId) : null;
    MF.spousesOf(character).forEach(function (spouse) { family.push('супруг(а): ' + spouse.name); });
    MF.childrenOf(character.id).forEach(function (child) { family.push('ребёнок: ' + child.name); });
    if (father) family.push('отец: ' + father.name);
    if (mother) family.push('мать: ' + mother.name);
    const relations = MF.relationsOf(character.id).map(function (entry) {
      const meta = MF.RELATION_TYPES[entry.type] || MF.RELATION_TYPES.friend;
      return MF.t(meta.label) + ': ' + entry.other.name + (entry.note ? ' — ' + entry.note : '');
    });
    const factsRows = [
      ['Роль', character.role], ['Возраст', character.age], ['Статус', character.status],
      ['Раса', MF.raceName(character)], ['Пол', character.gender],
      ['Дата рождения', MF.characterDate(character, 'birth')], ['Дата смерти', MF.characterDate(character, 'death')],
      ['Место рождения', character.birthplace], ['Занятие', character.occupation], ['Вера', character.faith], ['Языки', character.languages],
      ['Рост', character.height], ['Вес', character.weight], ['Телосложение', character.build],
      ['Цвет глаз', character.eyes], ['Цвет волос', character.hair], ['Кожа', character.skin],
      ['Особые приметы', character.distinguishing], ['Голос', character.voice], ['Одежда и стиль', character.attire],
      ['Древо', tree ? MF.t(tree.name) : '']
    ];
    return '<article class="print-doc"><header class="print-head"><div class="print-kicker">' + MF.esc(MF.getAppName()) + '</div>' +
      '<h1>' + MF.esc(character.name) + '</h1>' +
      (character.title ? '<p class="print-subtitle">' + MF.esc(character.title) + '</p>' : '') +
      '<p class="print-meta">' + MF.esc([MF.raceName(character), character.status, tree ? MF.t(tree.name) : ''].filter(Boolean).join(' · ')) + '</p></header>' +
      facts(factsRows) +
      block('История', character.description) +
      block('Характер', character.personality) +
      block('Внешность', character.appearance) +
      block('Страхи', character.fears) +
      block('Цели', character.goals) +
      block('Тайна', character.secret) +
      block('Привычки', character.habits) +
      block('Семья', family.join('\n')) +
      block('Отношения', relations.join('\n')) +
      (character.quote ? '<blockquote class="print-quote">«' + text(character.quote) + '»</blockquote>' : '') +
      '<footer class="print-foot">' + MF.esc(MF.getAppName()) + ' · ' + MF.esc(MF.state.data.world.name || '') + '</footer></article>';
  }

  function eventHtml(event) {
    const type = MF.EVENT_TYPES[event.type] || MF.EVENT_TYPES.other;
    const place = MF.getLocation(event.locationId);
    const people = (event.participantIds || []).map(function (id) { return MF.characterName(id); }).filter(Boolean);
    return '<article class="print-doc"><header class="print-head"><div class="print-kicker">' + MF.esc(type.label) + '</div><h1>' + MF.esc(event.title) + '</h1>' +
      '<p class="print-subtitle">' + MF.esc(MF.eventDateLabel(event) || 'Дата не указана') + (event.era ? ' · ' + MF.esc(event.era) : '') + '</p></header>' +
      facts([['Место', place ? place.name : ''], ['Участники', people.join(', ')]]) +
      block('Что произошло', event.description) +
      '<footer class="print-foot">' + MF.esc(MF.state.data.world.name || '') + '</footer></article>';
  }

  function worldHtml() {
    const data = MF.state.data;
    const world = data.world;
    const characters = data.characters.map(function (character) {
      return '<div class="print-line"><strong>' + MF.esc(character.name) + '</strong>' +
        (character.title ? ' — ' + MF.esc(character.title) : '') +
        '<br><span>' + MF.esc([character.role, character.age, MF.raceName(character)].filter(Boolean).join(' · ')) + '</span>' +
        (character.description ? '<p>' + text(MF.clampText(character.description, 420)) + '</p>' : '') + '</div>';
    }).join('');
    const events = data.events.slice().sort(function (a, b) {
      return (MF.eventYearValue(a) || 0) - (MF.eventYearValue(b) || 0);
    }).map(function (event) {
      return '<div class="print-line"><strong>' + MF.esc(event.title) + '</strong> <span>(' + MF.esc(MF.eventDateLabel(event) || '—') + ')</span>' +
        (event.description ? '<p>' + text(MF.clampText(event.description, 320)) + '</p>' : '') + '</div>';
    }).join('');
    const places = data.locations.map(function (location) {
      return '<div class="print-line"><strong>' + MF.esc(location.name) + '</strong>' + (location.description ? '<p>' + text(MF.clampText(location.description, 220)) + '</p>' : '') + '</div>';
    }).join('');
    const factions = data.factions.map(function (faction) {
      return '<div class="print-line"><strong>' + MF.esc(faction.name) + '</strong>' + (faction.description ? '<p>' + text(MF.clampText(faction.description, 220)) + '</p>' : '') + '</div>';
    }).join('');
    const lore = data.lore.map(function (article) {
      return '<div class="print-line"><strong>' + MF.esc(article.title) + '</strong>' + (article.summary ? '<p>' + text(MF.clampText(article.summary, 240)) + '</p>' : '') + '</div>';
    }).join('');
    return '<article class="print-doc print-world"><header class="print-head"><div class="print-kicker">' + MF.esc(MF.getAppName()) + '</div>' +
      '<h1>' + MF.esc(world.name || 'Мир') + '</h1>' + (world.tagline ? '<p class="print-subtitle">' + MF.esc(world.tagline) + '</p>' : '') +
      '<p class="print-meta">' + MF.esc([world.genre, world.era, world.currentYear].filter(Boolean).join(' · ')) + '</p></header>' +
      block('О мире', world.description) +
      '<section class="print-block"><h2>Герои</h2>' + (characters || '<p>Пока нет героев.</p>') + '</section>' +
      '<section class="print-block"><h2>Хронология</h2>' + (events || '<p>Пока нет событий.</p>') + '</section>' +
      '<section class="print-block"><h2>Земли</h2>' + (places || '<p>Пока нет локаций.</p>') + '</section>' +
      '<section class="print-block"><h2>Фракции</h2>' + (factions || '<p>Пока нет фракций.</p>') + '</section>' +
      '<section class="print-block"><h2>Лор</h2>' + (lore || '<p>Пока нет статей.</p>') + '</section>' +
      '<footer class="print-foot">' + MF.esc(world.name || '') + ' · ' + MF.esc(MF.getAppName()) + '</footer></article>';
  }

  function run(html) {
    if (!html) return;
    const existing = document.querySelector('.print-root');
    if (existing) existing.remove();
    const root = document.createElement('div');
    root.className = 'print-root';
    root.innerHTML = html;
    document.body.appendChild(root);
    document.body.classList.add('print-mode');
    const cleanup = function () {
      document.body.classList.remove('print-mode');
      if (root.parentNode) root.remove();
    };
    window.addEventListener('afterprint', cleanup, { once: true });
    setTimeout(function () {
      try { window.print(); } catch (e) { MF.toast('Печать недоступна', 'Откройте приложение в Windows.', 'info'); cleanup(); return; }
      setTimeout(cleanup, 1500);
    }, 80);
  }

  MF.printCharacter = function (id) {
    const character = MF.getCharacter(id);
    if (character) run(characterHtml(character));
  };
  MF.printEvent = function (id) {
    const event = MF.getEntity('event', id);
    if (event) run(eventHtml(event));
  };
  MF.printWorld = function () { run(worldHtml()); };
  /* Печать произвольной разметки в стиле документов Chronica (вики, статьи) */
  MF.printHtml = run;
})();
