/* =========================================================
   Chronica — мастерская мастера (НРИ)
   Статблоки, бой, инициатива, состояния, заметки сессий
   ========================================================= */
(function () {
  'use strict';
  const MF = window.MF;

  /* Состояния SRD 5.2: подсказка — краткая памятка, полный текст в справочнике */
  MF.DND_CONDITIONS = [
    { id: 'blinded', label: 'Ослеплён', rule: 'Не видит, помеха на свои атаки, по нему атакуют с преимуществом.' },
    { id: 'charmed', label: 'Очарован', rule: 'Не может атаковать очаровавшего, тот получает преимущество на социальные проверки.' },
    { id: 'deafened', label: 'Оглох', rule: 'Не слышит и автоматически проваливает проверки, которым нужен слух.' },
    { id: 'frightened', label: 'Испуган', rule: 'Помеха на проверки и атаки, пока источник страха в поле зрения.' },
    { id: 'grappled', label: 'Схвачен', rule: 'Скорость 0. Состояние снимается, если схвативший выходит из зоны.' },
    { id: 'incapacitated', label: 'Недееспособен', rule: 'Не может совершать действия и реакции.' },
    { id: 'invisible', label: 'Невидим', rule: 'По нему атакуют с помехой, его атаки с преимуществом.' },
    { id: 'paralyzed', label: 'Парализован', rule: 'Недееспособен, атаки в упор по нему — критические.' },
    { id: 'petrified', label: 'Окаменевший', rule: 'Превращён в камень, недееспособен, сопротивление всем видам урона.' },
    { id: 'poisoned', label: 'Отравлен', rule: 'Помеха на атаки и проверки характеристик.' },
    { id: 'prone', label: 'Сбит с ног', rule: 'Двигается ползком, атаки в упор с преимуществом, дальние — с помехой.' },
    { id: 'restrained', label: 'Опутан', rule: 'Скорость 0, помеха на атаки, по нему атакуют с преимуществом.' },
    { id: 'stunned', label: 'Оглушён', rule: 'Недееспособен, проваливает проверки Силы и Ловкости.' },
    { id: 'unconscious', label: 'Без сознания', rule: 'Недееспособен и лежит, атаки в упор по нему — критические.' },
    { id: 'exhaustion', label: 'Истощение', rule: 'Уровни истощения: штраф 2 × уровень на проверки, спасброски и атаки.' },
    { id: 'concentration', label: 'Концентрация', rule: 'Удерживает заклинание; при уроне — спасбросок Телосложения.' }
  ];

  MF.conditionMeta = conditionById;

  function conditionById(id) {
    return MF.DND_CONDITIONS.find(function (item) { return item.id === id; }) || null;
  }

  function encounter() {
    const data = MF.state.data;
    data.rpg = data.rpg || {};
    data.rpg.encounter = data.rpg.encounter || {};
    const enc = data.rpg.encounter;
    enc.combatants = Array.isArray(enc.combatants) ? enc.combatants : [];
    enc.round = Math.max(1, Number(enc.round) || 1);
    enc.turn = Math.max(0, Number(enc.turn) || 0);
    enc.combatants.forEach(function (fighter) {
      fighter.acted = !!fighter.acted;
      fighter.conditions = Array.isArray(fighter.conditions) ? fighter.conditions : [];
      fighter.hp = Number(fighter.hp) || 0;
      fighter.maxHp = Number(fighter.maxHp) || 0;
      fighter.initiative = Number(fighter.initiative) || 0;
    });
    return enc;
  }

  function sortedFighters(encounter) {
    return (encounter.combatants || []).slice().sort(function (a, b) {
      if (b.initiative !== a.initiative) return b.initiative - a.initiative;
      return String(a.name).localeCompare(String(b.name), 'ru');
    });
  }

  function d20() { return 1 + Math.floor(Math.random() * 20); }

  function abilityMod(score) {
    const value = Number(score);
    if (!Number.isFinite(value)) return 0;
    return Math.floor((value - 10) / 2);
  }

  /* Модификатор инициативы: из привязанного листа, иначе сохранённое значение */
  function initiativeMod(fighter) {
    if (fighter.sheetId) {
      const sheet = (MF.state.data.dndSheets || []).find(function (item) { return item.id === fighter.sheetId; });
      if (sheet) return abilityMod((sheet.abilities || {}).dex);
    }
    return Number(fighter.initMod) || 0;
  }

  function pushRoll(author, formula, total, detail) {
    const data = MF.state.data;
    data.rpg.table = data.rpg.table || {};
    const t = data.rpg.table;
    t.chat = Array.isArray(t.chat) ? t.chat : [];
    t.chat.push({
      id: MF.uid('msg'),
      at: MF.nowISO(),
      kind: 'roll',
      author: author,
      formula: formula,
      total: total,
      detail: detail || ''
    });
    t.chat = t.chat.slice(-200);
  }

  MF.rpgPushRoll = pushRoll;
  MF.rpgEncounter = encounter;
  MF.rpgRollInitiative = rollFor;
  MF.rpgSortedFighters = sortedFighters;

  /* Фишка на карте стола: персонаж из летописи или лист D&D */
  MF.rpgAddToken = function (options) {
    const opts = options || {};
    const data = MF.state.data;
    data.rpg = data.rpg || {};
    data.rpg.table = data.rpg.table || {};
    const t = data.rpg.table;
    t.tokens = Array.isArray(t.tokens) ? t.tokens : [];
    if (t.tokens.length >= 24) {
      MF.toast('Хватит фишек', 'На карте уже 24 фишки.', 'info');
      return null;
    }
    const token = {
      id: MF.uid('tok'),
      name: opts.name || MF.t('Фишка'),
      characterId: opts.characterId || '',
      sheetId: opts.sheetId || '',
      portrait: opts.portrait || '',
      hp: Number(opts.hp) || 0,
      maxHp: Number(opts.maxHp) || 0,
      ac: Number(opts.ac) || 0,
      isMonster: !!opts.isMonster,
      conditions: [],
      x: 50,
      y: 50
    };
    t.tokens.push(token);
    MF.saveNow().catch(function () {});
    MF.toast('Фишка на карте', token.name + ' — перетащите на нужное место.', 'success');
    return token;
  };
  function rollFor(fighter, announce) {
    const mod = initiativeMod(fighter);
    const roll = d20();
    fighter.initiative = roll + mod;
    fighter.initMod = mod;
    if (announce) {
      pushRoll(fighter.name, 'Инициатива: 1d20(' + roll + ')' + (mod ? ' ' + (mod > 0 ? '+' : '') + mod : ''), fighter.initiative, 'd20');
    }
    return fighter.initiative;
  }

  MF.renderRpgPage = function () {
    /* порядок хода держим в согласии с фишками на карте */
    if (MF.rpgReconcileEncounter) MF.rpgReconcileEncounter();
    const data = MF.state.data;
    const tab = MF.state.ui.rpgTab || 'statblocks';
    const isPlayer = ((data.rpg.table || {}).role === 'player');
    const tabList = [
      { id: 'statblocks', label: 'Статблоки' },
      { id: 'table', label: 'Стол' },
      { id: 'initiative', label: 'Инициатива' }
    ];
    if (!isPlayer) tabList.push({ id: 'gm', label: 'Экран мастера' });
    tabList.push({ id: 'compendium', label: 'Справочник' }, { id: 'dice', label: 'Кости' }, { id: 'sessions', label: 'Сессии' });
    const tabs = tabList.map(function (item) {
      return '<button type="button" class="rpg-tab' + (tab === item.id ? ' is-active' : '') + '" data-rpg-tab="' + item.id + '">' + MF.t(item.label) + '</button>';
    }).join('');
    let content = '';
    if (tab === 'table') content = MF.renderGameTable();
    else if (tab === 'dice') content = MF.renderRpgDice();
    else if (tab === 'compendium') content = MF.renderSrdCompendium();
    else if (tab === 'initiative') content = renderInitiative();
    else if (tab === 'gm' && !((data.rpg.table || {}).role === 'player')) content = renderGmScreen();
    else if (tab === 'sessions') content = renderSessions();
    else content = renderStatblocks();
    return '<div class="view rpg-page"><div class="page-head"><div class="page-head-main"><div class="eyebrow">' + MF.t('Мастерская мастера') + '</div><h1 class="page-title">' + MF.t('НРИ') + '</h1>' +
      '<p class="page-subtitle">' + MF.t('Инструменты для настольной игры: статблоки, игровой стол, справочник SRD 5.2, кости, порядок инициативы и заметки сессий.') + '</p></div></div>' +
      '<div class="rpg-tabs">' + tabs + '</div>' + content + '</div>';

    function renderStatblocks() {
      const sheets = data.dndSheets || [];
      return '<div class="rpg-section"><div class="section-heading"><h2 class="section-title">' + MF.icon('i-shield') + MF.t('Статблоки') + '</h2>' +
        '<button class="btn btn-primary btn-sm" data-action="new-dnd-sheet">' + MF.icon('i-plus') + MF.t('Новый статблок') + '</button></div>' +
        (sheets.length ? '<div class="dnd-sheet-grid">' + sheets.map(MF.dndSheetCard).join('') + '</div>' :
          '<div class="empty-state"><div class="empty-medallion">' + MF.icon('i-shield') + '</div><h2 class="empty-title">' + MF.t('Статблоков пока нет') + '</h2><p class="empty-text">' + MF.t('Создайте лист персонажа или противника для быстрых бросков.') + '</p><button class="btn btn-primary" data-action="new-dnd-sheet">' + MF.icon('i-plus') + MF.t('Новый статблок') + '</button></div>') +
        '</div>';
    }

    function conditionChips(fighter) {
      if (!fighter.conditions || !fighter.conditions.length) return '';
      return '<span class="rpg-chips">' + fighter.conditions.map(function (id) {
        const condition = conditionById(id);
        if (!condition) return '';
        return '<button type="button" class="rpg-chip" data-rpg-cond-off="' + MF.esc(id) + '" data-rpg-fighter="' + MF.esc(fighter.id) + '" title="' + MF.esc(condition.rule) + '">' +
          '<span>' + MF.esc(condition.label) + '</span>' + MF.icon('i-x') + '</button>';
      }).join('') + '</span>';
    }

    function renderInitiative() {
      const enc = encounter();
      const fighters = sortedFighters(enc);
      const turn = Math.max(0, Math.min(enc.turn, Math.max(0, fighters.length - 1)));
      const actives = fighters.filter(function (f) { return !f.acted; }).length;
      const rows = fighters.map(function (fighter, index) {
        const mod = initiativeMod(fighter);
        return '<div class="rpg-fighter' + (index === turn ? ' is-current' : '') + (fighter.acted ? ' is-done' : '') + '" data-rpg-fighter-row="' + MF.esc(fighter.id) + '">' +
          '<span class="rpg-fighter-order">' + (index + 1) + '</span>' +
          '<span class="rpg-fighter-main"><strong>' + MF.esc(fighter.name) + '</strong>' +
          (fighter.note ? '<small>' + MF.esc(fighter.note) + '</small>' : '') + conditionChips(fighter) + '</span>' +
          '<span class="rpg-fighter-init" title="' + MF.t('Инициатива') + (mod ? ' (' + (mod > 0 ? '+' : '') + mod + ')' : '') + '">' + fighter.initiative + '</span>' +
          '<span class="rpg-fighter-hp">' + fighter.hp + (fighter.maxHp ? ' / ' + fighter.maxHp : '') + '</span>' +
          '<span class="rpg-fighter-tools">' +
          '<button type="button" class="icon-btn" data-rpg-roll-init="' + MF.esc(fighter.id) + '" title="' + MF.t('Бросить инициативу') + '" aria-label="' + MF.t('Бросить инициативу') + '">' + MF.icon('i-dice') + '</button>' +
          '<button type="button" class="icon-btn' + (fighter.acted ? ' is-on' : '') + '" data-rpg-toggle-acted="' + MF.esc(fighter.id) + '" title="' + MF.t('Сходил') + '" aria-label="' + MF.t('Сходил') + '">' + MF.icon('i-check') + '</button>' +
          '<button type="button" class="icon-btn" data-rpg-hp-step="' + MF.esc(fighter.id) + '" data-step="-1" title="' + MF.t('Минус хит') + '" aria-label="' + MF.t('Минус хит') + '">−</button>' +
          '<button type="button" class="icon-btn" data-rpg-hp-step="' + MF.esc(fighter.id) + '" data-step="1" title="' + MF.t('Плюс хит') + '" aria-label="' + MF.t('Плюс хит') + '">+</button>' +
          '<button type="button" class="icon-btn" data-rpg-cond-menu="' + MF.esc(fighter.id) + '" title="' + MF.t('Состояние') + '" aria-label="' + MF.t('Состояние') + '">' + MF.icon('i-plus') + '</button>' +
          '<button type="button" class="icon-btn is-danger" data-rpg-remove="' + MF.esc(fighter.id) + '" aria-label="' + MF.t('Убрать') + '">' + MF.icon('i-trash') + '</button>' +
          '</span></div>';
      }).join('');
      return '<div class="rpg-section rpg-initiative"><div class="section-heading"><h2 class="section-title">' + MF.icon('i-swords') + MF.t('Инициатива') + '</h2>' +
        '<span class="rpg-round">' + MF.t('Раунд') + ' ' + enc.round + (fighters.length ? ' · ' + actives + ' ' + MF.plural(actives, 'не сходил', 'не сходили', 'не сходили') : '') + '</span></div>' +
        '<div class="rpg-initiative-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" data-rpg-next>' + MF.t('Следующий') + MF.icon('i-chevron-right') + '</button>' +
        '<button type="button" class="btn btn-soft btn-sm" data-rpg-prev>' + MF.icon('i-chevron-left') + MF.t('Назад') + '</button>' +
        '<button type="button" class="btn btn-soft btn-sm" data-rpg-roll-all>' + MF.icon('i-dice') + MF.t('Бросить всем') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-rpg-reset>' + MF.icon('i-refresh') + MF.t('Новый бой') + '</button></div>' +
        '<form class="rpg-fighter-form" id="rpgFighterForm"><input class="input" id="rpgFighterName" placeholder="' + MF.t('Имя бойца') + '" aria-label="' + MF.t('Имя бойца') + '">' +
        '<input class="input" id="rpgFighterInit" type="number" placeholder="' + MF.t('Иниц.') + '" aria-label="' + MF.t('Инициатива') + '">' +
        '<input class="input" id="rpgFighterHp" type="number" placeholder="' + MF.t('Хиты') + '" aria-label="' + MF.t('Хиты') + '">' +
        '<button type="submit" class="btn btn-soft btn-sm">' + MF.icon('i-plus') + MF.t('Добавить') + '</button></form>' +
        (rows ? '<div class="rpg-fighters">' + rows + '</div>' : '<div class="rpg-empty">' + MF.t('Добавьте бойцов, чтобы вести порядок хода.') + '</div>') +
        conditionMenuMarkup() +
        '</div>';
    }

    function conditionMenuMarkup() {
      const picker = MF.state.ui.rpgConditionFor;
      if (!picker) return '';
      const enc2 = encounter();
      const fighter = enc2.combatants.find(function (item) { return item.id === picker; });
      if (!fighter) return '';
      return '<div class="overlay" data-overlay data-rpg-cond-picker><div class="modal" role="dialog" aria-modal="true" aria-label="' + MF.t('Состояния') + '">' +
        '<div class="modal-header"><div class="modal-heading"><div class="modal-eyebrow">' + MF.t('Состояние') + '</div><h2 class="modal-title">' + MF.esc(fighter.name) + '</h2></div>' +
        '<button type="button" class="icon-btn modal-close" data-rpg-cond-close aria-label="' + MF.t('Закрыть') + '">' + MF.icon('i-x') + '</button></div>' +
        '<div class="modal-body"><div class="rpg-cond-grid">' + MF.DND_CONDITIONS.map(function (condition) {
          const has = fighter.conditions.indexOf(condition.id) !== -1;
          return '<button type="button" class="rpg-cond' + (has ? ' is-on' : '') + '" data-rpg-cond-pick="' + condition.id + '" title="' + MF.esc(condition.rule) + '">' +
            '<strong>' + MF.esc(condition.label) + '</strong><small>' + MF.esc(condition.rule) + '</small></button>';
        }).join('') + '</div></div></div></div>';
    }

    function gmData() {
      data.rpg = data.rpg || {};
      data.rpg.gm = data.rpg.gm || {};
      const gm = data.rpg.gm;
      gm.dcs = Array.isArray(gm.dcs) ? gm.dcs : [];
      gm.notes = Array.isArray(gm.notes) ? gm.notes : [];
      gm.pins = Array.isArray(gm.pins) ? gm.pins : [];
      return gm;
    }

    function worldNowLabel() {
      const world = data.world || {};
      return world.currentYear || world.era || MF.t('текущая дата');
    }

    function renderGmScreen() {
      const gm = gmData();
      const lore = data.lore || [];
      const dcs = gm.dcs.length ? gm.dcs.map(function (row) {
        return '<li class="gm-dc"><span class="gm-dc-label">' + MF.esc(row.label) + '</span>' +
          '<span class="gm-dc-value">DC ' + MF.esc(row.dc) + '</span>' +
          '<button type="button" class="icon-btn is-danger" data-gm-dc-remove="' + MF.esc(row.id) + '" aria-label="' + MF.t('Удалить') + '">' + MF.icon('i-x') + '</button>' +
          (row.note ? '<small>' + MF.esc(row.note) + '</small>' : '') + '</li>';
      }).join('') : '<li class="gm-empty">' + MF.t('Сложностей пока нет.') + '</li>';
      const notes = gm.notes.slice().reverse().slice(0, 8).map(function (note) {
        return '<li class="gm-note"><small>' + MF.esc(note.date || '') + '</small><p>' + MF.linkify(note.text || '') + '</p>' +
          '<button type="button" class="icon-btn is-danger" data-gm-note-remove="' + MF.esc(note.id) + '" aria-label="' + MF.t('Удалить') + '">' + MF.icon('i-x') + '</button></li>';
      }).join('');
      const pins = gm.pins.map(function (id) {
        const article = lore.find(function (item) { return item.id === id; });
        if (!article) return '';
        return '<span class="gm-pin"><button type="button" class="link-btn" data-gm-pin-open="' + MF.esc(id) + '">' + MF.esc(article.title) + '</button>' +
          '<button type="button" class="icon-btn is-danger" data-gm-pin-remove="' + MF.esc(id) + '" aria-label="' + MF.t('Открепить') + '">' + MF.icon('i-x') + '</button></span>';
      }).join('');
      const loreOptions = lore.length ? lore.map(function (item) {
        return '<option value="' + MF.esc(item.id) + '">' + MF.esc(item.title) + '</option>';
      }).join('') : '';
      return '<div class="rpg-section gm-screen"><div class="section-heading"><h2 class="section-title">' + MF.icon('i-eye') + MF.t('Экран мастера') + '</h2>' +
        '<span class="gm-badge">' + MF.t('только мастер') + '</span></div>' +
        '<p class="gm-lead">' + MF.t('Секретные сложности, заметки к текущей дате и статьи под рукой. Этот раздел не показывается игрокам и не попадает в обмен персонажами.') + '</p>' +
        '<div class="gm-grid">' +
        '<section class="gm-card"><h3>' + MF.t('Сложности сцены') + '</h3><ul class="gm-dc-list">' + dcs + '</ul>' +
        '<form class="gm-inline" id="gmDcForm"><input class="input" id="gmDcLabel" placeholder="' + MF.t('Что проверяют') + '" aria-label="' + MF.t('Проверка') + '">' +
        '<input class="input" id="gmDcValue" type="number" min="1" max="40" placeholder="DC" aria-label="' + MF.t('Сложность') + '">' +
        '<input class="input" id="gmDcNote" placeholder="' + MF.t('Подсказка') + '" aria-label="' + MF.t('Подсказка') + '">' +
        '<button type="submit" class="btn btn-soft btn-sm">' + MF.icon('i-plus') + MF.t('Добавить') + '</button></form></section>' +
        '<section class="gm-card"><h3>' + MF.t('Заметки') + ' · <span class="gm-date">' + MF.esc(worldNowLabel()) + '</span></h3>' +
        '<form class="gm-note-form" id="gmNoteForm"><textarea class="textarea" id="gmNoteText" rows="3" placeholder="' + MF.t('Что случилось в сцене, кого запомнить, что скрыть…') + '"></textarea>' +
        '<button type="submit" class="btn btn-primary btn-sm">' + MF.icon('i-check') + MF.t('Записать') + '</button></form>' +
        (notes ? '<ul class="gm-notes">' + notes + '</ul>' : '') + '</section>' +
        '</div>' +
        '<section class="gm-card"><h3>' + MF.t('Генераторы') + '</h3>' +
        '<div class="gm-generators">' +
        '<button type="button" class="btn btn-soft btn-sm" data-gm-gen="tavern">' + MF.icon('i-home') + MF.t('Трактир') + '</button>' +
        '<button type="button" class="btn btn-soft btn-sm" data-gm-gen="npc">' + MF.icon('i-user') + MF.t('Имя NPC') + '</button>' +
        '<button type="button" class="btn btn-soft btn-sm" data-gm-gen="rumor">' + MF.icon('i-feather') + MF.t('Слух') + '</button></div>' +
        (MF.state.ui.gmGenerated ? '<div class="gm-generated"><small>' + MF.esc(MF.state.ui.gmGenerated.label) + '</small><p>' + MF.linkify(MF.state.ui.gmGenerated.text) + '</p></div>' : '<p class="gm-empty">' + MF.t('Соберите трактир, имя или слух из своих же записей.') + '</p>') +
        '</section>' +        '<section class="gm-card gm-card--wide"><h3>' + MF.t('Статьи под рукой') + '</h3>' +
        (pins ? '<div class="gm-pins">' + pins + '</div>' : '<p class="gm-empty">' + MF.t('Закрепите статьи лора, чтобы открывать их одним нажатием.') + '</p>') +
        (loreOptions ? '<form class="gm-inline" id="gmPinForm"><select class="select" id="gmPinSelect" aria-label="' + MF.t('Статья') + '">' + loreOptions + '</select>' +
          '<button type="submit" class="btn btn-soft btn-sm">' + MF.icon('i-plus') + MF.t('Закрепить') + '</button></form>' : '') +
        '</section></div>';
    }
    function renderSessions() {
      const sessions = (data.rpg.sessions || []).slice().sort(function (a, b) {
        return String(b.date || b.updatedAt).localeCompare(String(a.date || a.updatedAt));
      });
      const editing = MF.state.ui.rpgSessionEdit || '';
      const current = editing ? data.rpg.sessions.find(function (s) { return s.id === editing; }) : null;
      const list = sessions.map(function (session) {
        return '<article class="rpg-session"><div class="rpg-session-head"><div><strong>' + MF.esc(session.title) + '</strong>' +
          '<small>' + MF.esc(session.date || MF.formatDateShort(session.updatedAt)) + '</small></div>' +
          '<div class="rpg-session-actions">' + (session.eventId ? '<span class="rpg-session-linked" title="' + MF.t('Сохранено в летописи') + '">' + MF.icon('i-check') + '</span>' : '<button type="button" class="icon-btn" data-rpg-session-event="' + MF.esc(session.id) + '" title="' + MF.t('Сохранить в летопись') + '" aria-label="' + MF.t('Сохранить в летопись') + '">' + MF.icon('i-hourglass') + '</button>') + '<button type="button" class="icon-btn" data-rpg-edit-session="' + MF.esc(session.id) + '" aria-label="' + MF.t('Изменить') + '">' + MF.icon('i-edit') + '</button>' +
          '<button type="button" class="icon-btn is-danger" data-rpg-delete-session="' + MF.esc(session.id) + '" aria-label="' + MF.t('Удалить') + '">' + MF.icon('i-trash') + '</button></div></div>' +
          (session.summary ? '<p>' + MF.linkify(session.summary) + '</p>' : '') +
          (session.notes ? '<div class="rpg-session-notes">' + MF.linkify(session.notes) + '</div>' : '') + '</article>';
      }).join('');
      return '<div class="rpg-section"><div class="section-heading"><h2 class="section-title">' + MF.icon('i-feather') + MF.t('Заметки сессий') + '</h2></div>' +
        '<form class="rpg-session-form" id="rpgSessionForm"><input type="hidden" id="rpgSessionId" value="' + MF.esc(current ? current.id : '') + '">' +
        '<div class="form-grid"><div class="form-field"><label class="field-label" for="rpgSessionTitle">' + MF.t('Название') + '</label><input class="input" id="rpgSessionTitle" value="' + MF.esc(current ? current.title : '') + '" required></div>' +
        '<div class="form-field"><label class="field-label" for="rpgSessionDate">' + MF.t('Дата') + '</label><input class="input" id="rpgSessionDate" type="date" value="' + MF.esc(current ? current.date : new Date().toISOString().slice(0, 10)) + '"></div>' +
        '<div class="form-field span-full"><label class="field-label" for="rpgSessionSummary">' + MF.t('Кратко') + '</label><textarea class="textarea" id="rpgSessionSummary" rows="2">' + MF.esc(current ? current.summary : '') + '</textarea></div>' +
        '<div class="form-field span-full"><label class="field-label" for="rpgSessionNotes">' + MF.t('Подробно') + '</label><textarea class="textarea" id="rpgSessionNotes" rows="4">' + MF.esc(current ? current.notes : '') + '</textarea></div></div>' +
        '<div class="rpg-form-actions"><button type="submit" class="btn btn-primary btn-sm">' + MF.icon('i-check') + (current ? MF.t('Сохранить сессию') : MF.t('Добавить сессию')) + '</button>' +
        (current ? '<button type="button" class="btn btn-ghost btn-sm" data-rpg-cancel-session>' + MF.t('Отмена') + '</button>' : '') + '</div></form>' +
        (list ? '<div class="rpg-sessions">' + list + '</div>' : '<div class="rpg-empty">' + MF.t('Записей о сессиях пока нет.') + '</div>') +
        '</div>';
    }
  };

  /* Добавить лист в бой: имя, хиты, инициатива по Ловкости */
  MF.rpgAddSheetToCombat = function (sheetId) {
    const sheet = (MF.state.data.dndSheets || []).find(function (item) { return item.id === sheetId; });
    if (!sheet) return null;
    const enc = encounter();
    const existing = enc.combatants.find(function (item) { return item.sheetId === sheetId; });
    if (existing) {
      MF.toast('Уже в бою', sheet.name + ' уже в списке инициативы.', 'info');
      return existing;
    }
    const fighter = {
      id: MF.uid('cb'),
      name: sheet.name || MF.t('Боец'),
      sheetId: sheetId,
      initiative: 0,
      initMod: abilityMod((sheet.abilities || {}).dex),
      hp: Number(sheet.hpCurrent != null ? sheet.hpCurrent : sheet.hpMax) || 0,
      maxHp: Number(sheet.hpMax) || 0,
      note: [MF.dndClassLabel(sheet.className), sheet.level ? 'ур. ' + sheet.level : ''].filter(Boolean).join(' · '),
      acted: false,
      conditions: []
    };
    rollFor(fighter, true);
    enc.combatants.push(fighter);
    MF.saveNow().catch(function () {});
    MF.toast('В бою', sheet.name + ' · инициатива ' + fighter.initiative, 'success');
    return fighter;
  };

  MF.bindRpg = function () {
    const data = MF.state.data;
    const enc = encounter();
    const rerender = function () {
      MF.saveNow().then(function () { MF.renderCurrentPage({ keepScroll: true }); }).catch(function () {});
    };

    MF.$$('[data-rpg-tab]').forEach(function (button) {
      button.addEventListener('click', function () {
        MF.state.ui.rpgTab = button.getAttribute('data-rpg-tab');
        MF.state.ui.rpgConditionFor = '';
        MF.renderCurrentPage({ keepScroll: true });
      });
    });

    const fighterForm = MF.$('#rpgFighterForm');
    if (fighterForm) {
      fighterForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const name = (MF.$('#rpgFighterName').value || '').trim();
        if (!name) return;
        const hp = Number(MF.$('#rpgFighterHp').value) || 0;
        const initial = MF.$('#rpgFighterInit').value;
        enc.combatants.push({
          id: MF.uid('cb'),
          name: name,
          initiative: initial === '' ? d20() : Number(initial) || 0,
          initMod: 0,
          hp: hp,
          maxHp: hp,
          note: '',
          acted: false,
          conditions: []
        });
        rerender();
      });
    }

    MF.$$('[data-rpg-remove]').forEach(function (button) {
      button.addEventListener('click', function () {
        const id = button.getAttribute('data-rpg-remove');
        enc.combatants = enc.combatants.filter(function (fighter) { return fighter.id !== id; });
        enc.turn = 0;
        rerender();
      });
    });

    const fightersSorted = function () { return sortedFighters(enc); };

    const next = MF.$('[data-rpg-next]');
    const prev = MF.$('[data-rpg-prev]');
    const reset = MF.$('[data-rpg-reset]');
    const rollAll = MF.$('[data-rpg-roll-all]');

    if (next) next.addEventListener('click', function () {
      const list = fightersSorted();
      if (!list.length) return;
      const current = list[Math.max(0, Math.min(enc.turn, list.length - 1))];
      if (current) current.acted = true;
      const nextIndex = (enc.turn + 1) % list.length;
      if (nextIndex === 0) {
        enc.round += 1;
        enc.combatants.forEach(function (fighter) { fighter.acted = false; });
      }
      enc.turn = nextIndex;
      rerender();
    });
    if (prev) prev.addEventListener('click', function () {
      const list = fightersSorted();
      if (!list.length) return;
      const current = list[Math.max(0, Math.min(enc.turn, list.length - 1))];
      if (current) current.acted = false;
      enc.turn = (enc.turn - 1 + list.length) % list.length;
      rerender();
    });
    if (reset) reset.addEventListener('click', function () {
      enc.turn = 0;
      enc.round = 1;
      enc.combatants.forEach(function (fighter) { fighter.acted = false; });
      rerender();
    });
    if (rollAll) rollAll.addEventListener('click', function () {
      enc.combatants.forEach(function (fighter) { rollFor(fighter, true); });
      rerender();
    });

    MF.$$('[data-rpg-roll-init]').forEach(function (button) {
      button.addEventListener('click', function () {
        const fighter = enc.combatants.find(function (item) { return item.id === button.getAttribute('data-rpg-roll-init'); });
        if (!fighter) return;
        rollFor(fighter, true);
        rerender();
      });
    });

    MF.$$('[data-rpg-toggle-acted]').forEach(function (button) {
      button.addEventListener('click', function () {
        const fighter = enc.combatants.find(function (item) { return item.id === button.getAttribute('data-rpg-toggle-acted'); });
        if (!fighter) return;
        fighter.acted = !fighter.acted;
        rerender();
      });
    });

    MF.$$('[data-rpg-hp-step]').forEach(function (button) {
      button.addEventListener('click', function () {
        const fighter = enc.combatants.find(function (item) { return item.id === button.getAttribute('data-rpg-hp-step'); });
        if (!fighter) return;
        const step = Number(button.getAttribute('data-step')) || 0;
        fighter.hp = Math.max(0, Math.min(fighter.maxHp || 9999, fighter.hp + step));
        if (fighter.maxHp && fighter.hp === 0 && fighter.conditions.indexOf('unconscious') === -1) fighter.conditions.push('unconscious');
        if (fighter.hp > 0) fighter.conditions = fighter.conditions.filter(function (id) { return id !== 'unconscious'; });
        rerender();
      });
    });

    MF.$$('[data-rpg-cond-menu]').forEach(function (button) {
      button.addEventListener('click', function () {
        MF.state.ui.rpgConditionFor = button.getAttribute('data-rpg-cond-menu');
        MF.renderCurrentPage({ keepScroll: true });
      });
    });
    const condClose = MF.$('[data-rpg-cond-close]');
    if (condClose) condClose.addEventListener('click', function () {
      MF.state.ui.rpgConditionFor = '';
      MF.renderCurrentPage({ keepScroll: true });
    });
    const condOverlay = MF.$('[data-rpg-cond-picker]');
    if (condOverlay) condOverlay.addEventListener('click', function (event) {
      if (event.target === condOverlay) {
        MF.state.ui.rpgConditionFor = '';
        MF.renderCurrentPage({ keepScroll: true });
      }
    });
    MF.$$('[data-rpg-cond-pick]').forEach(function (button) {
      button.addEventListener('click', function () {
        const id = MF.state.ui.rpgConditionFor;
        const fighter = enc.combatants.find(function (item) { return item.id === id; });
        if (!fighter) return;
        const conditionId = button.getAttribute('data-rpg-cond-pick');
        const index = fighter.conditions.indexOf(conditionId);
        if (index === -1) fighter.conditions.push(conditionId);
        else fighter.conditions.splice(index, 1);
        rerender();
      });
    });
    MF.$$('[data-rpg-cond-off]').forEach(function (button) {
      button.addEventListener('click', function () {
        const fighter = enc.combatants.find(function (item) { return item.id === button.getAttribute('data-rpg-fighter'); });
        if (!fighter) return;
        fighter.conditions = fighter.conditions.filter(function (id) { return id !== button.getAttribute('data-rpg-cond-off'); });
        rerender();
      });
    });

    MF.$$('[data-rpg-to-combat]').forEach(function (button) {
      button.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        MF.rpgAddSheetToCombat(button.getAttribute('data-rpg-to-combat'));
        MF.state.ui.rpgTab = 'initiative';
        MF.renderCurrentPage({ keepScroll: true });
      });
    });

    /* ---------- Экран мастера ---------- */
    const dcForm = MF.$('#gmDcForm');
    if (dcForm) {
      dcForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const label = (MF.$('#gmDcLabel').value || '').trim();
        const value = Math.round(Number(MF.$('#gmDcValue').value));
        if (!label || !(value >= 1)) return;
        const gm = data.rpg.gm = data.rpg.gm || {};
        gm.dcs = Array.isArray(gm.dcs) ? gm.dcs : [];
        gm.dcs.push({ id: MF.uid('dc'), label: label, dc: value, note: (MF.$('#gmDcNote').value || '').trim() });
        rerender();
      });
    }
    MF.$$('[data-gm-dc-remove]').forEach(function (button) {
      button.addEventListener('click', function () {
        const id = button.getAttribute('data-gm-dc-remove');
        const gm = data.rpg.gm || {};
        gm.dcs = (gm.dcs || []).filter(function (row) { return row.id !== id; });
        rerender();
      });
    });
    const noteForm = MF.$('#gmNoteForm');
    if (noteForm) {
      noteForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const text = (MF.$('#gmNoteText').value || '').trim();
        if (!text) return;
        const gm = data.rpg.gm = data.rpg.gm || {};
        gm.notes = Array.isArray(gm.notes) ? gm.notes : [];
        const world = data.world || {};
        gm.notes.push({ id: MF.uid('gmnote'), date: world.currentYear || world.era || '', text: text, at: MF.nowISO() });
        rerender();
      });
    }
    MF.$$('[data-gm-note-remove]').forEach(function (button) {
      button.addEventListener('click', function () {
        const id = button.getAttribute('data-gm-note-remove');
        const gm = data.rpg.gm || {};
        gm.notes = (gm.notes || []).filter(function (row) { return row.id !== id; });
        rerender();
      });
    });
    const pinForm = MF.$('#gmPinForm');
    if (pinForm) {
      pinForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const select = MF.$('#gmPinSelect');
        const id = select && select.value;
        if (!id) return;
        const gm = data.rpg.gm = data.rpg.gm || {};
        gm.pins = Array.isArray(gm.pins) ? gm.pins : [];
        if (gm.pins.indexOf(id) === -1) gm.pins.push(id);
        rerender();
      });
    }
    MF.$$('[data-gm-pin-remove]').forEach(function (button) {
      button.addEventListener('click', function () {
        const id = button.getAttribute('data-gm-pin-remove');
        const gm = data.rpg.gm || {};
        gm.pins = (gm.pins || []).filter(function (item) { return item !== id; });
        rerender();
      });
    });
    MF.$$('[data-gm-pin-open]').forEach(function (button) {
      button.addEventListener('click', function () {
        const id = button.getAttribute('data-gm-pin-open');
        if (MF.openLoreSheet) MF.openLoreSheet(id);
        else if (MF.openEntity) MF.openEntity('lore', id);
      });
    });

    /* ---------- Генераторы из данных мира ---------- */
    const pick = function (list) { return list.length ? list[Math.floor(Math.random() * list.length)] : null; };
    const tavernWords = ['Тихий', 'Пепельный', 'Медный', 'Северный', 'Кривой', 'Последний', 'Тёплый', 'Слепой'];
    const tavernStems = ['олень', 'волк', 'фонарь', 'мост', 'якорь', 'клинок', 'котёл', 'венец'];
    MF.$$('[data-gm-gen]').forEach(function (button) {
      button.addEventListener('click', function () {
        const kind = button.getAttribute('data-gm-gen');
        let result = null;
        if (kind === 'tavern') {
          const place = pick((data.locations || []).filter(function (item) { return item.name; }));
          const host = pick((data.characters || []).filter(function (item) { return item.name; }));
          const name = '«' + pick(tavernWords) + ' ' + pick(tavernStems) + '»';
          let text = 'Трактир ' + name + '.';
          if (host) text += ' Держит ' + host.name + '.';
          text += place ? ' По вечерам здесь говорят о том, что рядом с местом «' + place.name + '» не всё чисто.' : ' По вечерам здесь говорят о старых долгах.';
          result = { label: MF.t('Трактир'), text: text };
        } else if (kind === 'npc') {
          const names = (data.characters || []).map(function (item) { return String(item.name || '').trim(); }).filter(Boolean);
          const source = names.length ? pick(names).split(' ') : ['Эйрик', 'Вельд'];
          const first = source[0].slice(0, Math.max(3, Math.ceil(source[0].length / 2)));
          const second = source.length > 1 ? source[1].slice(-Math.max(3, Math.ceil(source[1].length / 2))) : 'ольф';
          const species = pick((data.races || []).filter(function (item) { return item.name; }));
          result = {
            label: MF.t('Имя NPC'),
            text: first + second + (species ? ' · ' + species.name : '') + '. Придумайте ремесло и одну просьбу — этого хватит на сцену.'
          };
        } else {
          const article = pick((data.lore || []).filter(function (item) { return item.title; }));
          const place = pick((data.locations || []).filter(function (item) { return item.name; }));
          result = {
            label: MF.t('Слух'),
            text: article
              ? 'В ' + (place ? place.name : 'городе') + ' рассказывают, что в статье «' + article.title + '» есть доля правды, о которой молчат.'
              : 'В ' + (place ? place.name : 'городе') + ' рассказывают о знамении, которому никто не верит.'
          };
        }
        MF.state.ui.gmGenerated = result;
        MF.renderCurrentPage({ keepScroll: true });
      });
    });
    /* ---------- Сессия → событие летописи ---------- */
    MF.$$('[data-rpg-session-event]').forEach(function (button) {
      button.addEventListener('click', function () {
        const sessionId = button.getAttribute('data-rpg-session-event');
        const session = (data.rpg.sessions || []).find(function (item) { return item.id === sessionId; });
        if (!session) return;
        const text = [session.summary || '', session.notes || ''].join(' ');
        const participants = [];
        (data.characters || []).forEach(function (character) {
          if (character.name && text.indexOf(character.name) !== -1) participants.push(character.id);
        });
        const world = data.world || {};
        const event = {
          id: MF.uid('ev'),
          title: session.title,
          dateText: world.currentYear || world.era || '',
          sortYear: '',
          month: '',
          day: '',
          era: world.era || '',
          type: 'other',
          locationId: '',
          description: [session.summary || '', session.notes || '', session.date ? 'Сессия: ' + session.date : ''].filter(Boolean).join('\n\n'),
          participantIds: participants,
          image: '',
          createdAt: MF.nowISO(),
          updatedAt: MF.nowISO()
        };
        data.events = Array.isArray(data.events) ? data.events : [];
        data.events.push(event);
        session.eventId = event.id;
        MF.saveNow().then(function () {
          MF.renderCurrentPage({ keepScroll: true });
          MF.toast('Сессия в летописи', 'Событие создано' + (participants.length ? ', участников: ' + participants.length : '') + '.', 'success');
        }).catch(function () {});
      });
    });

    const sessionForm = MF.$('#rpgSessionForm');
    if (sessionForm) {
      sessionForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const id = MF.$('#rpgSessionId').value;
        const title = (MF.$('#rpgSessionTitle').value || '').trim();
        if (!title) return;
        const existing = id ? data.rpg.sessions.find(function (s) { return s.id === id; }) : null;
        const entity = existing || { id: MF.uid('sess'), createdAt: MF.nowISO() };
        entity.title = title;
        entity.date = MF.$('#rpgSessionDate').value || '';
        entity.summary = MF.$('#rpgSessionSummary').value || '';
        entity.notes = MF.$('#rpgSessionNotes').value || '';
        entity.updatedAt = MF.nowISO();
        if (!existing) data.rpg.sessions.push(entity);
        MF.state.ui.rpgSessionEdit = '';
        rerender();
      });
    }
    MF.$$('[data-rpg-edit-session]').forEach(function (button) {
      button.addEventListener('click', function () {
        MF.state.ui.rpgSessionEdit = button.getAttribute('data-rpg-edit-session');
        MF.renderCurrentPage({ keepScroll: true });
      });
    });
    MF.$$('[data-rpg-delete-session]').forEach(function (button) {
      button.addEventListener('click', function () {
        const id = button.getAttribute('data-rpg-delete-session');
        data.rpg.sessions = data.rpg.sessions.filter(function (s) { return s.id !== id; });
        if (MF.state.ui.rpgSessionEdit === id) MF.state.ui.rpgSessionEdit = '';
        rerender();
      });
    });
    const cancel = MF.$('[data-rpg-cancel-session]');
    if (cancel) cancel.addEventListener('click', function () {
      MF.state.ui.rpgSessionEdit = '';
      MF.renderCurrentPage({ keepScroll: true });
    });
    if (MF.bindTableTokens) MF.bindTableTokens();
    if (MF.bindSrdTools) MF.bindSrdTools();
  };
})();
