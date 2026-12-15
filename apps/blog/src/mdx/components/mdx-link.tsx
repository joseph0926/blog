import NextLink from 'next/link';
import type { ComponentPropsWithoutRef } from 'react';
import { getPathname } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';

type MdxLinkProps = ComponentPropsWithoutRef<'a'> & { locale: AppLocale };

const isInternalPath = (href: string) =>
  href.startsWith('/') && !href.startsWith('//') && !href.startsWith('/api');

export function MdxLink({ href, locale, ...props }: MdxLinkProps) {
  if (typeof href === 'string' && isInternalPath(href)) {
    return <NextLink href={getPathname({ locale, href })} {...props} />;
  }

  return <a href={href} {...props} />;
}
