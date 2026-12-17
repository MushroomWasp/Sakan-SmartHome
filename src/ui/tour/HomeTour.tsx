import { useEffect, useRef, useState } from 'react';
import {
  AirVent,
  ArrowRight,
  Box,
  ChevronLeft,
  ChevronRight,
  Cpu,
  LampDesk,
  Leaf,
  Minus,
  Moon,
  Mouse,
  Plus,
  Power,
  Refrigerator,
  Sun,
  Tv,
  Zap,
} from 'lucide-react';
import { useHub } from '../HubContext';
import { productFor } from '../../domain/Catalog';
import { AC, BRIGHTNESS } from '../../domain/DeviceLimits';
import type {
  ILightDevice,
  IThermostatDevice,
} from '../../domain/composite/IDeviceComponent';
import type { Readings, Spot } from './appliances';
import type { viewer } from './viewer';
import './tour.css';

const stops = [
  {
    id: 'fridge',
    icon: Refrigerator,
    label: 'Fridge',
    product: 'Refrigerator',
  },
  { id: 'tv', icon: Tv, label: 'TV', product: 'Television' },
  { id: 'ac', icon: AirVent, label: 'AC', product: 'Air conditioner' },
  { id: 'lamp', icon: LampDesk, label: 'Lamp', product: 'Table lamp' },
] as const;

