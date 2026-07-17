/* ============================================
   BROTHERS TILL DEATH (BTD) - ADMIN CMS DASHBOARD
   ============================================ */

const NEWS_KEY = 'btd_home_news_v1';
const GALLERY_KEY = 'btd_gallery_v2';
const SHOWCASE_KEY = 'btd_showcase_members_v1';
const DEMO_USERS_KEY = 'btd_users_v2';

let activeConvKeyForCms = null;

/* ---------------- ADMIN GUARD ---------------- */
document.addEventListener('DOMContentLoaded', () => {
    let user = null;
    try { user = JSON.parse(localStorage.getItem('btd_current_user')); } catch (e) {}

    if (!user) {
        document.getElementById('cmsGuardText').textContent = 'You are not logged in. Please log in as admin first.';
        document.getElementById('cmsGuardMessage').style.display = 'block';
        return;
    }
    if (!user.isAdmin) {
        document.getElementById('cmsGuardText').textContent = 'Your account (' + user.name + ') is not an admin. This page is admin-only.';
        document.getElementById('cmsGuardMessage').style.display = 'block';
        return;
    }

    document.getElementById('cmsDashboard').style.display = 'block';
    cmsRefreshAll();

    // If this file was opened directly (double-click) instead of through a
    // local server, some browsers (Chrome especially) isolate localStorage
    // per file, so index.html won't see what CMS just saved. Warn about it.
    if (window.location.protocol === 'file:') {
        const warn = document.createElement('div');
        warn.className = 'cms-card';
        warn.style.borderLeft = '4px solid #e0a10a';
        warn.style.background = '#fff8e6';
        warn.innerHTML = `⚠️ <b>Note:</b> you opened this page as a file (file://) instead of through a server.
            In this mode, some browsers (like Chrome) do not share localStorage between
            <code>cms.html</code> and <code>index.html</code>, so anything you post here may not show up
            on Home. For this to work <b>100% reliably</b>, run a small local server such as
            <code>python -m http.server</code> (from the terminal, inside the project folder) or XAMPP,
            then open the site through <code>http://localhost/...</code> instead of double-clicking the file.`;
        document.getElementById('cmsDashboard').prepend(warn);
    }
});

function escapeHtml(s) {
    if (!s) return '';
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ---------------- TABS ---------------- */
function showCmsTab(tabId) {
    document.querySelectorAll('.cms-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.cms-tab').forEach(b => b.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
    document.getElementById('ctab-' + tabId.replace('tab-', '')).classList.add('active');
    if (tabId === 'tab-gallery') loadGalleryGrid();
    if (tabId === 'tab-showcase') loadShowcaseGrid();
    if (tabId === 'tab-chat') cmsLoadConversations();
    if (tabId === 'tab-members') cmsLoadMembers();
}

function cmsRefreshAll() {
    loadNewsList();
    loadGalleryGrid();
    loadShowcaseGrid();
    cmsLoadConversations();
    cmsLoadMembers();
    if (window.showToast) showToast('Amakuru yose yavuguruwe!');
}

/* =========================================================
   TAB 1: NEWS / ANNOUNCEMENTS (renders on index.html)
   ========================================================= */
function cmsExecCmd(cmd) {
    document.getElementById('newsBodyEditor').focus();
    document.execCommand(cmd, false, null);
}

function cmsApplyColor(color) {
    document.getElementById('newsBodyEditor').focus();
    document.execCommand('foreColor', false, color);
}

function cmsInsertMedia(input, type) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        const editor = document.getElementById('newsBodyEditor');
        editor.focus();
        const el = type === 'image'
            ? `<img src="${reader.result}" style="max-width:100%;border-radius:6px;margin:6px 0">`
            : `<video src="${reader.result}" controls style="max-width:100%;border-radius:6px;margin:6px 0"></video>`;
        document.execCommand('insertHTML', false, el);
        input.value = '';
    };
    reader.readAsDataURL(file);
}

function getNews() {
    try { return JSON.parse(localStorage.getItem(NEWS_KEY)) || []; } catch (e) { return []; }
}
function saveNews(list) { localStorage.setItem(NEWS_KEY, JSON.stringify(list)); }

