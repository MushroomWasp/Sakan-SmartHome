import { useEffect, useRef, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { AC, BRIGHTNESS } from '../domain/DeviceLimits';
import { DeviceGroup } from '../domain/composite/DeviceComposite';
import type { SceneAction } from '../domain/SmartHomeFacade';
import type {
  ILightDevice,
  IThermostatDevice,
} from '../domain/composite/IDeviceComponent';
import { useHub } from './HubContext';

interface ActionRow {
  key: number;
  componentId: string;
  operation: 'on' | 'off' | 'brightness' | 'temperature';
  value: string;
}

function blankRow(key: number): ActionRow {
  return { key, componentId: '', operation: 'on', value: '' };
}

function toAction({ componentId, operation, value }: ActionRow): SceneAction {
  if (operation === 'temperature')
    return { componentId, celsius: Number(value) };
  if (operation === 'brightness')
    return { componentId, brightness: Number(value) };
  return { componentId, turnOn: operation === 'on' };
}

export function SceneComposer() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="primary" onClick={() => setOpen(true)}>
        <Plus size={17} /> Create scene
      </button>
      {open && <SceneDialog close={() => setOpen(false)} />}
    </>
  );
}

function SceneDialog({ close }: { close: () => void }) {
  const { hub, notifyFeedback } = useHub();
  const dialog = useRef<HTMLDialogElement>(null);
  const nextKey = useRef(1);
  const [name, setName] = useState('');
  const [rows, setRows] = useState([blankRow(0)]);
  const [error, setError] = useState('');
  const rooms = hub.getRooms();
  const floors = hub.getFloors().filter((floor) => floor.getDevices().length);
  const devices = hub.getAllDevices();

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  function update(key: number, changes: Partial<ActionRow>) {
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...changes } : row)),
    );
    setError('');
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    try {
      const scene = hub.createCustomScene(name, '', rows.map(toAction));
      notifyFeedback(
        'Saved “' + scene.sceneName + '” in Rooms and Quick scenes.',
      );
      close();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not save the scene.',
      );
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="scene-heading"
      className="setup scene-dialog"
      onCancel={close}
    >
      <form onSubmit={submit}>
        <div className="row dialogTitle">
          <h2 id="scene-heading">Create scene</h2>
          <button type="button" aria-label="Close" onClick={close}>
            <X size={19} />
          </button>
        </div>
        <div className="fields">
          <label>
            Scene name
            <input
              autoFocus
              required
              maxLength={50}
              placeholder="e.g. Reading time"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError('');
              }}
            />
          </label>
          <div>
            <h3 className="font-bold">Actions</h3>
            <p className="text-xs text-slate-600">
              Actions run from top to bottom when you activate the scene.
            </p>
          </div>
          {rows.map((row, index) => {
            const device = devices.find(
              (item) => item.getId() === row.componentId,
            );
            const temperature = row.operation === 'temperature';
            const range = temperature ? AC : BRIGHTNESS;
            return (
              <fieldset className="scene-row" key={row.key}>
                <legend className="sr-only">Action {index + 1}</legend>
                <label>
                  Target
                  <select
                    required
                    value={row.componentId}
                    onChange={(event) =>
                      update(row.key, {
                        componentId: event.target.value,
                        operation: 'on',
                        value: '',
                      })
                    }
                  >
                    <option value="" disabled>
                      Choose a target
                    </option>
                    <optgroup label="Floors">
                      {floors.map((floor) => (
                        <option key={floor.getId()} value={floor.getId()}>
                          {floor.getName()}
                        </option>
                      ))}
                    </optgroup>
                    {rooms
                      .filter((room) => room.getDevices().length)
                      .map((room) => (
                        <optgroup key={room.getId()} label={room.getName()}>
                          <option value={room.getId()}>
                            Entire {room.getName()}
                          </option>
                          {room.getChildren().map(
                            (child) =>
                              child instanceof DeviceGroup &&
                              child.getDevices().length > 0 && (
                                <option
                                  key={child.getId()}
                                  value={child.getId()}
                                >
                                  Group · {child.getName()}
                                </option>
                              ),
                          )}
                          {room.getDevices().map((item) => (
                            <option key={item.getId()} value={item.getId()}>
                              {item.getName()}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                  </select>
                </label>
                <label>
                  Action
                  <select
                    value={row.operation}
                    disabled={!row.componentId}
                    onChange={(event) => {
                      const operation = event.target
                        .value as ActionRow['operation'];
                      let value = '';
                      if (operation === 'temperature')
                        value = String(
                          (device as IThermostatDevice).getTemperatureCelsius(),
                        );
                      if (operation === 'brightness')
                        value = String(
                          (device as ILightDevice).getBrightness(),
                        );
                      update(row.key, { operation, value });
                    }}
                  >
                    <option value="on">Turn on</option>
                    <option value="off">Turn off</option>
                    {device?.category === 'Light' && (
                      <option value="brightness">On + brightness</option>
                    )}
                    {device?.category === 'Thermostat' && (
                      <option value="temperature">On + temperature</option>
                    )}
                  </select>
                </label>
                <button
                  type="button"
                  aria-label={'Remove action ' + (index + 1)}
                  disabled={rows.length === 1}
                  onClick={() => {
                    setRows(rows.filter((item) => item.key !== row.key));
                    setError('');
                  }}
                >
                  <Trash2 size={16} />
                </button>
                {(temperature || row.operation === 'brightness') && (
                  <label className="scene-value">
                    {temperature ? 'Temperature' : 'Brightness'} ({range.min}–
                    {range.max}
                    {temperature ? '°C' : '%'})
                    <input
                      type="number"
                      required
                      min={range.min}
                      max={range.max}
                      step={1}
                      value={row.value}
                      onChange={(event) =>
                        update(row.key, { value: event.target.value })
                      }
                    />
                  </label>
                )}
              </fieldset>
            );
          })}
          <button
            type="button"
            className="link"
            onClick={() => setRows([...rows, blankRow(nextKey.current++)])}
          >
            <Plus size={16} /> Add action
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
        <div className="row actions">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button
            className="primary"
            type="submit"
            disabled={!name.trim() || rows.some((row) => !row.componentId)}
          >
            <Check size={16} /> Save scene
          </button>
        </div>
      </form>
    </dialog>
  );
}
