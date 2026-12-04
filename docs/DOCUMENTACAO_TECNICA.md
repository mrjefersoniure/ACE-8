# Documentação Técnica — MVP API RESTful (Sistema Zaut: Manutenção e Ordens de Serviço)

**Disciplina:** Análise e Projeto de Sistemas II (APS II)  
**Instituição:** Centro Universitário Católica de Quixadá (UniCatólica) — 2026.2  
**Contexto:** Adaptação do módulo operacional de Manutenção e Ordens de Serviço do Sistema Zaut para um MVP com API RESTful, aplicando Clean Architecture, DDD, SOLID e padrões GoF/GRASP.

---

## 1. Visão Geral do Problema e Escopo do MVP

Redes de academias e empresas multi-unidades enfrentam dificuldades para rastrear chamados de manutenção corretiva/preventiva e aprovar ordens de serviço (OS) financeiras vinculadas. O MVP resolve esse fluxo central com uma API RESTful autenticada via JWT, controle de acesso por perfil (`ADMIN`, `TECHNICIAN`, `COLLABORATOR`), cálculo automático de SLA por prioridade e máquina de estados rigorosa.

---

## 2. Levantamento de Requisitos

### 2.1 Requisitos Funcionais (RF)
- **RF01 — Cadastro e Autenticação de Usuários:** Permitir registro (`POST /api/auth/register`), login com JWT (`POST /api/auth/login`) e consulta ao perfil autenticado (`GET /api/auth/me`).
- **RF02 — Abertura de Chamados de Manutenção:** Permitir que qualquer usuário autenticado abra um chamado informando ocorrência, unidade, categoria, prioridade (`low`, `medium`, `high`, `urgent`) e custo estimado (`POST /api/maintenances`), calculando automaticamente o prazo de SLA.
- **RF03 — Consulta e Filtragem de Chamados:** Listar chamados com filtros por `status`, `priority` e `unit` (`GET /api/maintenances`), consultar detalhes (`GET /api/maintenances/:id`) e métricas agregadas (`GET /api/maintenances/metrics`).
- **RF04 — Fluxo de Atendimento (Máquina de Estados):** Permitir que `TECHNICIAN` ou `ADMIN` transicionem o status (`open` -> `in_progress` -> `completed`, ou `cancelled` com motivo obrigatório) via `PATCH /api/maintenances/:id/status`.
- **RF05 — Comentários em Chamados e Ordens de Serviço:** Permitir histórico colaborativo via `POST /api/maintenances/:id/comments` e `POST /api/service-orders/:id/comments`.
- **RF06 — Gestão de Ordens de Serviço (OS):** Criar OS vinculada opcionalmente a um chamado (`POST /api/service-orders`), listar/detalhar (`GET /api/service-orders`) e controlar aprovação/pagamento (`pending` -> `approved` -> `paid` ou `rejected`) restrito ao perfil `ADMIN` (`PATCH /api/service-orders/:id/status`).

### 2.2 Requisitos Não Funcionais (RNF)
- **RNF01 — Arquitetura Desacoplada:** Separação em Clean Architecture (`domain`, `application`, `infrastructure`, `presentation`).
- **RNF02 — Tipagem Estática:** Implementação integral em TypeScript (`strict: true`).
- **RNF03 — Segurança:** Senhas armazenadas com hash `bcryptjs` e autenticação stateless via JWT (`Bearer Token`).
- **RNF04 — Validação e Tratamento de Erros:** Validação de entrada com Zod e middleware centralizado retornando códigos HTTP semânticos (`400`, `401`, `403`, `404`, `409`, `500`).
- **RNF05 — Portabilidade para Demonstração:** Banco SQLite local gerenciado via Prisma ORM, dispensando servidores externos na apresentação.
- **RNF06 — Testabilidade:** Cobertura por testes unitários (Domínio e Casos de Uso) e testes de integração HTTP com Vitest.

---

## 3. Arquitetura em Camadas / Clean Architecture e DDD

```
src/
├── domain/          # Regras de negócio puras (sem dependências de frameworks)
│   ├── entities/    # Entidades/Agregados: User, MaintenanceRequest, ServiceOrder
│   ├── value-objects/ # Email, Money, Priority, MaintenanceStatus, ServiceOrderStatus
│   ├── strategies/  # PrioritySlaStrategy (cálculo de SLA)
│   ├── events/      # DomainEventDispatcher (Observer)
│   ├── repositories/# Interfaces (Portas): IUserRepository, IMaintenanceRepository, IServiceOrderRepository
│   └── errors/      # Hierarquia DomainError
├── application/     # Orquestração de casos de uso e DTOs
│   ├── dtos/        # Objetos de transferência de entrada/saída
│   ├── interfaces/  # IPasswordHasher, ITokenService
│   └── use-cases/   # Casos de uso (Auth, Maintenance, ServiceOrder)
├── infrastructure/  # Detalhes externos (Adapters)
│   ├── database/    # PrismaClient + Prisma*Repository
│   ├── security/    # BcryptPasswordHasher, JwtTokenService
│   └── notifications/# AuditLogObserver
└── presentation/    # Interface HTTP RESTful (Express)
    ├── controllers/ # AuthController, MaintenanceController, ServiceOrderController
    ├── middlewares/ # authMiddleware, validateBody, errorHandler
    ├── factories/   # AppContainerFactory (Composition Root)
    └── routes/      # createApiRouter
```

