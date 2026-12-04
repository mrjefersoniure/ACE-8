import { ValidationError } from "../errors/DomainError.js";
import { Money } from "../value-objects/Money.js";
import { Priority, PriorityLevel } from "../value-objects/Priority.js";
import { MaintenanceStatus, MaintenanceStatusType } from "../value-objects/MaintenanceStatus.js";
import { SlaStrategyRegistry } from "../strategies/PrioritySlaStrategy.js";

export interface MaintenanceCommentItem {
  id: string;
  userId: string;
  userName?: string;
  comment: string;
  createdAt: Date;
}

export interface MaintenanceRequestProps {
  id: string;
  occurrence: string;
  unit: string;
  category: string;
  priority: Priority;
  status: MaintenanceStatus;
  estimatedCost: Money;
  slaDeadline: Date;
  cancelReason?: string | null;
  requesterId: string;
  comments: MaintenanceCommentItem[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Agregado Raiz MaintenanceRequest (DDD + GRASP Creator/Information Expert).
 */
export class MaintenanceRequest {
  private constructor(private props: MaintenanceRequestProps) {}

  public static create(
    input: {
      id: string;
      occurrence: string;
      unit: string;
      category?: string;
      priority?: string;
      status?: string;
      estimatedCost?: number;
      slaDeadline?: Date;
      cancelReason?: string | null;
      requesterId: string;
      comments?: MaintenanceCommentItem[];
      createdAt?: Date;
      updatedAt?: Date;
    },
    slaRegistry = new SlaStrategyRegistry()
  ): MaintenanceRequest {
    const occurrence = input.occurrence.trim();
    if (occurrence.length < 3) {
      throw new ValidationError("Descrição da ocorrência deve ter ao menos 3 caracteres.");
    }

    const unit = input.unit.trim();
    if (!unit) {
      throw new ValidationError("Unidade é obrigatória.");
    }

    const priority = Priority.create(input.priority ?? "medium");
    const status = MaintenanceStatus.create(input.status ?? "open");
    const estimatedCost = Money.create(input.estimatedCost ?? 0);
    const createdAt = input.createdAt ?? new Date();
    const slaDeadline =
      input.slaDeadline ?? slaRegistry.getStrategy(priority.getValue()).calculateDeadline(createdAt);

    return new MaintenanceRequest({
      id: input.id,
      occurrence,
      unit,
      category: input.category?.trim() || "Geral",
      priority,
      status,
      estimatedCost,
      slaDeadline,
      cancelReason: input.cancelReason ?? null,
      requesterId: input.requesterId,
      comments: input.comments ?? [],
      createdAt,
      updatedAt: input.updatedAt ?? createdAt,
    });
  }

  public transitionStatus(nextStatusRaw: string, cancelReason?: string): void {
    const nextStatus = MaintenanceStatus.create(nextStatusRaw);
    if (nextStatus.getValue() === "cancelled" && !cancelReason?.trim()) {
      throw new ValidationError("Motivo do cancelamento é obrigatório ao cancelar um chamado.");
    }
    this.props.status = this.props.status.transitionTo(nextStatus);
    if (cancelReason?.trim()) {
      this.props.cancelReason = cancelReason.trim();
    }
    this.props.updatedAt = new Date();
  }

  public updateDetails(input: {
    occurrence?: string;
    unit?: string;
    category?: string;
    priority?: string;
    estimatedCost?: number;
  }): void {
    if (input.occurrence !== undefined) {
      const trimmed = input.occurrence.trim();
      if (trimmed.length < 3) {
        throw new ValidationError("Descrição da ocorrência deve ter ao menos 3 caracteres.");
      }
      this.props.occurrence = trimmed;
    }
    if (input.unit !== undefined) {
      const trimmed = input.unit.trim();
      if (!trimmed) throw new ValidationError("Unidade não pode ser vazia.");
      this.props.unit = trimmed;
    }
    if (input.category !== undefined) {
      this.props.category = input.category.trim() || "Geral";
    }
    if (input.priority !== undefined) {
      this.props.priority = Priority.create(input.priority);
    }
    if (input.estimatedCost !== undefined) {
      this.props.estimatedCost = Money.create(input.estimatedCost);
    }
    this.props.updatedAt = new Date();
  }

  public get id(): string { return this.props.id; }
  public get occurrence(): string { return this.props.occurrence; }
  public get unit(): string { return this.props.unit; }
  public get category(): string { return this.props.category; }
  public get priority(): PriorityLevel { return this.props.priority.getValue(); }
  public get status(): MaintenanceStatusType { return this.props.status.getValue(); }
  public get estimatedCost(): number { return this.props.estimatedCost.getValue(); }
  public get slaDeadline(): Date { return this.props.slaDeadline; }
  public get cancelReason(): string | null { return this.props.cancelReason ?? null; }
  public get requesterId(): string { return this.props.requesterId; }
  public get comments(): MaintenanceCommentItem[] { return [...this.props.comments]; }
  public get createdAt(): Date { return this.props.createdAt; }
  public get updatedAt(): Date { return this.props.updatedAt; }

  public isSlaBreached(referenceDate = new Date()): boolean {
    if (this.status === "completed" || this.status === "cancelled") {
      return false;
    }
    return referenceDate.getTime() > this.props.slaDeadline.getTime();
  }
}
