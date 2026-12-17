import React from 'react';
import { Activity, Bell, Flame, ShieldAlert, Thermometer, Trash2, Zap } from 'lucide-react';
import { useHub } from '../HubContext';

export const MonitoringAlertsTab: React.FC = () => {
  const { hub, notifyFeedback } = useHub();
  const sensors = hub.getSensors();
  const alerts = hub.getAlerts();

  return (
    <div className="space-y-6">
      {/* Live Sensor Simulation Controls (OBSERVER) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-700" />
            Live Sensor Readings & Subscriptions
            <span className="text-xs font-normal text-emerald-700 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
              Observer Pattern
            </span>
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Drag a slider or click a preset to simulate a live sensor change. Subscribed
            AutomationEngine and AlertMonitor react immediately.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {!sensors.length && <p className="text-slate-600">Add a sensor in Devices to start monitoring.</p>}
          {sensors.map((sensor) => {
            const kind = sensor.getSensorKind();
            const val = sensor.getReading();
            const inactive = !sensor.isOn() || sensor.getStatusName() !== 'Online';
            const min = kind === 'Temperature' ? 15 : 0;
            const max = kind === 'Temperature' ? 45 : kind === 'Power' ? 4000 : 100;
            const unit =
              kind === 'Temperature' ? '°C' : kind === 'Power' ? 'W' : '% Smoke';

            const Icon =
              kind === 'Temperature'
                ? Thermometer
                : kind === 'Power'
                  ? Zap
                  : Flame;

            const presets =
              kind === 'Temperature'
                ? [
                    { label: 'Normal (24°C)', value: 24 },
                    { label: 'Hot Rule (32°C)', value: 32 },
                    { label: 'Critical (40°C)', value: 40 },
                  ]
                : kind === 'Power'
                  ? [
                      { label: 'Normal (900W)', value: 900 },
                      { label: 'High (2100W)', value: 2100 },
                      { label: 'Overload (3400W)', value: 3400 },
                    ]
                  : [
                      { label: 'Clear (0%)', value: 0 },
                      { label: 'Warning (25%)', value: 25 },
                      { label: 'Smoke Emergency (70%)', value: 70 },
                    ];

            return (
              <div
                key={sensor.getId()}
                className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-lg bg-blue-500/15 text-blue-700">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-slate-900">
                        {sensor.getName()}
                      </div>
                      <div className="text-[11px] text-slate-600">{kind} Sensor</div>
                    </div>
                  </div>
                  {inactive ? <span className="text-xs text-slate-600">Inactive</span> : <div className="text-base font-bold text-slate-900">
                    {val}
                    <span className="text-xs font-normal text-slate-600 ml-0.5">
                      {unit}
                    </span>
                  </div>}
                </div>

                <input
                  type="range"
                  aria-label={sensor.getName()}
                  disabled={inactive}
                  min={min}
                  max={max}
                  value={val}
                  onChange={(e) =>
                    notifyFeedback(
                      hub.updateSensorReading(sensor.getId(), Number(e.target.value))
                    )
                  }
                  className="w-full accent-blue-500 cursor-pointer"
                />

                <div className="flex flex-wrap gap-1.5">
                  {presets.map((p) => (
                    <button
                      key={p.label}
                      disabled={inactive}
                      onClick={() =>
                        notifyFeedback(hub.updateSensorReading(sensor.getId(), p.value))
                      }
                      className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-[11px] text-slate-800 transition"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Alert Classification & Escalation Chain (CHAIN OF RESPONSIBILITY) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Bell className="w-4 h-4 text-rose-700" />
              Alert Classification & Urgency Escalation
              <span className="text-xs font-normal text-rose-700 bg-rose-500/10 border border-rose-500/30 px-2 py-0.5 rounded-full">
                Chain of Responsibility
              </span>
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Pipeline: InfoAlertHandler (LOW) → WarningAlertHandler (MEDIUM) →
              CriticalAlertHandler (HIGH + Auto Safety Plug Cutoff).
            </p>
          </div>

          {alerts.length > 0 && (
            <button
              onClick={() => hub.clearAlerts()}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Feed
            </button>
          )}
        </div>

        {alerts.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
            No alerts raised yet. Move a sensor slider above or attempt a restricted Guest
            action to watch the escalation chain route alerts.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {alerts.map((alert) => {
              const badgeStyle =
                alert.urgency === 'HIGH'
                  ? 'bg-rose-500/20 text-rose-700 border-rose-500/40'
                  : alert.urgency === 'MEDIUM'
                    ? 'bg-amber-500/20 text-amber-700 border-amber-500/40'
                    : 'bg-sky-500/15 text-sky-700 border-sky-500/30';

              return (
                <div
                  key={alert.id}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeStyle}`}
                      >
                        {alert.urgency} URGENCY
                      </span>
                      <span className="text-sm font-semibold text-slate-900 flex items-center gap-1">
                        {alert.urgency === 'HIGH' && (
                          <ShieldAlert className="w-4 h-4 text-rose-700" />
                        )}
                        {alert.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700">{alert.details}</p>
                  </div>

                  <div className="text-right text-[11px] space-y-0.5">
                    <div className="text-blue-700 font-medium">{alert.handledBy}</div>
                    <div className="text-slate-600">Routed → {alert.routedTo}</div>
                    <div className="text-slate-500">{alert.timestamp}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
