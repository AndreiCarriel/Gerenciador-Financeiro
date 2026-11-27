/**
 * harness.mjs — Mini executor de testes (sem dependências externas).
 *
 * Uso nos arquivos *.test.mjs:
 *   import { suite, test, skip, appModule } from './harness.mjs';
 *   suite('Nome do grupo');
 *   test('descrição', async () => { ... lança erro se falhar ... });
 */
const tests = [];
let currentSuite = 'Geral';

class SkipSignal extends Error {}

/** Define o grupo dos próximos testes. */
export function suite(name) {
    currentSuite = name;
}

/** Registra um teste. A função pode ser assíncrona. */
export function test(name, fn) {
    tests.push({ suite: currentSuite, name, fn });
}

/** Interrompe o teste atual marcando-o como ignorado (ex.: sem internet). */
export function skip(reason) {
    throw new SkipSignal(reason);
}

/** Caminho absoluto (URL) de um arquivo do projeto, a partir da raiz. */
export function projectUrl(relativePath) {
    return new URL(`../../${relativePath}`, import.meta.url);
}

/** Importa um módulo JavaScript da aplicação (public/assets/js/...). */
export function appModule(relativePath) {
    return import(projectUrl(`public/assets/js/${relativePath}`).href);
}

/** Executa todos os testes registrados e imprime o resultado. Retorna o nº de falhas. */
export async function run() {
    let passed = 0;
    let failed = 0;
    let skipped = 0;
    let lastSuite = null;

    for (const { suite: suiteName, name, fn } of tests) {
        if (suiteName !== lastSuite) {
            console.log(`\n${suiteName}`);
            lastSuite = suiteName;
        }
        try {
            await fn();
            passed++;
            console.log(`  ✔ ${name}`);
        } catch (error) {
            if (error instanceof SkipSignal) {
                skipped++;
                console.log(`  − ${name} (ignorado: ${error.message})`);
            } else {
                failed++;
                console.log(`  ✘ ${name}\n      ${error.message}`);
            }
        }
    }

    console.log(`\n${passed} passaram, ${failed} falharam, ${skipped} ignorados (total ${tests.length})`);
    return failed;
}
