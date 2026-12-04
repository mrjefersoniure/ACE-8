import { ConflictError, ValidationError } from "../errors/DomainError.js";

export type MaintenanceStatusType = "open" | "in_progress" | "completed" | "cancelled";

const ALLOWED_TRANSITIONS: Record<MaintenanceStatusType, MaintenanceStatusType[]> = {
  open: ["in_progress", "cancelled"],
  in_progress: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

/**
 * Value Object com máquina de estados para Solicitação de Manutenção (Information Expert).
 */
export class MaintenanceStatus {
  private readonly value: MaintenanceStatusType;

  private constructor(value: MaintenanceStatusType) {
    this.value = value;
  }

  public static create(raw: string): MaintenanceStatus {
    const normalized = raw.trim().toLowerCase() as MaintenanceStatusType;
    if (!(normalized in ALLOWED_TRANSITIONS)) {
      throw new ValidationError(`Status de manutenção inválido: "${raw}".`);
    }
    return new MaintenanceStatus(normalized);
  }

  public transitionTo(next: MaintenanceStatus): MaintenanceStatus {
    const allowed = ALLOWED_TRANSITIONS[this.value];
    if (!allowed.includes(next.value)) {
      throw new ConflictError(
        `Transição de status inválida: "${this.value}" -> "${next.value}".`
      );
    }
    return next;
  }

  public getValue(): MaintenanceStatusType {
    return this.value;
  }
}
