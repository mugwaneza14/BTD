/* ============================================================
   BROTHERS TILL DEATH (BTD) - CUSTOM LANGUAGE SWITCHER
   ------------------------------------------------------------
   - Shows only a globe icon in the navbar (no text label).
   - Opens a searchable dropdown with 55+ languages.
   - Kinyarwanda, English, French, Kiswahili (and a few other
     widely-spoken languages) are shown first as "Popular".
   - Default site language is English until the visitor picks
     another language themselves.
   - The chosen language is remembered (localStorage + cookie)
     so it applies across every page of the site, not just the
     one the visitor is currently on.
   - Actual text translation is powered by the Google Translate
     engine running silently in the background — visitors never
     see Google's own widget, only our custom globe button.
   ============================================================ */

document.addEventListener('DOMContentLoaded', function () {

    const STORAGE_KEY = 'btd_lang';

    /* ---------- 1. Language lists ---------- */
    const POPULAR_LANGS = [
        { code: 'rw', name: 'Ikinyarwanda', flag: '🇷🇼' },
        { code: 'en', name: 'English', flag: '🇬🇧' },
        { code: 'fr', name: 'Français', flag: '🇫🇷' },
        { code: 'sw', name: 'Kiswahili', flag: '🇹🇿' },
        { code: 'es', name: 'Español', flag: '🇪🇸' },
        { code: 'pt', name: 'Português', flag: '🇵🇹' },
        { code: 'ar', name: 'العربية', flag: '🇸🇦' },
        { code: 'zh-CN', name: '中文 (简体)', flag: '🇨🇳' }
    ];

    const OTHER_LANGS = [
        { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
        { code: 'hi', name: 'हिन्दी', flag: '🇮🇳' },
        { code: 'ru', name: 'Русский', flag: '🇷🇺' },
        { code: 'ja', name: '日本語', flag: '🇯🇵' },
        { code: 'ko', name: '한국어', flag: '🇰🇷' },
        { code: 'it', name: 'Italiano', flag: '🇮🇹' },
        { code: 'nl', name: 'Nederlands', flag: '🇳🇱' },
        { code: 'tr', name: 'Türkçe', flag: '🇹🇷' },
        { code: 'pl', name: 'Polski', flag: '🇵🇱' },
        { code: 'uk', name: 'Українська', flag: '🇺🇦' },
        { code: 'vi', name: 'Tiếng Việt', flag: '🇻🇳' },
        { code: 'th', name: 'ไทย', flag: '🇹🇭' },
        { code: 'id', name: 'Bahasa Indonesia', flag: '🇮🇩' },
        { code: 'ms', name: 'Bahasa Melayu', flag: '🇲🇾' },
        { code: 'fa', name: 'فارسی', flag: '🇮🇷' },
        { code: 'ur', name: 'اردو', flag: '🇵🇰' },
        { code: 'bn', name: 'বাংলা', flag: '🇧🇩' },
        { code: 'ta', name: 'தமிழ்', flag: '🇱🇰' },
        { code: 'te', name: 'తెలుగు', flag: '🇮🇳' },
        { code: 'mr', name: 'मराठी', flag: '🇮🇳' },
        { code: 'gu', name: 'ગુજરાતી', flag: '🇮🇳' },
        { code: 'pa', name: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
        { code: 'am', name: 'አማርኛ', flag: '🇪🇹' },
        { code: 'so', name: 'Soomaali', flag: '🇸🇴' },
        { code: 'ha', name: 'Hausa', flag: '🇳🇬' },
        { code: 'yo', name: 'Yorùbá', flag: '🇳🇬' },
        { code: 'ig', name: 'Igbo', flag: '🇳🇬' },
        { code: 'zu', name: 'isiZulu', flag: '🇿🇦' },
        { code: 'xh', name: 'isiXhosa', flag: '🇿🇦' },
        { code: 'af', name: 'Afrikaans', flag: '🇿🇦' },
        { code: 'ln', name: 'Lingála', flag: '🇨🇩' },
        { code: 'rn', name: 'Ikirundi', flag: '🇧🇮' },
        { code: 'lg', name: 'Luganda', flag: '🇺🇬' },
        { code: 'ny', name: 'Chichewa', flag: '🇲🇼' },
        { code: 'sn', name: 'chiShona', flag: '🇿🇼' },
        { code: 'mg', name: 'Malagasy', flag: '🇲🇬' },
        { code: 'el', name: 'Ελληνικά', flag: '🇬🇷' },
        { code: 'he', name: 'עברית', flag: '🇮🇱' },
        { code: 'ro', name: 'Română', flag: '🇷🇴' },
        { code: 'hu', name: 'Magyar', flag: '🇭🇺' },
        { code: 'cs', name: 'Čeština', flag: '🇨🇿' },
        { code: 'sv', name: 'Svenska', flag: '🇸🇪' },
        { code: 'fi', name: 'Suomi', flag: '🇫🇮' },
        { code: 'da', name: 'Dansk', flag: '🇩🇰' },
        { code: 'no', name: 'Norsk', flag: '🇳🇴' },
        { code: 'sr', name: 'Српски', flag: '🇷🇸' },
        { code: 'bg', name: 'Български', flag: '🇧🇬' },
        { code: 'sk', name: 'Slovenčina', flag: '🇸🇰' },
        { code: 'hr', name: 'Hrvatski', flag: '🇭🇷' },
        { code: 'zh-TW', name: '中文 (繁體)', flag: '🇹🇼' },
        { code: 'ca', name: 'Català', flag: '🇪🇸' }
    ];

    /* ---------- 2. Helpers: saved language + Google cookie ---------- */
    function getSavedLang() {
        return localStorage.getItem(STORAGE_KEY) || 'en';
    }

    function setSavedLang(code) {
        localStorage.setItem(STORAGE_KEY, code);
    }

    function setGoogTransCookie(code) {
        const expired = 'expires=Thu, 01 Jan 1970 00:00:00 UTC;';
        document.cookie = 'googtrans=; path=/; ' + expired;
        if (window.location.hostname) {
            document.cookie = 'googtrans=; path=/; domain=' + window.location.hostname + '; ' + expired;
        }
        if (code && code !== 'en') {
            const value = '/en/' + code;
            document.cookie = 'googtrans=' + value + '; path=/;';
            if (window.location.hostname) {
                document.cookie = 'googtrans=' + value + '; path=/; domain=' + window.location.hostname + ';';
            }
        }
    }

    // Make sure this page's Google Translate cookie always matches the
    // language the visitor picked elsewhere on the site.
    setGoogTransCookie(getSavedLang());

    /* ---------- 3. Hidden Google Translate engine (does the real translating) ---------- */
    let gElement = document.getElementById('google_translate_element');
    if (!gElement) {
        gElement = document.createElement('div');
        gElement.id = 'google_translate_element';
        document.body.appendChild(gElement);
    }

    if (!window.google || !window.google.translate) {
        window.googleTranslateElementInit = function () {
            new google.translate.TranslateElement({
                pageLanguage: 'en',
                autoDisplay: false
            }, 'google_translate_element');
        };
        const script = document.createElement('script');
        script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
        document.body.appendChild(script);
    }

    /* ---------- 4. Build the custom globe icon + dropdown panel ---------- */
    const navBar = document.querySelector('nav');
    if (!navBar || document.getElementById('langToggleBtn')) return;

    const wrap = document.createElement('div');
    wrap.className = 'lang-switch-wrap';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'lang-toggle-btn';
    toggleBtn.id = 'langToggleBtn';
    toggleBtn.setAttribute('aria-label', 'Change Language');
    toggleBtn.title = 'Change Language';
    toggleBtn.innerHTML = '🌐';

    const panel = document.createElement('div');
    panel.className = 'lang-panel';
    panel.id = 'langPanel';

    function langRow(lang) {
        const active = lang.code === getSavedLang() ? ' active' : '';
        return '<button type="button" class="lang-item' + active + '" data-code="' + lang.code + '">' +
            '<span class="lang-flag">' + lang.flag + '</span><span class="lang-name">' + lang.name + '</span>' +
            (active ? '<span class="lang-check">✓</span>' : '') +
            '</button>';
    }

    panel.innerHTML =
        '<input type="text" class="lang-search" placeholder="🔍 Search language...">' +
        '<div class="lang-list">' +
        '<div class="lang-group-title">⭐ Popular languages</div>' +
        '<div class="lang-group">' + POPULAR_LANGS.map(langRow).join('') + '</div>' +
        '<div class="lang-group-title">🌍 Other languages</div>' +
        '<div class="lang-group">' + OTHER_LANGS.map(langRow).join('') + '</div>' +
        '</div>';

    wrap.appendChild(toggleBtn);
    wrap.appendChild(panel);

    const hamburgerBtn = navBar.querySelector('.hamburger');
    if (hamburgerBtn) navBar.insertBefore(wrap, hamburgerBtn);
    else navBar.appendChild(wrap);

    /* ---------- 5. Interactions ---------- */
    toggleBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        panel.classList.toggle('show');
        if (panel.classList.contains('show')) {
            const search = panel.querySelector('.lang-search');
            search.value = '';
            panel.querySelectorAll('.lang-item').forEach(el => el.style.display = '');
            setTimeout(() => search.focus(), 50);
        }
    });

    document.addEventListener('click', function (e) {
        if (!wrap.contains(e.target)) panel.classList.remove('show');
    });

    panel.querySelector('.lang-search').addEventListener('input', function () {
        const q = this.value.trim().toLowerCase();
        panel.querySelectorAll('.lang-item').forEach(item => {
            const name = item.querySelector('.lang-name').textContent.toLowerCase();
            item.style.display = name.includes(q) ? '' : 'none';
        });
    });

    panel.addEventListener('click', function (e) {
        const item = e.target.closest('.lang-item');
        if (!item) return;
        const code = item.dataset.code;
        setSavedLang(code);
        setGoogTransCookie(code);
        window.location.reload();
    });

});
