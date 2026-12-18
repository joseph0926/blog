'use client';

import { Button } from '@joseph0926/ui/components/button';
import { Input } from '@joseph0926/ui/components/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@joseph0926/ui/components/select';
import { cn } from '@joseph0926/ui/lib/utils';
import { keepPreviousData } from '@tanstack/react-query';
import { format, type Locale } from 'date-fns';
import { enUS, ko } from 'date-fns/locale';
import { ChevronDown, Search, X } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from 'react';
import { PostLink } from '@/components/post/post-navigation';
import { Constellation } from '@/components/studio/constellation';
import { studio } from '@/components/studio/enabled';
import { SelectionMark } from '@/components/studio/selection-mark';
import { usePathname, useRouter } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { getPostsQueryInput } from '@/lib/post-query';
import { trpc } from '@/lib/trpc';
import type { PostResponse, TagResponse } from '@/types/post.type';

type BlogListProps = {
  tags: TagResponse[];
};

const priorityTagNames = [
  'react',
  'typescript',
  'nextjs',
  'testing',
  'performance',
  'source-code',
  'react-query',
  'react-router',
  'vitest',
];

const tagLabelMap: Record<string, string> = {
  nextjs: 'Next.js',
  react: 'React',
  'react-query': 'React Query',
  'react-router': 'React Router',
  'source-code': 'Source reading',
  testing: 'Testing',
  performance: 'Performance',
  typescript: 'TypeScript',
  vitest: 'Vitest',
};

const getTagLabel = (tagName: string) =>
  tagLabelMap[tagName.toLowerCase()] ?? tagName;

const inkLink =
  'press text-accent-ink hover:text-accent-ink-hover focus-visible:ring-ring decoration-accent-ink/40 hover:decoration-accent-ink-hover inline-flex items-center gap-2 rounded-sm text-sm font-medium underline decoration-1 underline-offset-[6px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:outline-none';

