import { Duplicate } from '../Duplicate';
import { Setup } from '../DeviceSetup';
import { SceneComposer } from '../SceneComposer';
import { DeviceCard } from '../Dashboard';
import React, { useState } from 'react';
import {
  FolderTree,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { DeviceGroup } from '../../domain/composite/DeviceComposite';
import type {
  ISmartDevice,
} from '../../domain/composite/IDeviceComponent';
import { useHub } from '../HubContext';

export const RoomsScenesTab: React.FC = () => {
  const { hub, notifyFeedback } = useHub();
  const floors = hub.getFloors();
  const rooms = hub.getRooms();
  const scenes = hub.getScenes();

  const [selectedRoomId, setSelectedRoomId] = useState(rooms[0]?.getId() ?? '');
  const [groupName, setGroupName] = useState('');
  const [selectedDeviceIds, setSelectedDeviceIds] = useState<string[]>([]);

  const currentRoom = hub.findGroupById(selectedRoomId) ?? rooms[0];
  const ungroupedRoomDevices = currentRoom
    ? currentRoom
        .getChildren()
        .filter((c): c is ISmartDevice => !(c instanceof DeviceGroup))
    : [];

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentRoom || !groupName.trim() || selectedDeviceIds.length === 0) return;
    hub.createNestedDeviceGroup(currentRoom.getId(), groupName.trim(), selectedDeviceIds);
    notifyFeedback(`Created nested group "${groupName.trim()}" inside ${currentRoom.getName()}.`);
    setGroupName('');
    setSelectedDeviceIds([]);
  };

  const renderDeviceCard = (device: ISmartDevice) => <DeviceCard key={device.getId()} device={device} />;
  return (
    <div className="space-y-6">
      <section className="scene-library rounded-2xl">
        <div className="row">
          <h2 className="flex items-center gap-2">
            <Sparkles size={20} className="text-emerald-700" />
            Reusable Smart Scenes
          </h2>
          <div className="flex items-center gap-4">
            <button className="link" disabled={!hub.canUndo()}
              onClick={() => notifyFeedback(hub.undoLastCommand())}>
              <RotateCcw size={15} /> Undo last action
            </button>
            <SceneComposer />
          </div>
        </div>

        <div className="scene-list">
          {scenes.map((scene) => (
            <article key={scene.id}>
              <h3>{scene.sceneName}</h3>
              <p>{scene.summary}</p>
              <div className="row">
                <Duplicate kind="scene" item={scene} />
                <button className="activate-scene"
                  onClick={() => notifyFeedback(hub.activateScene(scene.id))}>
                  <Play size={14} fill="currentColor" /> Activate scene
                </button>
              </div>
            </article>
          ))}
        </div>
        {!scenes.length && <p className="text-slate-600">Create your first scene to control several devices in one tap.</p>}
      </section>

      {/* Floors -> Rooms -> Nested Groups -> Devices (COMPOSITE + PROXY) */}
      <section className="space-y-4">
        <div className="row flex-wrap">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <FolderTree className="w-4 h-4 text-emerald-700" />
            Floors, rooms & groups
          </h2>
          <Setup place />
        </div>

        {floors.map((floor) => {
          const floorRooms = floor
            .getChildren()
            .filter((c): c is DeviceGroup => c instanceof DeviceGroup);

          return (
            <div
              key={floor.getId()}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
            >
              {/* Floor Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {floor.getName()}{' '}
                    <span className="text-xs font-normal text-slate-600">
                      ({floor.getPowerUsage()}W total)
                    </span>
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      notifyFeedback(hub.setComponentPower(floor.getId(), true))
                    }
                    className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-700 border border-emerald-500/30 text-xs font-medium"
                  >
                    Floor All ON
                  </button>
                  <button
                    onClick={() =>
                      notifyFeedback(hub.setComponentPower(floor.getId(), false))
                    }
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-medium"
                  >
                    Floor All OFF
                  </button>
                </div>
              </div>

              {/* Rooms inside Floor */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {floorRooms.map((room) => {
                  const subGroups = room
                    .getChildren()
                    .filter((c): c is DeviceGroup => c instanceof DeviceGroup);
                  const directDevices = room
                    .getChildren()
                    .filter((c): c is ISmartDevice => !(c instanceof DeviceGroup));

                  return (
                    <div
                      key={room.getId()}
                      className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-sm text-slate-900">
                            {room.getName()}
                          </div>
                          <div className="text-xs text-slate-600">
                            Room Load: {room.getPowerUsage()}W
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() =>
                              notifyFeedback(hub.setComponentPower(room.getId(), true))
                            }
                            className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-xs text-emerald-700"
                          >
                            Room ON
                          </button>
                          <button
                            onClick={() =>
                              notifyFeedback(hub.setComponentPower(room.getId(), false))
                            }
                            className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-xs text-slate-700"
                          >
                            Room OFF
                          </button>
                        </div>
                      </div>

                      {/* Nested Device Groups inside Room */}
                      {subGroups.map((grp) => (
                        <div
                          key={grp.getId()}
                          className="bg-blue-100/20 border border-blue-500/30 rounded-xl p-3 space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-blue-700">
                              Nested Group: {grp.getName()} ({grp.getPowerUsage()}W)
                            </span>
                            <div className="flex gap-1.5">
                              <button
                                onClick={() =>
                                  notifyFeedback(hub.setComponentPower(grp.getId(), true))
                                }
                                className="px-2 py-0.5 rounded bg-blue-500/20 hover:bg-blue-500/30 text-[11px] text-blue-700"
                              >
                                Group ON
                              </button>
                              <button
                                onClick={() =>
                                  notifyFeedback(
                                    hub.setComponentPower(grp.getId(), false)
                                  )
                                }
                                className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[11px] text-slate-700"
                              >
                                Group OFF
                              </button>
                            </div>
                          </div>
                          <div className="roomDevices">
                            {grp.getDevices().map(renderDeviceCard)}
                          </div>
                        </div>
                      ))}

                      {/* Direct Leaf Devices inside Room */}
                      <div className="roomDevices">
                        {directDevices.map(renderDeviceCard)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

        <form
          onSubmit={handleCreateGroup}
          className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
        >
          <h3 className="text-sm font-semibold flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-emerald-700" />
            Group devices in a room
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={currentRoom?.getId() ?? ''}
              onChange={(e) => {
                setSelectedRoomId(e.target.value);
                setSelectedDeviceIds([]);
              }}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
            >
              {rooms.map((r) => (
                <option key={r.getId()} value={r.getId()}>
                  {r.getName()}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Group name (e.g., Kitchen Appliances)"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {ungroupedRoomDevices.map((d) => (
              <label
                key={d.getId()}
                className="flex items-center gap-1.5 text-xs bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selectedDeviceIds.includes(d.getId())}
                  onChange={(e) =>
                    setSelectedDeviceIds((prev) =>
                      e.target.checked
                        ? [...prev, d.getId()]
                        : prev.filter((id) => id !== d.getId())
                    )
                  }
                />
                {d.getName()}
              </label>
            ))}
            {ungroupedRoomDevices.length === 0 && (
              <span className="text-xs text-slate-500">
                No ungrouped devices left in this room.
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={!groupName.trim() || !selectedDeviceIds.length}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
          >
            Create Nested Group
          </button>
        </form>

    </div>
  );
};
