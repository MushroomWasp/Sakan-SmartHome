// ============================================================================
// GoF Pattern: COMMAND (Behavioral)
// Purpose: Encapsulates device/group requests as objects so we can build
//          multi-device Scenes (MacroCommand), record an Execution History,
//          and support 1-click Undo.
// ============================================================================

import type {
  IDeviceComponent,
  ISmartDevice,
  ILightDevice,
  IThermostatDevice,
} from '../composite/IDeviceComponent';
import { DeviceAccessProxy } from '../proxy/DeviceAccessProxy';

function failed(result: string): boolean {
  return /^(Access Denied|Blocked|Fault Error)/.test(result);
}

export interface ICommand {
  getUndoDevices(): ISmartDevice[];
  // Prototype copies retain their receivers and start with fresh undo state.
  clone(): ICommand;
  execute(): string;
  undo(): string;
  getDescription(): string;
}

export class TurnOnCommand implements ICommand {
  private wasAllowed = false;
  private previousStates = new Map<string, boolean>();

  constructor(private readonly target: IDeviceComponent) {}

  public clone(): TurnOnCommand {
    return new TurnOnCommand(this.target);
  }

  public execute(): string {
    this.previousStates.clear();
    for (const dev of this.target.getDevices()) {
      if (dev.getStatusName() === 'Online') this.previousStates.set(dev.getId(), dev.isOn());
    }
    const result = this.target.turnOn();
    this.wasAllowed = !failed(result);
    return result;
  }

  public getUndoDevices(): ISmartDevice[] {
    if (!this.wasAllowed) return [];
    return this.target.getDevices().filter((device) => this.previousStates.has(device.getId()));
  }

  public undo(): string {
    if (!this.wasAllowed) return 'Nothing to undo.';
    for (const dev of this.getUndoDevices()) {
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

  public clone(): TurnOffCommand {
    return new TurnOffCommand(this.target);
  }

  public execute(): string {
    this.previousStates.clear();
    for (const dev of this.target.getDevices()) {
      if (dev.getStatusName() === 'Online') this.previousStates.set(dev.getId(), dev.isOn());
    }
    const result = this.target.turnOff();
    this.wasAllowed = !failed(result);
    return result;
  }

  public getUndoDevices(): ISmartDevice[] {
    if (!this.wasAllowed) return [];
    return this.target.getDevices().filter((device) => this.previousStates.has(device.getId()));
  }

  public undo(): string {
    if (!this.wasAllowed) return 'Nothing to undo.';
    for (const dev of this.getUndoDevices()) {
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

  public clone(): SetBrightnessCommand {
    return new SetBrightnessCommand(this.light, this.newBrightness, this.proxy);
  }

  public execute(): string {
    this.previousBrightness = this.light.getBrightness();
    const run = () => this.light.setBrightness(this.newBrightness);
    const result = this.proxy ? this.proxy.executeAuthorizedAction(run) : run();
    this.wasAllowed = !failed(result);
    return result;
  }

  public undo(): string {
    if (!this.wasAllowed) return `Nothing to undo.`;
    return this.light.setBrightness(this.previousBrightness);
  }

  public getUndoDevices(): ISmartDevice[] {
    return this.wasAllowed ? [this.light] : [];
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

  public clone(): SetTemperatureCommand {
    return new SetTemperatureCommand(this.thermostat, this.newTempCelsius, this.proxy);
  }

  public execute(): string {
    this.previousTemp = this.thermostat.getTemperatureCelsius();
    const run = () => this.thermostat.setTemperatureCelsius(this.newTempCelsius);
    const result = this.proxy ? this.proxy.executeAuthorizedAction(run) : run();
    this.wasAllowed = !failed(result);
    return result;
  }

  public undo(): string {
    if (!this.wasAllowed) return `Nothing to undo.`;
    return this.thermostat.setTemperatureCelsius(this.previousTemp);
  }

  public getUndoDevices(): ISmartDevice[] {
    return this.wasAllowed ? [this.thermostat] : [];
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
    const failures = results.filter(failed);
    if (!results.length) return 'Blocked: This scene has no actions.';
    if (failures.length === results.length) return failures[0];
    const issue = failures[0] ?? results.find((result) => result.startsWith('Partial:'));
    if (issue) return `Scene "${this.sceneName}" ran with skipped actions. ${issue}`;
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

  public getUndoDevices(): ISmartDevice[] {
    return this.commands.flatMap((command) => command.getUndoDevices());
  }

  public getActionDescriptions(): string[] {
    return this.commands.map((command) => command.getDescription());
  }

  public clone(id = this.id, name = this.sceneName, actions?: boolean[]): SceneMacroCommand {
    if (actions && (actions.length !== this.commands.length || !actions.some(Boolean))) {
      throw new Error('Select at least one scene action.');
    }
    const selected = this.commands.filter((_, index) => !actions || actions[index]);
    const summary = selected.length === this.commands.length
      ? this.summary
      : selected.map((command) => command.getDescription()).join(' · ');
    return new SceneMacroCommand(id, name, summary, selected.map((command) => command.clone()));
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
    // Each run owns its snapshot, even when the same scene or rule runs twice.
    const execution = command.clone();
    const result = execution.execute();
    const record: ExecutionRecord = {
      id: `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString(),
      triggeredBy,
      description: command.getDescription(),
      result,
    };
    this.history.unshift(record);
    if (!failed(result) && execution.getUndoDevices().length) {
      this.undoStack.push(execution);
    }
    return record;
  }

  public undoLast(triggeredBy: string): ExecutionRecord | null {
    if (!this.canUndo()) return null;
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

  public canUndo(allowedRoomIds?: string[]): boolean {
    const last = this.undoStack[this.undoStack.length - 1];
    return !!last && last.getUndoDevices().every((device) =>
      device.getStatusName() === 'Online' && (!allowedRoomIds || allowedRoomIds.includes(device.roomId))
    );
  }
}
