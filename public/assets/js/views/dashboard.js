/**
 * dashboard.js — Tela do Dashboard.
 *
 * Fluxo:
 *   render()  → estrutura fixa da página (cabeçalho, seletor de período, aviso)
 *   mount()   → liga os botões e carrega os dados do período selecionado
 *   (retorno de mount) → limpeza ao sair da página (gráficos e eventos)
 *
 * Esta view NÃO calcula valores financeiros: ela apenas exibe o que o
 * serviço (services/dashboard-service.js) devolve no formato do contrato da API.
 * O saldo atual permanece sem cálculo até que sua regra seja definida.
 */
import {
    card,
    demoNotice,
    emptyState,
    escapeHtml,
    pageHeader,
    periodSelector,
    skeleton,
    statCard,
    transactionList,
    trendIndicator,
} from '../components/ui.js';
import { renderCategoryChart, renderIncomeExpenseChart } from '../components/charts.js';
import { getDashboard } from '../services/dashboard-service.js';
import { currentYearMonth, monthRange, shiftYearMonth } from '../core/period.js';
import {
    decimalSign,
    decimalToDisplayNumber,
    formatCurrency,
    formatMonthName,
    formatMonthYear,
    formatPercent,
    formatShortDate,
    formatShortMonth,
} from '../core/format.js';

const NO_VALUE = '—';
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const FALLBACK_CATEGORY_COLOR = '#94a3b8';

// ---------- Estrutura fixa ----------

/**
 * @param {{module: object}} context  módulo atual (de config/navigation.js)
 * @returns {string} HTML da página
 */
export function render({ module }) {
    const yearMonth = currentYearMonth();

    return `
        ${pageHeader({
            description: module.description,
            actionsHtml: periodSelector({ label: formatMonthYear(yearMonth), isCurrent: true }),
        })}

        ${demoNotice(
            'Todos os valores apresentados nesta página são fictícios e utilizados apenas para demonstração. Nenhum dado real é utilizado.',
            { variant: 'warning' },
        )}

        <div data-region="dashboard-data"></div>`;
}

// ---------- Blocos dinâmicos ----------

function balanceCard() {
    // Regra do saldo ainda não definida: nenhum cálculo é feito.
    return statCard({
        label: 'Saldo atual',
        value: NO_VALUE,
        icon: 'bi-wallet2',
        hint: 'Regra de cálculo pendente de definição',
    });
}

function loadingHtml() {
    const loadingCard = (label, iconName, variant) => statCard({ label, icon: iconName, variant, loading: true });

    return `
        <div class="row g-3 g-lg-4 mb-3 mb-lg-4">
            <div class="col-12 col-sm-6 col-xl-3">${balanceCard()}</div>
            <div class="col-12 col-sm-6 col-xl-3">${loadingCard('Receitas', 'bi-arrow-down-circle', 'income')}</div>
            <div class="col-12 col-sm-6 col-xl-3">${loadingCard('Despesas', 'bi-arrow-up-circle', 'expense')}</div>
            <div class="col-12 col-sm-6 col-xl-3">${loadingCard('Resultado do período', 'bi-calculator')}</div>
        </div>
        <div class="row g-3 g-lg-4 mb-3 mb-lg-4">
            <div class="col-12 col-xl-8">${card({ title: 'Receitas × Despesas', bodyHtml: skeleton({ height: '260px' }) })}</div>
            <div class="col-12 col-xl-4">${card({ title: 'Despesas por categoria', bodyHtml: skeleton({ height: '260px' }) })}</div>
        </div>
        ${card({
            title: 'Últimas movimentações',
            bodyHtml: Array.from({ length: 3 }, () => `<div class="mb-3">${skeleton({ height: '2.5rem' })}</div>`).join(''),
        })}`;
}

function errorHtml() {
    return card({
        bodyHtml: emptyState({
            icon: 'bi-exclamation-triangle',
            title: 'Não foi possível carregar o Dashboard',
            text: 'Ocorreu um erro ao buscar os dados do período. Verifique sua conexão e tente novamente.',
            actionHtml: '<button type="button" class="btn btn-primary" data-action="retry">Tentar novamente</button>',
        }),
    });
}

/** Rótulo do mês de comparação: "outubro" ou, se mudar o ano, "dezembro de 2025". */
function comparisonLabel(yearMonth) {
    const previous = shiftYearMonth(yearMonth, -1);
    return previous.slice(0, 4) === yearMonth.slice(0, 4)
        ? formatMonthName(previous)
        : formatMonthYear(previous).toLowerCase();
}

function trend(percent, higherIsBetter, yearMonth) {
    return trendIndicator({
        percent,
        higherIsBetter,
        comparisonLabel: comparisonLabel(yearMonth),
        formattedPercent: percent === null ? '' : formatPercent(Math.abs(percent)),
    });
}

