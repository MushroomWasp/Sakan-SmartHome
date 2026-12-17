import { SceneComposer } from './SceneComposer';
import { AC, BRIGHTNESS } from '../domain/DeviceLimits';
import { productFor } from '../domain/Catalog';
import { Setup } from './DeviceSetup';
import { useState } from 'react';
import {
  MoonStar,
  Plane,
  Clapperboard,
  Play,
  RotateCcw,
  Plus,
  Zap,
  Leaf,
  Cpu,
  Sparkles,
  CalendarDays,
  Sun,
  Minus,
} from 'lucide-react';
import type {
  ISmartDevice,
  ILightDevice,
  IThermostatDevice,
} from '../domain/composite/IDeviceComponent';
import { useHub } from './HubContext';

export function DevicePhoto({ device }: { device: ISmartDevice }) {
  return <img alt="" className="product" src={productFor(device).photo} />;
}
export function DeviceCard({ device: d }: { device: ISmartDevice }) {
  const { hub, notifyFeedback: report } = useHub();
  const id = d.getId(),
    on = d.isOn(),
    status = d.getStatusName(),
    online = status === 'Online';
  const brightness =
    d.category === 'Light' ? (d as ILightDevice).getBrightness() : null;
  const temp =
    d.category === 'Thermostat'
      ? (d as IThermostatDevice).getTemperatureCelsius()
      : null;
  return (
    <article className="device">
      <div className="visual">
        <div className="row">
          <span className={'signal ' + status}>{status}</span>
          <button
            role="switch"
            aria-label={d.getName()}
            aria-checked={on}
            disabled={!online && !(status === 'Fault' && on)}
            onClick={() => report(hub.setComponentPower(id, !on))}
          >
            <i />
          </button>
        </div>
        <DevicePhoto device={d} />
      </div>
      <h3>{d.getName()}</h3>
      <div className="row meta">
        <span>
          {d.brand} · {hub.findGroupById(d.roomId)?.getName()}
        </span>
        <span>
          <Zap size={13} />
          {d.getPowerUsage()} W
        </span>
      </div>
      <div className="adjust">
        {online && on && brightness !== null ? (
          <>
            <Sun size={17} />
            <input
              aria-label={d.getName() + ' brightness'}
              type="range"
              min={BRIGHTNESS.min}
              max={BRIGHTNESS.max}
              step={1}
              value={brightness}
              onChange={(e) =>
                report(hub.adjustLightBrightness(id, +e.target.value))
              }
            />
            {brightness}%
          </>
        ) : online && on && temp !== null ? (
          <>
            <button
              aria-label="Lower temperature"
              disabled={temp <= AC.min}
              onClick={() => report(hub.adjustThermostatTemp(id, temp - 1))}
            >
              <Minus size={15} />
            </button>
            <span className="ac-target">
              {temp}°C
              <small>{temp === AC.lowestPower ? 'Lowest draw' : `${AC.min}–${AC.max}°C`}</small>
            </span>
            <button
              aria-label="Raise temperature"
              disabled={temp >= AC.max}
              onClick={() => report(hub.adjustThermostatTemp(id, temp + 1))}
            >
              <Plus size={15} />
            </button>
          </>
        ) : (
          <span>
            {!online ? 'Controls unavailable' : d.category === 'Plug'
              ? on
                ? 'Power on'
                : 'Power off'
              : d.getSummary()}
          </span>
        )}
      </div>
    </article>
  );
}

const sceneStyles: Record<string, [typeof MoonStar, string]> = {
  'scene-goodnight': [MoonStar, 'night'],
  'scene-away': [Plane, 'away'],
  'scene-movie': [Clapperboard, 'movie'],
};
export function Dashboard({ navigate }: { navigate: (index: number) => void }) {
  const { hub, notifyFeedback } = useHub();
  const [room, setRoom] = useState('');
  const now = new Date(),
    hour = now.getHours();
  const devices = hub.getAllDevices();
  const scenes = hub.getScenes();
  const priority = ['dev-t1', 'dev-l2', 'dev-fridge', 'dev-tv'];
  const rank = (d: ISmartDevice) => {
    const i = priority.indexOf(d.getId());
    return i < 0 ? priority.length : i;
  };
  const visible = devices
    .filter((d) => !room || room === d.roomId)
    .sort((a, b) => rank(a) - rank(b));
  return (
    <>
      <div className="overview">
        <section className="hero">
          <div>
            <CalendarDays size={16} />
            {now.toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </div>
          <h2>
            Good {hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'},{' '}
            {hub.getActiveUser().name.split(' (')[0]}!
          </h2>
          <div className="metrics">
            <button onClick={() => navigate(2)}>
              <Cpu />
              {
                devices.filter((d) => d.getStatusName() === 'Online').length
              }{' '}
              online
            </button>
            <button onClick={() => navigate(5)}>
              <Zap />
              {hub.getTotalLiveWatts()} W
            </button>
            <button onClick={() => navigate(5)}>
              <Leaf />
              {hub.getActiveEnergyPolicy()}
            </button>
          </div>
        </section>
        <section className="quick">
          <div className="row sectionTitle">
            <h2>Quick scenes</h2>
            <div className="flex gap-4">
              <button
                disabled={!hub.canUndo()}
                onClick={() => notifyFeedback(hub.undoLastCommand())}
              >
                <RotateCcw size={15} />
                Undo
              </button>
              <button onClick={() => navigate(1)}>Manage</button>
            </div>
          </div>
          <div className="scenes">
            {scenes.map((s) => {
              const [Icon, tone] = sceneStyles[s.id] ?? [Sparkles, 'custom'];
              return (
                <button
                  key={s.id}
                  className={tone}
                  title={s.summary}
                  onClick={() => notifyFeedback(hub.activateScene(s.id))}
                >
                  <span>
                    <Icon size={22} />
                  </span>
                  {s.sceneName}
                  <i>
                    <Play size={14} fill="currentColor" />
                  </i>
                </button>
              );
            })}
            {!scenes.length && <SceneComposer />}
          </div>
        </section>
      </div>
      <div className="row sectionTitle">
        <h2>
          My devices <sup>{visible.length}</sup>
        </h2>
        <Setup roomId={room} onAdded={setRoom} />
      </div>
      <div className="rooms">
        {[
          ['', 'All rooms'],
          ...hub.getRooms().map((r) => [r.getId(), r.getName()]),
        ].map(([id, label]) => (
          <button
            key={id}
            aria-pressed={room === id}
            onClick={() => setRoom(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="devices" key={room}>
        {visible.map((d) => (
          <DeviceCard key={d.getId()} device={d} />
        ))}
        {!visible.length && <p>No devices here yet.</p>}
      </div>
    </>
  );
}
