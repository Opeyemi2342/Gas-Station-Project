document.addEventListener('DOMContentLoaded', () => {
    const emailForm = document.getElementById('email-form');
    const otpForm = document.getElementById('otp-form');
    const resetForm = document.getElementById('reset-form');

    const stepBadge = document.getElementById('step-badge');
    const pageTitle = document.getElementById('page-title');
    const pageSubtitle = document.getElementById('page-subtitle');

    const recoveryEmailInput = document.getElementById('recovery-email');
    const otpEmailDisplay = document.getElementById('otp-email-display');
    const otpBoxes = Array.from(document.querySelectorAll('.otp-box'));
    const resendOtpBtn = document.getElementById('resend-otp-btn');
    const changeEmailBtn = document.getElementById('change-email-btn');

    const newPasswordInput = document.getElementById('new-password');
    const confirmNewPasswordInput = document.getElementById('confirm-new-password');
    const toggleNewPasswordBtn = document.getElementById('toggle-new-password');

    const alertBox = document.getElementById('alert-box');
    const alertIcon = document.getElementById('alert-icon');
    const alertText = document.getElementById('alert-text');

    let targetEmail = null;
    let activeOtp = null;
    let otpExpiresAt = null;
    let otpVerified = false;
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

    async function hashPassword(password) {
        const data = new TextEncoder().encode(password);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(hashBuffer))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');
    }

    function getPasswordScore(pwd) {
        let score = 0;
        if (pwd.length >= 8) score++;
        if (/[A-Z]/.test(pwd)) score++;
        if (/[0-9]/.test(pwd)) score++;
        if (/[^A-Za-z0-9]/.test(pwd)) score++;
        return score;
    }

    function startResendTimer(seconds = 60) {
        clearInterval(countdownInterval);
        let remaining = seconds;
        resendOtpBtn.disabled = true;
        resendOtpBtn.innerHTML = `Resend in <span id="countdown">${remaining}</span>s`;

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

    function sendResetOtp(email) {
        activeOtp = String(Math.floor(100000 + Math.random() * 900000));
        otpExpiresAt = Date.now() + 5 * 60 * 1000;
        otpVerified = false;

        /*
         * PRODUCTION: Replace with POST /api/auth/forgot-password
         * Server generates/hashes OTP, stores TTL, and emails via Nodemailer/Resend.
         */
        console.log(`[DEMO RESET OTP] ${email}: ${activeOtp}`);
        showAlert(`Demo mode: Check console (F12) for reset OTP: ${activeOtp}`, 'info');
        startResendTimer(60);
    }

    // Step 1: Request reset code
    emailForm.addEventListener('submit', (e) => {
        e.preventDefault();
        hideAlert();

        const email = recoveryEmailInput.value.trim().toLowerCase();
        const storedUser = localStorage.getItem('fuelless_users_' + email);

        // In production, avoid revealing whether an email exists.
        if (!storedUser) {
            return showAlert('No Fuelless account found with that email address.');
        }

        targetEmail = email;
        otpEmailDisplay.textContent = email;

        emailForm.classList.add('hidden');
        otpForm.classList.remove('hidden');
        stepBadge.textContent = 'Step 2 of 3 • Verify code';
        pageSubtitle.textContent = 'Enter the 6-digit code to continue.';

        otpBoxes.forEach(b => (b.value = ''));
        sendResetOtp(email);
        otpBoxes[0].focus();
    });

    // OTP input helpers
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

    // Step 2: Verify OTP
    otpForm.addEventListener('submit', (e) => {
        e.preventDefault();
        hideAlert();

        const code = otpBoxes.map(b => b.value).join('');
        if (code.length < 6) return showAlert('Please enter all 6 digits.');
        if (Date.now() > otpExpiresAt) return showAlert('Code expired. Please resend a new code.');
        if (code !== activeOtp) return showAlert('Invalid reset code. Please try again.');

        clearInterval(countdownInterval);
        otpVerified = true;
        activeOtp = null; // Consume OTP immediately

        otpForm.classList.add('hidden');
        resetForm.classList.remove('hidden');
        stepBadge.textContent = 'Step 3 of 3 • New password';
        pageSubtitle.textContent = 'Choose a strong password you haven’t used recently.';
        newPasswordInput.focus();
    });

    resendOtpBtn.addEventListener('click', () => {
        if (!targetEmail) return;
        otpBoxes.forEach(b => (b.value = ''));
        sendResetOtp(targetEmail);
        otpBoxes[0].focus();
    });

    changeEmailBtn.addEventListener('click', () => {
        clearInterval(countdownInterval);
        hideAlert();
        otpVerified = false;
        activeOtp = null;
        otpForm.classList.add('hidden');
        emailForm.classList.remove('hidden');
        stepBadge.textContent = 'Step 1 of 3 • Request code';
        pageSubtitle.textContent = 'Enter the email linked to your Fuelless account.';
    });

    // Password visibility + strength meter
    toggleNewPasswordBtn.addEventListener('click', () => {
        const hidden = newPasswordInput.type === 'password';
        newPasswordInput.type = hidden ? 'text' : 'password';
        toggleNewPasswordBtn.textContent = hidden ? 'Hide' : 'Show';
    });

    newPasswordInput.addEventListener('input', () => {
        const score = getPasswordScore(newPasswordInput.value);
        const bars = ['str-1', 'str-2', 'str-3', 'str-4'].map(id => document.getElementById(id));
        const label = document.getElementById('strength-label');
        const colors = ['bg-gray-200', 'bg-red-500', 'bg-orange-400', 'bg-yellow-500', 'bg-emerald-600'];
        const texts = [
            'Use 8+ characters with uppercase, number & symbol.',
            'Weak password.',
            'Fair password.',
            'Good password.',
            'Strong password!'
        ];
        bars.forEach((bar, i) => {
            bar.className = `rounded-full transition-all ${i < score ? colors[score] : 'bg-gray-200'}`;
        });
        label.textContent = texts[score];
    });

    // Step 3: Save new password
    resetForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAlert();

        if (!otpVerified || !targetEmail) {
            return showAlert('Please verify your email code first.');
        }

        const newPassword = newPasswordInput.value;
        const confirmPassword = confirmNewPasswordInput.value;

        if (getPasswordScore(newPassword) < 3) {
            return showAlert('Password is too weak. Use 8+ chars with uppercase, number & symbol.');
        }
        if (newPassword !== confirmPassword) {
            return showAlert('Passwords do not match.');
        }

        const raw = localStorage.getItem('fuelless_users_' + targetEmail);
        if (!raw) {
            return showAlert('Account record not found.');
        }

        const user = JSON.parse(raw);
        const newHash = await hashPassword(newPassword);

        if (user.passwordHash && user.passwordHash === newHash) {
            return showAlert('Choose a different password than your previous one.');
        }

        user.passwordHash = newHash;
        user.passwordUpdatedAt = new Date().toISOString();

        localStorage.setItem('fuelless_users_' + targetEmail, JSON.stringify(user));
        localStorage.removeItem('fuelless_current_user'); // Force fresh sign-in

        otpVerified = false;
        showAlert('Password updated! Redirecting to sign in...', 'success');
        setTimeout(() => {
            window.location.href = './signinpage.html';
        }, 1200);
    });
});