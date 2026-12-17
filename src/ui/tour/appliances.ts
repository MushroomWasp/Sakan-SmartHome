import * as T from 'three';
import { paint, studio } from './studio';

export type Spot = 'fridge' | 'tv' | 'ac' | 'lamp';
export type Readings = Partial<Record<Spot, { on: boolean; level?: number }>>;

export function appliances(root: T.Group, kit: ReturnType<typeof studio>) {
  const { group, box, cylinder, oval } = kit;
  const dark = '#1a222b',
    gold = '#c98947',
    porcelain = '#fffdf5';
  const steel = new T.MeshStandardMaterial({
    map: paint(256, 512, (ctx) => {
      const finish = ctx.createLinearGradient(0, 0, 256, 35);
      ['#7b858d', '#d1d4d2', '#a6abab', '#899098', '#c5cacc'].forEach((v, i) =>
        finish.addColorStop(i / 4, v),
      );
      ctx.fillStyle = finish;
      ctx.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 512; i += 2) {
        ctx.fillStyle =
          'rgba(20,30,50,' + (0.035 + 0.02 * Math.sin(i * 5)) + ')';
        ctx.fillRect(0, i, 256, 1);
      }
    }),
    roughness: 0.34,
    metalness: 0.2,
  });
  const fridge = group(root, -3.87, 0, -2.83);
  box(fridge, dark, [0, 0.09, 0], [1.58, 0.18, 1.05], 0.05);
  box(fridge, steel, [0, 1.53, -0.14], [1.7, 2.82, 0.86], 0.07);
  box(fridge, steel, [0, 0.53, 0.48], [1.7, 0.82, 0.38], 0.045);
  box(fridge, dark, [0, 0.8, 0.676], [1.36, 0.074, 0.04], 0.02);
  const lining = new T.MeshBasicMaterial({ color: '#dcfbff' });
  box(fridge, lining, [0, 1.94, 0.31], [1.56, 1.91, 0.05]);
  for (const x of [-0.81, 0.81])
    box(fridge, steel, [x, 1.95, 0.43], [0.08, 1.98, 0.33], 0.02);
  for (const y of [0.99, 1.56, 2.19, 2.9])
    box(fridge, '#cae8ef', [0, y, 0.46], [1.55, 0.053, 0.33], 0.012);
  for (let i = 0; i < 5; i++) {
    const x = -0.59 + i * 0.29;
    cylinder(fridge, i < 2 ? '#f8ad34' : '#faf6e2', [x, 1.22, 0.48], 0.1, 0.39);
    cylinder(
      fridge,
      i < 2 ? '#ff7341' : '#42aab6',
      [x, 1.44, 0.48],
      0.07,
      0.055,
    );
    oval(
      fridge,
      i % 2 ? '#94bd41' : '#ee6131',
      [x, 1.73, 0.48],
      [0.138, 0.14, 0.138],
    );
    cylinder(
      fridge,
      i < 3 ? '#4d9484' : '#e18745',
      [x, 2.41, 0.48],
      0.098,
      0.37,
    );
    cylinder(fridge, porcelain, [x, 2.62, 0.48], 0.105, 0.055);
  }
  const door = group(fridge, -0.84, 1.95, 0.63);
  box(door, steel, [0.84, 0, 0.08], [1.7, 1.97, 0.2], 0.05);
  box(door, dark, [1.25, 0.48, 0.185], [0.36, 0.41, 0.025], 0.025);
  box(door, '#455460', [1.25, 0.39, 0.2], [0.22, 0.018, 0.01]);
  const indicator = new T.MeshBasicMaterial();
  for (const x of [1.18, 1.25, 1.32])
    box(door, indicator, [x, 0.5, 0.2], [0.038, 0.088, 0.01]);
  box(door, dark, [1.53, -0.34, 0.25], [0.055, 0.94, 0.1], 0.02);
  box(door, '#9ca6a9', [1.53, -0.34, 0.31], [0.054, 0.93, 0.03], 0.01);

  box(door, '#dce0df', [0.84, 0, -0.021], [1.56, 1.87, 0.045], 0.02);
  for (const y of [-0.78, -0.17, 0.44]) {
    box(door, '#98aebd', [0.84, y, -0.091], [1.43, 0.127, 0.142], 0.017);
  }
  const tv = group(root, 2, 2.01, -3.02);
  box(tv, dark, [0, 0, 0], [3.17, 1.8, 0.14], 0.05);
  const screen = new T.MeshBasicMaterial({
    map: paint(512, 256, (ctx) => {
      const glass = ctx.createLinearGradient(0, 0, 512, 238);
      ['#101527', '#334052', '#1e2537', '#111427', '#384051'].forEach((c, i) =>
        glass.addColorStop(i / 4, c),
      );
      ctx.fillStyle = glass;
      ctx.fillRect(0, 0, 512, 256);
    }),
  });
  box(tv, screen, [0, 0, 0.073], [3.095, 1.726, 0.009]);
  // Layered neon light trails on the screen. Only pan the texture in close-up.
  const wallpaper = paint(1536, 768, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 10, 500, 768);
    gradient.addColorStop(0, '#141342');
    gradient.addColorStop(0.55, '#33209b');
    gradient.addColorStop(1, '#130a41');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1536, 768);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 150; i++) {
      ctx.beginPath();
      ctx.moveTo(-5, 100 + i * 2);
      ctx.bezierCurveTo(
        660,
        900 + i * 1.7,
        680,
        30 + i * 3,
        1546,
        240 - i * 1.25,
      );
      const stripe = ctx.createLinearGradient(0, 0, 1536, 0);
      stripe.addColorStop(0, '#ff3350');
      stripe.addColorStop(0.45, '#ee2e9a');
      stripe.addColorStop(0.78, '#4444ff');
      stripe.addColorStop(1, '#29f6ff');
      ctx.strokeStyle = stripe;
      ctx.globalAlpha = 0.25 + 0.58 * Math.sin((i / 149) * Math.PI);
      ctx.lineWidth = i % 6 === 0 ? 4 : 1.6;
      ctx.stroke();
    }
  });
  wallpaper.repeat.set(0.84, 0.84);
  const film = new T.MeshBasicMaterial({ map: wallpaper, transparent: true });
  box(tv, film, [0, 0, 0.082], [3.095, 1.726, 0.006]);
  box(
    tv,
    new T.MeshBasicMaterial({ color: '#ff8d70' }),
    [1.4, -0.88, 0.074],
    [0.045, 0.014, 0.01],
  );
  const spill = new T.PointLight(0x8062ff, 0, 5);
  spill.position.z = 0.52;
  tv.add(spill);

  const ac = group(root, -4.82, 3.02, 0.91);
  ac.rotation.y = Math.PI / 2;
  box(ac, porcelain, [0, 0, 0], [2.6, 0.8, 0.59], 0.11);
  box(ac, dark, [0, -0.25, 0.291], [2.32, 0.205, 0.024], 0.018);
  box(ac, '#d4d9d9', [0, -0.275, 0.33], [2.3, 0.055, 0.23], 0.02).rotation.x =
    0.28;
  box(ac, '#849396', [0, 0.046, 0.3], [0.19, 0.036, 0.007]);
  const digits = new T.MeshBasicMaterial({ transparent: true });
  box(ac, digits, [0.93, 0.1, 0.3], [0.36, 0.22, 0.01]);
  let lastTemp: number | undefined;
  const breeze = new T.Group();
  breeze.userData.dynamic = true;
  ac.add(breeze);
  const flow = new T.MeshBasicMaterial({
    color: 0x90efff,
    transparent: true,
    depthWrite: false,
    opacity: 0.47,
  });
  for (let i = 0; i < 24; i++) {
    const trail = oval(
      breeze,
      flow,
      [((i % 8) - 3.5) * 0.25, 0, 0],
      [0.012, 0.012, 0.13],
    );
    trail.castShadow = false;
    trail.rotation.x = 0.47;
  }
  const lamp = group(root, 4.17, 0.81, -2.51);
  cylinder(lamp, gold, [0, 0.046, 0], 0.28, 0.092, 0.31);
  cylinder(lamp, gold, [0, 0.455, 0], 0.035, 0.78);
  oval(lamp, '#228577', [0, 0.32, 0], [0.22, 0.28, 0.22]);
  const linen = new T.MeshStandardMaterial({
    color: 0xffe3ac,
    emissive: 0xffb93e,
  });
  cylinder(lamp, linen, [0, 0.98, 0], 0.32, 0.54, 0.52);
  cylinder(lamp, gold, [0, 1.25, 0], 0.325, 0.024);
  cylinder(lamp, gold, [0, 0.71, 0], 0.523, 0.025);
  const bulb = new T.PointLight(0xffa443, 0, 3.8);
  bulb.position.set(0, 0.66, 0);
  lamp.add(bulb);
  const parts = { fridge, tv, ac, lamp };
  const angles = new Map(
    Object.values(parts).map((part) => [part, part.rotation.y]),
  );

  function animate(
    data: Readings,
    focus: Spot | null,
    seconds: number,
    delta: number,
    kick: number,
  ) {
    const ease = 1 - Math.exp(-delta * 6);
    door.rotation.y +=
      ((focus === 'fridge' ? -1.36 : 0) - door.rotation.y) * ease;
    indicator.color.set(data.fridge?.on ? '#63ffed' : '#475161');
    lining.color.set(data.fridge?.on ? '#dcfbff' : '#697481');
    film.opacity += (Number(!!data.tv?.on) - film.opacity) * ease;
    spill.intensity = film.opacity * 4;
    wallpaper.offset.set(
      0.08 + 0.08 * Math.cos(seconds * 0.61),
      0.08 + 0.08 * Math.sin(seconds * 0.77),
    );
    const level = data.lamp?.on ? (data.lamp.level ?? 100) / 100 : 0;
    linen.emissiveIntensity += (level * 1.65 - linen.emissiveIntensity) * ease;
    bulb.intensity = linen.emissiveIntensity * 3.8;
    digits.visible = !!data.ac?.on;
    breeze.visible = digits.visible && (!focus || focus === 'ac');
    if (data.ac?.level !== lastTemp) {
      lastTemp = data.ac?.level;
      digits.map?.dispose();
      digits.map = paint(128, 80, (ctx) => {
        ctx.font = 'bold 72px monospace';
        ctx.fillStyle = '#278e99';
        ctx.fillText(lastTemp + '°', 1, 65);
      });
      digits.needsUpdate = true;
    }
    if (breeze.visible)
      breeze.children.forEach((p, i) => {
        const t = (seconds * 0.55 + i * 0.371) % 1;
        p.position.z = 0.39 + t * 1.95;
        p.position.y = -0.25 - t * t * 0.89;
        p.rotation.x = t * 0.8;
        p.scale.z = 0.19 * Math.sin(t * Math.PI);
      });
    for (const [part, angle] of angles) {
      part.rotation.y = angle + (focus && parts[focus] === part ? kick : 0);
    }
  }
  film.opacity = linen.emissiveIntensity = 0;
  return { parts, animate };
}
