/**
 * theme.js — Alternância entre tema claro e escuro.
 *
 * O tema inicial já foi aplicado por theme-init.js (no <head>). Este módulo
 * cuida da troca pelo botão, da persistência no localStorage e de seguir
 * o tema do sistema operacional enquanto o usuário não escolher um.
 */

const STORAGE_KEY = 'gf-theme'; // mesma chave de theme-init.js
const THEMES = ['light', 'dark'];
const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');

/** Tema atualmente aplicado no <html>. */
export function getTheme() {
    return document.documentElement.getAttribute('data-bs-theme') === 'dark' ? 'dark' : 'light';
}

function readSavedTheme() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return THEMES.includes(saved) ? saved : null;
    } catch {
        return null;
    }
}

function saveTheme(theme) {
    try {
        localStorage.setItem(STORAGE_KEY, theme);
    } catch {
        // Sem localStorage o tema funciona, mas não é lembrado após atualizar a página.
    }
}

/** Atualiza ícone e rótulo acessível do botão conforme o tema atual. */
function updateToggleButton(button) {
    const isDark = getTheme() === 'dark';
    const iconEl = button.querySelector('.bi');
    const label = isDark ? 'Ativar tema claro' : 'Ativar tema escuro';

    // Mostra o ícone do tema para o qual o botão vai mudar.
    iconEl.className = `bi ${isDark ? 'bi-sun' : 'bi-moon-stars'}`;
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
}

/**
 * Aplica um tema.
 * @param {'light'|'dark'} theme
 * @param {{persist?: boolean}} options persist=true grava a escolha do usuário
 */
export function setTheme(theme, { persist = false } = {}) {
    if (!THEMES.includes(theme)) return;

    document.documentElement.setAttribute('data-bs-theme', theme);
    if (persist) saveTheme(theme);
}

/**
 * Liga o botão de alternância de tema.
 * @param {HTMLButtonElement} button
 */
export function initThemeToggle(button) {
    if (!button) return;

    updateToggleButton(button);

    button.addEventListener('click', () => {
        setTheme(getTheme() === 'dark' ? 'light' : 'dark', { persist: true });
        updateToggleButton(button);
    });

    // Sem escolha salva, acompanha mudanças de tema do sistema operacional.
    systemDarkQuery.addEventListener('change', (event) => {
        if (readSavedTheme()) return;
        setTheme(event.matches ? 'dark' : 'light');
        updateToggleButton(button);
    });
}
