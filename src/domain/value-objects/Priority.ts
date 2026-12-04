import { ValidationError } from "../errors/DomainError.js";

export type PriorityLevel = "low" | "medium" | "high" | "urgent";

const VALID_PRIORITIES: readonly PriorityLevel[] = ["low", "medium", "high", "urgent"];

/**
 * Value Object para prioridade de chamados de manutenção.
 */
export class Priority {
  private readonly value: PriorityLevel;

  private constructor(value: PriorityLevel) {
    this.value = value;
  }

  public static create(raw: string): Priority {
    const normalized = raw.trim().toLowerCase() as PriorityLevel;
    if (!VALID_PRIORITIES.includes(normalized)) {
      throw new ValidationError(
        `Prioridade inválida: "${raw}". Valores aceitos: ${VALID_PRIORITIES.join(", ")}.`
      );
    }
    return new Priority(normalized);
  }

  public getValue(): PriorityLevel {
    return this.value;
  }
}
