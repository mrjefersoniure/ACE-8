# Diagramas UML — MVP API RESTful (Sistema Zaut)

## 1. Diagrama de Casos de Uso

```mermaid
flowchart LR
    Colab(["Colaborador"])
    Tec(["Técnico de Manutenção"])
    Admin(["Administrador"])

    subgraph Sistema["API RESTful Zaut - Manutenção & OS"]
        UC1["UC01: Autenticar-se (Login/Registro)"]
        UC2["UC02: Abrir Chamado de Manutenção"]
        UC3["UC03: Consultar Chamados e Métricas"]
        UC4["UC04: Comentar em Chamado / OS"]
        UC5["UC05: Atualizar Status do Chamado"]
        UC6["UC06: Criar Ordem de Serviço"]
        UC7["UC07: Aprovar / Pagar / Rejeitar OS"]
        UC8["UC08: Excluir Chamado ou OS"]
    end

    Colab --> UC1
    Colab --> UC2
    Colab --> UC3
    Colab --> UC4

    Tec --> UC1
    Tec --> UC2
    Tec --> UC3
    Tec --> UC4
    Tec --> UC5
    Tec --> UC6

    Admin --> UC1
    Admin --> UC3
    Admin --> UC4
    Admin --> UC5
    Admin --> UC6
    Admin --> UC7
    Admin --> UC8
```

---

## 2. Diagrama de Classes (Domínio, Repositórios e Padrões)

```mermaid
classDiagram
    class User {
        +string id
        +string name
        +Email email
        +string passwordHash
        +UserRole role
        +boolean active
        +canManageMaintenance() boolean
        +canApproveServiceOrder() boolean
    }

    class MaintenanceRequest {
        +string id
        +string occurrence
        +string unit
        +string category
        +Priority priority
        +MaintenanceStatus status
        +Money estimatedCost
        +Date slaDeadline
        +string requesterId
        +transitionStatus(nextStatus, cancelReason) void
        +isSlaBreached(referenceDate) boolean
    }

    class ServiceOrder {
        +string id
        +string description
        +Money amount
        +ServiceOrderStatus paymentStatus
        +string expenseDate
        +string unit
        +string requesterId
        +string maintenanceRequestId
        +transitionPaymentStatus(nextStatus) void
    }

    class ISlaStrategy {
        <<interface>>
        +calculateDeadline(fromDate) Date
        +getHours() number
    }

    class SlaStrategyRegistry {
        +getStrategy(priority) ISlaStrategy
    }

    class DomainEventDispatcher {
        +subscribe(eventName, observer) void
        +dispatch(event) Promise~void~
    }

    class IDomainEventObserver {
        <<interface>>
        +handle(event) void
    }

    class IMaintenanceRepository {
        <<interface>>
        +findAll(filter) Promise~MaintenanceRequest[]~
        +findById(id) Promise~MaintenanceRequest~
        +create(request) Promise~MaintenanceRequest~
        +update(request) Promise~MaintenanceRequest~
    }

    class IServiceOrderRepository {
        <<interface>>
        +findAll(filter) Promise~ServiceOrder[]~
        +findById(id) Promise~ServiceOrder~
        +create(order) Promise~ServiceOrder~
        +update(order) Promise~ServiceOrder~
    }

    User "1" --> "0..*" MaintenanceRequest : solicita
    User "1" --> "0..*" ServiceOrder : cria
    MaintenanceRequest "0..1" <-- "0..*" ServiceOrder : vincula
    MaintenanceRequest ..> SlaStrategyRegistry : usa
    SlaStrategyRegistry --> ISlaStrategy : seleciona
    DomainEventDispatcher o-- IDomainEventObserver : notifica
```

---

## 3. Diagrama de Sequência — Abertura de Chamado de Manutenção (Strategy + Observer)

```mermaid
sequenceDiagram
    actor C as Colaborador
    participant R as Express Router + Auth
    participant Ctrl as MaintenanceController
    participant UC as CreateMaintenanceRequestUseCase
    participant SLA as SlaStrategyRegistry
    participant Ent as MaintenanceRequest
    participant Repo as IMaintenanceRepository
    participant Disp as DomainEventDispatcher
    participant Obs as AuditLogObserver

    C->>R: POST /api/maintenances (Bearer JWT + JSON)
    R->>Ctrl: create(req, res)
    Ctrl->>UC: execute(CreateMaintenanceInput)
    UC->>SLA: getStrategy(priority)
    SLA-->>UC: ISlaStrategy (ex: 24h)
    UC->>Ent: MaintenanceRequest.create(input, slaRegistry)
    Ent-->>UC: entidade validada com slaDeadline
    UC->>Repo: create(entity)
    Repo-->>UC: savedEntity
    UC->>Disp: dispatch("maintenance.created")
    Disp->>Obs: handle(event)
    UC-->>Ctrl: MaintenanceOutput DTO
    Ctrl-->>C: 201 Created (JSON)
```

---

## 4. Diagrama de Sequência — Aprovação de Ordem de Serviço (RBAC + Máquina de Estados)

```mermaid
sequenceDiagram
    actor A as Administrador
    participant Ctrl as ServiceOrderController
    participant UC as TransitionServiceOrderStatusUseCase
    participant Repo as IServiceOrderRepository
    participant Ent as ServiceOrder
    participant Disp as DomainEventDispatcher

    A->>Ctrl: PATCH /api/service-orders/:id/status (paymentStatus: "approved")
    Ctrl->>UC: execute(id, "approved", actorRole)
    alt actorRole != "ADMIN"
        UC-->>Ctrl: ForbiddenError (403)
    else actorRole == "ADMIN"
        UC->>Repo: findById(id)
        Repo-->>UC: ServiceOrder
        UC->>Ent: transitionPaymentStatus("approved")
        Ent-->>UC: status atualizado (ou ConflictError 409)
        UC->>Repo: update(order)
        Repo-->>UC: updatedOrder
        UC->>Disp: dispatch("service_order.status_changed")
        UC-->>Ctrl: ServiceOrderOutput DTO
        Ctrl-->>A: 200 OK (JSON)
    end
```
