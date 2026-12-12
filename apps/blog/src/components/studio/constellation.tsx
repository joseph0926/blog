'use client';

import { useEffect, useRef } from 'react';

type Shape = 'archive' | 'article' | 'lost';

function generate(shape: Shape) {
  const points = [];
  for (let i = 0; i < 220; i++) {
    const u = i / 220;
    const a = 2 * Math.PI * u;
    for (let j = 0; j < 18; j++) {
      const b = 2 * Math.PI * (j / 18 + u * 1.5);
      if (shape === 'lost') {
        const d = Math.sqrt(u) * 0.9;
        points.push([
          d * Math.cos(4 * a + b * 0.15),
          d * Math.sin(4 * a + b * 0.15),
          0.45 * Math.cos(b),
        ]);
      } else {
        points.push([
          u * 2 - 1,
          0.31 * Math.sin(a * 1.35 + j * 0.086) + 0.023 * j - 0.21,
          0.35 * Math.cos(a + j * 0.12),
        ]);
      }
    }
  }
  return points;
}

export function Constellation({ shape }: { shape: Shape }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = ref.current;
    const ctx = node?.getContext('2d');
    if (!node || !ctx) return;
    const points = generate(shape);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let x = 0,
      y = 0,
      frame = 0,
      visible = false,
      last = -100;
    function schedule() {
      if (!frame && visible) frame = requestAnimationFrame(draw);
    }
    function draw(now: number) {
      frame = 0;
      if (!ctx || !node) return;
      const still = reduced.matches;
      if (!still && now - last < 32) {
        schedule();
        return;
      }
      last = now;
      const time = still ? 0 : now * 0.0004;
      const { width: w, height: h } = node;
      const tilt = still ? 0.32 : 0.32 + Math.sin(time) * 0.3 + y * 0.35;
      const turn = still ? 0 : Math.sin(time) * 0.32 + x * 0.2;
      const cos = Math.cos(turn),
        sin = Math.sin(turn),
        c = Math.cos(tilt),
        s = Math.sin(tilt);
      ctx.clearRect(0, 0, w, h);
      const scale = shape === 'lost' ? Math.min(w, h) * 0.46 : w * 0.48;
      const color = ctx.createLinearGradient(0, h, w, 0);
      color.addColorStop(0, '#fb4c19');
      color.addColorStop(0.5, getComputedStyle(node).color);
      color.addColorStop(1, '#fa6421');
      ctx.fillStyle = color;
      for (const [px, py, pz] of points) {
        const z = pz * cos - px * sin;
        const depth = 1 / (1 - (z * c + py * s) * 0.32);
        const size = Math.max(1, w / 360) * depth;
        ctx.globalAlpha = Math.min(1, Math.max(0.18, depth * 1.8 - 1.14));
        ctx.fillRect(
          w / 2 + scale * (px * cos + pz * sin) * depth,
          h / 2 + scale * (py * c - z * s) * depth,
          size,
          size,
        );
      }
      if (!still) schedule();
    }
    const move = (event: PointerEvent) => {
      if (!visible || reduced.matches) return;
      x = event.clientX / innerWidth - 0.5;
      y = event.clientY / innerHeight - 0.5;
    };
    const resize = new ResizeObserver(() => {
      const dpr = Math.min(devicePixelRatio, 2);
      node.width = node.clientWidth * dpr;
      node.height = node.clientHeight * dpr;
      schedule();
    });
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    const theme = new MutationObserver(schedule);
    theme.observe(document.documentElement, { attributeFilter: ['class'] });
    resize.observe(node);
    visibility.observe(node);
    window.addEventListener('pointermove', move);
    reduced.addEventListener('change', schedule);
    return () => {
      resize.disconnect();
      visibility.disconnect();
      theme.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      reduced.removeEventListener('change', schedule);
    };
  }, [shape]);
  return (
    <canvas aria-hidden="true" ref={ref} className={'constellation ' + shape} />
  );
}
