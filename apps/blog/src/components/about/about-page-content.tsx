import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { SectionDial } from '@/components/dial/section-dial';
import { studio } from '@/components/studio/enabled';
import { Player } from '@/components/studio/player';
import { INFO } from '@/constants/info';
import type { AppLocale } from '@/i18n/routing';
import { type Measurement, MeasureReel } from './measure-reel';

const careerIds = ['ea', 'nhn', 'pandora'] as const;

const measurementIds = ['calls', 'prs', 'booking', 'verification'] as const;

const prSources = [
  {
    key: 'query-1',
    project: 'TanStack Query',
    id: '#8641',
    href: 'https://github.com/TanStack/query/pull/8641',
    titleKey: 'openSource.groups.query.pr1Title',
    descKey: 'openSource.groups.query.pr1Desc',
  },
  {
    key: 'query-2',
    project: 'TanStack Query',
    id: '#9592',
    href: 'https://github.com/TanStack/query/pull/9592',
    titleKey: 'openSource.groups.query.pr2Title',
    descKey: 'openSource.groups.query.pr2Desc',
  },
  {
    key: 'router-5',
    project: 'React Router',
    id: '#14687',
    href: 'https://github.com/remix-run/react-router/pull/14687',
    titleKey: 'openSource.groups.router.pr5Title',
    descKey: 'openSource.groups.router.pr5Desc',
  },
] as const;

const chapterIds = {
  intro: 'about-intro',
  measurements: 'measurements',
  project: 'about-focus',
  career: 'about-career',
  openSource: 'about-open-source',
  stack: 'about-stack',
  connect: 'about-connect',
} as const;

