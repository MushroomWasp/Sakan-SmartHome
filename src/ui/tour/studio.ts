import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Point = [number, number, number];
type Finish = string | T.Material;

export function paint(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  draw(surface.getContext('2d')!);
  const texture = new T.CanvasTexture(surface);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function panorama(night: boolean) {
  return paint(1024, 512, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 400);
    sky.addColorStop(0, night ? '#172345' : '#2d84b6');
    sky.addColorStop(0.68, night ? '#a2699a' : '#ffc293');
    sky.addColorStop(1, '#ffd48e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1024, 512);
    ctx.fillStyle = '#fff9cf';
    ctx.beginPath();
    ctx.arc(652, 214, 82, 0, 2 * Math.PI);
    ctx.fill();
    ['#b16b71', '#744366', '#36325e', '#142949', '#081e32'].forEach(
      (color, i) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, 512);
        for (let x = 0; x <= 1024; x++) {
          const y =
            242 +
            i * 44 +
            Math.sin(x * 0.01 + i * 5) * 47 +
            Math.sin(x * 0.023 + i) * 13 +
            Math.sin(x * 0.083 + i) * 5 +
            Math.sin(x * 0.24) * 2;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(1024, 512);
        ctx.fill();
      },
    );
  });
}

// Each moving part has its own local coordinates. Batch fixed details within that part.
export function studio() {
  const finishes = new Map<string, T.MeshStandardMaterial>();
  function mesh(
    parent: T.Group,
    shape: T.BufferGeometry,
    finish: Finish,
    pos: Point,
  ) {
    if (typeof finish === 'string') {
      if (!finishes.has(finish))
        finishes.set(finish, new T.MeshStandardMaterial({ color: finish }));
      finish = finishes.get(finish)!;
    }
    const obj = new T.Mesh(shape, finish);
    obj.position.set(...pos);
    obj.castShadow = obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }
  function group(parent: T.Object3D, ...pos: Point) {
    const part = new T.Group();
    parent.add(part);
    part.position.set(...pos);
    return part;
  }
  function box(
    parent: T.Group,
    finish: Finish,
    pos: Point,
    size: Point,
    radius = 0,
  ) {
    const shape = radius
      ? new RoundedBoxGeometry(...size, 1, radius)
      : new T.BoxGeometry(...size);
    return mesh(parent, shape, finish, pos);
  }
  function cylinder(
    parent: T.Group,
    finish: Finish,
    pos: Point,
    top: number,
    height: number,
    bottom = top,
  ) {
    return mesh(
      parent,
      new T.CylinderGeometry(top, bottom, height, 24),
      finish,
      pos,
    );
  }
  function oval(parent: T.Group, finish: Finish, pos: Point, radii: Point) {
    const obj = mesh(parent, new T.SphereGeometry(1, 16, 12), finish, pos);
    obj.scale.set(...radii);
    return obj;
  }
  const shade = new T.MeshBasicMaterial({
    map: paint(128, 128, (ctx) => {
      const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      fade.addColorStop(0, '#24152299');
      fade.addColorStop(0.54, '#24152255');
      fade.addColorStop(1, '#24152200');
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, 128, 128);
    }),
    transparent: true,
    depthWrite: false,
  });
  function shadow(parent: T.Group, pos: Point, w: number, d: number) {
    const obj = mesh(parent, new T.PlaneGeometry(w, d), shade, pos);
    obj.castShadow = false;
    obj.rotation.x = -Math.PI / 2;
  }
  function batch(part: T.Group) {
    const batches = new Map<
      T.Material,
      T.Mesh<T.BufferGeometry, T.Material>[]
    >();
    for (const child of part.children) {
      if (child instanceof T.Group && !child.userData.dynamic) batch(child);
      if (!(child instanceof T.Mesh)) continue;
      if (!batches.has(child.material)) batches.set(child.material, []);
      batches.get(child.material)!.push(child);
    }
    for (const [material, items] of batches) {
      if (items.length < 2) continue;
      const shapes = items.map((item) => {
        item.updateMatrix();
        const shape = item.geometry.index
          ? item.geometry.toNonIndexed()
          : item.geometry;
        shape.applyMatrix4(item.matrix);
        part.remove(item);
        item.geometry.dispose();
        return shape;
      });
      const combined = mesh(part, mergeGeometries(shapes), material, [0, 0, 0]);
      combined.castShadow = items[0].castShadow;
      shapes.forEach((shape) => shape.dispose());
    }
  }
  return { group, box, cylinder, oval, shadow, batch };
}
