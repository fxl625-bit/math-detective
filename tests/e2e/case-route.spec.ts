import { expect, test } from '@playwright/test';
import { openIndependentFixture, readIndependentGame, submitFixtureAnswer } from './helpers/independent-lesson';

test('a draft survives collapse, is not an attempt, and clears on the next question', async ({ page }) => {
  await openIndependentFixture(page);
  await page.getByRole('button', { name: '打草稿', exact: true }).click();
  const surface = page.getByRole('img', { name: '手写草稿区' });
  const bounds = (await surface.boundingBox())!;
  await page.mouse.move(bounds.x + 30, bounds.y + 25);
  await page.mouse.down();
  await page.mouse.move(bounds.x + 90, bounds.y + 50, { steps: 4 });
  await page.mouse.up();
  await expect(surface.locator('polyline')).toHaveCount(1);
  await page.getByRole('button', { name: '撤一笔' }).click();
  await expect(surface.locator('polyline')).toHaveCount(0);
  await page.getByLabel('文字草稿').fill('2+4');
  await page.getByRole('button', { name: '收起草稿' }).click();
  await page.getByRole('button', { name: '继续打草稿' }).click();
  await expect(page.getByLabel('文字草稿')).toHaveValue('2+4');
  await expect(page.getByTestId('submit-answer')).toBeDisabled();
  expect((await readIndependentGame(page)).learningEvents?.filter(e => e.eventType === 'attempt_submitted' || e.eventType === 'help_task_submitted') ?? []).toHaveLength(0);
  await submitFixtureAnswer(page, '6');
  await expect(page.getByTestId('mastery-status')).toHaveText('独立完成');
  await page.getByTestId('continue-feedback').click();
  await page.getByRole('button', { name: '打草稿', exact: true }).click();
  await expect(page.getByLabel('文字草稿')).toHaveValue('');
  await expect(page.getByTestId('lesson-question-prompt')).toHaveCount(1);
});

test('two wrong entries keep one first error and lead to the practice card', async ({ page }) => {
  await openIndependentFixture(page);
  await submitFixtureAnswer(page, '8');
  await expect(page.getByText(/还不对/)).toBeVisible();
  await page.waitForTimeout(350);
  await submitFixtureAnswer(page, '9');
  await expect.poll(async () => (await readIndependentGame(page)).learningEvents?.filter(e => e.eventType === 'attempt_submitted').length).toBe(2);
  const state = await readIndependentGame(page);
  expect(state.mistakes).toHaveLength(1);
  expect(String(state.mistakes[0].myAnswer)).toBe('8');
  await page.goto('/mistakes#practice');
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByRole('button', { name: '提交订正' })).toBeVisible();
});

test('home links to the fox wardrobe without opening parent tools', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: '给小狐换装' }).click();
  await expect(page).toHaveURL(/rewards#wardrobe$/);
  await expect(page.getByText('重置今日课程', { exact:true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '试穿与装备' })).toBeVisible();
});
