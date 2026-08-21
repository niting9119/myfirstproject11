// StartupHub AI - Pure Real-User Authentication Client

document.addEventListener('DOMContentLoaded', () => {
    // Generate background floating particles
    initParticles();

    // Check if user is already authenticated with a valid session
    checkExistingSession();

    // Tab Switching
    const loginTab = document.getElementById('loginTab');
    const signupTab = document.getElementById('signupTab');
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');

    loginTab.addEventListener('click', () => {
        loginTab.classList.add('active');
        signupTab.classList.remove('active');
        loginForm.classList.add('active');
        signupForm.classList.remove('active');
    });

    signupTab.addEventListener('click', () => {
        signupTab.classList.add('active');
        loginTab.classList.remove('active');
        signupForm.classList.add('active');
        loginForm.classList.remove('active');
    });

    // Password Strength Meter
    const signupPassword = document.getElementById('signupPassword');
    const meterFill = document.getElementById('meterFill');
    const strengthLabel = document.getElementById('strengthLabel');

    if (signupPassword) {
        signupPassword.addEventListener('input', (e) => {
            evaluatePasswordStrength(e.target.value);
        });
    }

    function evaluatePasswordStrength(password) {
        if (!password) {
            meterFill.style.width = '0%';
            meterFill.style.backgroundColor = 'transparent';
            strengthLabel.textContent = 'Enter password';
            strengthLabel.style.color = '#94a3b8';
            return;
        }

        let score = 0;
        if (password.length >= 6) score += 1;
        if (password.length >= 10) score += 1;
        if (/[A-Z]/.test(password)) score += 1;
        if (/[0-9]/.test(password)) score += 1;
        if (/[^A-Za-z0-9]/.test(password)) score += 1;

        if (score <= 1) {
            meterFill.style.width = '25%';
            meterFill.style.backgroundColor = '#ef4444';
            strengthLabel.textContent = 'Weak';
            strengthLabel.style.color = '#ef4444';
        } else if (score <= 3) {
            meterFill.style.width = '60%';
            meterFill.style.backgroundColor = '#f59e0b';
            strengthLabel.textContent = 'Medium';
            strengthLabel.style.color = '#f59e0b';
        } else {
            meterFill.style.width = '100%';
            meterFill.style.backgroundColor = '#10b981';
            strengthLabel.textContent = 'Strong & Secure';
            strengthLabel.style.color = '#10b981';
        }
    }

    // 1. Real Login Form Submit
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = document.getElementById('submitLoginBtn');
        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value.trim();

        if (!email || !password) {
            showToast('Please enter both email and password.', 'error');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verifying Credentials...';

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                showToast(data.error || 'Invalid email or password.', 'error');
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<span>Log In to Dashboard</span> <i class="fas fa-arrow-right"></i>';
                return;
            }

            // Save Real JWT Token
            localStorage.setItem('startuphub_token', data.token);

            showToast('Login successful! Loading your dashboard...', 'success');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 600);

        } catch (err) {
            console.error('Login network error:', err);
            showToast('Server connection error. Please make sure the backend is running.', 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Log In to Dashboard</span> <i class="fas fa-arrow-right"></i>';
        }
    });

    // 2. Real Signup Form Submit
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = document.getElementById('submitSignupBtn');
        const name = document.getElementById('signupName').value.trim();
        const email = document.getElementById('signupEmail').value.trim();
        const role = document.getElementById('signupRole').value;
        const password = document.getElementById('signupPassword').value;

        if (!name || !email || !password) {
            showToast('Please fill in all required fields.', 'error');
            return;
        }

        if (!role || role === 'Choose Role') {
            showToast('Please select your role.', 'error');
            return;
        }

        if (password.length < 6) {
            showToast('Password must be at least 6 characters long.', 'error');
            return;
        }

        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating SQL Account...';

        try {
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, role, password })
            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                showToast(data.error || 'Registration failed.', 'error');
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<span>Create Secure Account</span> <i class="fas fa-rocket"></i>';
                return;
            }

            // Save Real JWT Token
            localStorage.setItem('startuphub_token', data.token);

            showToast('Account registered securely in SQL Database!', 'success');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 700);

        } catch (err) {
            console.error('Signup network error:', err);
            showToast('Server connection error. Please make sure the backend is running.', 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Create Secure Account</span> <i class="fas fa-rocket"></i>';
        }
    });
});

// Check if user already has an active valid session
async function checkExistingSession() {
    const token = localStorage.getItem('startuphub_token');
    if (!token) return;

    try {
        const res = await fetch('/api/auth/me', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            const data = await res.json();
            if (data.success) {
                window.location.href = 'dashboard.html';
            }
        } else {
            localStorage.removeItem('startuphub_token');
        }
    } catch (e) {}
}

// Toast notification helper
function showToast(message, type = 'info') {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconClass = 'fa-info-circle';
    if (type === 'success') iconClass = 'fa-check-circle';
    if (type === 'error') iconClass = 'fa-exclamation-triangle';

    toast.innerHTML = `<i class="fas ${iconClass}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(50px)';
        toast.style.transition = 'all 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// Particles effect
function initParticles() {
    const container = document.getElementById('particlesContainer');
    if (!container) return;

    const particleCount = 35;
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        
        const posX = Math.random() * 100;
        const size = Math.random() * 3 + 2;
        const duration = Math.random() * 8 + 7;
        const delay = Math.random() * 6;
        const opacity = Math.random() * 0.5 + 0.3;

        particle.style.left = `${posX}%`;
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.animationDuration = `${duration}s`;
        particle.style.animationDelay = `${delay}s`;
        particle.style.opacity = opacity;

        if (Math.random() > 0.6) {
            particle.style.background = '#8b5cf6';
            particle.style.boxShadow = '0 0 8px #8b5cf6';
        }

        container.appendChild(particle);
    }
}
