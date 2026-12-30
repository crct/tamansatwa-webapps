(function () {
    var docEl = document.documentElement;
    docEl.setAttribute('translate', 'no');
    docEl.classList.add('notranslate');

    if (!document.querySelector('meta[name="google"][content="notranslate"]')) {
        var noTranslateMeta = document.createElement('meta');
        noTranslateMeta.setAttribute('name', 'google');
        noTranslateMeta.setAttribute('content', 'notranslate');
        (document.head || docEl).appendChild(noTranslateMeta);
    }

    var THEME_KEY = 'theme';
    var USER_CHOICE_KEY = 'themeUserChoice';
    var stored = localStorage.getItem(THEME_KEY);
    var userChose = localStorage.getItem(USER_CHOICE_KEY) === '1';
    var theme = 'dark';

    if (userChose && (stored === 'dark' || stored === 'light')) {
        theme = stored;
    } else {
        localStorage.setItem(THEME_KEY, 'dark');
        localStorage.removeItem(USER_CHOICE_KEY);
    }

    document.documentElement.setAttribute('data-theme', theme);
})();

document.addEventListener('DOMContentLoaded', function () {
    var checkbox = document.querySelector('.theme-switch input[type="checkbox"]');
    var label = document.querySelector('.theme-mode-text');

    function syncThemeUI() {
        var isDark = document.documentElement.getAttribute('data-theme') === 'dark';

        if (checkbox) {
            checkbox.checked = isDark;
        }
        if (label) {
            label.innerHTML = isDark
                ? '<i class="ri-moon-line" aria-hidden="true"></i>'
                : '<i class="ri-sun-line" aria-hidden="true"></i>';
            label.setAttribute('aria-label', isDark ? 'Dark mode' : 'Light mode');
        }

        var metaTheme = document.querySelector('meta[name="theme-color"]:not([media])');
        if (metaTheme) {
            metaTheme.setAttribute('content', isDark ? '#282f34' : '#ffffff');
        }

        var headerToggle = document.getElementById('header-theme-toggle');
        if (headerToggle) {
            headerToggle.setAttribute('aria-label', isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
            headerToggle.setAttribute('aria-pressed', isDark ? 'true' : 'false');
        }
    }

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        localStorage.setItem('themeUserChoice', '1');
        syncThemeUI();
        document.dispatchEvent(new CustomEvent('tamansatwa:themechange', {
            detail: { theme: theme }
        }));
    }

    window.TamansatwaTheme = {
        getTheme: function () {
            return document.documentElement.getAttribute('data-theme') || 'dark';
        },
        applyTheme: applyTheme,
        toggleTheme: function () {
            applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
        }
    };

    syncThemeUI();

    if (checkbox) {
        checkbox.addEventListener('change', function () {
            applyTheme(checkbox.checked ? 'dark' : 'light');
        });
    }
});