function cmsPostNews() {
    const title = document.getElementById('newsTitleInput').value.trim();
    const body = document.getElementById('newsBodyEditor').innerHTML.trim();

    if (!title && !body) {
        showToast('Please enter at least a title or a message.');
        return;
    }

    const news = getNews();
    news.unshift({ id: Date.now(), title, body, created: new Date().toISOString() });
    saveNews(news);

    document.getElementById('newsTitleInput').value = '';
    document.getElementById('newsBodyEditor').innerHTML = '';

    loadNewsList();
    showToast('✅ News posted to Home!');

    const confirmBox = document.createElement('div');
    confirmBox.className = 'cms-item-row';
    confirmBox.style.borderLeft = '4px solid var(--primary)';
    confirmBox.innerHTML = `✅ Successfully posted! <a href="index.html" target="_blank" style="color:var(--primary-dark);font-weight:700;text-decoration:underline;margin-left:6px">Open Home to view →</a>`;
    document.getElementById('newsListBox').prepend(confirmBox);
    setTimeout(() => confirmBox.remove(), 8000);
}

function cmsDeleteSingleNews(id) {
    if (!confirm('Delete this news item?')) return;
    saveNews(getNews().filter(n => n.id !== id));
    loadNewsList();
    showToast('News item deleted.');
}

function cmsDeleteAllNews() {
    if (!confirm('Delete ALL news on Home?')) return;
    localStorage.removeItem(NEWS_KEY);
    loadNewsList();
    showToast('All news deleted.');
}

function loadNewsList() {
    const box = document.getElementById('newsListBox');
    if (!box) return;
    const news = getNews();
    if (!news.length) {
        box.innerHTML = '<p class="muted">No news at the moment.</p>';
        return;
    }
    box.innerHTML = news.map(n => `
        <div class="cms-item-row">
            <div style="flex:1">
                ${n.title ? `<div style="font-weight:700;color:var(--primary-dark)">${escapeHtml(n.title)}</div>` : ''}
                <div style="font-size:13px;margin-top:4px">${n.body}</div>
                <div style="font-size:11px;color:var(--text-light);margin-top:6px">${new Date(n.created).toLocaleString()}</div>
            </div>
            <button class="cms-danger-btn" onclick="cmsDeleteSingleNews(${n.id})">🗑️</button>
        </div>
    `).join('');
}

/* =========================================================
   TAB 2: GALLERY (renders on gallery.html)
   ========================================================= */
function getGalleryPhotos() {
    try { return JSON.parse(localStorage.getItem(GALLERY_KEY)) || []; } catch (e) { return []; }
}
function saveGalleryPhotos(list) { localStorage.setItem(GALLERY_KEY, JSON.stringify(list)); }

function cmsAddGalleryPhoto() {
    const fileInput = document.getElementById('galleryPhotoInput');
    const caption = document.getElementById('galleryCaptionInput').value.trim();
    const category = document.getElementById('galleryCategoryInput').value;
    const file = fileInput.files[0];
    if (!file) { showToast('Please choose a photo or video first.'); return; }
    const isVideo = file.type.startsWith('video');

    const reader = new FileReader();
    reader.onload = () => {
        const photos = getGalleryPhotos();
        photos.unshift({ id: Date.now(), data: reader.result, caption, category, type: isVideo ? 'video' : 'image', created: new Date().toISOString() });
        saveGalleryPhotos(photos);
        fileInput.value = '';
        document.getElementById('galleryCaptionInput').value = '';
        loadGalleryGrid();
        showToast(isVideo ? '✅ Video added to Gallery!' : '✅ Photo added to Gallery!');
    };
    reader.readAsDataURL(file);
}

function cmsDeletePhoto(id) {
    if (!confirm('Delete this photo?')) return;
    saveGalleryPhotos(getGalleryPhotos().filter(p => p.id !== id));
    loadGalleryGrid();
    showToast('Photo deleted.');
}

function cmsDeleteAllGalleryPhotos() {
    if (!confirm('Delete ALL photos added by CMS?')) return;
    localStorage.removeItem(GALLERY_KEY);
    loadGalleryGrid();
    showToast('All photos deleted.');
}

function loadGalleryGrid() {
    const grid = document.getElementById('cmsGalleryGrid');
    const count = document.getElementById('cmsGalleryCount');
    if (!grid) return;
    const photos = getGalleryPhotos();
    count.textContent = photos.length + ' photo(s)/video(s) added via CMS';
    if (!photos.length) {
        grid.innerHTML = '<p class="muted">No photos/videos added via CMS yet (the default Gallery photos are not managed here).</p>';
        return;
    }
    grid.innerHTML = photos.map(p => `
        <div class="cms-photo-tile">
            <button class="cms-photo-del" onclick="cmsDeletePhoto(${p.id})" title="Siba">&times;</button>
            ${p.type === 'video'
                ? `<video src="${p.data}" style="width:100%;height:110px;object-fit:cover" muted></video>`
                : `<img src="${p.data}" alt="${escapeHtml(p.caption)}">`}
            <div class="cms-photo-caption">${p.type === 'video' ? '🎥 ' : ''}${escapeHtml(p.caption) || 'No caption'}</div>
        </div>
    `).join('');
}

