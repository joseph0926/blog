import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { isAppLocale, routing } from '@/i18n/routing';

const handleI18nRouting = createMiddleware(routing);
// 이전 언어의 미리 읽기 응답이 방금 선택한 언어를 덮어쓰지 않게 한다.
const handleBackgroundRequest = createMiddleware({
  ...routing,
  localeCookie: false,
});
const localePrefixPattern = /^\/(ko|en)(\/|$)/;

const getCountryCode = (request: NextRequest) => {
  const country =
    request.headers.get('x-vercel-ip-country') ??
    request.headers.get('cf-ipcountry');

  return country?.trim().toUpperCase() || null;
};

const getPreferredLocaleFromCookie = (request: NextRequest) => {
  const locale = request.cookies.get('NEXT_LOCALE')?.value;
  if (!locale || !isAppLocale(locale)) {
    return null;
  }
  return locale;
};

const shouldRedirectToEnglish = ({
  pathname,
  preferredLocale,
  countryCode,
}: {
  pathname: string;
  preferredLocale: 'ko' | 'en' | null;
  countryCode: string | null;
}) => {
  // 공유한 글은 미리보기를 만드는 서버와 독자의 접속 국가에 관계없이 같은 언어로 연다.
  if (localePrefixPattern.test(pathname) || pathname.startsWith('/post/')) {
    return false;
  }

  if (preferredLocale) {
    return preferredLocale === 'en';
  }

  if (!countryCode) {
    return false;
  }

  return countryCode !== 'KR';
};

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const preferredLocale = getPreferredLocaleFromCookie(request);
  const countryCode = getCountryCode(request);

  if (
    shouldRedirectToEnglish({
      pathname,
      preferredLocale,
      countryCode,
    })
  ) {
    const localizedPathname = pathname === '/' ? '/en' : `/en${pathname}`;
    const redirectUrl = `${localizedPathname}${request.nextUrl.search}`;
    return NextResponse.redirect(new URL(redirectUrl, request.url));
  }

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
