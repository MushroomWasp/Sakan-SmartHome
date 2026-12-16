// ============================================================================
// GoF Pattern: CHAIN OF RESPONSIBILITY (Behavioral)
// Purpose: Classifies alerts and routes warnings along a chain of handlers
//          according to urgency (LOW -> Info Log, MEDIUM -> Resident Warning,
//          HIGH -> Owner Emergency Escalation + Auto Safety Action).
// ============================================================================

import type { IObserver, SmartHomeEvent } from '../observer/Observer';

export type AlertUrgency = 'LOW' | 'MEDIUM' | 'HIGH';

export interface AlertRecord {
  id: string;
  urgency: AlertUrgency;
  title: string;
  details: string;
  handledBy: string;
  routedTo: string;
  timestamp: string;
}

export abstract class AlertHandler {
  protected nextHandler: AlertHandler | null = null;

  public setNext(handler: AlertHandler): AlertHandler {
    this.nextHandler = handler;
    return handler;
  }

  public handle(urgency: AlertUrgency, title: string, details: string): AlertRecord {
    if (this.canHandle(urgency)) {
      return this.process(urgency, title, details);
    }
    if (this.nextHandler) {
      return this.nextHandler.handle(urgency, title, details);
    }
    return {
      id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      urgency,
      title,
      details,
      handledBy: 'FallbackHandler',
      routedTo: 'System Log',
      timestamp: new Date().toLocaleTimeString(),
    };
  }

  protected abstract canHandle(urgency: AlertUrgency): boolean;
  protected abstract process(
    urgency: AlertUrgency,
    title: string,
    details: string
  ): AlertRecord;
}

export class InfoAlertHandler extends AlertHandler {
  protected canHandle(urgency: AlertUrgency): boolean {
    return urgency === 'LOW';
  }

  protected process(urgency: AlertUrgency, title: string, details: string): AlertRecord {
    return {
      id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      urgency,
      title,
      details,
      handledBy: 'InfoAlertHandler',
      routedTo: 'Activity Feed (Normal)',
      timestamp: new Date().toLocaleTimeString(),
    };
  }
}

export class WarningAlertHandler extends AlertHandler {
  protected canHandle(urgency: AlertUrgency): boolean {
    return urgency === 'MEDIUM';
  }

  protected process(urgency: AlertUrgency, title: string, details: string): AlertRecord {
    return {
      id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      urgency,
      title,
      details,
      handledBy: 'WarningAlertHandler',
      routedTo: 'Household Residents Banner',
      timestamp: new Date().toLocaleTimeString(),
    };
  }
}

export class CriticalAlertHandler extends AlertHandler {
  constructor(private readonly onCriticalEmergency?: () => void) {
    super();
  }

  protected canHandle(urgency: AlertUrgency): boolean {
    return urgency === 'HIGH';
  }

  protected process(urgency: AlertUrgency, title: string, details: string): AlertRecord {
    if (this.onCriticalEmergency) {
      this.onCriticalEmergency();
    }
    return {
      id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      urgency,
      title,
      details: `${details} [Emergency safety cutoff triggered]`,
      handledBy: 'CriticalAlertHandler',
      routedTo: 'Owner Urgent Escalation + Safety Cutoff',
      timestamp: new Date().toLocaleTimeString(),
    };
  }
}

// Observer that classifies incoming sensor/device events and sends them down the chain
export class AlertMonitor implements IObserver {
  private alerts: AlertRecord[] = [];
  private readonly headHandler: AlertHandler;

  constructor(onCriticalEmergency?: () => void) {
    const info = new InfoAlertHandler();
    const warning = new WarningAlertHandler();
    const critical = new CriticalAlertHandler(onCriticalEmergency);

    info.setNext(warning).setNext(critical);
    this.headHandler = info;
  }

  public raiseAlert(urgency: AlertUrgency, title: string, details: string): AlertRecord {
    const record = this.headHandler.handle(urgency, title, details);
    this.alerts.unshift(record);
    return record;
  }

  public getAlerts(): AlertRecord[] {
    return this.alerts;
  }

  public clearAlerts(): void {
    this.alerts = [];
  }

  public update(event: SmartHomeEvent): void {
    if (event.type === 'ACCESS_DENIED') {
      this.raiseAlert('MEDIUM', 'Restricted Guest Attempt', event.message);
      return;
    }

    if (event.type === 'DEVICE_FAULT') {
      this.raiseAlert('HIGH', `Device Fault: ${event.sourceName}`, event.message);
      return;
    }

    if (event.type === 'SENSOR_UPDATED' && event.value !== undefined) {
      if (event.sensorKind === 'Smoke') {
        if (event.value >= 50) {
          this.raiseAlert(
            'HIGH',
            'Critical Smoke Alert!',
            `${event.sourceName} detected ${event.value}% smoke density.`
          );
        } else if (event.value >= 20) {
          this.raiseAlert(
            'MEDIUM',
            'Elevated Smoke Warning',
            `${event.sourceName} detected ${event.value}% smoke.`
          );
        }
      } else if (event.sensorKind === 'Temperature') {
        if (event.value >= 38) {
          this.raiseAlert(
            'HIGH',
            'Extreme Heat Danger',
            `${event.sourceName} reached ${event.value}°C.`
          );
        } else if (event.value >= 30) {
          this.raiseAlert(
            'MEDIUM',
            'High Room Temperature',
            `${event.sourceName} reached ${event.value}°C.`
          );
        } else {
          this.raiseAlert('LOW', 'Sensor Check-in', event.message);
        }
      } else if (event.sensorKind === 'Power') {
        if (event.value >= 3000) {
          this.raiseAlert(
            'HIGH',
            'Power Overload Spike!',
            `${event.sourceName} measured ${event.value}W load.`
          );
        } else if (event.value >= 1800) {
          this.raiseAlert(
            'MEDIUM',
            'High Power Usage',
            `${event.sourceName} measured ${event.value}W.`
          );
        } else {
          this.raiseAlert('LOW', 'Power Reading Updated', event.message);
        }
      }
    }
  }
}
