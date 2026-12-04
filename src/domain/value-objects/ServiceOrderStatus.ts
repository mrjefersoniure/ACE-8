import { ConflictError, ValidationError } from "../errors/DomainError.js";

export type ServiceOrderStatusType = "pending" | "approved" | "paid" | "rejected";

const ALLOWED_TRANSITIONS: Record<ServiceOrderStatusType, ServiceOrderStatusType[]> = {
  pending: ["approved", "rejected"],
  approved: ["paid", "rejected"],
  paid: [],
  rejected: [],
};

/**
 * Value Object com máquina de estados para Ordem de Serviço (Information Expert).
 */
export class ServiceOrderStatus {
  private readonly value: ServiceOrderStatusType;

  private constructor(value: ServiceOrderStatusType) {
    this.value = value;
  }

  public static create(raw: string): ServiceOrderStatus {
    const normalized = raw.trim().toLowerCase() as ServiceOrderStatusType;
    if (!(normalized in ALLOWED_TRANSITIONS)) {
      throw new ValidationError(`Status de ordem de serviço inválido: "${raw}".`);
    }
    return new ServiceOrderStatus(normalized);
  }

  public transitionTo(next: ServiceOrderStatus): ServiceOrderStatus {
    const allowed = ALLOWED_TRANSITIONS[this.value];
    if (!allowed.includes(next.value)) {
      throw new ConflictError(
        `Transição de pagamento inválida: "${this.value}" -> "${next.value}".`
      );
    }
    return next;
  }

  public getValue(): ServiceOrderStatusType {
    return this.value;
  }
}
