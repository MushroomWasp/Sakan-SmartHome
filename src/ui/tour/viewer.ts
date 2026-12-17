import * as T from 'three';
import { interior } from './interior';
import type { Readings, Spot } from './appliances';
import type { Point } from './studio';

type Shot = { at: Point; direction: Point; height: number; width: number };
const shots: Record<Spot | 'home', Shot> = {
  home: {
    at: [-0.1, 0.84, 0.37],
    direction: [0.44, 0.65, 1],
    height: 10.32,
    width: 14.7,
  },
  fridge: {
    at: [-3.97, 1.79, -2.09],
    direction: [0.19, 0.31, 1],
    height: 3.57,
    width: 3.8,
  },
  tv: {
    at: [2, 1.87, -2.98],
    direction: [-0.24, 0.097, 1],
    height: 3.47,
    width: 4.5,
  },
  ac: {
    at: [-4.58, 2.75, 0.91],
    direction: [1, -0.086, 0.36],
    height: 2.65,
    width: 3.61,
  },
  lamp: {
    at: [4.14, 1.49, -2.48],
    direction: [-0.59, 0.28, 1],
    height: 2.25,
    width: 2.62,
  },
};
const pins: Record<Spot, Point> = {
  fridge: [-3.86, 2.37, -1.99],
  tv: [2, 2, -2.88],
  ac: [-4.48, 3.1, 0.91],
  lamp: [4.17, 1.87, -2.51],
};

