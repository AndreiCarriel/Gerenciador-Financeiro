/**
 * not-found.js — Exibida quando a rota da URL não corresponde a nenhum módulo.
 */
import { card, emptyState } from '../components/ui.js';
import { DEFAULT_PATH } from '../config/navigation.js';

export function render() {
    return `
        ${card({
            bodyHtml: `
                ${emptyState({
                    icon: 'bi-compass',
                    title: 'Não encontramos esta página',
                    text: 'O endereço acessado não corresponde a nenhum módulo da plataforma.',
                })}
                <div class="text-center">
                    <a class="btn btn-primary" href="#${DEFAULT_PATH}">Ir para o Dashboard</a>
                </div>`,
        })}`;
}
