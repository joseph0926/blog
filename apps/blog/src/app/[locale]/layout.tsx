import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { SiteDocument } from '@/app/site-document';
import { appLocales, isAppLocale } from '@/i18n/routing';

export { metadata } from '@/app/site-document';

const messageLoaders = {
  ko: () => import('../../../messages/ko.json'),
  en: () => import('../../../messages/en.json'),
} as const;

export function generateStaticParams() {
  return appLocales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!isAppLocale(locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = (await messageLoaders[locale]()).default;

  return (
    <SiteDocument locale={locale}>
      <NextIntlClientProvider key={locale} locale={locale} messages={messages}>
        {children}
      </NextIntlClientProvider>
    </SiteDocument>
  );
}
