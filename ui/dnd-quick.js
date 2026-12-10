/* =========================================================
   Chronica — D&D quick actions 1.0 (поведение)
   Подключать последним. Ничего в dnd.js/srd-ui.js не переписывает:
   оборачивает MF.dndSheetCard и вешает делегирование на документ.
   ========================================================= */
(function () {
  'use strict';
  const MF = window.MF;
  if (!MF || typeof MF.dndSheetCard !== 'function') return;

  const L = function (ru, en) { return MF.LANG === 'en' ? en : ru; };

  function data() { return (MF.state && MF.state.data) || null; }
  function sheets() { const d = data(); return (d && Array.isArray(d.dndSheets)) ? d.dndSheets : []; }
  function sheetById(id) { return sheets().find(function (s) { return s.id === id; }) || null; }
  function table() { const d = data(); return (d && d.rpg && d.rpg.table && Array.isArray(d.rpg.table.tokens)) ? d.rpg.table : null; }
  function save() { if (MF.saveNow) { try { MF.saveNow(); } catch (e) {} } }
  function render() { if (MF.renderCurrentPage) MF.renderCurrentPage({ keepScroll: true }); }

  function ui() {
    MF.state.ui = MF.state.ui || {};
    return MF.state.ui;
  }

  function abilityMeta(id) {
    return (MF.DND_ABILITIES || []).find(function (a) { return a.id === id; }) || null;
  }
  function abilityLabel(meta) {
    if (!meta) return '';
    return MF.LANG === 'en' ? (meta.labelEn || meta.label) : meta.label;
  }
  function modifierOf(sheet, abilityId) {
    const score = Number((sheet.abilities || {})[abilityId]) || 10;
    return Math.floor((score - 10) / 2);
  }
  function signed(value) { return (value >= 0 ? '+' : '') + value; }

  /* ---------- состояния ---------- */
  function conditions(sheet) {
    if (!Array.isArray(sheet.conditions)) sheet.conditions = [];
    return sheet.conditions;
  }
  function conditionLabel(id) {
    const meta = MF.conditionMeta ? MF.conditionMeta(id) : null;
    return meta ? meta.label : id;
  }
  function conditionRule(id) {
    const meta = MF.conditionMeta ? MF.conditionMeta(id) : null;
    return meta ? meta.rule : '';
  }

  function conditionChip(sheet, id) {
    return '<button type="button" class="dnd-cond is-on" data-dq-cond="' + MF.esc(id) + '"' +
      ' data-dq-sheet="' + MF.esc(sheet.id) + '"' +
      ' title="' + MF.esc(conditionLabel(id) + ' — ' + conditionRule(id)) + '">' +
      MF.esc(conditionLabel(id)) + '</button>';
  }

  function conditionBlock(sheet) {
    const active = conditions(sheet);
    const open = ui().dndCondFor === sheet.id;
    const chips = active.map(function (id) { return conditionChip(sheet, id); }).join('');
    const more = '<button type="button" class="dnd-cond-more" data-dq-cond-more="' + MF.esc(sheet.id) + '"' +
      ' aria-expanded="' + (open ? 'true' : 'false') + '"' +
      ' title="' + L('Состояния', 'Conditions') + '">' + (open ? '−' : '+') + '</button>';
    let menu = '';
    if (open) {
      menu = '<div class="dnd-cond-menu">' + (MF.DND_CONDITIONS || []).map(function (condition) {
        const on = active.indexOf(condition.id) !== -1;
        return '<button type="button" class="dnd-cond' + (on ? ' is-on' : '') + '"' +
          ' data-dq-cond="' + MF.esc(condition.id) + '" data-dq-sheet="' + MF.esc(sheet.id) + '"' +
          ' title="' + MF.esc(condition.rule) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          MF.esc(condition.label) + '</button>';
      }).join('') + '</div>';
    }
    return '<div class="dnd-cond-strip">' + chips + more + '</div>' + menu;
  }

  /* ---------- заклинания ---------- */
  function spellList() {
    const srd = (MF.SRD && MF.SRD.spells) || [];
    return srd;
  }
  function sheetSpells(sheet) {
    const names = String(sheet.spells || '').split('\n').map(function (line) { return line.trim(); }).filter(Boolean);
    const srd = spellList();
    return names.map(function (name) {
      const spell = srd.find(function (item) { return String(item.name).toLowerCase() === name.toLowerCase(); });
      return spell ? { spell: spell } : null;
    }).filter(Boolean);
  }
  function slotsLeft(sheet, level) {
    const slot = (sheet.slots || {})[level];
    if (!slot || !Number(slot.max)) return 0;
    return Math.max(0, Number(slot.max) - Number(slot.used || 0));
  }
  function castChip(sheet, spell) {
    const level = Number(spell.level) || 0;
    const left = level ? slotsLeft(sheet, level) : 1;
    const empty = level > 0 && left === 0;
    return '<button type="button" class="dnd-cast-chip' + (empty ? ' is-empty' : '') + '"' +
      ' data-dq-cast="' + MF.esc(spell.id) + '" data-dq-sheet="' + MF.esc(sheet.id) + '"' +
      (empty ? ' disabled' : '') +
      ' title="' + MF.esc(spell.name + (level ? ' · ' + level + ' ур. · ячеек ' + left : ' · заговор')) + '">' +
      MF.esc(spell.name) + '<small>' + (level || '0') + '</small></button>';
  }
  function spellBlock(sheet) {
    const list = sheetSpells(sheet);
    if (!list.length) return '';
    return '<div class="dnd-cast-list">' + list.map(function (row) { return castChip(sheet, row.spell); }).join('') + '</div>';
  }

  /* ---------- карточка ---------- */
  function quickRolls(sheet) {
    return '<div class="dnd-quick-rolls">' + (MF.DND_ABILITIES || []).map(function (meta) {
      const mod = modifierOf(sheet, meta.id);
      return '<button type="button" class="dnd-roll-btn" data-dq-roll="' + meta.id + '"' +
        ' data-dq-sheet="' + MF.esc(sheet.id) + '"' +
        ' title="' + MF.esc(abilityLabel(meta) + ' · d20' + signed(mod)) + '">' +
        '<b>' + meta.short + '</b><span>' + signed(mod) + '</span></button>';
    }).join('') + '</div>';
  }

  /* SRD подгружается лениво (2.6 МБ); если в листе есть заклинания,
     дотягиваем данные один раз и перерисовываем карточки с кнопками. */
  function ensureSrdForSheets() {
    if (MF.SRD || MF.state.srdSheetHook || typeof MF.loadSrd !== 'function') return;
    MF.state.srdSheetHook = true;
    MF.loadSrd().then(function () {
      if (MF.state.page === 'dnd') MF.renderCurrentPage({ keepScroll: true });
    }).catch(function () {});
  }
  function printButton(sheet) {
    if (!MF.printHtml) return '';
    return '<div class="dnd-quick-foot"><button type="button" class="btn btn-ghost btn-sm" data-dq-print="' + MF.esc(sheet.id) + '">' +
      MF.icon('i-doc') + L('Лист в PDF', 'Sheet to PDF') + '</button></div>';
  }

  const originalCard = MF.dndSheetCard;
  MF.dndSheetCard = function (sheet) {
    const html = originalCard.apply(MF, arguments);
    if (!sheet || typeof html !== 'string') return html;
    if (sheet.spells && !MF.SRD) ensureSrdForSheets();
    const extra = quickRolls(sheet) + conditionBlock(sheet) + spellBlock(sheet) + printButton(sheet);
    const marker = '<div class="dnd-sheet-actions">';
    const index = html.indexOf(marker);
    if (index === -1) return html.replace('</article>', extra + '</article>');
    return html.slice(0, index) + extra + html.slice(index);
  };

  /* ---------- звук кубиков: синтез, без внешних файлов ---------- */
  const SOUND_KEY = 'mifarium.diceSound';
  let audioCtx = null;

  MF.diceSoundOn = function () {
    try { return localStorage.getItem(SOUND_KEY) !== '0'; } catch (e) { return true; }
  };
  MF.setDiceSound = function (on) {
    try { localStorage.setItem(SOUND_KEY, on ? '1' : '0'); } catch (e) {}
    return MF.diceSoundOn();
  };

  function noiseBuffer(ctx, seconds) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      channel[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    return buffer;
  }

  function playDiceSound() {
    if (!MF.diceSoundOn()) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = audioCtx || new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const ctx = audioCtx;
      const now = ctx.currentTime;
      /* три коротких «стука» — как кубик покатился по столу */
      for (let i = 0; i < 3; i++) {
        const start = now + i * 0.055 + Math.random() * 0.012;
        const source = ctx.createBufferSource();
        source.buffer = noiseBuffer(ctx, 0.05);
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1600 + Math.random() * 1100;
        filter.Q.value = 1.1;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(i === 0 ? 0.22 : 0.14, start + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.055);
        source.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        source.start(start);
        source.stop(start + 0.07);
      }
    } catch (e) { /* молча: звук не критичен */ }
  }
  MF.playDiceSound = playDiceSound;

  /* ---------- печать листа (PDF через диалог печати) ---------- */
  function printSheet(sheet) {
    if (!MF.printHtml) { MF.toast(L('Печать недоступна', 'Printing is unavailable'), '', 'info'); return; }
    const head = '<article class="print-doc"><header class="print-head"><div class="print-kicker">' + L('Лист персонажа', 'Character sheet') + '</div>' +
      '<h1>' + MF.esc(sheet.name || '') + '</h1>' +
      '<p class="print-meta">' + MF.esc([
        MF.dndClassLabel(sheet.className),
        sheet.level ? L('ур. ', 'lvl ') + sheet.level : '',
        sheet.species,
        sheet.background
      ].filter(Boolean).join(' · ')) + '</p></header>';
    const abilities = (MF.DND_ABILITIES || []).map(function (meta) {
      const score = Number((sheet.abilities || {})[meta.id]) || 10;
      return meta.short + ' ' + score + ' (' + signed(modifierOf(sheet, meta.id)) + ')';
    }).join(' · ');
    const fact = function (label, value) {
      if (value == null || value === '') return '';
      return '<div><dt>' + MF.esc(label) + '</dt><dd>' + MF.esc(String(value)) + '</dd></div>';
    };
    const saves = (sheet.saves || []).map(function (id) {
      const meta = abilityMeta(id);
      return meta ? L(meta.label, meta.labelEn || meta.label) : id;
    }).join(', ');
    const skills = (sheet.skills || []).map(function (id) {
      const skill = (MF.DND_SKILLS || []).find(function (item) { return item.id === id; });
      return skill ? MF.dndLabel(skill, 'label') : id;
    }).join(', ');
    const hp = (sheet.hpCurrent != null ? sheet.hpCurrent : (sheet.hpMax || '')) + (sheet.hpMax ? ' / ' + sheet.hpMax : '');
    const facts = '<dl class="print-facts">' +
      fact(L('Характеристики', 'Abilities'), abilities) +
      fact(L('КД', 'AC'), sheet.ac) +
      fact(L('Хиты', 'HP'), hp) +
      fact(L('Скорость', 'Speed'), sheet.speed) +
      fact(L('Кость хитов', 'Hit die'), sheet.hitDice) +
      fact(L('Спасброски', 'Saving throws'), saves) +
      fact(L('Навыки', 'Skills'), skills) +
      fact(L('Монеты', 'Money'), sheet.money) +
      '</dl>';
    const block = function (title, text) {
      if (!text) return '';
      return '<section class="print-block"><h2>' + title + '</h2><p>' + MF.esc(String(text)) + '</p></section>';
    };
    const html = head + facts +
      block(L('Снаряжение', 'Equipment'), sheet.equipment) +
      block(L('Заклинания', 'Spells'), sheet.spells) +
      block(L('Особенности', 'Features'), sheet.features) +
      block(L('Заметки', 'Notes'), sheet.notes) +
      '<footer class="print-foot">' + MF.esc(sheet.name || '') + ' · ' + MF.esc(MF.getAppName ? MF.getAppName() : 'Chronica') + '</footer></article>';
    MF.printHtml(html);
  }
  MF.printDndSheet = printSheet;

  /* ---------- переключатель звука в настройках ---------- */
  function installSoundToggle() {
    const page = MF.$('#page');
    if (!page || page.querySelector('#diceSoundToggle')) return;
    const effects = page.querySelector('#effectsLiteToggle');
    if (!effects) return;
    const card = effects.closest('.settings-card');
    if (!card) return;
    const row = document.createElement('label');
    row.className = 'settings-row';
    row.style.cursor = 'pointer';
    row.innerHTML = '<div class="settings-row-copy"><strong>' + L('Звук кубиков', 'Dice sound') + '</strong>' +
      '<span>' + L('Тихий стук при броске. Синтезируется на месте, без файлов и интернета.', 'A quiet clatter on each roll. Synthesised locally, no files needed.') + '</span></div>' +
      '<span class="switch"><input type="checkbox" id="diceSoundToggle"' + (MF.diceSoundOn() ? ' checked' : '') + '><span class="switch-track"></span></span>';
    card.appendChild(row);
    row.querySelector('#diceSoundToggle').addEventListener('change', function (event) {
      MF.setDiceSound(event.target.checked);
      if (event.target.checked) playDiceSound();
    });
  }
  /* ---------- бросок ---------- */
  let popupTimer = 0;

  function ensurePopup() {
    let host = document.getElementById('dndRollPopup');
    if (host) return host;
    host = document.createElement('div');
    host.id = 'dndRollPopup';
    host.className = 'dnd-roll-popup';
    host.setAttribute('role', 'status');
    host.setAttribute('aria-live', 'polite');
    document.body.appendChild(host);
    return host;
  }

  function showPopup(sheet, meta, result, die) {
    const host = ensurePopup();
    const crit = die === 20;
    const fail = die === 1;
    host.innerHTML = '<div class="dnd-roll-die' + (crit ? ' is-crit' : '') + (fail ? ' is-fail' : '') + '">' + die + '</div>' +
      '<div class="dnd-roll-copy"><strong>' + MF.esc(sheet.name || '') + ' · ' + MF.esc(meta.short) + ' ' + signed(modifierOf(sheet, meta.id)) + '</strong>' +
      '<span>' + MF.esc(result.formula) + ' · ' + MF.esc(result.detail) + ' = ' + result.total + (crit ? ' · ' + L('крит!', 'crit!') : (fail ? ' · ' + L('провал', 'miss') : '')) + '</span></div>';
    host.classList.add('is-open');
    clearTimeout(popupTimer);
    popupTimer = setTimeout(function () { host.classList.remove('is-open'); }, 2800);
  }

  MF.dndQuickRoll = function (sheetId, abilityId) {
    const sheet = sheetById(sheetId);
    const meta = abilityMeta(abilityId);
    if (!sheet || !meta) return;
    const mod = modifierOf(sheet, abilityId);
    const formula = 'd20' + signed(mod);
    const mode = MF.state.diceMode || 'normal';
    const result = MF.dndRollFormula(formula, mode);
    if (!result) return;
    const die = (result.rolls && result.rolls.length) ? result.rolls[0] : result.total;

    MF.state.diceHistory = MF.state.diceHistory || [];
    MF.state.diceHistory.unshift({
      formula: formula + (mode === 'adv' ? ' (преим.)' : mode === 'dis' ? ' (помеха)' : ''),
      total: result.total,
      rolls: result.rolls,
      bonus: result.bonus,
      detail: result.detail,
      label: (sheet.name || '') + ' · ' + meta.short
    });
    MF.state.diceHistory = MF.state.diceHistory.slice(0, 30);
    try { localStorage.setItem('mifarium.diceHistory', JSON.stringify(MF.state.diceHistory)); } catch (e) {}

    const box = MF.$('#dndDiceResult');
    if (box) box.innerHTML = '<strong class="' + (die === 20 ? 'is-crit' : die === 1 ? 'is-fail' : '') + '">' + result.total + '</strong><span>' + MF.esc(formula) + ' · ' + MF.esc(result.detail) + '</span>';
    const history = MF.$('#dndDiceHistory');
    if (history) history.innerHTML = MF.state.diceHistory.slice(0, 12).map(function (entry) {
      return '<div class="dice-history-row"><span>' + MF.esc(entry.formula) + '</span><strong>' + MF.esc(entry.total) + '</strong><small>' + MF.esc(entry.detail) + '</small></div>';
    }).join('');

    const t = table();
    if (t) {
      t.chat.push({
        id: MF.uid('msg'),
        at: new Date().toISOString(),
        kind: 'roll',
        author: sheet.name || L('Лист', 'Sheet'),
        formula: meta.short + ' ' + signed(mod) + ' · ' + formula,
        detail: result.detail,
        total: result.total
      });
      t.chat = t.chat.slice(-200);
    }

    save();
    playDiceSound();
    showPopup(sheet, meta, result, die);
  };

  /* ---------- состояния: переключение и синхронизация с фишкой ---------- */
  MF.dndToggleCondition = function (sheetId, conditionId) {
    const sheet = sheetById(sheetId);
    if (!sheet) return;
    const list = conditions(sheet);
    const index = list.indexOf(conditionId);
    if (index === -1) list.push(conditionId);
    else list.splice(index, 1);

    const t = table();
    if (t) {
      t.tokens.forEach(function (token) {
        if (token.sheetId === sheet.id) token.conditions = list.slice();
      });
    }
    save();
    render();
  };

  /* ---------- заклинание из листа ---------- */
  MF.dndCastSheetSpell = function (sheetId, spellId) {
    const sheet = sheetById(sheetId);
    const spell = spellList().find(function (item) { return item.id === spellId; });
    if (!sheet || !spell) return;
    const level = Number(spell.level) || 0;

    if (level > 0) {
      const slot = (sheet.slots || {})[level];
      if (!slot || !Number(slot.max)) {
        MF.toast(L('Нет ячеек', 'No slots'), L('У листа нет ячеек ' + level + ' уровня.', 'This sheet has no level ' + level + ' slots.'), 'error');
        return;
      }
      const used = Number(slot.used) || 0;
      if (used >= Number(slot.max)) {
        MF.toast(L('Ячейки кончились', 'Out of slots'), L('Все ячейки ' + level + ' уровня израсходованы.', 'All level ' + level + ' slots are spent.'), 'error');
        return;
      }
      slot.used = used + 1;
    }

    const t = table();
    if (t) {
      t.chat.push({
        id: MF.uid('msg'),
        at: new Date().toISOString(),
        kind: 'text',
        author: sheet.name || L('Лист', 'Sheet'),
        text: L('Применяет «' + spell.name + '»', 'Casts ' + spell.name) + (level ? ' · ' + level + ' ' + L('ур.', 'lvl') : '')
      });
      t.chat = t.chat.slice(-200);
    }

    save();
    render();
    MF.toast(spell.name, level
      ? L('Ячейка ' + level + ' уровня потрачена', 'Level ' + level + ' slot spent')
      : L('Заговор — без ячейки', 'Cantrip — no slot'), 'success');
  };

  /* ---------- звук в панели кубов и настройках ---------- */
  const originalRoll = MF.dndRoll;
  if (typeof originalRoll === 'function') {
    MF.dndRoll = function () {
      const result = originalRoll.apply(MF, arguments);
      playDiceSound();
      return result;
    };
  }

  const previousAfter = MF.afterPageRender;
  MF.afterPageRender = function (page) {
    if (typeof previousAfter === 'function') previousAfter.apply(MF, arguments);
    if (page === 'settings') installSoundToggle();
  };

  /* ---------- делегирование: перехватываем до обработчика карточки ---------- */
  document.addEventListener('click', function (event) {
    const target = event.target;
    if (!target || !target.closest) return;

    const roll = target.closest('[data-dq-roll]');
    if (roll) {
      event.preventDefault();
      event.stopPropagation();
      MF.dndQuickRoll(roll.getAttribute('data-dq-sheet'), roll.getAttribute('data-dq-roll'));
      return;
    }

    const more = target.closest('[data-dq-cond-more]');
    if (more) {
      event.preventDefault();
      event.stopPropagation();
      const id = more.getAttribute('data-dq-cond-more');
      ui().dndCondFor = ui().dndCondFor === id ? '' : id;
      render();
      return;
    }

    const cond = target.closest('[data-dq-cond]');
    if (cond) {
      event.preventDefault();
      event.stopPropagation();
      MF.dndToggleCondition(cond.getAttribute('data-dq-sheet'), cond.getAttribute('data-dq-cond'));
      return;
    }

    const print = target.closest('[data-dq-print]');
    if (print) {
      event.preventDefault();
      event.stopPropagation();
      const printed = sheetById(print.getAttribute('data-dq-print'));
      if (printed) printSheet(printed);
      return;
    }

    const cast = target.closest('[data-dq-cast]');
    if (cast) {
      event.preventDefault();
      event.stopPropagation();
      MF.dndCastSheetSpell(cast.getAttribute('data-dq-sheet'), cast.getAttribute('data-dq-cast'));
    }
  }, true);
})();
