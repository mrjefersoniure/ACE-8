import crypto from "crypto";
import { MaintenanceCommentItem, MaintenanceRequest } from "../../src/domain/entities/MaintenanceRequest.js";
import { ServiceOrder, ServiceOrderCommentItem } from "../../src/domain/entities/ServiceOrder.js";
import { User } from "../../src/domain/entities/User.js";
import { IMaintenanceRepository, MaintenanceFilter } from "../../src/domain/repositories/IMaintenanceRepository.js";
import { IServiceOrderRepository, ServiceOrderFilter } from "../../src/domain/repositories/IServiceOrderRepository.js";
import { IUserRepository } from "../../src/domain/repositories/IUserRepository.js";

/**
 * Implementações em memória (SOLID LSP) para testes rápidos sem banco físico.
 */
export class InMemoryUserRepository implements IUserRepository {
  public items: User[] = [];

  async findById(id: string): Promise<User | null> {
    return this.items.find((u) => u.id === id) ?? null;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.items.find((u) => u.email === email) ?? null;
  }

  async create(user: User): Promise<User> {
    this.items.push(user);
    return user;
  }
}

export class InMemoryMaintenanceRepository implements IMaintenanceRepository {
  public items: MaintenanceRequest[] = [];
  private commentsMap = new Map<string, MaintenanceCommentItem[]>();

  async findAll(filter?: MaintenanceFilter): Promise<MaintenanceRequest[]> {
    return this.items.filter((item) => {
      if (filter?.status && item.status !== filter.status) return false;
      if (filter?.priority && item.priority !== filter.priority) return false;
      if (filter?.unit && item.unit !== filter.unit) return false;
      return true;
    });
  }

  async findById(id: string): Promise<MaintenanceRequest | null> {
    const found = this.items.find((item) => item.id === id);
    if (!found) return null;
    return MaintenanceRequest.create({
      id: found.id,
      occurrence: found.occurrence,
      unit: found.unit,
      category: found.category,
      priority: found.priority,
      status: found.status,
      estimatedCost: found.estimatedCost,
      slaDeadline: found.slaDeadline,
      cancelReason: found.cancelReason,
      requesterId: found.requesterId,
      comments: this.commentsMap.get(found.id) ?? [],
      createdAt: found.createdAt,
      updatedAt: found.updatedAt,
    });
  }

  async create(request: MaintenanceRequest): Promise<MaintenanceRequest> {
    this.items.push(request);
    return request;
  }

  async update(request: MaintenanceRequest): Promise<MaintenanceRequest> {
    const idx = this.items.findIndex((item) => item.id === request.id);
    if (idx >= 0) this.items[idx] = request;
    return request;
  }

  async delete(id: string): Promise<void> {
    this.items = this.items.filter((item) => item.id !== id);
  }

  async addComment(
    maintenanceRequestId: string,
    userId: string,
    comment: string
  ): Promise<MaintenanceCommentItem> {
    const item: MaintenanceCommentItem = {
      id: crypto.randomUUID(),
      userId,
      comment,
      createdAt: new Date(),
    };
    const list = this.commentsMap.get(maintenanceRequestId) ?? [];
    list.push(item);
    this.commentsMap.set(maintenanceRequestId, list);
    return item;
  }
}

export class InMemoryServiceOrderRepository implements IServiceOrderRepository {
  public items: ServiceOrder[] = [];
  private commentsMap = new Map<string, ServiceOrderCommentItem[]>();

  async findAll(filter?: ServiceOrderFilter): Promise<ServiceOrder[]> {
    return this.items.filter((item) => {
      if (filter?.paymentStatus && item.paymentStatus !== filter.paymentStatus) return false;
      if (filter?.unit && item.unit !== filter.unit) return false;
      if (filter?.maintenanceRequestId && item.maintenanceRequestId !== filter.maintenanceRequestId) {
        return false;
      }
      return true;
    });
  }

  async findById(id: string): Promise<ServiceOrder | null> {
    const found = this.items.find((item) => item.id === id);
    if (!found) return null;
    return ServiceOrder.create({
      id: found.id,
      description: found.description,
      amount: found.amount,
      paymentStatus: found.paymentStatus,
      expenseDate: found.expenseDate,
      unit: found.unit,
      category: found.category,
      notes: found.notes,
      requesterId: found.requesterId,
      maintenanceRequestId: found.maintenanceRequestId,
      comments: this.commentsMap.get(found.id) ?? [],
      createdAt: found.createdAt,
      updatedAt: found.updatedAt,
    });
  }

  async create(order: ServiceOrder): Promise<ServiceOrder> {
    this.items.push(order);
    return order;
  }

  async update(order: ServiceOrder): Promise<ServiceOrder> {
    const idx = this.items.findIndex((item) => item.id === order.id);
    if (idx >= 0) this.items[idx] = order;
    return order;
  }

  async delete(id: string): Promise<void> {
    this.items = this.items.filter((item) => item.id !== id);
  }

  async addComment(
    serviceOrderId: string,
    userId: string,
    comment: string
  ): Promise<ServiceOrderCommentItem> {
    const item: ServiceOrderCommentItem = {
      id: crypto.randomUUID(),
      userId,
      comment,
      createdAt: new Date(),
    };
    const list = this.commentsMap.get(serviceOrderId) ?? [];
    list.push(item);
    this.commentsMap.set(serviceOrderId, list);
    return item;
  }
}
