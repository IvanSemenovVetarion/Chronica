/* =========================================================
   Chronica — мастерская мастера (НРИ)
   Статблоки, инициатива, заметки сессий
   ========================================================= */
(function () {
  'use strict';
  const MF = window.MF;

  function sortedFighters(encounter) {
    return (encounter.combatants || []).slice().sort(function (a, b) {
      if (b.initiative !== a.initiative) return b.initiative - a.initiative;
      return String(a.name).localeCompare(String(b.name), 'ru');
    });
  }

  MF.renderRpgPage = function () {
    const data = MF.state.data;
    const tab = MF.state.ui.rpgTab || 'statblocks';
    const tabs = [
      { id: 'statblocks', label: 'Статблоки' },
      { id: 'table', label: 'Стол' },
      { id: 'initiative', label: 'Инициатива' },
      { id: 'compendium', label: 'Справочник' },
      { id: 'dice', label: 'Кости' },
      { id: 'sessions', label: 'Сессии' }
    ].map(function (item) {
      return '<button type="button" class="rpg-tab' + (tab === item.id ? ' is-active' : '') + '" data-rpg-tab="' + item.id + '">' + MF.t(item.label) + '</button>';
    }).join('');
    let content = '';
    if (tab === 'table') content = MF.renderGameTable();
    else if (tab === 'dice') content = MF.renderRpgDice();
    else if (tab === 'compendium') content = MF.renderSrdCompendium();
    else if (tab === 'initiative') content = renderInitiative();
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

    function renderInitiative() {
      const enc = data.rpg.encounter;
      const fighters = sortedFighters(enc);
      const turn = Math.max(0, Math.min(enc.turn, Math.max(0, fighters.length - 1)));
      const rows = fighters.map(function (fighter, index) {
        return '<div class="rpg-fighter' + (index === turn ? ' is-current' : '') + '">' +
          '<span class="rpg-fighter-order">' + (index + 1) + '</span>' +
          '<span class="rpg-fighter-main"><strong>' + MF.esc(fighter.name) + '</strong>' +
          '<small>' + MF.esc(fighter.note || '') + '</small></span>' +
          '<span class="rpg-fighter-init" title="' + MF.t('Инициатива') + '">' + fighter.initiative + '</span>' +
          '<span class="rpg-fighter-hp">' + fighter.hp + (fighter.maxHp ? ' / ' + fighter.maxHp : '') + '</span>' +
          '<button type="button" class="icon-btn is-danger" data-rpg-remove="' + MF.esc(fighter.id) + '" aria-label="' + MF.t('Убрать') + '">' + MF.icon('i-trash') + '</button></div>';
      }).join('');
      return '<div class="rpg-section rpg-initiative"><div class="section-heading"><h2 class="section-title">' + MF.icon('i-swords') + MF.t('Инициатива') + '</h2>' +
        '<span class="rpg-round">' + MF.t('Раунд') + ' ' + enc.round + '</span></div>' +
        '<div class="rpg-initiative-actions"><button type="button" class="btn btn-soft btn-sm" data-rpg-prev>' + MF.icon('i-chevron-left') + MF.t('Назад') + '</button>' +
        '<button type="button" class="btn btn-primary btn-sm" data-rpg-next>' + MF.t('Следующий') + MF.icon('i-chevron-right') + '</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-rpg-reset>' + MF.icon('i-refresh') + MF.t('Сбросить раунд') + '</button></div>' +
        '<form class="rpg-fighter-form" id="rpgFighterForm"><input class="input" id="rpgFighterName" placeholder="' + MF.t('Имя бойца') + '" aria-label="' + MF.t('Имя бойца') + '">' +
        '<input class="input" id="rpgFighterInit" type="number" placeholder="' + MF.t('Инициатива') + '" aria-label="' + MF.t('Инициатива') + '">' +
        '<input class="input" id="rpgFighterHp" type="number" placeholder="' + MF.t('Хиты') + '" aria-label="' + MF.t('Хиты') + '">' +
        '<button type="submit" class="btn btn-soft btn-sm">' + MF.icon('i-plus') + MF.t('Добавить') + '</button></form>' +
        (rows ? '<div class="rpg-fighters">' + rows + '</div>' : '<div class="rpg-empty">' + MF.t('Добавьте бойцов, чтобы вести порядок хода.') + '</div>') +
        '</div>';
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
          '<div class="rpg-session-actions"><button type="button" class="icon-btn" data-rpg-edit-session="' + MF.esc(session.id) + '" aria-label="' + MF.t('Изменить') + '">' + MF.icon('i-edit') + '</button>' +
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

  MF.bindRpg = function () {
    const data = MF.state.data;
    const enc = data.rpg.encounter;
    MF.$$('[data-rpg-tab]').forEach(function (button) {
      button.addEventListener('click', function () {
        MF.state.ui.rpgTab = button.getAttribute('data-rpg-tab');
        MF.renderCurrentPage({ keepScroll: true });
      });
    });
    const fighterForm = MF.$('#rpgFighterForm');
    if (fighterForm) {
      fighterForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const name = (MF.$('#rpgFighterName').value || '').trim();
        if (!name) return;
        enc.combatants.push({
          id: MF.uid('cb'), name: name,
          initiative: Number(MF.$('#rpgFighterInit').value) || 0,
          hp: Number(MF.$('#rpgFighterHp').value) || 0,
          maxHp: Number(MF.$('#rpgFighterHp').value) || 0,
          note: ''
        });
        MF.saveNow().then(function () { MF.renderCurrentPage({ keepScroll: true }); }).catch(function () {});
      });
    }
    MF.$$('[data-rpg-remove]').forEach(function (button) {
      button.addEventListener('click', function () {
        const id = button.getAttribute('data-rpg-remove');
        enc.combatants = enc.combatants.filter(function (fighter) { return fighter.id !== id; });
        enc.turn = 0;
        MF.saveNow().then(function () { MF.renderCurrentPage({ keepScroll: true }); }).catch(function () {});
      });
    });
    const next = MF.$('[data-rpg-next]');
    const prev = MF.$('[data-rpg-prev]');
    const reset = MF.$('[data-rpg-reset]');
    const fighters = function () {
      return enc.combatants.slice().sort(function (a, b) {
        if (b.initiative !== a.initiative) return b.initiative - a.initiative;
        return String(a.name).localeCompare(String(b.name), 'ru');
      });
    };
    if (next) next.addEventListener('click', function () {
      const total = fighters().length;
      if (!total) return;
      enc.turn = (enc.turn + 1) % total;
      if (enc.turn === 0) enc.round += 1;
      MF.saveNow().then(function () { MF.renderCurrentPage({ keepScroll: true }); }).catch(function () {});
    });
    if (prev) prev.addEventListener('click', function () {
      const total = fighters().length;
      if (!total) return;
      enc.turn = (enc.turn - 1 + total) % total;
      MF.saveNow().then(function () { MF.renderCurrentPage({ keepScroll: true }); }).catch(function () {});
    });
    if (reset) reset.addEventListener('click', function () {
      enc.turn = 0;
      enc.round = 1;
      MF.saveNow().then(function () { MF.renderCurrentPage({ keepScroll: true }); }).catch(function () {});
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
        MF.saveNow().then(function () { MF.renderCurrentPage({ keepScroll: true }); }).catch(function () {});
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
        MF.saveNow().then(function () { MF.renderCurrentPage({ keepScroll: true }); }).catch(function () {});
      });
    });
    const cancel = MF.$('[data-rpg-cancel-session]');
    if (cancel) cancel.addEventListener('click', function () {
      MF.state.ui.rpgSessionEdit = '';
      MF.renderCurrentPage({ keepScroll: true });
    });
    if (MF.bindSrdTools) MF.bindSrdTools();
  };
})();
