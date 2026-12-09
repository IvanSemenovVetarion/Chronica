/* =========================================================
   Chronica — bento-обзор 1.0 (разметка)
   Ничего не перерисовывает: после рендера главной
   1) помечает существующие плитки именами областей,
   2) вставляет плитку «Герой дня» (портрет + имя + переход в лист),
   3) если в мире нет цитат — добавляет эпиграф из девиза мира.
   Без этого файла страница остаётся прежней. Подключать после views.js.
   ========================================================= */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || typeof MF.$ !== 'function') return;

  /* Подписи новых плиток — на обоих языках интерфейса. */
  const L = function (ru, en) { return MF.LANG === 'en' ? en : ru; };

  function data() {
    return (MF.state && MF.state.data) || null;
  }

  /* Стабильный «герой дня»: один и тот же в течение дня, без прыжков при
     перерисовке. Сортируем по id, чтобы порядок не зависел от updatedAt. */
  function dayCharacter() {
    const world = data();
    const list = world && Array.isArray(world.characters) ? world.characters : [];
    if (!list.length) return null;
    const now = new Date();
    const seed = now.getFullYear() * 400 + (now.getMonth() + 1) * 32 + now.getDate();
    const sorted = list.slice().sort(function (a, b) {
      return String(a.id).localeCompare(String(b.id));
    });
    return sorted[seed % sorted.length];
  }

  function dayMedia(character) {
    if (character.portrait) {
      return '<img src="' + MF.esc(character.portrait) + '" alt="" loading="lazy">';
    }
    return MF.portraitArt ? MF.portraitArt(character) : '';
  }

  function dayTile() {
    const character = dayCharacter();
    if (!character) {
      return '<section class="panel bento-day is-empty">' +
        '<div class="bento-day-copy">' +
        '<span class="bento-kicker">' + L('Герой дня', 'Hero of the day') + '</span>' +
        '<h3>' + L('Пока никого нет', 'Nobody here yet') + '</h3>' +
        '<p>' + L('Создайте первого героя — и здесь появится его портрет.', 'Create the first hero and their portrait will live here.') + '</p>' +
        '<button class="btn btn-soft btn-sm" data-action="new-character">' + MF.icon('i-plus') + L('Создать героя', 'Create a hero') + '</button>' +
        '</div></section>';
    }
    const sub = [character.title, character.role].filter(Boolean)[0] || MF.raceName(character) || '';
    return '<article class="panel bento-day" role="button" tabindex="0"' +
      ' data-action="open-character" data-id="' + MF.esc(character.id) + '"' +
      ' aria-label="' + L('Открыть лист героя дня: ', 'Open hero of the day: ') + MF.esc(character.name) + '">' +
      '<div class="bento-day-art">' + dayMedia(character) + '</div>' +
      '<div class="bento-day-copy">' +
      '<span class="bento-kicker">' + L('Герой дня', 'Hero of the day') + '</span>' +
      '<h3>' + MF.esc(character.name) + '</h3>' +
      (sub ? '<p>' + MF.esc(sub) + '</p>' : '') +
      '<span class="bento-day-link">' + L('Открыть лист', 'Open sheet') + ' ' + MF.icon('i-arrow-left') + '</span>' +
      '</div></article>';
  }

  function escapeHtml(value) {
    return MF.esc(String(value == null ? '' : value));
  }

  /* Эпиграф: в мирах без цитат полоса закрывает сетку девизом мира. */
  function ensureQuote(view, rightColumn) {
    if (!rightColumn || view.querySelector('.quote-panel')) return;
    const world = (data() && data().world) || {};
    const text = world.tagline;
    if (!text) return;
    const palette = document.createElement('div');
    palette.innerHTML = '<section class="panel quote-panel">' +
      '<div class="quote-mark">“</div>' +
      '<blockquote>' + escapeHtml(text) + '</blockquote>' +
      '<cite>' + escapeHtml(world.name || '') + (world.era ? ' · ' + escapeHtml(world.era) : '') + '</cite>' +
      '</section>';
    rightColumn.appendChild(palette.firstElementChild);
  }

  function enhance() {
    const view = MF.$('#page .view');
    if (!view || view.dataset.bento === '1') return;
    const grid = view.querySelector('.dash-grid');
    if (!grid) return;                          /* не главная — ничего не делаем */

    view.dataset.bento = '1';
    view.classList.add('bento');
    if (view.querySelector('.demo-banner')) view.classList.add('has-banner');

    const columns = grid.querySelectorAll(':scope > .dash-column');
    const feedColumn = columns[0];
    const sideColumn = columns[1];

    if (feedColumn) {
      const panels = feedColumn.querySelectorAll(':scope > .panel');
      if (panels[0]) panels[0].classList.add('bento-activity');
      if (panels[1]) panels[1].classList.add('bento-timeline');
    }

    if (sideColumn) {
      ensureQuote(view, sideColumn);
      const holder = document.createElement('div');
      holder.innerHTML = dayTile();
      const tile = holder.firstElementChild;
      const quote = sideColumn.querySelector('.quote-panel');
      if (quote) sideColumn.insertBefore(tile, quote);
      else sideColumn.appendChild(tile);
    }
  }

  const originalAfterPageRender = MF.afterPageRender;
  MF.afterPageRender = function (page) {
    if (typeof originalAfterPageRender === 'function') originalAfterPageRender.call(MF, page);
    if (page === 'dashboard') {
      try {
        enhance();
      } catch (error) {
        /* обзор не должен ломать навигацию: без bento страница просто останется прежней */
        if (window.console && console.warn) console.warn('bento: не удалось разложить обзор', error);
      }
    }
  };
})();
