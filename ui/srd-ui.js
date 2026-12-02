/* =========================================================
   Chronica — SRD 5.2 reference, game table and dice
   ========================================================= */
(function () {
  'use strict';
  const MF = window.MF;

  const SCHOOLS = {
    abjuration: 'Ограждение',
    conjuration: 'Вызов',
    divination: 'Прорицание',
    enchantment: 'Очарование',
    evocation: 'Воплощение',
    illusion: 'Иллюзия',
    necromancy: 'Некромантия',
    transmutation: 'Преобразование'
  };
  const CATS = [
    { id: 'spells', label: 'Заклинания', icon: 'i-spell-evocation' },
    { id: 'monsters', label: 'Бестиарий', icon: 'i-shield' },
    { id: 'classes', label: 'Классы', icon: 'i-users' },
    { id: 'species', label: 'Народы', icon: 'i-race' },
    { id: 'backgrounds', label: 'Предыстории', icon: 'i-book' },
    { id: 'feats', label: 'Черты', icon: 'i-feather' }
  ];
  const CLASS_RU = {
    barbarian: 'Варвар', bard: 'Бард', cleric: 'Жрец', druid: 'Друид',
    fighter: 'Воин', monk: 'Монах', paladin: 'Паладин', ranger: 'Следопыт',
    rogue: 'Плут', sorcerer: 'Чародей', warlock: 'Колдун', wizard: 'Волшебник'
  };

  function ui() { return MF.state.ui = MF.state.ui || {}; }
  function data() { return MF.state.data || {}; }
  function sheets() { return data().dndSheets || []; }

  MF.loadSrd = function () {
    if (MF.SRD) return Promise.resolve(MF.SRD);
    if (MF.state.srdLoading) return MF.state.srdLoading;
    MF.state.srdLoading = new Promise(function (resolve, reject) {
      const script = document.createElement('script');
      script.src = 'srd.js';
      script.async = true;
      script.onload = function () {
        if (MF.SRD) {
          MF.state.srdError = '';
          resolve(MF.SRD);
        } else {
          reject(new Error('SRD data is empty'));
        }
      };
      script.onerror = function () { reject(new Error('SRD data failed to load')); };
      document.head.appendChild(script);
    }).catch(function (error) {
      MF.state.srdError = error && error.message ? error.message : 'SRD data failed to load';
      throw error;
    });
    return MF.state.srdLoading;
  };

  function classLabel(slug) {
    const found = (MF.SRD && MF.SRD.classes || []).find(function (entry) {
      return entry.id === 'class_' + slug;
    });
    return found ? found.name : (CLASS_RU[slug] || slug);
  }

  function itemTitle(item) { return item.name || 'Без названия'; }

  function spellMeta(item) {
    const bits = [item.levelLabel || SCHOOLS[item.school] || item.school];
    if (item.ritual) bits.push('ритуал');
    if (item.concentration) bits.push('концентрация');
    return bits.join(' · ');
  }

  function iconFor(cat, item) {
    if (cat === 'spells') return item.icon || 'i-spell-evocation';
    if (cat === 'monsters') return 'i-spell-necromancy';
    if (cat === 'classes') return 'i-users';
    if (cat === 'species') return 'i-race';
    if (cat === 'backgrounds') return 'i-book';
    return 'i-feather';
  }

  function filteredItems(cat) {
    const state = ui();
    const all = (MF.SRD && MF.SRD[cat]) || [];
    const query = String(state.srdQuery || '').trim().toLowerCase();
    return all.filter(function (item) {
      if (cat === 'spells') {
        if (state.srdLevel && state.srdLevel !== 'all' && String(item.level) !== String(state.srdLevel)) return false;
        if (state.srdSchool && state.srdSchool !== 'all' && item.school !== state.srdSchool) return false;
        if (state.srdClass && state.srdClass !== 'all' && (!item.classes || item.classes.indexOf(state.srdClass) === -1)) return false;
      }
      if (!query) return true;
      const hay = [item.name, item.type, item.levelLabel, item.cr, item.schoolRu].filter(Boolean).join(' ').toLowerCase();
      return hay.indexOf(query) !== -1;
    }).sort(function (a, b) {
      if (cat === 'spells' && a.level !== b.level) return a.level - b.level;
      return String(a.name).localeCompare(String(b.name), 'ru');
    });
  }

  function metaFor(cat, item) {
    if (cat === 'spells') return spellMeta(item);
    if (cat === 'monsters') return [item.type, item.cr ? 'CR ' + item.cr : ''].filter(Boolean).join(' · ');
    if (cat === 'classes') return [item.hit, item.saves].filter(Boolean).join(' · ');
    if (cat === 'species') return (item.sections || []).length ? (item.sections[0].title || '') : '';
    if (cat === 'backgrounds') return item.skills || '';
    return item.prereq || '';
  }

  function abilityGrid(monster) {
    const labels = { str: 'СИЛ', dex: 'ЛОВ', con: 'ТЕЛ', int: 'ИНТ', wis: 'МДР', cha: 'ХАР' };
    return '<div class="srd-abilities">' + Object.keys(labels).map(function (key) {
      const score = (monster.abilities || {})[key] || 10;
      return '<span><b>' + labels[key] + '</b><strong>' + score + '</strong><small>' + MF.dndModifier(score) + '</small></span>';
    }).join('') + '</div>';
  }

  function detailFor(cat, item) {
    if (!item) return '<div class="srd-detail-empty">' + MF.icon('i-book') + '<p>Выберите запись в списке.</p></div>';
    let html = '<header class="srd-detail-head"><span class="srd-icon srd-icon--detail">' + MF.icon(iconFor(cat, item)) + '</span>' +
      '<div><h2>' + MF.esc(itemTitle(item)) + '</h2><p>' + MF.esc(metaFor(cat, item)) + '</p></div></header>';

    if (cat === 'spells') {
      const chips = [
        ['Время', item.casting], ['Дистанция', item.range], ['Компоненты', item.components], ['Длительность', item.duration]
      ].filter(function (row) { return row[1]; }).map(function (row) {
        return '<span><b>' + row[0] + '</b>' + MF.esc(row[1]) + '</span>';
      }).join('');
      html += '<div class="srd-meta">' + chips + '</div>';
      if (item.classes && item.classes.length) {
        html += '<div class="srd-classes">' + item.classes.map(function (slug) {
          return '<span class="badge">' + MF.esc(classLabel(slug)) + '</span>';
        }).join('') + '</div>';
      }
      html += '<div class="srd-body">' + (item.textHtml || '') + '</div>';
      if (item.higherHtml) html += '<div class="srd-body srd-higher"><h3>На более высоких уровнях</h3>' + item.higherHtml + '</div>';
      if (sheets().length) {
        html += '<div class="srd-add-row"><label class="field-label" for="srdSpellSheet">Добавить в лист</label>' +
          '<select class="select-compact" id="srdSpellSheet"><option value="">Выберите лист…</option>' +
          sheets().map(function (sheet) { return '<option value="' + MF.esc(sheet.id) + '">' + MF.esc(sheet.name) + '</option>'; }).join('') +
          '</select><button class="btn btn-soft btn-sm" type="button" data-rpg-add-spell="' + MF.esc(item.id) + '">' + MF.icon('i-plus') + 'В лист</button></div>';
      }
    } else if (cat === 'monsters') {
      html += '<div class="srd-statline">' +
        '<span><b>КД</b>' + MF.esc(item.ac || '—') + '</span>' +
        '<span><b>Хиты</b>' + MF.esc(item.hp || '—') + '</span>' +
        '<span><b>Скорость</b>' + MF.esc(item.speed || '—') + '</span>' +
        '<span><b>CR</b>' + MF.esc(item.cr || '—') + '</span></div>' + abilityGrid(item);
      const extra = [['Навыки', item.skills], ['Чувства', item.senses], ['Языки', item.languages]].filter(function (row) { return row[1]; });
      if (extra.length) html += '<div class="srd-meta">' + extra.map(function (row) {
        return '<span><b>' + row[0] + '</b>' + MF.esc(row[1]) + '</span>';
      }).join('') + '</div>';
      html += (item.sections || []).map(function (section) {
        return '<section class="srd-body"><h3>' + MF.esc(section.title) + '</h3>' + section.text + '</section>';
      }).join('');
    } else if (cat === 'classes') {
      html += '<div class="srd-meta">' +
        [['Кость хитов', item.hit], ['Спасброски', item.saves], ['Броня', item.armor], ['Оружие', item.weapons], ['Инструменты', item.tools], ['Навыки', item.skills]]
          .filter(function (row) { return row[1]; }).map(function (row) {
            return '<span><b>' + row[0] + '</b>' + MF.esc(row[1]) + '</span>';
          }).join('') + '</div>';
      html += (item.sections || []).map(function (section) {
        return '<section class="srd-body"><h3>' + MF.esc(section.title) + '</h3>' + section.text + '</section>';
      }).join('');
    } else if (cat === 'species') {
      if (item.intro) html += '<div class="srd-body">' + MF.esc(item.intro) + '</div>';
      html += (item.sections || []).map(function (section) {
        return '<section class="srd-body"><h3>' + MF.esc(section.title) + '</h3>' + section.text + '</section>';
      }).join('');
    } else if (cat === 'backgrounds') {
      html += '<div class="srd-meta">' +
        [['Навыки', item.skills], ['Языки', item.languages], ['Снаряжение', item.equipment]]
          .filter(function (row) { return row[1]; }).map(function (row) {
            return '<span><b>' + row[0] + '</b>' + MF.esc(row[1]) + '</span>';
          }).join('') + '</div>';
      html += '<div class="srd-body">' + (item.text || '') + '</div>';
      if (item.featureTitle) html += '<section class="srd-body"><h3>' + MF.esc(item.featureTitle) + '</h3>' + (item.featureText || '') + '</section>';
    } else {
      if (item.prereq) html += '<div class="srd-meta"><span><b>Требование</b>' + MF.esc(item.prereq) + '</span></div>';
      html += '<div class="srd-body">' + (item.text || '') + '</div>';
    }
    return html;
  }

  MF.renderSrdCompendium = function () {
    if (MF.state.srdError) {
      return '<div class="rpg-section srd-shell"><div class="srd-loading">' + MF.icon('i-alert') +
        '<p>Не удалось загрузить справочник SRD.</p><button class="btn btn-soft btn-sm" data-rpg-retry-srd>Повторить</button></div></div>';
    }
    if (!MF.SRD) {
      MF.loadSrd().then(function () {
        if (MF.state.page === 'rpg' && MF.state.ui.rpgTab === 'compendium') MF.renderCurrentPage({ keepScroll: true });
      }).catch(function () {});
      return '<div class="rpg-section srd-shell"><div class="srd-loading">' + MF.icon('i-hourglass') +
        '<p>Загружаем справочник SRD 5.2…</p><small>Это может занять секунду.</small></div></div>';
    }

    const state = ui();
    if (!state.srdCategory) state.srdCategory = 'spells';
    if (!state.srdLevel) state.srdLevel = 'all';
    if (!state.srdSchool) state.srdSchool = 'all';
    if (!state.srdClass) state.srdClass = 'all';
    if (!state.srdLimit) state.srdLimit = 60;
    const cat = state.srdCategory || 'spells';
    const items = filteredItems(cat);
    const visible = items.slice(0, state.srdLimit);
    let selected = items.find(function (item) { return item.id === state.srdDetail; }) || items[0];
    if (selected) state.srdDetail = selected.id;

    const cats = CATS.map(function (entry) {
      const count = (MF.SRD[entry.id] || []).length;
      return '<button type="button" class="srd-cat' + (cat === entry.id ? ' is-active' : '') + '" data-rpg-srd-cat="' + entry.id + '">' +
        MF.icon(entry.icon) + '<span>' + entry.label + '</span><b>' + count + '</b></button>';
    }).join('');

    let filters = '';
    if (cat === 'spells') {
      filters = '<select class="select-compact" id="srdLevel" aria-label="Уровень"><option value="all">Все уровни</option>' +
        '<option value="0"' + (state.srdLevel === '0' ? ' selected' : '') + '>Заговоры</option>' +
        [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (level) {
          return '<option value="' + level + '"' + (String(state.srdLevel) === String(level) ? ' selected' : '') + '>' + level + '-й уровень</option>';
        }).join('') + '</select>' +
        '<select class="select-compact" id="srdSchool" aria-label="Школа"><option value="all">Все школы</option>' +
        Object.keys(SCHOOLS).map(function (key) {
          return '<option value="' + key + '"' + (state.srdSchool === key ? ' selected' : '') + '>' + SCHOOLS[key] + '</option>';
        }).join('') + '</select>' +
        '<select class="select-compact" id="srdClass" aria-label="Класс"><option value="all">Все классы</option>' +
        (MF.SRD.classes || []).map(function (entry) {
          const slug = entry.id.replace('class_', '');
          return '<option value="' + MF.esc(slug) + '"' + (state.srdClass === slug ? ' selected' : '') + '>' + MF.esc(entry.name) + '</option>';
        }).join('') + '</select>';
    }

    const list = visible.length ? visible.map(function (item) {
      return '<button type="button" class="srd-item' + (selected && selected.id === item.id ? ' is-active' : '') + '" data-rpg-srd-item="' + MF.esc(item.id) + '">' +
        '<span class="srd-icon srd-icon--' + MF.esc(cat === 'spells' ? item.school : cat) + '">' + MF.icon(iconFor(cat, item)) + '</span>' +
        '<span class="srd-item-copy"><strong>' + MF.esc(itemTitle(item)) + '</strong><small>' + MF.esc(metaFor(cat, item)) + '</small></span></button>';
    }).join('') : '<div class="rpg-empty">Ничего не найдено.</div>';

    return '<div class="rpg-section srd-shell"><div class="srd-cats">' + cats + '</div>' +
      '<div class="srd-toolbar"><div class="srd-search"><input class="input" id="srdSearch" value="' + MF.esc(state.srdQuery || '') + '" placeholder="Поиск по справочнику…" aria-label="Поиск по справочнику"><button class="btn btn-soft btn-sm" data-rpg-srd-search>' + MF.icon('i-search') + '</button></div>' +
      filters + '<span class="srd-count">' + visible.length + ' из ' + items.length + '</span></div>' +
      '<div class="srd-layout"><div class="srd-list">' + list + (items.length > visible.length ? '<button type="button" class="btn btn-ghost btn-sm srd-more" data-rpg-srd-more>Показать ещё</button>' : '') + '</div><article class="srd-detail">' + detailFor(cat, selected) + '</article></div>' +
      '<p class="srd-source">SRD 5.2.1 © Wizards of the Coast, CC-BY-4.0. Источник: sycarion/5e-2024-SRD. Перевод и адаптация для Chronica.</p></div>';
  };

  function tableCard(sheet) {
    const abilities = sheet.abilities || {};
    const dex = Number(abilities.dex) || 10;
    const hpMax = Math.max(0, Number(sheet.hpMax) || 0);
    const hpNow = Math.max(0, Number(sheet.hpCurrent != null ? sheet.hpCurrent : hpMax) || 0);
    const pct = hpMax ? Math.min(100, Math.round(hpNow / hpMax * 100)) : 0;
    const mini = ['str', 'dex', 'con', 'int', 'wis', 'cha'].map(function (key) {
      return '<span><b>' + key.toUpperCase() + '</b>' + (abilities[key] || 10) + '<small>' + MF.dndModifier(abilities[key] || 10) + '</small></span>';
    }).join('');
    return '<article class="rpg-party-card"><header><div><strong>' + MF.esc(sheet.name) + '</strong><small>' +
      MF.esc([MF.dndClassLabel(sheet.className), sheet.species, sheet.level ? 'ур. ' + sheet.level : ''].filter(Boolean).join(' · ')) + '</small></div>' +
      '<span class="rpg-party-ac">КД <b>' + MF.esc(sheet.ac || '—') + '</b></span></header>' +
      '<div class="rpg-party-hp"><span><b>' + hpNow + '</b> / ' + hpMax + ' хитов</span><div><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="rpg-party-abilities">' + mini + '</div>' +
      (sheet.spells ? '<p class="rpg-party-spells">' + MF.esc(String(sheet.spells).split('\n').filter(Boolean).slice(0, 3).join(' · ')) + '</p>' : '') +
      '<footer><button class="btn btn-soft btn-sm" type="button" data-action="edit-dnd-sheet" data-id="' + MF.esc(sheet.id) + '">' + MF.icon('i-edit') + 'Открыть лист</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-rpg-table-init="' + MF.esc(sheet.id) + '">' + MF.icon('i-swords') + 'В инициативу</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-rpg-table-d20="' + MF.esc(sheet.id) + '">d20 ' + MF.dndModifier(dex) + '</button></footer></article>';
  }

  MF.renderGameTable = function () {
    const list = sheets();
    return '<div class="rpg-section rpg-table"><div class="section-heading"><h2 class="section-title">' + MF.icon('i-users') + 'Игровой стол</h2>' +
      '<div class="rpg-table-actions"><button class="btn btn-soft btn-sm" data-rpg-party-init>' + MF.icon('i-swords') + 'Инициатива всем</button>' +
      '<button class="btn btn-primary btn-sm" data-action="new-dnd-sheet">' + MF.icon('i-plus') + 'Новый лист</button></div></div>' +
      '<p class="rpg-table-hint">Здесь собраны все листы персонажей и противников. Откройте лист, добавьте бойца в инициативу или бросьте d20 с его модификатором Ловкости.</p>' +
      (list.length ? '<div class="rpg-party-grid">' + list.map(tableCard).join('') + '</div>' :
        '<div class="empty-state"><div class="empty-medallion">' + MF.icon('i-users') + '</div><h2 class="empty-title">Стол пока пуст</h2><p class="empty-text">Создайте лист персонажа, чтобы видеть его за столом.</p><button class="btn btn-primary" data-action="new-dnd-sheet">' + MF.icon('i-plus') + 'Новый лист</button></div>') +
      '</div>';
  };

  function diceHistoryHtml(history) {
    if (!history.length) return '<div class="rpg-empty">Броски появятся здесь.</div>';
    return history.slice(0, 30).map(function (entry) {
      return '<div class="rpg-dice-row"><div><strong>' + MF.esc(entry.formula) + '</strong><small>' + MF.esc(entry.detail) + '</small></div><b>' + MF.esc(entry.total) + '</b></div>';
    }).join('');
  }

  MF.renderRpgDice = function () {
    const history = MF.state.diceHistory || [];
    const last = ui().rpgDiceLast;
    return '<div class="rpg-dice-layout"><section class="rpg-section rpg-dice-panel"><div class="section-heading"><h2 class="section-title">' + MF.icon('i-dice') + 'Кости</h2><span class="rpg-round">D&D</span></div>' +
      '<div class="rpg-die-grid">' + [4, 6, 8, 10, 12, 20, 100].map(function (sides) {
        return '<button class="rpg-die" type="button" data-rpg-die="' + sides + '"><b>d' + sides + '</b><small>' + (sides === 20 ? 'проверка' : 'урон') + '</small></button>';
      }).join('') + '</div>' +
      '<div class="rpg-dice-controls"><label class="form-field"><span class="field-label">Количество</span><input class="input" id="rpgDiceCount" type="number" min="1" max="20" value="1"></label>' +
      '<label class="form-field"><span class="field-label">Модификатор</span><input class="input" id="rpgDiceMod" type="number" value="0"></label>' +
      '<label class="form-field"><span class="field-label">Режим</span><select class="select" id="rpgDiceMode"><option value="normal">Обычный</option><option value="adv">Преимущество</option><option value="dis">Помеха</option></select></label></div>' +
      '<div class="rpg-dice-formula"><input class="input" id="rpgDiceFormula" placeholder="2d6+3" aria-label="Формула броска"><button class="btn btn-primary btn-sm" type="button" data-rpg-roll-formula>Бросить</button></div>' +
      '<div class="rpg-dice-result" id="rpgDiceResult">' + (last ? '<strong>' + MF.esc(last.total) + '</strong><span>' + MF.esc(last.formula) + ' · ' + MF.esc(last.detail) + '</span>' : '<span>Бросьте кость или введите формулу.</span>') + '</div></section>' +
      '<aside class="rpg-section rpg-dice-history"><div class="section-heading"><h2 class="section-title">' + MF.icon('i-hourglass') + 'История</h2>' +
      (history.length ? '<button class="btn btn-ghost btn-sm" data-rpg-clear-dice>Очистить</button>' : '') + '</div><div id="rpgDiceHistory">' + diceHistoryHtml(history) + '</div></aside></div>';
  };

  function saveDiceHistory() {
    try { localStorage.setItem('mifarium.diceHistory', JSON.stringify((MF.state.diceHistory || []).slice(0, 30))); } catch (e) {}
  }

  function paintDice(result) {
    const box = MF.$('#rpgDiceResult');
    if (box) box.innerHTML = '<strong>' + MF.esc(result.total) + '</strong><span>' + MF.esc(result.formula) + ' · ' + MF.esc(result.detail) + '</span>';
    const history = MF.$('#rpgDiceHistory');
    if (history) history.innerHTML = diceHistoryHtml(MF.state.diceHistory || []);
  }

  function rollDice(formula, mode) {
    const result = MF.dndRollFormula(formula, mode || 'normal');
    if (!result) {
      MF.toast('Проверьте формулу', 'Используйте формат 2d6+3 или d20.', 'error');
      return;
    }
    MF.state.dndSheet = MF.state.dndSheet || null;
    MF.state.diceHistory = MF.state.diceHistory || [];
    MF.state.diceHistory.unshift(result);
    MF.state.diceHistory = MF.state.diceHistory.slice(0, 30);
    ui().rpgDiceLast = result;
    saveDiceHistory();
    paintDice(result);
  }

  function addToInitiative(sheetIds, all) {
    const enc = data().rpg && data().rpg.encounter;
    if (!enc) return;
    enc.combatants = enc.combatants || [];
    if (all) enc.combatants = enc.combatants.filter(function (fighter) { return !fighter.sheetId; });
    const chosen = sheets().filter(function (sheet) { return all || sheetIds.indexOf(sheet.id) !== -1; });
    chosen.forEach(function (sheet) {
      const dex = Number((sheet.abilities || {}).dex) || 10;
      const mod = Math.floor((dex - 10) / 2);
      const roll = MF.dndRollFormula('1d20');
      enc.combatants.push({
        id: MF.uid('cb'), name: sheet.name, note: MF.dndClassLabel(sheet.className),
        initiative: (roll ? roll.total : 10) + mod,
        hp: Number(sheet.hpCurrent != null ? sheet.hpCurrent : sheet.hpMax) || 0,
        maxHp: Number(sheet.hpMax) || 0, sheetId: sheet.id
      });
    });
    enc.turn = 0;
    if (MF.saveNow) MF.saveNow().catch(function () {});
    MF.toast('Инициатива', chosen.length + ' бойцов добавлено.', 'success');
    if (MF.state.page === 'rpg') {
      MF.state.ui.rpgTab = 'initiative';
      MF.renderCurrentPage({ keepScroll: true });
    }
  }

  MF.bindSrdTools = function () {
    MF.$$('[data-rpg-srd-cat]').forEach(function (button) {
      button.addEventListener('click', function () {
        ui().srdCategory = button.getAttribute('data-rpg-srd-cat');
        ui().srdDetail = '';
        ui().srdQuery = '';
        ui().srdLevel = 'all';
        ui().srdSchool = 'all';
        ui().srdClass = 'all';
        ui().srdLimit = 60;
        MF.renderCurrentPage({ keepScroll: true });
      });
    });
    const search = MF.$('#srdSearch');
    const searchNow = function () {
      if (!search) return;
      ui().srdQuery = search.value || '';
      ui().srdDetail = '';
      ui().srdLimit = 60;
      MF.renderCurrentPage({ keepScroll: true });
    };
    if (search) {
      search.addEventListener('keydown', function (event) { if (event.key === 'Enter') { event.preventDefault(); searchNow(); } });
      search.addEventListener('change', searchNow);
    }
    const searchButton = MF.$('[data-rpg-srd-search]');
    if (searchButton) searchButton.addEventListener('click', searchNow);
    const level = MF.$('#srdLevel');
    if (level) level.addEventListener('change', function () { ui().srdLevel = level.value; ui().srdDetail = ''; ui().srdLimit = 60; MF.renderCurrentPage({ keepScroll: true }); });
    const school = MF.$('#srdSchool');
    if (school) school.addEventListener('change', function () { ui().srdSchool = school.value; ui().srdDetail = ''; ui().srdLimit = 60; MF.renderCurrentPage({ keepScroll: true }); });
    const klass = MF.$('#srdClass');
    if (klass) klass.addEventListener('change', function () { ui().srdClass = klass.value; ui().srdDetail = ''; ui().srdLimit = 60; MF.renderCurrentPage({ keepScroll: true }); });
    MF.$$('[data-rpg-srd-item]').forEach(function (button) {
      button.addEventListener('click', function () {
        ui().srdDetail = button.getAttribute('data-rpg-srd-item');
        MF.renderCurrentPage({ keepScroll: true });
        if (window.innerWidth <= 900) {
          window.setTimeout(function () {
            const detail = MF.$('.srd-detail');
            if (detail) detail.scrollIntoView({ block: 'start', behavior: 'smooth' });
          }, 40);
        }
      });
    });
    const retry = MF.$('[data-rpg-retry-srd]');
    if (retry) retry.addEventListener('click', function () {
      MF.state.srdError = '';
      MF.state.srdLoading = null;
      MF.renderCurrentPage({ keepScroll: true });
    });
    const more = MF.$('[data-rpg-srd-more]');
    if (more) more.addEventListener('click', function () {
      ui().srdLimit = (ui().srdLimit || 60) + 60;
      MF.renderCurrentPage({ keepScroll: true });
    });
    const addSpell = MF.$('[data-rpg-add-spell]');
    if (addSpell) addSpell.addEventListener('click', function () {
      const select = MF.$('#srdSpellSheet');
      const sheet = select && sheets().find(function (entry) { return entry.id === select.value; });
      const spell = (MF.SRD.spells || []).find(function (entry) { return entry.id === addSpell.getAttribute('data-rpg-add-spell'); });
      if (!sheet || !spell) { MF.toast('Выберите лист', 'Сначала создайте лист персонажа.', 'error'); return; }
      const current = String(sheet.spells || '');
      if (current.toLowerCase().indexOf(spell.name.toLowerCase()) !== -1) {
        MF.toast('Уже есть', 'Это заклинание уже записано в лист.', 'success');
        return;
      }
      sheet.spells = (current ? current.replace(/\s+$/, '') + '\n' : '') + spell.name;
      if (MF.saveNow) MF.saveNow().catch(function () {});
      MF.toast('Заклинание добавлено', spell.name + ' → ' + sheet.name, 'success');
    });

    MF.$$('[data-rpg-table-init]').forEach(function (button) {
      button.addEventListener('click', function () { addToInitiative([button.getAttribute('data-rpg-table-init')], false); });
    });
    const partyInit = MF.$('[data-rpg-party-init]');
    if (partyInit) partyInit.addEventListener('click', function () { addToInitiative([], true); });
    MF.$$('[data-rpg-table-d20]').forEach(function (button) {
      button.addEventListener('click', function () {
        const sheet = sheets().find(function (entry) { return entry.id === button.getAttribute('data-rpg-table-d20'); });
        if (!sheet) return;
        const dex = Number((sheet.abilities || {}).dex) || 10;
        const mod = Math.floor((dex - 10) / 2);
        const roll = MF.dndRollFormula('1d20' + (mod >= 0 ? '+' + mod : String(mod)));
        if (roll) MF.toast(sheet.name + ': d20', roll.total + ' (' + roll.detail + ')', 'success');
      });
    });

    MF.$$('[data-rpg-die]').forEach(function (button) {
      button.addEventListener('click', function () {
        const count = Number((MF.$('#rpgDiceCount') || {}).value) || 1;
        const mod = Number((MF.$('#rpgDiceMod') || {}).value) || 0;
        const mode = (MF.$('#rpgDiceMode') || {}).value || 'normal';
        const formula = count + 'd' + button.getAttribute('data-rpg-die') + (mod ? (mod > 0 ? '+' + mod : String(mod)) : '');
        rollDice(formula, mode);
      });
    });
    const formulaButton = MF.$('[data-rpg-roll-formula]');
    if (formulaButton) formulaButton.addEventListener('click', function () {
      const input = MF.$('#rpgDiceFormula');
      const mode = (MF.$('#rpgDiceMode') || {}).value || 'normal';
      rollDice(input ? input.value : '1d20', mode);
    });
    const formulaInput = MF.$('#rpgDiceFormula');
    if (formulaInput) formulaInput.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); const mode = (MF.$('#rpgDiceMode') || {}).value || 'normal'; rollDice(formulaInput.value, mode); }
    });
    const clear = MF.$('[data-rpg-clear-dice]');
    if (clear) clear.addEventListener('click', function () {
      MF.state.diceHistory = [];
      ui().rpgDiceLast = null;
      saveDiceHistory();
      MF.renderCurrentPage({ keepScroll: true });
    });
  };
})();
