import { PrismaClient } from "@prisma/client";
import { ServiceOrder, ServiceOrderCommentItem } from "../../domain/entities/ServiceOrder.js";
import { IServiceOrderRepository, ServiceOrderFilter } from "../../domain/repositories/IServiceOrderRepository.js";

/**
 * Adapter de Persistência (GoF Adapter + Repository) para ServiceOrder com Prisma.
 */
export class PrismaServiceOrderRepository implements IServiceOrderRepository {
  constructor(private readonly prisma: PrismaClient) {}

  private toDomain(row: any): ServiceOrder {
    const comments: ServiceOrderCommentItem[] = (row.comments ?? []).map((c: any) => ({
      id: c.id,
      userId: c.userId,
      userName: c.user?.name,
      comment: c.comment,
      createdAt: c.createdAt,
    }));

    return ServiceOrder.create({
      id: row.id,
      description: row.description,
      amount: row.amount,
      paymentStatus: row.paymentStatus,
      expenseDate: row.expenseDate,
      unit: row.unit,
      category: row.category,
      notes: row.notes,
      requesterId: row.requesterId,
      maintenanceRequestId: row.maintenanceRequestId,
      comments,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  public async findAll(filter?: ServiceOrderFilter): Promise<ServiceOrder[]> {
    const where: Record<string, string> = {};
    if (filter?.paymentStatus) where.paymentStatus = filter.paymentStatus;
    if (filter?.unit) where.unit = filter.unit;
    if (filter?.maintenanceRequestId) where.maintenanceRequestId = filter.maintenanceRequestId;

    const rows = await this.prisma.serviceOrder.findMany({
      where,
      include: {
        comments: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((row) => this.toDomain(row));
  }

  public async findById(id: string): Promise<ServiceOrder | null> {
    const row = await this.prisma.serviceOrder.findUnique({
      where: { id },
      include: {
        comments: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    return row ? this.toDomain(row) : null;
  }

  public async create(order: ServiceOrder): Promise<ServiceOrder> {
    const created = await this.prisma.serviceOrder.create({
      data: {
        id: order.id,
        description: order.description,
        amount: order.amount,
        paymentStatus: order.paymentStatus,
        expenseDate: order.expenseDate,
        unit: order.unit,
        category: order.category,
        notes: order.notes,
        requesterId: order.requesterId,
        maintenanceRequestId: order.maintenanceRequestId,
      },
      include: {
        comments: {
          include: { user: { select: { name: true } } },
        },
      },
    });
    return this.toDomain(created);
  }

  public async update(order: ServiceOrder): Promise<ServiceOrder> {
    const updated = await this.prisma.serviceOrder.update({
      where: { id: order.id },
      data: {
        paymentStatus: order.paymentStatus,
        notes: order.notes,
      },
      include: {
        comments: {
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    return this.toDomain(updated);
  }

  public async delete(id: string): Promise<void> {
    await this.prisma.serviceOrder.delete({ where: { id } });
  }

  public async addComment(
    serviceOrderId: string,
    userId: string,
    comment: string
  ): Promise<ServiceOrderCommentItem> {
    const created = await this.prisma.serviceOrderComment.create({
      data: { serviceOrderId, userId, comment },
      include: { user: { select: { name: true } } },
    });
    return {
      id: created.id,
      userId: created.userId,
      userName: created.user?.name,
      comment: created.comment,
      createdAt: created.createdAt,
    };
  }
}
