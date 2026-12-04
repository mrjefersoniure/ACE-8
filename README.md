# Sistema Zaut — MVP API RESTful de Manutenção e Ordens de Serviço

> **Trabalho Final — Análise e Projeto de Sistemas II (APS II)**  
> Centro Universitário Católica de Quixadá (**UniCatólica**) — Curso de Sistemas de Informação (2026.2)

API RESTful desenvolvida como Produto Viável Mínimo (MVP) para gestão operacional de **Chamados de Manutenção**, **Ordens de Serviço (OS)** e **Controle de Acesso por Perfil (RBAC)**, estruturada com **Clean Architecture**, **Domain-Driven Design (DDD)**, princípios **SOLID** e padrões **GoF** e **GRASP**.

---

## Sumário

- [Tecnologias Utilizadas](#tecnologias-utilizadas)
- [Arquitetura e Padrões Aplicados](#arquitetura-e-padrões-aplicados)
- [Estrutura de Pastas](#estrutura-de-pastas)
- [Como Executar Localmente](#como-executar-localmente)
- [Usuários de Demonstração (Seed)](#usuários-de-demonstração-seed)
- [Endpoints da API RESTful](#endpoints-da-api-restful)
- [Testes Automatizados e Build](#testes-automatizados-e-build)
- [Documentação e Coleções de Teste](#documentação-e-coleções-de-teste)

---

## Tecnologias Utilizadas

- **Node.js + TypeScript** (`strict: true`)
- **Express 5** (API RESTful)
- **Prisma ORM + SQLite** (`prisma/dev.db` local, sem necessidade de banco externo na apresentação)
- **Zod** (validação de entrada)
- **JSON Web Token (JWT) + Bcryptjs** (autenticação stateless e hash de senhas)
- **Vitest** (testes unitários e de integração HTTP)

---

## Arquitetura e Padrões Aplicados

O projeto adota **Clean Architecture** dividida em quatro camadas concêntricas (`domain`, `application`, `infrastructure`, `presentation`), garantindo baixo acoplamento, alta coesão e inversão de dependências:

- **DDD (Domain-Driven Design):** Agregados raiz (`User`, `MaintenanceRequest`, `ServiceOrder`), Value Objects imutáveis (`Email`, `Money`, `Priority`, `MaintenanceStatus`, `ServiceOrderStatus`) e Eventos de Domínio.
- **SOLID:**
  - **SRP:** Casos de uso com responsabilidade única e controllers focados apenas em HTTP.
  - **OCP:** Cálculo de SLA extensível via `SlaStrategyRegistry` e eventos extensíveis via `DomainEventDispatcher`.
  - **LSP:** Repositórios `Prisma*Repository` e `InMemory*Repository` intercambiáveis.
  - **ISP:** Interfaces segregadas (`IUserRepository`, `IMaintenanceRepository`, `IServiceOrderRepository`, `IPasswordHasher`, `ITokenService`).
  - **DIP:** Camadas de domínio e aplicação dependem exclusivamente de abstrações.
- **Padrões GoF:**
  - **Strategy:** `PrioritySlaStrategy` para cálculo automático de prazo SLA por prioridade (`urgent`: 4h, `high`: 24h, `medium`: 72h, `low`: 168h).
  - **Observer:** `DomainEventDispatcher` + `AuditLogObserver` para eventos de criação e transição de status.
  - **Factory Method:** `AppContainerFactory` para composição das dependências em produção e testes.
  - **Adapter:** Repositórios Prisma, `BcryptPasswordHasher` e `JwtTokenService`.
- **Padrões GRASP:** `Controller`, `Creator`, `Information Expert`, `Low Coupling`, `High Cohesion` e `Polymorphism`.

---

## Estrutura de Pastas

```text
projeto/
├── docs/
│   ├── DOCUMENTACAO_TECNICA.md   # Requisitos (RF/RNF), Arquitetura, SOLID, GoF e GRASP
│   ├── DIAGRAMAS_UML.md          # Casos de Uso, Diagrama de Classes e Sequência (Mermaid)
│   ├── api-collection.http       # Requisições prontas (REST Client / Insomnia)
│   └── postman_collection.json   # Coleção importável no Postman
├── prisma/
│   ├── schema.prisma             # Modelagem SQLite (User, MaintenanceRequest, ServiceOrder)
│   └── seed.ts                   # Dados iniciais para demonstração
├── src/
│   ├── domain/                   # Entidades, Value Objects, Strategies, Events, Interfaces
│   ├── application/              # Use Cases, DTOs e portas de segurança
│   ├── infrastructure/           # Repositórios Prisma, Bcrypt, JWT, AuditLogObserver
│   ├── presentation/             # Controllers, Middlewares, Factory e Rotas Express
│   ├── app.ts                    # Composition Root / Express App
│   └── server.ts                 # Bootstrap HTTP
└── tests/
    ├── domain/                   # Testes de Value Objects, Entidades e Strategy
    ├── application/              # Testes de Casos de Uso com repositórios em memória
    └── presentation/             # Testes de integração HTTP completos
```

---

## Como Executar Localmente

### Pré-requisitos
- **Node.js** 18+ e **npm**

### Passo a passo

```bash
# 1. Instalar dependências
npm install

# 2. Configurar variáveis de ambiente (caso não exista .env)
cp .env.example .env

# 3. Gerar o Prisma Client e criar o banco SQLite local
npm run db:generate
npm run db:push

# 4. Popular o banco com usuários, chamados e ordens de serviço de exemplo
npm run db:seed

# 5. Iniciar a API em modo desenvolvimento
npm run dev
```

A API será iniciada em `http://localhost:3001/api` (verifique em `GET http://localhost:3001/api/health`).

---

## Usuários de Demonstração (Seed)

| Perfil | E-mail | Senha | Permissões Principais |
|---|---|---|---|
| `ADMIN` | `admin@sistema.com` | `123456` | Acesso total, aprovação/pagamento de OS e exclusão |
| `TECHNICIAN` | `tecnico@sistema.com` | `123456` | Atendimento e transição de status de chamados |
| `COLLABORATOR` | `colaborador@sistema.com` | `123456` | Abertura de chamados, consulta e comentários |

---

## Endpoints da API RESTful

### Autenticação e Saúde
| Método | Rota | Descrição | Acesso |
|---|---|---|---|
| `GET` | `/api/health` | Status da API | Pública |
| `POST` | `/api/auth/register` | Cadastro de novo usuário | Pública |
| `POST` | `/api/auth/login` | Login e geração de token JWT | Pública |
| `GET` | `/api/auth/me` | Dados do usuário autenticado | JWT |

### Chamados de Manutenção
| Método | Rota | Descrição | Acesso |
|---|---|---|---|
| `GET` | `/api/maintenances` | Lista chamados (filtros: `status`, `priority`, `unit`) | JWT |
| `GET` | `/api/maintenances/metrics` | Métricas de chamados, custos e SLA | JWT |
| `GET` | `/api/maintenances/:id` | Detalhes de um chamado | JWT |
| `POST` | `/api/maintenances` | Abre chamado com cálculo automático de SLA | JWT |
| `PATCH` | `/api/maintenances/:id/status` | Transiciona status (`open` → `in_progress` → `completed` / `cancelled`) | JWT (`ADMIN` ou `TECHNICIAN`) |
| `POST` | `/api/maintenances/:id/comments` | Adiciona comentário ao chamado | JWT |
| `DELETE` | `/api/maintenances/:id` | Exclui chamado | JWT (`ADMIN`) |

### Ordens de Serviço (OS)
| Método | Rota | Descrição | Acesso |
|---|---|---|---|
| `GET` | `/api/service-orders` | Lista ordens de serviço | JWT |
| `GET` | `/api/service-orders/:id` | Detalhes de uma OS | JWT |
| `POST` | `/api/service-orders` | Cria OS (com vínculo opcional a um chamado) | JWT |
| `PATCH` | `/api/service-orders/:id/status` | Transiciona pagamento (`pending` → `approved` → `paid` / `rejected`) | JWT (`ADMIN`) |
| `POST` | `/api/service-orders/:id/comments` | Adiciona comentário à OS | JWT |
| `DELETE` | `/api/service-orders/:id` | Exclui OS | JWT (`ADMIN`) |

---

## Testes Automatizados e Build

```bash
# Executar todos os testes (Domínio, Casos de Uso e Integração HTTP)
npm test

# Compilar TypeScript para JavaScript (pasta dist/)
npm run build
```

---

## Documentação e Coleções de Teste

- [Documentação Técnica Completa](docs/DOCUMENTACAO_TECNICA.md)
- [Diagramas UML (Casos de Uso, Classes e Sequência)](docs/DIAGRAMAS_UML.md)
- [Coleção HTTP (REST Client / Insomnia)](docs/api-collection.http)
- [Coleção Postman](docs/postman_collection.json)
