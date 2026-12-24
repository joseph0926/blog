import * as T from 'three';
import { pressRecords } from './pressing';
import { createRecordMotion } from './record-motion';

export type Destination = 'article' | 'work';
export function mountScene(
  canvas: HTMLCanvasElement,
  player: boolean,
  select: React.Dispatch<Destination | null>,
  open: React.Dispatch<Destination>,
) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  renderer.shadowMap.enabled = player;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 80);
  camera.position.z = 18;
  const stage = canvas.closest<HTMLElement>('[data-stage]');
  const count = Number(stage?.dataset.count ?? 1);
  const { records, dispose } = pressRecords(
    player,
    count,
    getComputedStyle(canvas),
  );
  for (const record of records) scene.add(record.root);
  const light = new T.DirectionalLight('#ffffff', 2.35);
  light.position.set(-4, 7, 9);
  light.castShadow = player;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.normalBias = 0.015;
  scene.add(light, new T.HemisphereLight('#ffffff', '#bcbcbc', 1.65));
  const ray = new T.Raycaster(),
    pointer = new T.Vector2();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false,
    frame = 0,
    prev = 0,
    phase = 0,
    spin = 0;
  let active: Destination | null = null,
    down: number | null = null,
    grabbed = false;
  function request() {
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }
  const size = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    const half = Math.max(player ? 3 : 2.8, ((player ? 4.06 : 3.76) * h) / w);
    camera.top = half;
    camera.bottom = -half;
    camera.right = (half * w) / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    request();
  });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) request();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  const motion = createRecordMotion();
  function draw(now: number) {
    frame = 0;
    const still = reduced.matches;
    const index = Number(canvas.dataset.index ?? 0);
    const scroll =
      still || canvas.dataset.reel !== 'true'
        ? index
        : Number(stage?.dataset.position ?? index);
    const position = T.MathUtils.clamp(scroll, 0, records.length - 1);
    if (!still && !motion.isMoving(position, index) && now - prev < 24) {
      request();
      return;
    }
    const dt = Math.min(60, now - prev);
    prev = now;
    const ease = still ? 1 : 1 - Math.exp(-dt * 0.015);
    const x = still ? 0 : pointer.x,
      y = still ? 0 : pointer.y;
    if (player) {
      const { root, arm, vinyl } = records[0];
      const playing = canvas.dataset.playing === 'true';
      const exit = still
        ? 0
        : T.MathUtils.smoothstep(window.scrollY / innerHeight, 0.02, 0.92);
      phase += ((playing ? 1 : 0) - phase) * ease;
      arm.rotation.z = -0.08 - phase * 0.47 + exit * 0.42;
      arm.position.z = 0.83 + exit * 1.35;
      vinyl.position.z = 0.59 + exit * 2.32;
      if (playing && !grabbed) spin -= dt * 0.0016;
      root.rotation.set(
        -0.56 + 0.15 * y - exit * 0.61,
        0.2 + x * 0.16,
        0.16 - exit * 0.64,
      );
      root.scale.setScalar(1 + exit * 0.18);
      vinyl.rotation.z = spin;
    } else {
      const center = motion.update(position, index, now, dt, still);
      const exit = T.MathUtils.clamp(scroll - position, -0.5, 0.5);
      phase += ((active === 'work' ? 1 : 0) - phase) * ease;
      for (const [i, { root, vinyl, cover }] of records.entries()) {
        const distance = center - i;
        const fold = Math.abs(distance);
        root.visible = fold < 1;
        if (!root.visible) continue;
        const front = 1 - fold;
        vinyl.position.x = 0.98 + phase * 0.36 * front - fold * 0.7;
        vinyl.rotation.z = still ? 0 : -now * 0.00045 - (distance + exit) * 3.8;
        cover.position.z = 0.36 + (active === 'article' ? 0.18 * front : 0);
        root.rotation.set(
          (-0.14 + y * 0.13) * front - distance * 1.48,
          (-0.29 + x * 0.21 - exit * 0.45) * front,
          (-0.115 + exit * 0.17) * front,
        );
        // 멀어진 음반은 다음 표지 뒤로 접어 넣어 화면 가장자리에서 잘리지 않게 한다.
        const radius = 1.9 - T.MathUtils.smoothstep(fold, 0.66, 1);
        root.position.y = radius * Math.sin((distance * Math.PI) / 2);
        root.position.z = -3 * fold;
        root.scale.setScalar(1 - fold * 0.49);
      }
    }
    renderer.render(scene, camera);
    if (!canvas.dataset.ready) canvas.dataset.ready = 'true';
    if (
      (!still && !player) ||
      (player &&
        !still &&
        Math.abs(phase - (canvas.dataset.playing === 'true' ? 1 : 0)) >
          0.001) ||
      (player && canvas.dataset.playing === 'true')
    )
      request();
  }
  const sync = new MutationObserver(request);
  sync.observe(canvas, {
    attributeFilter: ['data-index', 'data-playing', 'data-reel'],
  });
  function pick(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((e.clientX - rect.left) * 2) / rect.width - 1,
      1 - ((e.clientY - rect.top) * 2) / rect.height,
    );
    ray.setFromCamera(pointer, camera);
    const { root, cover, vinyl } = records[Number(canvas.dataset.index ?? 0)];
    if (!root.visible) return null;
    let node: T.Object3D | null = ray.intersectObject(root)[0]?.object ?? null;
    while (node) {
      if (node === cover) return 'article';
      if (node === vinyl || player) return 'work';
      node = node.parent;
    }
    return null;
  }
  function hint(value: Destination | null) {
    active = value;
    select(value);
    canvas.style.cursor = value ? (player ? 'grab' : 'pointer') : '';
    request();
  }
  function begin(e: PointerEvent) {
    if (!player || !pick(e) || e.button !== 0) return;
    down = e.clientX;
    grabbed = false;
    canvas.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (down !== null) {
      const d = e.clientX - down;
      if (Math.abs(d) > 3 || grabbed) {
        spin += d * 0.017;
        grabbed = true;
        down = e.clientX;
        request();
      }
    } else if (e.pointerType === 'mouse') hint(pick(e));
  }
  function clear(e: PointerEvent) {
    down = null;
    grabbed = false;
    pointer.set(0, 0);
    if (e.pointerType === 'mouse' || e.type === 'pointercancel') hint(null);
  }
  function finish(e: PointerEvent) {
    down = null;
    if (grabbed) {
      grabbed = false;
      pointer.set(0, 0);
      return;
    }
    if (e.button !== 0 || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey)
      return;
    const target = pick(e);
    if (target && (player || e.pointerType === 'mouse' || target === active))
      open(target);
    else hint(target);
  }
  const followScroll = () => {
    if (!reduced.matches) request();
  };
  if (player)
    window.addEventListener('scroll', followScroll, { passive: true });
  size.observe(canvas);
  observer.observe(canvas);
  canvas.addEventListener('pointerdown', begin);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerleave', clear);
  canvas.addEventListener('pointercancel', clear);
  canvas.addEventListener('pointerup', finish);
  reduced.addEventListener('change', request);
  return () => {
    window.removeEventListener('scroll', followScroll);
    size.disconnect();
    observer.disconnect();
    sync.disconnect();
    cancelAnimationFrame(frame);
    canvas.removeEventListener('pointerdown', begin);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerleave', clear);
    canvas.removeEventListener('pointercancel', clear);
    canvas.removeEventListener('pointerup', finish);
    reduced.removeEventListener('change', request);
    dispose();
    light.shadow.dispose();
    renderer.dispose();
  };
}
