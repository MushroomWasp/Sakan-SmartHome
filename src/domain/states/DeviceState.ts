// ============================================================================
// GoF Pattern: STATE (Behavioral)
// Purpose: Changes how a smart device responds to commands depending on its
//          connection/health status (Online, Offline, Fault) without if/else chains.
// ============================================================================

import type { ISmartDevice } from '../composite/IDeviceComponent';

export type DeviceStatusName = 'Online' | 'Offline' | 'Fault';

export interface IDeviceState {
  getStatusName(): DeviceStatusName;
  turnOn(device: ISmartDevice): string;
  turnOff(device: ISmartDevice): string;
}

export class OnlineState implements IDeviceState {
  public getStatusName(): DeviceStatusName {
    return 'Online';
  }

  public turnOn(device: ISmartDevice): string {
    device.performTurnOn();
    return `${device.getName()} turned ON.`;
  }

  public turnOff(device: ISmartDevice): string {
    device.performTurnOff();
    return `${device.getName()} turned OFF.`;
  }
}

export class OfflineState implements IDeviceState {
  public getStatusName(): DeviceStatusName {
    return 'Offline';
  }

  public turnOn(device: ISmartDevice): string {
    return `Blocked: ${device.getName()} is currently Offline.`;
  }

  public turnOff(device: ISmartDevice): string {
    return `Blocked: ${device.getName()} is currently Offline.`;
  }
}

export class FaultState implements IDeviceState {
  public getStatusName(): DeviceStatusName {
    return 'Fault';
  }

  public turnOn(device: ISmartDevice): string {
    return `Fault Error: ${device.getName()} has a hardware fault. Reset fault first.`;
  }

  public turnOff(device: ISmartDevice): string {
    // Allow emergency shutoff when turning off a faulted device
    device.performTurnOff();
    return `${device.getName()} emergency power-off applied (still in Fault state).`;
  }
}
