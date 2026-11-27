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
 * @param {object} options
 * @param {string} options.label
 * @param {string} options.value         valor já formatado para exibição
 * @param {string} options.icon
 * @param {'income'|'expense'|'warning'} [options.variant]  cor do ícone
 * @param {'positive'|'negative'} [options.tone]             cor do valor (por significado)
 * @param {string} [options.hint]        texto auxiliar abaixo do valor
 * @param {string} [options.footerHtml]  HTML já gerado por estes componentes (ex.: trendIndicator)
 * @param {boolean} [options.loading]    exibe skeleton no lugar do valor
 */
export function statCard({ label, value, icon: iconName, variant = '', tone = '', hint = '', footerHtml = '', loading = false }) {
    const variantClass = ['income', 'expense', 'warning'].includes(variant)
        ? ` stat-card__icon--${variant}`
        : '';
    const toneClass = ['positive', 'negative'].includes(tone) ? ` stat-card__value--${tone}` : '';

    const valueHtml = loading
        ? skeleton({ width: '60%', height: '1.9rem' })
        : `<p class="stat-card__value${toneClass}">${escapeHtml(value)}</p>`;
    const hintHtml = loading
        ? skeleton({ width: '45%', height: '0.85rem' })
        : `${hint ? `<span class="stat-card__hint">${escapeHtml(hint)}</span>` : ''}${footerHtml}`;

    return `
        <section class="gf-card stat-card"${loading ? ' aria-busy="true"' : ''}>
            <div class="stat-card__top">
                <span class="stat-card__label">${escapeHtml(label)}</span>
                <span class="stat-card__icon${variantClass}">${icon(iconName)}</span>
            </div>
            ${valueHtml}
            ${hintHtml}
        </section>`;
}

/**
 * Estado vazio (sem dados, erro ou módulo ainda não implementado).
 * @param {{icon: string, title: string, text?: string, actionHtml?: string}} options
 *        actionHtml: HTML já gerado (ex.: botão "Tentar novamente")
 */
export function emptyState({ icon: iconName, title, text = '', actionHtml = '' }) {
    return `
        <div class="empty-state">
            <span class="empty-state__icon">${icon(iconName)}</span>
            <h3 class="empty-state__title">${escapeHtml(title)}</h3>
            ${text ? `<p class="empty-state__text">${escapeHtml(text)}</p>` : ''}
            ${actionHtml ? `<div class="empty-state__action">${actionHtml}</div>` : ''}
        </div>`;
}

/**
 * Aviso de que a tela exibe somente conteúdo demonstrativo.
 * @param {string} text
 * @param {{variant?: 'info'|'warning'}} [options]  "warning" dá mais destaque ao aviso
 */
export function demoNotice(text, { variant = 'info' } = {}) {
    const isWarning = variant === 'warning';
    return `
        <div class="demo-notice${isWarning ? ' demo-notice--warning' : ''}" role="note">
            ${icon(isWarning ? 'bi-exclamation-circle' : 'bi-info-circle')}
            <span>${escapeHtml(text)}</span>
        </div>`;
}

/**
 * Bloco de carregamento (skeleton).
 * @param {{width?: string, height?: string}} [options] medidas CSS
 */
export function skeleton({ width = '100%', height = '1rem' } = {}) {
    const safe = (value) => (/^[\d.]+(%|rem|px|em)$/.test(value) ? value : '100%');
    return `<span class="skeleton" style="width:${safe(width)};height:${safe(height)}" aria-hidden="true"></span>`;
}

/**
 * Indicador de variação percentual em relação ao período anterior.
 *
 * A cor depende do SIGNIFICADO do indicador, não do sinal: para receitas,
 * aumentar é favorável; para despesas, aumentar é desfavorável.
 *
 * @param {object} options
 * @param {number|null} options.percent       variação já calculada pela API (null = sem base)
 * @param {boolean} options.higherIsBetter    true se aumento for favorável
 * @param {string} options.comparisonLabel    ex.: "outubro"
 * @param {string} options.formattedPercent   percentual absoluto formatado (ex.: "5,0%")
 */
export function trendIndicator({ percent, higherIsBetter, comparisonLabel, formattedPercent = '' }) {
    if (percent === null || percent === undefined) {
        return `<span class="trend trend--neutral">Sem base de comparação com ${escapeHtml(comparisonLabel)}</span>`;
    }

    if (percent === 0) {
        return `<span class="trend trend--neutral">${icon('bi-dash')} Sem variação em relação a ${escapeHtml(comparisonLabel)}</span>`;
    }

    const increased = percent > 0;
    const favorable = increased === higherIsBetter;
    const toneClass = favorable ? 'trend--good' : 'trend--bad';
    const directionText = increased ? 'Aumento de' : 'Redução de';

    return `
        <span class="trend ${toneClass}">
            ${icon(increased ? 'bi-arrow-up-short' : 'bi-arrow-down-short')}
            <span class="visually-hidden">${directionText}</span>
            ${escapeHtml(formattedPercent)} vs. ${escapeHtml(comparisonLabel)}
            <span class="visually-hidden">(${favorable ? 'favorável' : 'desfavorável'})</span>
        </span>`;
}

/**
 * Lista de movimentações.
 * @param {Array<{dateLabel: string, description: string, category: string, amountLabel: string, kind: 'receita'|'despesa'}>} items
 *        todos os textos já formatados para exibição
 */
export function transactionList(items) {
    const rows = items.map((item) => {
        const isIncome = item.kind === 'receita';
        return `
            <li class="transaction">
                <span class="transaction__icon transaction__icon--${isIncome ? 'income' : 'expense'}">
                    ${icon(isIncome ? 'bi-arrow-down-left' : 'bi-arrow-up-right')}
                </span>
                <span class="transaction__main">
                    <span class="transaction__description">${escapeHtml(item.description)}</span>
                    <span class="transaction__meta">${escapeHtml(item.dateLabel)} · ${escapeHtml(item.category)}</span>
                </span>
                <span class="transaction__amount transaction__amount--${isIncome ? 'income' : 'expense'}">
                    <span class="visually-hidden">${isIncome ? 'Receita' : 'Despesa'}:</span>
                    ${isIncome ? '+' : '−'} ${escapeHtml(item.amountLabel)}
                </span>
            </li>`;
    }).join('');

    return `<ul class="transaction-list">${rows}</ul>`;
}

/**
 * Seletor de período mensal (anterior / mês atual / próximo).
 * Os botões usam data-action para que a view trate os cliques. O botão
 * "Este mês" existe sempre e é apenas ocultado, para que a view atualize
 * o seletor sem recriar os botões (preserva o foco do teclado).
 * @param {{label: string, isCurrent: boolean}} options
 */
export function periodSelector({ label, isCurrent }) {
    return `
        <div class="period-selector" role="group" aria-label="Período">
            <button type="button" class="btn-icon" data-action="previous-month" aria-label="Mês anterior" title="Mês anterior">
                ${icon('bi-chevron-left')}
            </button>
            <span class="period-selector__label" aria-live="polite">${escapeHtml(label)}</span>
            <button type="button" class="btn-icon" data-action="next-month" aria-label="Próximo mês" title="Próximo mês">
                ${icon('bi-chevron-right')}
            </button>
            <button type="button" class="btn btn-sm btn-outline-secondary period-selector__today" data-action="current-month"${isCurrent ? ' hidden' : ''}>Este mês</button>
        </div>`;
}