export const BlogList = ({ tags }: BlogListProps) => {
  const t = useTranslations('blog');
  const locale = useLocale() as AppLocale;
  const dateLocale = locale === 'ko' ? ko : enUS;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const category = searchParams.get('category') ?? undefined;
  const search = searchParams.get('q') ?? undefined;
  const queryInput = getPostsQueryInput(locale, {
    category,
    search,
    year: searchParams.get('year') ?? undefined,
  });
  const { year } = queryInput.filter;
  // 목록에서 직접 입력하는 동안만 초안을 둔다. 전체 글 검색과 뒤로 가기는 주소를 따른다.
  const [draft, setDraft] = useState<string | null>(null);
  const searchQuery = draft ?? search ?? '';
  const summaryRef = useRef<HTMLElement>(null);
  const topicRef = useRef<HTMLButtonElement>(null);
  const yearRef = useRef<HTMLButtonElement>(null);
  const divRef = useRef<HTMLDivElement>(null);

  const {
    data,
    isError,
    isFetching,
    isFetchingNextPage,
    isPlaceholderData,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = trpc.post.getPosts.useInfiniteQuery(queryInput, {
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: 1000 * 60 * 5,
    placeholderData: keepPreviousData,
  });

  const posts = useMemo(
    () => data?.pages.flatMap((page) => page.posts) ?? [],
    [data],
  );
  const totalCount = data?.pages[0]?.totalCount ?? posts.length;
  const availableYears = data?.pages[0]?.availableYears ?? [];
  const hasActiveFilters = Boolean(category || search || year);
  const activeFilterCount =
    Number(Boolean(category)) + Number(Boolean(search)) + Number(Boolean(year));
  const visibleTags = useMemo(() => {
    const priorityTags = priorityTagNames
      .map((name) =>
        tags.find((tag) => tag.name.toLowerCase() === name.toLowerCase()),
      )
      .filter((tag): tag is TagResponse => Boolean(tag));
    const activeTag = category
      ? tags.find((tag) => tag.name === category)
      : undefined;
    if (activeTag && !priorityTags.some((tag) => tag.id === activeTag.id)) {
      return [...priorityTags.slice(0, 8), activeTag];
    }
    return priorityTags.slice(0, 9);
  }, [category, tags]);

  // 주소가 바뀌기 전에 두 조건을 연달아 지워도 첫 요청에서 지운 조건이 돌아오지 않게 한다.
  const pendingParams = useRef<URLSearchParams | null>(null);
  const [isNavigating, navigate] = useTransition();
  useEffect(() => {
    if (!isNavigating) pendingParams.current = null;
  }, [isNavigating, searchParams]);

  const updateFilters = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(
        pendingParams.current ?? searchParams.toString(),
      );
      Object.entries(updates).forEach(([name, value]) => {
        if (value) {
          params.set(name, value);
        } else {
          params.delete(name);
        }
      });
      pendingParams.current = params;
      const query = params.toString();
      navigate(() => {
        router.replace(pathname + (query ? `?${query}` : ''), {
          scroll: false,
        });
      });
      return params;
    },
    [searchParams, pathname, router],
  );

  useEffect(() => {
    if (draft === null) return;

    const timer = setTimeout(() => {
      startTransition(() => {
        updateFilters({ q: draft || null });
        setDraft(null);
      });
    }, 250);

    // 주소가 바뀌기 전에 대기 중인 입력이 새 검색이나 방문 기록 이동을 덮지 않게 한다.
    const discard = () => {
      clearTimeout(timer);
      setDraft(null);
    };
    const onSubmit = (event: SubmitEvent) => {
      if (
        event.target instanceof HTMLFormElement &&
        event.target.role === 'search'
      )
        discard();
    };
    document.addEventListener('submit', onSubmit, true);
    window.addEventListener('popstate', discard);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('submit', onSubmit, true);
      window.removeEventListener('popstate', discard);
    };
  }, [draft, updateFilters]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const active = document.activeElement as HTMLElement | null;
      if (
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      document.getElementById('blog-search')?.focus();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleCategoryFilter = (nextCategory: string | null) => {
    updateFilters({
      category: nextCategory === category ? null : nextCategory,
    });
  };

  const handleYearFilter = (nextYear: string | null) => {
    updateFilters({ year: nextYear === year ? null : nextYear });
  };

  const removeCondition = (key: 'category' | 'year') => {
    const remaining = updateFilters({ [key]: null });
    const next = remaining.get('category')
      ? topicRef.current
      : remaining.get('year')
        ? yearRef.current
        : null;
    (next ?? summaryRef.current)?.focus();
  };

  const handleSearchClear = () => {
    setDraft(null);
    updateFilters({ q: null });
  };

  const handleClearFilters = () => {
    setDraft(null);
    pendingParams.current = new URLSearchParams();
    navigate(() => router.replace(pathname, { scroll: false }));
  };

  const curatedPaths = useMemo(
    () => [
      {
        key: 'start',
        title: t('pathStartTitle'),
        category: null,
      },
      {
        key: 'source',
        title: t('pathSourceTitle'),
        category: 'source-code',
      },
      {
        key: 'performance',
        title: t('pathPerformanceTitle'),
        category: 'performance',
      },
      {
        key: 'testing',
        title: t('pathTestingTitle'),
        category: 'testing',
      },
    ],
    [t],
  );

  const handleIntersection = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [entry] = entries;
      if (
        entry.isIntersecting &&
        hasNextPage &&
        !isFetching &&
        !isPlaceholderData
      ) {
        fetchNextPage();
      }
    },
    [hasNextPage, isFetching, isPlaceholderData, fetchNextPage],
  );

  useEffect(() => {
    const currentRef = divRef.current;
    if (!currentRef) return;

    const observer = new IntersectionObserver(handleIntersection, {
      root: null,
      rootMargin: '200px',
      threshold: 0,
    });

    observer.observe(currentRef);

    return () => {
      observer.disconnect();
    };
  }, [handleIntersection]);

  const handleLoadMore = () => {
    if (hasNextPage && !isFetching && !isPlaceholderData) {
      fetchNextPage();
    }
  };

  return (
    <div
      data-archive={studio || undefined}
      className="mx-auto max-w-[960px] py-6 sm:py-10"
    >
      {studio && (
        <div className="studio-banner">
          <Constellation shape="archive" />
          <span>{t('eyebrow')}</span>
        </div>
      )}
      <h1 className="text-foreground font-serif text-[1.75rem] leading-[1.25] font-[640] tracking-[-0.025em] break-keep sm:text-[2.5rem]">
        {t('headline')}
      </h1>
      <p className="text-muted-foreground mt-3 hidden max-w-[68ch] text-[15px] leading-[1.55] sm:block">
        {t('description')}
      </p>

      <div className="mt-6">
        <label
          className="mb-2 block text-[13px] font-semibold"
          htmlFor="blog-search"
        >
          {t('searchLabel')}
        </label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
          />
          <Input
            id="blog-search"
            type="search"
            value={searchQuery}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t('searchPlaceholder')}
            className="h-11 rounded-[6px] pr-12 pl-10 text-base shadow-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={handleSearchClear}
              aria-label={t('clearSearch')}
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute top-0 right-0 inline-flex size-11 items-center justify-center rounded-[6px] focus-visible:ring-2 focus-visible:outline-none"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 right-4 hidden -translate-y-1/2 text-xs sm:inline"
            >
              /
            </kbd>
          )}
        </div>
      </div>

      <details className="group ledger-details mt-3">
        <summary
          ref={summaryRef}
          className="focus-visible:ring-ring flex min-h-11 w-fit cursor-pointer list-none items-center gap-3 rounded-[6px] text-sm marker:hidden focus-visible:ring-2 focus-visible:outline-none"
        >
          <span>{t('filters')}</span>
          {activeFilterCount > 0 && (
            <span className="text-muted-foreground text-xs">
              {t('activeCount', { count: activeFilterCount })}
            </span>
          )}
          <ChevronDown
            aria-hidden="true"
            className="size-4 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
          />
        </summary>
        <div className="space-y-5 pt-3 pb-5">
          <div>
            <p className="text-muted-foreground mb-1 text-xs">{t('paths')}</p>
            <div className="flex flex-wrap gap-1">
              {curatedPaths.map((path) => (
                <TopicOption
                  key={path.key}
                  group="archive-path"
                  label={path.title}
                  selected={path.category === (category || null)}
                  onSelect={() => handleCategoryFilter(path.category)}
                />
              ))}
            </div>
          </div>
          <div>
            <p className="text-muted-foreground mb-1 text-xs">{t('topic')}</p>
            <div className="flex flex-wrap gap-1">
              <TopicOption
                group="archive-topic"
                label={t('all')}
                selected={!category}
                onSelect={() => handleCategoryFilter(null)}
              />
              {visibleTags.map((tag) => (
                <TopicOption
                  key={tag.id}
                  group="archive-topic"
                  label={getTagLabel(tag.name)}
                  selected={category === tag.name}
                  onSelect={() => handleCategoryFilter(tag.name)}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <label
              className="text-muted-foreground text-xs"
              htmlFor="blog-year"
            >
              {t('year')}
            </label>
            <Select
              value={year ?? 'all'}
              onValueChange={(value) =>
                handleYearFilter(value === 'all' ? null : value)
              }
            >
              <SelectTrigger
                id="blog-year"
                className="min-w-[100px] rounded-[6px] shadow-none"
              >
                <SelectValue placeholder={t('all')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('all')}</SelectItem>
                {availableYears.map((yearOption) => (
                  <SelectItem key={yearOption} value={yearOption}>
                    {yearOption}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </details>

      <div className="mt-3 flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1">
        <h2
          className="text-muted-foreground mr-1 text-sm tabular-nums"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {isFetching && !isFetchingNextPage ? (
            t('loading')
          ) : (
            <ResultCount count={totalCount} />
          )}
        </h2>
        {category && (
          <button
            type="button"
            ref={topicRef}
            aria-label={t('clearTopic', { topic: getTagLabel(category) })}
            className={clearCondition}
            onClick={() => removeCondition('category')}
          >
            <span className="truncate">{getTagLabel(category)}</span>
            <X aria-hidden size={14} className="shrink-0" />
          </button>
        )}
        {year && (
          <button
            type="button"
            ref={yearRef}
            aria-label={t('clearYear', { year })}
            className={clearCondition}
            onClick={() => removeCondition('year')}
          >
            <span className="truncate">{year}</span>
            <X aria-hidden size={14} className="shrink-0" />
          </button>
        )}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            onClick={handleClearFilters}
            className="ml-auto h-11 text-sm"
          >
            {t('clearAll')}
          </Button>
        )}
      </div>

      {isError && (
        <section className="py-6" role="alert">
          <h2 className="font-semibold">{t('loadPostsError')}</h2>
          <Button variant="outline" onClick={() => refetch()} className="mt-3">
            {t('retry')}
          </Button>
        </section>
      )}
      {isFetching && posts.length === 0 && (
        <LoadingRows label={t('loading')} count={4} />
      )}
      <ul aria-busy={isFetching && !isFetchingNextPage}>
        {posts.map((post, index) => (
          <PostRow
            showYear={
              studio &&
              (!index ||
                new Date(posts[index - 1].createdAt).getFullYear() !==
                  new Date(post.createdAt).getFullYear())
            }
            key={post.id}
            post={post}
            locale={locale}
            dateLocale={dateLocale}
          />
        ))}
      </ul>
      {!isError && !isFetching && posts.length === 0 && (
        <section className="py-12 text-center">
          <Search
            aria-hidden="true"
            className="text-muted-foreground mx-auto mb-4 size-8"
          />
          <h2 className="text-lg font-semibold">{t('noPostsTitle')}</h2>
          <p className="text-muted-foreground mt-2 text-sm">
            {t('noPostsDescription')}
          </p>
          {hasActiveFilters && (
            <Button
              variant="outline"
              onClick={
                search && !category && !year
                  ? handleSearchClear
                  : handleClearFilters
              }
              className="mt-5"
            >
              {search && !category && !year
                ? t('clearSearch')
                : t('clearAllFilters')}
            </Button>
          )}
        </section>
      )}
      {hasNextPage && <div className="h-1" ref={divRef} aria-hidden="true" />}
      {isFetchingNextPage && <LoadingRows label={t('loading')} count={2} />}
      {hasNextPage && !isFetchingNextPage && (
        <button
          type="button"
          onClick={handleLoadMore}
          disabled={isFetching || isPlaceholderData}
          aria-label={t('loadMoreAria')}
          className={cn(inkLink, 'mt-6 min-h-11 disabled:opacity-50')}
        >
          {t('loadMore')}
          <ChevronDown aria-hidden="true" className="size-4" />
        </button>
      )}
    </div>
  );
};

const clearCondition =
  'press bg-muted text-foreground hover:text-accent-ink focus-visible:ring-ring inline-flex min-h-11 max-w-full items-center gap-1 rounded-[6px] px-2 text-sm focus-visible:ring-2 focus-visible:outline-none';

function TopicOption({
  group,
  label,
  selected,
  onSelect,
}: {
  group: string;
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'press focus-visible:ring-ring relative min-h-11 rounded-[6px] px-3 text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset',
        selected
          ? 'bg-muted text-foreground'
          : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {label}
      {studio && selected && (
        <SelectionMark
          group={group}
          className="bg-accent-ink absolute inset-x-3 bottom-1 h-0.5"
        />
      )}
    </button>
  );
}

function ResultCount({ count }: { count: number }) {
  const t = useTranslations('blog');
  const label = t('resultCount', { count });
  if (!studio) return label;

  // 자릿수가 바뀌어도 일의 자리는 이전 값에 이어서 움직인다.
  return (
    <>
      <span className="sr-only">{label}</span>
      <span aria-hidden="true">
        {Array.from(label, (char, index) =>
          /[0-9]/.test(char) ? (
            <span className="result-digit" key={label.length - index}>
              <span style={{ translate: `0 -${Number(char) * 10}%` }} />
            </span>
          ) : (
            char
          ),
        )}
      </span>
    </>
  );
}

function PostRow({
  showYear,
  post,
  locale,
  dateLocale,
}: {
  showYear: boolean;
  post: PostResponse;
  locale: AppLocale;
  dateLocale: Locale;
}) {
  const t = useTranslations('blog');
  return (
    <li className="overflow-hidden">
      {showYear && (
        <h2 className="studio-year">
          {new Date(post.createdAt).getFullYear()}
        </h2>
      )}
      <PostLink
        postSlug={post.slug}
        href={`/post/${post.slug}`}
        className="group focus-visible:ring-ring active:bg-muted/40 block rounded-[6px] py-5 focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
      >
        <h3 className="group-hover:text-accent-ink line-clamp-2 font-serif text-xl leading-[1.4] font-semibold tracking-[-0.015em] break-keep transition-colors duration-150 sm:text-2xl">
          {post.title}
        </h3>
        <p className="text-muted-foreground mt-2 line-clamp-2 text-[15px] leading-[1.55]">
          {post.description}
        </p>
        <p className="text-muted-foreground mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums">
          <time dateTime={new Date(post.createdAt).toISOString()}>
            {format(
              new Date(post.createdAt),
              locale === 'ko' ? 'yyyy.MM.dd' : 'MMM d, yyyy',
              { locale: dateLocale },
            )}
          </time>
          <span>{t('readTime', { minutes: post.readingTime })}</span>
          {post.tags.slice(0, 3).map((tag) => (
            <span key={tag.id}>{getTagLabel(tag.name)}</span>
          ))}
        </p>
      </PostLink>
    </li>
  );
}

function LoadingRows({ label, count }: { label: string; count: number }) {
  return (
    <div role="status" aria-label={label}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="space-y-3 py-5">
          <div className="skeleton-shimmer h-6 w-4/5 rounded-sm" />
          <div className="skeleton-shimmer h-4 w-full rounded-sm" />
          <div className="skeleton-shimmer h-3 w-40 rounded-sm" />
        </div>
      ))}
    </div>
  );
}
