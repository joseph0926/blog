'use client';
import { Pause, Play } from 'lucide-react';
import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import cover from '../../../public/studio.webp';
import { useDialMode } from '../dial/use-dial';
import type { Destination } from './scene';

export function Player({
  index = 0,
  reel = false,
  turntable = false,
  read,
}: {
  index?: number;
  reel?: boolean;
  turntable?: boolean;
  read?: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const router = useRouter();
  const action = useRef(read);
  const [ready, setReady] = useState(false);
  const [hover, select] = useState<Destination | null>(null);
  const [paused, pause] = useState<boolean | null>(null);
  const mode = useDialMode();
  const ko = useLocale() === 'ko';
  const t = useTranslations();
  const playing = paused === null ? mode === 'reel' : !paused;
  useEffect(() => {
    action.current = read;
  }, [read]);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;
    void import('./scene')
      .then(({ mountScene }) => {
        if (disposed) return;
        cleanup = mountScene(node, turntable, select, (target) => {
          if (turntable) pause(node.dataset.playing === 'true');
          else if (target === 'work') router.push('/about#measurements');
          else action.current?.();
        });
        setReady(Boolean(cleanup));
      })
      .catch(() => node.removeAttribute('data-ready'));
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [turntable, router]);
  return (
    <div className={turntable ? 'deck' : 'sleeve'}>
      <canvas
        ref={ref}
        aria-hidden="true"
        data-playing={playing}
        data-index={index}
        data-reel={reel}
      />
      {!turntable && (
        <Image
          src={cover}
          alt=""
          fill
          sizes="(max-width: 1023px) 92vw, (max-width: 1440px) 48vw, 690px"
          preload
        />
      )}
      {turntable && ready ? (
        <button type="button" onClick={() => pause(playing)}>
          {playing ? (
            <Pause size={16} fill="currentColor" />
          ) : (
            <Play size={16} fill="currentColor" />
          )}
          {ko
            ? playing
              ? '회전 멈추기'
              : '음반 돌리기'
            : playing
              ? 'Stop spinning'
              : 'Spin record'}
        </button>
      ) : (
        hover && (
          <span aria-hidden="true">
            {hover === 'work' ? t('about.reel.label') : t('home.readEssay')} ↗
          </span>
        )
      )}
    </div>
  );
}
