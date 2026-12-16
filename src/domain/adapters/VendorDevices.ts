// ============================================================================
// Simulated Vendor-Specific Classes (Adaptees for the ADAPTER Pattern)
// Purpose: Represents simple third-party device classes from two brands with
//          different method names and units (e.g., Fahrenheit vs. Celsius).
// ============================================================================

// ---- Brand A (Philips-style) raw device classes ----
export class BrandAVendorLight {
  public active = false;
  public dimPercent = 100;

  public switchLight(turnOn: boolean): void {
    this.active = turnOn;
  }

  public setDimPercent(percent: number): void {
    this.dimPercent = Math.max(0, Math.min(100, percent));
  }
}

export class BrandAVendorThermostat {
  public coolingActive = true;
  public targetCelsius = 22;

  public setUnitPower(on: boolean): void {
    this.coolingActive = on;
  }

  public writeCelsius(c: number): void {
    this.targetCelsius = c;
  }
}

export class BrandAVendorPlug {
  public connected = false;
  public applianceWatts = 150;

  public connectPower(): void {
    this.connected = true;
  }

  public cutPower(): void {
    this.connected = false;
  }
}

// ---- Brand B (Xiaomi-style) raw device classes (incompatible interfaces) ----
export class BrandBVendorLight {
  public lampCode: 0 | 1 = 0;
  public brightnessStep = 80;

  public writeLampCode(code: 0 | 1): void {
    this.lampCode = code;
  }

  public writeBrightness(step: number): void {
    this.brightnessStep = Math.max(0, Math.min(100, step));
  }
}

export class BrandBVendorThermostat {
  // Uses Fahrenheit instead of Celsius!
  public runningFlag = true;
  public targetFahrenheit = 72;

  public toggleRunning(flag: boolean): void {
    this.runningFlag = flag;
  }

  public setFahrenheit(f: number): void {
    this.targetFahrenheit = f;
  }
}

export class BrandBVendorPlug {
  public stateText: 'ON' | 'OFF' = 'OFF';
  public drawWatts = 200;

  public applyStateText(text: 'ON' | 'OFF'): void {
    this.stateText = text;
  }
}

// ---- Simple simulated Sensor unit ----
export class VendorSensorUnit {
  public enabled = true;
  public currentValue: number;

  constructor(initialValue: number) {
    this.currentValue = initialValue;
  }

  public setSensorEnabled(flag: boolean): void {
    this.enabled = flag;
  }

  public recordValue(val: number): void {
    this.currentValue = val;
  }
}
