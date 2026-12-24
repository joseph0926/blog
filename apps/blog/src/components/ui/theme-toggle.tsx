'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { useId, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import styles from './theme-toggle.module.css';

const subscribe = () => () => {};

const modes = [
  { value: 'light', label: 'themeLight', Icon: Sun },
  { value: 'system', label: 'themeSystem', Icon: Monitor },
  { value: 'dark', label: 'themeDark', Icon: Moon },
] as const;

function position(rail: HTMLElement, clientX: number) {
  const { left, width } = rail.getBoundingClientRect();
  const slot = ((clientX - left) / width) * modes.length - 0.5;
  return Math.max(0, Math.min(modes.length - 1, slot));
}

export function ThemeToggle() {
  const t = useTranslations('nav');
  const { theme, resolvedTheme, systemTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const group = useId();
  const drag = useRef<{ id: number; x: number } | null>(null);
  const [preview, setPreview] = useState<number | null>(null);

  function choose(input: HTMLInputElement) {
    const next = input.value;
    if (next === theme) {
      setPreview(null);
      return;
    }

    const root = document.documentElement;
    if (
      !document.startViewTransition ||
      !CSS.supports('selector(:active-view-transition-type(theme))') ||
      root.dataset.titleTransition ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setPreview(null);
      setTheme(next);
      return;
    }

    const { left, top, width, height } = input.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const radius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y),
    );
    const brightness = next === 'system' ? systemTheme : next;
    // 같은 밝기에서 시스템 설정으로 옮길 때는 밑줄만 움직인다.
    const transition = document.startViewTransition({
      types: brightness === resolvedTheme ? ['theme'] : ['theme', 'reveal'],
      update() {
        root.style.setProperty('--theme-center', `${x}px ${y}px`);
        root.style.setProperty('--theme-radius', `${radius}px`);
        flushSync(() => {
          setPreview(null);
          setTheme(next);
        });
      },
    });
    // 빠르게 다시 선택하면 앞선 전환의 화면 캡처가 생략될 수 있다.
    transition.ready.catch(() => {});
  }

  function cancel() {
    drag.current = null;
    setPreview(null);
  }

  return (
    <div
      className={styles.rail}
      role="radiogroup"
      aria-label={t('themeToggle')}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        drag.current = { id: event.pointerId, x: event.clientX };
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (start?.id !== event.pointerId || !event.buttons) return;
        if (preview === null && Math.abs(event.clientX - start.x) < 4) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setPreview(position(event.currentTarget, event.clientX));
      }}
      onPointerUp={(event) => {
        if (drag.current?.id !== event.pointerId) return;
        drag.current = null;
        if (preview !== null) {
          const index = Math.round(
            position(event.currentTarget, event.clientX),
          );
          const input = event.currentTarget.querySelectorAll('input')[index];
          input.focus({ preventScroll: true });
          choose(input);
        }
      }}
      onPointerCancel={cancel}
      onLostPointerCapture={(event) => {
        if (event.target === event.currentTarget && drag.current) cancel();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') cancel();
      }}
    >
      {modes.map(({ value, label, Icon }) => (
        <label key={value} className={styles.option} title={t(label)}>
          <input
            type="radio"
            name={group}
            value={value}
            checked={mounted && theme === value}
            onChange={(event) => choose(event.currentTarget)}
            aria-label={t(label)}
          />
          <Icon size={17} aria-hidden="true" />
        </label>
      ))}
      <span
        aria-hidden="true"
        data-theme-indicator=""
        className={styles.indicator}
        style={
          preview === null
            ? undefined
            : { translate: `${preview * 100}%`, scale: '1.3 1' }
        }
      />
    </div>
  );
}
