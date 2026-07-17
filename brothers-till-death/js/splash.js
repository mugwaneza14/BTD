/* ============================================================
   BROTHERS TILL DEATH (BTD) - SPLASH / INTRO SCREEN
   ------------------------------------------------------------
   Shows the club logo, the name "The Brothers Till Death" and a
   loading spinner for a few seconds every time the site or the
   installed app is opened, before the page content is revealed.
   ============================================================ */

(function () {
    // Insert the splash markup as the very first thing in <body>,
    // before anything else can be seen.
    document.write(
        '<div id="btdSplash" class="btd-splash">' +
        '  <img src="images/logo.jpeg" alt="Brothers Till Death logo" class="btd-splash-logo">' +
        '  <h1 class="btd-splash-title">The Brothers Till Death</h1>' +
        '  <div class="btd-splash-loader"><span></span><span></span><span></span><span></span><span></span></div>' +
        '</div>'
    );

    document.addEventListener('DOMContentLoaded', function () {
        const splash = document.getElementById('btdSplash');
        if (!splash) return;

        // Show for at least 3s (first ever visit shows the full ~4.5s so the
        // brand has time to register); never less than 3s, never more than 5s.
        const seenBefore = sessionStorage.getItem('btd_splash_seen');
        const duration = seenBefore ? 3000 : 4500;

        setTimeout(function () {
            splash.classList.add('btd-splash-hide');
            sessionStorage.setItem('btd_splash_seen', '1');
            setTimeout(function () {
                splash.remove();
            }, 500);
        }, duration);
    });
})();
