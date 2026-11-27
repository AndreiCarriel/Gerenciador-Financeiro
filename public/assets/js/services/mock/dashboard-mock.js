/**
 * dashboard-mock.js — DADOS FICTÍCIOS do Dashboard (somente demonstração).
 *
 * ⚠ Este arquivo simula o Back-end enquanto a API não existe. Ele será
 *   removido quando o endpoint GET /api/v1/dashboard for implementado.
 *
 * - Nenhum valor aqui é real nem representa regra financeira definitiva.
 * - Os dados são gerados de forma determinística (o mesmo mês sempre gera
 *   os mesmos valores), apenas nos 12 meses até o mês atual; fora disso,
 *   o período fica vazio — útil para demonstrar o estado "sem dados".
 * - Como faria o Back-end, todas as contas são feitas em CENTAVOS INTEIROS
 *   e os valores são devolvidos como texto decimal ("1234.56").
 */
import {
    currentYearMonth,
    daysInMonth,
    monthsEndingAt,
    shiftYearMonth,
    todayIso,
    yearMonthOf,
} from '../../core/period.js';

/**
 * Ajustes da simulação (usados também nos testes automatizados).
 *   delayMs     latência simulada da "rede"
 *   forceError  faz a próxima chamada falhar, para testar o estado de erro
 */
export const mockSettings = {
    delayMs: 450,
    forceError: false,
};

const MONTHS_WITH_DATA = 12;
const TOP_CATEGORIES = 5;
const LATEST_LIMIT = 5;
const EVOLUTION_MONTHS = 6;

/** Categorias fictícias de despesa (cores neutras, distintas de receita/despesa). */
const EXPENSE_CATEGORIES = [
    { id: 1, nome: 'Moradia', cor: '#3b82f6', descricoes: ['Aluguel', 'Condomínio', 'Conta de energia'] },
    { id: 2, nome: 'Alimentação', cor: '#f59e0b', descricoes: ['Supermercado', 'Feira', 'Restaurante'] },
    { id: 3, nome: 'Transporte', cor: '#8b5cf6', descricoes: ['Combustível', 'Transporte público', 'Estacionamento'] },
    { id: 4, nome: 'Saúde', cor: '#ec4899', descricoes: ['Farmácia', 'Consulta'] },
    { id: 5, nome: 'Lazer', cor: '#06b6d4', descricoes: ['Cinema', 'Passeio'] },
    { id: 6, nome: 'Educação', cor: '#f97316', descricoes: ['Curso online', 'Livros'] },
    { id: 7, nome: 'Assinaturas', cor: '#6366f1', descricoes: ['Streaming', 'Aplicativo'] },
];
const INCOME_CATEGORY = { id: 8, nome: 'Receitas' };
const OTHERS_COLOR = '#94a3b8';

// ---------- Utilidades da simulação ----------