export function HomeTour({ navigate }: { navigate: (index: number) => void }) {
  const { hub, notifyFeedback } = useHub();
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<ReturnType<typeof viewer>>();
  const [night, setNight] = useState(false);
  const [mode, setMode] = useState<'loading' | 'ready' | 'photo'>('loading');
  const [selected, select] = useState<Spot | null>(null);
  const devices = hub.getAllDevices();
  const available = stops.flatMap((stop) => {
    const device = devices.find((d) => productFor(d).name === stop.product);
    return device ? [{ ...stop, device }] : [];
  });
  const chosen = available.find((s) => s.id === selected);
  const device = chosen?.device,
    focus = chosen?.id ?? null;
  const index = available.findIndex((s) => s.id === focus);
  const status = device?.getStatusName(),
    on = device?.isOn(),
    online = status === 'Online';
  const hour = new Date().getHours();
  const data: Readings = {};
  for (const { id, device: d } of available) {
    const level =
      d.category === 'Light'
        ? (d as ILightDevice).getBrightness()
        : d.category === 'Thermostat'
          ? (d as IThermostatDevice).getTemperatureCelsius()
          : undefined;
    data[id] = { on: d.isOn(), level };
  }
  const level = focus ? data[focus]?.level : undefined;
  const snapshot = JSON.stringify(data);
  const lastFocus = useRef(focus);
  lastFocus.current = focus;
  function jump(key: Spot | null) {
    if (key === focus) view.current?.go(key);
    select(key);
  }
  const pick = useRef(jump);
  pick.current = jump;

  useEffect(() => {
    let disposed = false;
    const fallback = () => {
      if (!disposed) setMode('photo');
    };
    import('./viewer')
      .then(({ viewer }) => {
        if (disposed || !host.current) return;
        view.current = viewer(
          host.current,
          (key) => pick.current(key),
          fallback,
        );
        setMode('ready');
      })
      .catch(fallback);
    return () => {
      disposed = true;
      view.current?.dispose();
      view.current = undefined;
    };
  }, []);
  useEffect(() => {
    if (mode === 'photo') {
      view.current?.dispose();
      view.current = undefined;
    }
  }, [mode]);
  useEffect(() => {
    view.current?.setNight(night);
  }, [mode, night]);
  useEffect(() => {
    view.current?.sync(JSON.parse(snapshot));
  }, [mode, snapshot]);
  useEffect(() => {
    if (focus || mode === 'ready') view.current?.go(focus);
  }, [mode, focus]);

  const order = available.map((s) => s.id).join(',');
  useEffect(() => {
    const element = host.current!;
    const keys = [null, ...(order ? (order.split(',') as Spot[]) : [])];
    let lockedUntil = 0,
      lastWheel = 0,
      distance = 0;
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))
        return;
      const now = performance.now();
      const next = keys[keys.indexOf(lastFocus.current) + Math.sign(e.deltaY)];
      if (now < lockedUntil) {
        e.preventDefault();
        return;
      }
      if (next === undefined) return;
      e.preventDefault();
      if (now - lastWheel > 200 || Math.sign(distance) !== Math.sign(e.deltaY))
        distance = 0;
      lastWheel = now;
      distance += e.deltaY * (e.deltaMode === 0 ? 1 : 36);
      if (Math.abs(distance) < 36) return;
      lockedUntil = now + 950;
      distance = 0;
      pick.current(next);
    }
    // Keep one wheel listener through a camera flight so trackpad momentum can't skip stops.
    let x = 0,
      y = 0,
      swiping = false;
    function begin(e: TouchEvent) {
      swiping = e.touches.length === 1;
      x = e.touches[0].clientX;
      y = e.touches[0].clientY;
    }
    function end(e: TouchEvent) {
      if (!swiping) return;
      swiping = false;
      const dx = x - e.changedTouches[0].clientX;
      if (
        Math.abs(dx) < 44 ||
        Math.abs(dx) < Math.abs(y - e.changedTouches[0].clientY)
      )
        return;
      pick.current(
        keys[
          (keys.indexOf(lastFocus.current) + Math.sign(dx) + keys.length) %
            keys.length
        ],
      );
    }
    element.addEventListener('wheel', wheel, { passive: false });
    element.addEventListener('touchstart', begin, { passive: true });
    element.addEventListener('touchend', end);
    return () => {
      element.removeEventListener('wheel', wheel);
      element.removeEventListener('touchstart', begin);
      element.removeEventListener('touchend', end);
    };
  }, [order]);
  const step = (direction: number) =>
    jump(
      available[
        (index + direction + available.length + 1) % (available.length + 1)
      ]?.id ?? null,
    );
  return (
    <section
      className={
        'tour ' + mode + (device ? ' closeup' : '') + (night ? ' dusk' : '')
      }
      aria-label="Interactive home tour"
      onKeyDown={(e) => {
        if (e.target instanceof HTMLInputElement) return;
        if (e.key === 'Escape') jump(null);
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'ArrowLeft') step(-1);
      }}
    >
      <div className="tour-aura" />
      <div className="tour-stage" ref={host}>
        {mode === 'loading' && (
          <span className="tour-loading">Preparing your home…</span>
        )}
        {mode === 'photo' && (
          <img
            src={device ? productFor(device).photo : '/haven/home.jpg'}
            alt=""
          />
        )}
        {stops.map(({ id, icon: Icon }) => (
          <button
            className="tour-pin"
            key={id}
            data-spot={id}
            hidden
            aria-label={
              'Focus on ' + available.find((s) => s.id === id)?.device.getName()
            }
            onClick={() => jump(id)}
          >
            <Icon size={17} />
          </button>
        ))}
      </div>
      <div className="tour-info" key={focus ?? 'home'}>
        <div className="tour-tag">
          <i />{' '}
          {device
            ? hub.findGroupById(device.roomId)?.getName()
            : hub.getActiveHousehold().name}
        </div>
        {device ? (
          <>
            <h2 aria-live="polite">{device.getName()}</h2>
            <div className="tour-caption">
              {device.brand} <b>·</b> {status} <b>·</b> {device.getPowerUsage()}{' '}
              W
            </div>
            <div className="tour-actions">
              <button
                className="tour-power"
                aria-label={'Tour power for ' + device.getName()}
                aria-pressed={on}
                disabled={!online && !(status === 'Fault' && on)}
                onClick={() =>
                  notifyFeedback(hub.setComponentPower(device.getId(), !on))
                }
              >
                <Power size={18} />
                {on ? 'On' : 'Off'}
              </button>
              {online && on && level !== undefined && focus === 'ac' && (
                <div className="tour-stepper">
                  <button
                    aria-label="Decrease AC temperature"
                    disabled={level <= AC.min}
                    onClick={() =>
                      notifyFeedback(
                        hub.adjustThermostatTemp(device.getId(), level - 1),
                      )
                    }
                  >
                    <Minus size={16} />
                  </button>
                  {level}°C
                  <button
                    aria-label="Increase AC temperature"
                    disabled={level >= AC.max}
                    onClick={() =>
                      notifyFeedback(
                        hub.adjustThermostatTemp(device.getId(), level + 1),
                      )
                    }
                  >
                    <Plus size={16} />
                  </button>
                </div>
              )}
              {online && on && level !== undefined && focus === 'lamp' && (
                <label className="tour-dimmer">
                  <Sun size={16} />
                  <input
                    type="range"
                    aria-label="Tour lamp brightness"
                    min={BRIGHTNESS.min}
                    max={BRIGHTNESS.max}
                    value={level}
                    onChange={(e) =>
                      notifyFeedback(
                        hub.adjustLightBrightness(
                          device.getId(),
                          +e.target.value,
                        ),
                      )
                    }
                  />
                  {level}%
                </label>
              )}
            </div>
          </>
        ) : (
          <>
            <h2>
              Good {hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}
              , <br />
              <em>{hub.getActiveUser().name.split(' (')[0]}.</em>
            </h2>
            <div className="tour-stats">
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
            {!!available.length && (
              <button className="tour-start" onClick={() => step(1)}>
                Explore home <ArrowRight size={17} />
              </button>
            )}
          </>
        )}
      </div>
      {mode === 'ready' && (
        <button
          className="tour-light"
          aria-pressed={night}
          aria-label="Night view"
          title={night ? 'Switch to daylight' : 'Preview at night'}
          onClick={() => setNight(!night)}
        >
          {night ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      )}
      {!!available.length && (
        <>
          <div
            className="tour-dock"
            role="group"
            aria-label="Tour destinations"
          >
            <button
              onClick={() => jump(null)}
              aria-label="Full home"
              aria-pressed={!device}
            >
              <Box />
              <span>Home</span>
            </button>
            {available.map(({ id, icon: Icon, label, device: d }) => (
              <button
                key={id}
                aria-label={'View ' + d.getName()}
                aria-pressed={focus === id}
                onClick={() => jump(id)}
              >
                <Icon />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className="tour-pager">
            <button aria-label="Previous view" onClick={() => step(-1)}>
              <ChevronLeft size={18} />
            </button>
            <button aria-label="Next view" onClick={() => step(1)}>
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="tour-hint">
            <Mouse size={15} /> Scroll to explore
          </div>
        </>
      )}
    </section>
  );
}
