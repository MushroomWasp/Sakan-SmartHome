import * as T from 'three';
import { appliances } from './appliances';
import { paint, panorama, studio } from './studio';

export function interior(scene: T.Scene) {
  const kit = studio();
  const { group, box, oval, cylinder, shadow, batch } = kit;
  const room = group(scene, 0, 0, 0);
  const cream = '#faf1dd',
    oak = '#b57445',
    honey = '#e0a669',
    walnut = '#754333',
    ink = '#192731',
    brass = '#d79646',
    pine = '#166962',
    velvet = '#f38b4b';
  const glow = new T.MeshBasicMaterial({ color: '#ffe7a9' });
  const floor = new T.MeshStandardMaterial({
    map: paint(1536, 1024, (ctx) => {
      ctx.fillStyle = '#9c7357';
      ctx.fillRect(0, 0, 1536, 1024);
      for (let i = 0; i < 20; i++) {
        for (let x = -((i * 193) % 510); x < 1536; x += 510) {
          ctx.fillStyle = ['#eac69e', '#deb28a', '#e6bf96', '#ebc69d'][
            (x + 1530 + i * 41) % 4
          ];
          ctx.fillRect(x, i * 51.2, 508, 50);
          ctx.fillStyle = '#ad65351c';
          for (let k = 0; k < 34; k++)
            ctx.fillRect(
              x + 122 + 110 * Math.sin(k * 7),
              i * 51.2 + 1 + k * 1.4,
              255,
              1,
            );
        }
      }
    }),
  });
  box(room, ink, [0, -0.38, 0], [10.35, 0.51, 6.84], 0.15);
  box(room, glow, [0, -0.22, 0], [10.39, 0.042, 6.88], 0.02);
  box(room, cream, [0, -0.11, 0], [10.47, 0.212, 6.98], 0.057);
  box(room, floor, [0, -0.013, 0], [10.08, 0.026, 6.64]);
  box(room, cream, [0, 1.92, -3.44], [10.45, 3.86, 0.255], 0.055);
  box(room, cream, [-5.104, 1.92, 0], [0.25, 3.86, 6.94], 0.055);
  box(room, pine, [2.39, 1.87, -3.3], [5.25, 3.75, 0.048]);
  box(room, oak, [0.085, 1.88, -3.24], [1.29, 3.76, 0.14]);
  for (let i = 0; i < 12; i++)
    box(
      room,
      honey,
      [-0.51 + i * 0.11, 1.89, -3.14],
      [0.062, 3.78, 0.097],
      0.012,
    );
  for (let i = 0; i < 9; i++)
    box(room, oak, [3.95 + i * 0.12, 1.89, -3.16], [0.068, 3.78, 0.14], 0.012);
  box(room, glow, [0.813, 1.88, -3.197], [0.038, 3.75, 0.045]);
  box(room, cream, [5.074, 1.9, -3.19], [0.29, 3.82, 0.43], 0.032);
  // A floating media console, books and a sound bar.
  shadow(room, [2.22, 0.01, -2.52], 6.43, 2.1);
  box(room, walnut, [2.24, 0.504, -2.673], [4.98, 0.55, 0.97], 0.06);
  box(room, honey, [2.24, 0.776, -2.665], [5.06, 0.066, 0.99], 0.027);
  for (let i = 0; i < 5; i++) {
    box(room, oak, [0.27 + i * 0.988, 0.494, -2.18], [0.97, 0.45, 0.06], 0.02);
    box(room, brass, [0.27 + i * 0.988, 0.64, -2.14], [0.27, 0.026, 0.04]);
  }
  box(room, ink, [2, 0.87, -2.51], [1.95, 0.123, 0.27], 0.05);
  function books(x: number, y: number, z: number) {
    [velvet, cream, pine].forEach((c, i) => {
      box(
        room,
        c,
        [x, y + 0.044 + i * 0.084, z],
        [0.53, 0.08, 0.34],
        0.01,
      ).rotation.y = i * 0.16 - 0.17;
    });
  }
  books(0.42, 0.815, -2.49);

  // Kitchen, tiled backsplash and a brass faucet.
  box(room, pine, [-1.82, 0.6, -2.77], [2.27, 1.19, 1.05], 0.025);
  for (let i = 0; i < 3; i++) {
    const x = -2.56 + i * 0.75;
    box(room, '#2b8378', [x, 0.635, -2.22], [0.73, 1.05, 0.065], 0.015);
    box(room, brass, [x, 1.03, -2.17], [0.34, 0.032, 0.055]);
    box(room, oak, [x, 2.98, -2.94], [0.73, 1.22, 0.68], 0.022);
    box(room, glow, [x, 2.35, -2.95], [0.71, 0.03, 0.56]);
    for (let j = 0; j < 3; j++)
      box(room, '#e3ccb1', [x, 1.46 + j * 0.35, -3.29], [0.736, 0.34, 0.05]);
  }
  box(room, cream, [-1.82, 1.23, -2.75], [2.36, 0.138, 1.22], 0.033);
  box(room, ink, [-1.96, 1.3, -2.72], [1.05, 0.022, 0.66], 0.06);
  cylinder(room, brass, [-1.95, 1.57, -3.133], 0.045, 0.57);
  cylinder(room, brass, [-1.95, 1.85, -2.94], 0.045, 0.43).rotation.x =
    Math.PI / 2;
  cylinder(room, brass, [-1.95, 1.79, -2.74], 0.045, 0.18);
  const underCabinet = new T.PointLight(0xffbb65, 1.6, 1.92);
  underCabinet.position.set(-1.84, 2.16, -2.73);
  room.add(underCabinet);
  const view = new T.MeshBasicMaterial({ map: panorama(true) });
  box(room, ink, [-4.942, 1.46, 0.7], [0.11, 2.19, 4.37]);
  box(room, view, [-4.87, 1.46, 0.7], [0.04, 2.05, 4.22]);
  for (const z of [-0.46, 1.86])
    box(room, ink, [-4.79, 1.46, z], [0.11, 2.1, 0.068]);
  box(room, honey, [-4.77, 0.36, 0.7], [0.42, 0.12, 4.53], 0.029);

  // Breakfast bar, stools and a bowl of citrus.
  shadow(room, [-2.45, 0.008, 0.43], 4.7, 2.8);
  box(room, oak, [-2.49, 0.607, 0.36], [2.95, 1.21, 1.08], 0.047);
  for (let i = 0; i < 23; i++)
    box(room, honey, [-3.875 + i * 0.126, 0.635, 0.918], [0.066, 1.12, 0.045]);
  box(room, cream, [-2.49, 1.277, 0.44], [3.33, 0.18, 1.54], 0.054);
  cylinder(room, pine, [-2.11, 1.468, 0.44], 0.38, 0.2, 0.24);
  for (let i = 0; i < 5; i++)
    oval(
      room,
      i === 1 ? '#ebc515' : velvet,
      [
        -2.11 + 0.21 * Math.cos(i * 1.26),
        1.598,
        0.44 + 0.21 * Math.sin(i * 1.26),
      ],
      [0.127, 0.128, 0.13],
    );
  for (const x of [-3.31, -1.81]) {
    shadow(room, [x, 0.014, 1.61], 1.38, 1.19);
    cylinder(room, ink, [x, 0.035, 1.61], 0.329, 0.07, 0.38);
    cylinder(room, brass, [x, 0.452, 1.61], 0.073, 0.844);
    cylinder(room, walnut, [x, 0.82, 1.61], 0.416, 0.116);
    cylinder(room, velvet, [x, 0.91, 1.61], 0.416, 0.145, 0.431);
    box(room, velvet, [x, 1.093, 1.958], [0.77, 0.47, 0.167], 0.078);
  }

  const rug = new T.MeshStandardMaterial({
    map: paint(1024, 768, (ctx) => {
      ctx.fillStyle = '#fae8cd';
      ctx.fillRect(0, 0, 1024, 768);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#be8661';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(210, 0, 170 + i * 35, 0, Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(840, 760, 210 + i * 35, Math.PI, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeRect(25, 25, 974, 718);
    }),
  });
  box(room, rug, [2.17, 0.023, 0.36], [5.07, 0.047, 4.12], 0.023);
  // Sectional sofa with independent cushions and soft contact shadows.
  shadow(room, [2.16, 0.051, 2.16], 6, 2);
  shadow(room, [3.7, 0.052, 1.03], 2.55, 4.25);
  const linen = '#f6d8ac',
    seam = '#c48862';
  box(room, seam, [2.19, 0.275, 2.09], [4.68, 0.35, 1.51], 0.14);
  box(room, linen, [2.19, 0.756, 2.67], [4.69, 1.1, 0.38], 0.17).rotation.x =
    0.08;
  for (let i = 0; i < 3; i++) {
    const x = 0.841 + i * 1.35;
    box(
      room,
      linen,
      [x, 0.54, i === 2 ? 1.24 : 1.86],
      [1.335, 0.363, i === 2 ? 2.41 : 1.18],
      0.154,
    );
    box(room, linen, [x, 0.998, 2.28], [1.323, 0.9, 0.38], 0.164).rotation.x =
      0.19;
    const pillow = box(
      room,
      [pine, velvet, pine][i],
      [x - 0.21, 0.984, 1.904],
      [0.669, 0.654, 0.273],
      0.129,
    );
    pillow.rotation.set(0.27, 0.19, i === 1 ? -0.25 : 0.36);
  }
  box(room, seam, [3.552, 0.278, 0.785], [1.35, 0.38, 1.496], 0.134);
  for (const x of [-0.011, 4.4])
    box(room, linen, [x, 0.655, 2.04], [0.366, 0.976, 1.58], 0.135);
  shadow(room, [1.47, 0.055, -0.077], 2.56, 2.05);
  cylinder(room, walnut, [1.47, 0.39, -0.077], 0.427, 0.68, 0.61);
  cylinder(room, honey, [1.47, 0.761, -0.077], 0.938, 0.135);
  books(1.64, 0.833, 0.096);

  function plant(x: number, y: number, z: number, s: number) {
    const pot = group(room, x, y, z);
    pot.scale.setScalar(s);
    shadow(pot, [0, 0.015, 0], 1.8, 1.66);
    cylinder(pot, cream, [0, 0.385, 0], 0.443, 0.766, 0.331);
    cylinder(pot, walnut, [0, 0.771, 0], 0.421, 0.015);
    for (let i = 0; i < 15; i++) {
      const phi = i * 2.4,
        a = 0.22 + i * 0.061,
        l = 1.67 - i * 0.043;
      const dx = Math.sin(a) * Math.cos(phi),
        dz = Math.sin(a) * Math.sin(phi),
        dy = Math.cos(a);
      const leaf = oval(
        pot,
        ['#3e954d', '#77b243', '#177350'][i % 3],
        [dx * l * 0.56, 0.77 + dy * l * 0.54, dz * l * 0.56],
        [0.194, l * 0.527, 0.079],
      );
      leaf.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        new T.Vector3(dx, dy, dz),
      );
    }
  }
  plant(-4.36, 0.001, 2.71, 0.819);
  plant(4.51, 0.003, -1.14, 0.573);
  plant(-1.11, 1.31, -2.66, 0.305);
  plant(1.155, 0.837, -0.297, 0.285);

  const devices = appliances(room, kit);
  batch(room);
  return { ...devices, windowView: view };
}
