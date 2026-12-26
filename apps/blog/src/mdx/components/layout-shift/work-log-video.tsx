'use client';

import { useEffect, useRef } from 'react';
import type { AppLocale } from '@/i18n/routing';

const RECORDING = {
  ko: {
    src: '/content/about-work-log.mp4',
    poster: '/content/about-work-log.jpg',
    description:
      '소개 페이지를 스크롤하면 작업 기록 영역이 화면에 고정된 채로 기록 네 개가 하나씩 넘어갑니다.',
  },
  en: {
    src: '/content/about-work-log.en.mp4',
    poster: '/content/about-work-log.en.jpg',
    description:
      'Scrolling the About page pins the Work notes section while its four notes advance one at a time.',
  },
} satisfies Record<AppLocale, Record<string, string>>;

export function WorkLogVideo({ locale = 'ko' }: { locale?: AppLocale }) {
  const recording = RECORDING[locale];
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (
      !video ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    // 독자가 직접 멈춘 영상은 다시 화면에 들어와도 재생하지 않는다.
    let shouldPlayOnEnter = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && shouldPlayOnEnter) {
          shouldPlayOnEnter = false;
          // 브라우저가 자동 재생을 막으면 재생 버튼으로 볼 수 있다.
          video.play().catch(() => {});
        } else if (!entry.isIntersecting && !video.paused) {
          shouldPlayOnEnter = true;
          video.pause();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <video
      ref={videoRef}
      src={recording.src}
      poster={recording.poster}
      width={1024}
      height={680}
      aria-label={recording.description}
      className="not-prose border-border my-8 h-auto w-full rounded-md border"
      controls
      loop
      muted
      playsInline
      preload="none"
    />
  );
}
