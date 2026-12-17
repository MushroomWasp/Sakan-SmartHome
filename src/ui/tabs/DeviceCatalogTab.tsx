import { Duplicate } from '../Duplicate';
import { DevicePhoto } from '../Dashboard';
import { Setup, BrandMark } from '../DeviceSetup';
import { productFor } from '../../domain/Catalog';
import { Wifi, WifiOff, AlertTriangle } from 'lucide-react';
import type { DeviceStatusName } from '../../domain/states/DeviceState';
import { useHub } from '../HubContext';

export function DeviceCatalogTab() {
  const { hub, notifyFeedback } = useHub();
  const devices = hub.getAllDevices();
  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="row mb-4">
          <div>
            <h2>Device catalog</h2>
            <p className="text-xs text-slate-600">
              Select a connection state to simulate an outage or a fault.
            </p>
          </div>
          <Setup />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600">
                <th className="py-2.5 pr-3">Device</th>
                <th className="py-2.5 px-3">Brand</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Room</th>
                <th className="py-2.5 px-3">Current Setting</th>
                <th className="py-2.5 px-3">Connection</th>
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
                      <div className="flex items-center gap-3">
                        <DevicePhoto device={dev} />
                        <div>
                          {dev.getName()}
                          <Duplicate kind="device" item={dev} />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      <BrandMark
                        brand={
                          hub.getBrands().find((b) => b.name === dev.brand) ?? {
                            name: dev.brand,
                          }
                        }
                      />
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      {productFor(dev).name}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{roomName}</td>
                    <td className="py-3 px-3 text-slate-700">
                      {dev.getSummary()} ({dev.getPowerUsage()}W)
                    </td>
                    <td className="py-3 px-3">
                      <div className="inline-flex rounded-lg bg-slate-50 p-0.5 border border-slate-200 gap-1">
                        {(
                          ['Online', 'Offline', 'Fault'] as DeviceStatusName[]
                        ).map((st) => {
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
                                  hub.setDeviceConnectionState(dev.getId(), st),
                                )
                              }
                              className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 transition ${
                                active
                                  ? activeStyle
                                  : 'text-slate-600 hover:text-slate-800'
                              }`}
                            >
                              {st === 'Online' && <Wifi className="w-3 h-3" />}
                              {st === 'Offline' && (
                                <WifiOff className="w-3 h-3" />
                              )}
                              {st === 'Fault' && (
                                <AlertTriangle className="w-3 h-3" />
                              )}
                              {st}
                            </button>
                          );
                        })}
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
}
