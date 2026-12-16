import {DevicePhoto} from '../Dashboard';
import React, { useState } from 'react';
import { Cpu, PlusCircle, Wifi, WifiOff, AlertTriangle } from 'lucide-react';
import type {
  BrandName,
  DeviceCategory,
  SensorKind,
} from '../../domain/composite/IDeviceComponent';
import type { DeviceStatusName } from '../../domain/states/DeviceState';
import { useHub } from '../HubContext';

export const DeviceCatalogTab: React.FC = () => {
  const { hub, notifyFeedback } = useHub();
  const rooms = hub.getRooms();
  const devices = hub.getAllDevices();

  const [name, setName] = useState('');
  const [brand, setBrand] = useState<BrandName>('BrandA (Philips)');
  const [category, setCategory] = useState<DeviceCategory>('Light');
  const [roomId, setRoomId] = useState(rooms[0]?.getId() ?? '');
  const [sensorKind, setSensorKind] = useState<SensorKind>('Temperature');
  const [loadWatts, setLoadWatts] = useState(250);

  const handleAddDevice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !roomId) return;
    const dev = hub.registerDevice({
      name: name.trim(),
      brand,
      category,
      roomId,
      sensorKind: category === 'Sensor' ? sensorKind : undefined,
      loadWatts: category === 'Plug' ? loadWatts : undefined,
    });
    notifyFeedback(
      `Registered ${dev.brand} ${dev.category} "${dev.getName()}" via Abstract Factory & Adapter.`
    );
    setName('');
  };

  return (
    <div className="space-y-6">
      {/* Register Device Form (ABSTRACT FACTORY + ADAPTER) */}
      <form
        onSubmit={handleAddDevice}
        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-blue-700" />
            Register Simulated Smart Device
            <span className="text-xs font-normal text-blue-700 bg-blue-500/10 border border-blue-500/30 px-2 py-0.5 rounded-full">
              Abstract Factory + Adapter
            </span>
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Brand A and Brand B have different internal vendor classes (e.g., Brand B
            thermostats use Fahrenheit internally) adapted to one standard interface.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            required
            placeholder="Device Name (e.g., Desk Lamp)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
          />

          <select
            value={brand}
            onChange={(e) => setBrand(e.target.value as BrandName)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
          >
            <option value="BrandA (Philips)">BrandA (Philips Factory)</option>
            <option value="BrandB (Xiaomi)">BrandB (Xiaomi Factory)</option>
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as DeviceCategory)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
          >
            <option value="Light">Lighting Device</option>
            <option value="Thermostat">Climate / Thermostat</option>
            <option value="Plug">Smart Power Plug</option>
            <option value="Sensor">Smart Sensor</option>
          </select>

          <select
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
          >
            {rooms.map((r) => (
              <option key={r.getId()} value={r.getId()}>
                Room: {r.getName()}
              </option>
            ))}
          </select>

          {category === 'Sensor' ? (
            <select
              value={sensorKind}
              onChange={(e) => setSensorKind(e.target.value as SensorKind)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
            >
              <option value="Temperature">Temperature Sensor (°C)</option>
              <option value="Power">Power Meter Sensor (W)</option>
              <option value="Smoke">Smoke Sensor (%)</option>
            </select>
          ) : category === 'Plug' ? (
            <input
              type="number"
              min={20}
              max={3000}
              value={loadWatts}
              onChange={(e) => setLoadWatts(Number(e.target.value))}
              placeholder="Appliance Watts"
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs"
            />
          ) : (
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl px-4 py-2 text-xs font-medium transition"
            >
              Register Device
            </button>
          )}
        </div>

        {(category === 'Sensor' || category === 'Plug') && (
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl px-4 py-2 text-xs font-medium transition"
          >
            Register Device
          </button>
        )}
      </form>

      {/* Catalog Table & State Switcher (STATE PATTERN) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-700" />
            Connected Device Catalog & Fault Simulation
            <span className="text-xs font-normal text-cyan-700 bg-cyan-500/10 border border-cyan-500/30 px-2 py-0.5 rounded-full">
              State Pattern (Online / Offline / Fault)
            </span>
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Switch any device into Offline or Fault state and try operating it to see how
            State objects alter device behavior without if/else chains.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600">
                <th className="py-2.5 pr-3">Device</th>
                <th className="py-2.5 px-3">Vendor Brand</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Room</th>
                <th className="py-2.5 px-3">Current Setting</th>
                <th className="py-2.5 px-3">Connection / Fault State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {devices.map((dev) => {
                const roomName =
                  hub.findGroupById(dev.roomId)?.getName() ?? dev.roomId;
                const status = dev.getStatusName();

                return (
                  <tr key={dev.getId()} className="hover:bg-slate-100/30">
                    <td className="py-3 pr-3 font-medium text-slate-900">
                      <div className="flex items-center gap-3"><DevicePhoto device={dev}/>{dev.getName()}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-700">{dev.brand}</td>
                    <td className="py-3 px-3 text-slate-700">{dev.category}</td>
                    <td className="py-3 px-3 text-slate-600">{roomName}</td>
                    <td className="py-3 px-3 text-slate-700">
                      {dev.getSummary()} ({dev.getPowerUsage()}W)
                    </td>
                    <td className="py-3 px-3">
                      <div className="inline-flex rounded-lg bg-slate-50 p-0.5 border border-slate-200 gap-1">
                        {(['Online', 'Offline', 'Fault'] as DeviceStatusName[]).map(
                          (st) => {
                            const active = status === st;
                            const activeStyle =
                              st === 'Online'
                                ? 'bg-emerald-600 text-white'
                                : st === 'Offline'
                                  ? 'bg-slate-700 text-white'
                                  : 'bg-rose-600 text-white';

                            return (
                              <button
                                key={st}
                                onClick={() =>
                                  notifyFeedback(
                                    hub.setDeviceConnectionState(dev.getId(), st)
                                  )
                                }
                                className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 transition ${
                                  active
                                    ? activeStyle
                                    : 'text-slate-600 hover:text-slate-800'
                                }`}
                              >
                                {st === 'Online' && <Wifi className="w-3 h-3" />}
                                {st === 'Offline' && <WifiOff className="w-3 h-3" />}
                                {st === 'Fault' && <AlertTriangle className="w-3 h-3" />}
                                {st}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

