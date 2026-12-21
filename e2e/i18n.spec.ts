import { expect, test } from '@playwright/test';

test.describe('스크립트 없이 글 읽기', () => {
  test.use({ javaScriptEnabled: false });

  for (const [locale, prefix] of [
    ['ko', ''],
    ['en', '/en'],
  ]) {
    test(`${locale} 이전 글에서 인용한 글을 같은 언어로 연다`, async ({
      page,
    }) => {
      await page.goto(`${prefix}/post/2025-10-12-csr-prepaint`);
      const section = page.getByRole('region', {
        name:
          locale === 'ko'
            ? '이 글을 인용한 글'
            : 'Posts that cite this article',
      });
      const path = `${prefix}/post/2026-12-15-why-i-removed-lastframe`;
      const link = section.locator(`a[href="${path}"]`);
      await expect(link).toBeVisible();
      await expect(link.locator('time')).toHaveAttribute(
        'datetime',
        /^2026-12-15/,
      );
      const title = await link.locator('span').innerText();
      await link.click();
      await expect(page).toHaveURL(path);
      await expect(page.locator('#post-title')).toHaveText(title);
    });

    test(`${locale} 문서의 언어, 검색 발췌 설정과 본문을 확인한다`, async ({
      page,
    }) => {
      await page.goto(`${prefix}/post/2026-12-15-why-i-removed-lastframe`);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.locator('meta[name="googlebot"]')).toHaveAttribute(
        'content',
        /max-snippet:-1\b/,
      );
      await expect(page.locator('article h2').first()).toBeVisible();
      await expect(page.locator('article p').first()).toBeVisible();
    });
  }
});

test.describe('다국어 전환', () => {
  for (const [locale, prefix, title] of [
    ['ko', '', 'CSR 재방문 빈 화면 해결하기'],
    ['en', '/en', 'CSR Revisited'],
  ]) {
    test(`${locale} 글 본문에서 이전 글을 열면 같은 언어로 표시된다`, async ({
      page,
    }) => {
      await page.goto(`${prefix}/post/2026-12-15-why-i-removed-lastframe`);
      const path = '/post/2025-10-12-csr-prepaint';
      const link = page.locator(`article a[href$="${path}"]`);
      await expect(link).toHaveAttribute('href', prefix + path);
      await link.click();
      await expect(page).toHaveURL(prefix + path);
      await expect(page.getByRole('heading', { level: 1 })).toContainText(
        title,
      );
    });
  }

  test('한국어 홈페이지에서 한국어 텍스트가 표시된다', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByText('React와 TypeScript로 문제를 해결하며'),
    ).toBeVisible();
  });

  test('영어로 전환하면 /en/ URL과 영어 텍스트가 표시된다', async ({
    page,
  }) => {
    await page.goto('/');
    const switcher = page.getByRole('group', { name: '언어' });
    await switcher.getByRole('button', { name: 'English' }).click();
    await page.waitForURL(/\/en/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveURL(/\/en/);
    await expect(
      page.getByRole('navigation', { name: 'Main navigation' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'English', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  test('/en/blog에서 한국어로 전환하면 기본 locale 블로그로 이동한다', async ({
    page,
  }) => {
    await page.goto('/en/blog');
    const switcher = page.getByRole('group', { name: 'Language' });
    await switcher.getByRole('button', { name: 'Korean' }).click();
    await page.waitForURL(/\/(?:ko\/)?blog(?:\?.*)?$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
    await expect(
      page.getByRole('heading', {
        name: '개발하며 배운 것들',
        level: 1,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: '한국어', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
  });
});
