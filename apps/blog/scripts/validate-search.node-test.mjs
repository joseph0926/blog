import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Window } from 'happy-dom';
import { checkPage, checkRobots, checkSitemap } from './validate-search.mjs';

const window = new Window();
const parser = new window.DOMParser();
after(() => window.happyDOM.close());

const base = 'https://www.joseph0926.com';
const page = { url: base + '/', locale: 'ko', route: '', label: 'ko' };
const links = `<link rel="alternate" hreflang="ko" href="${base}"/>
  <link rel="alternate" hreflang="en" href="${base}/en"/>`;

test('홈 주소 끝의 슬래시를 허용하고 주소 오류와 검색 차단을 찾는다', () => {
  const doc = parser.parseFromString(
    `<html lang="ko"><head>
    <link rel="canonical" href="${base}"/>${links}
    <link rel="alternate" hreflang="x-default" href="${base}"/>
    <meta name="robots" content="index, follow"/>
    <meta name="googlebot" content="index, follow, max-snippet:-1"/>
    </head><body><a href="/post/ok?from=list#intro">글</a>
    <a href="https://example.org/post/other">외부 글</a></body></html>`,
    'text/html',
  );
  const urls = new Set([base + '/post/ok']);
  assert.deepEqual(checkPage(doc, page, urls), []);
  doc.querySelector('link[rel=canonical]').href = base + '/en';
  doc.querySelector('link[hreflang=en]').remove();
  doc.querySelector('meta[name=googlebot]').content =
    'index, follow, nosnippet';
  const issues = checkPage(doc, page, new Set()).join('\n');
  for (const rule of [
    'canonical',
    'hreflang',
    'googlebot',
    '존재하지 않는 글',
  ]) {
    assert.ok(issues.includes(rule));
  }
  const post = { ...page, data: { title: '제목', description: '설명' } };
  assert.ok(
    checkPage(doc, post, urls).some((issue) => issue.includes('BlogPosting')),
  );
});

test('사이트맵에서 누락, 중복과 언어별 주소 오류를 찾는다', () => {
  const node = `<url><loc>${base}/</loc>${links}</url>`;
  const check = (body) =>
    checkSitemap(
      parser.parseFromString(
        '<urlset>' + body + '</urlset>',
        'application/xml',
      ),
      [page],
    );
  assert.deepEqual(check(node), []);
  assert.match(check('')[0], /빠졌습니다/);
  assert.match(check(node + node)[0], /중복/);
  assert.match(check(node.replace('/en', '/wrong'))[0], /hreflang/);
});

test('미리보기 환경의 전체 차단을 운영 환경에서 허용하지 않는다', () => {
  const preview = 'User-Agent: *\nDisallow: /\n';
  const live =
    ['*', 'Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot']
      .map((bot) => 'User-Agent: ' + bot + '\nAllow: /\nDisallow: /api/')
      .join('\n\n') +
    '\n\nSitemap: ' +
    base +
    '/sitemap.xml';
  assert.equal(checkRobots(preview, false), true);
  assert.equal(checkRobots(preview, true), false);
  assert.equal(checkRobots(live, true), true);
  assert.equal(
    checkRobots(live.replace('Disallow: /api/', 'Disallow: /post/'), true),
    false,
  );
});
