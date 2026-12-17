import { useEffect, useRef, useState } from 'react';
import { Copy, X } from 'lucide-react';
import type { AutomationRule } from '../domain/builder/AutomationRuleBuilder';
import type { SceneMacroCommand } from '../domain/commands/Commands';
import type { ISmartDevice } from '../domain/composite/IDeviceComponent';
import { useHub } from './HubContext';

type Source =
  | { kind: 'device'; item: ISmartDevice }
  | { kind: 'scene'; item: SceneMacroCommand }
  | { kind: 'rule'; item: AutomationRule };

export function Duplicate(source: Source) {
  const [open, setOpen] = useState(false);
  const label =
    source.kind === 'device'
      ? source.item.getName()
      : source.kind === 'scene'
        ? source.item.sceneName
        : source.item.name;

  return (
    <>
      <button
        type="button"
        className="link duplicate"
        aria-label={'Duplicate ' + label}
        onClick={() => setOpen(true)}
      >
        <Copy size={15} /> Duplicate
      </button>
      {open && (
        <CopyDialog
          source={source}
          label={label}
          close={() => setOpen(false)}
        />
      )}
    </>
  );
}

function CopyDialog({
  source,
  label,
  close,
}: {
  source: Source;
  label: string;
  close: () => void;
}) {
  const { hub, notifyFeedback } = useHub();
  const dialog = useRef<HTMLDialogElement>(null);
  const rule = source.kind === 'rule' ? source.item : null;
  const actions =
    source.kind === 'scene' ? source.item.getActionDescriptions() : [];
  const [selected, setSelected] = useState(() => actions.map(() => true));
  const [error, setError] = useState('');
  const [name, setName] = useState(() => {
    const names = new Set(
      source.kind === 'device'
        ? hub.getAllDevices().map((d) => d.getName())
        : source.kind === 'scene'
          ? hub.getScenes().map((s) => s.sceneName)
          : hub.getAutomationRules().map((r) => r.name),
    );
    const base = label + ' (copy)';
    let suggestion = base;
    for (let i = 2; names.has(suggestion); i++) suggestion = base + ' ' + i;
    return suggestion;
  });

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    element.querySelector('input')?.select();
    return () => element.close();
  }, []);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const title = name.trim();
    try {
      switch (source.kind) {
        case 'device':
          hub.duplicateDevice(
            source.item.getId(),
            title,
            String(values.get('room')),
          );
          break;
        case 'scene':
          hub.duplicateScene(source.item.id, title, selected);
          break;
        case 'rule':
          hub.duplicateAutomationRule(source.item.id, title, {
            threshold: values.has('threshold')
              ? Number(values.get('threshold'))
              : undefined,
            scheduleTime: values.has('time')
              ? String(values.get('time'))
              : undefined,
          });
      }
      notifyFeedback(
        'Created “' + title + '”.' + (rule ? ' Enable it when ready.' : ''),
      );
      close();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Could not create the copy.',
      );
    }
  }

  return (
    <dialog
      className="setup"
      data-editor="duplicate"
      ref={dialog}
      aria-label={'Duplicate ' + source.kind}
      onCancel={close}
    >
      <form onSubmit={submit}>
        <div className="row dialogTitle">
          <h2>Duplicate {source.kind}</h2>
          <button type="button" aria-label="Close" onClick={close}>
            <X size={19} />
          </button>
        </div>
        <div className="fields">
          <label>
            Copy name
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          {source.kind === 'device' && (
            <>
              <label>
                Room
                <select name="room" defaultValue={source.item.roomId} required>
                  {hub.getRooms().map((room) => (
                    <option key={room.getId()} value={room.getId()}>
                      {room.getName()}
                    </option>
                  ))}
                </select>
              </label>
              <p>
                The new device starts online with its own copy of the settings.
              </p>
            </>
          )}
          {source.kind === 'scene' && (
            <fieldset>
              <legend>Actions to include</legend>
              {actions.map((action, index) => (
                <label className="copy-action" key={index}>
                  <input
                    type="checkbox"
                    checked={selected[index]}
                    onChange={() =>
                      setSelected((items) =>
                        items.map((value, i) => (i === index ? !value : value)),
                      )
                    }
                  />
                  {action}
                </label>
              ))}
            </fieldset>
          )}
          {rule?.sensorCondition && (
            <label>
              {rule.sensorCondition.sensorName} {rule.sensorCondition.operator}
              <input
                type="number"
                step="any"
                name="threshold"
                required
                defaultValue={rule.sensorCondition.threshold}
              />
            </label>
          )}
          {rule?.scheduleTime && (
            <label>
              Daily at
              <input
                name="time"
                type="time"
                required
                defaultValue={rule.scheduleTime}
              />
            </label>
          )}
          {rule && <p>{rule.actionSummary}. The copy starts disabled.</p>}
          {error && <p role="alert">{error}</p>}
        </div>
        <div className="row actions">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button
            className="primary"
            disabled={
              !name.trim() ||
              (source.kind === 'scene' && !selected.some(Boolean))
            }
          >
            <Copy size={16} /> Create copy
          </button>
        </div>
      </form>
    </dialog>
  );
}
