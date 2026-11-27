/**
 * router.js — Roteamento das páginas no navegador (hash routing).
 *
 * As rotas usam o formato #/modulo (ex.: index.html#/movimentacoes).
 * Motivo da escolha: funciona em qualquer servidor estático, sem exigir
 * regras de reescrita de URL no Apache (nenhuma configuração de ambiente).
 *
 * Contrato de uma view (módulo em views/):
 *   render({ module })            obrigatório: devolve o HTML (ou Promise de HTML)
 *   mount({ container, module })  opcional: chamado após inserir o HTML, para ligar
 *                                 eventos e carregar dados; pode devolver uma
 *                                 função de limpeza, executada ao sair da página
 */
import { NAV_ITEMS, DEFAULT_PATH } from '../config/navigation.js';
import * as dashboardView from '../views/dashboard.js';
import * as placeholderView from '../views/module-placeholder.js';
import * as notFoundView from '../views/not-found.js';
import { emptyState, card } from '../components/ui.js';

/**
 * Views específicas por módulo (id → view).
 * Módulos ausentes aqui usam a view genérica de "módulo em preparação".
 */
const VIEWS = {
    dashboard: dashboardView,
};

/** Extrai o caminho da URL: "#/contas" → "/contas". */
function currentPath() {
    const path = window.location.hash.replace(/^#/, '');
    return path || null;
}

function findModule(path) {
    return NAV_ITEMS.find((item) => item.path === path) ?? null;
}

/**
 * Inicia o roteador.
 * @param {{container: HTMLElement, onRouteChange: (module: object|null) => void}} options
 *        container      área onde as páginas são renderizadas
 *        onRouteChange  chamado após cada navegação (atualiza título, menu etc.)
 */
export function startRouter({ container, onRouteChange }) {
    let renderSequence = 0;
    let isFirstRender = true;
    let cleanupCurrentView = null;

    /** Executa a limpeza da view anterior (gráficos, eventos etc.). */
    function cleanupView() {
        try {
            cleanupCurrentView?.();
        } catch (error) {
            console.error('Erro ao finalizar a página anterior:', error);
        }
        cleanupCurrentView = null;
    }

    async function handleRoute() {
        const path = currentPath();

        if (!path) {
            // Sem rota: redireciona para o padrão sem criar entrada extra no histórico.
            window.location.replace(`#${DEFAULT_PATH}`);
            return;
        }

        const module = findModule(path);
        const view = module ? (VIEWS[module.id] ?? placeholderView) : notFoundView;
        const sequence = ++renderSequence;

        let html;
        let rendered = false;
        try {
            html = await view.render({ module });
            rendered = true;
        } catch (error) {
            console.error('Erro ao renderizar a página:', error);
            html = card({
                bodyHtml: emptyState({
                    icon: 'bi-exclamation-triangle',
                    title: 'Não foi possível carregar esta página',
                    text: 'Tente novamente em instantes.',
                }),
            });
        }

        // Ignora renderizações antigas caso o usuário tenha navegado de novo.
        if (sequence !== renderSequence) return;

        cleanupView();
        container.innerHTML = html;
        onRouteChange(module);

        if (rendered && typeof view.mount === 'function') {
            try {
                const cleanup = view.mount({ container, module });
                cleanupCurrentView = typeof cleanup === 'function' ? cleanup : null;
            } catch (error) {
                console.error('Erro ao iniciar a página:', error);
            }
        }

        if (!isFirstRender) {
            // Leva o foco ao conteúdo (acessibilidade) e volta ao topo.
            container.focus({ preventScroll: true });
            window.scrollTo({ top: 0 });
        }
        isFirstRender = false;
    }

    window.addEventListener('hashchange', handleRoute);
    handleRoute();
}
