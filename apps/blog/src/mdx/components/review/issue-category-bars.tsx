type Locale = 'ko' | 'en';
type Category = 'A' | 'B' | 'C' | 'D' | 'E';

// 2026-11-16~20 review-and-record로 기록한 리뷰 15번, 사례 54건의 카테고리별 개수다.
const COUNTS: Array<{ category: Category; count: number }> = [
  { category: 'A', count: 2 },
  { category: 'B', count: 37 },
  { category: 'C', count: 4 },
  { category: 'D', count: 11 },
  { category: 'E', count: 0 },
];

const COPY = {
  ko: {
    title: '카테고리별 이슈',
    unit: '건',
    labels: {
      A: '기준이 잘 반영됨',
      B: '기준은 이미 있는데 적용이 부족함',
      C: '기존 기준이 다루지 않아 보완할 후보',
      D: '운영체제나 제품 정책에 따라 답이 달라짐',
      E: '근거가 부족해 판단할 수 없음',
    },
  },
  en: {
    title: 'Issues by category',
    unit: '',
    labels: {
      A: 'The rule was applied well',
      B: 'The rule existed but was not applied',
      C: 'A gap the rules did not cover',
      D: 'The answer depends on the OS or product policy',
      E: 'Not enough evidence to judge',
    },
  },
} satisfies Record<
  Locale,
  { title: string; unit: string; labels: Record<Category, string> }
>;

export function IssueCategoryBars({ locale = 'ko' }: { locale?: Locale }) {
  const copy = COPY[locale];
  const total = COUNTS.reduce((sum, item) => sum + item.count, 0);
  const max = Math.max(...COUNTS.map((item) => item.count));

  return (
    <figure className="not-prose my-8" data-testid="issue-category-bars">
      <figcaption className="mb-2 flex items-baseline justify-between text-[15px]">
        <span className="text-foreground font-semibold">{copy.title}</span>
        <span className="text-muted-foreground tabular-nums">
          {total}
          {copy.unit}
        </span>
      </figcaption>
      <ul className="m-0 list-none p-0">
        {COUNTS.map(({ category, count }) => (
          <li
            key={category}
            className="flex min-h-10 items-center gap-4 py-1.5"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-foreground text-[15px] leading-snug">
                <span className="mr-2 font-semibold">{category}</span>
                {copy.labels[category]}
              </span>
              <span className="bg-muted block h-[3px] w-full rounded-full">
                <span
                  className="bg-foreground block h-full rounded-full"
                  style={{ width: `${max === 0 ? 0 : (count / max) * 100}%` }}
                />
              </span>
            </div>
            <span className="text-foreground w-8 text-right text-[15px] font-semibold tabular-nums">
              {count}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
