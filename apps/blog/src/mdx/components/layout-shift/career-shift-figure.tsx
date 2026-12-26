'use client';

import { Button } from '@joseph0926/ui/components/button';
import { useInView } from 'motion/react';
import { type CSSProperties, useRef, useState } from 'react';
import type { AppLocale } from '@/i18n/routing';
import styles from './career-shift-figure.module.css';
import { SECTION_LABELS } from './section-labels';

const COPY = {
  ko: {
    description:
      '작업 기록의 높이가 커지면서 프로젝트와 경력이 아래로 밀리고, 화면에 보이던 경력이 화면 밖으로 나갑니다.',
    viewport: '보이는 화면',
    replay: '다시 보기',
  },
  en: {
    description:
      'As the Work notes section grows taller, Projects and Career are pushed down, and Career leaves the visible screen.',
    viewport: 'Visible area',
    replay: 'Replay',
  },
} satisfies Record<AppLocale, Record<string, string>>;

// 1440×900 창에서 잰 소개 페이지의 세로 위치를 8분의 1로 줄인 값이다.
const VIEWPORT = { top: 149, height: 113 };
const MEASUREMENTS = { before: 105, after: 304 };
const PROJECTS_HEIGHT = 65;
const CAREER = { offset: 73, height: 190 };
const FIGURE_HEIGHT = 440;

const PUSHED_BY = MEASUREMENTS.after - MEASUREMENTS.before;
const CAREER_TOP = MEASUREMENTS.after + CAREER.offset;

export function CareerShiftFigure({ locale = 'ko' }: { locale?: AppLocale }) {
  const copy = COPY[locale];
  const labels = SECTION_LABELS[locale];
  const figureRef = useRef<HTMLElement>(null);
  const isVisible = useInView(figureRef, { once: true, amount: 0.7 });
  const [playCount, setPlayCount] = useState(0);

  return (
    <figure
      ref={figureRef}
      className="not-prose my-8 flex flex-col items-center gap-4"
      data-testid="career-shift-figure"
    >
      <svg
        key={playCount}
        role="img"
        aria-label={copy.description}
        viewBox={`0 0 360 ${FIGURE_HEIGHT}`}
        className={`w-full max-w-[360px] text-[13px] font-medium ${isVisible ? styles.playing : ''}`}
        style={{ '--unpushed': `${-PUSHED_BY}px` } as CSSProperties}
      >
        <rect
          x="80"
          width="180"
          height={MEASUREMENTS.after}
          className="fill-foreground/15"
        />
        <g textAnchor="middle" className="fill-foreground">
          <text x="170" y="32">
            {labels.measurements}
          </text>
          <text x="170" y="210">
            {labels.measurements}
          </text>
        </g>

        <g className={styles.pushed}>
          {/* 커지기 전에는 작업 기록의 늘어날 부분을 가린다. */}
          <rect
            x="80"
            y={MEASUREMENTS.after}
            width="180"
            height={FIGURE_HEIGHT}
            className="fill-background"
          />
          <rect
            x="80.5"
            y={MEASUREMENTS.after + 0.5}
            width="179"
            height={PROJECTS_HEIGHT}
            className="stroke-border fill-background"
          />
          <text
            x="170"
            y={MEASUREMENTS.after + 37}
            textAnchor="middle"
            className="fill-foreground"
          >
            {labels.projects}
          </text>
          <rect
            x="80"
            y={CAREER_TOP}
            width="180"
            height={CAREER.height}
            className="fill-foreground"
          />
          <text
            x="170"
            y={CAREER_TOP + 32}
            textAnchor="middle"
            className="fill-background"
          >
            {labels.career}
          </text>
          <path
            d={`M52 ${CAREER_TOP - 6}l6 6l6 -6`}
            className={`stroke-foreground fill-none ${styles.arrowhead}`}
          />
        </g>

        <path
          d={`M58 ${CAREER_TOP - PUSHED_BY}V${CAREER_TOP}`}
          className={`stroke-foreground ${styles.arrow}`}
        />

        <g className="fill-background" opacity="0.6">
          <rect x="78" width="184" height={VIEWPORT.top} />
          <rect
            x="78"
            y={VIEWPORT.top + VIEWPORT.height}
            width="184"
            height={FIGURE_HEIGHT}
          />
        </g>
        <rect
          x="74"
          y={VIEWPORT.top}
          width="192"
          height={VIEWPORT.height}
          rx="6"
          strokeWidth="2"
          className="stroke-foreground fill-none"
        />
        <text x="276" y={VIEWPORT.top + 17} className="fill-muted-foreground">
          {copy.viewport}
        </text>
      </svg>
      <Button
        type="button"
        variant="outline"
        className={styles.replay}
        onClick={() => setPlayCount((count) => count + 1)}
      >
        {copy.replay}
      </Button>
    </figure>
  );
}