/* =========================================================
   TAB 2b: SHOWCASE MEMBERS (renders on index.html — "Abavandimwe Bacu")
   ========================================================= */
function getShowcaseMembers() {
    try { return JSON.parse(localStorage.getItem(SHOWCASE_KEY)) || []; } catch (e) { return []; }
}
function saveShowcaseMembers(list) { localStorage.setItem(SHOWCASE_KEY, JSON.stringify(list)); }

function cmsAddShowcaseMember() {
    const fileInput = document.getElementById('showcasePhotoInput');
    const name = document.getElementById('showcaseNameInput').value.trim();
    const role = document.getElementById('showcaseRoleInput').value.trim();
    const file = fileInput.files[0];

    if (!name) { showToast('Please enter the member\'s name.'); return; }

    function finish(photoData) {
        const members = getShowcaseMembers();
        members.unshift({ id: Date.now(), name, role, photo: photoData || '', created: new Date().toISOString() });
        saveShowcaseMembers(members);
        fileInput.value = '';
        document.getElementById('showcaseNameInput').value = '';
        document.getElementById('showcaseRoleInput').value = '';
        loadShowcaseGrid();
        showToast('✅ Member added to Home!');
    }

    if (file) {
        const reader = new FileReader();
        reader.onload = () => finish(reader.result);
        reader.readAsDataURL(file);
    } else {
        finish(null);
    }
}

function cmsDeleteShowcaseMember(id) {
    if (!confirm('Remove this member from Home?')) return;
    saveShowcaseMembers(getShowcaseMembers().filter(m => m.id !== id));
    loadShowcaseGrid();
    showToast('Member removed.');
}

function cmsDeleteAllShowcaseMembers() {
    if (!confirm('Remove ALL members shown on Home?')) return;
    localStorage.removeItem(SHOWCASE_KEY);
    loadShowcaseGrid();
    showToast('All members removed.');
}

function loadShowcaseGrid() {
    const grid = document.getElementById('cmsShowcaseGrid');
    const count = document.getElementById('cmsShowcaseCount');
    if (!grid) return;
    const members = getShowcaseMembers();
    count.textContent = members.length + ' member(s) shown on Home';
    if (!members.length) {
        grid.innerHTML = '<p class="muted">No members have been added to Home yet.</p>';
        return;
    }
    grid.innerHTML = members.map(m => `
        <div class="cms-photo-tile">
            <button class="cms-photo-del" onclick="cmsDeleteShowcaseMember(${m.id})" title="Siba">&times;</button>
            <img src="${m.photo || 'https://ui-avatars.com/api/?background=1f4e79&color=fff&bold=true&name=' + encodeURIComponent(m.name)}" alt="${escapeHtml(m.name)}">
            <div class="cms-photo-caption">${escapeHtml(m.name)}${m.role ? ' — ' + escapeHtml(m.role) : ''}</div>
        </div>
    `).join('');
}

/* =========================================================
   TAB 3: CHAT (moderation)
   NOTE: chat.js stores everything in the browser's own
   localStorage (no server sync). This tab can only see chat
   data that exists in THIS browser — useful for testing, but
   to moderate chat from every device you'd need to wire
   chat_send.php/chat_fetch.php as a real shared backend.
   ========================================================= */
function findAllConversationKeys() {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('btd_conv_')) keys.push(k);
    }
    return keys;
}

function cmsLoadConversations() {
    const box = document.getElementById('cmsConvList');
    if (!box) return;
    const keys = findAllConversationKeys();
    if (!keys.length) {
        box.innerHTML = '<p class="muted">No conversations found in this browser yet.</p>';
        return;
    }
    box.innerHTML = keys.map(k => {
        let msgs = [];
        try { msgs = JSON.parse(localStorage.getItem(k)) || []; } catch (e) {}
        const label = k === 'btd_conv_team' ? '⚽ Team Chat (group)' : '💬 ' + k.replace('btd_conv_dm_', 'DM: ').replace('btd_conv_', '');
        return `
            <div class="cms-conv-item" onclick="cmsViewConversation('${k}')">
                <span>${label}</span>
                <span class="muted">${msgs.length} message(s)</span>
            </div>
        `;
    }).join('');
}

