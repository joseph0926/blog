'use client';

import { cn } from '@joseph0926/ui/lib/utils';
import { motion, useReducedMotion } from 'motion/react';
import { type Dispatch, type SetStateAction, useId, useState } from 'react';

type Locale = 'ko' | 'en';
type AreaKind = 'full' | 'tall' | 'small';
type Placement = 'before' | 'after';
type Visibility = 'visible' | 'covered' | 'offscreen';

type Rect = { left: number; top: number; width: number; height: number };

// 2026-11-21 macOS(1470×956 포인트, Dock을 숨기지 않음)에서 screen-gif 창 위치를 잰 값이다.
// 화면 전체 녹화에서 수정 후 막대는 y 794~862에 놓였고, 이 위치에서 Dock 위 끝(874)을 역산했다.
const SCREEN: Rect = { left: 0, top: 0, width: 1470, height: 956 };
const MENU_BAR_BOTTOM = 33;
const DOCK_TOP = 874;
const DOCK_PANEL: Rect = { left: 47, top: 876, width: 1376, height: 74 };
const TOOLBAR = { width: 264, height: 68 };
const GAP = 12;

const AREAS: Record<AreaKind, Rect> = {
  full: { left: 1, top: 34, width: 1468, height: 921 },
  tall: { left: 420, top: 40, width: 630, height: 1000 },
  small: { left: 500, top: 300, width: 470, height: 260 },
};

const USABLE: Rect = {
  left: 0,
  top: MENU_BAR_BOTTOM,
  width: SCREEN.width,
  height: DOCK_TOP - MENU_BAR_BOTTOM,
};

const bottomOf = (rect: Rect) => rect.top + rect.height;
const rightOf = (rect: Rect) => rect.left + rect.width;
const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

function centeredLeft(anchor: Rect, area: Rect) {
  const left =
    anchor.left + Math.trunc(anchor.width / 2) - Math.trunc(TOOLBAR.width / 2);
  return clamp(left, area.left, rightOf(area) - TOOLBAR.width);
}

// 수정 전 open_toolbar: 모니터 전체 범위를 기준으로 아래, 위, 영역 안쪽 아래 순서로 자리를 찾는다.
function placeBefore(anchor: Rect): Rect {
  const below = bottomOf(anchor) + GAP;
  const above = anchor.top - GAP - TOOLBAR.height;
  const top =
    below + TOOLBAR.height <= bottomOf(SCREEN)
      ? below
      : above >= SCREEN.top
        ? above
        : bottomOf(anchor) - GAP - TOOLBAR.height;
  return { left: centeredLeft(anchor, SCREEN), top, ...TOOLBAR };
}

// 수정 후 toolbar_position: Dock과 메뉴 막대를 뺀 범위를 기준으로 같은 순서를 따르고, 범위 안으로 끌어들인다.
function placeAfter(anchor: Rect): Rect {
  const below = bottomOf(anchor) + GAP;
  const above = anchor.top - GAP - TOOLBAR.height;
  const preferred =
    below + TOOLBAR.height <= bottomOf(USABLE)
      ? below
      : above >= USABLE.top
        ? above
        : Math.min(bottomOf(anchor), bottomOf(USABLE)) - GAP - TOOLBAR.height;
  const top = clamp(preferred, USABLE.top, bottomOf(USABLE) - TOOLBAR.height);
  return { left: centeredLeft(anchor, USABLE), top, ...TOOLBAR };
}

function visibilityOnCodeScreen(bar: Rect): Visibility {
  const inside = bar.top >= SCREEN.top && bottomOf(bar) <= bottomOf(SCREEN);
  return inside ? 'visible' : 'offscreen';
}

function visibilityOnRealScreen(bar: Rect): Visibility {
  if (bar.top < SCREEN.top || bottomOf(bar) > bottomOf(SCREEN)) {
    return 'offscreen';
  }
  if (bar.top < MENU_BAR_BOTTOM || bottomOf(bar) > DOCK_TOP) return 'covered';
  return 'visible';
}

const COPY = {
  ko: {
    areaGroup: '녹화 영역',
    placementGroup: '막대 위치 계산',
    areas: { full: '화면 전체', tall: '화면보다 큰 창', small: '작은 영역' },
    placements: { before: '수정 전', after: '수정 후' },
    codeScreen: '코드가 계산한 범위',
    realScreen: '실제 화면',
    visibility: { visible: '보임', covered: '가려짐', offscreen: '화면 밖' },
  },
  en: {
    areaGroup: 'Recording area',
    placementGroup: 'Toolbar placement',
    areas: {
      full: 'Full screen',
      tall: 'Window taller than screen',
      small: 'Small area',
    },
    placements: { before: 'Before fix', after: 'After fix' },
    codeScreen: 'Range the code used',
    realScreen: 'Actual screen',
    visibility: {
      visible: 'Visible',
      covered: 'Covered',
      offscreen: 'Off screen',
    },
  },
} satisfies Record<
  Locale,
  {
    areaGroup: string;
    placementGroup: string;
    areas: Record<AreaKind, string>;
    placements: Record<Placement, string>;
    codeScreen: string;
    realScreen: string;
    visibility: Record<Visibility, string>;
  }
>;

const EASE_OUT_CUBIC = [0.215, 0.61, 0.355, 1] as const;

