import { PrismaClient } from "@prisma/client";
import { MaintenanceCommentItem, MaintenanceRequest } from "../../domain/entities/MaintenanceRequest.js";
import { IMaintenanceRepository, MaintenanceFilter } from "../../domain/repositories/IMaintenanceRepository.js";

/**
 * Adapter de Persistência (GoF Adapter + Repository) para MaintenanceRequest com Prisma.
 */
export class PrismaMaintenanceRepository implements IMaintenanceRepository {
  constructor(private readonly prisma: PrismaClient) {}

  private toDomain(row: any): MaintenanceRequest {
    const comments: MaintenanceCommentItem[] = (row.comments ?? []).map((c: any) => ({
      id: c.id,
      userId: c.userId,
      userName: c.user?.name,
      comment: c.comment,
      createdAt: c.createdAt,
    }));

    return MaintenanceRequest.create({
      id: row.id,
      occurrence: row.occurrence,
      unit: row.unit,
      category: row.category,
      priority: row.priority,
      status: row.status,
      estimatedCost: row.estimatedCost,
      slaDeadline: row.slaDeadline,
      cancelReason: row.cancelReason,
      requesterId: row.requesterId,
      comments,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  public async findAll(filter?: MaintenanceFilter): Promise<MaintenanceRequest[]> {
    const where: Record<string, string> = {};
    if (filter?.status) where.status = filter.status;
    if (filter?.priority) where.priority = filter.priority;
    if (filter?.unit) where.unit = filter.unit;

    const rows = await this.prisma.maintenanceRequest.findMany({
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

  public async findById(id: string): Promise<MaintenanceRequest | null> {
    const row = await this.prisma.maintenanceRequest.findUnique({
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

  public async create(request: MaintenanceRequest): Promise<MaintenanceRequest> {
    const created = await this.prisma.maintenanceRequest.create({
      data: {
        id: request.id,
        occurrence: request.occurrence,
        unit: request.unit,
        category: request.category,
        priority: request.priority,
        status: request.status,
        estimatedCost: request.estimatedCost,
        slaDeadline: request.slaDeadline,
        cancelReason: request.cancelReason,
        requesterId: request.requesterId,
      },
      include: {
        comments: {
          include: { user: { select: { name: true } } },
        },
      },
    });
    return this.toDomain(created);
  }

  public async update(request: MaintenanceRequest): Promise<MaintenanceRequest> {
    const updated = await this.prisma.maintenanceRequest.update({
      where: { id: request.id },
      data: {
        occurrence: request.occurrence,
        unit: request.unit,
        category: request.category,
        priority: request.priority,
        status: request.status,
        estimatedCost: request.estimatedCost,
        cancelReason: request.cancelReason,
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
    await this.prisma.maintenanceRequest.delete({ where: { id } });
  }

  public async addComment(
    maintenanceRequestId: string,
    userId: string,
    comment: string
  ): Promise<MaintenanceCommentItem> {
    const created = await this.prisma.maintenanceComment.create({
      data: { maintenanceRequestId, userId, comment },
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
