import { expect, test } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

test.describe('스크립트 없이 전체 글 탐색', () => {
  test.use({ javaScriptEnabled: false });

  for (const prefix of ['', '/en']) {
    test(`${prefix}/blog 첫 응답에 같은 언어의 모든 글이 한 번씩 표시된다`, async ({
      page,
    }) => {
      const slugs = readdirSync(join(__dirname, '../apps/blog/src/mdx'))
        .filter((name) => name.endsWith('.mdx') && !name.endsWith('.en.mdx'))
        .map((name) => name.slice(0, -4));
      await page.goto(`${prefix}/blog`);
      const origin = 'https://www.joseph0926.com';
      await expect(page.locator('html')).toHaveAttribute(
        'lang',
        prefix ? 'en' : 'ko',
      );
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `${origin}${prefix}/blog`,
      );
      for (const language of ['ko', 'en', 'x-default']) {
        await expect(
          page.locator(`link[rel="alternate"][hreflang="${language}"]`),
        ).toHaveAttribute(
          'href',
          `${origin}${language === 'en' ? '/en' : ''}/blog`,
        );
      }
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        'content',
        /^index, follow$/,
      );
      const links = page.locator('ul[aria-busy] a:visible');
      await expect(links).toHaveCount(slugs.length);
      const paths = await links.evaluateAll((items) =>
        items.map((item) =>
          decodeURIComponent(
            new URL((item as HTMLAnchorElement).href).pathname,
          ),
        ),
      );
      expect(paths.sort()).toEqual(
        slugs.map((slug) => `${prefix}/post/${slug}`).sort(),
      );
    });
  }
});

test.describe('블로그 목록', () => {
  test('블로그 목록 페이지가 렌더링된다', async ({ page }) => {
    await page.goto('/ko/blog');
    await expect(
      page.getByRole('heading', {
        name: '개발하며 배운 것들',
        level: 1,
      }),
    ).toBeVisible();
  });

  test('블로그 링크에 제목이 표시된다', async ({ page }) => {
    await page.goto('/ko/blog');
    const firstPostLink = page.locator('a[href*="/post/"]').first();
    await expect(firstPostLink).toBeVisible();
    await expect(
      firstPostLink.getByRole('heading', { level: 3 }),
    ).toBeVisible();
  });

  test('태그 필터를 클릭하면 URL에 category 파라미터가 반영된다', async ({
    page,
  }) => {
    await page.goto('/ko/blog');
    await page.locator('summary').filter({ hasText: '주제와 연도' }).click();
    const tagButton = page.getByRole('button', {
      name: 'React',
      exact: true,
    });
    await tagButton.click();
    await expect(page).toHaveURL(/[?&]category=react(?:&|$)/);
    await expect(tagButton).toHaveAttribute('aria-pressed', 'true');
  });

  test('접힌 필터에서 한 조건만 지우고 나머지 조건으로 글을 연다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/blog?q=React&category=react&year=2026');
    const topic = page.getByRole('button', { name: 'React 주제 해제' });
    const year = page.getByRole('button', { name: '2026 연도 해제' });
    await topic.press('Enter');
    await expect(topic).toHaveCount(0);
    await expect(year).toBeFocused();
    await expect(page).toHaveURL(/blog\?q=React&year=2026$/);
    await year.press('Enter');
    await expect(page).toHaveURL(/blog\?q=React$/);
    await expect(page.locator('#blog-search')).toHaveValue('React');
    await expect(page.locator('summary')).toBeFocused();
    await page.locator('ul[aria-busy] a').first().click();
    await expect(page.locator('article')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/blog\?q=React$/);
  });

  test('주제와 연도를 연달아 해제해도 먼저 지운 조건이 돌아오지 않는다', async ({
    page,
  }) => {
    await page.goto('/blog?q=React&category=react&year=2026');
    const clear = page.getByRole('button', { name: /주제 해제|연도 해제/ });
    await expect(clear).toHaveCount(2);
    await clear.evaluateAll((buttons) => {
      for (const button of buttons) (button as HTMLButtonElement).click();
    });
    await expect(page).toHaveURL(/blog\?q=React$/);
    await expect(clear).toHaveCount(0);
    await expect(page.locator('summary')).toBeFocused();
  });

  test('공유한 주소에서 조회에 쓰지 않은 연도는 적용 조건에 포함하지 않는다', async ({
    page,
  }) => {
    await page.goto('/blog?year=20&category=react');
    const summary = page.locator('summary');
    await expect(summary).toContainText('필터 1개');
    await expect(
      page.getByRole('button', { name: '20 연도 해제' }),
    ).toHaveCount(0);
    await page.getByRole('button', { name: 'React 주제 해제' }).press('Enter');
    await expect(summary).not.toContainText('필터');
    await expect(summary).toBeFocused();
  });

  test('검색 필터에 텍스트를 입력하면 URL에 q 파라미터가 반영된다', async ({
    page,
  }) => {
    await page.goto('/ko/blog');
    const searchInput = page.locator('input[placeholder]').first();
    await searchInput.fill('React');
    await page.waitForURL(/q=React/);
    await expect(page).toHaveURL(/q=React/);
  });
});

test.describe('블로그 글 상세', () => {
  test('글 상세 페이지에서 MDX 콘텐츠가 렌더링된다', async ({ page }) => {
    await page.goto('/ko/blog');
    const firstLink = page.locator('a[href*="/post/"]').first();
    const href = await firstLink.getAttribute('href');
    expect(href).toBeTruthy();
    await firstLink.click();
    await page.waitForURL(/\/post\//);
    await expect(page.locator('article')).toBeVisible();
  });

  test('글 상세 페이지에 JSON-LD 구조화 데이터가 포함된다', async ({
    page,
  }) => {
    await page.goto('/ko/blog');
    const firstLink = page.locator('a[href*="/post/"]').first();
    await firstLink.click();
    await page.waitForURL(/\/post\//);
    const jsonLd = page.locator('script[type="application/ld+json"]');
    await expect(jsonLd).toBeAttached();
  });

  test('버그 재현 흐름을 재생하고 처음 상태로 되돌릴 수 있다', async ({
    page,
  }) => {
    await page.goto('/ko/post/2026-08-31-bug-report-reproducible-link');

    const beforeFlow = page.getByTestId('reproduction-flow-before');
    const visibleSteps = beforeFlow.locator('li[aria-hidden="false"]');

    await expect(beforeFlow).toBeVisible();
    await expect(visibleSteps).toHaveCount(0);

    await beforeFlow.getByRole('button', { name: '변경 전 흐름 재생' }).click();
    await expect(visibleSteps).toHaveCount(4, {
      timeout: 4_000,
    });

    await beforeFlow
      .getByRole('button', { name: '변경 전 흐름 처음부터' })
      .click();
    await expect(visibleSteps).toHaveCount(0);
  });
});
