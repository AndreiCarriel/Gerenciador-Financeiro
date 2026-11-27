/**
 * navigation.js — Fonte única dos módulos da aplicação.
 *
 * O menu lateral, o título do cabeçalho e as rotas são gerados a partir
 * desta lista. Para adicionar ou renomear um módulo, altere apenas aqui.
 *
 * Campos de cada módulo:
 *   id          identificador interno (também usado para localizar a view)
 *   path        rota exibida na URL (#/path)
 *   label       nome exibido no menu e no título
 *   icon        classe do Bootstrap Icons
 *   description texto curto exibido abaixo do título da página
 */

export const NAV_SECTIONS = [
    {
        title: 'Visão geral',
        items: [
            {
                id: 'dashboard',
                path: '/dashboard',
                label: 'Dashboard',
                icon: 'bi-grid-1x2',
                description: 'Visão consolidada da sua situação financeira.',
            },
        ],
    },
    {
        title: 'Gestão',
        items: [
            {
                id: 'contas',
                path: '/contas',
                label: 'Contas financeiras',
                icon: 'bi-bank',
                description: 'Contas e carteiras onde seu dinheiro está.',
            },
            {
                id: 'movimentacoes',
                path: '/movimentacoes',
                label: 'Movimentações',
                icon: 'bi-arrow-left-right',
                description: 'Registro e histórico de receitas e despesas.',
            },
            {
                id: 'cartoes',
                path: '/cartoes',
                label: 'Cartões de crédito',
                icon: 'bi-credit-card',
                description: 'Acompanhamento dos seus cartões de crédito.',
            },
            {
                id: 'categorias',
                path: '/categorias',
                label: 'Categorias',
                icon: 'bi-tags',
                description: 'Organização das receitas e despesas por categoria.',
            },
        ],
    },
    {
        title: 'Planejamento',
        items: [
            {
                id: 'orcamentos',
                path: '/orcamentos',
                label: 'Orçamentos',
                icon: 'bi-pie-chart',
                description: 'Limites de gastos e acompanhamento do orçamento.',
            },
            {
                id: 'investimentos',
                path: '/investimentos',
                label: 'Investimentos',
                icon: 'bi-graph-up-arrow',
                description: 'Acompanhamento dos seus investimentos.',
            },
            {
                id: 'planejamento',
                path: '/planejamento',
                label: 'Planejamento',
                icon: 'bi-calendar-check',
                description: 'Planejamento financeiro de médio e longo prazo.',
            },
        ],
    },
    {
        title: 'Análise',
        items: [
            {
                id: 'relatorios',
                path: '/relatorios',
                label: 'Relatórios',
                icon: 'bi-file-earmark-bar-graph',
                description: 'Relatórios e comparações entre períodos.',
            },
        ],
    },
    {
        title: 'Sistema',
        placement: 'bottom', // exibida no rodapé do menu
        items: [
            {
                id: 'configuracoes',
                path: '/configuracoes',
                label: 'Configurações',
                icon: 'bi-gear',
                description: 'Preferências da plataforma e da sua conta.',
            },
        ],
    },
];

/** Lista plana de todos os módulos (útil para o roteador). */
export const NAV_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);

/** Rota aberta quando a URL não indica nenhuma. */
export const DEFAULT_PATH = '/dashboard';

/** Nome da aplicação, usado no título da aba do navegador. */
export const APP_NAME = 'Gerenciador Financeiro';
