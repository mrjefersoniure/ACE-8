import { IDomainEvent, IDomainEventObserver } from "../../domain/events/DomainEvent.js";

/**
 * Observer concreto (GoF Observer) para registrar eventos de domínio em log estruturado.
 */
export class AuditLogObserver implements IDomainEventObserver {
  public readonly eventsLog: IDomainEvent[] = [];

  public handle(event: IDomainEvent): void {
    this.eventsLog.push(event);
    if (process.env.NODE_ENV !== "test") {
      console.info(
        `[EVENT] ${event.eventName} @ ${event.occurredAt.toISOString()} -> ${JSON.stringify(event.payload)}`
      );
    }
  }
}
