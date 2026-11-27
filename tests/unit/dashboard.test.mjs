/**
 * dashboard.test.mjs — Lógica do Dashboard: períodos, formatação, contrato dos
 * dados (via serviço + mock) e indicadores de variação.
 */
import assert from 'node:assert/strict';
import { suite, test, appModule } from './harness.mjs';

const period = await appModule('core/period.js');
const fmt = await appModule('core/format.js');
const ui = await appModule('components/ui.js');
const mock = await appModule('services/mock/dashboard-mock.js');
const service = await appModule('services/dashboard-service.js');

mock.mockSettings.delayMs = 0;

const DECIMAL = /^-?\d+\.\d{2}$/;
/** Converte "1234.56" em centavos inteiros (somente para conferência nos testes). */
const toCents = (value) => {
    const negative = value.startsWith('-');
    const [integer, decimals] = value.replace('-', '').split('.');
    return (negative ? -1 : 1) * (Number(integer) * 100 + Number(decimals));
};
const current = period.currentYearMonth();
const fetchMonth = async (yearMonth) => (await service.getDashboard(period.monthRange(yearMonth))).data;
const lastTwelveMonths = () => Array.from({ length: 12 }, (_, i) => period.shiftYearMonth(current, -i));

suite('Períodos (core/period.js)');

test('shiftYearMonth atravessa a virada do ano', () => {
    assert.equal(period.shiftYearMonth('2026-01', -1), '2025-12');
    assert.equal(period.shiftYearMonth('2025-12', 1), '2026-01');
    assert.equal(period.shiftYearMonth('2026-11', -13), '2025-10');
});

test('monthRange devolve primeiro e último dia, inclusive em ano bissexto', () => {
    assert.deepEqual(period.monthRange('2026-11'), { inicio: '2026-11-01', fim: '2026-11-30' });
    assert.deepEqual(period.monthRange('2026-02'), { inicio: '2026-02-01', fim: '2026-02-28' });
    assert.deepEqual(period.monthRange('2028-02'), { inicio: '2028-02-01', fim: '2028-02-29' });
    assert.deepEqual(period.monthRange('2026-12'), { inicio: '2026-12-01', fim: '2026-12-31' });
    assert.throws(() => period.monthRange('2026-13'));
});

test('monthsEndingAt lista 6 meses terminando no mês informado', () => {
    assert.deepEqual(period.monthsEndingAt('2026-02', 6),
        ['2025-09', '2025-10', '2025-11', '2025-12', '2026-01', '2026-02']);
});

test('datas de hoje usam o horário local', () => {
    const lateNight = new Date(2026, 0, 5, 23, 59);
    assert.equal(period.currentYearMonth(lateNight), '2026-01');
    assert.equal(period.todayIso(lateNight), '2026-01-05');
});

suite('Formatação (core/format.js)');

const normalizeSpaces = (text) => text.replace(/\s/g, ' '); // Intl usa espaço não separável

test('moeda em pt-BR a partir de texto decimal', () => {
    assert.equal(normalizeSpaces(fmt.formatCurrency('1234.56')), 'R$ 1.234,56');
    assert.equal(normalizeSpaces(fmt.formatCurrency('0.00')), 'R$ 0,00');
    assert.equal(normalizeSpaces(fmt.formatCurrency('-200.00')), '-R$ 200,00');
    assert.throws(() => fmt.formatCurrency('12,50'));
    assert.throws(() => fmt.formatCurrency(12.5));
});

test('decimalSign identifica o sinal sem converter o valor', () => {
    assert.equal(fmt.decimalSign('10.00'), 1);
    assert.equal(fmt.decimalSign('-0.01'), -1);
    assert.equal(fmt.decimalSign('0.00'), 0);
    assert.equal(fmt.decimalSign('-0.00'), 0);
});

