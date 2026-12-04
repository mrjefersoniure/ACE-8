import { PriorityLevel } from "../value-objects/Priority.js";

/**
 * Padrão GoF Strategy + SOLID OCP:
 * Define estratégias intercambiáveis para cálculo de prazo SLA conforme a prioridade.
 */
export interface ISlaStrategy {
  calculateDeadline(fromDate: Date): Date;
  getHours(): number;
}

class FixedHoursSlaStrategy implements ISlaStrategy {
  constructor(private readonly hours: number) {}

  public calculateDeadline(fromDate: Date): Date {
    return new Date(fromDate.getTime() + this.hours * 60 * 60 * 1000);
  }

  public getHours(): number {
    return this.hours;
  }
}

export class SlaStrategyRegistry {
  private readonly strategies: Record<PriorityLevel, ISlaStrategy> = {
    urgent: new FixedHoursSlaStrategy(4),
    high: new FixedHoursSlaStrategy(24),
    medium: new FixedHoursSlaStrategy(72),
    low: new FixedHoursSlaStrategy(168),
  };

  public getStrategy(priority: PriorityLevel): ISlaStrategy {
    return this.strategies[priority];
  }
}
