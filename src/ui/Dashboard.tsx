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
  ISensorDevice,
  ILightDevice,
  IThermostatDevice,
} from '../domain/composite/IDeviceComponent';
import { useHub } from './HubContext';

const special: Record<string, string> = {
  'dev-l1': '929001953301',
  'dev-l2': '929002422702',
  'dev-l3': '929001953101',
  'dev-l4': '9290023349',
  'dev-t2': 'BAC-001',
};
const models = {
  Light: '9290012573A',
  Thermostat: 'BAC-003',
  Plug: 'SP-EUC01',
  Temperature: 'WSDCGQ11LM',
  Power: 'PC311-Z-TY',
  Smoke: 'SMART-SMOKE10',
};
export function DevicePhoto({ device: d }: { device: ISmartDevice }) {
  const kind =
    d.category === 'Sensor' ? (d as ISensorDevice).getSensorKind() : d.category;
  return (
    <img
      alt=""
      className="product"
      src={'/haven/' + (special[d.getId()] ?? models[kind]) + '.png'}
    />
  );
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
      <div className="row">
        <span className={'signal ' + status}>{status}</span>
        <button
          role="switch"
          aria-label={d.getName()}
          aria-checked={on}
          onClick={() => report(hub.setComponentPower(id, !on))}
        >
          <i />
        </button>
      </div>
      <DevicePhoto device={d} />
      <h3>{d.getName()}</h3>
      <div className="row meta">
        <span>{hub.findGroupById(d.roomId)?.getName()}</span>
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
              min={10}
              max={100}
              step={5}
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
              onClick={() => report(hub.adjustThermostatTemp(id, temp - 1))}
            >
              <Minus size={15} />
            </button>
            {temp}°C
            <button
              aria-label="Raise temperature"
              onClick={() => report(hub.adjustThermostatTemp(id, temp + 1))}
            >
              <Plus size={15} />
            </button>
          </>
        ) : (
          <span>{d.getSummary()}</span>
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
  const visible = devices.filter((d) => !room || room === d.roomId);
  return (
    <>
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
            {devices.filter((d) => d.getStatusName() === 'Online').length}{' '}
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
          <button onClick={() => navigate(1)}>Manage scenes</button>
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
        {!scenes.length && (
          <button onClick={() => navigate(1)}>
            <Plus size={18} />
            Create a scene
          </button>
        )}
      </div>
      <div className="row sectionTitle">
        <h2>
          My devices <sup>{visible.length}</sup>
        </h2>
        <button className="primary" onClick={() => navigate(2)}>
          <Plus size={17} />
          Add device
        </button>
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
