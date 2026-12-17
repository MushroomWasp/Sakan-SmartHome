import React from 'react';
import { BarChart3, CheckCircle2, Leaf, Plane, Sun, Zap } from 'lucide-react';
import { ACTIVE_HOURS, RATE_PER_KWH, type EnergyPolicyName } from '../../domain/strategy/EnergyStrategy';
import { useHub } from '../HubContext';

export const EnergyTab: React.FC = () => {
  const { hub, notifyFeedback } = useHub();
  const comparison = hub.getEnergyComparison();
  const activePolicy = hub.getActiveEnergyPolicy();
  const rooms = hub.getRooms();
  const totalLiveWatts = hub.getTotalLiveWatts();

  const maxKwh = Math.max(...comparison.map((c) => c.dailyKwh), 1);

  const getPolicyIcon = (policy: EnergyPolicyName) => {
    if (policy === 'Comfort') return Sun;
    if (policy === 'Eco') return Leaf;
    return Plane;
  };

  return (
    <div className="space-y-6">
      {/* Policy Switcher Cards (STRATEGY) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Leaf className="w-4 h-4 text-emerald-700" />
            Energy Management Policies
            <span className="text-xs font-normal text-emerald-700 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
              Strategy Pattern
            </span>
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Each estimate previews the policy on your current devices for {ACTIVE_HOURS} hours at ${RATE_PER_KWH.toFixed(2)}/kWh.
            Simulated AC power is lowest at 37°C and rises with each degree above or below it.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {comparison.map((row) => {
            const Icon = getPolicyIcon(row.policy);
            const active = activePolicy === row.policy;

            return (
              <div
                key={row.policy}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition ${
                  active
                    ? 'bg-emerald-50 border-emerald-500/50'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
                      <Icon className="w-4 h-4 text-emerald-700" />
                      {row.policy} Policy
                    </div>
                    {active && (
                      <span className="text-[11px] text-emerald-700 flex items-center gap-1 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-2">{row.description}</p>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-slate-600">Estimated per day</span>
                    <span className="text-base font-bold text-slate-900">
                      {row.dailyKwh} kWh{' '}
                      <span className="text-xs font-normal text-slate-600">
                        (${row.dailyCostUsd.toFixed(2)}/day)
                      </span>
                    </span>
                  </div>

                  <button
                    onClick={() => notifyFeedback(hub.switchEnergyPolicy(row.policy))}
                    className={`w-full py-2 rounded-lg text-xs font-medium transition ${
                      active
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                    }`}
                  >
                    {active ? `Reapply ${row.policy}` : `Apply ${row.policy} Policy`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Daily Totals & Savings Comparison Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-700" />
            Daily estimates vs. Comfort
          </h3>

          <div className="space-y-4">
            {comparison.map((row) => {
              const widthPct = Math.round((row.dailyKwh / maxKwh) * 100);
              const barColor =
                row.policy === 'Comfort'
                  ? 'bg-blue-500'
                  : row.policy === 'Eco'
                    ? 'bg-emerald-500'
                    : 'bg-cyan-500';

              return (
                <div key={row.policy} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">
                      {row.policy} Strategy {row.isActive && '(Active)'}
                    </span>
                    <span className="text-slate-700">
                      <strong>{row.dailyKwh} kWh</strong> • ${row.dailyCostUsd.toFixed(2)} •{' '}
                      <span className="text-emerald-700 font-semibold">
                        {row.policy === 'Comfort' ? 'Baseline' : row.savingsPercent + '% saved'}
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-50 rounded-full overflow-hidden border border-slate-200">
                    <div
                      className={`h-full ${barColor} rounded-full transition-all duration-300`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Live Room-by-Room Power Breakdown (COMPOSITE) */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-700" />
              Live Room Power Breakdown
            </h3>
            <span className="text-xs font-semibold text-amber-700">
              Live · {totalLiveWatts} W
            </span>
          </div>

          <div className="space-y-3">
            {rooms.map((room) => {
              const watts = room.getPowerUsage();
              const pct =
                totalLiveWatts > 0 ? Math.round((watts / totalLiveWatts) * 100) : 0;

              return (
                <div key={room.getId()} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-800">{room.getName()}</span>
                    <span className="text-slate-600">
                      {watts}W ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-50 rounded-full overflow-hidden border border-slate-200">
                    <div
                      className="h-full bg-amber-500 rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};

