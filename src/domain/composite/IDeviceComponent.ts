// ============================================================================
// GoF Pattern: COMPOSITE (Structural) — Component & Leaf Contracts
// Purpose: Defines a common interface so individual devices (Leaves) and
//          Floors / Rooms / Nested Groups (Composites) are operated uniformly.
// ============================================================================

import type { IDeviceState, DeviceStatusName } from '../states/DeviceState';

export type BrandName = string;
export type DeviceCategory = 'Light' | 'Thermostat' | 'Plug' | 'Sensor';
export type SensorKind = 'Temperature' | 'Power' | 'Smoke';

export interface IDeviceComponent {
  getId(): string;
  getName(): string;
  turnOn(): string;
  turnOff(): string;
  getPowerUsage(): number; // Watts
  getDevices(): ISmartDevice[];
}

export interface ISmartDevice extends IDeviceComponent {
  clone(id: string, name: string, roomId: string): ISmartDevice;
  readonly brand: BrandName;
  product?: import('../Catalog').Product;
  readonly category: DeviceCategory;
  roomId: string;
  isOn(): boolean;
  getStatusName(): DeviceStatusName;
  setState(state: IDeviceState): void;
  performTurnOn(): void;
  performTurnOff(): void;
  getSummary(): string;
}

export interface ILightDevice extends ISmartDevice {
  getBrightness(): number;
  wattsAtBrightness(level: number): number;
  setBrightness(level: number): string;
}

export interface IThermostatDevice extends ISmartDevice {
  getTemperatureCelsius(): number;
  wattsAtTemperature(celsius: number): number;
  setTemperatureCelsius(celsius: number): string;
}

export interface IPlugDevice extends ISmartDevice {
  getLoadWatts(): number;
  setLoadWatts(watts: number): void;
}

export interface ISensorDevice extends ISmartDevice {
  getSensorKind(): SensorKind;
  getReading(): number;
  updateReading(value: number): string;
}