function toPercent(rect: Rect) {
  return {
    left: `${(rect.left / SCREEN.width) * 100}%`,
    top: `${(rect.top / SCREEN.height) * 100}%`,
    width: `${(rect.width / SCREEN.width) * 100}%`,
    height: `${(rect.height / SCREEN.height) * 100}%`,
  };
}

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: Dispatch<SetStateAction<T>>;
}) {
  const indicatorId = useId();
  const reduceMotion = useReducedMotion();

  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-x-5">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <motion.button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            whileTap={reduceMotion ? undefined : { scale: 0.95 }}
            transition={{ duration: 0.12, ease: 'easeOut' }}
            className={cn(
              'relative py-2 text-[15px] transition-colors',
              selected
                ? 'text-foreground font-semibold'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {option.label}
            {selected ? (
              <motion.span
                layoutId={indicatorId}
                className="bg-foreground absolute inset-x-0 bottom-0 h-0.5"
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { duration: 0.2, ease: EASE_OUT_CUBIC }
                }
              />
            ) : null}
          </motion.button>
        );
      })}
    </div>
  );
}

function ScreenView({
  title,
  status,
  bar,
  area,
  codeRange,
  showSystemBars,
}: {
  title: string;
  status: { visibility: Visibility; label: string };
  bar: Rect;
  area: Rect;
  codeRange?: Rect;
  showSystemBars: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const barTransition = reduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, visualDuration: 0.25, bounce: 0.15 };

  return (
    <figure className="m-0 flex flex-col gap-2.5">
      <div
        className="bg-muted relative w-full overflow-hidden rounded-md"
        style={{ aspectRatio: `${SCREEN.width} / ${SCREEN.height}` }}
      >
        <motion.div
          aria-hidden
          className="border-foreground/25 bg-foreground/[0.04] absolute border"
          initial={false}
          animate={toPercent(area)}
          transition={barTransition}
        />
        {codeRange ? (
          <motion.div
            aria-hidden
            className="border-foreground/60 absolute border border-dashed"
            initial={false}
            animate={toPercent(codeRange)}
            transition={barTransition}
          />
        ) : null}
        <motion.div
          aria-hidden
          className="bg-background border-foreground/40 absolute flex items-center justify-center gap-[6%] rounded-[3px] border shadow-sm"
          initial={false}
          animate={toPercent(bar)}
          transition={barTransition}
        >
          <span className="bg-foreground/50 h-[22%] w-[18%] rounded-[2px]" />
          <span className="bg-foreground/50 h-[22%] w-[18%] rounded-[2px]" />
        </motion.div>
        {showSystemBars ? (
          <>
            <div
              aria-hidden
              className="bg-foreground/85 absolute"
              style={toPercent({
                left: 0,
                top: 0,
                width: SCREEN.width,
                height: MENU_BAR_BOTTOM,
              })}
            />
            <div
              aria-hidden
              className="bg-foreground/85 absolute rounded-[4px]"
              style={toPercent(DOCK_PANEL)}
            />
          </>
        ) : null}
      </div>
      <figcaption className="flex items-baseline justify-between gap-3 text-[15px]">
        <span className="text-foreground font-semibold">{title}</span>
        <span className="flex items-baseline gap-2">
          <span className="text-muted-foreground font-mono text-sm tabular-nums">
            y {bar.top}~{bottomOf(bar)}
          </span>
          <span
            className={cn(
              'font-semibold',
              status.visibility === 'visible'
                ? 'text-foreground'
                : 'text-red-600 dark:text-red-400',
            )}
          >
            {status.label}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

export function ToolbarPlacementDemo({ locale = 'ko' }: { locale?: Locale }) {
  const copy = COPY[locale];
  const [areaKind, setAreaKind] = useState<AreaKind>('full');
  const [placement, setPlacement] = useState<Placement>('before');

  const area = AREAS[areaKind];
  const bar = placement === 'before' ? placeBefore(area) : placeAfter(area);
  const codeRange = placement === 'before' ? SCREEN : USABLE;
  const codeVisibility = visibilityOnCodeScreen(bar);
  const realVisibility = visibilityOnRealScreen(bar);

  return (
    <section
      className="not-prose my-8 flex flex-col gap-5"
      data-testid="toolbar-placement-demo"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <Segmented
          label={copy.areaGroup}
          value={areaKind}
          onChange={setAreaKind}
          options={(Object.keys(AREAS) as AreaKind[]).map((kind) => ({
            value: kind,
            label: copy.areas[kind],
          }))}
        />
        <Segmented
          label={copy.placementGroup}
          value={placement}
          onChange={setPlacement}
          options={(['before', 'after'] as const).map((kind) => ({
            value: kind,
            label: copy.placements[kind],
          }))}
        />
      </div>
      <div className="grid gap-7 sm:grid-cols-2 sm:gap-5">
        <ScreenView
          title={copy.codeScreen}
          status={{
            visibility: codeVisibility,
            label: copy.visibility[codeVisibility],
          }}
          bar={bar}
          area={area}
          codeRange={codeRange}
          showSystemBars={false}
        />
        <ScreenView
          title={copy.realScreen}
          status={{
            visibility: realVisibility,
            label: copy.visibility[realVisibility],
          }}
          bar={bar}
          area={area}
          showSystemBars
        />
      </div>
    </section>
  );
}
