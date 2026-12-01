/* =========================================================
   Chronica — перекрёстные ссылки и обратные ссылки
   Синтаксис в тексте: [[Имя]] или [[id|Подпись]]
   ========================================================= */
(function () {
  'use strict';
  const MF = window.MF;

  const KINDS = [
    { type: 'character', collection: 'characters', title: 'name' },
    { type: 'location', collection: 'locations', title: 'name' },
    { type: 'region', collection: 'regions', title: 'name' },
    { type: 'faction', collection: 'factions', title: 'name' },
    { type: 'race', collection: 'races', title: 'name' },
    { type: 'lore', collection: 'lore', title: 'title' },
    { type: 'event', collection: 'events', title: 'title' },
    { type: 'note', collection: 'notes', title: 'title' },
    { type: 'book', collection: 'books', title: 'title' },
    { type: 'catalogItem', collection: 'catalogItems', title: 'name' }
  ];

  const TEXT_FIELDS = {
    character: ['description', 'personality', 'appearance', 'quote', 'fears', 'goals', 'secret', 'habits'],
    location: ['description'],
    region: ['description'],
    faction: ['description', 'ideology'],
    race: ['description', 'traits'],
    lore: ['summary', 'content'],
    event: ['description'],
    note: ['content'],
    book: ['description'],
    catalogItem: ['description']
  };

  function titleOf(kind, item) {
    if (!item) return '';
    return String(item[kind.title] || item.name || item.title || '');
  }

  MF.mentionTarget = function (inner) {
    const raw = String(inner || '').trim();
    if (!raw) return null;
    let id = '';
    let label = raw;
    const pipe = raw.indexOf('|');
    if (pipe !== -1) {
      id = raw.slice(0, pipe).trim();
      label = raw.slice(pipe + 1).trim() || id;
    }
    const data = MF.state.data;
    if (!data) return null;
    if (id) {
      for (let k = 0; k < KINDS.length; k++) {
        const kind = KINDS[k];
        const list = data[kind.collection] || [];
        const item = list.find(function (entry) { return entry.id === id; });
        if (item) return { type: kind.type, id: item.id, label: label || titleOf(kind, item) };
      }
      return null;
    }
    const needle = MF.normalize(raw);
    if (!needle) return null;
    for (let k = 0; k < KINDS.length; k++) {
      const kind = KINDS[k];
      const list = data[kind.collection] || [];
      const item = list.find(function (entry) { return MF.normalize(titleOf(kind, entry)) === needle; });
      if (item) return { type: kind.type, id: item.id, label: titleOf(kind, item) };
    }
    return null;
  };

  function mentionMarkup(inner) {
    const target = MF.mentionTarget(inner);
    const fallback = String(inner || '').replace(/^\s+|\s+$/g, '');
    const label = target ? target.label : fallback;
    if (!target) {
      return '<span class="mention mention--broken" title="Ссылка не найдена">' + MF.esc(label) + '</span>';
    }
    return '<button type="button" class="mention" data-action="open-mention" data-kind="' + MF.esc(target.type) + '" data-id="' + MF.esc(target.id) + '">' + MF.esc(label) + '</button>';
  }

  MF.linkify = function (text) {
    if (text === null || text === undefined || text === '') return '';
    const value = String(text);
    const lines = value.split(/\r?\n/);
    return lines.map(function (line) {
      let out = '';
      let last = 0;
      const regex = /\[\[([^\]]+)\]\]/g;
      let match;
      while ((match = regex.exec(line)) !== null) {
        out += MF.esc(line.slice(last, match.index));
        out += mentionMarkup(match[1]);
        last = match.index + match[0].length;
      }
      out += MF.esc(line.slice(last));
      return out;
    }).join('<br>');
  };

  MF.stripMentions = function (text) {
    return String(text || '').replace(/\[\[([^\]]+)\]\]/g, function (all, inner) {
      const pipe = inner.indexOf('|');
      return pipe === -1 ? inner : inner.slice(pipe + 1);
    });
  };

  MF.collectBacklinks = function (type, id) {
    const target = { type: type, id: id };
    const data = MF.state.data;
    if (!data) return [];
    const found = [];
    const seen = {};
    KINDS.forEach(function (kind) {
      const fields = TEXT_FIELDS[kind.type] || [];
      if (!fields.length) return;
      (data[kind.collection] || []).forEach(function (item) {
        if (!item || (kind.type === target.type && item.id === target.id)) return;
        fields.forEach(function (field) {
          const text = item[field];
          if (!text) return;
          const regex = /\[\[([^\]]+)\]\]/g;
          let match;
          while ((match = regex.exec(String(text))) !== null) {
            const mention = MF.mentionTarget(match[1]);
            if (!mention || mention.type !== target.type || mention.id !== target.id) continue;
            const key = kind.type + '|' + item.id;
            if (seen[key]) return;
            seen[key] = true;
            const plain = MF.stripMentions(String(text)).replace(/\s+/g, ' ').trim();
            found.push({
              type: kind.type,
              id: item.id,
              title: titleOf(kind, item),
              excerpt: plain.slice(0, 160)
            });
            return;
          }
        });
      });
    });
    return found;
  };

  MF.backlinksSection = function (type, id) {
    const links = MF.collectBacklinks(type, id);
    if (!links.length) return '';
    return '<div class="drawer-section backlinks-section"><h3>' + MF.t('Упоминается в') + '</h3><div class="backlinks">' +
      links.map(function (link) {
        return '<button type="button" class="backlink" data-action="open-mention" data-kind="' + MF.esc(link.type) + '" data-id="' + MF.esc(link.id) + '">' +
          '<strong>' + MF.esc(link.title) + '</strong><span>' + MF.esc(link.excerpt) + '</span></button>';
      }).join('') + '</div></div>';
  };

  MF.openMention = function (type, id) {
    if (!type || !id) return;
    if (MF.openEntity) MF.openEntity(type, id);
  };
})();
