import * as T from 'three';
import { pressing } from './pressing';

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
  const model = pressing(player);
  const { root, vinyl, arm, cover } = model;
  const light = new T.DirectionalLight('#fff6e6', 2.35);
  light.position.set(-4, 7, 9);
  light.castShadow = player;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.normalBias = 0.015;
  scene.add(root, light, new T.HemisphereLight('#fffdf0', '#d3b8aa', 1.65));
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
  const stage = canvas.closest<HTMLElement>('[data-stage]');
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
  let previousIndex = -1;
  let displayed = -1;
  let started = -1000;
  let direction = 1;
  function draw(now: number) {
    frame = 0;
    const still = reduced.matches;
    if (!still && now - prev < 24) {
      request();
      return;
    }
    const dt = Math.min(60, now - prev);
    prev = now;
    const ease = still ? 1 : 1 - Math.exp(-dt * 0.015);
    const x = still ? 0 : pointer.x,
      y = still ? 0 : pointer.y;
    if (player) {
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
    } else {
      const index = Number(canvas.dataset.index ?? 0);
      // 스크롤 도중 멈춰도 재킷 옆면에 머물지 않게 한 번 시작한 회전은 마친다.
      if (previousIndex !== index) {
        if (previousIndex >= 0) {
          direction = Math.sign(index - previousIndex);
          started = now;
        }
        previousIndex = index;
      }
      const time = still ? 1 : Math.min(1, (now - started) / 480);
      if ((time >= 0.5 || displayed < 0) && displayed !== index) {
        model.change(index);
        displayed = index;
      }
      const offset =
        still || !stage || canvas.dataset.reel !== 'true'
          ? 0
          : T.MathUtils.clamp(
              Number(stage.dataset.position ?? index) - index,
              -0.5,
              0.5,
            );
      const fold = Math.sin(time * Math.PI) ** 2;
      const sign = time < 0.5 ? direction : -direction;
      const target = active === 'work' ? 1 : 0;
      phase += (target - phase) * ease;
      vinyl.position.x =
        0.98 + phase * 0.36 - fold * 1.95 - Math.abs(offset) * 0.7;
      cover.position.z = 0.36 + (active === 'article' ? 0.18 : 0);
      root.rotation.set(
        -0.14 + y * 0.13 + fold * 0.25,
        T.MathUtils.lerp(
          -0.29 + x * 0.21 - offset * 0.45,
          (-sign * Math.PI) / 2,
          fold,
        ),
        -0.115 + fold * 0.32 * sign + offset * 0.17,
      );
      root.position.x = fold * 0.88;
      root.scale.setScalar(1 - 0.12 * fold);
      spin = still ? 0 : -now * 0.00045 - offset * 3.8;
    }
    vinyl.rotation.z = spin;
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
    model.dispose();
    light.shadow.dispose();
    renderer.dispose();
  };
}
