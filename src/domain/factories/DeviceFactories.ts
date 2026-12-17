// ============================================================================
// GoF Pattern: ABSTRACT FACTORY (Creational)
// Purpose: Creates complete families of brand-specific simulated devices
//          (Light, Thermostat, Plug, Sensor) without coupling client code to
//          concrete vendor classes or adapters.
// ============================================================================

import {
  BrandALightAdapter,
  BrandAPlugAdapter,
  BrandAThermostatAdapter,
  BrandBLightAdapter,
  BrandBPlugAdapter,
  BrandBThermostatAdapter,
  SensorDeviceAdapter,
} from '../adapters/DeviceAdapters';
import {
  BrandAVendorLight,
  BrandAVendorPlug,
  BrandAVendorThermostat,
  BrandBVendorLight,
  BrandBVendorPlug,
  BrandBVendorThermostat,
  VendorSensorUnit,
} from '../adapters/VendorDevices';
import type {
  BrandName,
  ILightDevice,
  IPlugDevice,
  ISensorDevice,
  IThermostatDevice,
  SensorKind,
} from '../composite/IDeviceComponent';
import { EventSubject } from '../observer/Observer';

export interface IDeviceFactory {
  readonly brandName: BrandName;
  createLight(id: string, name: string, roomId: string): ILightDevice;
  createThermostat(id: string, name: string, roomId: string): IThermostatDevice;
  createPlug(id: string, name: string, roomId: string, loadWatts?: number): IPlugDevice;
  createSensor(
    id: string,
    name: string,
    roomId: string,
    kind: SensorKind,
    initialValue?: number
  ): ISensorDevice;
}

export class BrandADeviceFactory implements IDeviceFactory {
  constructor(private readonly eventBus: EventSubject, public readonly brandName: BrandName = 'Philips') {}

  public createLight(id: string, name: string, roomId: string): ILightDevice {
    const raw = new BrandAVendorLight();
    raw.switchLight(true);
    return new BrandALightAdapter(id, name, roomId, this.eventBus, raw, this.brandName);
  }

  public createThermostat(id: string, name: string, roomId: string): IThermostatDevice {
    const raw = new BrandAVendorThermostat();
    return new BrandAThermostatAdapter(id, name, roomId, this.eventBus, raw, this.brandName);
  }

  public createPlug(id: string, name: string, roomId: string, loadWatts = 180): IPlugDevice {
    const raw = new BrandAVendorPlug();
    raw.applianceWatts = loadWatts;
    raw.connectPower();
    return new BrandAPlugAdapter(id, name, roomId, this.eventBus, raw, this.brandName);
  }

  public createSensor(
    id: string,
    name: string,
    roomId: string,
    kind: SensorKind,
    initialValue = 24
  ): ISensorDevice {
    const raw = new VendorSensorUnit(initialValue);
    return new SensorDeviceAdapter(
      id,
      name,
      this.brandName,
      roomId,
      kind,
      this.eventBus,
      raw
    );
  }
}

export class BrandBDeviceFactory implements IDeviceFactory {
  public readonly brandName: BrandName = 'Xiaomi';

  constructor(private readonly eventBus: EventSubject) {}

  public createLight(id: string, name: string, roomId: string): ILightDevice {
    const raw = new BrandBVendorLight();
    raw.writeLampCode(1);
    return new BrandBLightAdapter(id, name, roomId, this.eventBus, raw);
  }

  public createThermostat(id: string, name: string, roomId: string): IThermostatDevice {
    const raw = new BrandBVendorThermostat();
    return new BrandBThermostatAdapter(id, name, roomId, this.eventBus, raw);
  }

  public createPlug(id: string, name: string, roomId: string, loadWatts = 250): IPlugDevice {
    const raw = new BrandBVendorPlug();
    raw.drawWatts = loadWatts;
    raw.applyStateText('ON');
    return new BrandBPlugAdapter(id, name, roomId, this.eventBus, raw);
  }

  public createSensor(
    id: string,
    name: string,
    roomId: string,
    kind: SensorKind,
    initialValue = 24
  ): ISensorDevice {
    const raw = new VendorSensorUnit(initialValue);
    return new SensorDeviceAdapter(
      id,
      name,
      this.brandName,
      roomId,
      kind,
      this.eventBus,
      raw
    );
  }
}
