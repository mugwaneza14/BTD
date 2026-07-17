/* ============================================================
   BROTHERS TILL DEATH (BTD) - PRISTON AI WIDGET
   ------------------------------------------------------------
   - Adds a "Priston AI" icon in the navbar, placed between the
     dark-mode (theme) toggle and the language (globe) toggle.
   - Clicking it opens a floating chat panel where visitors can:
       * chat with an AI assistant (general help, club questions)
       * upload a photo and ask questions about it (vision)
       * ask for creative writing (song lyrics, movie scripts,
         story ideas) — text only, NOT real audio/video files
   - Talks to php/priston-ai.php, which safely calls the
     Anthropic API server-side (API key never touches the browser).
   - Conversation is kept in sessionStorage so it survives page
     navigation within the same browser tab/session, but resets
     when the visitor closes the tab.
   ============================================================ */

document.addEventListener('DOMContentLoaded', function () {

    const HISTORY_KEY = 'btd_priston_history';
    const ENDPOINT = 'php/priston-ai.php';

    /* ---------- 1. Build the nav icon, placed between theme + language icons ---------- */
    const navBar = document.querySelector('nav');
    if (!navBar || document.getElementById('pristonToggleBtn')) return;

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'lang-toggle-btn priston-toggle-btn';
    toggleBtn.id = 'pristonToggleBtn';
    toggleBtn.title = 'Priston AI';
    toggleBtn.setAttribute('aria-label', 'Open Priston AI');
    toggleBtn.innerHTML = '🤖';

    const langWrap = document.querySelector('.lang-switch-wrap');
    const hamburgerBtn = navBar.querySelector('.hamburger');
    if (langWrap) {
        navBar.insertBefore(toggleBtn, langWrap);
    } else if (hamburgerBtn) {
        navBar.insertBefore(toggleBtn, hamburgerBtn);
    } else {
        navBar.appendChild(toggleBtn);
    }

    /* ---------- 2. Build the chat panel ---------- */
    const panel = document.createElement('div');
    panel.className = 'priston-panel';
    panel.id = 'pristonPanel';
    panel.innerHTML =
        '<div class="priston-header">' +
            '<div class="priston-header-info">' +
                '<span class="priston-avatar">🤖</span>' +
                '<div><div class="priston-title">Priston AI</div><div class="priston-subtitle">BTD Assistant</div></div>' +
            '</div>' +
            '<div class="priston-header-actions">' +
                '<button type="button" id="pristonClearBtn" title="Tangira ibiganiro bishya">🗑️</button>' +
                '<button type="button" id="pristonCloseBtn" title="Funga">&times;</button>' +
            '</div>' +
        '</div>' +
        '<div class="priston-messages" id="pristonMessages"></div>' +
        '<div class="priston-typing" id="pristonTyping"><span></span><span></span><span></span></div>' +
        '<div class="priston-attach-preview" id="pristonAttachPreview">' +
            '<img id="pristonAttachImg">' +
            '<button type="button" id="pristonRemoveAttach" title="Kuraho ifoto">&times;</button>' +
        '</div>' +
        '<div class="priston-input-bar">' +
            '<button type="button" id="pristonAttachBtn" title="Ohereza ifoto">📷</button>' +
            '<input type="file" id="pristonFileInput" accept="image/*" hidden>' +
            '<input type="text" id="pristonTextInput" placeholder="Andika ubutumwa...">' +
            '<button type="button" id="pristonSendBtn" title="Ohereza">➤</button>' +
        '</div>';

    document.body.appendChild(panel);

    const messagesBox   = panel.querySelector('#pristonMessages');
    const typingEl      = panel.querySelector('#pristonTyping');
    const textInput      = panel.querySelector('#pristonTextInput');
    const sendBtn        = panel.querySelector('#pristonSendBtn');
    const attachBtn       = panel.querySelector('#pristonAttachBtn');
    const fileInput      = panel.querySelector('#pristonFileInput');
    const attachPreview  = panel.querySelector('#pristonAttachPreview');
    const attachImg      = panel.querySelector('#pristonAttachImg');
    const removeAttach   = panel.querySelector('#pristonRemoveAttach');
    const closeBtn       = panel.querySelector('#pristonCloseBtn');
    const clearBtn       = panel.querySelector('#pristonClearBtn');

    let pendingImage = null; // { mediaType, base64 }
    let history = [];        // conversation sent to the API (text-only representation kept locally)
    let sending = false;

    /* ---------- 3. Persisted history (per browser tab/session) ---------- */
    function loadHistory() {
        try {
            const raw = sessionStorage.getItem(HISTORY_KEY);
            history = raw ? JSON.parse(raw) : [];
        } catch (e) {
            history = [];
        }
    }
    function saveHistory() {
        try {
            sessionStorage.setItem(HISTORY_KEY, JSON.stringify(history));
        } catch (e) { /* storage full or unavailable — ignore */ }
    }

    function renderMessage(role, displayText, imageDataUrl) {
        const row = document.createElement('div');
        row.className = 'priston-msg ' + (role === 'user' ? 'mine' : 'theirs');
        let html = '';
        if (imageDataUrl) {
            html += '<img class="priston-msg-img" src="' + imageDataUrl + '" alt="Uploaded photo">';
        }
        if (displayText) {
            html += '<div class="priston-bubble">' + escapeHtml(displayText).replace(/\n/g, '<br>') + '</div>';
        }
        row.innerHTML = html;
        messagesBox.appendChild(row);
        messagesBox.scrollTop = messagesBox.scrollHeight;
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function renderAllFromHistory() {
        messagesBox.innerHTML = '';
        if (history.length === 0) {
            renderGreeting();
            return;
        }
        history.forEach(function (turn) {
            if (turn.role === 'user') {
                let img = null;
                if (Array.isArray(turn.content)) {
                    const imgBlock = turn.content.find(function (b) { return b.type === 'image'; });
                    const textBlock = turn.content.find(function (b) { return b.type === 'text'; });
                    if (imgBlock) img = 'data:' + imgBlock.source.media_type + ';base64,' + imgBlock.source.data;
                    renderMessage('user', textBlock ? textBlock.text : '', img);
                } else {
                    renderMessage('user', turn.content);
                }
            } else {
                renderMessage('assistant', turn.content);
            }
        });
    }

    function renderGreeting() {
        renderMessage('assistant',
            'Muraho! Ndi Priston AI, umufasha wa Brothers Till Death 🤖⚽\n\n' +
            'Nshobora kugufasha ku bibazo bisanzwe, gusesengura amafoto wohereje, cyangwa kwandika ibitekerezo by\'ubuhanzi (nk\'amagambo y\'indirimbo cyangwa script ya filime). ' +
            'Menya ko ntashobora gukora audio cyangwa video file nyayo — mfasha gusa mu nyandiko.\n\nUbaza iki uyu munsi?'
        );
    }

    /* ---------- 4. Open / close ---------- */
    toggleBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        const willShow = !panel.classList.contains('show');
        panel.classList.toggle('show');
        if (willShow) {
            loadHistory();
            renderAllFromHistory();
            setTimeout(function () { textInput.focus(); }, 150);
        }
    });
    closeBtn.addEventListener('click', function () { panel.classList.remove('show'); });
    document.addEventListener('click', function (e) {
        if (panel.classList.contains('show') && !panel.contains(e.target) && e.target !== toggleBtn) {
            panel.classList.remove('show');
        }
    });
    panel.addEventListener('click', function (e) { e.stopPropagation(); });

    clearBtn.addEventListener('click', function () {
        history = [];
        saveHistory();
        pendingImage = null;
        attachPreview.classList.remove('show');
        renderAllFromHistory();
    });

    /* ---------- 5. Image attach ---------- */
    attachBtn.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
        const file = fileInput.files[0];
        if (!file) return;
        if (file.size > 4.5 * 1024 * 1024) {
            alert('Ifoto ni nini cyane (max 4.5MB). Hitamo indi.');
            fileInput.value = '';
            return;
        }
        const reader = new FileReader();
        reader.onload = function () {
            const dataUrl = reader.result; // data:image/xxx;base64,....
            const base64 = dataUrl.split(',')[1];
            pendingImage = { mediaType: file.type || 'image/jpeg', base64: base64, dataUrl: dataUrl };
            attachImg.src = dataUrl;
            attachPreview.classList.add('show');
        };
        reader.readAsDataURL(file);
        fileInput.value = '';
    });
    removeAttach.addEventListener('click', function () {
        pendingImage = null;
        attachPreview.classList.remove('show');
    });

    /* ---------- 6. Sending messages ---------- */
    function buildUserContent(text) {
        if (pendingImage) {
            const content = [
                { type: 'image', source: { type: 'base64', media_type: pendingImage.mediaType, data: pendingImage.base64 } }
            ];
            if (text) content.push({ type: 'text', text: text });
            return content;
        }
        return text;
    }

    async function sendMessage() {
        if (sending) return;
        const text = textInput.value.trim();
        if (!text && !pendingImage) return;

        const imgPreviewForDisplay = pendingImage ? pendingImage.dataUrl : null;
        renderMessage('user', text, imgPreviewForDisplay);

        const userContent = buildUserContent(text);
        history.push({ role: 'user', content: userContent });
        saveHistory();

        textInput.value = '';
        pendingImage = null;
        attachPreview.classList.remove('show');

        sending = true;
        sendBtn.disabled = true;
        typingEl.classList.add('show');
        messagesBox.scrollTop = messagesBox.scrollHeight;

        try {
            const res = await fetch(ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: history })
            });
            const data = await res.json();

            typingEl.classList.remove('show');

            if (!res.ok || data.error) {
                const msg = data && data.message ? data.message :
                    'Priston AI ntibashije gusubiza ubu. Reba niba API key yashyizwe muri php/priston-config.php, cyangwa niba ufite internet.';
                renderMessage('assistant', '⚠️ ' + msg);
                return;
            }

            const reply = data.reply || '...';
            history.push({ role: 'assistant', content: reply });
            saveHistory();
            renderMessage('assistant', reply);

        } catch (err) {
            typingEl.classList.remove('show');
            renderMessage('assistant', '⚠️ Habaye ikibazo cyo guhuza na seriveri. Reba ko urubuga rufunguwe binyuze kuri http://localhost/... (XAMPP), atari file://.');
        } finally {
            sending = false;
            sendBtn.disabled = false;
        }
    }

    sendBtn.addEventListener('click', sendMessage);
    textInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') sendMessage();
    });

    /* ---------- 7. Initial render (history persists across page navigation) ---------- */
    loadHistory();
});
