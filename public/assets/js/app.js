/**
 * app.js — Ponto de entrada do Front-end.
 *
 * Apenas conecta as partes: menu, tema e roteador. A lógica de cada parte
 * fica em seu próprio módulo (core/, components/, views/).
 */
import { NAV_SECTIONS, APP_NAME } from './config/navigation.js';
import { renderNavigation, setActiveItem, closeMobileSidebar } from './core/sidebar.js';
import { initThemeToggle } from './core/theme.js';
import { startRouter } from './core/router.js';

const elements = {
    sidebar: document.getElementById('app-sidebar'),
    nav: document.getElementById('app-nav'),
    pageTitle: document.getElementById('page-title'),
    content: document.getElementById('app-content'),
    themeToggle: document.getElementById('theme-toggle'),
};

/** Atualiza a interface após cada troca de página. */
function handleRouteChange(module) {
    const title = module ? module.label : 'Página não encontrada';

    elements.pageTitle.textContent = title;
    document.title = `${title} · ${APP_NAME}`;
    setActiveItem(elements.nav, module ? module.path : null);
    closeMobileSidebar(elements.sidebar);
}

renderNavigation(elements.nav, NAV_SECTIONS);
initThemeToggle(elements.themeToggle);
startRouter({ container: elements.content, onRouteChange: handleRouteChange });
