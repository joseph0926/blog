import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { RelatedPosts } from '@/components/post/related-posts';

vi.mock('@/mdx/related-posts.json', () => ({
  default: { selected: ['fourth', 'second'], hidden: [] },
}));
vi.mock('@/services/post-backlinks', () => ({
  getPostBacklinks: async () => new Set(['third', 'second', 'first', 'fourth']),
}));
vi.mock('@/components/post/post-navigation', () => ({
  PostLink: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

const posts = ['first', 'second', 'third', 'fourth'].map((slug, index) => ({
  slug,
  title: slug,
  createdAt: new Date(2026, 11, 10 - index),
}));

test('직접 지정한 순서를 유지하고 인용한 글은 중복 없이 최신순으로 채운다', async () => {
  const selected = await RelatedPosts({
    posts,
    slug: 'selected',
    locale: 'ko',
  });
  const html = renderToStaticMarkup(selected);
  expect(html).toContain('관련 글');
  expect(html).toContain('이 글을 인용한 글');
  expect(html.match(/href="[^"]+"/g)).toEqual([
    'href="/post/fourth"',
    'href="/post/second"',
    'href="/post/first"',
  ]);
});

test('지정하지 않은 글은 최근 세 편을 표시하고 빈 배열은 자동 연결도 끈다', async () => {
  const automatic = await RelatedPosts({ posts, slug: 'other', locale: 'en' });
  const html = renderToStaticMarkup(automatic);
  expect(html).toContain('Posts that cite this article');
  expect(html).not.toContain('Related posts');
  expect(html.match(/href="[^"]+"/g)).toEqual([
    'href="/post/first"',
    'href="/post/second"',
    'href="/post/third"',
  ]);
  expect(
    await RelatedPosts({ posts, slug: 'hidden', locale: 'en' }),
  ).toBeNull();
});
