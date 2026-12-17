// Simulation settings shared by the controls, scenes and vendor adapters.
export const AC = { min: 16, max: 45, lowestPower: 37 } as const;
export const BRIGHTNESS = { min: 10, max: 100 } as const;
export const PLUG_WATTS = { min: 1, max: 3000 } as const;

export function inRange(
  value: number,
  range: { min: number; max: number },
): boolean {
  return Number.isInteger(value) && value >= range.min && value <= range.max;
}

export function acWatts(
  celsius: number,
  baseWatts: number,
  wattsPerDegree: number,
): number {
  return baseWatts + Math.abs(celsius - AC.lowestPower) * wattsPerDegree;
}
