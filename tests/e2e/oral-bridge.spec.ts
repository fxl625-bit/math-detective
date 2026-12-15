import { expect, test } from '@playwright/test';

test('short oral practice keeps first errors and offers optional explanation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/mental-math');
  await expect(page.getByRole('link', { name: '返回首页' })).toBeVisible();
  await page.getByRole('button', { name: '一年级', exact: true }).click();
  await page.getByRole('button', { name: '加法', exact: true }).click();
  await page.getByRole('button', { name: '5 题', exact: true }).click();
  await page.getByRole('button', { name: '开始练习' }).click();
  for (let i = 0; i < 5; i++) {
    const prompt = (await page.getByRole('heading', { level: 2 }).textContent())!;
    const expected = prompt.match(/\d+/g)!.map(Number).reduce((a, b) => a + b, 0);
    const answer = page.getByRole('textbox', { name: '我的答案' });
    if (!i) {
      await answer.fill('999');
      await answer.press('Enter');
      await expect(page.getByText('正确答案：', { exact: false })).toHaveCount(0);
      await page.getByRole('button', { name: '再试一次' }).click();
    }
    await answer.fill(String(expected));
    await answer.press('Enter');
    await page.getByRole('button', { name: i === 4 ? '查看结果' : '继续下一题' }).click();
  }
  await expect(page.getByText('首答正确 4/5 题；重试后完成 5/5 题。')).toBeVisible();
  await expect(page.getByRole('link', { name: '去错题本复习' })).toHaveAttribute('href', '/mistakes');
});

test('seeing an oral solution ends retries and protects the same-day review reward', async ({ page }) => {
  await page.goto('/mental-math?count=2');
  await page.getByRole('button', { name: '一年级', exact: true }).click();
  await page.getByRole('button', { name: '加法', exact: true }).click();
  await page.getByRole('button', { name: '开始练习' }).click();
  const input = page.getByRole('textbox', { name: '我的答案' });
  await input.fill('9999');
  await input.press('Enter');
  await page.getByRole('button', { name: '查看解析和答案' }).click();
  await expect(page.getByRole('button', { name: '再试一次' })).toHaveCount(0);
  await page.getByRole('button', { name: '继续下一题' }).click();
  await expect(page.getByText(/正确答案：/)).toHaveCount(0);
  const prompt = await page.getByRole('heading', { level: 2 }).innerText();
  await input.fill(String(prompt.match(/\d+/g)!.map(Number).reduce((a,b) => a + b, 0)));
  await input.press('Enter');
  await page.getByRole('button', { name: '查看结果' }).click();
  await page.getByRole('link', { name: '去错题本复习' }).click();
  await page.getByRole('button', { name: /待订正/ }).click();
  await expect(page.getByRole('button', { name: '明天可重新订正' })).toBeDisabled();
});
