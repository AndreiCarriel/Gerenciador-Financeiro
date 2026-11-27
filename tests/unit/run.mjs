/**
 * run.mjs — Executa os testes de lógica (Node, sem dependências).
 *
 *   node tests/unit/run.mjs
 *
 * Código de saída 1 se algum teste falhar.
 */
import { run } from './harness.mjs';

await import('./structure.test.mjs');
await import('./dashboard.test.mjs');

const failures = await run();
process.exitCode = failures > 0 ? 1 : 0;
