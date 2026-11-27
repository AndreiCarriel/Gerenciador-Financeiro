/**
 * ui.js — Componentes visuais reutilizáveis.
 *
 * Cada função recebe dados e devolve uma string HTML. Todo texto é escapado
 * com escapeHtml(), pois no futuro estes componentes exibirão dados vindos
 * da API — isso previne XSS desde o início.
 *
 * Os estilos correspondentes estão em assets/css/components.css.
 */

const HTML_ESCAPES = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
};

/** Escapa caracteres especiais de HTML. */
export function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

/** Aceita somente nomes de ícone do Bootstrap Icons (ex.: "bi-bank"). */
function iconClass(icon) {
    return /^bi-[a-z0-9-]+$/.test(icon ?? '') ? icon : 'bi-circle';
}

/** Ícone decorativo (ignorado por leitores de tela). */
export function icon(name) {
    return `<i class="bi ${iconClass(name)}" aria-hidden="true"></i>`;
}

/**
 * Cabeçalho do conteúdo: descrição e área opcional de ações.
 *
 * O título da página já é exibido no cabeçalho superior (#page-title);
 * por isso o título aqui é opcional, para uso em seções internas,
 * evitando repetir o mesmo título duas vezes na tela.
 *
 * @param {{title?: string, description?: string, icon?: string, actionsHtml?: string}} options
 */
export function pageHeader({ title = '', description = '', icon: iconName, actionsHtml = '' }) {
    return `
        <div class="page-header">
            <div>
                ${title ? `<h2 class="page-header__title">${iconName ? icon(iconName) : ''}${escapeHtml(title)}</h2>` : ''}
                ${description ? `<p class="page-header__description">${escapeHtml(description)}</p>` : ''}
            </div>
            ${actionsHtml ? `<div class="page-header__actions">${actionsHtml}</div>` : ''}
        </div>`;
}

/**
 * Cartão/painel de conteúdo.
 * @param {{title?: string, bodyHtml: string, headerExtraHtml?: string}} options
 *        bodyHtml/headerExtraHtml devem ser HTML já gerado por estes componentes.
 */
export function card({ title = '', bodyHtml, headerExtraHtml = '' }) {
    const header = title || headerExtraHtml
        ? `<div class="gf-card__header">
               ${title ? `<h3 class="gf-card__title">${escapeHtml(title)}</h3>` : ''}
               ${headerExtraHtml}
           </div>`
        : '';

    return `<section class="gf-card">${header}${bodyHtml}</section>`;
}

/**
 * Indicador numérico (ex.: saldo, receitas do mês).
 * @param {{label: string, value: string, icon: string, variant?: 'income'|'expense'|'warning', hint?: string}} options
 */
export function statCard({ label, value, icon: iconName, variant = '', hint = '' }) {
    const variantClass = ['income', 'expense', 'warning'].includes(variant)
        ? ` stat-card__icon--${variant}`
        : '';

    return `
        <section class="gf-card stat-card">
            <div class="stat-card__top">
                <span class="stat-card__label">${escapeHtml(label)}</span>
                <span class="stat-card__icon${variantClass}">${icon(iconName)}</span>
            </div>
            <p class="stat-card__value">${escapeHtml(value)}</p>
            ${hint ? `<span class="stat-card__hint">${escapeHtml(hint)}</span>` : ''}
        </section>`;
}

/**
 * Estado vazio (sem dados ou módulo ainda não implementado).
 * @param {{icon: string, title: string, text?: string}} options
 */
export function emptyState({ icon: iconName, title, text = '' }) {
    return `
        <div class="empty-state">
            <span class="empty-state__icon">${icon(iconName)}</span>
            <h3 class="empty-state__title">${escapeHtml(title)}</h3>
            ${text ? `<p class="empty-state__text">${escapeHtml(text)}</p>` : ''}
        </div>`;
}

/** Aviso de que a tela exibe somente conteúdo demonstrativo. */
export function demoNotice(text) {
    return `
        <div class="demo-notice" role="note">
            ${icon('bi-info-circle')}
            <span>${escapeHtml(text)}</span>
        </div>`;
}
