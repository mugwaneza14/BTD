/* ============================================================
   BROTHERS TILL DEATH (BTD) - SETTINGS PANEL
   ------------------------------------------------------------
   A single gear-icon menu (site-wide, same as the language and
   theme buttons) where a visitor can control:
     - Data Saver Mode   (loads lighter images, no video autoplay
                           in the gallery — saves mobile data)
     - Notifications     (ask permission + on/off for new chat
                           message alerts)
     - Install the App   (shortcut to the PWA install prompt)
     - Dark / Light mode (shortcut to the existing theme toggle)
   Preferences are stored in localStorage so they apply on every
   page and every future visit.
   ============================================================ */

document.addEventListener('DOMContentLoaded', function () {

    const DATA_SAVER_KEY = 'btd_data_saver';
    const NOTIF_KEY = 'btd_notifications';

    window.btdIsDataSaver = function () {
        return localStorage.getItem(DATA_SAVER_KEY) === '1';
    };
    window.btdNotificationsEnabled = function () {
        return localStorage.getItem(NOTIF_KEY) === '1' && window.Notification && Notification.permission === 'granted';
    };

    // Apply data-saver right away (before images finish loading) so
    // it actually reduces the data used on this page load.
    if (window.btdIsDataSaver()) {
        document.documentElement.classList.add('btd-data-saver');
    }

    const navBar = document.querySelector('nav');
    if (!navBar || document.getElementById('settingsToggleBtn')) return;

    const wrap = document.createElement('div');
    wrap.className = 'settings-switch-wrap';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'lang-toggle-btn';
    toggleBtn.id = 'settingsToggleBtn';
    toggleBtn.title = 'Settings';
    toggleBtn.setAttribute('aria-label', 'Settings');
    toggleBtn.innerHTML = '⚙️';

    const panel = document.createElement('div');
    panel.className = 'lang-panel settings-panel';
    panel.id = 'settingsPanel';

    function renderPanel() {
        const dataSaverOn = window.btdIsDataSaver();
        const notifState = window.Notification ? Notification.permission : 'unsupported';
        const notifOn = window.btdNotificationsEnabled();
        const theme = document.documentElement.getAttribute('data-theme') || 'light';

        panel.innerHTML =
            '<div class="lang-group-title">⚙️ App Settings</div>' +
            '<div class="settings-row">' +
              '<div class="settings-row-text"><b>📶 Data Saver Mode</b><small>Lighter images, no autoplay — uses less MB</small></div>' +
              '<button type="button" class="settings-switch' + (dataSaverOn ? ' on' : '') + '" id="dataSaverSwitch" aria-pressed="' + dataSaverOn + '"></button>' +
            '</div>' +
            '<div class="settings-row">' +
              '<div class="settings-row-text"><b>🔔 Chat Notifications</b><small>' +
                (notifState === 'denied' ? 'Blocked in your browser settings' : 'Get notified about new messages') +
              '</small></div>' +
              '<button type="button" class="settings-switch' + (notifOn ? ' on' : '') + '" id="notifSwitch" aria-pressed="' + notifOn + '"' + (notifState === 'denied' ? ' disabled' : '') + '></button>' +
            '</div>' +
            '<div class="settings-row">' +
              '<div class="settings-row-text"><b>' + (theme === 'dark' ? '🌙' : '☀️') + ' Appearance</b><small>Light / Dark mode</small></div>' +
              '<button type="button" class="settings-mini-btn" id="settingsThemeBtn">' + (theme === 'dark' ? 'Dark' : 'Light') + '</button>' +
            '</div>' +
            '<div class="settings-row">' +
              '<div class="settings-row-text"><b>⬇️ Install App</b><small>Add BTD to your home screen / desktop</small></div>' +
              '<button type="button" class="settings-mini-btn" id="settingsInstallBtn">Install</button>' +
            '</div>';

        panel.querySelector('#dataSaverSwitch').addEventListener('click', function () {
            const next = !window.btdIsDataSaver();
            localStorage.setItem(DATA_SAVER_KEY, next ? '1' : '0');
            document.documentElement.classList.toggle('btd-data-saver', next);
            renderPanel();
        });

        panel.querySelector('#notifSwitch').addEventListener('click', async function () {
            if (!window.Notification) return;
            if (Notification.permission === 'granted') {
                const next = !window.btdNotificationsEnabled();
                localStorage.setItem(NOTIF_KEY, next ? '1' : '0');
            } else {
                const perm = await Notification.requestPermission();
                localStorage.setItem(NOTIF_KEY, perm === 'granted' ? '1' : '0');
            }
            renderPanel();
        });

        panel.querySelector('#settingsThemeBtn').addEventListener('click', function () {
            const current = document.documentElement.getAttribute('data-theme') || 'light';
            const next = current === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', next);
            localStorage.setItem('btd_theme', next);
            const themeBtn = document.getElementById('themeToggleBtn');
            if (themeBtn) themeBtn.textContent = next === 'dark' ? '☀️' : '🌙';
            renderPanel();
        });

        panel.querySelector('#settingsInstallBtn').addEventListener('click', async function () {
            if (window.btdTriggerInstall) {
                const shown = await window.btdTriggerInstall();
                if (!shown) {
                    alert('This browser doesn\'t support one-tap install. On iPhone/iPad: tap Share, then "Add to Home Screen". On desktop Chrome/Edge, look for the install icon in the address bar.');
                }
            }
        });
    }

    renderPanel();
    wrap.appendChild(toggleBtn);
    wrap.appendChild(panel);

    const hamburgerBtn = navBar.querySelector('.hamburger');
    if (hamburgerBtn) navBar.insertBefore(wrap, hamburgerBtn);
    else navBar.appendChild(wrap);

    toggleBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        renderPanel();
        panel.classList.toggle('show');
    });
    document.addEventListener('click', function (e) {
        if (!wrap.contains(e.target)) panel.classList.remove('show');
    });
});
