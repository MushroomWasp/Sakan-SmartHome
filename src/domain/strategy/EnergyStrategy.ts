import type {
  ILightDevice,
  ISmartDevice,
  IThermostatDevice,
} from '../composite/IDeviceComponent';
import { AC } from '../DeviceLimits';

export type EnergyPolicyName = 'Comfort' | 'Eco' | 'Away';

export interface IEnergyStrategy {
  readonly name: EnergyPolicyName;
  readonly description: string;
  applyPolicy(devices: ISmartDevice[]): string;
  estimateDailyKwh(devices: ISmartDevice[]): number;
}

export const ACTIVE_HOURS = 10;
export const RATE_PER_KWH = 0.15;

type Setting = { brightness: number } | { celsius: number } | 'off' | undefined;

abstract class EnergyStrategy implements IEnergyStrategy {
  abstract readonly name: EnergyPolicyName;
  abstract readonly description: string;
  protected abstract setting(device: ISmartDevice): Setting;

  public applyPolicy(devices: ISmartDevice[]): string {
    for (const device of devices) {
      if (device.getStatusName() !== 'Online') continue;
      const target = this.setting(device);
      if (target === 'off') {
        device.turnOff();
      } else if (target) {
        if (!device.isOn()) device.turnOn();
        if ('brightness' in target) {
          (device as ILightDevice).setBrightness(target.brightness);
        } else {
          (device as IThermostatDevice).setTemperatureCelsius(target.celsius);
        }
      }
    }
    return `Applied ${this.name}. ${this.description}`;
  }

  // Preview the very same settings without changing devices or sending events.
  public estimateDailyKwh(devices: ISmartDevice[]): number {
    const watts = devices.reduce((total, device) => {
      const target =
        device.getStatusName() === 'Online' ? this.setting(device) : undefined;
      if (!target) return total + device.getPowerUsage();
      if (target === 'off') return total;
      if ('brightness' in target) {
        return (
          total + (device as ILightDevice).wattsAtBrightness(target.brightness)
        );
      }
      return (
        total + (device as IThermostatDevice).wattsAtTemperature(target.celsius)
      );
    }, 0);
    return (watts * ACTIVE_HOURS) / 1000;
  }
}

export class ComfortEnergyStrategy extends EnergyStrategy {
  readonly name = 'Comfort';
  readonly description =
    'Turns on lights at 100% and sets all AC units to 21°C.';

  protected setting(device: ISmartDevice): Setting {
    if (device.category === 'Light') return { brightness: 100 };
    if (device.category === 'Thermostat') return { celsius: 21 };
  }
}

function efficientTarget(device: IThermostatDevice, target: number): Setting {
  const current = device.getTemperatureCelsius();
  // A saving policy should never move the setpoint farther from the minimum.
  if (Math.abs(current - AC.lowestPower) > Math.abs(target - AC.lowestPower)) {
    return { celsius: target };
  }
}

export class EcoEnergyStrategy extends EnergyStrategy {
  readonly name = 'Eco';
  readonly description =
    'Caps active lights at 65%. Sets running AC units to 25°C if it reduces power.';

  protected setting(device: ISmartDevice): Setting {
    if (!device.isOn()) return;
    if (device.category === 'Light') {
      return {
        brightness: Math.min((device as ILightDevice).getBrightness(), 65),
      };
    }
    if (device.category === 'Thermostat')
      return efficientTarget(device as IThermostatDevice, 25);
  }
}

export class AwayEnergyStrategy extends EnergyStrategy {
  readonly name = 'Away';
  readonly description =
    'Turns off lights and nonessential plugs. Sets running AC units to 28°C if it reduces power.';

  protected setting(device: ISmartDevice): Setting {
    if (!device.isOn()) return;
    if (
      device.category === 'Light' ||
      (device.category === 'Plug' && !device.product?.keepPowered)
    ) {
      return 'off';
    }
    if (device.category === 'Thermostat')
      return efficientTarget(device as IThermostatDevice, 28);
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
  private readonly strategies: Record<EnergyPolicyName, IEnergyStrategy> = {
    Comfort: new ComfortEnergyStrategy(),
    Eco: new EcoEnergyStrategy(),
    Away: new AwayEnergyStrategy(),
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
