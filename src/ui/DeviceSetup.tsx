import { PLUG_WATTS } from '../domain/DeviceLimits';
import { useState, useRef, useEffect } from 'react';
import { Plus, X, Check, ChevronLeft } from 'lucide-react';
import { useHub } from './HubContext';
import { products, type Brand, type Product } from '../domain/Catalog';

export function BrandMark({ brand }: { brand: Brand }) {
  return (
    <span className="mark">
      {brand.logo ? (
        <img alt="" src={brand.logo} />
      ) : (
        <b>{brand.name.slice(0, 2).toUpperCase()}</b>
      )}
      {brand.name}
    </span>
  );
}

type Editor = 'brand' | 'device type' | 'room' | 'floor';
export function Setup({
  place = false,
  roomId,
  onAdded,
}: {
  place?: boolean;
  roomId?: string;
  onAdded?: (room: string) => void;
}) {
  const [show, setShow] = useState(false);
  return (
    <>
      <button className="primary" onClick={() => setShow(true)}>
        <Plus size={17} />
        {place ? 'Add place' : 'Add device'}
      </button>
      {show && (
        <SetupDialog
          place={place}
          roomId={roomId}
          close={() => setShow(false)}
          onAdded={onAdded}
        />
      )}
    </>
  );
}

function SetupDialog({
  place,
  roomId,
  close,
  onAdded,
}: {
  place: boolean;
  roomId?: string;
  close: () => void;
  onAdded?: (room: string) => void;
}) {
  const { hub, notifyFeedback } = useHub();
  const dialog = useRef<HTMLDialogElement>(null);
  const [editor, edit] = useState<Editor | null>(place ? 'room' : null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [image, setImage] = useState('');
  const [loading, setLoading] = useState(false);
  const [base, setBase] = useState(products[0]);
  const [type, setType] = useState(hub.getDeviceTypes()[0]);
  const [brand, setBrand] = useState(hub.getBrands()[0]);
  const [room, setRoom] = useState(roomId || hub.getRooms()[0]?.getId() || '');
  const [floor, setFloor] = useState(hub.getFloors()[0].getId());
  const [name, setName] = useState('');
  const [watts, setWatts] = useState('150');
  const [roomDraft, setRoomDraft] = useState('');
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    dialog.current?.scrollTo(0, 0);
  }, [editor]);
  function choose(p: Product) {
    setType(p);
    setWatts(String(p.watts ?? 200));
  }
  function change(next: Editor | null) {
    if (next === 'floor') setRoomDraft(draft);
    setDraft(editor === 'floor' ? roomDraft : '');
    setError('');
    setImage('');
    edit(next);
  }
  function back() {
    if (editor === 'floor') change('room');
    else if (place || !editor) close();
    else change(null);
  }
  async function read(file?: File) {
    setImage('');
    setError('');
    if (!file) return;
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 3000000
    ) {
      setError('Choose a JPG, PNG or WebP up to 3 MB.');
      return;
    }
    setLoading(true);
    try {
      const reader = new FileReader();
      const data = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const test = new Image();
      test.src = data;
      await test.decode();
      setImage(data);
    } catch {
      setError('This image could not be opened. Choose a different file.');
    } finally {
      setLoading(false);
    }
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!editor) {
      const device = hub.registerDevice({
        brand: brand.name,
        category: type.category,
        product: type,
        name: name.trim() || type.name,
        roomId: room,
        loadWatts: Number(watts),
        sensorKind: type.sensorKind,
      });
      onAdded?.(room);
      notifyFeedback(
        device.getName() +
          ' added to ' +
          hub.findGroupById(room)?.getName() +
          '.',
      );
      close();
      return;
    }
    const label = draft.trim();
    if (!label) return setError('Enter a name.');
    const duplicate = () =>
      setError('That name is already in use. Choose another name.');
    if (editor === 'brand') {
      const b = hub.addBrand(label, image);
      if (!b) return duplicate();
      setBrand(b);
    } else if (editor === 'device type') {
      const p = hub.addDeviceType(label, base, image);
      if (!p) return duplicate();
      choose(p);
    } else if (editor === 'floor') {
      const f = hub.createFloor(label);
      if (!f) return duplicate();
      setFloor(f.getId());
      change('room');
      return;
    } else {
      const r = hub.createRoom(floor, label);
      if (!r) return duplicate();
      setRoom(r.getId());
      if (place) {
        notifyFeedback(label + ' added.');
        close();
        return;
      }
    }
    change(null);
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="setupTitle"
      onCancel={(e) => {
        e.preventDefault();
        back();
      }}
      className="setup"
      data-editor={editor}
    >
      <form onSubmit={submit}>
        <div className="row dialogTitle">
          <h2 id="setupTitle">Add {editor || 'device'}</h2>
          <button type="button" aria-label="Close" onClick={close}>
            <X size={20} />
          </button>
        </div>
        {editor ? (
          <div className="fields" key={editor}>
            <label>
              {editor[0].toUpperCase() + editor.slice(1)} name
              <input
                autoFocus
                required
                maxLength={45}
                value={draft}
                onChange={(e) => {
                  setError('');
                  setDraft(e.target.value);
                }}
                placeholder={
                  {
                    room: 'Office',
                    floor: 'Upstairs',
                    brand: 'Brand name',
                    'device type': 'Desk fan',
                  }[editor]
                }
              />
            </label>
            {editor === 'room' && (
              <label>
                Floor
                <div className="row">
                  <select
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                  >
                    {hub.getFloors().map((f) => (
                      <option key={f.getId()} value={f.getId()}>
                        {f.getName()}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="link"
                    onClick={() => change('floor')}
                  >
                    + Add floor
                  </button>
                </div>
              </label>
            )}
            {editor === 'device type' && (
              <label>
                Controls and default photo
                <select
                  value={base.name}
                  onChange={(e) =>
                    setBase(products.find((p) => p.name === e.target.value)!)
                  }
                >
                  {products.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name} ·{' '}
                      {p.category === 'Light'
                        ? 'Brightness'
                        : p.category === 'Thermostat'
                          ? 'Temperature'
                          : p.category === 'Sensor'
                            ? p.sensorKind + ' reading'
                            : p.keepPowered
                              ? 'Keep on while away'
                              : 'On / off'}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {(editor === 'brand' || editor === 'device type') && (
              <>
                <label>
                  {editor === 'brand' ? 'Brand logo' : 'Device photo'}{' '}
                  (optional)
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => read(e.target.files?.[0])}
                  />
                </label>
                <div className="preview">
                  {editor === 'brand' ? (
                    <BrandMark
                      brand={{ name: draft || 'Brand', logo: image }}
                    />
                  ) : (
                    <img src={image || base.photo} alt="Device preview" />
                  )}
                </div>
              </>
            )}
            {error && <p role="alert">{error}</p>}
          </div>
        ) : (
          <>
            <fieldset>
              <legend>Device type</legend>
              <div className="choices">
                {hub.getDeviceTypes().map((p) => (
                  <button
                    type="button"
                    key={p.name}
                    aria-pressed={type === p}
                    onClick={() => choose(p)}
                  >
                    <img src={p.photo} alt="" />
                    {p.name}
                    {type === p && <Check size={16} />}
                  </button>
                ))}
                <button
                  type="button"
                  className="new"
                  onClick={() => change('device type')}
                >
                  <Plus size={22} />
                  Add device type
                </button>
              </div>
            </fieldset>
            <fieldset>
              <legend>Brand</legend>
              <div className="choices brands">
                {hub.getBrands().map((b) => (
                  <button
                    type="button"
                    key={b.name}
                    aria-pressed={brand === b}
                    onClick={() => setBrand(b)}
                  >
                    <BrandMark brand={b} />
                  </button>
                ))}
                <button
                  type="button"
                  className="new"
                  onClick={() => change('brand')}
                >
                  <Plus size={17} />
                  Add brand
                </button>
              </div>
            </fieldset>
            <div className="fields details">
              <label>
                Device name
                <input
                  placeholder={type.name}
                  maxLength={55}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label>
                Room
                <div className="row">
                  <select
                    aria-label="Device room"
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    required
                  >
                    {hub.getRooms().map((r) => (
                      <option key={r.getId()} value={r.getId()}>
                        {r.getName()}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="link"
                    onClick={() => change('room')}
                  >
                    + Add room
                  </button>
                </div>
              </label>
              {type.category === 'Plug' && (
                <label>
                  Power (W)
                  <input
                    type="number"
                    min={PLUG_WATTS.min}
                    max={PLUG_WATTS.max}
                    required
                    value={watts}
                    onChange={(e) => setWatts(e.target.value)}
                  />
                </label>
              )}
            </div>
          </>
        )}
        <div className="row actions">
          <button type="button" onClick={back}>
            {editor && (!place || editor === 'floor') ? (
              <>
                <ChevronLeft size={16} />
                Back
              </>
            ) : (
              'Cancel'
            )}
          </button>
          <button className="primary" disabled={loading} type="submit">
            <Check size={16} />
            {editor ? 'Save ' + editor : 'Add device'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
