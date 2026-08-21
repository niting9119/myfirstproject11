(function () {
    const themeKey = 'startuphub-theme';
    const root = document.documentElement;

    function applyTheme(theme) {
        const activeTheme = theme === 'light' ? 'light' : 'dark';
        root.dataset.theme = activeTheme;

        document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
            const isLight = activeTheme === 'light';
            button.setAttribute('aria-pressed', String(isLight));
            button.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
            button.innerHTML = isLight
                ? '<i class="fas fa-moon" aria-hidden="true"></i><span>Dark</span>'
                : '<i class="fas fa-sun" aria-hidden="true"></i><span>Light</span>';
        });
    }

    window.addEventListener('DOMContentLoaded', () => {
        applyTheme(localStorage.getItem(themeKey));

        document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
            button.addEventListener('click', () => {
                const nextTheme = root.dataset.theme === 'light' ? 'dark' : 'light';
                localStorage.setItem(themeKey, nextTheme);
                applyTheme(nextTheme);
            });
        });
    });
})();