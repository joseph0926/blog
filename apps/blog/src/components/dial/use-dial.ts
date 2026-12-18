'use client';

import {
  type CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { clamp, clearReel, layoutReel, type ReelOptions } from './layout-reel';

/**
 * pending: 서버 렌더와 hydration 직후. 회전 없이 읽히는 목록으로 둔다.
 * static: 저감 모드. 같은 내용을 고정 없이 정적 목록으로 둔다.
 * reel: 스크롤이 다이얼을 돌린다.
 */
export type DialMode = 'pending' | 'static' | 'reel';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const ROOM_FOR_REEL = '(min-height: 640px)';
const TOUCH_SCROLL = '(pointer: coarse)';

const subscribeMedia = (media: string) => (onChange: () => void) => {
  const query = window.matchMedia(media);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
const subscribeViewport = subscribeMedia(ROOM_FOR_REEL);
const subscribeReducedMotion = subscribeMedia(REDUCED_MOTION);
const subscribeTouchScroll = subscribeMedia(TOUCH_SCROLL);

export function useReelViewport() {
  return useSyncExternalStore(
    subscribeViewport,
    () => window.matchMedia(ROOM_FOR_REEL).matches,
    () => false,
  );
}

export function useDialMode(): DialMode {
  return useSyncExternalStore<DialMode>(
    subscribeReducedMotion,
    () => (window.matchMedia(REDUCED_MOTION).matches ? 'static' : 'reel'),
    () => 'pending',
  );
}

const WHEEL_STEP = 0.5;
const TOUCH_STEP = 1;

const reelSpan = (count: number, step: number) =>
  1 + Math.max(0, count - 1) * step;

// 홈은 스크립트를 받기 전에도 입력 장치에 맞는 스크롤 길이를 확보한다.
export function reelTrackStyle(count: number) {
  return {
    '--wheel-span': reelSpan(count, WHEEL_STEP),
    '--touch-span': reelSpan(count, TOUCH_STEP),
  } as CSSProperties;
}

/**
 * 릴을 한 칸 넘기는 스크롤 거리. 무대 높이에 대한 비율이다.
 * 터치 스크롤은 손을 뗀 뒤에도 관성으로 흐르므로, 휠과 같은 거리를 쓰면 한 번 쓸어 넘길 때 여러 칸이 지나간다.
 */
function useReelStep() {
  return useSyncExternalStore(
    subscribeTouchScroll,
    () => (window.matchMedia(TOUCH_SCROLL).matches ? TOUCH_STEP : WHEEL_STEP),
    () => WHEEL_STEP,
  );
}

const collect = <T extends HTMLElement>(refs: (T | null)[]) =>
  refs.filter((item): item is T => item !== null);

/**
 * 스크롤, 창 크기 변화, 문서 높이 변화(본문 스트리밍), 웹 서체 적용 뒤에 다시 그린다.
 * 서체가 바뀌면 항목 높이가, 본문이 들어오면 기준점 위치가 달라진다.
 */
function subscribeLayout(render: () => void, remeasure: () => void) {
  const onResize = () => {
    remeasure();
    render();
  };
  window.addEventListener('scroll', render, { passive: true });
  window.addEventListener('resize', onResize);
  const observer = new ResizeObserver(onResize);
  observer.observe(document.body);
  let active = true;
  document.fonts?.ready.then(() => {
    if (active) onResize();
  });
  return () => {
    active = false;
    observer.disconnect();
    window.removeEventListener('scroll', render);
    window.removeEventListener('resize', onResize);
  };
}

/**
 * 화면에 고정된 무대에서 스크롤이 항목을 한 칸씩 돌리는 릴. 홈 질문 다이얼과 about 작업 기록이 쓴다.
 * 한 칸은 휠에서 무대 높이의 절반, 터치에서 무대 높이 한 장이다(`useReelStep`).
 * 트랙 높이는 무대 높이의 `trackSpan`배여야 마지막 항목까지 돈다.
 * 지금 위치는 무대의 `data-position`에 연속 인덱스로 남기고 음반 장면이 그 값을 읽는다.
 */
export function usePinnedReel<T extends HTMLElement>(
  count: number,
  options: ReelOptions,
  enabled = true,
) {
  const preferredMode = useDialMode();
  const mode = enabled ? preferredMode : 'static';
  const stepRatio = useReelStep();
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(T | null)[]>([]);
  const metrics = useRef({ top: 0, step: 1 });
  const optionsRef = useRef(options);
  const [centerIndex, setCenterIndex] = useState(0);
  const [targetIndex, setTargetIndex] = useState<number | null>(null);

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    const items = () => collect(itemRefs.current);
    const stage = stageRef.current;
    if (mode !== 'reel') {
      clearReel(items());
      return;
    }

    const measure = () => {
      const track = trackRef.current;
      if (!track || !stage) return;
      metrics.current = {
        top: track.getBoundingClientRect().top + window.scrollY,
        step: Math.max(stage.offsetHeight * stepRatio, 1),
      };
    };
    const render = () => {
      const { top, step } = metrics.current;
      const scrolled = (window.scrollY - top) / step;
      const position = clamp(scrolled, 0, count - 1);
      layoutReel(items(), position, optionsRef.current);
      // 마지막 항목을 지나 무대가 화면을 떠날 때도 음반이 스크롤을 따라가도록 범위를 자르지 않는다.
      if (stage) stage.dataset.position = String(scrolled);
      const index = Math.round(position);
      setCenterIndex(index);
      // 목표 칸에 들어오면 다음 입력은 다시 화면에 보이는 번호를 기준으로 한다.
      setTargetIndex((target) => (target === index ? null : target));
    };

    measure();
    render();
    const unsubscribe = subscribeLayout(render, measure);
    return () => {
      unsubscribe();
      clearReel(items());
      if (stage) delete stage.dataset.position;
    };
  }, [mode, count, stepRatio]);

  // 같은 화면을 그리기 전에 들어온 입력도 마지막으로 요청한 번호에 이어서 계산한다.
  const stepBy = (delta: -1 | 1) => {
    setTargetIndex((target) => {
      const from = target ?? centerIndex;
      const next = clamp(from + delta, 0, count - 1);
      return next === from ? target : next;
    });
  };

  useEffect(() => {
    if (targetIndex === null || mode !== 'reel') return;
    const { top, step } = metrics.current;
    window.scrollTo({
      top: top + targetIndex * step,
      behavior: 'smooth',
    });
    const finish = () => setTargetIndex(null);
    const interrupt = () => {
      // 일부 브라우저는 휠을 반대로 돌려도 진행 중인 자동 스크롤을 끝까지 재생한다.
      window.scrollTo({ top: window.scrollY, behavior: 'instant' });
      finish();
    };
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('touchmove', interrupt, { passive: true });
    document.addEventListener('scrollend', finish);
    return () => {
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('touchmove', interrupt);
      document.removeEventListener('scrollend', finish);
    };
  }, [targetIndex, mode]);

  const itemRef = useCallback(
    (index: number) => (element: T | null) => {
      itemRefs.current[index] = element;
    },
    [],
  );

  const getItem = useCallback(
    (index: number) => itemRefs.current[index] ?? null,
    [],
  );

  return {
    mode,
    trackRef,
    stageRef,
    trackSpan: reelSpan(count, stepRatio),
    itemRef,
    getItem,
    centerIndex,
    controlIndex: targetIndex ?? centerIndex,
    scrollToIndex: setTargetIndex,
    stepBy,
  };
}

