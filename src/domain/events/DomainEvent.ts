/**
 * Padrão GoF Observer: contrato de eventos de domínio e despachante desacoplado.
 */
export interface IDomainEvent {
  readonly eventName: string;
  readonly occurredAt: Date;
  readonly payload: Record<string, unknown>;
}

export interface IDomainEventObserver {
  handle(event: IDomainEvent): Promise<void> | void;
}

export class DomainEventDispatcher {
  private observers: Map<string, IDomainEventObserver[]> = new Map();

  public subscribe(eventName: string, observer: IDomainEventObserver): void {
    const list = this.observers.get(eventName) ?? [];
    list.push(observer);
    this.observers.set(eventName, list);
  }

  public async dispatch(event: IDomainEvent): Promise<void> {
    const list = this.observers.get(event.eventName) ?? [];
    for (const observer of list) {
      await observer.handle(event);
    }
  }
}