/** Gerador pseudoaleatório determinístico (mulberry32). */
function seededRandom(seed) {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const randomInt = (random, min, max) => min + Math.floor(random() * (max - min + 1));

/** Centavos inteiros → texto decimal: 123456 → "1234.56"; -5 → "-0.05". */
function centsToDecimal(cents) {
    const sign = cents < 0 ? '-' : '';
    const abs = Math.abs(cents);
    return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/** Variação percentual com 1 casa; null quando não há base de comparação. */
function percentChange(currentCents, previousCents) {
    if (previousCents === 0) return null;
    return Math.round(((currentCents - previousCents) / previousCents) * 1000) / 10;
}

const sumCents = (items) => items.reduce((total, item) => total + item.cents, 0);

// ---------- Geração das movimentações fictícias ----------

const monthCache = new Map();

/** Movimentações fictícias de um mês ("AAAA-MM"), com valores em centavos. */
function movementsOfMonth(yearMonth) {
    // A chave inclui a data de hoje: os dados do mês atual dependem do dia
    // (sem lançamentos futuros) e a janela de 12 meses acompanha a virada do mês.
    const cacheKey = `${yearMonth}|${todayIso()}`;
    if (monthCache.has(cacheKey)) return monthCache.get(cacheKey);

    const current = currentYearMonth();
    const hasData = yearMonth <= current && yearMonth > shiftYearMonth(current, -MONTHS_WITH_DATA);
    const movements = [];

    if (hasData) {
        const [year, month] = yearMonth.split('-').map(Number);
        const random = seededRandom(year * 100 + month);
        // No mês atual, não gera lançamentos com data futura.
        const lastDay = yearMonth === current ? Number(todayIso().slice(8, 10)) : daysInMonth(yearMonth);
        const dateOf = (day) => `${yearMonth}-${String(Math.min(day, lastDay)).padStart(2, '0')}`;
        let id = (year * 100 + month) * 100;

        movements.push({
            id: ++id, data: dateOf(5), descricao: 'Salário', categoria: INCOME_CATEGORY,
            tipo: 'receita', cents: randomInt(random, 420000, 480000),
        });
        if (random() < 0.5) {
            movements.push({
                id: ++id, data: dateOf(randomInt(random, 10, 25)), descricao: 'Renda extra', categoria: INCOME_CATEGORY,
                tipo: 'receita', cents: randomInt(random, 30000, 90000),
            });
        }

        const expenseCount = randomInt(random, 9, 14);
        for (let i = 0; i < expenseCount; i++) {
            const categoria = EXPENSE_CATEGORIES[randomInt(random, 0, EXPENSE_CATEGORIES.length - 1)];
            movements.push({
                id: ++id,
                data: dateOf(randomInt(random, 1, 28)),
                descricao: categoria.descricoes[randomInt(random, 0, categoria.descricoes.length - 1)],
                categoria,
                tipo: 'despesa',
                cents: randomInt(random, 2500, 60000),
            });
        }
    }

    monthCache.set(cacheKey, movements);
    return movements;
}

function totalsOfMonth(yearMonth) {
    const movements = movementsOfMonth(yearMonth);
    return {
        receitas: sumCents(movements.filter((m) => m.tipo === 'receita')),
        despesas: sumCents(movements.filter((m) => m.tipo === 'despesa')),
    };
}

/** Despesas agrupadas por categoria: as 5 maiores + "Outras". */
function expensesByCategory(movements) {
    const byCategory = new Map();

    for (const movement of movements.filter((m) => m.tipo === 'despesa')) {
        const entry = byCategory.get(movement.categoria.id)
            ?? { categoria_id: movement.categoria.id, nome: movement.categoria.nome, cor: movement.categoria.cor, cents: 0 };
        entry.cents += movement.cents;
        byCategory.set(movement.categoria.id, entry);
    }

    const sorted = [...byCategory.values()].sort((a, b) => b.cents - a.cents);
    const top = sorted.slice(0, TOP_CATEGORIES);
    const rest = sorted.slice(TOP_CATEGORIES);

    if (rest.length > 0) {
        top.push({ categoria_id: null, nome: 'Outras', cor: OTHERS_COLOR, cents: sumCents(rest) });
    }

    return top.map(({ cents, ...category }) => ({ ...category, valor: centsToDecimal(cents) }));
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------- "Endpoint" simulado ----------

/**
 * Simula GET /api/v1/dashboard?inicio=AAAA-MM-01&fim=AAAA-MM-DD
 * O período é sempre um mês completo (definido pela tela).
 * @returns {Promise<object>} resposta no formato do contrato da API
 */
export async function getDashboardMock({ inicio, fim }) {
    await wait(mockSettings.delayMs);

    if (mockSettings.forceError) {
        mockSettings.forceError = false;
        throw new Error('Falha simulada ao carregar o Dashboard.');
    }

    const yearMonth = yearMonthOf(inicio);
    const movements = movementsOfMonth(yearMonth);
    const current = totalsOfMonth(yearMonth);
    const previous = totalsOfMonth(shiftYearMonth(yearMonth, -1));

    const latest = [...movements]
        .sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id)
        .slice(0, LATEST_LIMIT)
        .map((m) => ({
            id: m.id,
            data: m.data,
            descricao: m.descricao,
            categoria: m.categoria.nome,
            tipo: m.tipo,
            valor: centsToDecimal(m.cents),
        }));

    return {
        data: {
            periodo: { inicio, fim },
            resumo: {
                receitas: { valor: centsToDecimal(current.receitas), variacao_percentual: percentChange(current.receitas, previous.receitas) },
                despesas: { valor: centsToDecimal(current.despesas), variacao_percentual: percentChange(current.despesas, previous.despesas) },
                resultado: { valor: centsToDecimal(current.receitas - current.despesas) },
            },
            evolucao_mensal: monthsEndingAt(yearMonth, EVOLUTION_MONTHS).map((mes) => {
                const totals = totalsOfMonth(mes);
                return { mes, receitas: centsToDecimal(totals.receitas), despesas: centsToDecimal(totals.despesas) };
            }),
            despesas_por_categoria: expensesByCategory(movements),
            ultimas_movimentacoes: latest,
        },
        meta: { moeda: 'BRL' },
    };
}
