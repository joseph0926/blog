import matter from 'gray-matter';
import { Window } from 'happy-dom';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSlugVariant } from './validate-content.mjs';

const origin = 'https://www.joseph0926.com';
const hostname = new URL(origin).hostname;
const locales = ['ko', 'en'];
const pageUrl = (locale, route) =>
  new URL((locale === 'en' ? '/en' : '') + route, origin).href;
const clean = (value) => value?.trim().replace(/\s+/g, ' ');
// 홈 주소 끝의 슬래시는 HTML에서 생략될 수 있다.
const absoluteHref = (link) => URL.parse(link.getAttribute('href'))?.href;

function checkAlternates(node, route, fallback, errors) {
  const languages = fallback ? [...locales, 'x-default'] : locales;
  const links = node.querySelectorAll('[rel="alternate"][hreflang]');
  if (
    links.length !== languages.length ||
    languages.some(
      (language) =>
        !Array.from(links).some(
          (link) =>
            link.getAttribute('hreflang') === language &&
            absoluteHref(link) === pageUrl(language, route),
        ),
    )
  ) {
    errors.push('언어별 대체 주소(hreflang)가 일치하지 않습니다.');
  }
}

export function checkSitemap(doc, pages) {
  const errors = [];
  const remaining = new Map(pages.map((page) => [page.url, page]));
  for (const node of doc.querySelectorAll('url')) {
    const loc = node.querySelector('loc')?.textContent.trim();
    const page = remaining.get(loc);
    if (!page) {
      errors.push('사이트맵에 알 수 없거나 중복된 주소가 있습니다.');
      continue;
    }
    remaining.delete(loc);
    const issues = [];
    checkAlternates(node, page.route, false, issues);
    errors.push(...issues.map((issue) => page.label + ' ' + issue));
  }
  for (const page of remaining.values())
    errors.push(page.label + ' 사이트맵에서 빠졌습니다.');
  return errors;
}

function checkPost(doc, page, errors) {
  const { data, url, locale } = page;
  const meta = (name) =>
    doc.querySelector('meta[property="' + name + '"]')?.content;
  if (
    clean(doc.title.replace(/ \| 김영훈 블로그$/, '')) !== clean(data.title) ||
    clean(doc.querySelector('h1')?.textContent) !== clean(data.title) ||
    clean(meta('og:title')) !== clean(data.title)
  )
    errors.push('제목이 원문과 다릅니다.');
  if (
    clean(doc.querySelector('meta[name="description"]')?.content) !==
      clean(data.description) ||
    clean(meta('og:description')) !== clean(data.description)
  )
    errors.push('설명이 원문과 다릅니다.');
  if (meta('og:url') !== url) errors.push('공유 주소(og:url)가 다릅니다.');
  if (!clean(doc.querySelector('article')?.textContent))
    errors.push('초기 문서에 글 본문이 없습니다.');

  let entries;
  try {
    entries = Array.from(
      doc.querySelectorAll('script[type="application/ld+json"]'),
      (script) => JSON.parse(script.textContent),
    )
      .flat()
      .filter((item) => item?.['@type'] === 'BlogPosting');
  } catch {
    errors.push('JSON-LD를 해석할 수 없습니다.');
    return;
  }
  const [post] = entries;
  if (
    entries.length !== 1 ||
    post.url !== url ||
    post.mainEntityOfPage?.['@id'] !== url ||
    post.inLanguage !== locale ||
    post.headline !== data.title ||
    post.description !== data.description ||
    Date.parse(post.datePublished) !== Date.parse(data.date) ||
    Date.parse(post.dateModified) !== Date.parse(data.updatedAt ?? data.date)
  ) {
    errors.push('검색용 글 정보(BlogPosting)가 누락되었거나 원문과 다릅니다.');
  }
}

