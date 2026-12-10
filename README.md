# adra-web

Front-end do **Sistema de Gestão da ADRA Araraquara**, desenvolvido em parceria com o IFSP.

O sistema substitui as planilhas e fichas em papel da ADRA. Ele concentra num só lugar o pré-cadastro das famílias, a matrícula anual dos atendidos, a chamada por grupo, os semanários, o acompanhamento disciplinar e os indicadores do projeto.

**Status:** em produção em [sistema.adraararaquara.org](https://sistema.adraararaquara.org), com manutenção ativa.

A API correspondente está em [adra-api](https://github.com/ifsp-adra-araraquara/adra-api).

## Sumário

- [Funcionalidades](#funcionalidades)
- [Perfis de acesso](#perfis-de-acesso)
- [Stack](#stack)
- [Arquitetura](#arquitetura)
- [Rodando localmente](#rodando-localmente)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Testes](#testes)
- [Build e deploy](#build-e-deploy)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Contribuindo](#contribuindo)
- [Licença](#licença)

## Funcionalidades

| Área | O que faz |
| --- | --- |
| **Pré-cadastro** | Formulário público para as famílias, protegido por Cloudflare Turnstile. A equipe revisa e converte o pré-cadastro em atendido. |
| **Atendidos e Responsáveis** | Ficha cadastral, ficha social, matrícula e rematrícula anual, importação em lote (CSV/XLSX), pedidos de desligamento e controle do prazo de guarda dos dados. |
| **Grupos e Oficinas** | Vínculo dos atendidos aos grupos por período, dias de chamada de cada grupo e oficinas. |
| **Chamada** | Chamada por grupo e dia, situação das chamadas pendentes, grade mensal de frequência e lista para impressão. |
| **Calendário** | Feriados, exceções, notas e período do ano letivo. Fora do ano letivo, não há chamada. |
| **Semanários** | Planejamento semanal por grupo, com versão para impressão. |
| **Disciplinar** | Registro de ocorrências por nível, ficha do atendido e documento para impressão. |
| **Painel** | Indicadores do mês: frequência, ocupação, aniversariantes e avisos. |
| **Notificações** | Sino na plataforma e resumo diário por e-mail. |
| **Ano de trabalho** | Coordenação e Assistência Social escolhem o ano no topo da tela. Cada tela mostra apenas os dados daquele ano. |
| **Usuários e acesso** | Convite por e-mail, perfis, redefinição de senha e tour guiado de primeiro acesso. |

## Perfis de acesso

| Perfil | Acesso principal |
| --- | --- |
| Coordenador | Todo o sistema. Com a flag **Administrador**, também gerencia usuários. |
| Assistente Social | Atendidos, responsáveis, pré-cadastros, grupos e disciplinar. |
| Educador Social | Chamada, Calendário e registro de ocorrências. |
| Oficineiro | Suas oficinas. |

As rotas são protegidas no front por guards em `src/app/core/guards`. A autorização definitiva é sempre feita pela API.

## Stack

- **Angular 21**: componentes standalone, signals e `OnPush`.
- **Tailwind CSS 4**: estilos.
- **FullCalendar**: calendário de aulas.
- **Supabase JS**: login e sessão. A API emite o token próprio do sistema.
- **ExcelJS e Papa Parse**: importação e exportação de planilhas.
- **driver.js**: tour de primeiro acesso.
- **Vitest e jsdom**: testes unitários.
- **@ngx-env/builder**: variáveis `NG_APP_*` em tempo de build.
- **Cloudflare Pages e Turnstile**: hospedagem e proteção antirrobô do pré-cadastro.

## Arquitetura

![Arquitetura do Sistema ADRA](docs/arquitetura.png)

O Angular roda no navegador e fala com três serviços:

- o **Supabase**, para o login (Auth) e para baixar arquivos por URL assinada (Storage);
- a **API Spring Boot** (`api.adraararaquara.org`, atrás do Caddy), para todo o resto;
- o **Turnstile**, que gera o token antirrobô do pré-cadastro. A API valida esse token.

Depois do login, o `auth.interceptor` anexa o token emitido pela API em cada requisição.

## Rodando localmente

### Pré-requisitos

- Node.js 22.12 ou superior, com npm 11.
- A [adra-api](https://github.com/ifsp-adra-araraquara/adra-api) rodando localmente, com o Supabase local (`make up`, `make run` e `make seed`).

### Passo a passo

```bash
git clone https://github.com/ifsp-adra-araraquara/adra-web.git
cd adra-web
npm install
cp .env.example .env.local   # ajuste para o Supabase local (veja abaixo)
npm start                    # http://localhost:4200
```

No `.env.local`:

- aponte `NG_APP_SUPABASE_URL` para `http://127.0.0.1:54321`;
- copie para `NG_APP_SUPABASE_ANON_KEY` a chave *publishable* que o `supabase status` mostra na pasta da API.

Entre com um dos usuários fictícios criados pelo `make seed`, por exemplo `coordenador@adra.com`, senha `mudar123`. A lista completa está no README da API.

## Variáveis de ambiente

As variáveis são lidas em tempo de build pelo `@ngx-env/builder`.

- Só entram no bundle as variáveis com o prefixo `NG_APP_`.
- Se uma variável não for definida, vale o padrão de `src/environments/environment.ts`.
- Os arquivos `.env*` não vão para o git, com exceção do `.env.example`.

| Variável | Descrição | Padrão |
| --- | --- | --- |
| `NG_APP_API_URL` | URL base da API | `http://localhost:8080` |
| `NG_APP_SUPABASE_URL` | URL do projeto Supabase | Supabase de stage |
| `NG_APP_SUPABASE_ANON_KEY` | Chave pública (*publishable*) do Supabase | Chave de stage |
| `NG_APP_TURNSTILE_SITE_KEY` | Site key do Turnstile no pré-cadastro | Chave de teste da Cloudflare |

> [!WARNING]
> Tudo o que está em `NG_APP_*` fica **público** no bundle. Nunca coloque ali a `service_role` do Supabase, senhas ou tokens privados.

## Testes

```bash
npm test -- --watch=false
```

> [!NOTE]
> No Node 25 ou superior, rode com `NODE_OPTIONS="--no-experimental-webstorage"`. Sem essa opção, o `localStorage` nativo do Node entra em conflito com o do jsdom.

Os testes ficam ao lado de cada arquivo, como `*.spec.ts`.

## Build e deploy

```bash
npm run build   # gera dist/adra-web/browser
```

A aplicação é publicada no **Cloudflare Pages**:

- **Build automático:** o Pages faz o build a cada push no repositório. O merge na `main` publica em produção.
- **Roteamento:** o `wrangler.jsonc` aponta para `dist/adra-web/browser` e faz o fallback de SPA para o roteamento do Angular.
- **Cabeçalhos de segurança:** ficam em `public/_headers`.
- **DNS:** é gerenciado no Wix. O domínio `sistema.adraararaquara.org` aponta para o Pages por CNAME.

As variáveis `NG_APP_*` de produção ficam configuradas no painel do Pages.

Quando o deploy inclui mudança na API, publique a **API primeiro** e o front depois.

## Estrutura de pastas

```text
src/
├── app/
│   ├── core/          # serviços singleton, interceptor, guards e layout (topo, menu, seletor de ano)
│   ├── features/      # telas, carregadas sob demanda (lazy loading)
│   │   ├── home/      # área logada: atendidos, chamada, painel, disciplinar...
│   │   ├── login/
│   │   └── pre-cadastro/  # formulário público
│   └── shared/        # componentes, modelos, utilitários e validadores reutilizáveis
├── environments/      # leitura das variáveis NG_APP_*
└── styles.css         # Tailwind e tokens visuais
```

## Contribuindo

1. Abra uma issue descrevendo a demanda ou a melhoria.
2. Crie uma branch a partir da `main`: `feature/...`, `fix/...` ou `bugfix/...`.
3. Rode os testes antes de abrir o PR.
4. Use mensagens de commit no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/), por exemplo `feat(chamada): ...` ou `fix(painel): ...`.
5. Abra o pull request para a `main`, com a descrição da mudança e prints das telas alteradas.

**Convenções do projeto:**

- Componentes standalone com `input()`, `output()`, signals e `ChangeDetectionStrategy.OnPush`.
- Controle de fluxo nativo (`@if`, `@for`), sem `ngClass` nem `ngStyle`.
- Acessibilidade WCAG AA.
- Vocabulário da ADRA nas telas:
  - **Atendido**, **Grupo**, **Educador Social**, **Semanário**;
  - nunca "aluno" ou "professor".

## Licença

Este repositório ainda não tem licença definida. Até que uma seja adicionada, todos os direitos ficam reservados aos autores e à ADRA Araraquara.
