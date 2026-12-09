/* =========================================================
   Chronica — View Transitions 1.0
   Подключать ПОСЛЕДНИМ, после app.js / views.js / forms.js.
   1) Смена разделов: плавный уход/приход страницы.
   2) Карточка → drawer: портрет и имя «перелетают» (shared element).
   3) Закрытие drawer: выезд вправо.
   Фолбэк: оригинальное поведение без анимации.
   ========================================================= */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF) return;

  const supported = typeof document.startViewTransition === 'function';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let busy = false;

  /* Пользовательский выключатель: тяжёлые переходы на слабой машине
     отключаются целиком, остаётся прежняя анимация окна. */
  const STORE_KEY = 'mifarium.viewTransitions';
  let userEnabled = true;
  try { userEnabled = localStorage.getItem(STORE_KEY) !== '0'; } catch (e) {}

  /* Полёт карточка → лист: на замерах это самый дорогой переход (два
     полноэкранных снимка плюс размытая подложка), на слабых машинах даёт
     рывок на входе. Поэтому по умолчанию выключен, включается осознанно. */
  const SHEETS_KEY = 'mifarium.viewTransitions.sheets';
  let sheetsEnabled = true;
  try { sheetsEnabled = localStorage.getItem(SHEETS_KEY) !== '0'; } catch (e) {}

  function enabled() {
    return supported &&
      userEnabled &&
      !reduceMotion.matches &&
      !document.documentElement.classList.contains('effects-lite') &&
      document.body.classList.contains('ready') &&   /* не анимируем загрузку */
      !busy;
  }

  function transition(setupOld, update, setupNew, cleanup) {
    busy = true;
    let vt;
    try {
      if (setupOld) setupOld();                       /* имена для СТАРОГО снимка */
      vt = document.startViewTransition(function () {
        update();                                     /* ваша оригинальная логика */
        if (setupNew) setupNew();                     /* имена для НОВОГО снимка */
      });
    } catch (e) {
      busy = false;
      if (cleanup) cleanup();
      return null;
    }
    vt.ready.catch(function () {});                   /* пропущенный переход — не ошибка */
    vt.finished.finally(function () {
      busy = false;
      if (cleanup) cleanup();
    });
    return vt;
  }

  /* Состояние слоя наружу: пригодится для проверок и отладки в приложении. */
  MF.vt = {
    supported: supported,
    enabled: enabled,
    isBusy: function () { return busy; },
    isUserEnabled: function () { return userEnabled; },
    setEnabled: function (value) {
      userEnabled = !!value;
      sheetsEnabled = userEnabled;
      try {
        localStorage.setItem(STORE_KEY, userEnabled ? '1' : '0');
        localStorage.setItem(SHEETS_KEY, sheetsEnabled ? '1' : '0');
      } catch (e) {}
      return userEnabled;
    },
    isSheetsEnabled: function () { return sheetsEnabled; },
    setSheets: function (value) {
      sheetsEnabled = !!value;
      try { localStorage.setItem(SHEETS_KEY, sheetsEnabled ? '1' : '0'); } catch (e) {}
      return sheetsEnabled;
    }
  };

  /* ---------- 1. Навигация ---------- */
  const origNavigate = MF.navigate;
  let navToken = 0;
  if (typeof origNavigate === 'function') {
    MF.navigate = function (page, options) {
      const pageEl = MF.$('#page');
      /* Каждый вызов отменяет отложенный кадр предыдущего: иначе быстрый ряд
         переходов дорисовывал старую страницу поверх свежей. */
      const token = ++navToken;
      if (!pageEl || page === MF.state.page) {
        return origNavigate.call(MF, page, options);
      }
      if (!enabled()) return origNavigate.call(MF, page, options);
      pageEl.classList.add('vt-page');
      return transition(
        null,
        function () {
          if (token !== navToken) return;             /* устаревший кадр */
          origNavigate.call(MF, page, options);
        },
        null,
        function () { if (token === navToken) pageEl.classList.remove('vt-page'); }
      );
    };
  }
  /* hashchange (кнопки «назад/вперёд») вызывает MF.navigate — покрыто автоматически */

  /* ---------- 2. Карточка → drawer ---------- */
  const SHEETS = {
    openCharacterSheet: 'open-character',
    openLocationSheet: 'open-location',
    openFactionSheet: 'open-faction',
    openRegionSheet: 'open-region',
    openRaceSheet: 'open-race',
    openLoreSheet: 'open-lore',
    openBookSheet: 'open-book',
    openEventSheet: 'open-event',
    openNoteSheet: 'open-note'
  };

  Object.keys(SHEETS).forEach(function (fnName) {
    const orig = MF[fnName];
    if (typeof orig !== 'function') return;
    const action = SHEETS[fnName];
    MF[fnName] = function (id) {
      if (!sheetsEnabled || !enabled()) return orig.call(MF, id);
      /* источник: карточка в текущем списке (может не быть — поиск, журнал, карта) */
      const card = id
        ? document.querySelector('[data-action="' + action + '"][data-id="' + String(id).replace(/"/g, '\\"') + '"]')
        : null;
      const oldImg = card ? card.querySelector('img') : null;
      const oldTitle = card ? card.querySelector('h3, h2') : null;
      const named = [];
      function name(el, v) { if (el) { el.style.viewTransitionName = v; named.push(el); } }
      function unname(el) { if (el) el.style.viewTransitionName = ''; }
      /* Пока идёт снимок, лист нельзя анимировать дважды: собственный
         drawerIn + vt-sheet-in на одном элементе давали рывок на входе. */
      const root = document.documentElement;
      root.classList.add('vt-drawer');
      return transition(
        function () {
          name(oldImg, 'sheet-hero');
          name(oldTitle, 'sheet-title');
        },
        function () { orig.call(MF, id); },
        function () {
          /* обязательно снять имена с карточки: она осталась в DOM под оверлеем,
             иначе два элемента с одним именем — и переход сорвётся */
          unname(oldImg);
          unname(oldTitle);
          const drawer = MF.$('#modalRoot .drawer');
          if (!drawer) return;
          name(drawer, 'sheet-panel');
          /* эвристика: первый портрет и первый заголовок в листе */
          name(drawer.querySelector('.drawer-scroll img'), 'sheet-hero');
          name(drawer.querySelector('h1, h2'), 'sheet-title');
        },
        function () { named.forEach(unname); root.classList.remove('vt-drawer'); }
      );
    };
  });

  /* ---------- 3. Закрытие drawer (Esc, подложка, крестик) ---------- */
  const origCloseTop = MF.closeTopOverlay;
  if (typeof origCloseTop === 'function') {
    MF.closeTopOverlay = function (force) {
      if (!sheetsEnabled || !enabled()) return origCloseTop.call(MF, force);
      const root = MF.$('#modalRoot');
      const top = root && root.lastElementChild;
      const drawer = top ? top.querySelector('.drawer') : null;
      /* модалки-формы и окна с недописанным черновиком не трогаем */
      if (!drawer) return origCloseTop.call(MF, force);
      if (!force && MF.overlayHasDraft && MF.overlayHasDraft(top)) return origCloseTop.call(MF, force);
      drawer.style.viewTransitionName = 'sheet-panel';
      const vt = transition(
        null,
        function () { origCloseTop.call(MF, force); },
        null,
        function () { drawer.style.viewTransitionName = ''; }
      );
      return vt || true;                              /* handleEscape ждёт truthy */
    };
  }
})();
