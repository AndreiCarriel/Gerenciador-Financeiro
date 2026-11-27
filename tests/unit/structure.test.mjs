/**
 * structure.test.mjs — Estrutura da aplicação: menu, ícones e componentes básicos.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { suite, test, skip, appModule, projectUrl } from './harness.mjs';

const nav = await appModule('config/navigation.js');
const ui = await appModule('components/ui.js');
const dashboard = await appModule('views/dashboard.js');
const placeholder = await appModule('views/module-placeholder.js');
const notFound = await appModule('views/not-found.js');

suite('Navegação');

test('menu contém os 10 módulos aprovados, na ordem', () => {
    assert.deepEqual(nav.NAV_ITEMS.map((i) => i.label), [
        'Dashboard', 'Contas financeiras', 'Movimentações', 'Cartões de crédito', 'Categorias',
        'Orçamentos', 'Investimentos', 'Planejamento', 'Relatórios', 'Configurações',
    ]);
});

test('ids e rotas são únicos', () => {
    assert.equal(new Set(nav.NAV_ITEMS.map((i) => i.id)).size, nav.NAV_ITEMS.length);
    assert.equal(new Set(nav.NAV_ITEMS.map((i) => i.path)).size, nav.NAV_ITEMS.length);
});

test('rota padrão existe no menu', () => {
    assert.ok(nav.NAV_ITEMS.some((i) => i.path === nav.DEFAULT_PATH));
});

suite('Ícones');

test('todos os ícones usados existem no Bootstrap Icons 1.11.3', async () => {
    let iconsCss = null;
    let skipReason = 'sem acesso à internet';
    try {
        const response = await fetch('https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css');
        if (response.ok) iconsCss = await response.text();
        else skipReason = `CDN respondeu ${response.status}`;
    } catch {
        // sem rede: o teste é ignorado abaixo
    }
    if (!iconsCss) skip(skipReason);

    const used = new Set(nav.NAV_ITEMS.map((i) => i.icon));
    const files = [
        'components/ui.js', 'components/charts.js', 'core/router.js', 'core/theme.js',
        'views/dashboard.js', 'views/module-placeholder.js', 'views/not-found.js',
    ];
    for (const file of files) {
        const source = await readFile(projectUrl(`public/assets/js/${file}`), 'utf8');
        for (const match of source.matchAll(/'(bi-[a-z0-9-]+)'/g)) used.add(match[1]);
    }
    const html = await readFile(projectUrl('public/index.html'), 'utf8');
    for (const match of html.matchAll(/\b(bi-[a-z0-9-]+)/g)) used.add(match[1]);

    const missing = [...used].filter((name) => !iconsCss.includes(`.${name}::before`));
    assert.deepEqual(missing, [], `ícones inexistentes: ${missing.join(', ')}`);
});

suite('Componentes de interface');

test('escapeHtml neutraliza HTML', () => {
    assert.equal(ui.escapeHtml(`<img src=x onerror="a('b')">&`), '&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;');
    assert.equal(ui.escapeHtml(null), '');
});

test('componentes escapam texto e aceitam apenas ícones válidos', () => {
    const html = ui.statCard({ label: '<b>x</b>', value: '<script>', icon: 'bi-x" onclick="y' });
    assert.ok(!html.includes('<b>') && !html.includes('<script>') && !html.includes('onclick'));
    assert.ok(html.includes('bi-circle'));
    assert.ok(ui.emptyState({ icon: 'bi-inbox', title: '"t"' }).includes('&quot;t&quot;'));
});

test('pageHeader só gera título (h2) quando informado', () => {
    assert.ok(!ui.pageHeader({ description: 'd' }).includes('<h2'));
    assert.ok(ui.pageHeader({ title: 'T' }).includes('<h2'));
});

test('skeleton rejeita medidas inválidas (injeção de CSS)', () => {
    assert.ok(ui.skeleton({ width: 'red;background:url(x)' }).includes('width:100%'));
});

suite('Telas');

test('Dashboard: estrutura inicial com aviso de valores fictícios e seletor de período', () => {
    const html = dashboard.render({ module: nav.NAV_ITEMS[0] });
    assert.ok(html.includes('fictícios') && html.includes('demo-notice--warning'));
    assert.ok(html.includes('data-region="dashboard-data"') && html.includes('period-selector'));
    assert.equal(typeof dashboard.mount, 'function');
});

test('tela genérica renderiza todos os módulos ainda não implementados', () => {
    for (const module of nav.NAV_ITEMS.slice(1)) {
        const html = placeholder.render({ module });
        assert.ok(html.includes(ui.escapeHtml(module.description)) && html.includes('Módulo em preparação'));
    }
});

test('página não encontrada aponta para o Dashboard', () => {
    assert.ok(notFound.render().includes('href="#/dashboard"'));
});