export function viewer(
  host: HTMLDivElement,
  pick: (key: Spot) => void,
  fail: () => void,
) {
  const surface = document.createElement('canvas');
  const context = surface.getContext('webgl2', {
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  });
  if (!context) throw new Error('WebGL 2 unavailable');
  const renderer = new T.WebGLRenderer({
    canvas: surface,
    context,
    antialias: true,
    alpha: true,
  });
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(33, 1, 0.08, 90);
  const sun = new T.DirectionalLight(0xffedce, 2.37);
  sun.position.set(5, 10, 5);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -7,
    right: 7,
    bottom: -7,
    top: 7,
    near: 1,
    far: 29,
  });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.00032;
  sun.shadow.normalBias = 0.019;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const sky = new T.HemisphereLight(0xf8faff, 0xffc69b, 1.44);
  scene.add(sky, sun);
  let darkness = 0,
    night = false;
  const { animate, parts, windowView } = interior(scene);
  const markers = Object.entries(pins).map(([id, position]) => ({
    id: id as Spot,
    anchor: new T.Vector3(...position),
    button: host.querySelector<HTMLButtonElement>('[data-spot="' + id + '"]')!,
  }));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const target = new T.Vector3(),
    start = new T.Vector3(),
    from = new T.Vector3();
  let focus: Spot | null = null,
    readings: Readings = {},
    visible = false,
    frame = 0;
  let markersDirty = true;
  let moved = performance.now(),
    tapped = -Infinity,
    last = 0,
    activeUntil = moved + 1500;
  function pose() {
    const { at, direction, height, width } = shots[focus ?? 'home'];
    const distance =
      Math.max(height, width / camera.aspect) /
      (2 * Math.tan((camera.fov * Math.PI) / 360));
    const center = new T.Vector3(...at);
    return {
      center,
      eye: new T.Vector3(...direction).setLength(distance).add(center),
    };
  }
  function wake() {
    if (!frame && visible && !document.hidden)
      frame = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    frame = 0;
    if (!visible || document.hidden) return;
    // Keep the full frame rate during camera moves and cap idle effects at 30 fps.
    const ambient =
      !motion.matches &&
      (((!focus || focus === 'ac') && readings.ac?.on) ||
        (focus === 'tv' && readings.tv?.on));
    if (ambient && now >= activeUntil && now - last < 32) {
      wake();
      return;
    }
    const elapsed = motion.matches
      ? 1
      : Math.min(1, Math.max(0, (now - moved) / 1090));
    const t = elapsed ** 3 * (elapsed * (elapsed * 6 - 15) + 10);
    const { eye, center } = pose();
    target.lerpVectors(from, center, t);
    camera.position.lerpVectors(start, eye, t);
    camera.position.y += Math.sin(t * Math.PI) * 0.68;
    camera.lookAt(target);
    const age = (now - tapped) * 0.001;
    const kick =
      motion.matches || age < 0 || age > 1
        ? 0
        : Math.sin(age * 28) * Math.exp(-age * 5) * 0.163;
    const delta =
      motion.matches || !last ? 10 : Math.max(0, (now - last) * 0.001);
    darkness += (Number(night) - darkness) * (1 - Math.exp(-delta * 5));
    sun.intensity = 2.2 - 1.96 * darkness;
    sun.color.set(0xffedce).lerp(new T.Color(0x99bbff), darkness);
    sky.intensity = 1.44 - darkness * 0.92;
    sky.color.set(0xf8faff).lerp(new T.Color(0x709aff), darkness);
    windowView.color.setScalar(1 - 0.77 * darkness);
    animate(readings, focus, motion.matches ? 0 : now * 0.001, delta, kick);
    if (now < activeUntil || !last || now - last > 200)
      renderer.shadowMap.needsUpdate = true;
    last = now;
    renderer.render(scene, camera);
    if (markersDirty || elapsed < 1)
      for (const { anchor, button, id } of markers) {
        button.hidden = !!focus || !readings[id] || elapsed < 0.94;
        if (!button.hidden) {
          const p = anchor.clone().project(camera);
          button.style.left = (p.x + 1) * 50 + '%';
          button.style.top = (1 - p.y) * 50 + '%';
        }
      }
    markersDirty = elapsed < 1;
    if ((!motion.matches && now < activeUntil) || ambient) wake();
  }
  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    markersDirty = true;
    camera.updateProjectionMatrix();
    activeUntil = performance.now() + 1300;
    if (!last) {
      const { eye, center } = pose();
      start.copy(eye).multiplyScalar(1.17);
      start.y += 1.8;
      from.copy(center);
      moved = performance.now();
    }
    wake();
  });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  });
  resize.observe(host);
  observer.observe(host);
  const ray = new T.Raycaster();
  function hit(e: MouseEvent) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - r.left) * 2) / r.width - 1,
        1 - ((e.clientY - r.top) * 2) / r.height,
      ),
      camera,
    );
    const first = ray.intersectObjects(scene.children)[0];
    if (!first) return null;
    let node: T.Object3D | null = first.object;
    while (node) {
      for (const key of Object.keys(parts) as Spot[])
        if (parts[key] === node && readings[key]) return key;
      node = node.parent;
    }
    return null;
  }
  function click(e: MouseEvent) {
    const key = hit(e);
    if (key) pick(key);
  }
  function hover(e: MouseEvent) {
    canvas.style.cursor = hit(e) ? 'pointer' : 'default';
  }
  canvas.addEventListener('click', click);
  canvas.addEventListener('mousemove', hover);
  canvas.addEventListener('webglcontextlost', fail);
  motion.addEventListener('change', wake);
  document.addEventListener('visibilitychange', wake);
  return {
    setNight(enabled: boolean) {
      night = enabled;
      activeUntil = performance.now() + 1500;
      wake();
    },
    sync(next: Readings) {
      markersDirty = true;
      readings = next;
      activeUntil = performance.now() + 1350;
      wake();
    },
    go(key: Spot | null) {
      const now = performance.now();
      markersDirty = true;
      if (focus !== key) {
        start.copy(camera.position);
        from.copy(target);
        moved = now;
        focus = key;
        tapped = now + (key ? 680 : 0);
      } else tapped = now;
      activeUntil = now + 2100;
      wake();
    },
    dispose() {
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener('click', click);
      canvas.removeEventListener('mousemove', hover);
      canvas.removeEventListener('webglcontextlost', fail);
      document.removeEventListener('visibilitychange', wake);
      motion.removeEventListener('change', wake);
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose();
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
