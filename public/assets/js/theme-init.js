/**
 * theme-init.js — Aplica o tema ANTES da primeira renderização.
 *
 * É carregado de forma síncrona no <head> (script clássico, não módulo)
 * para evitar o "flash" do tema errado ao atualizar a página.
 *
 * Ordem de prioridade:
 *   1. Preferência salva pelo usuário (localStorage)
 *   2. Preferência do sistema operacional (prefers-color-scheme)
 *
 * A chave abaixo deve ser a mesma usada em core/theme.js.
 */
(function () {
    var STORAGE_KEY = 'gf-theme';
    var theme = null;

    try {
        theme = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
        // localStorage pode estar indisponível (modo privado restrito); segue sem ele.
    }

    if (theme !== 'light' && theme !== 'dark') {
        theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    document.documentElement.setAttribute('data-bs-theme', theme);
})();
