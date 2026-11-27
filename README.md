# Gerenciador Financeiro

Plataforma web de gerenciamento financeiro pessoal.

> **Situação atual:** somente a estrutura visual (shell) do Front-end está implementada.
> Ainda não há Back-end, banco de dados, autenticação nem regras financeiras.

## Tecnologias

- HTML5, CSS3 e JavaScript (módulos ES, sem etapa de build)
- Bootstrap 5.3.3 e Bootstrap Icons 1.11.3 (via CDN, com verificação SRI)
- Chart.js 4.6.2 (via CDN, com verificação SRI) — gráficos do Dashboard

> O Dashboard usa **dados fictícios** (`services/mock/`) até o Back-end existir.

## Como executar localmente

Os módulos JavaScript (`type="module"`) **não funcionam abrindo o arquivo direto**
(`file://`); é necessário um servidor HTTP. Qualquer uma das opções abaixo serve:

**Opção 1: Apache do XAMPP**
1. Inicie o Apache pelo XAMPP Control Panel.
2. Acesse: <http://localhost/Projeto06/GerenciadorFinanceiro/public/>

**Opção 2: extensão Live Server (VS Code)**
1. Abra `public/index.html`.
2. Clique em **Go Live** na barra de status.

É necessária conexão com a internet para carregar o Bootstrap pela CDN.

## Estrutura

```
public/                         ← única pasta que será exposta pelo servidor
├── index.html                  ← shell: menu lateral, cabeçalho e área principal
└── assets/
    ├── css/
    │   ├── theme.css           ← variáveis de cor/tipografia (tema claro e escuro)
    │   ├── layout.css          ← estrutura e responsividade
    │   └── components.css      ← estilos dos componentes reutilizáveis
    └── js/
        ├── theme-init.js       ← aplica o tema salvo antes de renderizar
        ├── app.js              ← ponto de entrada
        ├── config/
        │   └── navigation.js   ← fonte única dos módulos (menu, rotas, títulos)
        ├── core/
        │   ├── router.js       ← navegação por hash (#/modulo) e ciclo de vida das views
        │   ├── sidebar.js      ← renderização e estado do menu
        │   ├── theme.js        ← alternância e persistência do tema
        │   ├── period.js       ← cálculos de mês (primeiro/último dia, deslocamento)
        │   └── format.js       ← formatação pt-BR para exibição (moeda, datas, %)
        ├── components/
        │   ├── ui.js           ← componentes HTML reutilizáveis
        │   └── charts.js       ← gráficos (Chart.js) integrados ao tema
        ├── services/
        │   ├── dashboard-service.js    ← dados do Dashboard (contrato da API)
        │   └── mock/
        │       └── dashboard-mock.js   ← dados FICTÍCIOS (remover quando a API existir)
        └── views/
            ├── dashboard.js            ← Dashboard
            ├── module-placeholder.js   ← tela genérica dos módulos em preparação
            └── not-found.js            ← rota inexistente
```

## Convenções

- **Cores:** sempre via variáveis `--gf-*` de `theme.css`; nunca cores fixas nos componentes.
- **Novo módulo:** registre em `config/navigation.js`; ao ganhar tela própria, crie a view em
  `views/` e registre-a em `VIEWS` de `core/router.js`.
- **Segurança:** todo texto inserido em HTML passa por `escapeHtml()` (`components/ui.js`).
- **Dinheiro:** a API envia valores como texto decimal (`"1234.56"`). O Front-end apenas
  formata para exibição (`core/format.js`) e **nunca** faz cálculos financeiros.
- **Views com interação:** além de `render()`, podem exportar `mount()`, que devolve uma
  função de limpeza executada pelo roteador ao sair da página.
