import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { BlogListServer } from '@/components/blog/blog-list.server';
import { Container } from '@/components/ui/container';
import { isAppLocale } from '@/i18n/routing';
import {
  getAlternates,
  getOpenGraphLocale,
  localizedPath,
  toAbsoluteUrl,
} from '@/i18n/seo';
import { parsePostListFilter } from '@/lib/post-query';
import { commonOpenGraph } from '@/meta/open-graph';
import { pageRobots } from '@/meta/robots';

// 검색과 필터를 적용한 글 링크를 첫 응답에 모두 담는다.
export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const safeLocale = isAppLocale(locale) ? locale : 'ko';
  const t = await getTranslations({ locale: safeLocale, namespace: 'meta' });

  return {
    title: 'Blog',
    description: t('blogDescription'),
    keywords:
      safeLocale === 'ko'
        ? [
            '기술 블로그',
            '프론트엔드 개발',
            'React 블로그',
            'TypeScript 블로그',
            'Next.js 튜토리얼',
            '웹 개발 블로그',
            '김영훈 블로그',
            'joseph0926',
          ]
        : [
            'technical blog',
            'frontend engineering',
            'React blog',
            'TypeScript blog',
            'Next.js blog',
            'web performance',
            'joseph0926',
          ],
    alternates: getAlternates(safeLocale, '/blog'),
    openGraph: {
      ...commonOpenGraph,
      title: t('blogTitle'),
      description: t('blogDescription'),
      url: toAbsoluteUrl(localizedPath(safeLocale, '/blog')),
      type: 'website',
      locale: getOpenGraphLocale(safeLocale),
      images: [
        {
          url: 'https://www.joseph0926.com/logo/logo.webp',
          width: 1200,
          height: 630,
          alt:
            safeLocale === 'ko'
              ? '김영훈 기술 블로그'
              : 'Younghoon Kim frontend engineering blog',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: t('blogTitle'),
      description: t('blogDescription'),
      images: ['/logo/logo.webp'],
    },
    robots: pageRobots.blogList,
  };
}

export default async function BlogPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    category?: string | string[];
    q?: string | string[];
    year?: string | string[];
  }>;
}) {
  const { locale } = await params;
  const safeLocale = isAppLocale(locale) ? locale : 'ko';
  const filter = parsePostListFilter(await searchParams);

  return (
    <Container as="section" size="lg" className="relative min-h-[70vh]">
      <BlogListServer locale={safeLocale} filter={filter} />
    </Container>
  );
}
