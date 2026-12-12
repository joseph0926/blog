import { expect, test } from '@playwright/test';

test.describe('음반으로 글과 작업 탐색', () => {
  test.skip(
    process.env.NEXT_PUBLIC_BLOG_DESIGN === 'classic',
    '이전 디자인을 선택한 경우에만 건너뛴다.',
  );

  test('소개에서 단축키로 검색한 뒤 글 목록으로 이동한다', async ({ page }) => {
    await page.goto('/ko/about');
    const search = page.getByRole('button', { name: '전체 글 검색' });
    await search.click();
    const dialog = page.getByRole('dialog');
    const input = dialog.getByRole('searchbox');
    await expect(input).toBeFocused();
    await input.press('Escape');
    await expect(search).toBeFocused();
    await page.keyboard.press('Control+k');
    await expect(input).toBeFocused();
    await input.fill('React');
    await input.press('Enter');
    await expect(page.locator('#blog-search')).toHaveValue('React');
    await expect(dialog).not.toBeVisible();
  });

  test('3D를 그릴 수 없어도 키보드로 작업 기록을 연다', async ({ page }) => {
    await page.addInitScript(() => {
      const native = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = new Proxy(native, {
        apply(target, self, args) {
          return args[0] === 'webgl2'
            ? null
            : Reflect.apply(target, self, args);
        },
      });
    });
    await page.goto('/ko');
    const work = page.getByRole('link', { name: '작업 기록', exact: true });
    await expect(work).toBeInViewport();
    await work.press('Enter');
    await expect(page).toHaveURL(/\/about#measurements$/);
    await expect(page.locator('#measurements')).toBeInViewport();
  });
  test('음반 순서에서 글을 고르고 소개에서 작업 성과를 선택한다', async ({
    page,
  }) => {
    await page.goto('/ko');
    const tracks = page.getByRole('navigation', { name: '최근 질문 탐색' });
    await tracks.locator('button[aria-pressed]').nth(2).click();
    await expect(page.locator('.record-title[aria-current]')).toHaveText(
      (await tracks
        .locator('button[aria-pressed]')
        .nth(2)
        .getAttribute('aria-label')) ?? '',
    );
    await page.getByRole('link', { name: '작업 기록', exact: true }).click();
    const selection = page.locator('.work-selection');
    await selection
      .getByRole('button', { name: '오픈소스 PR 병합 건수' })
      .click();
    await expect(
      page.locator('#measurements [aria-hidden="false"]'),
    ).toContainText('React Router');
  });
});
