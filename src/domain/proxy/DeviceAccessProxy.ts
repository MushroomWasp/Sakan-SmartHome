// ============================================================================
// GoF Pattern: PROXY — Protection Proxy (Structural)
// Purpose: Controls access to devices and rooms based on the active user's
//          household role (Owner, Member, Guest) and Guest room whitelist.
// ============================================================================

import type { IDeviceComponent, ISmartDevice } from '../composite/IDeviceComponent';
import { EventSubject } from '../observer/Observer';

export type UserRole = 'Owner' | 'Member' | 'Guest';

export interface UserAccount {
  id: string;
  name: string;
  role: UserRole;
  allowedRoomIds: string[]; // Used when role === 'Guest'
}

export interface Household {
  id: string;
  name: string;
  users: UserAccount[];
}

export class DeviceAccessProxy implements IDeviceComponent {
  constructor(
    private readonly realComponent: IDeviceComponent,
    private readonly getActiveUser: () => UserAccount,
    private readonly eventBus: EventSubject
  ) {}

  public getId(): string {
    return this.realComponent.getId();
  }

  public getName(): string {
    return this.realComponent.getName();
  }

  public canControl(): { allowed: boolean; reason?: string } {
    const user = this.getActiveUser();
    if (user.role === 'Owner' || user.role === 'Member') {
      return { allowed: true };
    }

    // Guest check: every target device inside this component must belong to an allowed room
    const targetDevices = this.realComponent.getDevices();
    const unauthorizedDevice = targetDevices.find(
      (d) => !user.allowedRoomIds.includes(d.roomId)
    );

    if (unauthorizedDevice) {
      const reason = `Access Denied: Guest "${user.name}" cannot control "${this.realComponent.getName()}".`;
      this.eventBus.notify({
        type: 'ACCESS_DENIED',
        sourceId: this.getId(),
        sourceName: this.getName(),
        message: reason,
        timestamp: new Date().toLocaleTimeString(),
      });
      return { allowed: false, reason };
    }

    return { allowed: true };
  }

  public turnOn(): string {
    const check = this.canControl();
    if (!check.allowed) return check.reason!;
    return this.realComponent.turnOn();
  }

  public turnOff(): string {
    const check = this.canControl();
    if (!check.allowed) return check.reason!;
    return this.realComponent.turnOff();
  }

  public executeAuthorizedAction(action: () => string): string {
    const check = this.canControl();
    if (!check.allowed) return check.reason!;
    return action();
  }

  public getPowerUsage(): number {
    return this.realComponent.getPowerUsage();
  }

  public getDevices(): ISmartDevice[] {
    return this.realComponent.getDevices();
  }
}