function summaryHtml(resumo, yearMonth) {
    const resultSign = decimalSign(resumo.resultado.valor);

    return `
        <div class="row g-3 g-lg-4 mb-3 mb-lg-4">
            <div class="col-12 col-sm-6 col-xl-3">${balanceCard()}</div>
            <div class="col-12 col-sm-6 col-xl-3">
                ${statCard({
                    label: 'Receitas',
                    value: formatCurrency(resumo.receitas.valor),
                    icon: 'bi-arrow-down-circle',
                    variant: 'income',
                    footerHtml: trend(resumo.receitas.variacao_percentual, true, yearMonth),
                })}
            </div>
            <div class="col-12 col-sm-6 col-xl-3">
                ${statCard({
                    label: 'Despesas',
                    value: formatCurrency(resumo.despesas.valor),
                    icon: 'bi-arrow-up-circle',
                    variant: 'expense',
                    footerHtml: trend(resumo.despesas.variacao_percentual, false, yearMonth),
                })}
            </div>
            <div class="col-12 col-sm-6 col-xl-3">
                ${statCard({
                    label: 'Resultado do período',
                    value: formatCurrency(resumo.resultado.valor),
                    icon: 'bi-calculator',
                    tone: resultSign > 0 ? 'positive' : resultSign < 0 ? 'negative' : '',
                    hint: 'Receitas menos despesas do período',
                })}
            </div>
        </div>`;
}

/**
 * Tabela com os mesmos valores do gráfico de barras, visível apenas para
 * leitores de tela (o gráfico em canvas não expõe os valores).
 */
function evolutionTableHtml(evolution) {
    const rows = evolution.map((m) => `
        <tr>
            <th scope="row">${escapeHtml(formatMonthYear(m.mes))}</th>
            <td>${escapeHtml(formatCurrency(m.receitas))}</td>
            <td>${escapeHtml(formatCurrency(m.despesas))}</td>
        </tr>`).join('');

    return `
        <table class="visually-hidden">
            <caption>Receitas e despesas por mês</caption>
            <thead><tr><th scope="col">Mês</th><th scope="col">Receitas</th><th scope="col">Despesas</th></tr></thead>
            <tbody>${rows}</tbody>
        </table>`;
}

function evolutionBodyHtml(evolution) {
    const hasData = evolution.some((m) => decimalSign(m.receitas) !== 0 || decimalSign(m.despesas) !== 0);
    return hasData
        ? `<div data-chart="evolution" class="chart-container--tall"></div>${evolutionTableHtml(evolution)}`
        : emptyState({
            icon: 'bi-bar-chart-line',
            title: 'Sem movimentações nos últimos 6 meses',
            text: 'O gráfico será exibido quando houver receitas ou despesas no período.',
        });
}

const safeColor = (color) => (HEX_COLOR.test(color) ? color : FALLBACK_CATEGORY_COLOR);

function categoriesBodyHtml(categories) {
    if (categories.length === 0) {
        return emptyState({
            icon: 'bi-pie-chart',
            title: 'Nenhuma despesa no período',
            text: 'A distribuição por categoria aparecerá quando houver despesas.',
        });
    }

    const legend = categories.map((c) => `
        <li class="chart-legend__item">
            <span class="chart-legend__swatch" style="background:${safeColor(c.cor)}" aria-hidden="true"></span>
            <span class="chart-legend__label">${escapeHtml(c.nome)}</span>
            <span class="chart-legend__value">${escapeHtml(formatCurrency(c.valor))}</span>
        </li>`).join('');

    return `
        <div data-chart="categories" class="chart-container--compact"></div>
        <ul class="chart-legend">${legend}</ul>`;
}

function latestBodyHtml(movements) {
    if (movements.length === 0) {
        return emptyState({
            icon: 'bi-inbox',
            title: 'Nenhuma movimentação neste período',
            text: 'As movimentações do mês selecionado aparecerão aqui.',
        });
    }

    return transactionList(movements.map((m) => ({
        dateLabel: formatShortDate(m.data),
        description: m.descricao,
        category: m.categoria,
        amountLabel: formatCurrency(m.valor),
        kind: m.tipo,
    })));
}

