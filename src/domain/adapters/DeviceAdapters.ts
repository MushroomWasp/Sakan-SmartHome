import { AC, BRIGHTNESS, PLUG_WATTS, acWatts, inRange } from '../DeviceLimits';
// ============================================================================
// GoF Pattern: ADAPTER (Structural)
// Purpose: Wraps incompatible vendor-specific classes (Brand A & Brand B) so
//          the entire Smart Home system uses one unified device interface.
// ============================================================================

import { BaseDevice } from '../composite/DeviceComposite';
import type {
  BrandName,
  ILightDevice,
  IPlugDevice,
  ISensorDevice,
  IThermostatDevice,
  SensorKind,
} from '../composite/IDeviceComponent';
import { EventSubject } from '../observer/Observer';
import {
  BrandAVendorLight,
  BrandAVendorPlug,
  BrandAVendorThermostat,
  BrandBVendorLight,
  BrandBVendorPlug,
  BrandBVendorThermostat,
  VendorSensorUnit,
} from './VendorDevices';

// ---- Light Adapters ----
export class BrandALightAdapter extends BaseDevice implements ILightDevice {
  constructor(
    id: string,
    name: string,
    roomId: string,
    eventBus: EventSubject,
    private readonly vendorLight: BrandAVendorLight,
    brand: BrandName = 'Philips'
  ) {
    super(id, name, brand, 'Light', roomId, eventBus);
  }

  protected copyDevice(id: string, name: string, roomId: string): BrandALightAdapter {
    const vendor = Object.assign(new BrandAVendorLight(), this.vendorLight);
    return new BrandALightAdapter(id, name, roomId, this.eventBus, vendor, this.brand);
  }

  public isOn(): boolean {
    return this.vendorLight.active;
  }

  public performTurnOn(): void {
    this.vendorLight.switchLight(true);
  }

  public performTurnOff(): void {
    this.vendorLight.switchLight(false);
  }

  public getBrightness(): number {
    return this.vendorLight.dimPercent;
  }

  public setBrightness(level: number): string {
    if (!inRange(level, BRIGHTNESS)) return 'Blocked: Brightness must be between 10% and 100%.';
    if (this.getStatusName() !== 'Online') {
      return `Blocked: Cannot dim ${this.name}: Device is ${this.getStatusName()}.`;
    }
    this.vendorLight.setDimPercent(level);
    const msg = `${this.name} brightness set to ${this.vendorLight.dimPercent}%.`;
    this.notifyChange(msg);
    return msg;
  }

  public getPowerUsage(): number {
    if (!this.isOn() || this.getStatusName() !== 'Online') return 0;
    return this.wattsAtBrightness(this.getBrightness());
  }

  public wattsAtBrightness(level: number): number {
    return Math.round((12 * level) / 100);
  }

  public getSummary(): string {
    return this.isOn() ? `ON • ${this.getBrightness()}% Brightness` : 'OFF';
  }
}

export class BrandBLightAdapter extends BaseDevice implements ILightDevice {
  constructor(
    id: string,
    name: string,
    roomId: string,
    eventBus: EventSubject,
    private readonly vendorLight: BrandBVendorLight
  ) {
    super(id, name, 'Xiaomi', 'Light', roomId, eventBus);
  }

  protected copyDevice(id: string, name: string, roomId: string): BrandBLightAdapter {
    const vendor = Object.assign(new BrandBVendorLight(), this.vendorLight);
    return new BrandBLightAdapter(id, name, roomId, this.eventBus, vendor);
  }

  public isOn(): boolean {
    return this.vendorLight.lampCode === 1;
  }

  public performTurnOn(): void {
    this.vendorLight.writeLampCode(1);
  }

  public performTurnOff(): void {
    this.vendorLight.writeLampCode(0);
  }

  public getBrightness(): number {
    return this.vendorLight.brightnessStep;
  }

  public setBrightness(level: number): string {
    if (!inRange(level, BRIGHTNESS)) return 'Blocked: Brightness must be between 10% and 100%.';
    if (this.getStatusName() !== 'Online') {
      return `Blocked: Cannot dim ${this.name}: Device is ${this.getStatusName()}.`;
    }
    this.vendorLight.writeBrightness(level);
    const msg = `${this.name} brightness set to ${this.vendorLight.brightnessStep}%.`;
    this.notifyChange(msg);
    return msg;
  }

  public getPowerUsage(): number {
    if (!this.isOn() || this.getStatusName() !== 'Online') return 0;
    return this.wattsAtBrightness(this.getBrightness());
  }

  public wattsAtBrightness(level: number): number {
    return Math.round((10 * level) / 100);
  }

  public getSummary(): string {
    return this.isOn() ? `ON • ${this.getBrightness()}% Brightness` : 'OFF';
  }
}