export function checkPage(doc, page, urls) {
  const errors = [];
  if (doc.documentElement.lang !== page.locale)
    errors.push('문서 언어가 다릅니다.');
  const canonical = doc.querySelectorAll('link[rel="canonical"]');
  if (canonical.length !== 1 || absoluteHref(canonical[0]) !== page.url) {
    errors.push('대표 주소(canonical)가 다릅니다.');
  }
  checkAlternates(doc, page.route, true, errors);
  for (const name of ['robots', 'googlebot']) {
    const tags = doc.querySelectorAll('meta[name="' + name + '"]');
    if (
      tags.length !== 1 ||
      !/\bindex\b/i.test(tags[0].content) ||
      !/\bfollow\b/i.test(tags[0].content) ||
      /\b(noindex|nofollow|nosnippet|none|max-snippet:\s*0)\b/i.test(
        tags[0].content,
      )
    ) {
      errors.push(name + ' 검색 허용 설정을 확인하세요.');
    }
  }
  if (page.data) checkPost(doc, page, errors);
  for (const anchor of doc.querySelectorAll('a[href]')) {
    const target = URL.parse(anchor.getAttribute('href'), page.url);
    if (!target) {
      errors.push('해석할 수 없는 링크가 있습니다.');
      continue;
    }
    if (target.hostname !== hostname) continue;
    const route = target.pathname.replace(/^\/ko\//, '/').replace(/\/$/, '');
    if (/^\/(en\/)?post(\/|$)/.test(route) && !urls.has(origin + route)) {
      errors.push('존재하지 않는 글을 가리키는 링크가 있습니다.');
    } else if (
      anchor.closest('article') &&
      /^\/(en\/)?post\//.test(route) &&
      route.startsWith('/en/') !== (page.locale === 'en')
    ) {
      errors.push('본문 링크가 다른 언어의 글을 가리킵니다.');
    }
  }
  return errors;
}

export function checkRobots(text, production) {
  if (!production)
    return /^User-Agent: \*\s+Disallow: \/\s*$/i.test(text.trim());
  const groups = text.trim().split(/\r?\n\s*\r?\n/);
  return (
    text.includes('Sitemap: ' + origin + '/sitemap.xml') &&
    ['*', 'Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot'].every(
      (bot) =>
        groups.some((group) => {
          const lines = group.toLowerCase().split(/\r?\n/);
          return (
            lines.includes('user-agent: ' + bot.toLowerCase()) &&
            lines.includes('allow: /') &&
            lines.every(
              (line) =>
                !line.startsWith('disallow:') ||
                ['disallow: /api/', 'disallow: /private/'].includes(line),
            )
          );
        }),
    )
  );
}

async function run() {
  const root = path.resolve(import.meta.dirname, '..');
  const mdx = path.join(root, 'src/mdx');
  const output = path.join(root, '.next/server/app');
  const pages = [];
  const add = (locale, route, data) =>
    pages.push({
      locale,
      route,
      data,
      label: locale + route,
      url: pageUrl(locale, route),
    });
  for (const locale of locales) {
    for (const route of ['', '/about', '/blog']) add(locale, route);
  }
  for (const file of fs.readdirSync(mdx).sort()) {
    const variant = getSlugVariant(file);
    if (!variant) continue;
    add(
      variant.locale,
      '/post/' + variant.slug,
      matter.read(path.join(mdx, file)).data,
    );
  }
  const urls = new Set(pages.map((page) => page.url));
  const window = new Window({
    settings: {
      enableJavaScriptEvaluation: false,
      disableJavaScriptFileLoading: true,
      enableCSSFileLoading: false,
      enableIframePageLoading: false,
    },
  });
  const parser = new window.DOMParser();
  const errors = [];
  let count = 0;
  try {
    const read = (file) => fs.readFileSync(path.join(output, file), 'utf8');
    const sitemap = parser.parseFromString(
      read('sitemap.xml.body'),
      'application/xml',
    );
    errors.push(...checkSitemap(sitemap, pages));
    if (
      !checkRobots(
        read('robots.txt.body'),
        process.env.VERCEL_ENV === 'production',
      )
    ) {
      errors.push('robots.txt의 환경별 접근 설정을 확인하세요.');
    }
    for (const page of pages) {
      // 검색 조건에 따라 요청마다 달라지는 목록은 정적 HTML이 없다.
      if (page.route === '/blog') continue;
      const file = page.label + '.html';
      if (!fs.existsSync(path.join(output, file))) {
        errors.push(page.label + ' 빌드 결과가 없습니다.');
        continue;
      }
      const doc = parser.parseFromString(read(file), 'text/html');
      const issues = checkPage(doc, page, urls);
      errors.push(...issues.map((issue) => page.label + ' ' + issue));
      count++;
    }
  } finally {
    await window.happyDOM.close();
  }
  if (errors.length) {
    errors.forEach((error) => console.error(error));
    process.exitCode = 1;
  } else {
    console.log(
      'Search validation passed. HTML ' +
        count +
        ', sitemap ' +
        pages.length +
        ', robots.txt',
    );
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await run();
