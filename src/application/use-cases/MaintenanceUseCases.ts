import crypto from "crypto";
import { MaintenanceCommentItem, MaintenanceRequest } from "../../domain/entities/MaintenanceRequest.js";
import { ForbiddenError, NotFoundError, ValidationError } from "../../domain/errors/DomainError.js";
import { DomainEventDispatcher } from "../../domain/events/DomainEvent.js";
import { IMaintenanceRepository, MaintenanceFilter } from "../../domain/repositories/IMaintenanceRepository.js";
import { SlaStrategyRegistry } from "../../domain/strategies/PrioritySlaStrategy.js";
import {
  AddMaintenanceCommentInput,
  CreateMaintenanceInput,
  MaintenanceOutput,
  toMaintenanceOutput,
  TransitionMaintenanceStatusInput,
} from "../dtos/MaintenanceDtos.js";

export class CreateMaintenanceRequestUseCase {
  constructor(
    private readonly maintenanceRepository: IMaintenanceRepository,
    private readonly eventDispatcher: DomainEventDispatcher,
    private readonly slaRegistry = new SlaStrategyRegistry()
  ) {}

  public async execute(input: CreateMaintenanceInput): Promise<MaintenanceOutput> {
    const entity = MaintenanceRequest.create(
      {
        id: crypto.randomUUID(),
        occurrence: input.occurrence,
        unit: input.unit,
        category: input.category,
        priority: input.priority,
        estimatedCost: input.estimatedCost,
        requesterId: input.requesterId,
      },
      this.slaRegistry
    );

    const saved = await this.maintenanceRepository.create(entity);

    await this.eventDispatcher.dispatch({
      eventName: "maintenance.created",
      occurredAt: new Date(),
      payload: {
        id: saved.id,
        unit: saved.unit,
        priority: saved.priority,
        occurrence: saved.occurrence,
        slaDeadline: saved.slaDeadline.toISOString(),
      },
    });

    return toMaintenanceOutput(saved);
  }
}

export class ListMaintenanceRequestsUseCase {
  constructor(private readonly maintenanceRepository: IMaintenanceRepository) {}

  public async execute(filter?: MaintenanceFilter): Promise<MaintenanceOutput[]> {
    const items = await this.maintenanceRepository.findAll(filter);
    return items.map(toMaintenanceOutput);
  }
}

export class GetMaintenanceRequestByIdUseCase {
  constructor(private readonly maintenanceRepository: IMaintenanceRepository) {}

  public async execute(id: string): Promise<MaintenanceOutput> {
    const item = await this.maintenanceRepository.findById(id);
    if (!item) {
      throw new NotFoundError("Solicitação de manutenção não encontrada.");
    }
    return toMaintenanceOutput(item);
  }
}

export class TransitionMaintenanceStatusUseCase {
  constructor(
    private readonly maintenanceRepository: IMaintenanceRepository,
    private readonly eventDispatcher: DomainEventDispatcher
  ) {}

  public async execute(input: TransitionMaintenanceStatusInput): Promise<MaintenanceOutput> {
    if (input.actorRole !== "ADMIN" && input.actorRole !== "TECHNICIAN") {
      throw new ForbiddenError("Apenas administradores ou técnicos podem alterar o status do chamado.");
    }

    const item = await this.maintenanceRepository.findById(input.id);
    if (!item) {
      throw new NotFoundError("Solicitação de manutenção não encontrada.");
    }

    const previousStatus = item.status;
    item.transitionStatus(input.status, input.cancelReason);

    const updated = await this.maintenanceRepository.update(item);

    await this.eventDispatcher.dispatch({
      eventName: "maintenance.status_changed",
      occurredAt: new Date(),
      payload: {
        id: updated.id,
        previousStatus,
        newStatus: updated.status,
      },
    });

    return toMaintenanceOutput(updated);
  }
}

export class AddMaintenanceCommentUseCase {
  constructor(private readonly maintenanceRepository: IMaintenanceRepository) {}

  public async execute(input: AddMaintenanceCommentInput): Promise<MaintenanceCommentItem> {
    if (!input.comment.trim()) {
      throw new ValidationError("Comentário não pode ser vazio.");
    }

    const item = await this.maintenanceRepository.findById(input.maintenanceRequestId);
    if (!item) {
      throw new NotFoundError("Solicitação de manutenção não encontrada.");
    }

    return this.maintenanceRepository.addComment(
      input.maintenanceRequestId,
      input.userId,
      input.comment.trim()
    );
  }
}

export class DeleteMaintenanceRequestUseCase {
  constructor(private readonly maintenanceRepository: IMaintenanceRepository) {}

  public async execute(id: string, actorRole: string): Promise<void> {
    if (actorRole !== "ADMIN") {
      throw new ForbiddenError("Apenas administradores podem excluir solicitações de manutenção.");
    }
    const item = await this.maintenanceRepository.findById(id);
    if (!item) {
      throw new NotFoundError("Solicitação de manutenção não encontrada.");
    }
    await this.maintenanceRepository.delete(id);
  }
}

export class GetMaintenanceMetricsUseCase {
  constructor(private readonly maintenanceRepository: IMaintenanceRepository) {}

  public async execute() {
    const all = await this.maintenanceRepository.findAll();
    const byStatus: Record<string, number> = {
      open: 0,
      in_progress: 0,
      completed: 0,
      cancelled: 0,
    };
    let totalEstimatedCost = 0;
    let slaBreachedCount = 0;

    for (const item of all) {
      byStatus[item.status] = (byStatus[item.status] ?? 0) + 1;
      totalEstimatedCost += item.estimatedCost;
      if (item.isSlaBreached()) {
        slaBreachedCount += 1;
      }
    }

    return {
      total: all.length,
      byStatus,
      totalEstimatedCost: Math.round(totalEstimatedCost * 100) / 100,
      slaBreachedCount,
    };
  }
}
