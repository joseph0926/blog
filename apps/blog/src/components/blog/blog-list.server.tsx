import { unstable_cache } from 'next/cache';
import type { AppLocale } from '@/i18n/routing';
import {
  filterPosts,
  getPostTags,
  type PostListFilter,
} from '@/lib/post-query';
import { getAllPosts } from '@/services/post.service';
import { BlogList } from './blog-list';

type BlogListServerProps = {
  locale: AppLocale;
  filter: PostListFilter;
};

export async function BlogListServer({ locale, filter }: BlogListServerProps) {
  const posts = await unstable_cache(
    () => getAllPosts(locale),
    ['archive', locale],
    { tags: [`all-posts-${locale}`], revalidate: 300 },
  )();
  const results = filterPosts(posts, filter);

  return <BlogList tags={getPostTags(posts)} filter={filter} {...results} />;
}