### Noções de DDD Aplicadas
- **Agregados Raiz:** `MaintenanceRequest` e `ServiceOrder` encapsulam invariantes e protegem transições de estado.
- **Value Objects:** `Email`, `Money`, `Priority`, `MaintenanceStatus` e `ServiceOrderStatus` garantem validade por construção e imutabilidade.
- **Eventos de Domínio:** `maintenance.created`, `maintenance.status_changed`, `service_order.created`, `service_order.status_changed`.

---

## 4. Princípios SOLID Aplicados

| Princípio | Aplicação Concreta no Projeto |
|---|---|
| **S — Single Responsibility** | Cada caso de uso (`CreateMaintenanceRequestUseCase`, `TransitionMaintenanceStatusUseCase`, etc.) executa uma única ação de negócio; controllers apenas traduzem HTTP ↔ DTO. |
| **O — Open/Closed** | `SlaStrategyRegistry` permite adicionar novos níveis/regras de SLA implementando `ISlaStrategy` sem alterar `MaintenanceRequest` ou os casos de uso; `DomainEventDispatcher` aceita novos observers sem modificar quem emite o evento. |
| **L — Liskov Substitution** | `Prisma*Repository` (produção) e `InMemory*Repository` (testes) implementam as mesmas interfaces `I*Repository` e são totalmente substituíveis sem quebrar os casos de uso. |
| **I — Interface Segregation** | Interfaces pequenas e focadas: `IPasswordHasher`, `ITokenService`, `IUserRepository`, `IMaintenanceRepository`, `IServiceOrderRepository`. |
| **D — Dependency Inversion** | As camadas `domain` e `application` dependem apenas de abstrações (`IUserRepository`, `IPasswordHasher`, `ITokenService`), nunca de `PrismaClient`, `bcryptjs` ou `express`. |

---

## 5. Padrões de Projeto GoF e GRASP Selecionados

### 5.1 Padrões GoF (Gang of Four)
1. **Strategy (`src/domain/strategies/PrioritySlaStrategy.ts`):** Encapsula algoritmos de cálculo de prazo SLA (`urgent`: 4h, `high`: 24h, `medium`: 72h, `low`: 168h), evitando condicionais rígidas nos casos de uso.
2. **Observer (`src/domain/events/DomainEvent.ts` + `src/infrastructure/notifications/AuditLogObserver.ts`):** Desacopla a criação/transição de chamados e ordens de serviço da emissão de logs de auditoria ou notificações futuras.
3. **Factory Method (`src/presentation/factories/AppContainerFactory.ts`):** Centraliza a criação e injeção de dependências (`createWithPrisma` para produção e `createWithRepositories` para testes).
4. **Adapter (`Prisma*Repository`, `BcryptPasswordHasher`, `JwtTokenService`):** Adapta bibliotecas externas (Prisma, bcryptjs, jsonwebtoken) para as interfaces esperadas pela camada de aplicação.

### 5.2 Padrões GRASP
1. **Controller (`AuthController`, `MaintenanceController`, `ServiceOrderController`):** Recebe requisições HTTP e delega para os casos de uso correspondentes.
2. **Creator (`MaintenanceRequest.create`, `ServiceOrder.create`, `AppContainerFactory`):** Responsabiliza as próprias entidades/fábricas pela instanciação válida de seus objetos e value objects.
3. **Information Expert (`MaintenanceStatus`, `ServiceOrderStatus`, `Money`):** A validação de transições permitidas e regras monetárias reside exatamente no objeto que detém a informação.
4. **Low Coupling & High Cohesion:** Camadas isoladas por contratos, facilitando manutenção e testes unitários sem banco de dados.
5. **Polymorphism:** Uso polimórfico de repositórios (`Prisma` vs `InMemory`) e estratégias de SLA (`ISlaStrategy`).

---

## 6. Catálogo de Endpoints da API RESTful

| Método | Rota | Descrição | Autenticação / Perfil |
|---|---|---|---|
| `GET` | `/api/health` | Status da API | Pública |
| `POST` | `/api/auth/register` | Cadastro de usuário | Pública |
| `POST` | `/api/auth/login` | Autenticação e emissão de JWT | Pública |
| `GET` | `/api/auth/me` | Dados do usuário logado | JWT |
| `GET` | `/api/maintenances` | Lista chamados (filtros: `status`, `priority`, `unit`) | JWT |
| `GET` | `/api/maintenances/metrics` | Métricas de chamados, custo e SLA | JWT |
| `GET` | `/api/maintenances/:id` | Detalhes de um chamado | JWT |
| `POST` | `/api/maintenances` | Abre novo chamado (calcula SLA) | JWT |
| `PATCH` | `/api/maintenances/:id/status` | Transiciona status do chamado | JWT (`ADMIN` ou `TECHNICIAN`) |
| `POST` | `/api/maintenances/:id/comments` | Adiciona comentário ao chamado | JWT |
| `DELETE` | `/api/maintenances/:id` | Remove chamado | JWT (`ADMIN`) |
| `GET` | `/api/service-orders` | Lista ordens de serviço | JWT |
| `GET` | `/api/service-orders/:id` | Detalhes de uma OS | JWT |
| `POST` | `/api/service-orders` | Cria ordem de serviço | JWT |
| `PATCH` | `/api/service-orders/:id/status` | Aprova, paga ou rejeita OS | JWT (`ADMIN`) |
| `POST` | `/api/service-orders/:id/comments` | Adiciona comentário na OS | JWT |
| `DELETE` | `/api/service-orders/:id` | Remove OS | JWT (`ADMIN`) |