// ---- Thermostat Adapters ----
export class BrandAThermostatAdapter extends BaseDevice implements IThermostatDevice {
  constructor(
    id: string,
    name: string,
    roomId: string,
    eventBus: EventSubject,
    private readonly vendorThermo: BrandAVendorThermostat,
    brand: BrandName = 'Philips'
  ) {
    super(id, name, brand, 'Thermostat', roomId, eventBus);
  }

  protected copyDevice(id: string, name: string, roomId: string): BrandAThermostatAdapter {
    const vendor = Object.assign(new BrandAVendorThermostat(), this.vendorThermo);
    return new BrandAThermostatAdapter(id, name, roomId, this.eventBus, vendor, this.brand);
  }

  public isOn(): boolean {
    return this.vendorThermo.coolingActive;
  }

  public performTurnOn(): void {
    this.vendorThermo.setUnitPower(true);
  }

  public performTurnOff(): void {
    this.vendorThermo.setUnitPower(false);
  }

  public getTemperatureCelsius(): number {
    return this.vendorThermo.targetCelsius;
  }

  public setTemperatureCelsius(celsius: number): string {
    if (!Number.isFinite(celsius)) return 'Blocked: Invalid temperature.';
    celsius = Math.max(AC.min, Math.min(AC.max, Math.round(celsius)));
    if (this.getStatusName() !== 'Online') {
      return `Blocked: Cannot adjust ${this.name}: Device is ${this.getStatusName()}.`;
    }
    this.vendorThermo.writeCelsius(celsius);
    const msg = `${this.name} target set to ${celsius}°C.`;
    this.notifyChange(msg);
    return msg;
  }

  public getPowerUsage(): number {
    if (!this.isOn() || this.getStatusName() !== 'Online') return 0;
    return this.wattsAtTemperature(this.getTemperatureCelsius());
  }

  public wattsAtTemperature(celsius: number): number {
    return acWatts(celsius, 300, 65);
  }

  public getSummary(): string {
    return this.isOn() ? `ON • Target ${this.getTemperatureCelsius()}°C` : 'OFF';
  }
}

export class BrandBThermostatAdapter extends BaseDevice implements IThermostatDevice {
  constructor(
    id: string,
    name: string,
    roomId: string,
    eventBus: EventSubject,
    private readonly vendorThermo: BrandBVendorThermostat
  ) {
    super(id, name, 'Xiaomi', 'Thermostat', roomId, eventBus);
  }

  protected copyDevice(id: string, name: string, roomId: string): BrandBThermostatAdapter {
    const vendor = Object.assign(new BrandBVendorThermostat(), this.vendorThermo);
    return new BrandBThermostatAdapter(id, name, roomId, this.eventBus, vendor);
  }

  public isOn(): boolean {
    return this.vendorThermo.runningFlag;
  }

  public performTurnOn(): void {
    this.vendorThermo.toggleRunning(true);
  }

  public performTurnOff(): void {
    this.vendorThermo.toggleRunning(false);
  }

  // Adapts internal Fahrenheit to standard system Celsius!
  public getTemperatureCelsius(): number {
    return Math.round(((this.vendorThermo.targetFahrenheit - 32) * 5) / 9);
  }

  public setTemperatureCelsius(celsius: number): string {
    if (!Number.isFinite(celsius)) return 'Blocked: Invalid temperature.';
    celsius = Math.max(AC.min, Math.min(AC.max, Math.round(celsius)));
    if (this.getStatusName() !== 'Online') {
      return `Blocked: Cannot adjust ${this.name}: Device is ${this.getStatusName()}.`;
    }
    const fahrenheit = Math.round((celsius * 9) / 5 + 32);
    this.vendorThermo.setFahrenheit(fahrenheit);
    const msg = `${this.name} target set to ${celsius}°C (adapted to ${fahrenheit}°F).`;
    this.notifyChange(msg);
    return msg;
  }

  public getPowerUsage(): number {
    if (!this.isOn() || this.getStatusName() !== 'Online') return 0;
    return this.wattsAtTemperature(this.getTemperatureCelsius());
  }

  public wattsAtTemperature(celsius: number): number {
    return acWatts(celsius, 280, 60);
  }

  public getSummary(): string {
    return this.isOn() ? `ON • Target ${this.getTemperatureCelsius()}°C` : 'OFF';
  }
}

// ---- Smart Plug Adapters ----
export class BrandAPlugAdapter extends BaseDevice implements IPlugDevice {
  constructor(
    id: string,
    name: string,
    roomId: string,
    eventBus: EventSubject,
    private readonly vendorPlug: BrandAVendorPlug,
    brand: BrandName = 'Philips'
  ) {
    super(id, name, brand, 'Plug', roomId, eventBus);
  }

  protected copyDevice(id: string, name: string, roomId: string): BrandAPlugAdapter {
    const vendor = Object.assign(new BrandAVendorPlug(), this.vendorPlug);
    return new BrandAPlugAdapter(id, name, roomId, this.eventBus, vendor, this.brand);
  }

  public isOn(): boolean {
    return this.vendorPlug.connected;
  }

  public performTurnOn(): void {
    this.vendorPlug.connectPower();
  }

