document.addEventListener('DOMContentLoaded', () => {
    const signupForm = document.getElementById('signup-form');
    const otpForm = document.getElementById('otp-form');
    const tabSwitcher = document.getElementById('tab-switcher');

    const stepBadge = document.getElementById('step-badge');
    const pageTitle = document.getElementById('page-title');
    const pageSubtitle = document.getElementById('page-subtitle');

    const fullNameInput = document.getElementById('fullname-input');
    const phoneInput = document.getElementById('phone-input');
    const emailInput = document.getElementById('email-input');
    const passwordInput = document.getElementById('password-input');
    const confirmPasswordInput = document.getElementById('confirm-password-input');
    const togglePasswordBtn = document.getElementById('toggle-password');
    const termsInput = document.getElementById('terms');

    const submitBtn = document.getElementById('submit-btn');
    const submitBtnText = document.getElementById('submit-btn-text');
    const otpEmailDisplay = document.getElementById('otp-email-display');
    const otpBoxes = Array.from(document.querySelectorAll('.otp-box'));
    const resendOtpBtn = document.getElementById('resend-otp-btn');
    const editDetailsBtn = document.getElementById('edit-details-btn');

    const alertBox = document.getElementById('alert-box');
    const alertIcon = document.getElementById('alert-icon');
    const alertText = document.getElementById('alert-text');

    let pendingUser = null;
    let activeOtp = null;
    let otpExpiresAt = null;
    let countdownInterval = null;

    function showAlert(message, type = 'error') {
        alertBox.className = 'mb-5 px-4 py-3 rounded-2xl text-xs font-medium flex items-start space-x-2.5 border';
        if (type === 'error') {
            alertBox.classList.add('bg-red-50', 'border-red-200', 'text-red-700');
            alertIcon.className = 'fa-solid fa-circle-exclamation mt-0.5 text-sm';
        } else if (type === 'success') {
            alertBox.classList.add('bg-emerald-50', 'border-emerald-200', 'text-emerald-800');
            alertIcon.className = 'fa-solid fa-circle-check mt-0.5 text-sm';
        } else {
            alertBox.classList.add('bg-blue-50', 'border-blue-200', 'text-blue-800');
            alertIcon.className = 'fa-solid fa-circle-info mt-0.5 text-sm';
        }
        alertText.textContent = message;
        alertBox.classList.remove('hidden');
    }

    function hideAlert() {
        alertBox.classList.add('hidden');
    }

    function normalizePhone(rawPhone) {
        const digits = rawPhone.replace(/\D/g, '');
        if (digits.startsWith('234')) return digits;
        if (digits.startsWith('0')) return '234' + digits.slice(1);
        return '234' + digits;
    }

    function getPasswordScore(pwd) {
        let score = 0;
        if (pwd.length >= 8) score++;
        if (/[A-Z]/.test(pwd)) score++;
        if (/[0-9]/.test(pwd)) score++;
        if (/[^A-Za-z0-9]/.test(pwd)) score++;
        return score;
    }

    async function hashPassword(password) {
        const data = new TextEncoder().encode(password);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(hashBuffer))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');
    }

    // Password visibility toggle
    if (togglePasswordBtn && passwordInput) {
        togglePasswordBtn.addEventListener('click', () => {
            const isHidden = passwordInput.type === 'password';
            passwordInput.type = isHidden ? 'text' : 'password';
            togglePasswordBtn.textContent = isHidden ? 'Hide' : 'Show';
        });
    }

    // Live password strength meter
    if (passwordInput) {
        passwordInput.addEventListener('input', () => {
            const score = getPasswordScore(passwordInput.value);
            const bars = ['str-1', 'str-2', 'str-3', 'str-4'].map(id => document.getElementById(id));
            const label = document.getElementById('strength-label');
            const colors = ['bg-gray-200', 'bg-red-500', 'bg-orange-400', 'bg-yellow-500', 'bg-emerald-600'];
            const texts = [
                'Use 8+ chars with uppercase, number & symbol.',
                'Weak password.',
                'Fair password.',
                'Good password.',
                'Strong password!'
            ];

            bars.forEach((bar, i) => {
                bar.className = `rounded-full transition-all ${i < score ? colors[score] : 'bg-gray-200'}`;
            });
            if (label) label.textContent = texts[score];
        });
    }

    function startResendTimer(seconds = 60) {
        clearInterval(countdownInterval);
        let remaining = seconds;
        resendOtpBtn.disabled = true;
        resendOtpBtn.innerHTML = `Resend code in <span id="countdown">${remaining}</span>s`;

        countdownInterval = setInterval(() => {
            remaining--;
            const cd = document.getElementById('countdown');
            if (cd) cd.textContent = remaining;
            if (remaining <= 0) {
                clearInterval(countdownInterval);
                resendOtpBtn.disabled = false;
                resendOtpBtn.textContent = 'Resend code';
            }
        }, 1000);
    }

    function sendEmailOtp(email) {
        activeOtp = String(Math.floor(100000 + Math.random() * 900000));
        otpExpiresAt = Date.now() + 5 * 60 * 1000;

        /*
         * PRODUCTION: Replace with POST /api/auth/send-otp so your server
         * sends a real Gmail/SMTP 6-digit OTP and enforces one account per user.
         */
        console.log(`[DEMO EMAIL OTP] Fuelless code for ${email}: ${activeOtp}`);
        showAlert(`Demo mode: Check console (F12) for your verification code: ${activeOtp}`, 'info');
        startResendTimer(60);
    }

    // Step 1: Validate & request OTP
    if (signupForm) {
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            hideAlert();

            const fullName = fullNameInput.value.trim();
            const normalizedPhone = normalizePhone(phoneInput.value);
            const email = emailInput.value.trim().toLowerCase();
            const password = passwordInput.value;
            const confirmPassword = confirmPasswordInput.value;

            if (!fullName || !email || !normalizedPhone) {
                return showAlert('Please fill in all required fields.');
            }
            if (normalizedPhone.length < 12 || normalizedPhone.length > 13) {
                return showAlert('Please enter a valid Nigerian phone number.');
            }
            if (getPasswordScore(password) < 3) {
                return showAlert('Password is too weak. Use 8+ chars with uppercase, number, and symbol.');
            }
            if (password !== confirmPassword) {
                return showAlert('Passwords do not match.');
            }
            if (!termsInput.checked) {
                return showAlert('You must agree to the Terms of Service and Privacy Policy.');
            }

            // One-account-per-email check
            const emailKey = 'fuelless_users_' + email;
            if (localStorage.getItem(emailKey)) {
                return showAlert('An account with this email address already exists. Please sign in.');
            }

            // One-account-per-phone check
            const phoneIndex = JSON.parse(localStorage.getItem('fuelless_phones_index') || '{}');
            if (phoneIndex[normalizedPhone]) {
                return showAlert('This phone number is already linked to a Fuelless account.');
            }

            submitBtn.disabled = true;
            submitBtnText.textContent = 'Sending code...';

            const passwordHash = await hashPassword(password);
            pendingUser = {
                id: crypto.randomUUID(),
                fullName,
                phone: '+' + normalizedPhone,
                normalizedPhone,
                email,
                passwordHash,
                verified: false,
                createdAt: new Date().toISOString()
            };

            otpEmailDisplay.textContent = email;
            signupForm.classList.add('hidden');
            tabSwitcher.classList.add('hidden');
            otpForm.classList.remove('hidden');

            stepBadge.textContent = 'Step 2 of 2 • Email verification';
            pageTitle.innerHTML = 'Verify your <span class="text-green-700">Gmail</span>';
            pageSubtitle.textContent = 'Enter the 6-digit code to activate your single Fuelless account.';

            submitBtn.disabled = false;
            submitBtnText.textContent = 'Send verification code';

            otpBoxes.forEach(b => (b.value = ''));
            sendEmailOtp(email);
            otpBoxes[0].focus();
        });
    }

    // Smart 6-digit OTP inputs
    otpBoxes.forEach((box, idx) => {
        box.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/[^0-9]/g, '');
            if (e.target.value && idx < otpBoxes.length - 1) otpBoxes[idx + 1].focus();
        });
        box.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && !e.target.value && idx > 0) otpBoxes[idx - 1].focus();
        });
        box.addEventListener('paste', (e) => {
            e.preventDefault();
            const pasted = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6);
            pasted.split('').forEach((ch, i) => {
                if (otpBoxes[i]) otpBoxes[i].value = ch;
            });
            otpBoxes[Math.min(pasted.length, otpBoxes.length - 1)].focus();
        });
    });

    // Step 2: Verify OTP & finalize account
    if (otpForm) {
        otpForm.addEventListener('submit', (e) => {
            e.preventDefault();
            hideAlert();

            if (!pendingUser) {
                return showAlert('Session expired. Please re-enter your details.');
            }

            const code = otpBoxes.map(b => b.value).join('');
            if (code.length < 6) return showAlert('Please enter all 6 digits of the code.');
            if (Date.now() > otpExpiresAt) return showAlert('This code has expired. Click "Resend code".');
            if (code !== activeOtp) return showAlert('Incorrect verification code. Please try again.');

            const emailKey = 'fuelless_users_' + pendingUser.email;
            const phoneIndex = JSON.parse(localStorage.getItem('fuelless_phones_index') || '{}');

            if (localStorage.getItem(emailKey) || phoneIndex[pendingUser.normalizedPhone]) {
                return showAlert('This account was already registered.');
            }

            pendingUser.verified = true;
            activeOtp = null;
            clearInterval(countdownInterval);

            phoneIndex[pendingUser.normalizedPhone] = pendingUser.email;
            localStorage.setItem('fuelless_phones_index', JSON.stringify(phoneIndex));
            localStorage.setItem(emailKey, JSON.stringify(pendingUser));
            localStorage.setItem('fuelless_current_user', JSON.stringify({
                id: pendingUser.id,
                fullName: pendingUser.fullName,
                phone: pendingUser.phone,
                email: pendingUser.email,
                verified: true
            }));

            showAlert(`Account verified! Welcome, ${pendingUser.fullName}. Redirecting...`, 'success');
            setTimeout(() => {
                window.location.href = './welcomepage.html';
            }, 1000);
        });
    }

    resendOtpBtn.addEventListener('click', () => {
        if (!pendingUser) return;
        otpBoxes.forEach(b => (b.value = ''));
        sendEmailOtp(pendingUser.email);
        otpBoxes[0].focus();
    });

    editDetailsBtn.addEventListener('click', () => {
        clearInterval(countdownInterval);
        hideAlert();
        activeOtp = null;
        otpForm.classList.add('hidden');
        signupForm.classList.remove('hidden');
        tabSwitcher.classList.remove('hidden');
        stepBadge.innerHTML = 'Step 1 of 2 • Join <span>Fuel</span><span class="text-green-700">less</span>';
        pageTitle.textContent = 'Create your account';
        pageSubtitle.textContent = 'One verified account per email and phone number.';
    });
});