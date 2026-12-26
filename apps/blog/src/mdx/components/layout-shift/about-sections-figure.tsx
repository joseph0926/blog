import type { AppLocale } from '@/i18n/routing';
import { SECTION_LABELS } from './section-labels';

const COPY = {
  ko: {
    page: '소개',
    description:
      '소개 페이지에는 위에서부터 작업 기록, 프로젝트, 경력 영역이 놓여 있습니다.',
  },
  en: {
    page: 'About',
    description:
      'From top to bottom, the About page has the Work notes, Projects, and Career sections.',
  },
} satisfies Record<AppLocale, Record<string, string>>;

const RECORD_ROWS = [48, 64, 80, 96];

export function AboutSectionsFigure({ locale = 'ko' }: { locale?: AppLocale }) {
  const copy = COPY[locale];
  const labels = SECTION_LABELS[locale];

  return (
    <figure
      className="not-prose my-8 flex justify-center"
      data-testid="about-sections-figure"
    >
      <svg
        role="img"
        aria-label={copy.description}
        viewBox="0 0 360 312"
        className="w-full max-w-[360px] text-[13px] font-medium"
      >
        <rect
          x="64.5"
          y="0.5"
          width="211"
          height="311"
          rx="6"
          className="stroke-border fill-none"
        />
        <path d="M65 32.5H275" className="stroke-border" />
        <text x="80" y="21" className="fill-muted-foreground">
          {copy.page}
        </text>

        <g transform="translate(80 48)" textAnchor="middle">
          <rect width="180" height="112" className="fill-foreground/15" />
          <text x="90" y="30" className="fill-foreground">
            {labels.measurements}
          </text>
          {RECORD_ROWS.map((y) => (
            <rect
              key={y}
              x="20"
              y={y}
              width="140"
              height="4"
              className="fill-foreground/25"
            />
          ))}
          <rect
            x="0.5"
            y="112.5"
            width="179"
            height="65"
            className="stroke-border fill-background"
          />
          <text x="90" y="149" className="fill-foreground">
            {labels.projects}
          </text>
          <rect y="185" width="180" height="63" className="fill-foreground" />
          <text x="90" y="221" className="fill-background">
            {labels.career}
          </text>
        </g>
      </svg>
    </figure>
  );
}
