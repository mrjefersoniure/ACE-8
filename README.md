# Sistema Zaut — MVP API RESTful de Manutenção e Ordens de Serviço

Projeto adaptado para o **Trabalho Final de Análise e Projeto de Sistemas II (APS II — UniCatólica 2026.2)**, aplicando **Clean Architecture**, **DDD**, **SOLID**, **Padrões GoF** (Strategy, Observer, Factory Method, Adapter) e **GRASP** (Controller, Creator, Information Expert, Low Coupling, High Cohesion, Polymorphism).

## Tecnologias
- **Node.js + TypeScript** (`strict: true`)
- **Express 5** (API RESTful)
- **Prisma ORM + SQLite** (`prisma/dev.db` local, sem dependências externas)
- **Zod** (validação de payloads)
- **JWT + Bcryptjs** (autenticação e RBAC)
- **Vitest** (testes unitários e de integração)

## Como Executar Localmente

```bash
# 1. Instalar dependências
npm install

# 2. Gerar Prisma Client e criar banco SQLite
npm run db:generate
npm run db:push

# 3. Popular dados iniciais (Admin, Técnico, Colaborador, Chamados e OS)
npm run db:seed

# 4. Iniciar servidor em desenvolvimento
npm run dev
```

A API estará disponível em `http://localhost:3001/api` (healthcheck: `GET /api/health`).

### Usuários de Demonstração (Seed)
| Perfil | E-mail | Senha |
|---|---|---|
| `ADMIN` | `admin@zaut.com` | `123456` |
| `TECHNICIAN` | `tecnico@zaut.com` | `123456` |
| `COLLABORATOR` | `colaborador@zaut.com` | `123456` |

## Testes e Build

```bash
# Executar suíte de testes (Domínio, Casos de Uso e Integração HTTP)
npm test

# Compilar TypeScript
npm run build
```

## Documentação e Coleções de Teste
- [Documentação Técnica Completa](docs/DOCUMENTACAO_TECNICA.md)
- [Diagramas UML (Casos de Uso, Classes e Sequência)](docs/DIAGRAMAS_UML.md)
- [Coleção HTTP (REST Client / Insomnia)](docs/api-collection.http)
- [Coleção Postman](docs/postman_collection.json)
