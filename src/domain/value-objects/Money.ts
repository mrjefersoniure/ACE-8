import { ValidationError } from "../errors/DomainError.js";

/**
 * Value Object monetário (Information Expert: garante valores não-negativos com precisão de 2 casas).
 */
export class Money {
  private readonly amount: number;

  private constructor(amount: number) {
    this.amount = Math.round(amount * 100) / 100;
  }

  public static create(value: number): Money {
    if (typeof value !== "number" || Number.isNaN(value) || !Number.isFinite(value)) {
      throw new ValidationError("Valor monetário inválido.");
    }
    if (value < 0) {
      throw new ValidationError("Valor monetário não pode ser negativo.");
    }
    return new Money(value);
  }

  public getValue(): number {
    return this.amount;
  }
}
