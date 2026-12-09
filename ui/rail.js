/* =========================================================
   Chronica — сайдбар-рельс 1.0 (поведение)
   Класс на <html> ставится ещё в <head>, здесь только кнопка,
   подсказки пунктов и сохранение выбора. Подключать после app.js.
   ========================================================= */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF) return;

  const KEY = 'mifarium.sidebarRail';
  const L = function (ru, en) { return MF.LANG === 'en' ? en : ru; };
  const root = document.documentElement;
  const wide = window.matchMedia('(min-width: 981px)');

  function isRail() { return root.classList.contains('sidebar-rail'); }

  function navItems() {
    return MF.$$('.sidebar .nav-item');
  }

  /* В рельсе у пункта нет видимой подписи — переносим её в title.
     Значение кэшируем в data, чтобы не зависеть от скрытого span. */
  function syncTitles() {
    navItems().forEach(function (item) {
      if (!item.dataset.railTitle) {
        const span = item.querySelector('span:not(.nav-count)');
        const text = span ? span.textContent.trim() : '';
        if (text) item.dataset.railTitle = text;
      }
      if (isRail() && wide.matches) {
        if (item.dataset.railTitle) item.title = item.dataset.railTitle;
      } else if (item.dataset.railTitle) {
        item.removeAttribute('title');
      }
    });
  }

  function syncButton() {
    const button = MF.$('#sidebarRailToggle');
    if (!button) return;
    const label = isRail() ? L('Развернуть меню', 'Expand menu') : L('Свернуть меню', 'Collapse menu');
    button.setAttribute('aria-expanded', String(!isRail()));
    button.setAttribute('aria-label', label);
    button.title = label;
  }

  function apply(rail, persist) {
    root.classList.toggle('sidebar-rail', !!rail);
    if (persist) {
      try { localStorage.setItem(KEY, rail ? '1' : '0'); } catch (e) {}
    }
    syncButton();
    syncTitles();
  }

  function buildToggle() {
    const sidebar = MF.$('#sidebar');
    if (!sidebar || MF.$('#sidebarRailToggle')) return;
    const footer = sidebar.querySelector('.sidebar-footer');
    if (!footer) return;
    const button = document.createElement('button');
    button.id = 'sidebarRailToggle';
    button.type = 'button';
    button.className = 'sidebar-rail-toggle';
    button.innerHTML = MF.icon('i-chevron-left') + '<span>' + L('Свернуть', 'Collapse') + '</span>';
    button.addEventListener('click', function () { apply(!isRail(), true); });
    /* в самом низу, после настроек — как в редакторах кода */
    const version = footer.querySelector('.sidebar-version');
    if (version) footer.insertBefore(button, version);
    else footer.appendChild(button);
  }

  function start() {
    buildToggle();
    apply(isRail(), false);
    if (wide.addEventListener) {
      wide.addEventListener('change', function () { syncTitles(); syncButton(); });
    } else if (wide.addListener) {
      wide.addListener(function () { syncTitles(); syncButton(); });
    }
  }

  /* Кнопка живёт в статичной разметке сайдбара, поэтому достаточно дождаться
     готовности документа — перерисовка страниц её не затрагивает. */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  MF.rail = {
    isRail: isRail,
    set: function (value) { apply(!!value, true); }
  };
})();
