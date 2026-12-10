/* =========================================================
   Chronica — custom classes & races 1.0 (поведение)
   data.customClasses / data.customRaces, вкладка «Свои» на странице
   D&D и подстановка в форму листа (класс — select, народ — datalist).
   ========================================================= */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF) return;

  const L = function (ru, en) { return MF.LANG === 'en' ? en : ru; };

  function data() { return MF.state.data || (MF.state.data = {}); }
  function classes() {
    const d = data();
    if (!Array.isArray(d.customClasses)) d.customClasses = [];
    return d.customClasses;
  }
  function races() {
    const d = data();
    if (!Array.isArray(d.customRaces)) d.customRaces = [];
    return d.customRaces;
  }
  function save() { if (MF.saveNow) { try { MF.saveNow(); } catch (e) {} } }
  function render() { if (MF.renderCurrentPage) MF.renderCurrentPage({ keepScroll: true }); }
  function value(id) {
    const el = MF.$('#' + id);
    return el ? String(el.value || '').trim() : '';
  }

  /* ---------- список ---------- */
  function listMarkup(items, kind, describe) {
    if (!items.length) {
      return '<p class="dnd-custom-empty">' + (kind === 'class'
        ? L('Своих классов пока нет. Создайте первый — он появится в форме листа.', 'No custom classes yet. Create one and it will show up in the sheet form.')
        : L('Своих народов пока нет. Название подставится в поле «Вид / раса».', 'No custom races yet. Names will be suggested in the sheet form.')) + '</p>';
    }
    return '<ul class="dnd-custom-list">' + items.map(function (item) {
      return '<li><span class="dnd-custom-copy"><strong>' + MF.esc(item.name) + '</strong>' +
        '<small>' + MF.esc(describe(item)) + '</small></span>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-dq-custom-del="' + kind + '" data-dq-custom-id="' + MF.esc(item.id) + '" title="' + L('Удалить', 'Delete') + '">' + MF.icon('i-trash') + '</button></li>';
    }).join('') + '</ul>';
  }

  MF.renderDndCustom = function () {
    const classList = classes();
    const raceList = races();
    return '<div class="dnd-section-head"><div><span class="dnd-kicker">' + L('Свои правила', 'Own rules') + '</span>' +
      '<h2>' + L('Классы и народы', 'Classes and species') + '</h2>' +
      '<p>' + L('Домашние классы и народы для листов персонажа. Появляются в форме листа рядом со стандартными; стандартные книги не меняются.', 'Homebrew classes and species for character sheets. They appear in the sheet form next to the official lists; the SRD data stays untouched.') + '</p></div></div>' +
      '<div class="dnd-custom-grid">' +
        '<section class="panel dnd-custom-card"><h3>' + L('Свой класс', 'Custom class') + '</h3>' +
        '<p class="dnd-custom-hint">' + L('Кость хитов и основные характеристики попадут в подсказку выпадающего списка.', 'Hit die and primary abilities show up in the dropdown hint.') + '</p>' +
        '<div class="dnd-custom-form">' +
        '<input class="input" id="dqClassName" maxlength="60" placeholder="' + L('Название класса', 'Class name') + '">' +
        '<div class="dnd-custom-row"><select class="select" id="dqClassHit" aria-label="' + L('Кость хитов', 'Hit die') + '"><option value="d6">d6</option><option value="d8" selected>d8</option><option value="d10">d10</option><option value="d12">d12</option></select>' +
        '<input class="input" id="dqClassPrimary" maxlength="24" placeholder="' + L('Сила, Тело', 'Str, Con') + '" aria-label="' + L('Основные характеристики', 'Primary abilities') + '"></div>' +
        '<textarea class="input" id="dqClassFeatures" maxlength="600" placeholder="' + L('Особенности по уровням, по одной на строку', 'Features by level, one per line') + '"></textarea>' +
        '<button type="button" class="btn btn-primary btn-sm" data-dq-custom-add="class">' + MF.icon('i-plus') + L('Добавить класс', 'Add class') + '</button>' +
        '</div>' + listMarkup(classList, 'class', function (item) {
          return [item.hit, item.primary, (item.features || '').split('\n').filter(Boolean).length + ' ' + L('особ.', 'features')].filter(Boolean).join(' · ');
        }) + '</section>' +
        '<section class="panel dnd-custom-card"><h3>' + L('Свой народ', 'Custom species') + '</h3>' +
        '<p class="dnd-custom-hint">' + L('Скорость и черты — просто памятка: они не меняют расчёты листа.', 'Speed and traits are a reminder only: they do not change sheet math.') + '</p>' +
        '<div class="dnd-custom-form">' +
        '<input class="input" id="dqRaceName" maxlength="60" placeholder="' + L('Название народа', 'Species name') + '">' +
        '<div class="dnd-custom-row"><input class="input" id="dqRaceSpeed" maxlength="12" placeholder="30 фт" aria-label="' + L('Скорость', 'Speed') + '">' +
        '<input class="input" id="dqRaceTraits" maxlength="120" placeholder="' + L('Черты', 'Traits') + '" aria-label="' + L('Черты', 'Traits') + '"></div>' +
        '<button type="button" class="btn btn-primary btn-sm" data-dq-custom-add="race">' + MF.icon('i-plus') + L('Добавить народ', 'Add species') + '</button>' +
        '</div>' + listMarkup(raceList, 'race', function (item) {
          return [item.speed, item.traits].filter(Boolean).join(' · ');
        }) + '</section>' +
      '</div>';
  };

  /* ---------- создание и удаление ---------- */
  MF.addCustomDndClass = function () {
    const name = value('dqClassName');
    if (!name) { MF.toast(L('Нужно название', 'Name required'), L('Введите название класса.', 'Enter a class name.'), 'error'); return false; }
    const list = classes();
    if (list.some(function (item) { return item.name.toLowerCase() === name.toLowerCase(); })) {
      MF.toast(L('Уже есть', 'Already exists'), L('Класс с таким названием уже создан.', 'A class with this name already exists.'), 'info');
      return false;
    }
    list.push({
      id: MF.uid('cls'),
      name: name,
      hit: value('dqClassHit') || 'd8',
      primary: value('dqClassPrimary'),
      features: value('dqClassFeatures'),
      createdAt: new Date().toISOString()
    });
    save();
    render();
    MF.toast(L('Класс добавлен', 'Class added'), name + ' ' + L('появится в форме листа.', 'is now available in the sheet form.'), 'success');
    return true;
  };

  MF.addCustomDndRace = function () {
    const name = value('dqRaceName');
    if (!name) { MF.toast(L('Нужно название', 'Name required'), L('Введите название народа.', 'Enter a species name.'), 'error'); return false; }
    const list = races();
    if (list.some(function (item) { return item.name.toLowerCase() === name.toLowerCase(); })) {
      MF.toast(L('Уже есть', 'Already exists'), L('Народ с таким названием уже создан.', 'A species with this name already exists.'), 'info');
      return false;
    }
    list.push({
      id: MF.uid('race'),
      name: name,
      speed: value('dqRaceSpeed'),
      traits: value('dqRaceTraits'),
      createdAt: new Date().toISOString()
    });
    save();
    render();
    MF.toast(L('Народ добавлен', 'Species added'), name + ' ' + L('подставится в поле «Вид / раса».', 'will be suggested in the sheet form.'), 'success');
    return true;
  };

  MF.removeCustomDnd = function (kind, id) {
    const list = kind === 'class' ? classes() : races();
    const index = list.findIndex(function (item) { return item.id === id; });
    if (index === -1) return;
    const removed = list.splice(index, 1)[0];
    save();
    render();
    MF.toast(L('Удалено', 'Removed'), removed.name + ' ' + L('убрано из списка. Уже созданные листы не меняются.', 'removed from the list. Existing sheets keep their text.'), 'info');
  };

  /* ---------- подстановка в форму листа ---------- */
  function decorateSheetForm() {
    const classSelect = MF.$('#fld_className');
    if (classSelect) {
      const existing = Array.prototype.map.call(classSelect.options, function (option) { return option.value.toLowerCase(); });
      classes().forEach(function (item) {
        if (existing.indexOf(item.name.toLowerCase()) !== -1) return;
        const option = document.createElement('option');
        option.value = item.name;
        option.textContent = item.name + (item.hit ? ' · ' + item.hit : '') + (item.primary ? ' · ' + item.primary : '') + ' · ' + L('свой', 'custom');
        classSelect.appendChild(option);
      });
    }

    const species = MF.$('#fld_species');
    const customRaces = races();
    if (species && customRaces.length) {
      let list = MF.$('#dqSpeciesList');
      if (!list) {
        list = document.createElement('datalist');
        list.id = 'dqSpeciesList';
        document.body.appendChild(list);
      }
      list.innerHTML = customRaces.map(function (item) {
        return '<option value="' + MF.esc(item.name) + '"' + (item.speed || item.traits ? ' label="' + MF.esc([item.speed, item.traits].filter(Boolean).join(' · ')) + '"' : '') + '></option>';
      }).join('');
      species.setAttribute('list', 'dqSpeciesList');
    }
  }

  const originalOpen = MF.openDndSheetForm;
  if (typeof originalOpen === 'function') {
    MF.openDndSheetForm = function () {
      const result = originalOpen.apply(MF, arguments);
      try { decorateSheetForm(); } catch (e) {}
      return result;
    };
  }

  /* ---------- делегирование ---------- */
  document.addEventListener('click', function (event) {
    const target = event.target;
    if (!target || !target.closest) return;

    const add = target.closest('[data-dq-custom-add]');
    if (add) {
      event.preventDefault();
      const kind = add.getAttribute('data-dq-custom-add');
      if (kind === 'class') MF.addCustomDndClass();
      else MF.addCustomDndRace();
      return;
    }

    const del = target.closest('[data-dq-custom-del]');
    if (del) {
      event.preventDefault();
      MF.removeCustomDnd(del.getAttribute('data-dq-custom-del'), del.getAttribute('data-dq-custom-id'));
    }
  }, true);

  MF.dndCustom = { classes: classes, races: races };
})();
