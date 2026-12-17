// ============================================================================
// GoF Pattern: COMPOSITE (Structural) — Base Leaf & Composite Group
// Purpose: Lets users organize devices into Home -> Floors -> Rooms -> Groups
//          and run one action (turnOn, turnOff, getPowerUsage) on all of them.
// ============================================================================

import { EventSubject } from '../observer/Observer';
import { OnlineState, type DeviceStatusName, type IDeviceState } from '../states/DeviceState';
import type {
  BrandName,
  DeviceCategory,
  IDeviceComponent,
  ISmartDevice,
} from './IDeviceComponent';

export abstract class BaseDevice implements ISmartDevice {
  public product?: ISmartDevice['product'];
  protected state: IDeviceState = new OnlineState();

  constructor(
    protected readonly id: string,
    protected readonly name: string,
    public readonly brand: BrandName,
    public readonly category: DeviceCategory,
    public roomId: string,
    protected readonly eventBus: EventSubject
  ) {}

  public getId(): string {
    return this.id;
  }

  public getName(): string {
    return this.name;
  }

  public getStatusName(): DeviceStatusName {
    return this.state.getStatusName();
  }

  public setState(newState: IDeviceState): void {
    this.state = newState;
    const status = newState.getStatusName();
    this.eventBus.notify({
      type: status === 'Fault' ? 'DEVICE_FAULT' : 'DEVICE_CHANGED',
      sourceId: this.id,
      sourceName: this.name,
      roomId: this.roomId,
      message: `${this.name} status changed to ${status}.`,
      timestamp: new Date().toLocaleTimeString(),
    });
  }

  public turnOn(): string {
    const result = this.state.turnOn(this);
    this.notifyChange(result);
    return result;
  }

  public turnOff(): string {
    const result = this.state.turnOff(this);
    this.notifyChange(result);
    return result;
  }

  public getDevices(): ISmartDevice[] {
    return [this];
  }

  protected notifyChange(message: string): void {
    this.eventBus.notify({
      type: 'DEVICE_CHANGED',
      sourceId: this.id,
      sourceName: this.name,
      roomId: this.roomId,
      message,
      timestamp: new Date().toLocaleTimeString(),
    });
  }

  // Prototype: copy vendor settings and catalog data into a new online device.
  public clone(id: string, name: string, roomId: string): ISmartDevice {
    const copy = this.copyDevice(id, name, roomId);
    if (this.product) copy.product = { ...this.product };
    return copy;
  }

  protected abstract copyDevice(id: string, name: string, roomId: string): ISmartDevice;
  public abstract isOn(): boolean;
  public abstract performTurnOn(): void;
  public abstract performTurnOff(): void;
  public abstract getPowerUsage(): number;
  public abstract getSummary(): string;
}

export type GroupLevel = 'Home' | 'Floor' | 'Room' | 'Group';

export class DeviceGroup implements IDeviceComponent {
  private children: IDeviceComponent[] = [];

  constructor(
    private readonly id: string,
    private readonly name: string,
    public readonly level: GroupLevel
  ) {}

  public getId(): string {
    return this.id;
  }

  public getName(): string {
    return this.name;
  }

  public add(component: IDeviceComponent): void {
    this.children.push(component);
  }

  public remove(componentId: string): void {
    this.children = this.children.filter((c) => c.getId() !== componentId);
  }

  public getChildren(): IDeviceComponent[] {
    return this.children;
  }

  public turnOn(): string {
    return this.setPower(true);
  }

  public turnOff(): string {
    return this.setPower(false);
  }

  private setPower(on: boolean): string {
    const devices = this.getDevices();
    const available = devices.filter((d) =>
      d.getStatusName() === 'Online' || (!on && d.getStatusName() === 'Fault')
    ).length;
    if (!available) return `Blocked: No available devices in "${this.name}".`;
    this.children.forEach((child) => on ? child.turnOn() : child.turnOff());
    if (available < devices.length) {
      return `Partial: ${available} of ${devices.length} devices responded in "${this.name}".`;
    }
    return `Turned ${on ? 'ON' : 'OFF'} all devices in ${this.level} "${this.name}".`;
  }

  public getPowerUsage(): number {
    return this.children.reduce((sum, child) => sum + child.getPowerUsage(), 0);
  }

  public getDevices(): ISmartDevice[] {
    return this.children.flatMap((child) => child.getDevices());
  }
}
