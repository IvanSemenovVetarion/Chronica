/* =========================================================
   Chronica — редактор текста
   Оборачивает обычный textarea: строит панель, contenteditable
   и синхронизирует HTML обратно в textarea. Так все формы,
   которые уже читают [name], продолжают работать без правок.
   ========================================================= */
(function () {
  'use strict';
  const MF = window.MF = window.MF || {};

  const ALLOWED = ['P','H2','H3','H4','BR','HR','STRONG','B','EM','I','U','S','STRIKE','UL','OL','LI','BLOCKQUOTE','PRE','CODE','SPAN','IMG','A','TABLE','THEAD','TBODY','TR','TD','TH','DIV','FONT','SUB','SUP'];
  const ALLOWED_ATTR = { IMG: ['src','alt','title','width','height','style'], A: ['href','title','target'], TD: ['colspan','rowspan','style'], TH: ['colspan','rowspan','style'], '*': ['style','class','size','color'] };

  function isHtml(value) {
    return /<\/?(p|h[1-6]|ul|ol|li|blockquote|div|img|table|strong|em|br)\b/i.test(String(value || ''));
  }

  function sanitize(html) {
    const box = document.createElement('div');
    box.innerHTML = String(html || '');
    const walk = function (node) {
      const kids = Array.prototype.slice.call(node.childNodes);
      kids.forEach(function (child) {
        if (child.nodeType === 3) return;
        if (child.nodeType !== 1) { node.removeChild(child); return; }
        const tag = child.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT') { node.removeChild(child); return; }
        if (ALLOWED.indexOf(tag) === -1) {
          const frag = document.createDocumentFragment();
          while (child.firstChild) frag.appendChild(child.firstChild);
          node.replaceChild(frag, child);
          return;
        }
        const attrs = Array.prototype.slice.call(child.attributes);
        attrs.forEach(function (attr) {
          const name = attr.name.toLowerCase();
          const allowed = (ALLOWED_ATTR[tag] || []).concat(ALLOWED_ATTR['*']);
          const ok = allowed.indexOf(name) !== -1;
          const badUrl = /^(src|href)$/i.test(name) && /^\s*javascript:/i.test(attr.value);
          if (!ok || badUrl || /^on/i.test(name)) child.removeAttribute(attr.name);
        });
        walk(child);
      });
    };
    walk(box);
    return box.innerHTML;
  }

  function htmlToText(html) {
    if (!html) return '';
    const box = document.createElement('div');
    box.innerHTML = String(html)
      .replace(/<\/(p|div|li|h[1-6]|blockquote|tr)>/gi, ' ')
      .replace(/<br\s*\/?>/gi, ' ');
    return (box.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function plainToHtml(text) {
    const value = String(text || '');
    if (!value.trim()) return '';
    if (isHtml(value)) return value;
    return value.split(/\r?\n/).map(function (line) {
      return line.trim() ? '<p>' + MF.esc(line) + '</p>' : '';
    }).filter(Boolean).join('');
  }

  /* Ссылки [[Имя]] внутри HTML: меняем только в текстовых узлах. */
  function chipsInHtml(html) {
    const box = document.createElement('div');
    box.innerHTML = String(html || '');
    const walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          if (child.nodeValue.indexOf('[[') === -1) return;
          const frag = document.createDocumentFragment();
          const regex = /\[\[([^\]]+)\]\]/g;
          let last = 0, match;
          while ((match = regex.exec(child.nodeValue)) !== null) {
            if (match.index > last) frag.appendChild(document.createTextNode(child.nodeValue.slice(last, match.index)));
            const span = document.createElement('span');
            span.innerHTML = MF.mentionMarkup ? MF.mentionMarkup(match[1]) : match[1];
            const chip = span.firstElementChild;
            if (chip) frag.appendChild(chip); else frag.appendChild(document.createTextNode(match[0]));
            last = match.index + match[0].length;
          }
          if (last < child.nodeValue.length) frag.appendChild(document.createTextNode(child.nodeValue.slice(last)));
          node.replaceChild(frag, child);
          return;
        }
        if (child.nodeType === 1) walk(child);
      });
    };
    walk(box);
    return box.innerHTML;
  }

  MF.richIsHtml = isHtml;
  MF.richSanitize = sanitize;
  MF.htmlToText = htmlToText;
  MF.richRender = function (value) {
    const raw = String(value || '');
    if (!raw.trim()) return '';
    if (!isHtml(raw)) return MF.linkify(raw);
    return chipsInHtml(sanitize(raw));
  };
  MF.richPreview = function (value, limit) {
    const text = isHtml(value) ? htmlToText(value) : String(value || '');
    return limit ? MF.clampText(text, limit) : text;
  };

  /* ---------- Редактор ---------- */
  /* Открытые полные экраны: Esc сворачивает верхний и не закрывает форму. */
  const fullscreenStack = [];
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape' || !fullscreenStack.length) return;
    while (fullscreenStack.length && !fullscreenStack[fullscreenStack.length - 1].wrap.isConnected) {
      fullscreenStack.pop();
    }
    if (!fullscreenStack.length) return;
    event.preventDefault();
    event.stopPropagation();
    fullscreenStack[fullscreenStack.length - 1].leave();
  }, true);

  MF.mountEditor = function (textarea, options) {
    if (!textarea || textarea.dataset.richMounted) return null;
    const opts = options || {};
    textarea.dataset.richMounted = '1';
    textarea.classList.add('rt-source');

    const wrap = document.createElement('div');
    wrap.className = 'rt' + (opts.cls ? ' ' + opts.cls : '');

    const bar = document.createElement('div');
    bar.className = 'rt-bar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', MF.t('Форматирование'));

    const area = document.createElement('div');
    area.className = 'rt-area';
    area.contentEditable = 'true';
    area.spellcheck = true;
    area.setAttribute('role', 'textbox');
    area.setAttribute('aria-multiline', 'true');
    area.dataset.placeholder = opts.placeholder || '';
    area.innerHTML = plainToHtml(textarea.value || '');

    const foot = document.createElement('div');
    foot.className = 'rt-foot';
    const escHint = document.createElement('span');
    escHint.className = 'rt-esc';
    escHint.textContent = 'Esc — свернуть';
    foot.appendChild(escHint);
    const counter = document.createElement('span');
    counter.className = 'rt-count';
    foot.appendChild(counter);

    textarea.parentNode.insertBefore(wrap, textarea.nextSibling);
    wrap.appendChild(bar);
    wrap.appendChild(area);
    wrap.appendChild(foot);

    const sync = function () {
      const html = area.innerHTML.replace(/<br\s*\/?>(\s*)$/i, '');
      textarea.value = area.textContent.trim() ? html : '';
      const text = area.textContent.replace(/\s+/g, ' ').trim();
      const words = text ? text.split(' ').filter(Boolean).length : 0;
      counter.textContent = words + ' ' + MF.plural(words, 'слово', 'слова', 'слов') + ' · ' + text.length + ' ' + MF.plural(text.length, 'знак', 'знака', 'знаков');
    };
    area.addEventListener('input', sync);
    sync();

    const exec = function (cmd, value) {
      area.focus();
      try { document.execCommand('styleWithCSS', false, true); } catch (e) {}
      document.execCommand(cmd, false, value || null);
      sync();
    };

    const blocksInSelection = function () {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return [];
      const range = sel.getRangeAt(0);
      let node = range.startContainer;
      if (node.nodeType === 3) node = node.parentNode;
      while (node && node !== area && node.nodeType === 1) {
        if (/^(P|H2|H3|H4|LI|BLOCKQUOTE|DIV)$/.test(node.tagName)) return [node];
        node = node.parentNode;
      }
      return range.startContainer === area ? [] : [];
    };

    const btn = function (label, title, action, cls) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rt-btn' + (cls ? ' ' + cls : '');
      b.title = title;
      b.setAttribute('aria-label', title);
      b.innerHTML = label;
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });
      b.addEventListener('click', function (e) { e.preventDefault(); action(b); });
      return b;
    };

    const group = function () {
      const g = document.createElement('span');
      g.className = 'rt-group';
      bar.appendChild(g);
      return g;
    };

    const icon = function (name) { return MF.icon(name); };

    /* Символы и начертания */
    let g = group();
    g.appendChild(btn('<b>Ж</b>', 'Полужирный', function () { exec('bold'); }));
    g.appendChild(btn('<i>К</i>', 'Курсив', function () { exec('italic'); }));
    g.appendChild(btn('<u>Ч</u>', 'Подчёркнутый', function () { exec('underline'); }));
    g.appendChild(btn('<s>З</s>', 'Зачёркнутый', function () { exec('strikeThrough'); }));

    /* Абзац и заголовки */
    g = group();
    g.appendChild(btn('H2', 'Заголовок', function () { exec('formatBlock', 'h2'); }));
    g.appendChild(btn('H3', 'Подзаголовок', function () { exec('formatBlock', 'h3'); }));
    g.appendChild(btn('¶', 'Обычный абзац', function () { exec('formatBlock', 'p'); }));
    g.appendChild(btn('❝', 'Цитата', function () { exec('formatBlock', 'blockquote'); }));

    /* Списки */
    g = group();
    g.appendChild(btn('•', 'Маркированный список', function () { exec('insertUnorderedList'); }));
    g.appendChild(btn('1.', 'Нумерованный список', function () { exec('insertOrderedList'); }));
    g.appendChild(btn('⇥', 'Увеличить отступ', function () {
      blocksInSelection().forEach(function (b) { b.style.marginLeft = '24px'; });
      sync();
    }));
    g.appendChild(btn('⇤', 'Уменьшить отступ', function () {
      blocksInSelection().forEach(function (b) { b.style.marginLeft = ''; });
      sync();
    }));

    /* Кегль и интерлиньяж */
    g = group();
    const size = document.createElement('select');
    size.className = 'rt-select';
    size.title = 'Размер текста';
    size.setAttribute('aria-label', 'Размер текста');
    size.innerHTML = ['М', 'С', 'Б', 'К'].map(function (label, i) {
      return '<option value="' + i + '">' + label + '</option>';
    }).join('');
    size.addEventListener('change', function () {
      const px = [15, 13, 18, 22][Number(size.value)] || 15;
      blocksInSelection().forEach(function (b) { b.style.fontSize = px + 'px'; });
      if (!blocksInSelection().length) { area.style.fontSize = px + 'px'; }
      sync();
    });
    g.appendChild(size);
    const lead = document.createElement('select');
    lead.className = 'rt-select';
    lead.title = 'Интервал между строками';
    lead.setAttribute('aria-label', 'Интервал между строками');
    lead.innerHTML = [['1.5', '1.5'], ['1.7', '1.7'], ['2', '2']].map(function (pair) {
      return '<option value="' + pair[0] + '">' + pair[1] + '</option>';
    }).join('');
    lead.addEventListener('change', function () {
      area.style.lineHeight = lead.value;
      blocksInSelection().forEach(function (b) { b.style.lineHeight = lead.value; });
      sync();
    });
    g.appendChild(lead);

    /* Выравнивание */
    g = group();
    g.appendChild(btn('⯇', 'По левому краю', function () { exec('justifyLeft'); }));
    g.appendChild(btn('⯈', 'По правому краю', function () { exec('justifyRight'); }));
    g.appendChild(btn('≡', 'По центру', function () { exec('justifyCenter'); }));
    g.appendChild(btn('↔', 'По ширине', function () { exec('justifyFull'); }));

    /* Вставка */
    g = group();
    g.appendChild(btn('—', 'Разделитель', function () { exec('insertHorizontalRule'); }));
    g.appendChild(btn(icon('i-link') || '[[', 'Упомянуть героя, место или событие', function (b) { openMention(b); }, 'rt-btn--wide'));
    g.appendChild(btn(icon('i-image') || '▣', 'Вставить картинку', function () { insertImage(); }, 'rt-btn--wide'));
    g.appendChild(btn('▦', 'Вставить таблицу 3×3', function () { insertTable(); }));

    /* История и очистка */
    g = group();
    g.appendChild(btn('↶', 'Отменить', function () { exec('undo'); }));
    g.appendChild(btn('↷', 'Повторить', function () { exec('redo'); }));
    g.appendChild(btn('✕', 'Убрать форматирование', function () { exec('removeFormat'); }));

    /* Полный экран: непрозрачный «лист» на всё окно, выход по Esc или кнопке.
       Редактор временно переезжает в body: окно и шторка с backdrop-filter
       создают свой containing block, и position: fixed внутри них упирался
       в рамку формы вместо всего окна. */
    g = group();
    const full = btn('⛶', 'Во весь экран', function () { toggleFullscreen(); }, 'rt-btn--wide');
    full.setAttribute('aria-pressed', 'false');
    g.appendChild(full);
    const exitFull = btn(icon('i-x') || '✕', 'Свернуть', function () { leaveFullscreen(); }, 'rt-btn--wide rt-exit');
    g.appendChild(exitFull);

    let anchor = null;

    const isFullscreen = function () { return wrap.classList.contains('rt--fullscreen'); };

    /* Форму закрыли, не выходя из полного экрана, — убираем «лист» из body */
    const fullscreenWatcher = new MutationObserver(function () {
      if (!anchor || anchor.isConnected || !wrap.isConnected) return;
      anchor = null;
      fullscreenWatcher.disconnect();
      wrap.classList.remove('rt--fullscreen');
      full.classList.remove('is-on');
      full.setAttribute('aria-pressed', 'false');
      full.title = 'Во весь экран';
      for (let i = fullscreenStack.length - 1; i >= 0; i--) {
        if (fullscreenStack[i].wrap === wrap) fullscreenStack.splice(i, 1);
      }
      wrap.remove();
    });

    const enterFullscreen = function () {
      if (isFullscreen()) return;
      const sel = window.getSelection();
      let saved = null;
      if (sel && sel.rangeCount && area.contains(sel.anchorNode)) saved = sel.getRangeAt(0).cloneRange();
      anchor = document.createComment('rt-fullscreen-anchor');
      wrap.parentNode.insertBefore(anchor, wrap);
      document.body.appendChild(wrap);
      wrap.classList.add('rt--fullscreen');
      full.classList.add('is-on');
      full.setAttribute('aria-pressed', 'true');
      full.title = 'Свернуть (Esc)';
      fullscreenStack.push({ wrap: wrap, leave: leaveFullscreen });
      fullscreenWatcher.observe(document.body, { childList: true, subtree: true });
      area.focus();
      if (saved) {
        try {
          const live = window.getSelection();
          live.removeAllRanges();
          live.addRange(saved);
        } catch (e) {}
      }
    };

    function leaveFullscreen() {
      if (!isFullscreen()) return;
      wrap.classList.remove('rt--fullscreen');
      full.classList.remove('is-on');
      full.setAttribute('aria-pressed', 'false');
      full.title = 'Во весь экран';
      fullscreenWatcher.disconnect();
      for (let i = fullscreenStack.length - 1; i >= 0; i--) {
        if (fullscreenStack[i].wrap === wrap) fullscreenStack.splice(i, 1);
      }
      if (anchor && anchor.parentNode) anchor.parentNode.replaceChild(wrap, anchor);
      else if (wrap.parentNode === document.body) wrap.remove();
      anchor = null;
      area.focus();
    }

    function toggleFullscreen() {
      if (isFullscreen()) leaveFullscreen();
      else enterFullscreen();
    }

    /* ---------- Вставка картинки ---------- */
    async function insertImage() {
      area.focus();
      if (MF.isNative) {
        try {
          const res = await MF.invoke('pickImage', { kind: 'note' }, { timeoutMs: 300000 });
          if (res && res.url) exec('insertHTML', '<img src="' + MF.esc(res.url) + '" alt="">');
        } catch (e) {
          MF.toast('Не удалось вставить картинку', e.message || '', 'error');
        }
        return;
      }
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.addEventListener('change', function () {
        const file = input.files && input.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function () { exec('insertHTML', '<img src="' + String(reader.result) + '" alt="">'); };
        reader.readAsDataURL(file);
      });
      input.click();
    }

    function insertTable() {
      let html = '<table class="rt-table"><tbody>';
      for (let r = 0; r < 3; r++) {
        html += '<tr>';
        for (let c = 0; c < 3; c++) html += '<td><br></td>';
        html += '</tr>';
      }
      html += '</tbody></table><p><br></p>';
      exec('insertHTML', html);
    }

    /* ---------- Упоминания через @ ---------- */
    let menu = null;
    let caretOffset = null;

    /* Позиция считается по тексту, а не по узлу: набранный «@» разбивает
       текстовый узел, и сохранённый Range/маркер после этого недействителен. */
    function getCaretOffset() {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return null;
      const live = sel.getRangeAt(0);
      if (!area.contains(live.endContainer)) return null;
      const probe = document.createRange();
      probe.selectNodeContents(area);
      probe.setEnd(live.endContainer, live.endOffset);
      return probe.toString().length;
    }

    function caretRangeAt(offset) {
      const walker = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
      let acc = 0, node;
      while ((node = walker.nextNode())) {
        const len = node.nodeValue.length;
        if (acc + len >= offset) {
          const range = document.createRange();
          range.setStart(node, Math.max(0, offset - acc));
          range.collapse(true);
          return range;
        }
        acc += len;
      }
      return null;
    }
    const entities = function () {
      const data = MF.state.data || {};
      const out = [];
      (data.characters || []).forEach(function (c) { out.push({ name: c.name, type: 'Персонаж' }); });
      (data.locations || []).forEach(function (l) { out.push({ name: l.name, type: 'Локация' }); });
      (data.regions || []).forEach(function (r) { out.push({ name: r.name, type: 'Регион' }); });
      (data.events || []).forEach(function (e) { out.push({ name: e.title, type: 'Событие' }); });
      (data.lore || []).forEach(function (l) { out.push({ name: l.title, type: 'Лор' }); });
      return out.filter(function (item) { return item.name && String(item.name).trim(); });
    };

    function closeMenu() {
      if (menu && menu.parentNode) menu.parentNode.removeChild(menu);
      menu = null;
    }

    function openMention() {
      closeMenu();
      const all = entities();
      if (!all.length) { MF.toast('Пока некого упоминать', 'Создайте героя, место или событие.', 'info'); return; }
      menu = document.createElement('div');
      menu.className = 'rt-menu';
      const search = document.createElement('input');
      search.className = 'rt-menu-search';
      search.placeholder = 'Найти героя, место, событие…';
      const list = document.createElement('div');
      list.className = 'rt-menu-list';
      const draw = function (query) {
        const q = MF.normalize(query || '');
        const items = all.filter(function (item) { return !q || MF.normalize(item.name).indexOf(q) !== -1; }).slice(0, 12);
        list.innerHTML = items.length ? items.map(function (item, index) {
          return '<button type="button" class="rt-menu-item' + (index === 0 ? ' is-active' : '') + '" data-name="' + MF.esc(item.name) + '">' +
            '<span>' + MF.esc(item.name) + '</span><small>' + MF.esc(item.type) + '</small></button>';
        }).join('') : '<div class="rt-menu-empty">Ничего не нашлось</div>';
      };
      search.addEventListener('input', function () { draw(search.value); });
      search.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { closeMenu(); area.focus(); }
        if (e.key === 'Enter') {
          e.preventDefault();
          const first = list.querySelector('.rt-menu-item');
          if (first) pick(first.getAttribute('data-name'));
        }
      });
      list.addEventListener('mousedown', function (e) {
        const item = e.target.closest('.rt-menu-item');
        if (!item) return;
        e.preventDefault();
        pick(item.getAttribute('data-name'));
      });
      menu.appendChild(search);
      menu.appendChild(list);
      draw('');
      wrap.appendChild(menu);
      setTimeout(function () { search.focus(); }, 30);
    }

    function pick(name) {
      closeMenu();
      const token = '[[' + name + ']]';
      area.focus();
      let placed = false;
      if (caretOffset !== null) {
        const range = caretRangeAt(caretOffset);
        if (range) {
          /* убрать набранный «@» сразу после каретки */
          const after = document.createRange();
          after.setStart(range.startContainer, range.startOffset);
          after.setEnd(range.startContainer, Math.min(range.startContainer.nodeValue.length, range.startOffset + 1));
          if (after.toString() === '@') after.deleteContents();
          range.deleteContents();
          const text = document.createTextNode(token);
          range.insertNode(text);
          const caret = document.createRange();
          caret.setStartAfter(text);
          caret.collapse(true);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(caret);
          placed = true;
        }
      }
      caretOffset = null;
      if (!placed) document.execCommand('insertText', false, token);
      sync();
    }

    area.addEventListener('keydown', function (e) {
      if (e.key === '@' && !e.ctrlKey && !e.metaKey) {
        /* «@» — это триггер, а не символ: не даём ему попасть в текст */
        e.preventDefault();
        /* каретка стоит перед «@» — запоминаем смещение по тексту */
        const offset = getCaretOffset();
        setTimeout(function () {
          caretOffset = offset;
          openMention();
        }, 0);
        return;
      }
      if (e.key === 'Escape') { closeMenu(); caretOffset = null; }
    });

    /* Ctrl+B/I/U работают из коробки, остальное оставляем системе */

    /* Редактор нормализует исходный HTML при монтировании — это не правка
       пользователя, поэтому обновляем базу «черновика» у окна. */
    const hostOverlay = wrap.closest('.overlay');
    if (hostOverlay && MF.refreshOverlayDraft) MF.refreshOverlayDraft(hostOverlay);

    return { area: area, sync: sync, wrap: wrap };
  };

  /* Автоподключение: любой textarea с data-rich */
  MF.autoMountEditors = function (scope) {
    (scope || document).querySelectorAll('textarea[data-rich]').forEach(function (area) {
      MF.mountEditor(area);
    });
  };
})();
