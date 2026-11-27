/**
 * module-placeholder.js — Visualização genérica para módulos ainda não implementados.
 *
 * Reutilizada por todos os módulos que ainda não têm uma view própria,
 * evitando criar um arquivo quase idêntico para cada um. Quando um módulo
 * for desenvolvido, ele ganha seu próprio arquivo em views/ e é registrado
 * em core/router.js.
 */
import { pageHeader, card, emptyState } from '../components/ui.js';

/**
 * @param {{module: object}} context  módulo atual (de config/navigation.js)
 * @returns {string} HTML da página
 */
export function render({ module }) {
    return `
        ${pageHeader({ description: module.description })}

        ${card({
            bodyHtml: emptyState({
                icon: 'bi-hourglass-split',
                title: 'Módulo em preparação',
                text: `O módulo "${module.label}" será desenvolvido em uma etapa futura, após definição e aprovação de suas regras.`,
            }),
        })}`;
}
