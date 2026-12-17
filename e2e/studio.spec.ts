import { expect, test } from '@playwright/test';

test.describe('음반으로 글과 작업 탐색', () => {
  test.skip(
    process.env.NEXT_PUBLIC_BLOG_DESIGN === 'classic',
    '이전 디자인을 선택한 경우에만 건너뛴다.',
  );

  test('스크립트가 늦어도 첫 글과 음반이 같은 자리에 보인다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const scripts = Promise.withResolvers<void>();
    await page.route('**/*', async (route) => {
      if (route.request().resourceType() === 'script') await scripts.promise;
      await route.continue();
    });

    const titles = page.locator('.record-title:visible');
    const sleeve = page.locator('.sleeve');
    const positions = async () => [
      await titles.first().boundingBox(),
      await sleeve.boundingBox(),
      await page.locator('.tracklist').boundingBox(),
      await page.evaluate(() => document.documentElement.scrollHeight),
    ];
    let initial;
    try {
      await page.goto('/en', { waitUntil: 'commit' });
      await expect(titles.first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect(titles).toHaveCount(1);
      const cover = sleeve.locator('img');
      await expect(cover).toBeInViewport();
      await cover.evaluate((image: HTMLImageElement) => image.decode());
      await expect(cover).toHaveCSS('background-image', 'none');
      await expect(page.locator('.tracklist')).toBeInViewport();
      initial = await positions();
    } finally {
      scripts.resolve();
    }
    await expect(titles).toHaveAttribute('aria-current', 'true');
    expect(await positions()).toEqual(initial);
  });

  test('위아래로 스크롤할 때 새 제목이 즉시 보인다', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto('/');
    const titles = page.locator('.record-title');
    await expect(titles.first()).toHaveAttribute('aria-current', 'true');

    const count = await titles.count();
    for (const step of [450, -450]) {
      for (let i = 1; i < count; i++) {
        await page.mouse.wheel(0, step);
        const index = step > 0 ? i : count - 1 - i;
        // 전환이 끝날 때까지 기다리면 제목이 잠시 잘리는 현상을 놓친다.
        const result = await page.waitForFunction((index) => {
          const title = document.querySelectorAll('.record-title')[index];
          if (!title.hasAttribute('aria-current')) return false;
          const { left, bottom, width } = title.getBoundingClientRect();
          const hit = document.elementFromPoint(left + width / 2, bottom - 2);
          return hit === title ? 'visible' : 'clipped';
        }, index);
        expect(await result.jsonValue()).toBe('visible');
      }
    }
  });

  test('이동 중에도 다음과 이전 입력을 순서대로 반영한다', async ({ page }) => {
    await page.goto('/');
    const next = page.getByRole('button', { name: '다음 질문' });
    const status = page.getByRole('status');
    await expect(page.locator('.record-title[aria-current]')).toBeVisible();
    await next.click({ clickCount: 3 });
    await expect(status).toHaveText(/6편 중 4번째/);

    await next.press('End');
    await next.press('ArrowDown');
    await next.press('ArrowUp');
    await expect(status).toHaveText(/6편 중 5번째/);
    await expect(page.locator('.tracklist > button').nth(4)).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('글 목록에서 다시 검색하면 새 검색어로 결과를 바꾸고 뒤로 가면 복원한다', async ({
    page,
  }) => {
    await page.goto('/blog?q=React');
    const search = page.locator('#blog-search');
    await expect(search).toHaveValue('React');
    await page.locator('.studio-find').click();
    const input = page.getByRole('dialog').getByRole('searchbox');
    await input.fill('zzzznothing');
    await input.press('Enter');
    await expect(search).toHaveValue('zzzznothing');
    await expect(page.getByText('조건에 맞는 글이 없습니다')).toBeVisible();
    await page.goBack();
    await expect(search).toHaveValue('React');
    await expect(page.locator('li a h3').first()).toBeVisible();
  });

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
