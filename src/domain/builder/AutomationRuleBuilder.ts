// ============================================================================
// GoF Pattern: BUILDER (Creational)
// Purpose: Constructs configurable AutomationRule objects step-by-step
//          (combining sensor thresholds, recurring time schedules, and actions)
//          without messy multi-argument constructors.
// ============================================================================

import { CommandInvoker, type ICommand } from '../commands/Commands';
import type { IObserver, SmartHomeEvent } from '../observer/Observer';

export type ComparisonOperator = '>' | '<' | '>=';

export interface SensorCondition {
  sensorId: string;
  sensorName: string;
  operator: ComparisonOperator;
  threshold: number;
}

export class AutomationRule {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly sensorCondition: SensorCondition | null,
    public readonly scheduleTime: string | null, // e.g. "22:30" (Daily recurring)
    public readonly actionCommand: ICommand,
    public readonly actionSummary: string,
    public enabled: boolean = true
  ) {}

  public matchesSensorEvent(event: SmartHomeEvent): boolean {
    if (!this.enabled || !this.sensorCondition) return false;
    if (event.type !== 'SENSOR_UPDATED' || event.sourceId !== this.sensorCondition.sensorId) {
      return false;
    }
    if (event.value === undefined) return false;

    const { operator, threshold } = this.sensorCondition;
    if (operator === '>') return event.value > threshold;
    if (operator === '>=') return event.value >= threshold;
    return event.value < threshold;
  }

  public matchesSchedule(timeHHMM: string): boolean {
    return this.enabled && this.scheduleTime === timeHHMM;
  }

  public getTriggerDescription(): string {
    const parts: string[] = [];
    if (this.sensorCondition) {
      parts.push(
        `When ${this.sensorCondition.sensorName} ${this.sensorCondition.operator} ${this.sensorCondition.threshold}`
      );
    }
    if (this.scheduleTime) {
      parts.push(`Daily at ${this.scheduleTime}`);
    }
    return parts.join(' OR ') || 'Manual Trigger';
  }
}

// Concrete Builder
export class AutomationRuleBuilder {
  private id = `rule-${Date.now()}`;
  private name = 'Untitled Rule';
  private sensorCondition: SensorCondition | null = null;
  private scheduleTime: string | null = null;
  private actionCommand: ICommand | null = null;
  private actionSummary = '';
  private enabled = true;

  public setId(id: string): this {
    this.id = id;
    return this;
  }

  public setName(name: string): this {
    this.name = name;
    return this;
  }

  public whenSensor(
    sensorId: string,
    sensorName: string,
    operator: ComparisonOperator,
    threshold: number
  ): this {
    this.sensorCondition = { sensorId, sensorName, operator, threshold };
    return this;
  }

  public onDailySchedule(timeHHMM: string): this {
    this.scheduleTime = timeHHMM;
    return this;
  }

  public thenExecute(command: ICommand, summary?: string): this {
    this.actionCommand = command;
    this.actionSummary = summary ?? command.getDescription();
    return this;
  }

  public setEnabled(enabled: boolean): this {
    this.enabled = enabled;
    return this;
  }

  public build(): AutomationRule {
    if (!this.actionCommand) {
      throw new Error('AutomationRuleBuilder requires an actionCommand before build().');
    }
    if (!this.sensorCondition && !this.scheduleTime) {
      throw new Error('AutomationRuleBuilder requires a sensor condition or schedule time.');
    }
    return new AutomationRule(
      this.id,
      this.name,
      this.sensorCondition,
      this.scheduleTime,
      this.actionCommand,
      this.actionSummary,
      this.enabled
    );
  }
}

// Subscribes to live sensor events (OBSERVER) and runs matching rules via COMMAND
export class AutomationEngine implements IObserver {
  private rules: AutomationRule[] = [];

  constructor(private readonly invoker: CommandInvoker) {}

  public addRule(rule: AutomationRule): void {
    this.rules.push(rule);
  }

  public removeRule(ruleId: string): void {
    this.rules = this.rules.filter((r) => r.id !== ruleId);
  }

  public toggleRule(ruleId: string): void {
    const rule = this.rules.find((r) => r.id === ruleId);
    if (rule) rule.enabled = !rule.enabled;
  }

  public getRules(): AutomationRule[] {
    return this.rules;
  }

  public update(event: SmartHomeEvent): void {
    if (event.type !== 'SENSOR_UPDATED') return;
    for (const rule of this.rules) {
      if (rule.matchesSensorEvent(event)) {
        this.invoker.executeCommand(rule.actionCommand, `Auto Rule: "${rule.name}"`);
      }
    }
  }

  public triggerScheduledTime(timeHHMM: string): number {
    let executedCount = 0;
    for (const rule of this.rules) {
      if (rule.matchesSchedule(timeHHMM)) {
        this.invoker.executeCommand(
          rule.actionCommand,
          `Schedule (${timeHHMM}): "${rule.name}"`
        );
        executedCount++;
      }
    }
    return executedCount;
  }
}
