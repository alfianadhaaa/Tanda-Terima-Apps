/* Custom Floating Dropdown untuk Laragon PHP (Sesuai referensi desain tema Terang & Gelap) */
(function () {
  var activePanel = null;
  var activeTrigger = null;
  var activeSelect = null;

  var ICON_LIST = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>';
  var ICON_CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
  var ICON_RESET = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>';
  var ICON_CHEVRON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';

  function closePanel() {
    if (activePanel && activePanel.parentNode) {
      activePanel.parentNode.removeChild(activePanel);
    }
    if (activeTrigger) {
      activeTrigger.classList.remove('open');
      activeTrigger.setAttribute('aria-expanded', 'false');
    }
    activePanel = null;
    activeTrigger = null;
    activeSelect = null;
  }

  function syncTriggerText(select, trigger) {
    var opt = select.options[select.selectedIndex] || select.options[0];
    var labelEl = trigger.querySelector('.tta-select-text');
    var labelText = opt ? opt.textContent.trim() : 'Pilih...';
    labelEl.textContent = labelText;
    if (!opt || opt.value === '') {
      labelEl.classList.add('is-placeholder');
    } else {
      labelEl.classList.remove('is-placeholder');
    }
  }

  function openPanel(select, trigger) {
    if (activeSelect === select && activePanel) {
      closePanel();
      return;
    }
    closePanel();

    var rect = trigger.getBoundingClientRect();
    var panel = document.createElement('div');
    panel.className = 'tta-select-menu';
    panel.setAttribute('role', 'listbox');

    var minWidth = Math.max(rect.width, 210);
    var width = Math.min(minWidth, window.innerWidth - 16);
    var left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    var spaceBelow = window.innerHeight - rect.bottom - 12;
    var spaceAbove = rect.top - 12;
    var openUp = spaceBelow < 220 && spaceAbove > spaceBelow;

    panel.style.width = width + 'px';
    panel.style.left = left + 'px';
    if (openUp) {
      panel.style.bottom = (window.innerHeight - rect.top + 6) + 'px';
      panel.style.maxHeight = Math.min(290, spaceAbove) + 'px';
    } else {
      panel.style.top = (rect.bottom + 6) + 'px';
      panel.style.maxHeight = Math.min(290, spaceBelow) + 'px';
    }

    var searchEnabled = select.getAttribute('data-search') === '1' || select.options.length > 8;
    var searchInput = null;
    if (searchEnabled) {
      var searchWrap = document.createElement('div');
      searchWrap.className = 'tta-select-search';
      searchInput = document.createElement('input');
      searchInput.type = 'text';
      searchInput.placeholder = 'Cari pilihan...';
      searchWrap.appendChild(searchInput);
      panel.appendChild(searchWrap);
    }

    var listWrap = document.createElement('div');
    listWrap.className = 'tta-select-list';
    panel.appendChild(listWrap);

    function renderItems(query) {
      listWrap.innerHTML = '';
      var q = (query || '').trim().toLowerCase();
      var count = 0;

      Array.prototype.forEach.call(select.options, function (opt, index) {
        if (opt.disabled) return;
        var text = opt.textContent.trim();
        if (q && text.toLowerCase().indexOf(q) === -1) return;

        if (opt.getAttribute('data-divider') === '1' && index > 0 && !q) {
          var div = document.createElement('div');
          div.className = 'tta-select-divider';
          listWrap.appendChild(div);
        }

        var btn = document.createElement('button');
        btn.type = 'button';
        var isSelected = select.selectedIndex === index;
        var isReset = opt.value === '' && index > 0;
        btn.className = 'tta-select-item' + (isSelected ? ' active' : '') + (isReset ? ' is-reset' : '');

        var iconSpan = document.createElement('span');
        iconSpan.className = 'tta-select-item-icon';
        iconSpan.innerHTML = isSelected ? ICON_CHECK : (isReset ? ICON_RESET : ICON_LIST);

        var textSpan = document.createElement('span');
        textSpan.className = 'tta-select-item-label';
        textSpan.textContent = text;

        btn.appendChild(iconSpan);
        btn.appendChild(textSpan);

        btn.addEventListener('click', function () {
          select.selectedIndex = index;
          syncTriggerText(select, trigger);
          closePanel();
          select.dispatchEvent(new Event('change', { bubbles: true }));
        });

        listWrap.appendChild(btn);
        count++;
      });

      if (count === 0) {
        var empty = document.createElement('div');
        empty.className = 'tta-select-empty';
        empty.textContent = 'Tidak ada pilihan cocok';
        listWrap.appendChild(empty);
      }
    }

    renderItems('');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        renderItems(searchInput.value);
      });
    }

    document.body.appendChild(panel);
    trigger.classList.add('open');
    trigger.setAttribute('aria-expanded', 'true');

    activePanel = panel;
    activeTrigger = trigger;
    activeSelect = select;

    if (searchInput) {
      setTimeout(function () { searchInput.focus(); }, 10);
    }
  }

  function enhanceSelect(select) {
    if (!select || select.dataset.ttaEnhanced === '1') return;
    select.dataset.ttaEnhanced = '1';

    var wrapper = document.createElement('div');
    wrapper.className = 'tta-select-wrap';
    if (select.style.maxWidth) wrapper.style.maxWidth = select.style.maxWidth;
    if (select.style.width) wrapper.style.width = select.style.width;

    select.parentNode.insertBefore(wrapper, select);
    wrapper.appendChild(select);
    select.classList.add('tta-native-hidden');

    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'tta-select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    if (select.style.padding) trigger.style.padding = select.style.padding;
    if (select.style.fontSize) trigger.style.fontSize = select.style.fontSize;

    var textSpan = document.createElement('span');
    textSpan.className = 'tta-select-text';
    var chevSpan = document.createElement('span');
    chevSpan.className = 'tta-select-chevron';
    chevSpan.innerHTML = ICON_CHEVRON;

    trigger.appendChild(textSpan);
    trigger.appendChild(chevSpan);
    wrapper.appendChild(trigger);

    syncTriggerText(select, trigger);

    trigger.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      openPanel(select, trigger);
    });

    select.addEventListener('change', function () {
      syncTriggerText(select, trigger);
    });
  }

  window.initCustomSelects = function (root) {
    var scope = root || document;
    var selects = scope.querySelectorAll('select.form-control, select[data-custom-select]');
    Array.prototype.forEach.call(selects, enhanceSelect);
  };

  document.addEventListener('mousedown', function (ev) {
    if (!activePanel) return;
    if (activePanel.contains(ev.target)) return;
    if (activeTrigger && activeTrigger.contains(ev.target)) return;
    closePanel();
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') closePanel();
  });

  window.addEventListener('scroll', function (ev) {
    if (activePanel && ev.target !== activePanel && !activePanel.contains(ev.target)) {
      closePanel();
    }
  }, true);

  window.addEventListener('resize', closePanel);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      window.initCustomSelects(document);
    });
  } else {
    window.initCustomSelects(document);
  }
})();
