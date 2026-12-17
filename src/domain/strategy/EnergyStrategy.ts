// ============================================================================
// GoF Pattern: STRATEGY (Behavioral)
// Purpose: Encapsulates interchangeable energy-saving algorithms (Comfort, Eco,
//          Away) so residents can switch policies at runtime and compare
//          simulated daily kWh totals and cost savings.
// ============================================================================

import type {
  ILightDevice,
  ISmartDevice,
  IThermostatDevice,
} from '../composite/IDeviceComponent';

export type EnergyPolicyName = 'Comfort' | 'Eco' | 'Away';

export interface IEnergyStrategy {
  readonly name: EnergyPolicyName;
  readonly description: string;
  applyPolicy(devices: ISmartDevice[]): string;
  estimateDailyKwh(currentTotalWatts: number): number;
}

export class ComfortEnergyStrategy implements IEnergyStrategy {
  public readonly name: EnergyPolicyName = 'Comfort';
  public readonly description =
    'Full comfort: Lights at 100%, Thermostats at 21°C, all plugs stay active.';

  public applyPolicy(devices: ISmartDevice[]): string {
    for (const dev of devices) {
      if (dev.getStatusName() !== 'Online') continue;
      if (dev.category === 'Light') {
        dev.turnOn();
        (dev as ILightDevice).setBrightness(100);
      } else if (dev.category === 'Thermostat') {
        dev.turnOn();
        (dev as IThermostatDevice).setTemperatureCelsius(21);
      }
    }
    return 'Applied Comfort Policy: 100% lighting & 21°C climate comfort.';
  }

  public estimateDailyKwh(currentTotalWatts: number): number {
    // Assumes ~10 active hours/day at full comfort demand
    const baseWatts = Math.max(currentTotalWatts, 450);
    return Number(((baseWatts * 10) / 1000).toFixed(2));
  }
}

export class EcoEnergyStrategy implements IEnergyStrategy {
  public readonly name: EnergyPolicyName = 'Eco';
  public readonly description =
    'Balanced savings: Caps lights at 65% brightness and sets AC to 25°C (~28% savings).';

  public applyPolicy(devices: ISmartDevice[]): string {
    for (const dev of devices) {
      if (dev.getStatusName() !== 'Online') continue;
      if (dev.category === 'Light' && dev.isOn()) {
        const light = dev as ILightDevice;
        if (light.getBrightness() > 65) {
          light.setBrightness(65);
        }
      } else if (dev.category === 'Thermostat' && dev.isOn()) {
        (dev as IThermostatDevice).setTemperatureCelsius(25);
      }
    }
    return 'Applied Eco Policy: Lights capped at 65% & Thermostats set to 25°C.';
  }

  public estimateDailyKwh(currentTotalWatts: number): number {
    const baseWatts = Math.max(currentTotalWatts, 450);
    return Number(((baseWatts * 10 * 0.72) / 1000).toFixed(2)); // 28% savings
  }
}

export class AwayEnergyStrategy implements IEnergyStrategy {
  public readonly name: EnergyPolicyName = 'Away';
  public readonly description =
    'Maximum savings: Turns off lights & nonessential plugs, puts AC in 28°C standby, keeps sensors active (~58% savings).';

  public applyPolicy(devices: ISmartDevice[]): string {
    for (const dev of devices) {
      if (dev.getStatusName() !== 'Online') continue;
      if (dev.category === 'Light' || (dev.category === 'Plug' && !dev.product?.keepPowered)) {
        dev.turnOff();
      } else if (dev.category === 'Thermostat' && dev.isOn()) {
        (dev as IThermostatDevice).setTemperatureCelsius(28);
      }
    }
    return 'Applied Away Policy: Non-essential lights/plugs OFF & Thermostats at 28°C.';
  }

  public estimateDailyKwh(currentTotalWatts: number): number {
    const baseWatts = Math.max(currentTotalWatts, 450);
    return Number(((baseWatts * 10 * 0.42) / 1000).toFixed(2)); // 58% savings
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

  public setStrategy(policyName: EnergyPolicyName, devices: ISmartDevice[]): string {
    this.activeStrategy = this.strategies[policyName];
    return this.activeStrategy.applyPolicy(devices);
  }

  public comparePolicies(referenceComfortWatts: number): PolicyComparisonRow[] {
    const ratePerKwh = 0.15; // $0.15 per kWh simulated tariff
    const comfortKwh = this.strategies.Comfort.estimateDailyKwh(referenceComfortWatts);

    return (['Comfort', 'Eco', 'Away'] as EnergyPolicyName[]).map((name) => {
      const strat = this.strategies[name];
      const dailyKwh = strat.estimateDailyKwh(referenceComfortWatts);
      const savingsPercent =
        comfortKwh > 0 ? Math.round(((comfortKwh - dailyKwh) / comfortKwh) * 100) : 0;

      return {
        policy: name,
        description: strat.description,
        dailyKwh,
        dailyCostUsd: Number((dailyKwh * ratePerKwh).toFixed(2)),
        savingsPercent,
        isActive: this.activeStrategy.name === name,
      };
    });
  }
}
