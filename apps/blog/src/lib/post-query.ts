import type { PostResponse } from '@/types/post.type';

export type PostListFilter = {
  category?: string;
  search?: string;
  year?: string;
};

function first(value?: string | string[]): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parsePostListFilter(params: {
  category?: string | string[];
  q?: string | string[];
  year?: string | string[];
}): PostListFilter {
  const year = first(params.year);
  return {
    category: first(params.category),
    search: first(params.q),
    year: year && /^\d{4}$/.test(year) ? year : undefined,
  };
}

export function filterPosts<T extends PostResponse>(
  posts: T[],
  filter: PostListFilter = {},
) {
  const category = filter.category?.toLowerCase();
  const search = filter.search?.trim().toLowerCase();
  const matches = posts.filter(
    (post) =>
      (!category ||
        post.tags.some((tag) => tag.name.toLowerCase() === category)) &&
      (!search ||
        post.title.toLowerCase().includes(search) ||
        post.description.toLowerCase().includes(search)),
  );

  // 다른 연도도 바로 선택할 수 있게 주제와 검색어만 적용한 결과에서 연도를 구한다.
  const yearOf = (post: T) => new Date(post.createdAt).getFullYear().toString();
  const availableYears = Array.from(new Set(matches.map(yearOf)));
  return {
    posts: filter.year
      ? matches.filter((post) => yearOf(post) === filter.year)
      : matches,
    availableYears,
  };
}

export function getPostTags(posts: PostResponse[]) {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const { name } of post.tags) {
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  }
  return Array.from(counts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, count]) => ({ id: name, name, count }));
}