test('percentuais, datas e nomes de mês', () => {
    assert.equal(fmt.formatPercent(5), '5,0%');
    assert.equal(fmt.formatPercent(12.34), '12,3%');
    assert.equal(fmt.formatShortDate('2026-11-25'), '25/11');
    assert.equal(fmt.formatMonthYear('2026-11'), 'Novembro de 2026');
    assert.equal(fmt.formatMonthName('2026-03'), 'março');
    assert.equal(fmt.formatShortMonth('2026-02'), 'fev/26');
});

suite('Contrato dos dados (services/dashboard-service.js + mock)');

test('serviço rejeita período inválido', async () => {
    await assert.rejects(service.getDashboard({ inicio: '2026-11-30', fim: '2026-11-01' }));
    await assert.rejects(service.getDashboard({ inicio: '30/11/2026', fim: '2026-11-30' }));
});

test('resposta segue o formato do contrato', async () => {
    const response = await service.getDashboard(period.monthRange(current));
    const data = response.data;
    assert.deepEqual(Object.keys(response).sort(), ['data', 'meta']);
    assert.equal(response.meta.moeda, 'BRL');
    assert.deepEqual(data.periodo, period.monthRange(current));
    for (const key of ['receitas', 'despesas', 'resultado']) assert.match(data.resumo[key].valor, DECIMAL);
    for (const key of ['receitas', 'despesas']) {
        const variation = data.resumo[key].variacao_percentual;
        assert.ok(variation === null || typeof variation === 'number');
    }
    assert.equal(data.evolucao_mensal.length, 6);
    data.evolucao_mensal.forEach((m) => { assert.match(m.receitas, DECIMAL); assert.match(m.despesas, DECIMAL); });
    data.despesas_por_categoria.forEach((c) => { assert.match(c.valor, DECIMAL); assert.match(c.cor, /^#[0-9a-f]{6}$/i); });
    data.ultimas_movimentacoes.forEach((m) => { assert.match(m.valor, DECIMAL); assert.ok(['receita', 'despesa'].includes(m.tipo)); });
});

test('totais consistentes: resultado = receitas − despesas; categorias somam as despesas', async () => {
    for (const yearMonth of lastTwelveMonths()) {
        const data = await fetchMonth(yearMonth);
        const { receitas, despesas, resultado } = data.resumo;
        assert.equal(toCents(resultado.valor), toCents(receitas.valor) - toCents(despesas.valor), yearMonth);
        assert.equal(data.despesas_por_categoria.reduce((sum, c) => sum + toCents(c.valor), 0), toCents(despesas.valor), yearMonth);
        const last = data.evolucao_mensal.at(-1);
        assert.equal(last.mes, yearMonth);
        assert.equal(last.receitas, receitas.valor);
        assert.equal(last.despesas, despesas.valor);
    }
});

test('categorias: até 5 + "Outras" (por último), em ordem decrescente', async () => {
    let sawOthers = false;
    for (const yearMonth of lastTwelveMonths()) {
        const categories = (await fetchMonth(yearMonth)).despesas_por_categoria;
        const named = categories.filter((c) => c.nome !== 'Outras');
        assert.ok(categories.length <= 6 && named.length <= 5);
        for (let i = 1; i < named.length; i++) assert.ok(toCents(named[i - 1].valor) >= toCents(named[i].valor));
        const othersIndex = categories.findIndex((c) => c.nome === 'Outras');
        if (othersIndex >= 0) {
            sawOthers = true;
            assert.equal(othersIndex, categories.length - 1);
            assert.equal(categories[othersIndex].categoria_id, null);
        }
    }
    assert.ok(sawOthers, 'nenhum mês exercitou o agrupamento "Outras"');
});

test('últimas movimentações: até 5, dentro do período, da mais recente para a mais antiga', async () => {
    for (const yearMonth of lastTwelveMonths()) {
        const range = period.monthRange(yearMonth);
        const list = (await fetchMonth(yearMonth)).ultimas_movimentacoes;
        assert.ok(list.length > 0 && list.length <= 5);
        list.forEach((m) => assert.ok(m.data >= range.inicio && m.data <= range.fim));
        for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].data >= list[i].data);
    }
});

test('mês atual não tem lançamentos com data futura', async () => {
    const today = period.todayIso();
    (await fetchMonth(current)).ultimas_movimentacoes.forEach((m) => assert.ok(m.data <= today, m.data));
});

test('variação percentual coerente com o mês anterior', async () => {
    const month = period.shiftYearMonth(current, -1);
    const now = (await fetchMonth(month)).resumo;
    const before = (await fetchMonth(period.shiftYearMonth(month, -1))).resumo;
    const expected = Math.round(((toCents(now.despesas.valor) - toCents(before.despesas.valor)) / toCents(before.despesas.valor)) * 1000) / 10;
    assert.equal(now.despesas.variacao_percentual, expected);
});

test('mês sem dados: zeros, listas vazias e variação nula sem base', async () => {
    const empty = await fetchMonth(period.shiftYearMonth(current, -14));
    assert.equal(empty.resumo.receitas.valor, '0.00');
    assert.equal(empty.resumo.despesas.valor, '0.00');
    assert.equal(empty.resumo.resultado.valor, '0.00');
    assert.equal(empty.resumo.receitas.variacao_percentual, null);
    assert.deepEqual(empty.despesas_por_categoria, []);
    assert.deepEqual(empty.ultimas_movimentacoes, []);
    const firstMonthWithData = await fetchMonth(period.shiftYearMonth(current, -11));
    assert.equal(firstMonthWithData.resumo.despesas.variacao_percentual, null);
    assert.equal((await fetchMonth(period.shiftYearMonth(current, 1))).ultimas_movimentacoes.length, 0);
});

test('dados determinísticos: o mesmo mês gera os mesmos valores', async () => {
    assert.deepEqual(await fetchMonth(current), await fetchMonth(current));
});

test('falha simulada afeta apenas uma chamada', async () => {
    mock.mockSettings.forceError = true;
    await assert.rejects(service.getDashboard(period.monthRange(current)));
    await service.getDashboard(period.monthRange(current));
});

suite('Indicadores visuais (components/ui.js)');

test('variação segue o significado: receita ↑ favorável, despesa ↑ desfavorável', () => {
    const up = { percent: 5, comparisonLabel: 'outubro', formattedPercent: '5,0%' };
    const down = { percent: -2, comparisonLabel: 'outubro', formattedPercent: '2,0%' };
    assert.ok(ui.trendIndicator({ ...up, higherIsBetter: true }).includes('trend--good'));
    assert.ok(ui.trendIndicator({ ...up, higherIsBetter: false }).includes('trend--bad'));
    assert.ok(ui.trendIndicator({ ...down, higherIsBetter: true }).includes('trend--bad'));
    assert.ok(ui.trendIndicator({ ...down, higherIsBetter: false }).includes('trend--good'));
    assert.ok(ui.trendIndicator({ ...up, higherIsBetter: false }).includes('Aumento de'));
    assert.ok(ui.trendIndicator({ percent: null, higherIsBetter: true, comparisonLabel: 'x' }).includes('Sem base'));
    assert.ok(ui.trendIndicator({ percent: 0, higherIsBetter: true, comparisonLabel: 'x' }).includes('trend--neutral'));
});

test('lista de movimentações escapa texto e sinaliza o tipo', () => {
    const html = ui.transactionList([{ dateLabel: '01/11', description: '<b>x</b>', category: 'c', amountLabel: 'R$ 1,00', kind: 'despesa' }]);
    assert.ok(!html.includes('<b>') && html.includes('transaction__amount--expense') && html.includes('−'));
});

test('seletor de período: "Este mês" oculto apenas no mês atual', () => {
    assert.ok(ui.periodSelector({ label: 'x', isCurrent: true }).includes(' hidden'));
    assert.ok(!ui.periodSelector({ label: 'x', isCurrent: false }).includes(' hidden'));
});
