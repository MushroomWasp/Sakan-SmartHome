// ============================================================================
// GoF Pattern: OBSERVER (Behavioral)
// Purpose: Lets sensors and devices broadcast live updates to decoupled
//          subscribers (AutomationEngine, AlertMonitor, UI) without coupling.
// ============================================================================

export type SmartEventType =
  | 'SENSOR_UPDATED'
  | 'DEVICE_CHANGED'
  | 'DEVICE_FAULT'
  | 'ACCESS_DENIED';

export interface SmartHomeEvent {
  type: SmartEventType;
  sourceId: string;
  sourceName: string;
  message: string;
  value?: number;
  sensorKind?: 'Temperature' | 'Power' | 'Smoke';
  roomId?: string;
  timestamp: string;
}

export interface IObserver {
  update(event: SmartHomeEvent): void;
}

export interface ISubject {
  subscribe(observer: IObserver): void;
  unsubscribe(observer: IObserver): void;
  notify(event: SmartHomeEvent): void;
}

export class EventSubject implements ISubject {
  private observers: IObserver[] = [];

  public subscribe(observer: IObserver): void {
    if (!this.observers.includes(observer)) {
      this.observers.push(observer);
    }
  }

  public unsubscribe(observer: IObserver): void {
    this.observers = this.observers.filter((obs) => obs !== observer);
  }

  public notify(event: SmartHomeEvent): void {
    for (const observer of this.observers) {
      observer.update(event);
    }
  }
}
