import {
  getRedirectUrl,
  getRewrittenUrl,
} from 'next/experimental/testing/server';
import { NextRequest } from 'next/server';
import { proxy } from '@/proxy';

const origin = 'https://www.joseph0926.com';
const post = '/post/2026-12-15-why-i-removed-lastframe';

describe.each(['/', '/blog?year=2026', '/about', post])(
  '%s 주소에 따른 언어 선택',
  (path) => {
    it.each([
      ['해외에서 접속해도', { 'x-vercel-ip-country': 'US' }],
      ['영어를 선택한 적이 있어도', { cookie: 'NEXT_LOCALE=en' }],
    ] as const)('%s 한국어 주소는 한국어로 열린다', (_, headers) => {
      const response = proxy(new NextRequest(origin + path, { headers }));

      expect(getRedirectUrl(response)).toBeNull();
      expect(getRewrittenUrl(response)).toBe(
        origin + '/ko' + (path === '/' ? '' : path),
      );
    });

    it('한국어를 선택한 적이 있어도 영어 주소는 영어로 열린다', () => {
      const url = origin + '/en' + (path === '/' ? '' : path);
      const request = new NextRequest(url, {
        headers: { cookie: 'NEXT_LOCALE=ko' },
      });
      const response = proxy(request);

      expect(getRedirectUrl(response)).toBeNull();
      expect(getRewrittenUrl(response) ?? request.url).toBe(url);
    });
  },
);
