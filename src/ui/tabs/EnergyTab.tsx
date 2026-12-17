import { Check, Leaf, Plane, Sun, Zap, ChartNoAxesColumn } from 'lucide-react';
import {
  ACTIVE_HOURS,
  RATE_PER_KWH,
  ratedWatts,
} from '../../domain/strategy/EnergyStrategy';
import { AC } from '../../domain/DeviceLimits';
import { useHub } from '../HubContext';
import './energy.css';

const icons = { Comfort: Sun, Eco: Leaf, Away: Plane };
const format = (n: number) => n.toLocaleString('en-US');
export function EnergyTab() {
  const { hub, notifyFeedback } = useHub();
  const rows = hub.getEnergyComparison();
  const live = hub.getTotalLiveWatts();
  const rooms = hub.getRooms();
  const maxRoom = Math.max(
    100,
    ...rooms.map((room) =>
      room.getDevices().reduce((total, d) => total + ratedWatts(d), 0),
    ),
  );
  const scale = Math.ceil(maxRoom / 100) * 100;
  const comfort = rows.find((r) => r.policy === 'Comfort')!;
  const selected = rows.find((r) => r.isActive)!;
  const customized = (live * ACTIVE_HOURS) / 1000 !== selected.dailyKwh;
  const maxDaily = Math.max(1, Math.ceil(comfort.dailyKwh / 5) * 5);
  return (
    <div className="energy">
      <section className="energy-section">
        <div className="policy-heading">
          <h2>Energy policies</h2>
          <span>Strategy pattern</span>
        </div>
        <p>
          Compare {ACTIVE_HOURS} hours of use at ${RATE_PER_KWH.toFixed(2)}/kWh.
          All policies use the same starting settings. Manual and scene changes
          update those settings.
        </p>
        {customized ? (
          <p className="custom-policy">
            Live settings differ from {selected.policy}. Reapply to match its
            estimate of{' '}
            {format(Math.round((selected.dailyKwh * 1000) / ACTIVE_HOURS))} W.
          </p>
        ) : (
          <p className="custom-policy">
            {selected.policy} is active · {format(live)} W now ·{' '}
            {selected.dailyKwh.toFixed(2)} kWh over {ACTIVE_HOURS} hours
          </p>
        )}
        <div className="policy-options">
          {rows.map((row) => {
            const Icon = icons[row.policy];
            return (
              <article
                key={row.policy}
                data-policy={row.policy}
                className={'policy' + (row.isActive ? ' selected' : '')}
              >
                <div className="policy-top">
                  <span>
                    <Icon size={19} />
                  </span>
                  <h3>{row.policy}</h3>
                  {row.isActive && (
                    <small>
                      <Check size={14} />
                      {customized ? 'Customized' : 'Active'}
                    </small>
                  )}
                </div>
                <p>{row.description}</p>
                <div className="policy-totals">
                  <strong>{row.dailyKwh.toFixed(2)}</strong> kWh/day{' '}
                  <b>${row.dailyCostUsd.toFixed(2)}/day</b>
                </div>
                <button
                  onClick={() =>
                    notifyFeedback(hub.switchEnergyPolicy(row.policy))
                  }
                >
                  {row.isActive
                    ? 'Reapply ' + row.policy
                    : 'Apply ' + row.policy + ' Policy'}
                </button>
              </article>
            );
          })}
        </div>
        <p className="policy-note">
          In this simulation, AC power is lowest at {AC.lowestPower}°C. Eco and
          Away keep more efficient temperatures and leave manually disabled
          devices off.
        </p>
      </section>
      <div className="energy-charts">
        <section className="energy-section">
          <div className="policy-heading">
            <ChartNoAxesColumn size={19} />
            <h3>Daily estimates</h3>
          </div>
          <p>Savings compared with Comfort · 0–{maxDaily} kWh</p>
          {rows.map((row) => (
            <div
              data-policy={row.policy}
              key={row.policy}
              className="usage-line"
            >
              <div>
                <b>{row.policy}</b>
                <span>{row.dailyKwh.toFixed(2)} kWh</span>
                <em>
                  {row.policy === 'Comfort'
                    ? 'Baseline'
                    : row.savingsPercent + '% saved'}
                </em>
              </div>
              <div className="usage-track">
                <div style={{ width: (row.dailyKwh / maxDaily) * 100 + '%' }} />
              </div>
            </div>
          ))}
        </section>
        <section className="energy-section">
          <div className="policy-heading">
            <Zap size={19} />
            <h3>Live room power</h3>
            <span>{format(live)} W</span>
          </div>
          <p>Same scale for every room · 0–{format(scale)} W</p>
          {!rooms.length && <p>Add a room to see its power use.</p>}
          {rooms.map((room) => {
            const watts = room.getPowerUsage();
            return (
              <div key={room.getId()} className="usage-line live-usage">
                <div>
                  <b>{room.getName()}</b>
                  <span>{format(watts)} W</span>
                </div>
                <div className="usage-track">
                  <div style={{ width: (watts / scale) * 100 + '%' }} />
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
