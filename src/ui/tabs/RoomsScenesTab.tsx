import { Duplicate } from '../Duplicate';
import {Setup} from '../DeviceSetup'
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

  // Simple form states for creating a nested group or a new room
  const [selectedRoomId, setSelectedRoomId] = useState(rooms[0]?.getId() ?? '');
  const [groupName, setGroupName] = useState('');
  const [selectedDeviceIds, setSelectedDeviceIds] = useState<string[]>([]);

  // Simple form state for creating a custom scene
  const [newSceneName, setNewSceneName] = useState('');
  const [sceneTargetId, setSceneTargetId] = useState(floors[0]?.getId() ?? '');
  const [sceneTurnOn, setSceneTurnOn] = useState(false);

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

  const handleCreateScene = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSceneName.trim() || !sceneTargetId) return;
    const targetName =
      hub.findGroupById(sceneTargetId)?.getName() ??
      hub.findDeviceById(sceneTargetId)?.getName() ??
      'Target';
    hub.createCustomScene(
      newSceneName.trim(),
      `Sets "${targetName}" to ${sceneTurnOn ? 'ON' : 'OFF'}.`,
      [{ componentId: sceneTargetId, turnOn: sceneTurnOn }]
    );
    notifyFeedback(`Created custom scene "${newSceneName.trim()}".`);
    setNewSceneName('');
  };

  const renderDeviceCard = (device: ISmartDevice) => <DeviceCard key={device.getId()} device={device} />;
  return (
    <div className="space-y-6">
      <div className="row"><h2>Rooms & scenes</h2><Setup place/></div>{/* Scenes Bar (COMMAND - MacroCommand) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-700" />
              Reusable Smart Scenes
              <span className="text-xs font-normal text-blue-700 bg-blue-500/10 border border-blue-500/30 px-2 py-0.5 rounded-full">
                Command Pattern (MacroCommand)
              </span>
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Apply multi-device actions in one click or revert the last command.
            </p>
          </div>

          <button
            disabled={!hub.canUndo()}
            onClick={() => notifyFeedback(hub.undoLastCommand())}
            className="px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 border border-slate-200 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Undo Last Action
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {scenes.map((scene) => (
            <div
              key={scene.id}
              className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="font-medium text-sm text-slate-900">{scene.sceneName}</div>
                <p className="text-xs text-slate-600 mt-1">{scene.summary}</p>
              </div>
              <div className="flex items-center gap-3">
                <Duplicate kind="scene" item={scene} />
                <button
                  onClick={() => notifyFeedback(hub.activateScene(scene.id))}
                  className="self-start px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium flex items-center gap-1.5 transition"
                >
                  <Play className="w-3.5 h-3.5" />
                  Activate Scene
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Floors -> Rooms -> Nested Groups -> Devices (COMPOSITE + PROXY) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <FolderTree className="w-4 h-4 text-emerald-700" />
            Floors, Rooms & Nested Groups
            <span className="text-xs font-normal text-emerald-700 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
              Composite + Protection Proxy
            </span>
          </h2>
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
                  <span className="text-xs uppercase tracking-wider text-slate-600">
                    Floor Composite
                  </span>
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

      {/* Simple Builders for Custom Nested Group & Custom Scene */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <form
          onSubmit={handleCreateGroup}
          className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
        >
          <h3 className="text-sm font-semibold flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-emerald-700" />
            Build Nested Device Group (Composite)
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
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
          >
            Create Nested Group
          </button>
        </form>

        <form
          onSubmit={handleCreateScene}
          className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
        >
          <h3 className="text-sm font-semibold flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-blue-700" />
            Create Quick Scene (MacroCommand)
          </h3>
          <input
            type="text"
            placeholder="Scene name (e.g., All Kitchen Off)"
            value={newSceneName}
            onChange={(e) => setNewSceneName(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={sceneTargetId}
              onChange={(e) => setSceneTargetId(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
            >
              {floors.map((f) => (
                <option key={f.getId()} value={f.getId()}>
                  Floor: {f.getName()}
                </option>
              ))}
              {rooms.map((r) => (
                <option key={r.getId()} value={r.getId()}>
                  Room: {r.getName()}
                </option>
              ))}
            </select>
            <select
              value={sceneTurnOn ? 'ON' : 'OFF'}
              onChange={(e) => setSceneTurnOn(e.target.value === 'ON')}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
            >
              <option value="OFF">Action: Turn OFF</option>
              <option value="ON">Action: Turn ON</option>
            </select>
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
          >
            Save Scene
          </button>
        </form>
      </div>
    </div>
  );
};
