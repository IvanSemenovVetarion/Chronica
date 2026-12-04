/* =========================================================
   Chronica — календарь мира
   Даты из карточек и событий, месяцы, эры, луны, сезоны, праздники.
   ========================================================= */
(function () {
  'use strict';
  const MF = window.MF;

  const KIND_META = {
    birth: { label: 'Рождение', icon: 'i-heart', page: 'characters' },
    death: { label: 'Смерть', icon: 'i-hourglass', page: 'characters' },
    event: { label: 'Событие', icon: 'i-calendar', page: 'timeline' },
    holiday: { label: 'Праздник', icon: 'i-sparkles', page: null }
  };

  MF.calendarEntries = function () {
    const data = MF.state.data;
    if (!data) return [];
    const entries = [];
    (data.characters || []).forEach(function (character) {
      const tree = (data.trees || []).find(function (item) { return item.id === character.treeId; });
      const subtitle = [character.title || character.role || '', tree ? MF.t(tree.name) : ''].filter(Boolean).join(' · ');
      if (character.birthYear !== '' && character.birthYear !== null && character.birthYear !== undefined) {
        entries.push({
          kind: 'birth', year: Number(character.birthYear),
          month: Number(character.birthMonth) || 0, day: Number(character.birthDay) || 0,
          title: character.name, subtitle: subtitle,
          entityType: 'character', entityId: character.id
        });
      }
      if (character.deathYear !== '' && character.deathYear !== null && character.deathYear !== undefined) {
        entries.push({
          kind: 'death', year: Number(character.deathYear),
          month: Number(character.deathMonth) || 0, day: Number(character.deathDay) || 0,
          title: character.name, subtitle: subtitle,
          entityType: 'character', entityId: character.id
        });
      }
    });
    (data.events || []).forEach(function (event) {
      const year = MF.eventYearValue(event);
      if (year === '') return;
      entries.push({
        kind: 'event', year: Number(year),
        month: Number(event.month) || 0, day: Number(event.day) || 0,
        title: event.title, subtitle: event.era || '', era: event.era || '',
        entityType: 'event', entityId: event.id, eventType: event.type
      });
    });
    return entries.filter(function (entry) { return Number.isFinite(entry.year); });
  };

  function sortEntries(a, b) {
    if (a.year !== b.year) return a.year - b.year;
    if (a.month !== b.month) return a.month - b.month;
    return a.day - b.day;
  }

  function datesLabel(count) {
    if (MF.LANG === 'en') return count + (count === 1 ? ' date' : ' dates');
    return count + ' ' + MF.plural(count, 'дата', 'даты', 'дат');
  }

  function yearLabel(year) {
    return MF.worldDateLabel(year, '', '');
  }

  function currentWorldYear() {
    const value = String((MF.state.data.world && MF.state.data.world.currentYear) || '');
    const match = value.match(/-?\d+/);
    return match ? Number(match[0]) : null;
  }

  function holidayEntries(year) {
    return MF.calendarConfig().holidays.map(function (holiday) {
      return {
        kind: 'holiday', year: year,
        month: holiday.month, day: holiday.day,
        title: holiday.name, subtitle: '',
        entityType: null, entityId: ''
      };
    });
  }

  function renderSky(year) {
    const cal = MF.calendarConfig();
    const cards = [];
    if (cal.seasons.length) {
      cards.push('<div class="calendar-sky-card"><div class="calendar-sky-title">' + MF.icon('i-compass') + MF.t('Сезоны') + '</div><ul>' +
        cal.seasons.map(function (season) {
          const from = MF.worldDateLabel(year, season.month, season.day);
          const to = season.endMonth ? MF.worldDateLabel(year, season.endMonth, season.endDay) : '';
          return '<li><span>' + MF.esc(season.name) + '</span><strong>' + MF.esc(from + (to ? ' — ' + to : '')) + '</strong></li>';
        }).join('') + '</ul></div>');
    }
    if (cal.moons.length) {
      cards.push('<div class="calendar-sky-card"><div class="calendar-sky-title">' + MF.icon('i-moon') + MF.t('Луны') + '</div><ul>' +
        cal.moons.map(function (moon) {
          const dates = [];
          const days = MF.calendarYearDays();
          let previous = MF.moonPhaseAt(1, moon);
          for (let day = 2; day <= days && dates.length < 8; day++) {
            const phase = MF.moonPhaseAt(day, moon);
            if (previous < 0.5 && phase >= 0.5) {
              const date = MF.dateFromDayOfYear(day);
              dates.push(MF.worldDateLabel(year, date.month, date.day));
            }
            previous = phase;
          }
          return '<li><span><i class="moon-dot" style="background:' + MF.esc(moon.color) + '"></i>' + MF.esc(moon.name) + '</span><strong>' + MF.esc(dates.join(' · ')) + '</strong></li>';
        }).join('') + '</ul></div>');
    }
    if (cal.holidays.length) {
      cards.push('<div class="calendar-sky-card"><div class="calendar-sky-title">' + MF.icon('i-sparkles') + MF.t('Праздники') + '</div><ul>' +
        cal.holidays.map(function (holiday) {
          return '<li><span>' + MF.esc(holiday.name) + '</span><strong>' + MF.esc(MF.worldDateLabel(year, holiday.month, holiday.day)) + '</strong></li>';
        }).join('') + '</ul></div>');
    }
    if (!cards.length) return '';
    return '<div class="calendar-sky">' + cards.join('') + '</div>';
  }

  MF.worldCalendarMonths = function () {
    return MF.calendarMonths().map(function (month) { return month.name; });
  };

  MF.renderCalendarPage = function () {
    const cal = MF.calendarConfig();
    const all = MF.calendarEntries().sort(sortEntries);
    const filter = MF.state.ui.calendarFilter || 'all';
    const selected = MF.state.ui.calendarYear === 'all' || MF.state.ui.calendarYear === undefined
      ? 'all'
      : String(MF.state.ui.calendarYear);
    const selectedYear = selected === 'all' ? null : Number(selected);
    const years = all.map(function (entry) { return entry.year; }).filter(function (year, index, list) { return list.indexOf(year) === index; }).sort(function (a, b) { return a - b; });
    const holidays = selectedYear === null ? [] : holidayEntries(selectedYear);
    const base = all.concat(holidays);
    const visible = base.filter(function (entry) {
      if (filter !== 'all' && entry.kind !== filter) return false;
      if (selected !== 'all' && String(entry.year) !== selected) return false;
      return true;
    });
    const counts = { all: all.length, birth: 0, death: 0, event: 0, holiday: cal.holidays.length };
    all.forEach(function (entry) { counts[entry.kind] += 1; });
    const chips = [
      { id: 'all', label: 'Все даты' },
      { id: 'birth', label: 'Рождения' },
      { id: 'death', label: 'Смерти' },
      { id: 'event', label: 'События' },
      { id: 'holiday', label: 'Праздники' }
    ].map(function (chip) {
      return '<button type="button" class="calendar-chip' + (filter === chip.id ? ' is-active' : '') + '" data-calendar-kind="' + chip.id + '">' +
        MF.esc(MF.t(chip.label)) + '<span>' + counts[chip.id] + '</span></button>';
    }).join('');
    const yearOptions = '<option value="all"' + (selected === 'all' ? ' selected' : '') + '>' + MF.t('Все годы') + '</option>' +
      years.slice().reverse().map(function (year) {
        return '<option value="' + year + '"' + (selected === String(year) ? ' selected' : '') + '>' + MF.esc(yearLabel(year)) + '</option>';
      }).join('');

    let content = '';
    if (!all.length && !cal.holidays.length) {
      content = '<div class="empty-state calendar-empty"><div class="empty-medallion">' + MF.icon('i-calendar') + '</div>' +
        '<h2 class="empty-title">' + MF.t('Пока нет дат') + '</h2>' +
        '<p class="empty-text">' + MF.t('Добавьте дату рождения в карточку героя или дату события — и они появятся здесь.') + '</p>' +
        '<div class="calendar-empty-actions"><button class="btn btn-primary" data-action="new-character">' + MF.icon('i-plus') + 'Новый герой</button>' +
        '<button class="btn btn-soft" data-action="new-event">' + MF.icon('i-hourglass') + 'Новое событие</button></div></div>';
    } else if (!visible.length) {
      content = '<div class="no-results"><strong>' + (filter === 'holiday' && selected === 'all' ? 'Выберите год' : 'Даты не указаны') + '</strong>' +
        (filter === 'holiday' && selected === 'all' ? 'Праздники повторяются каждый год — выберите год, чтобы увидеть их.' : 'В выбранном году или фильтре нет дат. Попробуйте «Все годы».') + '</div>';
    } else {
      const groups = [];
      visible.forEach(function (entry) {
        let group = groups.find(function (item) { return item.year === entry.year; });
        if (!group) { group = { year: entry.year, entries: [] }; groups.push(group); }
        group.entries.push(entry);
      });
      content = groups.map(function (group) {
        const era = cal.eras.length ? MF.eraForYear(group.year) : (group.entries.map(function (entry) { return entry.era; }).find(Boolean) || '');
        return '<section class="calendar-year">' +
          '<header class="calendar-year-head"><span class="calendar-year-value">' + MF.esc(yearLabel(group.year)) + '</span>' +
          (era ? '<span class="calendar-year-era">' + MF.esc(era) + '</span>' : '') +
          '<span class="calendar-year-count">' + datesLabel(group.entries.length) + '</span></header>' +
          '<div class="calendar-list">' + group.entries.map(function (entry) {
            const meta = KIND_META[entry.kind];
            const dateBadge = entry.month
              ? '<strong>' + (entry.day || '—') + '</strong><span>' + MF.esc(MF.worldMonthName(entry.month)) + '</span>'
              : '<strong>' + MF.esc(yearLabel(entry.year)) + '</strong><span>' + MF.t('Год без точной даты') + '</span>';
            const typeLabel = entry.kind === 'event'
              ? MF.t((MF.EVENT_TYPES[entry.eventType] || MF.EVENT_TYPES.other).label)
              : MF.t(meta.label);
            const copy = '<strong>' + MF.esc(entry.title) + '</strong><span>' + MF.esc(typeLabel) + (entry.subtitle ? ' · ' + MF.esc(entry.subtitle) : '') + '</span>';
            return '<article class="calendar-entry calendar-entry--' + entry.kind + '">' +
              '<div class="calendar-date">' + dateBadge + '</div>' +
              '<div class="calendar-entry-icon">' + MF.icon(meta.icon) + '</div>' +
              (entry.kind === 'holiday'
                ? '<div class="calendar-entry-copy">' + copy + '</div>'
                : '<button type="button" class="calendar-entry-copy" data-action="' + (entry.kind === 'event' ? 'open-event' : 'open-character') + '" data-id="' + MF.esc(entry.entityId) + '">' + copy + '</button>') +
              '</article>';
          }).join('') + '</div></section>';
      }).join('');
    }

    const skyYear = selectedYear !== null ? selectedYear : (currentWorldYear() || (years.length ? years[years.length - 1] : null));
    return '<div class="view calendar-page">' +
      '<div class="page-head"><div class="page-head-main"><div class="eyebrow">' + MF.t('Хроника дат') + '</div><h1 class="page-title">' + MF.t('Календарь') + '</h1>' +
      '<p class="page-subtitle">' + (MF.LANG === 'en' ? 'Only dates from cards and events. ' + datesLabel(all.length) + ' in the world chronicle.' : 'Только даты из карточек и событий. ' + datesLabel(all.length) + ' в летописи мира.') + '</p></div>' +
      '<div class="page-head-actions"><button class="btn btn-subtle" data-action="calendar-settings">' + MF.icon('i-settings') + MF.t('Настроить') + '</button>' +
      '<button class="btn btn-soft" data-action="new-event">' + MF.icon('i-hourglass') + 'Новое событие</button></div></div>' +
      '<div class="calendar-toolbar"><div class="calendar-chips">' + chips + '</div>' +
      '<label class="calendar-year-picker"><span class="field-label">' + MF.t('Год') + '</span><select class="select" id="calendarYear">' + yearOptions + '</select></label></div>' +
      (skyYear !== null ? renderSky(skyYear) : '') + content + '</div>';
  };

  MF.bindCalendar = function () {
    MF.$$('[data-calendar-kind]').forEach(function (button) {
      button.addEventListener('click', function () {
        MF.state.ui.calendarFilter = button.getAttribute('data-calendar-kind');
        MF.renderCurrentPage({ keepScroll: true });
      });
    });
    const yearSelect = MF.$('#calendarYear');
    if (yearSelect) {
      yearSelect.addEventListener('change', function () {
        MF.state.ui.calendarYear = yearSelect.value;
        MF.renderCurrentPage({ keepScroll: true });
      });
    }
  };

  /* ---------- Календарь мира: настройка ---------- */
  function monthOptions(selected, names) {
    return (names || MF.calendarMonths().map(function (month) { return month.name; })).map(function (name, index) {
      return '<option value="' + (index + 1) + '"' + (String(selected) === String(index + 1) ? ' selected' : '') + '>' + MF.esc(name) + '</option>';
    }).join('');
  }

  function row(kind, fields) {
    return '<div class="cal-edit-row" data-cal-row="' + kind + '">' + fields +
      '<button type="button" class="icon-btn is-danger" data-cal-remove aria-label="' + MF.t('Удалить') + '">' + MF.icon('i-x') + '</button></div>';
  }

  function monthsRows(months) {
    return months.map(function (month) {
      return row('months', '<input class="input" data-cal="name" value="' + MF.esc(month.name) + '" placeholder="' + MF.t('Название') + '" aria-label="' + MF.t('Название') + '">' +
        '<input class="input" data-cal="days" type="number" min="1" max="400" value="' + month.days + '" aria-label="' + MF.t('Дней') + '">');
    }).join('');
  }

  function erasRows(eras) {
    return eras.map(function (era) {
      return row('eras', '<input class="input" data-cal="name" value="' + MF.esc(era.name) + '" placeholder="' + MF.t('Название эры') + '" aria-label="' + MF.t('Название эры') + '">' +
        '<input class="input" data-cal="startYear" type="number" value="' + MF.esc(era.startYear) + '" placeholder="' + MF.t('С года') + '" aria-label="' + MF.t('С года') + '">' +
        '<input class="input" data-cal="endYear" type="number" value="' + MF.esc(era.endYear) + '" placeholder="' + MF.t('По год') + '" aria-label="' + MF.t('По год') + '">');
    }).join('');
  }

  function moonsRows(moons) {
    return moons.map(function (moon) {
      return row('moons', '<input class="input" data-cal="name" value="' + MF.esc(moon.name) + '" placeholder="' + MF.t('Название луны') + '" aria-label="' + MF.t('Название луны') + '">' +
        '<input class="input" data-cal="period" type="number" min="1" value="' + moon.period + '" placeholder="' + MF.t('Период, дней') + '" aria-label="' + MF.t('Период, дней') + '">' +
        '<input class="input" data-cal="offset" type="number" value="' + moon.offset + '" placeholder="' + MF.t('Смещение') + '" aria-label="' + MF.t('Смещение') + '">' +
        '<input class="input cal-color" data-cal="color" type="color" value="' + MF.esc(moon.color) + '" aria-label="' + MF.t('Цвет') + '">');
    }).join('');
  }

  /* Сезон знает и начало, и конец: «с Вереска по Пепел» */
  function seasonRows(seasons, names) {
    return seasons.map(function (season) {
      return row('seasons', '<input class="input" data-cal="name" value="' + MF.esc(season.name) + '" placeholder="' + MF.t('Название сезона') + '" aria-label="' + MF.t('Название') + '">' +
        '<select class="select" data-cal="month" aria-label="' + MF.t('Начало: месяц') + '">' + monthOptions(season.month, names) + '</select>' +
        '<input class="input" data-cal="day" type="number" min="1" max="400" value="' + season.day + '" aria-label="' + MF.t('Начало: день') + '">' +
        '<select class="select" data-cal="endMonth" aria-label="' + MF.t('Конец: месяц') + '">' + monthOptions(season.endMonth || season.month, names) + '</select>' +
        '<input class="input" data-cal="endDay" type="number" min="1" max="400" value="' + (season.endDay || season.day) + '" aria-label="' + MF.t('Конец: день') + '">');
    }).join('');
  }

  function datedRows(kind, items, names) {
    return items.map(function (item) {
      return row(kind, '<input class="input" data-cal="name" value="' + MF.esc(item.name) + '" placeholder="' + MF.t('Название') + '" aria-label="' + MF.t('Название') + '">' +
        '<select class="select" data-cal="month" aria-label="' + MF.t('Месяц') + '">' + monthOptions(item.month, names) + '</select>' +
        '<input class="input" data-cal="day" type="number" min="1" max="400" value="' + item.day + '" aria-label="' + MF.t('День') + '">');
    }).join('');
  }

  MF.openCalendarSettings = function () {
    const cal = MF.calendarConfig();
    const months = MF.calendarMonths().map(function (month) { return { name: month.name, days: month.days }; });
    const names = months.map(function (month) { return month.name; });
    const html = '<div class="overlay" data-overlay data-calendar-settings><div class="modal modal--wide" role="dialog" aria-modal="true" aria-label="' + MF.t('Календарь мира') + '">' +
      '<div class="modal-header"><div class="modal-heading"><div class="modal-eyebrow">' + MF.t('Летоисчисление') + '</div><h2 class="modal-title">' + MF.t('Календарь мира') + '</h2>' +
      '<p class="modal-subtitle">' + MF.t('Месяцы, эры, луны, сезоны и праздники.') + '</p></div><button type="button" class="icon-btn modal-close" data-action="close-overlay" aria-label="' + MF.t('Закрыть') + '">' + MF.icon('i-x') + '</button></div>' +
      '<div class="modal-body"><div class="cal-settings">' +
      '<section class="cal-settings-section"><div class="section-heading"><h3>' + MF.t('Месяцы') + '</h3><button type="button" class="btn btn-subtle btn-sm" data-cal-add="months">' + MF.icon('i-plus') + MF.t('Добавить месяц') + '</button></div>' +
      '<div class="cal-edit-list" data-cal-list="months">' + monthsRows(months) + '</div><p class="field-hint">' + MF.t('Сумма дней задаёт длину года.') + '</p></section>' +
      '<section class="cal-settings-section"><div class="section-heading"><h3>' + MF.t('Эры') + '</h3><button type="button" class="btn btn-subtle btn-sm" data-cal-add="eras">' + MF.icon('i-plus') + MF.t('Добавить эру') + '</button></div>' +
      '<div class="cal-edit-list" data-cal-list="eras">' + erasRows(cal.eras) + '</div></section>' +
      '<section class="cal-settings-section"><div class="section-heading"><h3>' + MF.t('Луны') + '</h3><button type="button" class="btn btn-subtle btn-sm" data-cal-add="moons">' + MF.icon('i-plus') + MF.t('Добавить луну') + '</button></div>' +
      '<div class="cal-edit-list" data-cal-list="moons">' + moonsRows(cal.moons) + '</div></section>' +
      '<section class="cal-settings-section"><div class="section-heading"><h3>' + MF.t('Сезоны') + '</h3><button type="button" class="btn btn-subtle btn-sm" data-cal-add="seasons">' + MF.icon('i-plus') + MF.t('Добавить сезон') + '</button></div>' +
      '<div class="cal-edit-list" data-cal-list="seasons">' + seasonRows(cal.seasons, names) + '</div><p class="field-hint">' + MF.t('Сезон начинается и заканчивается в указанный день.') + '</p></section>' +
      '<section class="cal-settings-section"><div class="section-heading"><h3>' + MF.t('Праздники') + '</h3><button type="button" class="btn btn-subtle btn-sm" data-cal-add="holidays">' + MF.icon('i-plus') + MF.t('Добавить праздник') + '</button></div>' +
      '<div class="cal-edit-list" data-cal-list="holidays">' + datedRows('holidays', cal.holidays, names) + '</div></section>' +
      '</div></div><div class="modal-footer"><button type="button" class="btn btn-ghost" data-action="close-overlay">' + MF.t('Отмена') + '</button>' +
      '<button type="button" class="btn btn-primary" data-cal-save>' + MF.icon('i-check') + MF.t('Сохранить календарь') + '</button></div></div></div>';
    /* Модалки живут в #modalRoot: иначе closeAllOverlays() их не находит и окно не закрывается */
    const modalRoot = document.querySelector('#modalRoot') || document.body;
    modalRoot.insertAdjacentHTML('beforeend', html);
    document.body.classList.add('has-overlay');
    const overlay = document.querySelector('[data-calendar-settings]');
    if (!overlay) return;
    overlay.querySelectorAll('[data-cal-add]').forEach(function (button) {
      button.addEventListener('click', function () {
        const kind = button.getAttribute('data-cal-add');
        const list = overlay.querySelector('[data-cal-list="' + kind + '"]');
        if (!list) return;
        if (kind === 'months') list.insertAdjacentHTML('beforeend', monthsRows([{ name: '', days: 30 }]));
        else if (kind === 'eras') list.insertAdjacentHTML('beforeend', erasRows([{ name: '', startYear: '', endYear: '' }]));
        else if (kind === 'moons') list.insertAdjacentHTML('beforeend', moonsRows([{ name: '', period: 28, offset: 0, color: '#c5a15f' }]));
        else if (kind === 'seasons') list.insertAdjacentHTML('beforeend', seasonRows([{ name: '', month: 1, day: 1, endMonth: 3, endDay: 1 }], names));
        else list.insertAdjacentHTML('beforeend', datedRows(kind, [{ name: '', month: 1, day: 1 }], names));
      });
    });
    overlay.addEventListener('click', function (event) {
      const remove = event.target.closest('[data-cal-remove]');
      if (remove) {
        const rowEl = remove.closest('.cal-edit-row');
        if (rowEl) rowEl.remove();
      }
    });
    overlay.querySelector('[data-cal-save]').addEventListener('click', async function () {
      const read = function (kind) {
        return Array.prototype.slice.call(overlay.querySelectorAll('[data-cal-list="' + kind + '"] [data-cal-row]')).map(function (rowEl) {
          const values = {};
          rowEl.querySelectorAll('[data-cal]').forEach(function (input) { values[input.getAttribute('data-cal')] = input.value; });
          return values;
        });
      };
      const nextMonths = read('months').map(function (month) {
        const name = String(month.name || '').trim();
        const days = Math.round(Number(month.days));
        return name && days >= 1 ? { name: name, days: Math.min(400, days) } : null;
      }).filter(Boolean);
      if (!nextMonths.length) { MF.toast('Нужен хотя бы один месяц', 'Проверьте названия и число дней.', 'error'); return; }
      const nextEras = read('eras').map(function (era) {
        const name = String(era.name || '').trim();
        const startYear = Math.round(Number(era.startYear));
        if (!name || !Number.isFinite(startYear)) return null;
        const endYear = era.endYear === '' ? '' : Math.round(Number(era.endYear));
        return { name: name, startYear: startYear, endYear: Number.isFinite(endYear) ? endYear : '' };
      }).filter(Boolean);
      const nextMoons = read('moons').map(function (moon) {
        const name = String(moon.name || '').trim();
        const period = Math.round(Number(moon.period));
        if (!name || !Number.isFinite(period) || period < 1) return null;
        return { name: name, period: period, offset: Math.round(Number(moon.offset) || 0), color: moon.color || '#c5a15f' };
      }).filter(Boolean);
      const readDated = function (kind) {
        return read(kind).map(function (item) {
          const name = String(item.name || '').trim();
          const month = Math.round(Number(item.month));
          const day = Math.round(Number(item.day));
          return name && month >= 1 && day >= 1 ? { name: name, month: month, day: day } : null;
        }).filter(Boolean);
      };
      const nextSeasons = read('seasons').map(function (item) {
        const name = String(item.name || '').trim();
        const month = Math.round(Number(item.month));
        const day = Math.round(Number(item.day));
        if (!name || !(month >= 1) || !(day >= 1)) return null;
        const endMonth = Math.round(Number(item.endMonth));
        const endDay = Math.round(Number(item.endDay));
        return { name: name, month: month, day: day, endMonth: endMonth >= 1 ? endMonth : month, endDay: endDay >= 1 ? endDay : day };
      }).filter(Boolean);
      const nextHolidays = readDated('holidays').map(function (holiday) { return { id: MF.uid('hol'), name: holiday.name, month: holiday.month, day: holiday.day }; });
      MF.state.data.world.calendar = { months: nextMonths, eras: nextEras, moons: nextMoons, seasons: nextSeasons, holidays: nextHolidays };
      await MF.saveNow();
      if (MF.closeAllOverlays) MF.closeAllOverlays();
      MF.renderCurrentPage({ keepScroll: true });
      MF.toast('Календарь сохранён', 'Месяцы, эры, луны и праздники обновлены.', 'success');
    });
  };
})();