function Chapter({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="scroll-mt-20 pt-12 sm:pt-28"
    >
      <h2
        id={`${id}-heading`}
        className="text-foreground font-serif text-[2rem] leading-[1.25] font-semibold tracking-[-0.025em]"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * about은 노트의 표지다 (ADR 0006). 왼쪽 여백의 장 다이얼이 글 상세와 같은 규칙으로 돌고,
 * 작업 기록은 홈 질문 다이얼과 같은 릴로 한 건씩 가운데에 온다. 나머지 장은 움직이지 않는다.
 */
export async function AboutPageContent({ locale }: { locale: AppLocale }) {
  const t = await getTranslations({ locale, namespace: 'about' });

  const measurements: Measurement[] = measurementIds.map((id) => ({
    id,
    from: t(`reel.items.${id}.from`),
    to: t(`reel.items.${id}.to`),
    caption: t(`reel.items.${id}.caption`),
    source: t(`reel.items.${id}.source`),
    sourceHref: id === 'calls' ? prSources[0].href : undefined,
  }));

  const profileFacts = [
    { label: t('profileFacts.location'), value: t('meta.location') },
    { label: t('profileFacts.active'), value: t('meta.activeSince') },
    { label: t('profileFacts.openSource'), value: t('meta.openSourceTotal') },
    { label: t('profileFacts.stack'), value: t('profileFacts.stackValue') },
  ];

  const career = careerIds.map((id) => ({
    id,
    period: t(`experience.items.${id}.period`),
    company: t(`experience.items.${id}.company`),
    role: t(`experience.items.${id}.role`),
    paragraphs: [
      t(`experience.items.${id}.highlight1`),
      t(`experience.items.${id}.highlight2`),
      t(`experience.items.${id}.highlight3`),
    ],
  }));

  const prs = prSources.map(({ titleKey, descKey, ...pr }) => ({
    ...pr,
    title: t(titleKey),
    desc: t(descKey),
  }));

  const stackGroups = [
    {
      label: t('stack.groups.core'),
      items: ['React', 'TypeScript', 'Next.js'],
    },
    {
      label: t('stack.groups.state'),
      items: ['TanStack Query', 'React Router', 'Zustand'],
    },
    {
      label: t('stack.groups.quality'),
      items: ['Vite', 'Vitest', 'Playwright', 'ESLint'],
    },
    {
      label: t('stack.groups.backend'),
      items: ['Node', 'Fastify', 'Prisma', 'tRPC'],
    },
  ];

  const connectLinks = [
    { href: INFO.GITHUB, label: 'GitHub' },
    { href: INFO.LINKEDIN, label: 'LinkedIn' },
    { href: 'mailto:joseph0926.dev@gmail.com', label: t('connect.email') },
  ];

  const chapters = [
    { id: chapterIds.intro, label: t('index.intro') },
    { id: chapterIds.measurements, label: t('reel.label') },
    { id: chapterIds.project, label: t('project.heading') },
    { id: chapterIds.career, label: t('experience.title') },
    { id: chapterIds.openSource, label: t('openSource.heading') },
    { id: chapterIds.stack, label: t('stack.heading') },
    { id: chapterIds.connect, label: t('connect.heading') },
  ];

  return (
    <div
      data-portfolio={studio || undefined}
      className="mx-auto max-w-[1260px] px-4 pb-32"
    >
      <section
        aria-labelledby="about-cover-title"
        className="flex flex-col justify-center pt-10 pb-4 sm:min-h-[70svh] sm:py-16"
      >
        {studio && (
          <>
            <div className="press-line">
              <span>YOUNGHOON KIM</span>
              <span>
                {t('meta.location')} / {t('meta.activeSince')}
              </span>
            </div>
            <Player turntable />
          </>
        )}
        <h1
          id="about-cover-title"
          className="text-foreground font-serif text-[clamp(3rem,11vw,9rem)] leading-none font-[640] tracking-[-0.04em]"
        >
          {t('profile.name')}
          {studio && <span aria-hidden="true">.</span>}
        </h1>
        <p className="text-muted-foreground mt-6 font-serif text-[clamp(1.5rem,3vw,2.5rem)] leading-[1.2] font-[250] tracking-[-0.02em]">
          {t('profile.role')}
        </p>
        <p className="mt-6 max-w-[38em] text-base leading-[1.7] break-keep">
          {t('coverIntro')}
        </p>
        <nav aria-label={t('quickNavigation')} className="mt-8">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {chapters
              .filter(({ id }) =>
                [
                  chapterIds.measurements,
                  chapterIds.project,
                  chapterIds.career,
                  chapterIds.openSource,
                  chapterIds.connect,
                ].some((target) => target === id),
              )
              .map((chapter) => (
                <li key={chapter.id}>
                  <a
                    href={`#${chapter.id}`}
                    className="hover:text-accent-ink focus-visible:outline-ring inline-flex min-h-11 items-center rounded-sm text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
                  >
                    {chapter.label}
                    {studio && <span aria-hidden="true">↓</span>}
                  </a>
                </li>
              ))}
          </ul>
        </nav>
      </section>

      <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-16">
        <SectionDial items={chapters} label={t('index.label')} />

        <div className="min-w-0">
          {studio && (
            <div className="bio-strip" aria-hidden="true">
              EA Korea <i>✳</i> NHN <i>✳</i> TanStack Query <i>✳</i> React
              Router
            </div>
          )}
          <Chapter id={chapterIds.intro} title={t('index.intro')}>
            <div className="mt-8 grid gap-10 md:grid-cols-[minmax(0,1fr)_15rem]">
              <p className="text-foreground max-w-[34em] text-xl leading-[1.7] break-keep">
                {t('intro')}
              </p>
              <dl className="grid content-start gap-4">
                {profileFacts.map((fact) => (
                  <div key={fact.label}>
                    <dt className="text-muted-foreground text-sm">
                      {fact.label}
                    </dt>
                    <dd className="text-foreground mt-0.5 text-[15px]">
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </Chapter>

          <MeasureReel
            id={chapterIds.measurements}
            title={t('reel.label')}
            items={measurements}
          />

          <Chapter id={chapterIds.project} title={t('project.heading')}>
            <div className="text-foreground mt-8 max-w-[38em] space-y-4 text-[17px] leading-[1.75] break-keep">
              <p>{t('project.intro')}</p>
              <p>{t('project.click')}</p>
              <p>{t('project.preview')}</p>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
              <a
                href="https://github.com/joseph0926/lastframe"
                className="hover:text-accent-ink focus-visible:outline-ring rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                {t('project.code')}
              </a>
              <a
                href="https://github.com/joseph0926/lastframe/blob/main/bench/stillfold-revisit/README.md"
                className="hover:text-accent-ink focus-visible:outline-ring rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                {t('project.results')}
              </a>
            </div>
          </Chapter>

          <Chapter id={chapterIds.career} title={t('experience.title')}>
            <ol className="mt-10 space-y-16">
              {career.map((entry) => (
                <li key={entry.id}>
                  <p className="text-muted-foreground text-sm tabular-nums">
                    {entry.period}
                  </p>
                  <h3 className="text-foreground mt-2 font-serif text-[1.625rem] leading-[1.3] font-semibold tracking-[-0.02em]">
                    {entry.company}
                    <span className="text-muted-foreground ml-3 font-sans text-base font-normal tracking-normal">
                      {entry.role}
                    </span>
                  </h3>
                  <div className="mt-4 max-w-[38em] space-y-3">
                    {entry.paragraphs.map((paragraph, index) => (
                      <p
                        key={paragraph}
                        className={
                          index === 0
                            ? 'text-foreground text-[17px] leading-[1.75]'
                            : 'text-foreground/80 text-[15.5px] leading-[1.75]'
                        }
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </Chapter>

          <Chapter id={chapterIds.openSource} title={t('openSource.heading')}>
            <p className="text-foreground/85 mt-6 max-w-[38em] text-[17px] leading-[1.75]">
              {t('openSource.lead')}
            </p>
            <ol className="mt-10 space-y-8">
              {prs.map((pr) => (
                <li key={pr.key} className="max-w-[38em]">
                  <p className="text-muted-foreground text-sm">
                    <a
                      href={pr.href}
                      className="hover:text-accent-ink focus-visible:outline-ring rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
                    >
                      {pr.project} {pr.id}
                    </a>
                  </p>
                  <h3 className="text-foreground mt-1 font-serif text-xl leading-[1.4] font-semibold tracking-[-0.015em]">
                    {pr.title}
                  </h3>
                  <p className="text-foreground/80 mt-2 text-[15.5px] leading-[1.75]">
                    {pr.desc}
                  </p>
                </li>
              ))}
            </ol>
            <h3 className="text-foreground mt-14 font-serif text-xl font-semibold tracking-[-0.015em]">
              {t('openSource.projectsHeading')}
            </h3>
            <p className="text-foreground/80 mt-3 max-w-[38em] text-[15.5px] leading-[1.75]">
              {t('openSource.mentoring')}
            </p>
          </Chapter>

          <Chapter id={chapterIds.stack} title={t('stack.heading')}>
            <dl className="mt-8 grid gap-x-10 gap-y-4 sm:grid-cols-2">
              {stackGroups.map((group) => (
                <div key={group.label}>
                  <dt className="text-muted-foreground text-sm">
                    {group.label}
                  </dt>
                  <dd className="text-foreground mt-0.5 text-[15px]">
                    {group.items.join(', ')}
                  </dd>
                </div>
              ))}
            </dl>
          </Chapter>

          <Chapter id={chapterIds.connect} title={t('connect.heading')}>
            <p className="text-foreground/85 mt-6 max-w-[34em] text-[17px] leading-[1.75]">
              {t('connect.description')}
            </p>
            <ul className="mt-8 flex flex-wrap gap-x-10 gap-y-3">
              {connectLinks.map((link) => {
                const external = !link.href.startsWith('mailto');
                return (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      target={external ? '_blank' : undefined}
                      rel={external ? 'noopener noreferrer' : undefined}
                      className="text-foreground hover:text-accent-ink focus-visible:ring-ring rounded-sm font-serif text-[1.75rem] font-semibold tracking-[-0.02em] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:outline-none"
                    >
                      {link.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </Chapter>
        </div>
      </div>
    </div>
  );
}