  public performTurnOff(): void {
    this.vendorPlug.cutPower();
  }

  public getLoadWatts(): number {
    return this.vendorPlug.applianceWatts;
  }

  public setLoadWatts(watts: number): void {
    if (!inRange(watts, PLUG_WATTS)) throw new RangeError('Load must be between 1 and 3000 W.');
    this.vendorPlug.applianceWatts = watts;
  }

  public getPowerUsage(): number {
    if (!this.isOn() || this.getStatusName() !== 'Online') return 0;
    return this.vendorPlug.applianceWatts;
  }

  public getSummary(): string {
    return this.isOn() ? `ON • Drawing ${this.getPowerUsage()}W` : 'OFF • 0W';
  }
}

export class BrandBPlugAdapter extends BaseDevice implements IPlugDevice {
  constructor(
    id: string,
    name: string,
    roomId: string,
    eventBus: EventSubject,
    private readonly vendorPlug: BrandBVendorPlug
  ) {
    super(id, name, 'Xiaomi', 'Plug', roomId, eventBus);
  }

  protected copyDevice(id: string, name: string, roomId: string): BrandBPlugAdapter {
    const vendor = Object.assign(new BrandBVendorPlug(), this.vendorPlug);
    return new BrandBPlugAdapter(id, name, roomId, this.eventBus, vendor);
  }

  public isOn(): boolean {
    return this.vendorPlug.stateText === 'ON';
  }

  public performTurnOn(): void {
    this.vendorPlug.applyStateText('ON');
  }

  public performTurnOff(): void {
    this.vendorPlug.applyStateText('OFF');
  }

  public getLoadWatts(): number {
    return this.vendorPlug.drawWatts;
  }

  public setLoadWatts(watts: number): void {
    if (!inRange(watts, PLUG_WATTS)) throw new RangeError('Load must be between 1 and 3000 W.');
    this.vendorPlug.drawWatts = watts;
  }

  public getPowerUsage(): number {
    if (!this.isOn() || this.getStatusName() !== 'Online') return 0;
    return this.vendorPlug.drawWatts;
  }

  public getSummary(): string {
    return this.isOn() ? `ON • Drawing ${this.getPowerUsage()}W` : 'OFF • 0W';
  }
}

// ---- Sensor Adapter ----
export class SensorDeviceAdapter extends BaseDevice implements ISensorDevice {
  constructor(
    id: string,
    name: string,
    brand: BrandName,
    roomId: string,
    private readonly sensorKind: SensorKind,
    eventBus: EventSubject,
    private readonly vendorSensor: VendorSensorUnit
  ) {
    super(id, name, brand, 'Sensor', roomId, eventBus);
  }

  protected copyDevice(id: string, name: string, roomId: string): SensorDeviceAdapter {
    const vendor = new VendorSensorUnit(this.getReading());
    vendor.setSensorEnabled(this.isOn());
    return new SensorDeviceAdapter(id, name, this.brand, roomId, this.sensorKind, this.eventBus, vendor);
  }

  public isOn(): boolean {
    return this.vendorSensor.enabled;
  }

  public performTurnOn(): void {
    this.vendorSensor.setSensorEnabled(true);
  }

  public performTurnOff(): void {
    this.vendorSensor.setSensorEnabled(false);
  }

  public getSensorKind(): SensorKind {
    return this.sensorKind;
  }

  public getReading(): number {
    return this.vendorSensor.currentValue;
  }

  public updateReading(value: number): string {
    if (!Number.isFinite(value) ||
        (this.sensorKind === 'Smoke' && (value < 0 || value > 100)) ||
        (this.sensorKind === 'Power' && value < 0)) {
      return 'Blocked: Invalid sensor reading.';
    }
    if (!this.isOn() || this.getStatusName() !== 'Online') {
      return `Sensor ${this.name} is inactive or ${this.getStatusName()}.`;
    }
    this.vendorSensor.recordValue(value);
    const unit =
      this.sensorKind === 'Temperature'
        ? '°C'
        : this.sensorKind === 'Power'
          ? 'W'
          : '% Smoke';
    const message = `${this.name} reported ${value}${unit}.`;

    // Broadcast live sensor update via OBSERVER pattern
    this.eventBus.notify({
      type: 'SENSOR_UPDATED',
      sourceId: this.id,
      sourceName: this.name,
      roomId: this.roomId,
      sensorKind: this.sensorKind,
      value,
      message,
      timestamp: new Date().toLocaleTimeString(),
    });
    return message;
  }

  public getPowerUsage(): number {
    return this.isOn() && this.getStatusName() === 'Online' ? 2 : 0;
  }

  public getSummary(): string {
    const unit =
      this.sensorKind === 'Temperature'
        ? '°C'
        : this.sensorKind === 'Power'
          ? 'W'
          : '% Smoke';
    return this.isOn() ? `Reading: ${this.getReading()}${unit}` : 'Sensor Disabled';
  }
}
