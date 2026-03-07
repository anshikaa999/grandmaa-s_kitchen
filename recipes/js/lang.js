(function () {
    function getLang() {
        return localStorage.getItem('bk_lang') || 'en';
    }

    function setLang(lang) {
        localStorage.setItem('bk_lang', lang);
        window.currentLanguage = lang;  // keep global in sync
    }

    function applyTranslations(lang) {
        var t = translations[lang];
        if (!t) return;

        /* plain text */
        document.querySelectorAll('[data-i18n]').forEach(function (el) {
            var key = el.getAttribute('data-i18n');
            if (t[key] !== undefined) el.textContent = t[key];
        });

        /* html content (elements with <br> etc.) */
        document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
            var key = el.getAttribute('data-i18n-html');
            if (t[key] !== undefined) el.innerHTML = t[key];
        });

        /* placeholders */
        document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
            var key = el.getAttribute('data-i18n-ph');
            if (t[key] !== undefined) el.placeholder = t[key];
        });

        /* toggle button label */
        var btn = document.getElementById('lang-toggle-btn');
        if (btn) btn.textContent = lang === 'en' ? 'हिंदी' : 'English';

        /* html lang attribute */
        document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
    }

    function toggleLang() {
        var next = getLang() === 'en' ? 'hi' : 'en';
        setLang(next);
        applyTranslations(next);

        // Notify other scripts (speech.js, chatbot-widget.js, chatbot.js)
        document.dispatchEvent(
            new CustomEvent('bk_lang_change', { detail: { lang: next } })
        );
    }

    document.addEventListener('DOMContentLoaded', function () {
        var current = getLang();
        window.currentLanguage = current;  // expose globally on load
        applyTranslations(current);
        var btn = document.getElementById('lang-toggle-btn');
        if (btn) btn.addEventListener('click', toggleLang);
    });
})();
