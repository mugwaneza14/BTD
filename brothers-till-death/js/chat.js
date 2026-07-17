/* ============================================
   BROTHERS TILL DEATH (BTD) - TEAM CHAT
   Works fully offline with localStorage (demo mode).
   If /php/chat_send.php + chat_fetch.php are deployed on a
   real server, it will also try to sync with them silently.
   ============================================ */

(function () {

    /* ---------- 0. Current user (set at login, or guest fallback) ---------- */
    function loadCurrentUser() {
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem('btd_current_user')); } catch (e) {}
        if (!saved) {
            saved = { name: 'Member', identifier: 'guest', avatar: '' };
        }
        if (!saved.id) {
            saved.id = 'me_' + (localStorage.getItem('btd_user_id') || (function () {
                const id = 'u' + Math.random().toString(36).slice(2, 9);
                localStorage.setItem('btd_user_id', id);
                return id;
            })());
        }
        if (!saved.avatar) {
            saved.avatar = avatarFor(saved.name);
        }
        return saved;
    }

    function avatarFor(name) {
        const clean = encodeURIComponent(name || 'Member');
        return `https://ui-avatars.com/api/?background=1f4e79&color=fff&bold=true&name=${clean}`;
    }

    let ME = loadCurrentUser();
    function saveMe() { localStorage.setItem('btd_current_user', JSON.stringify(ME)); }
    saveMe();

    /* ---------- 1. Demo teammates + team group ---------- */
    const TEAM_CONTACT = { id: 'team', name: 'Team Group Chat', avatar: avatarFor('BTD'), group: true, status: 'all members' };

    const CONTACTS = [
        { id: 'coach1', name: 'Coach Emmanuel', avatar: avatarFor('Coach Emmanuel'), status: 'Head Coach' },
        { id: 'p2', name: 'Eric N.', avatar: avatarFor('Eric N'), status: 'Midfielder' },
        { id: 'p3', name: 'Aline U.', avatar: avatarFor('Aline U'), status: 'Forward' },
        { id: 'p4', name: 'Divine K.', avatar: avatarFor('Divine K'), status: 'Goalkeeper' },
        { id: 'p5', name: 'Patrick I.', avatar: avatarFor('Patrick I'), status: 'Defender' }
    ];

    function allContacts() { return [TEAM_CONTACT, ...CONTACTS]; }
    function findContact(id) { return allContacts().find(c => c.id === id); }

    /* ---------- 2. Conversation storage (localStorage demo layer) ---------- */
    function convKey(id) { return 'btd_conv_' + id; }

    function loadConv(id) {
        try { return JSON.parse(localStorage.getItem(convKey(id))) || []; }
        catch (e) { return []; }
    }

    function saveConv(id, messages) {
        localStorage.setItem(convKey(id), JSON.stringify(messages));
    }

    function seedIfEmpty() {
        if (!localStorage.getItem(convKey('team'))) {
            saveConv('team', [
                msgObj(CONTACTS[0], "Hey team! Training is on Saturday at 4pm. 💪⚽", null, null),
                msgObj(CONTACTS[2], "Count me in, we'll be there! 🔥", null, null)
            ]);
        }
    }

    function msgObj(sender, text, mediaType, mediaData) {
        return {
            id: 'm' + Date.now() + Math.random().toString(36).slice(2, 6),
            senderId: sender ? sender.id : ME.id,
            senderName: sender ? sender.name : ME.name,
            senderAvatar: sender ? sender.avatar : ME.avatar,
            mine: !sender,
            text: text || '',
            mediaType: mediaType || null,   // 'image' | 'video'
            mediaData: mediaData || null,   // dataURL
            time: new Date().toISOString()
        };
    }

    seedIfEmpty();

    /* ---------- 3. State ---------- */
    let activeConvId = 'team';
    let pendingAttachment = null; // { type, dataUrl, fileName }

    /* ---------- 4. DOM refs ---------- */
    const chatList = document.getElementById('chatList');
    const chatMessages = document.getElementById('chatMessages');
    const activeChatName = document.getElementById('activeChatName');
    const activeChatStatus = document.getElementById('activeChatStatus');
    const activeAvatarImg = document.getElementById('activeAvatarImg');
    const myAvatarImg = document.getElementById('myAvatarImg');
    const myNameLabel = document.getElementById('myNameLabel');
    const typingIndicator = document.getElementById('typingIndicator');
    const chatTextInput = document.getElementById('chatTextInput');
    const sendBtn = document.getElementById('sendBtn');
    const chatSidebar = document.getElementById('chatSidebar');
    const chatBackBtn = document.getElementById('chatBackBtn');

    myAvatarImg.src = ME.avatar;
    myNameLabel.childNodes[0].textContent = ME.name + ' ';

    /* ---------- 5. Render sidebar list ---------- */
    function lastPreview(id) {
        const conv = loadConv(id);
        if (!conv.length) return { text: 'Start the conversation...', time: '' };
        const last = conv[conv.length - 1];
        let text = last.text;
        if (!text && last.mediaType === 'image') text = '📷 Photo';
        if (!text && last.mediaType === 'video') text = '🎥 Video';
        if (!text && last.mediaType === 'audio') text = '🎙️ Voice message';
        return { text: (last.mine ? 'You: ' : '') + text, time: formatTime(last.time) };
    }

    function formatTime(iso) {
        if (!iso) return '';
        const d = new Date(iso);
        return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    }

    function renderSidebar(filter) {
        chatList.innerHTML = '';
        allContacts()
            .filter(c => !filter || c.name.toLowerCase().includes(filter.toLowerCase()))
            .forEach(c => {
                const convId = c.group ? 'team' : dmId(c.id);
                const preview = lastPreview(convId);
                const item = document.createElement('div');
                item.className = 'chat-list-item' + (convId === activeConvId ? ' active' : '');
                item.innerHTML = `
                    <img class="chat-avatar" src="${c.avatar}" alt="${c.name}">
                    <div class="chat-list-info">
                        <div class="chat-list-top">
                            <span class="cname">${c.name}${c.group ? ' <span class="dm-only-badge">GROUP</span>' : ''}</span>
                            <span class="ctime">${preview.time}</span>
                        </div>
                        <div class="chat-list-preview">${preview.text}</div>
                    </div>
                `;
                item.addEventListener('click', () => openConversation(c.id, c.group));
                chatList.appendChild(item);
            });
    }

    function dmId(contactId) { return 'dm_' + contactId; }

    /* ---------- 6. Open a conversation ---------- */
    function openConversation(contactId, isGroup) {
        const contact = findContact(contactId);
        activeConvId = isGroup ? 'team' : dmId(contactId);
        activeChatName.textContent = contact.name;
        activeChatStatus.textContent = contact.status || '';
        activeAvatarImg.src = contact.avatar;
        renderSidebar(document.getElementById('chatSearchInput').value);
        renderMessages();
        chatSidebar.classList.add('hide-mobile');
    }

    /* ---------- 7. Render messages ---------- */
    function renderMessages() {
        const conv = loadConv(activeConvId);
        chatMessages.innerHTML = '';
        conv.forEach(m => {
            const row = document.createElement('div');
            row.className = 'msg-row ' + (m.mine ? 'mine' : 'theirs');

            let mediaHtml = '';
            if (m.mediaType === 'image' && m.mediaData) {
                mediaHtml = `<img class="msg-media" src="${m.mediaData}" alt="Photo sent">`;
            } else if (m.mediaType === 'video' && m.mediaData) {
                mediaHtml = `<video class="msg-media" src="${m.mediaData}" controls></video>`;
            } else if (m.mediaType === 'audio' && m.mediaData) {
                mediaHtml = `<audio class="msg-audio" src="${m.mediaData}" controls></audio>`;
            }

            row.innerHTML = `
                <div class="msg-bubble">
                    ${!m.mine ? `<div class="msg-sender" data-sender="${m.senderId}">${m.senderName}</div>` : ''}
                    ${mediaHtml}
                    ${m.text ? `<div>${escapeHtml(m.text)}</div>` : ''}
                    <div class="msg-time">${formatTime(m.time)}</div>
                </div>
            `;
            chatMessages.appendChild(row);
        });
        chatMessages.scrollTop = chatMessages.scrollHeight;

        // Clicking a sender's name in the group chat opens a private DM with them
        chatMessages.querySelectorAll('.msg-sender').forEach(el => {
            el.addEventListener('click', () => {
                const contact = findContact(el.dataset.sender);
                if (contact) openConversation(contact.id, false);
            });
        });
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    /* ---------- 8. Sending messages ---------- */
    function sendMessage() {
        const text = chatTextInput.value.trim();
        if (!text && !pendingAttachment) return;

        const conv = loadConv(activeConvId);
        const message = msgObj(null, text, pendingAttachment ? pendingAttachment.type : null, pendingAttachment ? pendingAttachment.dataUrl : null);
        conv.push(message);
        saveConv(activeConvId, conv);

        chatTextInput.value = '';
        clearAttachment();
        renderMessages();
        renderSidebar('');

        // Best-effort sync to a real PHP backend if one is deployed (silently ignored if offline)
        fetch('php/chat_send.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ conv_id: activeConvId, sender: ME, message })
        }).catch(() => {});

        // Small demo touch: simulate a teammate reply in the group chat
        if (activeConvId === 'team') simulateReply();
    }

    function simulateReply() {
        const replier = CONTACTS[Math.floor(Math.random() * CONTACTS.length)];
        typingIndicator.innerHTML = `<img class="chat-avatar xs" src="${replier.avatar}" style="vertical-align:middle;margin-right:6px"> ${replier.name} is typing...`;
        setTimeout(() => {
            typingIndicator.textContent = '';
            const replies = ["Sounds good! 👍", "Absolutely ⚽", "Got it, thanks!", "We'll all be there 🔥", "Nice one! 🙌"];
            const replyText = replies[Math.floor(Math.random() * replies.length)];
            const conv = loadConv('team');
            conv.push(msgObj(replier, replyText, null, null));
            saveConv('team', conv);
            if (activeConvId === 'team') { renderMessages(); renderSidebar(''); }
            notifyNewMessage(replier.name, replyText);
        }, 1400);
    }

    /* ---------- New-message notifications ----------
       Shows a system notification for incoming chat messages, via the
       service worker so it still appears if this tab isn't focused.
       Only fires if the visitor turned notifications on in Settings. */
    function notifyNewMessage(senderName, text) {
        if (!window.btdNotificationsEnabled || !window.btdNotificationsEnabled()) return;
        if (!document.hidden) return; // no need to notify about a chat the person is actively looking at
        if (!('serviceWorker' in navigator)) return;
        navigator.serviceWorker.ready.then((reg) => {
            reg.active && reg.active.postMessage({
                type: 'BTD_NEW_MESSAGE',
                title: senderName,
                body: text,
                url: 'chat.html'
            });
        }).catch(() => {});
    }

    sendBtn.addEventListener('click', sendMessage);
    chatTextInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') sendMessage();
    });

    // "typing" preview showing your own avatar while composing
    let typingTimeout;
    chatTextInput.addEventListener('input', () => {
        if (!chatTextInput.value) { typingIndicator.textContent = ''; return; }
        typingIndicator.innerHTML = `<img class="chat-avatar xs" src="${ME.avatar}" style="vertical-align:middle;margin-right:6px"> Typing...`;
        clearTimeout(typingTimeout);
        typingTimeout = setTimeout(() => { typingIndicator.textContent = ''; }, 1500);
    });

    /* ---------- 9. Attachments (photo / video) ---------- */
    const attachBtn = document.getElementById('attachBtn');
    const attachInput = document.getElementById('attachInput');
    const attachPreview = document.getElementById('attachPreview');
    const attachImgPreview = document.getElementById('attachImgPreview');
    const attachVideoPreview = document.getElementById('attachVideoPreview');
    const attachFileName = document.getElementById('attachFileName');
    const removeAttachBtn = document.getElementById('removeAttachBtn');

    attachBtn.addEventListener('click', () => attachInput.click());

    attachInput.addEventListener('change', () => {
        const file = attachInput.files[0];
        if (!file) return;
        const isVideo = file.type.startsWith('video');
        const reader = new FileReader();
        reader.onload = () => {
            pendingAttachment = { type: isVideo ? 'video' : 'image', dataUrl: reader.result, fileName: file.name };
            attachImgPreview.style.display = isVideo ? 'none' : 'block';
            attachVideoPreview.style.display = isVideo ? 'block' : 'none';
            if (isVideo) attachVideoPreview.src = reader.result; else attachImgPreview.src = reader.result;
            attachFileName.textContent = file.name;
            attachPreview.classList.add('show');
        };
        reader.readAsDataURL(file);
    });

    function clearAttachment() {
        pendingAttachment = null;
        attachInput.value = '';
        attachPreview.classList.remove('show');
    }
    removeAttachBtn.addEventListener('click', clearAttachment);

    /* ---------- 9b. VOICE MESSAGE RECORDING ---------- */
    const micBtn = document.getElementById('micBtn');
    const recordingIndicator = document.getElementById('recordingIndicator');
    const recordingTimer = document.getElementById('recordingTimer');
    const recCancelBtn = document.getElementById('recCancelBtn');
    const recSendBtn = document.getElementById('recSendBtn');

    let mediaRecorder = null;
    let audioChunks = [];
    let recordSeconds = 0;
    let recordInterval = null;
    let recordingCancelled = false;

    function formatRecTime(sec) {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return m + ':' + (s < 10 ? '0' : '') + s;
    }

    async function startRecording() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            showToast('This device/browser does not support voice recording.');
            return;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioChunks = [];
            recordingCancelled = false;
            mediaRecorder = new MediaRecorder(stream);
            mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunks.push(e.data); };
            mediaRecorder.onstop = () => {
                stream.getTracks().forEach(t => t.stop());
                clearInterval(recordInterval);
                recordingIndicator.classList.remove('show');
                micBtn.classList.remove('recording');
                if (recordingCancelled || audioChunks.length === 0) return;
                const blob = new Blob(audioChunks, { type: 'audio/webm' });
                const reader = new FileReader();
                reader.onload = () => {
                    const conv = loadConv(activeConvId);
                    const message = msgObj(null, '', 'audio', reader.result);
                    conv.push(message);
                    saveConv(activeConvId, conv);
                    renderMessages();
                    renderSidebar('');
                    if (activeConvId === 'team') simulateReply();
                };
                reader.readAsDataURL(blob);
            };
            mediaRecorder.start();
            micBtn.classList.add('recording');
            recordingIndicator.classList.add('show');
            recordSeconds = 0;
            recordingTimer.textContent = '0:00';
            recordInterval = setInterval(() => {
                recordSeconds++;
                recordingTimer.textContent = formatRecTime(recordSeconds);
            }, 1000);
        } catch (e) {
            showToast('Could not access the microphone. Please allow microphone permission.');
        }
    }

    function stopRecording(cancel) {
        recordingCancelled = !!cancel;
        if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
    }

    micBtn.addEventListener('click', () => {
        if (mediaRecorder && mediaRecorder.state === 'recording') {
            stopRecording(false);
        } else {
            startRecording();
        }
    });
    recSendBtn.addEventListener('click', () => stopRecording(false));
    recCancelBtn.addEventListener('click', () => stopRecording(true));

    /* ---------- 10. Emoji picker ---------- */
    const emojiToggleBtn = document.getElementById('emojiToggleBtn');
    const emojiPicker = document.getElementById('emojiPicker');

    const EMOJI_SETS = {
        'Emotions': ['😀','😁','😂','🤣','😊','😍','😘','😜','🤩','😎','🥳','😢','😭','😡','😱','🙏','👏','💪','🤝','❤️'],
        'Ubuvandimwe / Brotherhood': ['🫂','🤝','👊','💪','⛓️','👑','🛡️','🔥','🙌','💯','🥇','🤟','✊','❤️‍🔥','🖤','💛','🤍','⚜️','🏅','🎖️'],
        'Umupira / Football': ['⚽','🥅','🏆','🥇','🥈','🥉','🎽','🟨','🟥','📣','🔥','⭐','🏟️','👟','🚩','⏱️','📅','🎉','💯','🙌'],
        'Other': ['👍','👎','👌','✌️','🤞','🙌','🤙','💬','📷','🎥','🎙️','📌','✅','❌','⚡','🌟','🎯','🥤','☀️','🌧️']
    };

    function buildEmojiPicker() {
        let html = '';
        Object.keys(EMOJI_SETS).forEach(cat => {
            html += `<div class="emoji-cat-label">${cat}</div>`;
            EMOJI_SETS[cat].forEach(e => {
                html += `<button type="button" class="emoji-btn">${e}</button>`;
            });
        });
        emojiPicker.innerHTML = html;
        emojiPicker.querySelectorAll('.emoji-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                chatTextInput.value += btn.textContent;
                chatTextInput.focus();
            });
        });
    }
    buildEmojiPicker();

    emojiToggleBtn.addEventListener('click', () => emojiPicker.classList.toggle('show'));
    document.addEventListener('click', (e) => {
        if (!emojiPicker.contains(e.target) && e.target !== emojiToggleBtn) emojiPicker.classList.remove('show');
    });

    /* ---------- 11. Search contacts ---------- */
    document.getElementById('chatSearchInput').addEventListener('input', (e) => {
        renderSidebar(e.target.value);
    });

    /* ---------- 12. Mobile back button ---------- */
    if (chatBackBtn) {
        chatBackBtn.addEventListener('click', () => chatSidebar.classList.remove('hide-mobile'));
    }

    /* ---------- 13. Profile modal (own profile picture + display name) ---------- */
    const profileModal = document.getElementById('profileModal');
    const profileModalPreview = document.getElementById('profileModalPreview');
    const profilePicInput = document.getElementById('profilePicInput');
    const profileNameInput = document.getElementById('profileNameInput');

    document.getElementById('myProfileBtn').addEventListener('click', () => {
        profileModalPreview.src = ME.avatar;
        profileNameInput.value = ME.name;
        profileModal.classList.add('show');
    });

    document.getElementById('closeProfileModal').addEventListener('click', () => profileModal.classList.remove('show'));
    profileModal.addEventListener('click', (e) => { if (e.target === profileModal) profileModal.classList.remove('show'); });

    let newAvatarData = null;
    profilePicInput.addEventListener('change', () => {
        const file = profilePicInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            newAvatarData = reader.result;
            profileModalPreview.src = newAvatarData;
        };
        reader.readAsDataURL(file);
    });

    document.getElementById('saveProfileBtn').addEventListener('click', () => {
        if (newAvatarData) ME.avatar = newAvatarData;
        if (profileNameInput.value.trim()) ME.name = profileNameInput.value.trim();
        saveMe();
        myAvatarImg.src = ME.avatar;
        myNameLabel.childNodes[0].textContent = ME.name + ' ';
        renderSidebar('');
        renderMessages();
        profileModal.classList.remove('show');
        showToast('Your profile has been updated!', 2500);
    });

    /* ---------- 14. Logout ---------- */
    document.getElementById('logoutChatBtn').addEventListener('click', () => {
        fetch('php/logout.php').catch(() => {});
        localStorage.removeItem('btd_current_user');
        window.location.href = 'login.html';
    });

    /* ---------- Init ---------- */
    renderSidebar('');
    openConversation('team', true);

})();
