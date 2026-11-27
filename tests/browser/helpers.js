/**
 * helpers.js — Utilidades compartilhadas pelos testes de navegador.
 *
 * Os testes abrem a aplicação real (public/) dentro de um iframe na mesma
 * origem, interagem com ela e exibem os resultados na página.
 */

/** Endereço da aplicação, relativo a esta pasta (tests/browser/ → public/). */
export const APP_URL = new URL('../../public/', window.location.href);

/** Chave do tema usada pela aplicação (ver public/assets/js/core/theme.js). */
const THEME_STORAGE_KEY = 'gf-theme';

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Aguarda até a condição ser verdadeira (ou o tempo acabar). */
export async function waitFor(condition, timeoutMs = 8000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        try {
            if (condition()) return true;
        } catch {
            // elemento ainda não existe: continua aguardando
        }
        await wait(50);
    }
    return false;
}

/** Largura do iframe definida na URL (?w=390), com valor padrão. */
export function requestedWidth(defaultWidth) {
    return Number(new URLSearchParams(window.location.search).get('w')) || defaultWidth;
}

/**
 * Os testes alteram o tema salvo (mesma origem da aplicação).
 * Esta função guarda a preferência atual e devolve outra que a restaura.
 */
export function preserveUserTheme() {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return () => {
        if (saved === null) localStorage.removeItem(THEME_STORAGE_KEY);
        else localStorage.setItem(THEME_STORAGE_KEY, saved);
    };
}

export function setStoredTheme(theme) {
    if (theme === null) localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, theme);
}

export function getStoredTheme() {
    return localStorage.getItem(THEME_STORAGE_KEY);
}

/**
 * Carrega (ou recarrega por completo) a aplicação no iframe e aguarda o menu.
 * Também passa a registrar erros de JavaScript não tratados da aplicação.
 * @returns {Promise<{w: Window, d: Document, errors: string[]}>}
 */
export async function loadApp(iframe, hash = '#/dashboard') {
    const previousDocument = iframe.contentDocument;
    const url = new URL(APP_URL);
    url.searchParams.set('teste', String(Date.now())); // força recarga completa
    url.hash = hash;
    iframe.src = url.href;

    const ready = await waitFor(() => {
        const d = iframe.contentDocument;
        return d && d !== previousDocument && d.querySelector('.nav-link-item');
    }, 15000);
    if (!ready) throw new Error('A aplicação não carregou no iframe.');

    const w = iframe.contentWindow;
    const errors = [];
    w.addEventListener('error', (event) => errors.push(event.message));
    w.addEventListener('unhandledrejection', (event) => errors.push(String(event.reason)));
    return { w, d: iframe.contentDocument, errors };
}

/** Importa um módulo da aplicação DENTRO do iframe (mesma instância usada pela aplicação). */
export function importInApp(w, relativePath) {
    const url = new URL(relativePath, APP_URL).href;
    return w.eval(`import(${JSON.stringify(url)})`);
}

/**
 * Relatório exibido na página de teste.
 * @param {string} title
 */
export function createReport(title) {
    const list = document.getElementById('results');
    const summary = document.getElementById('summary');
    let passed = 0;
    let failed = 0;
    document.title = `${title} — Testes`;
    summary.textContent = 'Executando…';
    summary.className = 'summary summary--running';

    const add = (status, text) => {
        const item = document.createElement('li');
        item.className = `result result--${status}`;
        item.textContent = text;
        list.appendChild(item);
    };

    return {
        check(name, condition, detail = '') {
            if (condition) passed++;
            else failed++;
            add(condition ? 'ok' : 'fail', `${condition ? '✔' : '✘'} ${name}${detail !== '' ? ` — ${detail}` : ''}`);
        },
        info(text) {
            add('info', `ℹ ${text}`);
        },
        error(error) {
            failed++;
            add('fail', `✘ Exceção: ${error.message}`);
            console.error(error);
        },
        finish() {
            summary.textContent = failed === 0
                ? `✔ ${passed} testes passaram`
                : `✘ ${failed} falharam, ${passed} passaram`;
            summary.className = `summary summary--${failed === 0 ? 'ok' : 'fail'}`;
            document.body.dataset.status = failed === 0 ? 'ok' : 'fail';
        },
    };
}
