/**
 * format.js — Formatação de valores para EXIBIÇÃO (pt-BR).
 *
 * Regra do projeto: o Front-end não faz contas com dinheiro. Os valores
 * monetários chegam da API como texto decimal ("1234.56") e aqui são apenas
 * convertidos para leitura humana ("R$ 1.234,56"). Todo cálculo financeiro
 * é responsabilidade do Back-end.
 */

const LOCALE = 'pt-BR';
const DECIMAL_PATTERN = /^-?\d+(\.\d{1,2})?$/;

const currencyFormatter = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'BRL' });
const compactCurrencyFormatter = new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: 'BRL',
    notation: 'compact',
    maximumFractionDigits: 1,
});
const percentFormatter = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const monthYearFormatter = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' });
const monthNameFormatter = new Intl.DateTimeFormat(LOCALE, { month: 'long' });
const shortMonthFormatter = new Intl.DateTimeFormat(LOCALE, { month: 'short' });

/** Verifica se o texto está no formato decimal do contrato ("1234.56"). */
export function isDecimalString(value) {
    return typeof value === 'string' && DECIMAL_PATTERN.test(value);
}

/**
 * Converte o texto decimal em número SOMENTE para exibição ou desenho de gráfico.
 * Nunca use o resultado para somar, subtrair ou arredondar valores financeiros.
 */
export function decimalToDisplayNumber(value) {
    if (!isDecimalString(value)) throw new Error(`Valor monetário inválido: ${value}`);
    return Number(value);
}

/** Indica o sinal de um valor decimal textual sem convertê-lo: -1, 0 ou 1. */
export function decimalSign(value) {
    if (!isDecimalString(value)) throw new Error(`Valor monetário inválido: ${value}`);
    if (/^-?0+(\.0+)?$/.test(value)) return 0;
    return value.startsWith('-') ? -1 : 1;
}

/** "1234.56" → "R$ 1.234,56" */
export function formatCurrency(value) {
    return currencyFormatter.format(decimalToDisplayNumber(value));
}

/** Número de eixo de gráfico → "R$ 1,2 mil" */
export function formatCompactCurrency(number) {
    return compactCurrencyFormatter.format(number);
}

/** 5 → "5,0%" (recebe o percentual já calculado pela API). */
export function formatPercent(number) {
    return `${percentFormatter.format(number)}%`;
}

/** "2026-11-25" → "25/11" */
export function formatShortDate(isoDate) {
    const [, month, day] = String(isoDate).split('-');
    return `${day}/${month}`;
}

/** Cria uma Date local (meio-dia evita qualquer efeito de fuso) a partir de "AAAA-MM". */
function dateFromYearMonth(yearMonth) {
    const [year, month] = yearMonth.split('-').map(Number);
    return new Date(year, month - 1, 1, 12);
}

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

/** "2026-11" → "Novembro de 2026" */
export function formatMonthYear(yearMonth) {
    return capitalize(monthYearFormatter.format(dateFromYearMonth(yearMonth)));
}

/** "2026-11" → "novembro" */
export function formatMonthName(yearMonth) {
    return monthNameFormatter.format(dateFromYearMonth(yearMonth));
}

/** "2026-11" → "nov/26" (rótulos de gráfico) */
export function formatShortMonth(yearMonth) {
    const month = shortMonthFormatter.format(dateFromYearMonth(yearMonth)).replace('.', '');
    return `${month}/${yearMonth.slice(2, 4)}`;
}
