/* ============================================
   BROTHERS TILL DEATH (BTD) - AUTH / OTP JAVASCRIPT
   Talks to the PHP backend in /php
   ============================================ */

document.addEventListener('DOMContentLoaded', function () {

    const API = 'php'; // folder holding the PHP endpoints
    const DEMO_USERS_KEY = 'btd_users_v2'; // local mirror of registered users, used only when the PHP backend is offline

    function getDemoUsers() {
        try { return JSON.parse(localStorage.getItem(DEMO_USERS_KEY)) || []; } catch (e) { return []; }
    }
    function saveDemoUsers(list) {
        localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(list));
    }
    function avatarFor(name) {
        return `https://ui-avatars.com/api/?background=1f4e79&color=fff&bold=true&name=${encodeURIComponent(name || 'Member')}`;
    }

    /* ---------- Show / hide password ---------- */
    document.querySelectorAll('.toggle-pw').forEach(btn => {
        btn.addEventListener('click', () => {
            const target = document.getElementById(btn.dataset.target);
            if (!target) return;
            target.type = target.type === 'password' ? 'text' : 'password';
            btn.textContent = target.type === 'password' ? '👁' : '🙈';
        });
    });

    function setSuccess(msg) {
        const banner = document.querySelector('.success-banner');
        if (!banner) return;
        banner.textContent = msg;
        banner.classList.add('show');
    }

    function setLoading(btn, loading, labelWhenDone) {
        if (!btn) return;
        btn.disabled = loading;
        btn.textContent = loading ? 'Please wait...' : labelWhenDone;
    }

    /* Small helper: POST JSON to a php endpoint and parse JSON response.
       If the PHP backend isn't deployed yet (e.g. opening the file
       directly in a browser without XAMPP), this fails gracefully and
       we fall back to a local demo mode so the UI is still testable. */
    async function apiPost(endpoint, payload) {
        try {
            const res = await fetch(`${API}/${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            return await res.json();
        } catch (err) {
            return { ok: false, offline: true, message: 'Backend not reachable (you are offline / XAMPP is not running).' };
        }
    }

    /* =========================================================
       REGISTRATION PAGE
       ========================================================= */
    const registrationForm = document.querySelector('#registrationForm');
    if (registrationForm) {

        const registerStep = document.querySelector('#registerStep');
        const otpStep = document.querySelector('#otpStep');
        const haveAccountLink = document.querySelector('#haveAccountLink');
        const otpDestination = document.querySelector('#otpDestination');
        const otpBoxes = Array.from(document.querySelectorAll('#otpBoxes input'));
        let pendingUser = null; // holds email/phone + chosen channel while awaiting OTP
        let devOtpForDemo = null; // used only when backend is offline (demo mode)

        registrationForm.querySelectorAll('input').forEach(input => {
            input.addEventListener('input', () => clearFieldError(input));
        });

        registrationForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            let isValid = true;

            const name = document.querySelector('#regFullname');
            const email = document.querySelector('#regEmail');
            const phone = document.querySelector('#regPhone');
            const pass = document.querySelector('#regPassword');
            const confirmPass = document.querySelector('#regConfirmPassword');
            const channel = document.querySelector('input[name="otpChannel"]:checked').value;

            if (!name.value.trim() || name.value.trim().length < 3) {
                showFieldError(name, "Please enter your full name (at least 3 characters).");
                isValid = false;
            }
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailPattern.test(email.value.trim())) {
                showFieldError(email, "Please enter a valid email.");
                isValid = false;
            }
            const phonePattern = /^[0-9+]{8,15}$/;
            if (!phonePattern.test(phone.value.trim())) {
                showFieldError(phone, "Please enter a valid phone number.");
                isValid = false;
            }
            if (pass.value.length < 6) {
                showFieldError(pass, "Password must be at least 6 characters.");
                isValid = false;
            }
            if (confirmPass.value !== pass.value) {
                showFieldError(confirmPass, "Passwords do not match.");
                isValid = false;
            }

            if (!isValid) {
                showToast('Please fill in all required fields!', 3000);
                return;
            }

            const submitBtn = document.querySelector('#registerSubmitBtn');
            setLoading(submitBtn, true, 'Create Account');

            const payload = {
                fullname: name.value.trim(),
                email: email.value.trim(),
                phone: phone.value.trim(),
                password: pass.value,
                otp_channel: channel
            };

            const result = await apiPost('register.php', payload);
            setLoading(submitBtn, false, 'Create Account');

            if (result.offline) {
                // Demo mode: no PHP server running. Generate a fake OTP locally
                // so Fiston can still see and test the full flow in the browser.
                devOtpForDemo = String(Math.floor(100000 + Math.random() * 900000));
                showToast('Backend unavailable (demo mode) — OTP: ' + devOtpForDemo, 6000);
                pendingUser = payload;
            } else if (!result.ok) {
                showToast(result.message || 'Something went wrong, please try again.', 4000);
                return;
            } else {
                pendingUser = payload;
                // In dev mode the server may echo the OTP back to speed up testing
                if (result.dev_otp) {
                    devOtpForDemo = result.dev_otp;
                    showToast('DEV MODE — OTP: ' + result.dev_otp, 6000);
                }
            }

            otpDestination.textContent = channel === 'email' ? payload.email : payload.phone;
            registerStep.classList.add('hidden');
            haveAccountLink.style.display = 'none';
            otpStep.classList.add('active');
            otpBoxes[0].focus();
            startResendTimer();
        });

        /* ---- OTP box behaviour: auto-advance + backspace + paste ---- */
        otpBoxes.forEach((box, i) => {
            box.addEventListener('input', () => {
                box.value = box.value.replace(/[^0-9]/g, '');
                if (box.value && i < otpBoxes.length - 1) otpBoxes[i + 1].focus();
            });
            box.addEventListener('keydown', (e) => {
                if (e.key === 'Backspace' && !box.value && i > 0) otpBoxes[i - 1].focus();
            });
            box.addEventListener('paste', (e) => {
                const text = (e.clipboardData.getData('text') || '').replace(/[^0-9]/g, '');
                if (text.length) {
                    e.preventDefault();
                    text.split('').forEach((digit, idx) => { if (otpBoxes[idx]) otpBoxes[idx].value = digit; });
                    otpBoxes[Math.min(text.length, otpBoxes.length - 1)].focus();
                }
            });
        });

        document.querySelector('#verifyOtpBtn').addEventListener('click', async () => {
            const code = otpBoxes.map(b => b.value).join('');
            if (code.length < 6) {
                showToast('Please enter the full 6-digit code.', 3000);
                return;
            }

            if (devOtpForDemo !== null) {
                // Demo mode verification (no backend)
                if (code === devOtpForDemo) {
                    finishRegistration();
                } else {
                    showToast('Code did not match. Please try again.', 3000);
                }
                return;
            }

            const result = await apiPost('verify_otp.php', {
                email: pendingUser.email,
                phone: pendingUser.phone,
                code
            });

            if (result.ok) {
                finishRegistration();
            } else {
                showToast(result.message || 'Code is incorrect or has expired.', 3500);
            }
        });

        function finishRegistration() {
            // Demo mode (no PHP backend): remember this user locally so they can
            // log in afterwards and so the CMS Members tab (offline) can see them.
            if (devOtpForDemo !== null) {
                const users = getDemoUsers();
                if (!users.find(u => u.email === pendingUser.email || u.phone === pendingUser.phone)) {
                    users.push({
                        id: 'demo_' + Date.now(),
                        fullname: pendingUser.fullname,
                        email: pendingUser.email,
                        phone: pendingUser.phone,
                        password: pendingUser.password, // demo-mode only, never do this with a real backend
                        isAdmin: false,
                        isVerified: true,
                        created: new Date().toISOString()
                    });
                    saveDemoUsers(users);
                }
            }
            setSuccess('Your account has been verified! You can now log in.');
            showToast('Thank you! Your account has been verified.', 4000);
            setTimeout(() => { window.location.href = 'login.html'; }, 1800);
        }

        /* ---- Resend OTP countdown ---- */
        let resendInterval = null;
        function startResendTimer() {
            const resendBtn = document.querySelector('#resendOtpBtn');
            const timerLabel = document.querySelector('#resendTimer');
            let seconds = 30;
            resendBtn.disabled = true;
            clearInterval(resendInterval);
            resendInterval = setInterval(() => {
                seconds--;
                timerLabel.textContent = seconds;
                if (seconds <= 0) {
                    clearInterval(resendInterval);
                    resendBtn.disabled = false;
                    resendBtn.textContent = 'Resend code';
                }
            }, 1000);
        }

        document.querySelector('#resendOtpBtn').addEventListener('click', async () => {
            const channel = document.querySelector('input[name="otpChannel"]:checked').value;
            const result = await apiPost('resend_otp.php', { email: pendingUser.email, phone: pendingUser.phone, otp_channel: channel });
            if (result.offline) {
                devOtpForDemo = String(Math.floor(100000 + Math.random() * 900000));
                showToast('Demo mode — new OTP: ' + devOtpForDemo, 6000);
            } else if (result.dev_otp) {
                devOtpForDemo = result.dev_otp;
                showToast('DEV MODE — new OTP: ' + result.dev_otp, 6000);
            } else {
                showToast('A new code has been sent!', 3000);
            }
            document.querySelector('#resendOtpBtn').textContent = 'Resend (';
            const timerLabel = document.querySelector('#resendTimer');
            document.querySelector('#resendOtpBtn').innerHTML = 'Resend (<span id="resendTimer">30</span>s)';
            startResendTimer();
        });

        document.querySelector('#backToRegisterBtn').addEventListener('click', (e) => {
            e.preventDefault();
            otpStep.classList.remove('active');
            registerStep.classList.remove('hidden');
            haveAccountLink.style.display = 'block';
        });
    }

    /* =========================================================
       LOGIN PAGE
       ========================================================= */
    const loginForm = document.querySelector('#loginForm');
    if (loginForm) {
        loginForm.querySelectorAll('input').forEach(input => {
            input.addEventListener('input', () => clearFieldError(input));
        });

        loginForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            let isValid = true;
            const identifier = document.querySelector('#loginIdentifier');
            const password = document.querySelector('#loginPassword');

            if (!identifier.value.trim()) {
                showFieldError(identifier, 'Please enter your email or phone number.');
                isValid = false;
            }
            if (!password.value) {
                showFieldError(password, 'Please enter your password.');
                isValid = false;
            }
            if (!isValid) return;

            const submitBtn = document.querySelector('#loginSubmitBtn');
            setLoading(submitBtn, true, 'Log In');

            const result = await apiPost('login.php', {
                identifier: identifier.value.trim(),
                password: password.value
            });

            setLoading(submitBtn, false, 'Log In');

            if (result.offline) {
                // Demo mode: no PHP backend running. Check the local demo user
                // list (built up from offline registrations) plus a built-in
                // default admin account so the CMS can still be tested.
                const id = identifier.value.trim();
                const pw = password.value;
                let demoUser = null;

                if (id === 'admin@brotherstilldeath.com' && pw === 'admin123') {
                    demoUser = { name: 'BTD Admin', identifier: id, avatar: avatarFor('BTD Admin'), isAdmin: true };
                } else {
                    const found = getDemoUsers().find(u => (u.email === id || u.phone === id) && u.password === pw);
                    if (found) {
                        demoUser = { name: found.fullname, identifier: found.email, avatar: avatarFor(found.fullname), isAdmin: !!found.isAdmin };
                    }
                }

                if (!demoUser) {
                    showToast('Demo mode: email/phone or password is incorrect (or you have not registered).', 4000);
                    return;
                }

                localStorage.setItem('btd_current_user', JSON.stringify(demoUser));
                showToast('Demo mode (backend unavailable) — welcome, ' + demoUser.name + '!', 3500);
                setTimeout(() => { window.location.href = demoUser.isAdmin ? 'cms.html' : 'chat.html'; }, 1200);
                return;
            }

            if (result.ok) {
                const u = result.user;
                localStorage.setItem('btd_current_user', JSON.stringify({
                    name: u.name, identifier: u.email, email: u.email, phone: u.phone,
                    avatar: u.avatar, isAdmin: !!u.isAdmin
                }));
                showToast('Welcome, ' + u.name + '!', 2500);
                setTimeout(() => { window.location.href = u.isAdmin ? 'cms.html' : 'chat.html'; }, 900);
            } else {
                showToast(result.message || 'Email/phone or password is incorrect.', 3500);
            }
        });
    }

});