function dataHtml(data, yearMonth) {
    const evolution = data.evolucao_mensal;
    const rangeLabel = evolution.length
        ? `${formatShortMonth(evolution[0].mes)} – ${formatShortMonth(evolution[evolution.length - 1].mes)}`
        : '';

    return `
        ${summaryHtml(data.resumo, yearMonth)}
        <div class="row g-3 g-lg-4 mb-3 mb-lg-4">
            <div class="col-12 col-xl-8">
                ${card({
                    title: 'Receitas × Despesas',
                    headerExtraHtml: `<span class="gf-card__subtitle">${escapeHtml(rangeLabel)}</span>`,
                    bodyHtml: evolutionBodyHtml(evolution),
                })}
            </div>
            <div class="col-12 col-xl-4">
                ${card({
                    title: 'Despesas por categoria',
                    headerExtraHtml: `<span class="gf-card__subtitle">${escapeHtml(formatMonthYear(yearMonth))}</span>`,
                    bodyHtml: categoriesBodyHtml(data.despesas_por_categoria),
                })}
            </div>
        </div>
        ${card({
            title: 'Últimas movimentações',
            headerExtraHtml: '<a class="gf-card__link" href="#/movimentacoes">Ver todas</a>',
            bodyHtml: latestBodyHtml(data.ultimas_movimentacoes),
        })}`;
}

// ---------- Gráficos ----------

function mountCharts(region, data) {
    const charts = [];

    const evolutionEl = region.querySelector('[data-chart="evolution"]');
    if (evolutionEl) {
        const evolution = data.evolucao_mensal;
        charts.push(renderIncomeExpenseChart(evolutionEl, {
            labels: evolution.map((m) => formatShortMonth(m.mes)),
            receitas: evolution.map((m) => decimalToDisplayNumber(m.receitas)),
            despesas: evolution.map((m) => decimalToDisplayNumber(m.despesas)),
            tooltipValues: {
                receitas: evolution.map((m) => formatCurrency(m.receitas)),
                despesas: evolution.map((m) => formatCurrency(m.despesas)),
            },
        }));
    }

    const categoriesEl = region.querySelector('[data-chart="categories"]');
    if (categoriesEl) {
        const categories = data.despesas_por_categoria;
        charts.push(renderCategoryChart(categoriesEl, {
            labels: categories.map((c) => c.nome),
            values: categories.map((c) => decimalToDisplayNumber(c.valor)),
            colors: categories.map((c) => safeColor(c.cor)),
            tooltipValues: categories.map((c) => formatCurrency(c.valor)),
        }));
    }

    return charts;
}

// ---------- Ciclo de vida ----------

/**
 * Liga a interação e carrega os dados.
 * @param {{container: HTMLElement}} context
 * @returns {() => void} função de limpeza, chamada pelo roteador ao sair da página
 */
export function mount({ container }) {
    const region = container.querySelector('[data-region="dashboard-data"]');
    const periodLabel = container.querySelector('.period-selector__label');
    const currentMonthButton = container.querySelector('[data-action="current-month"]');

    const state = {
        yearMonth: currentYearMonth(),
        requestId: 0,
        charts: [],
        active: true,
    };

    const destroyCharts = () => {
        state.charts.forEach((chart) => chart.destroy());
        state.charts = [];
    };

    function updatePeriodSelector() {
        periodLabel.textContent = formatMonthYear(state.yearMonth);
        currentMonthButton.hidden = state.yearMonth === currentYearMonth();
    }

    async function load() {
        const requestId = ++state.requestId;
        const yearMonth = state.yearMonth;
        const isLatestRequest = () => state.active && requestId === state.requestId;

        updatePeriodSelector();
        destroyCharts();
        region.innerHTML = loadingHtml();
        region.setAttribute('aria-busy', 'true');

        try {
            const response = await getDashboard(monthRange(yearMonth));
            if (!isLatestRequest()) return; // o usuário já mudou de período ou de página

            region.innerHTML = dataHtml(response.data, yearMonth);
            state.charts = mountCharts(region, response.data);
        } catch (error) {
            if (!isLatestRequest()) return;
            console.error('Erro ao carregar o Dashboard:', error);
            region.innerHTML = errorHtml();
        } finally {
            if (isLatestRequest()) region.removeAttribute('aria-busy');
        }
    }

    const actions = {
        'previous-month': () => { state.yearMonth = shiftYearMonth(state.yearMonth, -1); load(); },
        'next-month': () => { state.yearMonth = shiftYearMonth(state.yearMonth, 1); load(); },
        'current-month': () => {
            state.yearMonth = currentYearMonth();
            container.querySelector('[data-action="next-month"]').focus(); // o botão clicado será ocultado
            load();
        },
        retry: () => load(),
    };

    function handleClick(event) {
        const button = event.target.closest('[data-action]');
        if (button && container.contains(button)) actions[button.dataset.action]?.();
    }

    // Se a aba ficou aberta e o mês virou, ao voltar o botão "Este mês" passa a
    // refletir o novo mês atual (o mês exibido não muda sem ação do usuário).
    function handleVisibilityChange() {
        if (document.visibilityState === 'visible') updatePeriodSelector();
    }

    container.addEventListener('click', handleClick);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    load();

    return () => {
        state.active = false;
        destroyCharts();
        container.removeEventListener('click', handleClick);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
}
