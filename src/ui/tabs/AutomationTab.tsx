import { Duplicate } from '../Duplicate';
import React, { useState } from 'react';
import { Clock, History, Plus, RotateCcw, Trash2, Workflow } from 'lucide-react';
import type { ComparisonOperator } from '../../domain/builder/AutomationRuleBuilder';
import { useHub } from '../HubContext';

export const AutomationTab: React.FC = () => {
  const { hub, notifyFeedback } = useHub();
  const rules = hub.getAutomationRules();
  const sensors = hub.getSensors();
  const rooms = hub.getRooms();
  const devices = hub.getAllDevices().filter((d) => d.category !== 'Sensor');
  const history = hub.getExecutionHistory();

  const [ruleName, setRuleName] = useState('');
  const [triggerMode, setTriggerMode] = useState<'SENSOR' | 'SCHEDULE'>(sensors.length ? 'SENSOR' : 'SCHEDULE');
  const [sensorId, setSensorId] = useState(sensors[0]?.getId() ?? '');
  const [operator, setOperator] = useState<ComparisonOperator>('>');
  const [threshold, setThreshold] = useState(29);
  const [scheduleTime, setScheduleTime] = useState('22:00');
  const [targetId, setTargetId] = useState(devices[0]?.getId() ?? '');
  const [actionType, setActionType] = useState<'TURN_ON' | 'TURN_OFF'>('TURN_ON');

  const [simClock, setSimClock] = useState('23:00');

  const handleBuildRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim() || !targetId) return;

    hub.createAutomationRule({
      name: ruleName.trim(),
      sensorId: triggerMode === 'SENSOR' ? sensorId : undefined,
      operator: triggerMode === 'SENSOR' ? operator : undefined,
      threshold: triggerMode === 'SENSOR' ? threshold : undefined,
      scheduleTime: triggerMode === 'SCHEDULE' ? scheduleTime : undefined,
      targetComponentId: targetId,
      actionType,
    });
    notifyFeedback(`Built rule "${ruleName.trim()}" using AutomationRuleBuilder.`);
    setRuleName('');
  };

  return (
    <div className="space-y-6">
      {/* Rule Builder Form (BUILDER) */}
      <form
        onSubmit={handleBuildRule}
        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Plus className="w-4 h-4 text-blue-700" />
            Create Automation Rule or Schedule
            <span className="text-xs font-normal text-blue-700 bg-blue-500/10 border border-blue-500/30 px-2 py-0.5 rounded-full">
              Builder Pattern
            </span>
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Step-by-step constructs an AutomationRule combining sensor thresholds or
            recurring daily times with an encapsulated Command.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Rule Name (e.g., Cool Kitchen)"
            value={ruleName}
            onChange={(e) => setRuleName(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
          />

          <select
            value={triggerMode}
            onChange={(e) => setTriggerMode(e.target.value as 'SENSOR' | 'SCHEDULE')}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
          >
            <option value="SENSOR" disabled={!sensors.length}>Trigger: Sensor Threshold</option>
            <option value="SCHEDULE">Trigger: Daily Schedule Time</option>
          </select>

          {triggerMode === 'SENSOR' ? (
            <div className="md:col-span-2 grid grid-cols-3 gap-2">
              <select
                value={sensorId}
                onChange={(e) => setSensorId(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs"
              >
                {sensors.map((s) => (
                  <option key={s.getId()} value={s.getId()}>
                    {s.getName()}
                  </option>
                ))}
              </select>
              <select
                value={operator}
                onChange={(e) => setOperator(e.target.value as ComparisonOperator)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs"
              >
                <option value=">">Greater than (&gt;)</option>
                <option value=">=">At least (&gt;=)</option>
                <option value="<">Less than (&lt;)</option>
              </select>
              <input
                type="number"
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs"
              />
            </div>
          ) : (
            <div className="md:col-span-2">
              <input
                type="time"
                required
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            required
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
          >
            <optgroup label="Devices">
              {devices.map((d) => (
                <option key={d.getId()} value={d.getId()}>
                  Device: {d.getName()}
                </option>
              ))}
            </optgroup>
            <optgroup label="Whole Rooms">
              {rooms.map((r) => (
                <option key={r.getId()} value={r.getId()}>
                  Room: {r.getName()}
                </option>
              ))}
            </optgroup>
          </select>

          <select
            value={actionType}
            onChange={(e) => setActionType(e.target.value as 'TURN_ON' | 'TURN_OFF')}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
          >
            <option value="TURN_ON">Then: Turn ON</option>
            <option value="TURN_OFF">Then: Turn OFF</option>
          </select>

          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl px-4 py-2 text-xs font-medium transition"
          >
            Build & Save Rule
          </button>
        </div>
      </form>

      {/* Active Rules + Schedule Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Workflow className="w-4 h-4 text-emerald-700" />
            Configured Rules ({rules.length})
          </h3>

          <div className="space-y-2.5">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">{rule.name}</div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {rule.getTriggerDescription()} →{' '}
                    <span className="text-blue-700">{rule.actionSummary}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Duplicate kind="rule" item={rule} />
                  <button
                    onClick={() => hub.toggleAutomationRule(rule.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                      rule.enabled
                        ? 'bg-emerald-600/20 text-emerald-700 border border-emerald-500/30'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {rule.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                  <button
                    onClick={() => hub.deleteAutomationRule(rule.id)}
                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-600/30 text-slate-600 hover:text-rose-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Simulated Time Clock Trigger */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-700" />
            Test Recurring Schedule
          </h3>
          <p className="text-xs text-slate-600">
            Pick a time (e.g., 23:00 for the default Night rule) to simulate the daily
            clock reaching that schedule.
          </p>
          <input
            type="time"
            value={simClock}
            onChange={(e) => setSimClock(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
          />
          <button
            onClick={() => notifyFeedback(hub.simulateScheduledTime(simClock))}
            className="w-full bg-amber-600 hover:bg-amber-500 text-white rounded-xl px-4 py-2 text-xs font-medium transition"
          >
            Simulate Clock Reaching {simClock}
          </button>
        </div>
      </div>

      {/* Command Execution History (COMMAND) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <History className="w-4 h-4 text-blue-700" />
            Command Execution History
            <span className="text-xs font-normal text-blue-700 bg-blue-500/10 border border-blue-500/30 px-2 py-0.5 rounded-full">
              Command Pattern
            </span>
          </h3>
          <button
            disabled={!hub.canUndo()}
            onClick={() => notifyFeedback(hub.undoLastCommand())}
            className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-xs flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Undo Last
          </button>
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-slate-500">
            No actions executed yet. Operate any device, scene, or rule to record history.
          </p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {history.map((item) => (
              <div
                key={item.id}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-medium text-slate-800">{item.description}</span>
                  <div className="text-slate-600 mt-0.5">{item.result}</div>
                </div>
                <div className="text-right text-[11px] text-slate-600">
                  <div className="text-blue-700">{item.triggeredBy}</div>
                  <div>{item.timestamp}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
