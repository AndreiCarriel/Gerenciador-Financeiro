/**
 * charts.js — Gráficos da aplicação (Chart.js 4, carregado via CDN no index.html).
 *
 * Responsabilidades:
 *  - Criar gráficos com as cores do tema atual (lidas das variáveis CSS --gf-*).
 *  - Redesenhar automaticamente os gráficos quando o tema claro/escuro muda.
 *  - Se a biblioteca não carregar (CDN indisponível, bloqueio etc.), exibir uma
 *    mensagem no espaço do gráfico sem quebrar o restante da página.
 *
 * Os gráficos recebem valores já calculados pela API; aqui eles só são desenhados.
 */
import { emptyState } from './ui.js';
import { formatCompactCurrency } from '../core/format.js';

/** Gráficos ativos na tela, para redesenhar na troca de tema. */
const activeCharts = new Set();
let themeObserver = null;

/** A biblioteca Chart.js foi carregada? */
function isChartLibraryAvailable() {
    return typeof window !== 'undefined' && typeof window.Chart === 'function';
}

/** Cores do tema atual, lidas das variáveis CSS. */
function themeColors() {
    const styles = getComputedStyle(document.documentElement);
    const read = (name) => styles.getPropertyValue(name).trim();
    return {
        text: read('--gf-text'),
        muted: read('--gf-text-muted'),
        border: read('--gf-border'),
        surface: read('--gf-surface'),
        income: read('--gf-income'),
        expense: read('--gf-expense'),
    };
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Observa a troca de tema (atributo data-bs-theme) e redesenha os gráficos. */
function ensureThemeObserver() {
    if (themeObserver) return;
    themeObserver = new MutationObserver(() => {
        activeCharts.forEach((managed) => managed.redraw());
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bs-theme'] });
}

function renderUnavailable(container) {
    container.innerHTML = emptyState({
        icon: 'bi-exclamation-triangle',
        title: 'Gráfico indisponível',
        text: 'Não foi possível carregar a biblioteca de gráficos. Os demais dados da página continuam disponíveis.',
    });
}

/**
 * Cria um gráfico gerenciado dentro de `container`.
 * @param {HTMLElement} container
 * @param {(colors: object) => object} buildConfig  monta a configuração do Chart.js com as cores do tema
 * @param {string} ariaLabel  descrição do gráfico para leitores de tela
 * @returns {{destroy: () => void}}
 */
function createManagedChart(container, buildConfig, ariaLabel) {
    if (!isChartLibraryAvailable()) {
        renderUnavailable(container);
        return { destroy() {} };
    }

    ensureThemeObserver();
    container.innerHTML = '<div class="chart-area"><canvas role="img"></canvas></div>';
    const canvas = container.querySelector('canvas');
    canvas.setAttribute('aria-label', ariaLabel);

    const Chart = window.Chart;
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;

    let chart = null;
    const managed = {
        redraw() {
            chart?.destroy();
            const config = buildConfig(themeColors());
            if (prefersReducedMotion()) config.options = { ...config.options, animation: false };
            chart = new Chart(canvas, config);
        },
        destroy() {
            chart?.destroy();
            chart = null;
            activeCharts.delete(managed);
        },
    };

    try {
        managed.redraw();
    } catch (error) {
        console.error('Erro ao desenhar gráfico:', error);
        managed.destroy();
        renderUnavailable(container);
        return { destroy() {} };
    }

    activeCharts.add(managed);
    return { destroy: () => managed.destroy() };
}

/**
 * Gráfico de barras: receitas × despesas por mês.
 * @param {HTMLElement} container
 * @param {{labels: string[], receitas: number[], despesas: number[], tooltipValues: {receitas: string[], despesas: string[]}}} data
 *        tooltipValues: valores já formatados para exibição ("R$ 1.234,56")
 */
export function renderIncomeExpenseChart(container, data) {
    return createManagedChart(container, (colors) => ({
        type: 'bar',
        data: {
            labels: data.labels,
            datasets: [
                { label: 'Receitas', data: data.receitas, backgroundColor: colors.income, borderRadius: 6, maxBarThickness: 28 },
                { label: 'Despesas', data: data.despesas, backgroundColor: colors.expense, borderRadius: 6, maxBarThickness: 28 },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: colors.text, usePointStyle: true, pointStyle: 'rectRounded', boxWidth: 10, padding: 16 },
                },
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const values = ctx.datasetIndex === 0 ? data.tooltipValues.receitas : data.tooltipValues.despesas;
                            return ` ${ctx.dataset.label}: ${values[ctx.dataIndex]}`;
                        },
                    },
                },
            },
            scales: {
                x: { grid: { display: false }, ticks: { color: colors.muted }, border: { color: colors.border } },
                y: {
                    beginAtZero: true,
                    grid: { color: colors.border },
                    border: { display: false },
                    ticks: { color: colors.muted, maxTicksLimit: 6, callback: (value) => formatCompactCurrency(value) },
                },
            },
        },
    }), 'Gráfico de barras com receitas e despesas dos últimos seis meses');
}

/**
 * Gráfico de rosca: despesas por categoria.
 * @param {HTMLElement} container
 * @param {{labels: string[], values: number[], colors: string[], tooltipValues: string[]}} data
 */
export function renderCategoryChart(container, data) {
    return createManagedChart(container, (colors) => ({
        type: 'doughnut',
        data: {
            labels: data.labels,
            datasets: [{
                data: data.values,
                backgroundColor: data.colors,
                borderColor: colors.surface,
                borderWidth: 2,
                hoverOffset: 6,
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '68%',
            plugins: {
                legend: { display: false }, // a legenda é exibida em HTML, ao lado do gráfico
                tooltip: { callbacks: { label: (ctx) => ` ${ctx.label}: ${data.tooltipValues[ctx.dataIndex]}` } },
            },
        },
    }), 'Gráfico de rosca com a distribuição das despesas por categoria');
}
