import type { AppLocale } from '@/i18n/routing';

export const SECTION_LABELS = {
  ko: { measurements: '작업 기록', projects: '프로젝트', career: '경력' },
  en: { measurements: 'Work notes', projects: 'Projects', career: 'Career' },
} satisfies Record<AppLocale, Record<string, string>>;
