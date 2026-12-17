import type {
  ILightDevice,
  IPlugDevice,
  ISmartDevice,
  IThermostatDevice,
} from '../composite/IDeviceComponent';
import { AC } from '../DeviceLimits';

export type EnergyPolicyName = 'Comfort' | 'Eco' | 'Away';
export const ACTIVE_HOURS = 10;
export const RATE_PER_KWH = 0.15;

export interface IEnergyStrategy {
  readonly name: EnergyPolicyName;
  readonly description: string;
  applyPolicy(devices: ISmartDevice[]): string;
  estimateDailyKwh(devices: ISmartDevice[]): number;
}

type Setting = { on: boolean; brightness?: number; celsius?: number };
type History = WeakMap<ISmartDevice, { reference: Setting; applied: Setting }>;

function read(device: ISmartDevice): Setting {
  const on = device.isOn();
  if (device.category === 'Light')
    return { on, brightness: (device as ILightDevice).getBrightness() };
  if (device.category === 'Thermostat')
    return {
      on,
      celsius: (device as IThermostatDevice).getTemperatureCelsius(),
    };
  return { on };
}

function equal(a: Setting, b: Setting) {
  return (
    a.on === b.on && a.brightness === b.brightness && a.celsius === b.celsius
  );
}

// Keep the scale tied to the installed devices, including those switched off by Away.
export function ratedWatts(device: ISmartDevice) {
  if (device.category === 'Light')
    return (device as ILightDevice).wattsAtBrightness(100);
  if (device.category === 'Thermostat') {
    const ac = device as IThermostatDevice;
    return Math.max(
      ac.wattsAtTemperature(AC.min),
      ac.wattsAtTemperature(AC.max),
    );
  }
  if (device.category === 'Plug') return (device as IPlugDevice).getLoadWatts();
  return device.getPowerUsage(); // Sensors are never switched by energy policies.
}

function expectedWatts(device: ISmartDevice, target: Setting) {
  if (!target.on) return 0;
  if (target.brightness !== undefined)
    return (device as ILightDevice).wattsAtBrightness(target.brightness);
  if (target.celsius !== undefined)
    return (device as IThermostatDevice).wattsAtTemperature(target.celsius);
  return (device as IPlugDevice).getLoadWatts();
}

abstract class EnergyStrategy implements IEnergyStrategy {
  abstract readonly name: EnergyPolicyName;
  abstract readonly description: string;
  constructor(private readonly history: History = new WeakMap()) {}
  protected abstract setting(reference: Setting): Setting;

  // A policy change is reversible. Manual and scene edits become the new
  // reference for that device only. Previews never write to this history.
  private plan(device: ISmartDevice) {
    if (
      device.getStatusName() !== 'Online' ||
      device.category === 'Sensor' ||
      device.product?.keepPowered
    )
      return;
    const current = read(device);
    const previous = this.history.get(device);
    const reference =
      previous && equal(previous.applied, current)
        ? previous.reference
        : current;
    return { current, reference, target: this.setting(reference) };
  }

  public applyPolicy(devices: ISmartDevice[]): string {
    for (const device of devices) {
      const plan = this.plan(device);
      if (!plan) continue;
      const { current, reference, target } = plan;
      if (target.on !== current.on) {
        if (target.on) device.turnOn();
        else device.turnOff();
      }
      if (
        target.on &&
        target.brightness !== undefined &&
        target.brightness !== current.brightness
      ) {
        (device as ILightDevice).setBrightness(target.brightness);
      }
      if (
        target.on &&
        target.celsius !== undefined &&
        target.celsius !== current.celsius
      ) {
        (device as IThermostatDevice).setTemperatureCelsius(target.celsius);
      }
      this.history.set(device, { reference, applied: read(device) });
    }
    return `Applied ${this.name}. ${this.description}`;
  }

  public estimateDailyKwh(devices: ISmartDevice[]): number {
    const watts = devices.reduce((sum, device) => {
      const plan = this.plan(device);
      return (
        sum +
        (plan ? expectedWatts(device, plan.target) : device.getPowerUsage())
      );
    }, 0);
    return (watts * ACTIVE_HOURS) / 1000;
  }
}

export class ComfortEnergyStrategy extends EnergyStrategy {
  readonly name = 'Comfort';
  readonly description =
    'Turns lights up to 100% and sets AC units to 21°C. Restores saved plug states.';
  protected setting(base: Setting): Setting {
    if (base.brightness !== undefined) return { on: true, brightness: 100 };
    if (base.celsius !== undefined) return { on: true, celsius: 21 };
    return base;
  }
}

function efficientAC(base: Setting, celsius: number): Setting {
  // Respect a manual setting that's already closer to minimum consumption.
  if (
    base.on &&
    base.celsius !== undefined &&
    Math.abs(base.celsius - AC.lowestPower) > Math.abs(celsius - AC.lowestPower)
  ) {
    return { on: true, celsius };
  }
  return base;
}

export class EcoEnergyStrategy extends EnergyStrategy {
  readonly name = 'Eco';
  readonly description =
    'Caps lights at 65%, targets 25°C when it saves power and restores saved plug states.';
  protected setting(base: Setting): Setting {
    if (base.brightness !== undefined)
      return { ...base, brightness: Math.min(base.brightness, 65) };
    return efficientAC(base, 25);
  }
}

export class AwayEnergyStrategy extends EnergyStrategy {
  readonly name = 'Away';
  readonly description =
    'Switches off lights and nonessential plugs. Targets 28°C when it saves power.';
  protected setting(base: Setting): Setting {
    return base.celsius === undefined ? { on: false } : efficientAC(base, 28);
  }
}

export interface PolicyComparisonRow {
  policy: EnergyPolicyName;
  description: string;
  dailyKwh: number;
  dailyCostUsd: number;
  savingsPercent: number;
  isActive: boolean;
}

export class EnergyManager {
  private readonly history: History = new WeakMap();
  private readonly strategies: Record<EnergyPolicyName, IEnergyStrategy> = {
    Comfort: new ComfortEnergyStrategy(this.history),
    Eco: new EcoEnergyStrategy(this.history),
    Away: new AwayEnergyStrategy(this.history),
  };
  private activeStrategy: IEnergyStrategy = this.strategies.Comfort;
  public getActiveStrategy(): IEnergyStrategy {
    return this.activeStrategy;
  }
  public setStrategy(
    policyName: EnergyPolicyName,
    devices: ISmartDevice[],
  ): string {
    this.activeStrategy = this.strategies[policyName];
    return this.activeStrategy.applyPolicy(devices);
  }
  public comparePolicies(devices: ISmartDevice[]): PolicyComparisonRow[] {
    const comfortKwh = this.strategies.Comfort.estimateDailyKwh(devices);
    return Object.values(this.strategies).map((strategy) => {
      const dailyKwh = strategy.estimateDailyKwh(devices);
      return {
        policy: strategy.name,
        description: strategy.description,
        dailyKwh,
        dailyCostUsd: Math.round(dailyKwh * RATE_PER_KWH * 100) / 100,
        savingsPercent: comfortKwh
          ? Math.round(100 * (1 - dailyKwh / comfortKwh))
          : 0,
        isActive: strategy === this.activeStrategy,
      };
    });
  }
}
