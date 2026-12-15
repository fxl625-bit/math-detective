import { expect, test } from '@playwright/test';
import { createNetworkFaultProxy } from './helpers/network-fault-proxy';

test('home prepares untouched learning routes for direct offline navigation and refresh', async ({ browser }) => {
  test.setTimeout(120000);
  const upstream = process.env.PLAYWRIGHT_BASE_URL;
  if (!upstream) throw new Error('PLAYWRIGHT_BASE_URL is required');
  const proxy = await createNetworkFaultProxy(upstream);
  const context = await browser.newContext({ serviceWorkers: 'allow' });
  try {
    const home = await context.newPage();
    await home.goto(proxy.origin);
    // No learning route has been visited. Wait for the atomic snapshot commit.
    await expect.poll(() => home.evaluate(async () => {
      const meta = await caches.open('math-detective-offline-metadata');
      return !!(await meta.match('/__math_detective_offline_snapshot__'));
    }), { timeout: 90000 }).toBe(true);
    await home.evaluate(() => localStorage.setItem('offline-resilience-test', 'preserve'));
    await home.close();
    proxy.setDisconnected(true);

    const page = await context.newPage();
    for (const [path, selector] of [
      ['/play', '[data-testid="submit-answer"]'],
      ['/play?e2e=1', '[data-testid="submit-answer"]'],
      ['/mistakes', 'h1'],
      ['/mental-math?count=17', 'h1'],
      ['/rewards', 'h1'],
      ['/parent-report', 'section[aria-label="离线学习支持"]'],
    ]) {
      const response = await page.goto(proxy.origin + path);
      expect(response?.fromServiceWorker(), path).toBe(true);
      await expect(page.locator(selector).first(), path).toBeVisible();
      const refreshed = await page.reload();
      expect(refreshed?.fromServiceWorker(), path).toBe(true);
      await expect(page.locator(selector).first(), path).toBeVisible();
      expect(await page.evaluate(() => localStorage.getItem('offline-resilience-test'))).toBe('preserve');
    }
    await page.goto(proxy.origin + '/mental-math?count=17');
    await expect(page.getByRole('heading', { name: '口算练习器' })).toBeVisible();
    expect(proxy.status().droppedRequestCount).toBeGreaterThan(0);
    proxy.setDisconnected(false);
    await page.reload();
    await expect(page.getByRole('heading', { name: '口算练习器' })).toBeVisible();
  } finally {
    proxy.setDisconnected(false);
    await context.close();
    await proxy.close();
  }
});
