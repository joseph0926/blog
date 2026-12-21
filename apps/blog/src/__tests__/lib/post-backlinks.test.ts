import { buildBacklinks } from '@/services/post-backlinks';

test('본문에서 직접 연결한 글만 역으로 찾고 같은 출처는 한 번만 표시한다', async () => {
  const index = await buildBacklinks([
    { slug: '이전-글', source: '이전 기록' },
    {
      slug: 'next',
      source: [
        '[첫 링크](/post/이전-글#result)',
        '[다른 언어][earlier]',
        '',
        '[earlier]: /en/post/이전-글/?ref=next',
        '',
        '[자기 자신](/post/next)',
        '[없는 글](/post/missing)',
      ].join('\n'),
    },
    {
      slug: 'reference',
      source: '[실험][ref]\n\n[ref]: /ko/post/이전-글',
    },
    {
      slug: 'html',
      source: '<a href="https://www.joseph0926.com/post/이전-글">기록</a>',
    },
  ]);

  expect(index.get('이전-글')).toEqual(new Set(['next', 'reference', 'html']));
  expect(index.get('next')?.size).toBe(0);
  expect(index.has('missing')).toBe(false);
});

test('코드, 이미지, 외부 주소와 본문 밖의 링크는 인용으로 처리하지 않는다', async () => {
  const index = await buildBacklinks([
    { slug: 'old', source: '원문' },
    {
      slug: 'examples',
      source: [
        '---',
        'description: "[예시](/post/old)"',
        '---',
        '`[예시](/post/old)`',
        '',
        '~~~md',
        '[예시](/post/old)',
        '~~~',
        '',
        '![그림](/post/old)',
        '[외부](https://example.org/post/old)',
        '[잘못된 주소](/post/%zz)',
        '',
        '[unused]: /post/old',
      ].join('\n'),
    },
  ]);

  expect(index.get('old')?.size).toBe(0);
});

test('글이 추가되거나 마지막 인용이 사라지면 다음 계산에 반영한다', async () => {
  const originals = [{ slug: 'old', source: '원문' }];
  originals.push({ slug: 'new', source: '[기존 글](/post/old)' });
  expect((await buildBacklinks(originals)).get('old')).toEqual(
    new Set(['new']),
  );
  originals[1].source = '수정한 글';
  expect((await buildBacklinks(originals)).get('old')?.size).toBe(0);
});
