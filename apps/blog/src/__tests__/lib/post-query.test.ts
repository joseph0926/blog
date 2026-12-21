import { filterPosts, parsePostListFilter } from '@/lib/post-query';
import type { PostResponse } from '@/types/post.type';

describe('lib/post-query를 테스트합니다.', () => {
  describe('parsePostListFilter 함수를 테스트합니다.', () => {
    it('q 파라미터를 search로 매핑하고 category/year는 그대로 둬야합니다.', () => {
      expect(
        parsePostListFilter({ category: 'react', q: 'cache', year: '2025' }),
      ).toEqual({ category: 'react', search: 'cache', year: '2025' });
    });

    it('값이 없으면 undefined여야합니다.', () => {
      expect(parsePostListFilter({})).toEqual({
        category: undefined,
        search: undefined,
        year: undefined,
      });
    });

    it('배열로 들어오면 첫 값을 써야합니다.', () => {
      expect(parsePostListFilter({ category: ['react', 'nextjs'] })).toEqual({
        category: 'react',
        search: undefined,
        year: undefined,
      });
    });
  });

  it('잘못된 연도는 필터에서 제외한다', () => {
    expect(parsePostListFilter({ year: '20' }).year).toBeUndefined();
    expect(parsePostListFilter({ year: 'abcd' }).year).toBeUndefined();
    expect(parsePostListFilter({ year: '2025' }).year).toBe('2025');
  });

  it('글 수를 제한하지 않고 연도 선택 전의 검색 결과에서 연도 목록을 만든다', () => {
    const posts: PostResponse[] = Array.from({ length: 105 }, (_, index) => ({
      id: String(index),
      slug: String(index),
      title: '실험',
      description: 'React 상태 변경',
      tags: [{ id: 'test', name: 'Testing' }],
      thumbnail: null,
      readingTime: 1,
      createdAt: new Date(index === 104 ? '2025-06-01' : '2026-06-01'),
    }));

    expect(filterPosts(posts).posts).toHaveLength(105);
    expect(
      filterPosts(posts, {
        category: 'testing',
        search: ' REACT ',
        year: '2025',
      }),
    ).toEqual({
      posts: [posts[104]],
      availableYears: ['2026', '2025'],
    });
    expect(filterPosts(posts, { category: 'css' }).posts).toHaveLength(0);
  });
});
