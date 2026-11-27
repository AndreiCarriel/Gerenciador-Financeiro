/**
 * period.js — Cálculos de período mensal.
 *
 * Trabalha com meses no formato "AAAA-MM" e datas "AAAA-MM-DD" (ISO), o mesmo
 * formato do contrato da API. As funções manipulam ano/mês como números
 * inteiros, sem converter para Date com fuso horário — isso evita o erro
 * clássico de a data "voltar um dia" por causa do UTC.
 */

const YEAR_MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

const pad2 = (value) => String(value).padStart(2, '0');

/** Converte "AAAA-MM" em { year, month } (month de 1 a 12). */
function parseYearMonth(yearMonth) {
    const match = YEAR_MONTH_PATTERN.exec(yearMonth);
    if (!match) throw new Error(`Mês inválido: ${yearMonth}`);
    return { year: Number(match[1]), month: Number(match[2]) };
}

/** Mês atual do computador do usuário, em "AAAA-MM". */
export function currentYearMonth(today = new Date()) {
    return `${today.getFullYear()}-${pad2(today.getMonth() + 1)}`;
}

/** Data de hoje em "AAAA-MM-DD" (horário local). */
export function todayIso(today = new Date()) {
    return `${currentYearMonth(today)}-${pad2(today.getDate())}`;
}

/**
 * Desloca um mês para frente ou para trás.
 * @example shiftYearMonth('2026-01', -1) → '2025-12'
 */
export function shiftYearMonth(yearMonth, delta) {
    const { year, month } = parseYearMonth(yearMonth);
    const index = year * 12 + (month - 1) + delta;
    return `${Math.floor(index / 12)}-${pad2((index % 12) + 1)}`;
}

/** Quantidade de dias do mês (considera anos bissextos). */
export function daysInMonth(yearMonth) {
    const { year, month } = parseYearMonth(yearMonth);
    // Dia 0 do mês seguinte = último dia deste mês.
    return new Date(year, month, 0).getDate();
}

/**
 * Primeiro e último dia do mês.
 * @example monthRange('2026-02') → { inicio: '2026-02-01', fim: '2026-02-28' }
 */
export function monthRange(yearMonth) {
    parseYearMonth(yearMonth);
    return {
        inicio: `${yearMonth}-01`,
        fim: `${yearMonth}-${pad2(daysInMonth(yearMonth))}`,
    };
}

/** Extrai "AAAA-MM" de uma data "AAAA-MM-DD". */
export function yearMonthOf(isoDate) {
    return String(isoDate).slice(0, 7);
}

/**
 * Lista de meses terminando em `lastYearMonth` (inclusive), do mais antigo ao mais recente.
 * @example monthsEndingAt('2026-02', 3) → ['2025-12', '2026-01', '2026-02']
 */
export function monthsEndingAt(lastYearMonth, count) {
    return Array.from({ length: count }, (_, i) => shiftYearMonth(lastYearMonth, i - (count - 1)));
}
