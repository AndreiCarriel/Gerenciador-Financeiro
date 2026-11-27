/**
 * sidebar.js — Menu lateral.
 *
 * Gera os itens do menu a partir de config/navigation.js, marca o item
 * ativo e fecha o menu recolhido (offcanvas) no celular após a navegação.
 */
import { escapeHtml, icon } from '../components/ui.js';

/**
 * Renderiza as seções e links do menu.
 * @param {HTMLElement} container  elemento <nav> do menu
 * @param {Array} sections         NAV_SECTIONS
 */
export function renderNavigation(container, sections) {
    container.innerHTML = sections
        .map((section) => {
            const sectionClass = section.placement === 'bottom'
                ? 'nav-section nav-section--bottom'
                : 'nav-section';

            const links = section.items
                .map((item) => `
                    <li>
                        <a class="nav-link-item"
                           href="#${escapeHtml(item.path)}"
                           data-path="${escapeHtml(item.path)}"
                           title="${escapeHtml(item.label)}">
                            ${icon(item.icon)}
                            <span class="nav-link-item__label">${escapeHtml(item.label)}</span>
                        </a>
                    </li>`)
                .join('');

            return `
                <div class="${sectionClass}">
                    <span class="nav-section__title">${escapeHtml(section.title)}</span>
                    <ul class="nav-list">${links}</ul>
                </div>`;
        })
        .join('');
}

/**
 * Destaca o item correspondente à rota atual.
 * @param {HTMLElement} container
 * @param {string|null} path
 */
export function setActiveItem(container, path) {
    container.querySelectorAll('.nav-link-item').forEach((link) => {
        const isActive = link.dataset.path === path;
        link.classList.toggle('is-active', isActive);

        if (isActive) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });
}

/**
 * Fecha o menu recolhido do celular, se estiver aberto.
 * Em telas maiores o offcanvas não está ativo e a chamada não tem efeito.
 * @param {HTMLElement} sidebarEl
 */
export function closeMobileSidebar(sidebarEl) {
    const offcanvas = window.bootstrap?.Offcanvas.getInstance(sidebarEl);
    offcanvas?.hide();
}
