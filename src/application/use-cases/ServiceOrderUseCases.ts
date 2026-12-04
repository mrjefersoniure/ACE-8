import crypto from "crypto";
import { ServiceOrder, ServiceOrderCommentItem } from "../../domain/entities/ServiceOrder.js";
import { ForbiddenError, NotFoundError, ValidationError } from "../../domain/errors/DomainError.js";
import { DomainEventDispatcher } from "../../domain/events/DomainEvent.js";
import { IMaintenanceRepository } from "../../domain/repositories/IMaintenanceRepository.js";
import { IServiceOrderRepository, ServiceOrderFilter } from "../../domain/repositories/IServiceOrderRepository.js";
import {
  AddServiceOrderCommentInput,
  CreateServiceOrderInput,
  ServiceOrderOutput,
  toServiceOrderOutput,
  TransitionServiceOrderStatusInput,
} from "../dtos/ServiceOrderDtos.js";

export class CreateServiceOrderUseCase {
  constructor(
    private readonly serviceOrderRepository: IServiceOrderRepository,
    private readonly maintenanceRepository: IMaintenanceRepository,
    private readonly eventDispatcher: DomainEventDispatcher
  ) {}

  public async execute(input: CreateServiceOrderInput): Promise<ServiceOrderOutput> {
    if (input.maintenanceRequestId) {
      const maintenance = await this.maintenanceRepository.findById(input.maintenanceRequestId);
      if (!maintenance) {
        throw new NotFoundError("Chamado de manutenção vinculado não encontrado.");
      }
    }

    const order = ServiceOrder.create({
      id: crypto.randomUUID(),
      description: input.description,
      amount: input.amount,
      expenseDate: input.expenseDate,
      unit: input.unit,
      category: input.category,
      notes: input.notes,
      maintenanceRequestId: input.maintenanceRequestId ?? null,
      requesterId: input.requesterId,
    });

    const saved = await this.serviceOrderRepository.create(order);

    await this.eventDispatcher.dispatch({
      eventName: "service_order.created",
      occurredAt: new Date(),
      payload: {
        id: saved.id,
        unit: saved.unit,
        amount: saved.amount,
        maintenanceRequestId: saved.maintenanceRequestId,
      },
    });

    return toServiceOrderOutput(saved);
  }
}

export class ListServiceOrdersUseCase {
  constructor(private readonly serviceOrderRepository: IServiceOrderRepository) {}

  public async execute(filter?: ServiceOrderFilter): Promise<ServiceOrderOutput[]> {
    const items = await this.serviceOrderRepository.findAll(filter);
    return items.map(toServiceOrderOutput);
  }
}

export class GetServiceOrderByIdUseCase {
  constructor(private readonly serviceOrderRepository: IServiceOrderRepository) {}

  public async execute(id: string): Promise<ServiceOrderOutput> {
    const item = await this.serviceOrderRepository.findById(id);
    if (!item) {
      throw new NotFoundError("Ordem de serviço não encontrada.");
    }
    return toServiceOrderOutput(item);
  }
}

export class TransitionServiceOrderStatusUseCase {
  constructor(
    private readonly serviceOrderRepository: IServiceOrderRepository,
    private readonly eventDispatcher: DomainEventDispatcher
  ) {}

  public async execute(input: TransitionServiceOrderStatusInput): Promise<ServiceOrderOutput> {
    if (input.actorRole !== "ADMIN") {
      throw new ForbiddenError("Apenas administradores podem aprovar, pagar ou rejeitar ordens de serviço.");
    }

    const order = await this.serviceOrderRepository.findById(input.id);
    if (!order) {
      throw new NotFoundError("Ordem de serviço não encontrada.");
    }

    const previousStatus = order.paymentStatus;
    order.transitionPaymentStatus(input.paymentStatus);

    const updated = await this.serviceOrderRepository.update(order);

    await this.eventDispatcher.dispatch({
      eventName: "service_order.status_changed",
      occurredAt: new Date(),
      payload: {
        id: updated.id,
        previousStatus,
        newStatus: updated.paymentStatus,
      },
    });

    return toServiceOrderOutput(updated);
  }
}

export class AddServiceOrderCommentUseCase {
  constructor(private readonly serviceOrderRepository: IServiceOrderRepository) {}

  public async execute(input: AddServiceOrderCommentInput): Promise<ServiceOrderCommentItem> {
    if (!input.comment.trim()) {
      throw new ValidationError("Comentário não pode ser vazio.");
    }

    const order = await this.serviceOrderRepository.findById(input.serviceOrderId);
    if (!order) {
      throw new NotFoundError("Ordem de serviço não encontrada.");
    }

    return this.serviceOrderRepository.addComment(
      input.serviceOrderId,
      input.userId,
      input.comment.trim()
    );
  }
}

export class DeleteServiceOrderUseCase {
  constructor(private readonly serviceOrderRepository: IServiceOrderRepository) {}

  public async execute(id: string, actorRole: string): Promise<void> {
    if (actorRole !== "ADMIN") {
      throw new ForbiddenError("Apenas administradores podem excluir ordens de serviço.");
    }
    const order = await this.serviceOrderRepository.findById(id);
    if (!order) {
      throw new NotFoundError("Ordem de serviço não encontrada.");
    }
    await this.serviceOrderRepository.delete(id);
  }
}
