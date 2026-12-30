(function () {
    'use strict';

    function getSelectedLabel(select) {
        var option = select.options[select.selectedIndex];
        return option ? option.textContent : '';
    }

    function isPlaceholder(select) {
        return !select.value;
    }

    function closeAll(exceptWrap) {
        document.querySelectorAll('.pi-select-wrap.is-open').forEach(function (wrap) {
            if (wrap !== exceptWrap) {
                setOpen(wrap, false);
            }
        });
    }

    function setOpen(wrap, open) {
        var trigger = wrap.querySelector('.pi-select-trigger');
        var panel = wrap.querySelector('.pi-select-panel');
        if (!trigger || !panel) {
            return;
        }
        wrap.classList.toggle('is-open', open);
        trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
        panel.hidden = !open;
        if (open) {
            var searchInput = panel.querySelector('.pi-select-search');
            if (searchInput) {
                searchInput.value = '';
                filterPanelOptions(panel, '');
                setTimeout(function () {
                    searchInput.focus();
                }, 40);
            }
        }
    }

    function filterPanelOptions(panel, query) {
        var q = String(query || '').trim().toLowerCase();
        var visibleCount = 0;
        panel.querySelectorAll('.pi-select-option').forEach(function (optBtn) {
            var text = String(optBtn.textContent || '').toLowerCase();
            var match = !q || text.indexOf(q) !== -1;
            optBtn.hidden = !match;
            if (match) visibleCount += 1;
        });
        var emptyEl = panel.querySelector('.pi-select-empty');
        if (emptyEl) {
            emptyEl.hidden = visibleCount > 0;
        }
    }

    function syncTrigger(wrap) {
        var select = wrap.querySelector('select.pi-select');
        var trigger = wrap.querySelector('.pi-select-trigger');
        var text = wrap.querySelector('.pi-select-trigger-text');
        if (!select || !trigger || !text) {
            return;
        }

        var label = getSelectedLabel(select);
        if (!label && select.options.length) {
            label = select.options[0].textContent;
        }
        text.textContent = label;
        trigger.classList.toggle('is-placeholder', isPlaceholder(select));
        trigger.disabled = select.disabled;
        wrap.classList.toggle('is-disabled', select.disabled);
    }

    function buildPanel(wrap) {
        var select = wrap.querySelector('select.pi-select');
        var panel = wrap.querySelector('.pi-select-panel');
        if (!select || !panel) {
            return;
        }

        panel.innerHTML = '';
        var isSearchable = select.hasAttribute('data-searchable');
        if (isSearchable) {
            var searchWrap = document.createElement('div');
            searchWrap.className = 'pi-select-search-wrap';
            var searchInput = document.createElement('input');
            searchInput.type = 'search';
            searchInput.className = 'pi-select-search';
            searchInput.placeholder = select.getAttribute('data-search-placeholder') || 'Cari...';
            searchInput.setAttribute('aria-label', searchInput.placeholder);
            searchInput.autocomplete = 'off';
            searchInput.addEventListener('click', function (e) {
                e.stopPropagation();
            });
            searchInput.addEventListener('input', function () {
                filterPanelOptions(panel, searchInput.value);
            });
            searchWrap.appendChild(searchInput);
            panel.appendChild(searchWrap);
        }

        Array.prototype.forEach.call(select.options, function (option) {
            var item = document.createElement('button');
            item.type = 'button';
            item.className = 'pi-select-option';
            item.setAttribute('role', 'option');
            item.dataset.value = option.value;
            item.textContent = option.textContent;
            item.setAttribute('aria-selected', option.selected ? 'true' : 'false');

            if (option.selected) {
                item.classList.add('is-selected');
            }
            if (option.disabled) {
                item.classList.add('is-disabled');
                item.disabled = true;
            }

            item.addEventListener('click', function () {
                if (option.disabled) {
                    return;
                }
                select.value = option.value;
                select.dispatchEvent(new Event('change', { bubbles: true }));
                refreshWrap(wrap);
                setOpen(wrap, false);
            });

            panel.appendChild(item);
        });

        if (isSearchable) {
            var emptyEl = document.createElement('div');
            emptyEl.className = 'pi-select-empty';
            emptyEl.textContent = select.getAttribute('data-empty-text') || 'Tidak ditemukan';
            emptyEl.hidden = true;
            panel.appendChild(emptyEl);
        }
    }

    function refreshWrap(wrap) {
        if (!wrap.classList.contains('is-enhanced')) {
            return;
        }
        syncTrigger(wrap);
        buildPanel(wrap);
    }

    function enhanceWrap(wrap) {
        var select = wrap.querySelector('select.pi-select');
        if (!select) {
            return;
        }

        if (wrap.classList.contains('is-enhanced')) {
            refreshWrap(wrap);
            return;
        }

        var trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'pi-select-trigger';
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');

        if (select.id) {
            trigger.id = select.id + '-trigger';
            trigger.setAttribute('aria-labelledby', select.id);
            document.querySelectorAll('label[for="' + select.id + '"]').forEach(function (lbl) {
                lbl.setAttribute('for', trigger.id);
            });
        }
        select.tabIndex = -1;
        select.setAttribute('aria-hidden', 'true');

        var text = document.createElement('span');
        text.className = 'pi-select-trigger-text';
        trigger.appendChild(text);

        var chevron = document.createElement('i');
        chevron.className = 'ri-arrow-down-s-line pi-select-chevron';
        chevron.setAttribute('aria-hidden', 'true');
        trigger.appendChild(chevron);

        var panel = document.createElement('div');
        panel.className = 'pi-select-panel';
        panel.setAttribute('role', 'listbox');
        panel.hidden = true;

        wrap.insertBefore(trigger, select.nextSibling);
        wrap.appendChild(panel);
        wrap.classList.add('is-enhanced');

        trigger.addEventListener('click', function () {
            if (select.disabled) {
                return;
            }
            var willOpen = !wrap.classList.contains('is-open');
            closeAll(wrap);
            setOpen(wrap, willOpen);
        });

        var observer = new MutationObserver(function () {
            refreshWrap(wrap);
        });
        observer.observe(select, {
            childList: true,
            attributes: true,
            attributeFilter: ['disabled']
        });

        refreshWrap(wrap);
    }

    function enhanceAll(root) {
        var scope = root || document;
        scope.querySelectorAll('.pi-select-wrap:not(.is-enhanced)').forEach(enhanceWrap);
        scope.querySelectorAll('.pi-select-wrap.is-enhanced').forEach(refreshWrap);
    }

    document.addEventListener('click', function (event) {
        if (!event.target.closest('.pi-select-wrap')) {
            closeAll(null);
        }
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
            closeAll(null);
        }
    });

    var scanObserver = new MutationObserver(function (mutations) {
        mutations.forEach(function (mutation) {
            mutation.addedNodes.forEach(function (node) {
                if (node.nodeType !== 1) {
                    return;
                }
                if (node.matches && node.matches('.pi-select-wrap')) {
                    enhanceWrap(node);
                }
                if (node.querySelectorAll) {
                    node.querySelectorAll('.pi-select-wrap').forEach(enhanceWrap);
                }
            });
        });
    });

    function init() {
        enhanceAll();
        scanObserver.observe(document.body, { childList: true, subtree: true });
    }

    window.TSPiSelect = {
        enhanceAll: enhanceAll,
        refresh: function (target) {
            if (!target) {
                enhanceAll();
                return;
            }
            var wrap = target.closest ? target.closest('.pi-select-wrap') : null;
            if (wrap) {
                refreshWrap(wrap);
            }
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
