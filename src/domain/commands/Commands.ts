// ============================================================================
// GoF Pattern: COMMAND (Behavioral)
// Purpose: Encapsulates device/group requests as objects so we can build
//          multi-device Scenes (MacroCommand), record an Execution History,
//          and support 1-click Undo.
// ============================================================================

import type {
  IDeviceComponent,
  ILightDevice,
  IThermostatDevice,
} from '../composite/IDeviceComponent';
import { DeviceAccessProxy } from '../proxy/DeviceAccessProxy';

export interface ICommand {
  execute(): string;
  undo(): string;
  getDescription(): string;
}

export class TurnOnCommand implements ICommand {
  private wasAllowed = false;
  private previousStates = new Map<string, boolean>();

  constructor(private readonly target: IDeviceComponent) {}

  public execute(): string {
    this.previousStates.clear();
    for (const dev of this.target.getDevices()) {
      this.previousStates.set(dev.getId(), dev.isOn());
    }
    const result = this.target.turnOn();
    this.wasAllowed = !result.startsWith('Access Denied');
    return result;
  }

  public undo(): string {
    if (!this.wasAllowed) return `Nothing to undo (previous action was denied).`;
    for (const dev of this.target.getDevices()) {
      const wasOn = this.previousStates.get(dev.getId());
      if (wasOn === false) dev.turnOff();
    }
    return `Undid Turn ON for "${this.target.getName()}".`;
  }

  public getDescription(): string {
    return `Turn ON "${this.target.getName()}"`;
  }
}

export class TurnOffCommand implements ICommand {
  private wasAllowed = false;
  private previousStates = new Map<string, boolean>();

  constructor(private readonly target: IDeviceComponent) {}

  public execute(): string {
    this.previousStates.clear();
    for (const dev of this.target.getDevices()) {
      this.previousStates.set(dev.getId(), dev.isOn());
    }
    const result = this.target.turnOff();
    this.wasAllowed = !result.startsWith('Access Denied');
    return result;
  }

  public undo(): string {
    if (!this.wasAllowed) return `Nothing to undo (previous action was denied).`;
    for (const dev of this.target.getDevices()) {
      const wasOn = this.previousStates.get(dev.getId());
      if (wasOn === true) dev.turnOn();
    }
    return `Undid Turn OFF for "${this.target.getName()}".`;
  }

  public getDescription(): string {
    return `Turn OFF "${this.target.getName()}"`;
  }
}

export class SetBrightnessCommand implements ICommand {
  private previousBrightness: number;
  private wasAllowed = false;

  constructor(
    private readonly light: ILightDevice,
    private readonly newBrightness: number,
    private readonly proxy?: DeviceAccessProxy
  ) {
    this.previousBrightness = light.getBrightness();
  }

  public execute(): string {
    this.previousBrightness = this.light.getBrightness();
    const run = () => this.light.setBrightness(this.newBrightness);
    const result = this.proxy ? this.proxy.executeAuthorizedAction(run) : run();
    this.wasAllowed = !result.startsWith('Access Denied');
    return result;
  }

  public undo(): string {
    if (!this.wasAllowed) return `Nothing to undo.`;
    return this.light.setBrightness(this.previousBrightness);
  }

  public getDescription(): string {
    return `Set "${this.light.getName()}" brightness to ${this.newBrightness}%`;
  }
}

export class SetTemperatureCommand implements ICommand {
  private previousTemp: number;
  private wasAllowed = false;

  constructor(
    private readonly thermostat: IThermostatDevice,
    private readonly newTempCelsius: number,
    private readonly proxy?: DeviceAccessProxy
  ) {
    this.previousTemp = thermostat.getTemperatureCelsius();
  }

  public execute(): string {
    this.previousTemp = this.thermostat.getTemperatureCelsius();
    const run = () => this.thermostat.setTemperatureCelsius(this.newTempCelsius);
    const result = this.proxy ? this.proxy.executeAuthorizedAction(run) : run();
    this.wasAllowed = !result.startsWith('Access Denied');
    return result;
  }

  public undo(): string {
    if (!this.wasAllowed) return `Nothing to undo.`;
    return this.thermostat.setTemperatureCelsius(this.previousTemp);
  }

  public getDescription(): string {
    return `Set "${this.thermostat.getName()}" target to ${this.newTempCelsius}°C`;
  }
}

// MacroCommand for reusable room/home-wide Scenes (e.g., "Good Night", "Away")
export class SceneMacroCommand implements ICommand {
  constructor(
    public readonly id: string,
    public readonly sceneName: string,
    public readonly summary: string,
    private readonly commands: ICommand[]
  ) {}

  public execute(): string {
    const results = this.commands.map((cmd) => cmd.execute());
    const denied = results.find((r) => r.startsWith('Access Denied'));
    if (denied) return `Scene "${this.sceneName}" partially blocked: ${denied}`;
    return `Activated Scene "${this.sceneName}" (${this.commands.length} actions applied).`;
  }

  public undo(): string {
    for (let i = this.commands.length - 1; i >= 0; i--) {
      this.commands[i].undo();
    }
    return `Reverted Scene "${this.sceneName}" back to previous settings.`;
  }

  public getDescription(): string {
    return `Activate Scene: "${this.sceneName}"`;
  }

  public getActionCount(): number {
    return this.commands.length;
  }
}

export interface ExecutionRecord {
  id: string;
  timestamp: string;
  triggeredBy: string;
  description: string;
  result: string;
}

// Invoker: executes commands, logs execution history, and manages Undo stack
export class CommandInvoker {
  private history: ExecutionRecord[] = [];
  private undoStack: ICommand[] = [];

  public executeCommand(command: ICommand, triggeredBy: string): ExecutionRecord {
    const result = command.execute();
    const record: ExecutionRecord = {
      id: `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString(),
      triggeredBy,
      description: command.getDescription(),
      result,
    };
    this.history.unshift(record);
    if (!result.startsWith('Access Denied') && !result.startsWith('Blocked')) {
      this.undoStack.push(command);
    }
    return record;
  }

  public undoLast(triggeredBy: string): ExecutionRecord | null {
    const lastCmd = this.undoStack.pop();
    if (!lastCmd) return null;

    const result = lastCmd.undo();
    const record: ExecutionRecord = {
      id: `undo-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      triggeredBy,
      description: `UNDO: ${lastCmd.getDescription()}`,
      result,
    };
    this.history.unshift(record);
    return record;
  }

  public getHistory(): ExecutionRecord[] {
    return this.history;
  }

  public canUndo(): boolean {
    return this.undoStack.length > 0;
  }
}
