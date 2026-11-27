/**
 * dashboard.js — Visualização demonstrativa do Dashboard.
 *
 * Exibe apenas a ESTRUTURA visual (indicadores e painéis). Nenhum valor
 * é calculado nem inventado: os indicadores mostram "—" até que a API
 * forneça os dados em etapa futura.
 */
import { pageHeader, statCard, card, emptyState, demoNotice } from '../components/ui.js';

const NO_DATA = '—';

/**
 * @param {{module: object}} context  módulo atual (de config/navigation.js)
 * @returns {string} HTML da página
 */
export function render({ module }) {
    const indicators = [
        { label: 'Saldo atual', icon: 'bi-wallet2' },
        { label: 'Receitas do mês', icon: 'bi-arrow-down-circle', variant: 'income' },
        { label: 'Despesas do mês', icon: 'bi-arrow-up-circle', variant: 'expense' },
        { label: 'Orçamento utilizado', icon: 'bi-pie-chart', variant: 'warning' },
    ];

    const indicatorsHtml = indicators
        .map((item) => `
            <div class="col-12 col-sm-6 col-xl-3">
                ${statCard({ ...item, value: NO_DATA, hint: 'Aguardando dados' })}
            </div>`)
        .join('');

    return `
        ${pageHeader({
            description: module.description,
            actionsHtml: '<span class="badge-demo">Demonstração</span>',
        })}

        ${demoNotice('Esta é uma visualização demonstrativa da estrutura do Dashboard. Os indicadores serão preenchidos com dados reais quando o Back-end for implementado.')}

        <div class="row g-3 g-lg-4 mb-3 mb-lg-4">
            ${indicatorsHtml}
        </div>

        <div class="row g-3 g-lg-4">
            <div class="col-12 col-lg-8">
                ${card({
                    title: 'Evolução financeira',
                    bodyHtml: emptyState({
                        icon: 'bi-bar-chart-line',
                        title: 'Gráfico ainda não disponível',
                        text: 'Esta área exibirá a evolução de receitas e despesas ao longo do tempo.',
                    }),
                })}
            </div>
            <div class="col-12 col-lg-4">
                ${card({
                    title: 'Últimas movimentações',
                    bodyHtml: emptyState({
                        icon: 'bi-inbox',
                        title: 'Nenhuma movimentação',
                        text: 'As movimentações registradas aparecerão aqui.',
                    }),
                })}
            </div>
        </div>`;
}
