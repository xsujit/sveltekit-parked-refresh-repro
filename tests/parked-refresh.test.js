import { expect, test } from '@playwright/test';

/**
 * 1. Page A reads `getCourse(id)`; the user moves on to page B (client-side navigation).
 * 2. A form on page B succeeds, so `refreshAll()` refreshes the still-cached `getCourse(id)`.
 *    We hold that response. With `evictDuringRefresh`, page A's proxy is let go and garbage is
 *    collected meanwhile, so the cache entry is evicted before the answer arrives.
 * 3. Another form renames the instructor.
 * 4. Back on page A, the page should show the new name.
 */
async function renameAndReturn(page, { evictDuringRefresh }) {
  const id = crypto.randomUUID();
  const getCourseRequests = [];
  page.on('request', (request) => {
    if (request.url().includes('/getCourse')) getCourseRequests.push(request.url());
  });

  await page.goto(`/?id=${id}`);
  await page.getByRole('link', { name: 'Page A' }).click();
  await expect(page.getByTestId('instructor')).toHaveText('Old name');
  await page.getByRole('link', { name: 'Page B' }).click();

  let release;
  const held = new Promise((resolve) => (release = resolve));
  let refreshSeen = false;
  await page.route(/\/getCourse/, async (route) => {
    refreshSeen = true;
    const response = await route.fetch();
    await held;
    await route.fulfill({ response });
  });
  await page.getByRole('button', { name: 'Save something' }).click();
  await expect
    .poll(() => refreshSeen, { message: 'refreshAll() refreshed the cached getCourse' })
    .toBe(true);
  if (evictDuringRefresh) {
    await page.evaluate(() => window.letGo());
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('HeapProfiler.collectGarbage');
  }
  await page.waitForTimeout(500);
  release();
  await page.unrouteAll({ behavior: 'wait' });
  await expect(page.getByText('Touched.')).toBeVisible();

  const before = getCourseRequests.length;
  await page.getByLabel('Name').fill('New name');
  await page.getByRole('button', { name: 'Rename' }).click();
  await expect(page.getByText('Renamed.')).toBeVisible();

  await page.getByRole('link', { name: 'Page A' }).click();
  await expect(page.getByRole('heading', { name: 'Page A' })).toBeVisible();
  console.log(
    `evictDuringRefresh=${evictDuringRefresh}: getCourse requests from the rename on: ${getCourseRequests.length - before}`
  );
  await expect(page.getByTestId('instructor')).toHaveText('New name');
}

test('page A shows the new name when its cache entry was evicted during a refresh', async ({ page }) => {
  await renameAndReturn(page, { evictDuringRefresh: true });
});

test('control: page A shows the new name when its cache entry outlives the refresh', async ({ page }) => {
  await renameAndReturn(page, { evictDuringRefresh: false });
});
