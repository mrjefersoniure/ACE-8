import { describe, expect, it } from "vitest";
import { CreateMaintenanceRequestUseCase, TransitionMaintenanceStatusUseCase } from "../../src/application/use-cases/MaintenanceUseCases.js";
import { CreateServiceOrderUseCase, TransitionServiceOrderStatusUseCase } from "../../src/application/use-cases/ServiceOrderUseCases.js";
import { ForbiddenError } from "../../src/domain/errors/DomainError.js";
import { DomainEventDispatcher } from "../../src/domain/events/DomainEvent.js";
import { AuditLogObserver } from "../../src/infrastructure/notifications/AuditLogObserver.js";
import {
  InMemoryMaintenanceRepository,
  InMemoryServiceOrderRepository,
} from "../helpers/InMemoryRepositories.js";

describe("Application Layer - Use Cases & Observer", () => {
  it("deve criar chamado e disparar evento de domínio para o Observer", async () => {
    const maintRepo = new InMemoryMaintenanceRepository();
    const dispatcher = new DomainEventDispatcher();
    const observer = new AuditLogObserver();
    dispatcher.subscribe("maintenance.created", observer);

    const createMaint = new CreateMaintenanceRequestUseCase(maintRepo, dispatcher);
    const created = await createMaint.execute({
      occurrence: "Portão da garagem travado",
      unit: "Quixadá Centro",
      priority: "urgent",
      estimatedCost: 180,
      requesterId: "user-1",
    });

    expect(created.status).toBe("open");
    expect(created.priority).toBe("urgent");
    expect(observer.eventsLog).toHaveLength(1);
    expect(observer.eventsLog[0].eventName).toBe("maintenance.created");
  });

  it("deve bloquear transição de status de manutenção para COLLABORATOR", async () => {
    const maintRepo = new InMemoryMaintenanceRepository();
    const dispatcher = new DomainEventDispatcher();
    const createMaint = new CreateMaintenanceRequestUseCase(maintRepo, dispatcher);
    const transitionMaint = new TransitionMaintenanceStatusUseCase(maintRepo, dispatcher);

    const created = await createMaint.execute({
      occurrence: "Bebedouro sem refrigeração",
      unit: "Quixadá Centro",
      requesterId: "user-1",
    });

    await expect(
      transitionMaint.execute({
        id: created.id,
        status: "in_progress",
        actorRole: "COLLABORATOR",
      })
    ).rejects.toThrow(ForbiddenError);

    const updated = await transitionMaint.execute({
      id: created.id,
      status: "in_progress",
      actorRole: "TECHNICIAN",
    });
    expect(updated.status).toBe("in_progress");
  });

  it("deve vincular Ordem de Serviço a chamado e restringir aprovação ao ADMIN", async () => {
    const maintRepo = new InMemoryMaintenanceRepository();
    const soRepo = new InMemoryServiceOrderRepository();
    const dispatcher = new DomainEventDispatcher();

    const createMaint = new CreateMaintenanceRequestUseCase(maintRepo, dispatcher);
    const createSO = new CreateServiceOrderUseCase(soRepo, maintRepo, dispatcher);
    const transitionSO = new TransitionServiceOrderStatusUseCase(soRepo, dispatcher);

    const maint = await createMaint.execute({
      occurrence: "Infiltração no teto",
      unit: "Quixadá Centro",
      requesterId: "user-1",
    });

    const so = await createSO.execute({
      description: "Impermeabilização da laje",
      amount: 950,
      expenseDate: "2026-10-15",
      unit: "Quixadá Centro",
      maintenanceRequestId: maint.id,
      requesterId: "user-2",
    });

    await expect(
      transitionSO.execute({
        id: so.id,
        paymentStatus: "approved",
        actorRole: "TECHNICIAN",
      })
    ).rejects.toThrow(ForbiddenError);

    const approved = await transitionSO.execute({
      id: so.id,
      paymentStatus: "approved",
      actorRole: "ADMIN",
    });
    expect(approved.paymentStatus).toBe("approved");
  });
});
