import {
  getRedirectUrl,
  getRewrittenUrl,
} from 'next/experimental/testing/server';
import { NextRequest } from 'next/server';
import { proxy } from '@/proxy';

const origin = 'https://www.joseph0926.com';
const post = '/post/2026-12-15-why-i-removed-lastframe';

describe('글 주소에 따른 언어 선택', () => {
  it.each([
    ['해외에서 접속해도', { 'x-vercel-ip-country': 'US' }],
    ['영어를 선택한 적이 있어도', { cookie: 'NEXT_LOCALE=en' }],
  ] as const)('%s 한국어 글은 한국어로 열린다', async (_, headers) => {
    const response = await proxy(new NextRequest(origin + post, { headers }));

    expect(getRedirectUrl(response)).toBeNull();
    expect(getRewrittenUrl(response)).toBe(`${origin}/ko${post}`);
  });

  it('한국어를 선택한 적이 있어도 영어 글은 영어로 열린다', async () => {
    const request = new NextRequest(`${origin}/en${post}`, {
      headers: { cookie: 'NEXT_LOCALE=ko' },
    });
    const response = await proxy(request);

    expect(getRedirectUrl(response)).toBeNull();
    expect(getRewrittenUrl(response) ?? request.url).toBe(request.url);
  });

  it.each([
    ['/', { 'x-vercel-ip-country': 'US' }, '/en'],
    ['/blog', { cookie: 'NEXT_LOCALE=en' }, '/en/blog'],
  ] as const)(
    '%s에서는 언어 자동 전환을 유지한다',
    async (path, headers, target) => {
      const response = await proxy(new NextRequest(origin + path, { headers }));

      expect(getRedirectUrl(response)).toBe(origin + target);
    },
  );
});