function cmsViewConversation(key) {
    activeConvKeyForCms = key;
    let msgs = [];
    try { msgs = JSON.parse(localStorage.getItem(key)) || []; } catch (e) {}

    document.getElementById('cmsConvMessagesCard').style.display = 'block';
    document.getElementById('cmsConvMessagesTitle').textContent = 'Messages — ' + key.replace('btd_conv_', '');

    const list = document.getElementById('cmsConvMessagesList');
    if (!msgs.length) {
        list.innerHTML = '<p class="muted">No messages in this conversation.</p>';
        return;
    }
    list.innerHTML = msgs.map(m => `
        <div class="cms-msg-row">
            <div>
                <b>${escapeHtml(m.senderName || (m.mine ? 'You' : 'Someone'))}:</b>
                ${m.text ? escapeHtml(m.text) : (m.mediaType === 'image' ? '📷 Photo' : m.mediaType === 'video' ? '🎥 Video' : '')}
                <div class="cms-msg-meta">${new Date(m.time).toLocaleString()}</div>
            </div>
            <button class="cms-danger-btn" style="padding:4px 10px;font-size:11px" onclick="cmsDeleteSingleMessage('${m.id}')">🗑️</button>
        </div>
    `).join('');
}

function cmsDeleteSingleMessage(msgId) {
    if (!activeConvKeyForCms) return;
    let msgs = [];
    try { msgs = JSON.parse(localStorage.getItem(activeConvKeyForCms)) || []; } catch (e) {}
    msgs = msgs.filter(m => String(m.id) !== String(msgId));
    localStorage.setItem(activeConvKeyForCms, JSON.stringify(msgs));
    cmsViewConversation(activeConvKeyForCms);
    cmsLoadConversations();
    showToast('Message deleted.');
}

function cmsDeleteWholeConversation() {
    if (!activeConvKeyForCms) return;
    if (!confirm('Delete the whole conversation? These messages cannot be recovered.')) return;
    localStorage.removeItem(activeConvKeyForCms);
    document.getElementById('cmsConvMessagesCard').style.display = 'none';
    activeConvKeyForCms = null;
    cmsLoadConversations();
    showToast('Conversation deleted.');
}

/* =========================================================
   TAB 4: MEMBERS (registered users)
   Tries the real PHP backend first (php/admin_users.php);
   falls back to the local demo-mode user list if offline.
   ========================================================= */
function getDemoUsers() {
    try { return JSON.parse(localStorage.getItem(DEMO_USERS_KEY)) || []; } catch (e) { return []; }
}
function saveDemoUsers(list) { localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(list)); }

async function cmsLoadMembers() {
    const tbody = document.getElementById('cmsMembersTableBody');
    const count = document.getElementById('cmsMembersCount');
    if (!tbody) return;

    let users = [];
    let source = 'demo';

    try {
        const res = await fetch('php/admin_users.php?action=list');
        const data = await res.json();
        if (data.ok) {
            users = data.users.map(u => ({
                id: u.id, fullname: u.fullname, email: u.email, phone: u.phone,
                isAdmin: !!Number(u.is_admin), isVerified: !!Number(u.is_verified)
            }));
            source = 'php';
        }
    } catch (e) { /* backend offline — fall back below */ }

    if (source === 'demo') {
        users = getDemoUsers().map(u => ({ id: u.id, fullname: u.fullname, email: u.email, phone: u.phone, isAdmin: !!u.isAdmin, isVerified: !!u.isVerified }));
    }

    count.textContent = users.length + ' member(s)' + (source === 'demo' ? ' (demo mode — local storage only)' : '');

    if (!users.length) {
        tbody.innerHTML = `<tr><td colspan="5" class="muted">No members found.</td></tr>`;
        return;
    }

    tbody.innerHTML = users.map(u => `
        <tr>
            <td>${escapeHtml(u.fullname)} ${u.isAdmin ? '<span class="cms-badge admin">ADMIN</span>' : ''}</td>
            <td>${escapeHtml(u.email)}</td>
            <td>${escapeHtml(u.phone || '—')}</td>
            <td>${u.isVerified ? '<span class="cms-badge verified">Verified</span>' : '<span class="cms-badge unverified">Not verified</span>'}</td>
            <td>${u.isAdmin ? '' : `<button class="cms-danger-btn" style="padding:5px 10px;font-size:11px" onclick="cmsDeleteMember('${u.id}','${source}')">🗑️ Delete</button>`}</td>
        </tr>
    `).join('');
}

async function cmsDeleteMember(id, source) {
    if (!confirm('Remove this member?')) return;

    if (source === 'php') {
        try {
            const res = await fetch('php/admin_users.php?action=delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id })
            });
            const data = await res.json();
            if (!data.ok) { showToast(data.message || 'Failed to delete.'); return; }
        } catch (e) {
            showToast('Backend unavailable.');
            return;
        }
    } else {
        saveDemoUsers(getDemoUsers().filter(u => String(u.id) !== String(id)));
    }

    cmsLoadMembers();
    showToast('Member removed.');
}
