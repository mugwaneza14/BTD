/* ============================================
   BROTHERS TILL DEATH (BTD) - SHARED JAVASCRIPT
   ============================================ */

document.addEventListener('DOMContentLoaded', function () {

    /* ---------- 1. HAMBURGER MOBILE MENU ---------- */
    const hamburger = document.querySelector('.hamburger');
    const navLinks = document.querySelector('.nav-links');

    if (hamburger && navLinks) {
        hamburger.addEventListener('click', function () {
            hamburger.classList.toggle('active');
            navLinks.classList.toggle('open');
        });

        // Close menu when a link is clicked (mobile)
        navLinks.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('active');
                navLinks.classList.remove('open');
            });
        });
    }

    /* ---------- 2. HIGHLIGHT ACTIVE NAV LINK ---------- */
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-links a').forEach(link => {
        const href = link.getAttribute('href');
        if (href === currentPage) {
            link.classList.add('active');
        }
    });

    /* ---------- 3. SCROLL REVEAL ANIMATIONS ---------- */
    const revealEls = document.querySelectorAll('.reveal');
    if (revealEls.length) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15 });

        revealEls.forEach(el => observer.observe(el));
    }

    /* ---------- 4. BACK TO TOP BUTTON ---------- */
    const backToTop = document.querySelector('.back-to-top');
    if (backToTop) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 300) {
                backToTop.classList.add('show');
            } else {
                backToTop.classList.remove('show');
            }
        });
        backToTop.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    /* ---------- 5. TOAST NOTIFICATION HELPER ---------- */
    window.showToast = function (message, duration = 3000) {
        let toast = document.querySelector('.toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.className = 'toast';
            document.body.appendChild(toast);
        }
        toast.textContent = message;
        toast.classList.add('show');
        clearTimeout(toast._timeout);
        toast._timeout = setTimeout(() => {
            toast.classList.remove('show');
        }, duration);
    };

    /* ---------- 6. GALLERY LIGHTBOX (event delegation so CMS-added photos work too) ---------- */
    const galleryGrid = document.querySelector('.member');
    if (galleryGrid) {
        const overlay = document.createElement('div');
        overlay.className = 'lightbox-overlay';
        overlay.innerHTML = `
            <button class="lightbox-close" aria-label="Close">&times;</button>
            <img src="" alt="">
            <video controls style="display:none"></video>
            <div class="lightbox-caption"></div>
        `;
        document.body.appendChild(overlay);

        const overlayImg = overlay.querySelector('img');
        const overlayVideo = overlay.querySelector('video');
        const overlayCaption = overlay.querySelector('.lightbox-caption');
        const closeBtn = overlay.querySelector('.lightbox-close');

        galleryGrid.addEventListener('click', (e) => {
            const card = e.target.closest('.card[data-lightbox]');
            if (!card) return;
            const video = card.querySelector('video');
            const img = card.querySelector('img');
            const title = card.querySelector('h2');
            if (video) {
                overlayVideo.src = video.currentSrc || video.src;
                overlayVideo.style.display = 'block';
                overlayImg.style.display = 'none';
            } else if (img) {
                overlayImg.src = img.src;
                overlayImg.alt = img.alt;
                overlayImg.style.display = 'block';
                overlayVideo.style.display = 'none';
                overlayVideo.pause();
                overlayVideo.removeAttribute('src');
            }
            overlayCaption.textContent = title ? title.textContent : '';
            overlay.classList.add('show');
        });

        function closeLightbox() {
            overlay.classList.remove('show');
            overlayVideo.pause();
        }
        closeBtn.addEventListener('click', closeLightbox);
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeLightbox();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeLightbox();
        });
    }

    /* ---------- 7. QUICK-SELECT NAVIGATION (index page) ---------- */
    const quickSelect = document.querySelector('.quick-select select');
    if (quickSelect) {
        const routes = {
            'gallery': 'gallery.html',
            'chat': 'chat.html',
            'join now': 'registration.html'
        };
        quickSelect.addEventListener('change', function () {
            const target = routes[this.value];
            if (target) window.location.href = target;
        });
    }

    /* ---------- 8. FORM HELPERS (reused by auth.js on registration/login) ---------- */
    window.showFieldError = function (input, message) {
        input.classList.add('error');
        const msg = input.parentElement.querySelector('.error-msg');
        if (msg) {
            msg.textContent = message;
            msg.style.display = 'block';
        }
    };

    window.clearFieldError = function (input) {
        input.classList.remove('error');
        const msg = input.parentElement.querySelector('.error-msg');
        if (msg) msg.style.display = 'none';
    };

    /* ---------- 9. CURRENT YEAR IN FOOTER ---------- */
    const yearSpan = document.querySelector('#currentYear');
    if (yearSpan) {
        yearSpan.textContent = new Date().getFullYear();
    }

    /* ---------- 10. LOGIN STATE + ADMIN CMS LINK IN NAV ---------- */
    function getCurrentUser() {
        try { return JSON.parse(localStorage.getItem('btd_current_user')); } catch (e) { return null; }
    }

    const navLinksList = document.querySelector('.nav-links');
    const currentUser = getCurrentUser();

    if (navLinksList) {
        // Admin-only CMS link (only added to the DOM for logged-in admins)
        if (currentUser && currentUser.isAdmin) {
            const cmsLi = document.createElement('li');
            const cmsLink = document.createElement('a');
            cmsLink.href = 'cms.html';
            cmsLink.textContent = '⚙️ CMS';
            cmsLi.appendChild(cmsLink);
            navLinksList.appendChild(cmsLi);
        }

        // Turn "Login" into "Logout" once someone is signed in
        if (currentUser) {
            const loginLink = Array.from(navLinksList.querySelectorAll('a')).find(a => a.getAttribute('href') === 'login.html');
            if (loginLink) {
                loginLink.textContent = '⏻ Logout (' + currentUser.name + ')';
                loginLink.setAttribute('href', '#');
                loginLink.addEventListener('click', (e) => {
                    e.preventDefault();
                    localStorage.removeItem('btd_current_user');
                    fetch('php/logout.php').catch(() => {});
                    window.location.href = 'index.html';
                });
            }
        }
    }

    /* ---------- 11. HOME PAGE: CLUB ANNOUNCEMENTS (posted from CMS) ---------- */
    window.renderHomeAnnouncements = function () {
        const announcementsBox = document.querySelector('#homeAnnouncements');
        if (!announcementsBox) return;
        let news = [];
        try { news = JSON.parse(localStorage.getItem('btd_home_news_v1')) || []; } catch (e) {}
        if (news.length) {
            announcementsBox.innerHTML = news.map(n => `
                <div class="notice reveal">
                    ${n.title ? `<h3 style="margin-bottom:6px">${n.title}</h3>` : ''}
                    <div>${n.body || ''}</div>
                    <small style="opacity:.65">${new Date(n.created).toLocaleDateString()}</small>
                </div>
            `).join('');
        } else {
            announcementsBox.innerHTML = '<p class="muted">No news yet — check back soon!</p>';
        }
    };
    window.renderHomeAnnouncements();

    /* ---------- 11b. HOME PAGE: MEMBERS SHOWCASE (managed from CMS) ---------- */
    window.renderHomeMembers = function () {
        const grid = document.querySelector('#homeMembersGrid');
        if (!grid) return;
        let members = [];
        try { members = JSON.parse(localStorage.getItem('btd_showcase_members_v1')) || []; } catch (e) {}
        if (members.length) {
            grid.innerHTML = members.map(m => `
                <div class="member-card reveal">
                    <img class="member-photo" src="${m.photo || 'https://ui-avatars.com/api/?background=1f4e79&color=fff&bold=true&name=' + encodeURIComponent(m.name || 'Member')}" alt="${(m.name || 'Member').replace(/"/g, '&quot;')}">
                    <div class="member-info">
                        <div class="member-name">${m.name || 'Member'}</div>
                        <div class="member-role">${m.role || 'BTD Member'}</div>
                    </div>
                </div>
            `).join('');
            grid.querySelectorAll('.reveal').forEach(el => {
                const observer = new IntersectionObserver((entries) => {
                    entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); } });
                }, { threshold: 0.15 });
                observer.observe(el);
            });
        } else {
            grid.innerHTML = '<p class="muted">No members have been added by the admin yet — check back soon!</p>';
        }
    };
    window.renderHomeMembers();

    /* ---------- 12. GALLERY PAGE: EXTRA PHOTOS/VIDEOS ADDED FROM CMS (+ category filter) ---------- */
    const cmsGalleryTarget = document.querySelector('.member');
    if (cmsGalleryTarget && document.body.contains(document.querySelector('.his'))) {
        let photos = [];
        try { photos = JSON.parse(localStorage.getItem('btd_gallery_v2')) || []; } catch (e) {}

        const CAT_LABELS = { training: '🏃 Training', matches: '⚽ Matches', brotherhood: '🫂 Brotherhood', events: '🎉 Events' };

        function buildCard(p) {
            const isVideo = p.type === 'video';
            const card = document.createElement('div');
            card.className = 'card reveal';
            card.setAttribute('data-lightbox', '');
            card.setAttribute('data-category', p.category || 'brotherhood');
            card.innerHTML = `
                <div class="img-wrap">
                    ${isVideo
                        ? `<video class="gallery-video-thumb" src="${p.data}" muted></video><div class="video-play-badge">▶</div>`
                        : `<img src="${p.data}" alt="${(p.caption || "Club photo").replace(/"/g, '&quot;')}">`}
                    <div class="img-overlay"><span>${isVideo ? 'Reba Video' : 'View Photo'}</span></div>
                </div>
                <div class="card-body">
                    <h2>${p.caption || (isVideo ? "Club video" : "Club photo")}</h2>
                    <p>${CAT_LABELS[p.category] || CAT_LABELS.brotherhood} &middot; added by admin.</p>
                </div>
            `;
            return card;
        }

        photos.forEach(p => {
            const card = buildCard(p);
            cmsGalleryTarget.appendChild(card);
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
                });
            }, { threshold: 0.15 });
            observer.observe(card);
        });

        // Category filter bar (always shown, filters both built-in and CMS items)
        {
            const filterBar = document.createElement('div');
            filterBar.className = 'gallery-filter-bar';
            const cats = ['all', ...Object.keys(CAT_LABELS)];
            filterBar.innerHTML = cats.map(c => `<button class="gallery-filter-btn${c === 'all' ? ' active' : ''}" data-filter="${c}">${c === 'all' ? '🔎 All' : CAT_LABELS[c]}</button>`).join('');
            cmsGalleryTarget.parentNode.insertBefore(filterBar, cmsGalleryTarget);

            filterBar.addEventListener('click', (e) => {
                const btn = e.target.closest('.gallery-filter-btn');
                if (!btn) return;
                filterBar.querySelectorAll('.gallery-filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const filter = btn.dataset.filter;
                cmsGalleryTarget.querySelectorAll('.card[data-category]').forEach(card => {
                    card.style.display = (filter === 'all' || card.dataset.category === filter) ? '' : 'none';
                });
            });
        }
    }

    /* ---------- 13. DARK MODE TOGGLE ---------- */
    (function setupThemeToggle() {
        const navBar = document.querySelector('nav');
        if (!navBar) return;

        const btn = document.createElement('button');
        btn.className = 'theme-toggle-btn';
        btn.id = 'themeToggleBtn';
        btn.title = 'Hindura hagati ya Dark/Light mode';

        function applyIcon() {
            const theme = document.documentElement.getAttribute('data-theme') || 'light';
            btn.textContent = theme === 'dark' ? '☀️' : '🌙';
        }
        applyIcon();

        btn.addEventListener('click', () => {
            const current = document.documentElement.getAttribute('data-theme') || 'light';
            const next = current === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', next);
            localStorage.setItem('btd_theme', next);
            applyIcon();
        });

        const hamburgerBtn = navBar.querySelector('.hamburger');
        if (hamburgerBtn) navBar.insertBefore(btn, hamburgerBtn);
        else navBar.appendChild(btn);
    })();

    /* ---------- 14. WEBSITE TRANSLATION ----------
       Moved to its own file: js/translate.js
       (custom globe-icon dropdown with 55+ languages,
       Kinyarwanda/English/French/Swahili prioritized,
       powered by the Google Translate engine behind the scenes,
       persists across every page of the site). */

    /* ---------- 15. LIVE SYNC: CMS updates -> Home announcements without reloading ---------- */
    window.addEventListener('storage', (e) => {
        if (e.key === 'btd_home_news_v1' && window.renderHomeAnnouncements) {
            window.renderHomeAnnouncements();
        }
        if (e.key === 'btd_showcase_members_v1' && window.renderHomeMembers) {
            window.renderHomeMembers();
        }
        if (e.key === 'btd_gallery_v2' && window.location.pathname.endsWith('gallery.html')) {
            window.location.reload();
        }
    });

});
