/* =========================================================
   Chronica — сеть отношений
   ========================================================= */
(function () {
  'use strict';
  const MF = window.MF;

  MF.relationsOf = function (characterId) {
    const data = MF.state.data;
    if (!data || !Array.isArray(data.relations)) return [];
    return data.relations.filter(function (relation) {
      return relation.fromId === characterId || relation.toId === characterId;
    }).map(function (relation) {
      const otherId = relation.fromId === characterId ? relation.toId : relation.fromId;
      const other = MF.getCharacter(otherId);
      return {
        id: relation.id,
        type: relation.type,
        note: relation.note,
        fromId: relation.fromId,
        toId: relation.toId,
        outgoing: relation.fromId === characterId,
        other: other
      };
    }).filter(function (entry) { return !!entry.other; });
  };

  MF.relationLabel = function (relation) {
    const from = MF.getCharacter(relation.fromId);
    const to = MF.getCharacter(relation.toId);
    const meta = MF.RELATION_TYPES[relation.type] || MF.RELATION_TYPES.friend;
    const arrow = meta.directed ? ' → ' : ' ↔ ';
    return (from ? from.name : '?') + arrow + (to ? to.name : '?');
  };

  MF.renderRelationsPage = function () {
    const data = MF.state.data;
    const relations = data.relations || [];
    const filter = MF.state.ui.relationFilter || 'all';
    const filtered = filter === 'all' ? relations : relations.filter(function (relation) { return relation.type === filter; });
    const counts = { all: relations.length };
    Object.keys(MF.RELATION_TYPES).forEach(function (type) { counts[type] = 0; });
    relations.forEach(function (relation) {
      if (counts[relation.type] !== undefined) counts[relation.type] += 1;
    });
    const chips = [{ id: 'all', label: 'Все связи', color: '#c5a15f' }].concat(Object.keys(MF.RELATION_TYPES).map(function (type) {
      return { id: type, label: MF.RELATION_TYPES[type].label, color: MF.RELATION_TYPES[type].color };
    })).map(function (chip) {
      return '<button type="button" class="relation-filter' + (filter === chip.id ? ' is-active' : '') + '" data-relation-filter="' + chip.id + '">' +
        '<i style="background:' + chip.color + '"></i>' + MF.esc(MF.t(chip.label)) + '<span>' + (counts[chip.id] || 0) + '</span></button>';
    }).join('');

    const head = '<div class="page-head"><div class="page-head-main"><div class="eyebrow">' + MF.t('Паутина судеб') + '</div><h1 class="page-title">' + MF.t('Связи') + '</h1>' +
      '<p class="page-subtitle">' + (MF.LANG === 'en'
        ? relations.length + (relations.length === 1 ? ' bond' : ' bonds') + ' between characters. Friends, enemies, mentors and debts live across family trees.'
        : relations.length + ' ' + MF.plural(relations.length, 'связь', 'связи', 'связей') + ' между героями. Друзья, враги, наставники и долги — поверх семейных древ.') +
      '</p></div><div class="page-head-actions"><button class="btn btn-primary" data-action="new-relation">' + MF.icon('i-plus') + MF.t('Добавить связь') + '</button></div></div>';

    if (!relations.length) {
      return '<div class="view relations-page">' + head +
        '<div class="empty-state"><div class="empty-medallion">' + MF.icon('i-link') + '</div>' +
        '<h2 class="empty-title">' + MF.t('Связей пока нет') + '</h2>' +
        '<p class="empty-text">' + MF.t('Добавьте первую связь между героями: дружбу, вражду, наставничество или долг.') + '</p>' +
        '<button class="btn btn-primary" data-action="new-relation">' + MF.icon('i-plus') + MF.t('Добавить связь') + '</button></div></div>';
    }

    const ids = {};
    filtered.forEach(function (relation) { ids[relation.fromId] = true; ids[relation.toId] = true; });
    const characters = data.characters.filter(function (character) { return ids[character.id]; });
    const W = 1100, H = 720;
    const points = {};
    characters.forEach(function (character, index) {
      const angle = characters.length === 1 ? 0 : (Math.PI * 2 * index) / characters.length - Math.PI / 2;
      const radiusX = characters.length === 1 ? 0 : 390;
      const radiusY = characters.length === 1 ? 0 : 245;
      points[character.id] = {
        x: W / 2 + Math.cos(angle) * radiusX,
        y: H / 2 + Math.sin(angle) * radiusY
      };
    });
    const paths = filtered.map(function (relation) {
      const a = points[relation.fromId];
      const b = points[relation.toId];
      if (!a || !b) return '';
      const meta = MF.RELATION_TYPES[relation.type] || MF.RELATION_TYPES.friend;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      const curve = 34;
      const cx = mx - (dy / len) * curve;
      const cy = my + (dx / len) * curve;
      return '<path class="relation-edge" d="M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1) + '" stroke="' + meta.color + '"><title>' + MF.esc(MF.t(meta.label) + ': ' + MF.relationLabel(relation)) + '</title></path>';
    }).join('');
    const nodes = characters.map(function (character) {
      const point = points[character.id];
      const initials = String(character.name || '?').split(/\s+/).slice(0, 2).map(function (part) { return part.charAt(0); }).join('');
      return '<button type="button" class="relation-node" style="left:' + (point.x / W * 100).toFixed(2) + '%;top:' + (point.y / H * 100).toFixed(2) + '%" data-action="open-character" data-id="' + MF.esc(character.id) + '" title="' + MF.esc(character.name) + '">' +
        '<span class="relation-node-avatar">' + MF.esc(initials) + '</span>' +
        '<span class="relation-node-copy"><strong>' + MF.esc(character.name) + '</strong><small>' + MF.esc(character.title || character.role || '') + '</small></span></button>';
    }).join('');

    const list = filtered.map(function (relation) {
      const meta = MF.RELATION_TYPES[relation.type] || MF.RELATION_TYPES.friend;
      return '<div class="relation-row"><i style="background:' + meta.color + '"></i>' +
        '<div class="relation-row-copy"><strong>' + MF.esc(MF.t(meta.label)) + '</strong><span>' + MF.esc(MF.relationLabel(relation)) + (relation.note ? ' · ' + MF.esc(relation.note) : '') + '</span></div>' +
        '<button type="button" class="icon-btn" data-action="edit-relation" data-id="' + MF.esc(relation.id) + '" aria-label="' + MF.t('Изменить') + '">' + MF.icon('i-edit') + '</button>' +
        '<button type="button" class="icon-btn is-danger" data-action="delete-relation" data-id="' + MF.esc(relation.id) + '" aria-label="' + MF.t('Удалить') + '">' + MF.icon('i-trash') + '</button></div>';
    }).join('');

    return '<div class="view relations-page">' + head +
      '<div class="relations-toolbar"><div class="relation-filters">' + chips + '</div></div>' +
      '<div class="relations-canvas"><svg class="relations-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet">' + paths + '</svg>' + nodes + '</div>' +
      '<div class="relation-list">' + (list || '<div class="no-results"><strong>Нет связей с таким фильтром</strong>Попробуйте «Все связи».</div>') + '</div>' +
      '</div>';
  };

  MF.bindRelations = function () {
    MF.$$('[data-relation-filter]').forEach(function (button) {
      button.addEventListener('click', function () {
        MF.state.ui.relationFilter = button.getAttribute('data-relation-filter');
        MF.renderCurrentPage({ keepScroll: true });
      });
    });
  };
})();
