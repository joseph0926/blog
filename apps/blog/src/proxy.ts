import type { NextRequest } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { routing } from '@/i18n/routing';

const handleI18nRouting = createMiddleware(routing);
// 이전 언어의 미리 읽기 응답이 방금 선택한 언어를 덮어쓰지 않게 한다.
const handleBackgroundRequest = createMiddleware({
  ...routing,
  localeCookie: false,
});

export function proxy(request: NextRequest) {
  if (
    request.headers.get('sec-fetch-dest') === 'empty' ||
    request.headers.get('purpose') === 'prefetch'
  ) {
    return handleBackgroundRequest(request);
  }
  return handleI18nRouting(request);
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
