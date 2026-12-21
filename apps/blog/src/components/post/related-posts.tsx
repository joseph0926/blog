import { PostLink } from '@/components/post/post-navigation';
import type { AppLocale } from '@/i18n/routing';
import { formatPostDate } from '@/lib/post-format';
import relatedPosts from '@/mdx/related-posts.json';
import type { PostListItem } from '@/services/post.service';
import { getPostBacklinks } from '@/services/post-backlinks';

const relatedBySlug: Record<string, string[]> = relatedPosts;
const relatedLimit = 3;
type Post = Pick<PostListItem, 'slug' | 'title' | 'createdAt'>;

export async function RelatedPosts({
  slug,
  posts,
  locale,
}: {
  slug: string;
  posts: Post[];
  locale: AppLocale;
}) {
  const selected = relatedBySlug[slug];
  if (selected?.length === 0) return null;

  const manual = (selected ?? [])
    .map((target) => posts.find((post) => post.slug === target))
    .filter((post): post is Post => post !== undefined);
  const remaining = Math.max(0, relatedLimit - manual.length);
  const sources = remaining ? await getPostBacklinks(slug) : undefined;
  // 전체 목록은 발행일 내림차순이다. 직접 지정한 글은 한 번만 표시한다.
  const citing = posts
    .filter((post) => sources?.has(post.slug) && !selected?.includes(post.slug))
    .slice(0, remaining);

  if (!manual.length && !citing.length) return null;

  const groups = [
    {
      id: 'related-posts-title',
      heading: locale === 'ko' ? '관련 글' : 'Related posts',
      items: manual,
    },
    {
      id: 'citing-posts-title',
      heading:
        locale === 'ko' ? '이 글을 인용한 글' : 'Posts that cite this article',
      items: citing,
    },
  ];

  return (
    <div className="border-rule mx-auto mt-6 space-y-6 border-t pt-7 sm:w-[85%]">
      {groups.map(({ id, heading, items }) =>
        items.length ? (
          <section key={id} aria-labelledby={id}>
            <h2 id={id} className="text-muted-foreground text-sm">
              {heading}
            </h2>
            <ul className="mt-2">
              {items.map((post) => (
                <li key={post.slug}>
                  <PostLink
                    postSlug={post.slug}
                    href={`/post/${post.slug}`}
                    className="text-foreground hover:text-accent-ink focus-visible:ring-ring flex min-h-11 flex-col gap-1 rounded-sm py-2 focus-visible:ring-2 focus-visible:outline-none"
                  >
                    <span className="font-serif text-lg leading-snug font-semibold break-keep">
                      {post.title}
                    </span>
                    <time
                      dateTime={post.createdAt.toISOString()}
                      className="text-muted-foreground text-sm tabular-nums"
                    >
                      {formatPostDate(post.createdAt, locale)}
                    </time>
                  </PostLink>
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}
    </div>
  );
}
