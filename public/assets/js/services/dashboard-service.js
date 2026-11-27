/**
 * dashboard-service.js — Acesso aos dados do Dashboard.
 *
 * A interface (views/dashboard.js) conversa SOMENTE com este serviço; ela
 * não sabe se os dados vêm da API real ou da simulação. Quando o Back-end
 * existir, apenas a função getDashboard muda, por exemplo:
 *
 *   const response = await fetch(`/api/v1/dashboard?inicio=${inicio}&fim=${fim}`);
 *   if (!response.ok) throw new Error(...);
 *   return response.json();
 *
 * Contrato inicial (não definitivo) aprovado para GET /api/v1/dashboard:
 *   data.periodo                 { inicio, fim }
 *   data.resumo.receitas         { valor, variacao_percentual|null }
 *   data.resumo.despesas         { valor, variacao_percentual|null }
 *   data.resumo.resultado        { valor }
 *   data.evolucao_mensal[]       { mes, receitas, despesas }   (6 meses até o mês do período)
 *   data.despesas_por_categoria[]{ categoria_id|null, nome, cor, valor }
 *   data.ultimas_movimentacoes[] { id, data, descricao, categoria, tipo, valor }  (até 5)
 *   meta                         { moeda }
 * Valores monetários: texto decimal ("1234.56"). Datas: "AAAA-MM-DD".
 */
import { getDashboardMock } from './mock/dashboard-mock.js';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Busca os dados do Dashboard para o período informado.
 * @param {{inicio: string, fim: string}} periodo  datas "AAAA-MM-DD"
 * @returns {Promise<{data: object, meta: object}>}
 */
export async function getDashboard({ inicio, fim }) {
    if (!ISO_DATE.test(inicio) || !ISO_DATE.test(fim) || inicio > fim) {
        throw new Error('Período inválido.');
    }

    // Etapa atual: dados fictícios. Substituir pela chamada à API quando disponível.
    return getDashboardMock({ inicio, fim });
}
