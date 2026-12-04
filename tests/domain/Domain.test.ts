import { describe, expect, it } from "vitest";
import { MaintenanceRequest } from "../../src/domain/entities/MaintenanceRequest.js";
import { ServiceOrder } from "../../src/domain/entities/ServiceOrder.js";
import { ConflictError, ValidationError } from "../../src/domain/errors/DomainError.js";
import { SlaStrategyRegistry } from "../../src/domain/strategies/PrioritySlaStrategy.js";
import { Email } from "../../src/domain/value-objects/Email.js";
import { Money } from "../../src/domain/value-objects/Money.js";

describe("Domain Layer - Value Objects, Entities & Strategy", () => {
  it("deve validar e normalizar Email", () => {
    const email = Email.create("  Admin@Sistema.COM ");
    expect(email.toString()).toBe("admin@sistema.com");
    expect(() => Email.create("invalido")).toThrow(ValidationError);
  });

  it("deve impedir Money negativo e arredondar para 2 casas", () => {
    expect(Money.create(123.456).getValue()).toBe(123.46);
    expect(() => Money.create(-10)).toThrow(ValidationError);
  });

  it("deve calcular prazos de SLA distintos conforme Strategy de prioridade", () => {
    const registry = new SlaStrategyRegistry();
    const base = new Date("2026-10-01T10:00:00.000Z");

    const urgentDeadline = registry.getStrategy("urgent").calculateDeadline(base);
    const lowDeadline = registry.getStrategy("low").calculateDeadline(base);

    expect(urgentDeadline.getTime() - base.getTime()).toBe(4 * 3600 * 1000);
    expect(lowDeadline.getTime() - base.getTime()).toBe(168 * 3600 * 1000);
  });

  it("deve impor máquina de estados na entidade MaintenanceRequest", () => {
    const req = MaintenanceRequest.create({
      id: "m-1",
      occurrence: "Vazamento no vestiário",
      unit: "Quixadá Centro",
      priority: "high",
      requesterId: "u-1",
    });

    expect(req.status).toBe("open");
    expect(() => req.transitionStatus("completed")).toThrow(ConflictError);

    req.transitionStatus("in_progress");
    expect(req.status).toBe("in_progress");

    req.transitionStatus("completed");
    expect(req.status).toBe("completed");
  });

  it("deve exigir motivo ao cancelar MaintenanceRequest", () => {
    const req = MaintenanceRequest.create({
      id: "m-2",
      occurrence: "Lâmpada queimada",
      unit: "Quixadá Centro",
      requesterId: "u-1",
    });

    expect(() => req.transitionStatus("cancelled")).toThrow(ValidationError);
    req.transitionStatus("cancelled", "Chamado duplicado");
    expect(req.status).toBe("cancelled");
    expect(req.cancelReason).toBe("Chamado duplicado");
  });

  it("deve impor máquina de estados na entidade ServiceOrder", () => {
    const order = ServiceOrder.create({
      id: "so-1",
      description: "Troca de disjuntor",
      amount: 250,
      expenseDate: "2026-10-10",
      unit: "Quixadá Centro",
      requesterId: "u-1",
    });

    expect(order.paymentStatus).toBe("pending");
    expect(() => order.transitionPaymentStatus("paid")).toThrow(ConflictError);

    order.transitionPaymentStatus("approved");
    order.transitionPaymentStatus("paid");
    expect(order.paymentStatus).toBe("paid");
  });
});
