document.addEventListener('DOMContentLoaded', () => {
    const authForm = document.getElementById('auth-form');
    const passwordInput = document.getElementById('password-input');
    const togglePasswordBtn = document.getElementById('toggle-password');
    const alertBox = document.getElementById('alert-box');
    const alertIcon = document.getElementById('alert-icon');
    const alertText = document.getElementById('alert-text');

    function showAlert(message, type = 'error') {
        alertBox.className = 'mb-5 px-4 py-3 rounded-2xl text-xs font-medium flex items-start space-x-2.5 border';
        if (type === 'error') {
            alertBox.classList.add('bg-red-50', 'border-red-200', 'text-red-700');
            alertIcon.className = 'fa-solid fa-circle-exclamation mt-0.5 text-sm';
        } else {
            alertBox.classList.add('bg-emerald-50', 'border-emerald-200', 'text-emerald-800');
            alertIcon.className = 'fa-solid fa-circle-check mt-0.5 text-sm';
        }
        alertText.textContent = message;
        alertBox.classList.remove('hidden');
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

    // Sign in submit
    if (authForm) {
        authForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            alertBox.classList.add('hidden');

            const email = document.getElementById('email-input').value.trim().toLowerCase();
            const password = passwordInput.value;

            const storedRaw = localStorage.getItem('fuelless_users_' + email);
            if (!storedRaw) {
                return showAlert('No account found with this email. Please create an account first.');
            }

            const user = JSON.parse(storedRaw);
            const enteredHash = await hashPassword(password);

            if (user.passwordHash && user.passwordHash !== enteredHash) {
                return showAlert('Incorrect password. Please try again.');
            }

            localStorage.setItem('fuelless_current_user', JSON.stringify({
                id: user.id,
                fullName: user.fullName,
                email: user.email,
                verified: user.verified ?? true
            }));

            showAlert(`Welcome back, ${user.fullName}! Redirecting...`, 'success');
            setTimeout(() => {
                window.location.href = './welcomepage.html';
            }, 900);
        });
    }
});