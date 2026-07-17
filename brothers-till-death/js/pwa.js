/* ============================================================
   BROTHERS TILL DEATH (BTD) - PWA INSTALL HANDLING
   ------------------------------------------------------------
   - Registers the service worker (offline / data-saver caching).
   - Listens for the browser's "beforeinstallprompt" event and
     shows a floating "Install App" button when the site can be
     installed (Chrome/Edge on desktop, Chrome on Android).
   - iPhone/iPad Safari does not support that event at all — for
     those we show a small one-time tip explaining the manual
     "Share → Add to Home Screen" steps.
   ============================================================ */

(function () {

    /* ---------- 1. Register the service worker ---------- */
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
            navigator.serviceWorker.register('service-worker.js').catch(function () {
                // Fails silently if opened as file:// — a server is required for service workers.
            });
        });
    }

    /* ---------- 2. Capture the install prompt ---------- */
    let deferredPrompt = null;
    const INSTALL_DISMISS_KEY = 'btd_install_dismissed';

    function buildInstallButton() {
        if (document.getElementById('btdInstallBtn')) return document.getElementById('btdInstallBtn');
        const btn = document.createElement('button');
        btn.id = 'btdInstallBtn';
        btn.className = 'btd-install-btn';
        btn.innerHTML = '⬇️ Install App';
        btn.style.display = 'none';
        document.body.appendChild(btn);
        return btn;
    }

    window.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        deferredPrompt = e;
        if (localStorage.getItem(INSTALL_DISMISS_KEY) === '1') return;
        const btn = buildInstallButton();
        btn.style.display = 'flex';
        btn.onclick = async function () {
            btn.style.display = 'none';
            if (!deferredPrompt) return;
            deferredPrompt.prompt();
            await deferredPrompt.userChoice;
            deferredPrompt = null;
            localStorage.setItem(INSTALL_DISMISS_KEY, '1');
        };
    });

    window.addEventListener('appinstalled', function () {
        const btn = document.getElementById('btdInstallBtn');
        if (btn) btn.style.display = 'none';
        localStorage.setItem(INSTALL_DISMISS_KEY, '1');
        localStorage.setItem('btd_installed', '1');
    });

    /* ---------- 3. iOS Safari fallback tip (no beforeinstallprompt on iOS) ---------- */
    function isIos() {
        return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    }
    function isInStandaloneMode() {
        return ('standalone' in window.navigator) && window.navigator.standalone;
    }

    document.addEventListener('DOMContentLoaded', function () {
        if (isIos() && !isInStandaloneMode() && localStorage.getItem(INSTALL_DISMISS_KEY) !== '1') {
            const tip = document.createElement('div');
            tip.className = 'btd-ios-install-tip';
            tip.innerHTML =
                '📲 To install this app: tap <b>Share</b> ' +
                '<span style="font-size:16px">⬆️</span> then ' +
                '<b>“Add to Home Screen”</b>.' +
                '<button type="button" class="btd-ios-tip-close" aria-label="Close">&times;</button>';
            document.body.appendChild(tip);
            requestAnimationFrame(() => tip.classList.add('show'));
            tip.querySelector('.btd-ios-tip-close').addEventListener('click', function () {
                tip.classList.remove('show');
                localStorage.setItem(INSTALL_DISMISS_KEY, '1');
                setTimeout(() => tip.remove(), 300);
            });
        }
    });

    /* Exposed so the Settings panel can trigger installation manually too */
    window.btdTriggerInstall = async function () {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            await deferredPrompt.userChoice;
            deferredPrompt = null;
            return true;
        }
        return false;
    };

})();