const smoothstep = (t: number) => t * t * (3 - 2 * t);

type SectionDialOptions = ReelOptions & {
  /** 다음 기준점이 읽는 선의 이 거리(px) 안으로 들어올 때만 다이얼이 돈다. */
  turnDistance?: number;
  /** 읽는 선의 위치. 뷰포트 높이에 대한 비율이다. */
  readingLine?: number;
  /** 고정 헤더가 있는 읽기 화면은 뷰포트 비율 대신 px 위치를 쓴다. */
  readingOffset?: number;
  showAll?: boolean;
};

/**
 * 문서의 기준점(헤딩, 장)을 따라 여백의 다이얼을 돌린다. 읽는 동안에는 멈춰 있다.
 * `anchorIds`의 첫 값이 `null`이면 그 항목은 문서 맨 위(도입)를 뜻한다.
 */
export function useSectionDial<T extends HTMLElement>(
  anchorIds: (string | null)[],
  options: SectionDialOptions,
) {
  const preferredMode = useDialMode();
  const mode = options.showAll ? 'static' : preferredMode;
  const itemRefs = useRef<(T | null)[]>([]);
  const optionsRef = useRef(options);
  const [current, setCurrent] = useState(0);
  const anchorKey = anchorIds.join('|');

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    const items = () => collect(itemRefs.current);
    const ids = anchorKey.split('|');

    // 본문은 Suspense로 늦게 들어올 수 있으므로 기준점을 그릴 때마다 다시 찾는다.
    // 아직 없는 기준점은 지나가지 않은 것으로 본다.
    const offsetOf = (id: string, line: number) => {
      if (!id) return -Infinity;
      const anchor = document.getElementById(id);
      if (!anchor) return Infinity;
      const top = anchor.getBoundingClientRect().top;
      // 절 링크로 이동할 때 스크롤은 정수 픽셀에 멈춰도 제목 좌표에는 소수점이 남는다.
      return (optionsRef.current.showAll ? Math.round(top) : top) - line;
    };

    const render = () => {
      const {
        turnDistance = 200,
        readingLine = 0.4,
        readingOffset,
        ...reel
      } = optionsRef.current;
      const line = readingOffset ?? window.innerHeight * readingLine;
      const offsets = ids.map((id) => offsetOf(id, line));
      const passed = offsets.filter((offset) => offset <= 0).length;
      const next = offsets[passed];
      let position = Math.max(passed - 1, 0);
      if (passed > 0 && next !== undefined && turnDistance > 0) {
        position += smoothstep(clamp(1 - next / turnDistance, 0, 1));
      }
      if (mode === 'reel') layoutReel(items(), position, reel);
      setCurrent(Math.round(position));
    };

    render();
    if (mode !== 'reel') clearReel(items());
    const unsubscribe = subscribeLayout(render, () => {});
    return () => {
      unsubscribe();
      clearReel(items());
    };
  }, [mode, anchorKey]);

  const itemRef = useCallback(
    (index: number) => (element: T | null) => {
      itemRefs.current[index] = element;
    },
    [],
  );

  return { mode, itemRef, current };
}
