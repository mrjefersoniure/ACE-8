import { ValidationError } from "../errors/DomainError.js";
import { Money } from "../value-objects/Money.js";
import { ServiceOrderStatus, ServiceOrderStatusType } from "../value-objects/ServiceOrderStatus.js";

export interface ServiceOrderCommentItem {
  id: string;
  userId: string;
  userName?: string;
  comment: string;
  createdAt: Date;
}

export interface ServiceOrderProps {
  id: string;
  description: string;
  amount: Money;
  paymentStatus: ServiceOrderStatus;
  expenseDate: string;
  unit: string;
  category: string;
  notes?: string | null;
  requesterId: string;
  maintenanceRequestId?: string | null;
  comments: ServiceOrderCommentItem[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Agregado Raiz ServiceOrder (DDD + GRASP Information Expert).
 */
export class ServiceOrder {
  private constructor(private props: ServiceOrderProps) {}

  public static create(input: {
    id: string;
    description: string;
    amount: number;
    paymentStatus?: string;
    expenseDate: string;
    unit: string;
    category?: string;
    notes?: string | null;
    requesterId: string;
    maintenanceRequestId?: string | null;
    comments?: ServiceOrderCommentItem[];
    createdAt?: Date;
    updatedAt?: Date;
  }): ServiceOrder {
    const description = input.description.trim();
    if (description.length < 3) {
      throw new ValidationError("Descrição da ordem de serviço deve ter ao menos 3 caracteres.");
    }

    const unit = input.unit.trim();
    if (!unit) {
      throw new ValidationError("Unidade é obrigatória.");
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.expenseDate)) {
      throw new ValidationError("Data da despesa deve estar no formato YYYY-MM-DD.");
    }

    const amount = Money.create(input.amount);
    if (amount.getValue() <= 0) {
      throw new ValidationError("Valor da ordem de serviço deve ser maior que zero.");
    }

    const now = new Date();
    return new ServiceOrder({
      id: input.id,
      description,
      amount,
      paymentStatus: ServiceOrderStatus.create(input.paymentStatus ?? "pending"),
      expenseDate: input.expenseDate,
      unit,
      category: input.category?.trim() || "Manutenção",
      notes: input.notes ?? null,
      requesterId: input.requesterId,
      maintenanceRequestId: input.maintenanceRequestId ?? null,
      comments: input.comments ?? [],
      createdAt: input.createdAt ?? now,
      updatedAt: input.updatedAt ?? now,
    });
  }

  public transitionPaymentStatus(nextStatusRaw: string): void {
    const nextStatus = ServiceOrderStatus.create(nextStatusRaw);
    this.props.paymentStatus = this.props.paymentStatus.transitionTo(nextStatus);
    this.props.updatedAt = new Date();
  }

  public get id(): string { return this.props.id; }
  public get description(): string { return this.props.description; }
  public get amount(): number { return this.props.amount.getValue(); }
  public get paymentStatus(): ServiceOrderStatusType { return this.props.paymentStatus.getValue(); }
  public get expenseDate(): string { return this.props.expenseDate; }
  public get unit(): string { return this.props.unit; }
  public get category(): string { return this.props.category; }
  public get notes(): string | null { return this.props.notes ?? null; }
  public get requesterId(): string { return this.props.requesterId; }
  public get maintenanceRequestId(): string | null { return this.props.maintenanceRequestId ?? null; }
  public get comments(): ServiceOrderCommentItem[] { return [...this.props.comments]; }
  public get createdAt(): Date { return this.props.createdAt; }
  public get updatedAt(): Date { return this.props.updatedAt; }
}
