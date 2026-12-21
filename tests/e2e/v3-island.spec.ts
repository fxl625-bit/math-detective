import { expect, test } from '@playwright/test';
import { openIndependentFixture, readIndependentLesson, submitFixtureAnswer } from './helpers/independent-lesson';

test('island map opens chapter files without jumping ahead or exposing future clues', async ({ page }) => {
  await page.goto('/');
  const map = page.getByTestId('lesson-progress');
  await expect(map.getByRole('button', { name: /第6关.*未解锁/ })).toBeVisible();
  await map.getByRole('button', { name: /第6关.*未解锁/ }).click();
  await expect(map).toContainText('完成前面的关卡后开启');
  await expect(map.getByRole('link')).toHaveCount(0);
  await map.getByRole('button', { name: '案件手册' }).click();
  const file = page.getByRole('dialog', { name:'案件手册' });
  await expect(file).toBeVisible();
  const widths = await file.locator('.case-chapters button').evaluateAll(nodes =>
    nodes.map(node => node.getBoundingClientRect().width));
  expect(widths).toHaveLength(6);
  expect(Math.min(...widths)).toBeGreaterThanOrEqual(44);
  await expect(file).not.toContainText('小船邀请');
  await expect(file.getByRole('button', { name:/第2章/ })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(file).not.toBeVisible();
  await map.getByRole('button', { name: /第1关.*进行中/ }).click();
  await map.getByRole('link', { name: '出发' }).click();
  await expect(page.getByTestId('submit-answer')).toBeVisible();
  await expect(page.getByRole('button', { name:'探案音效' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name:'探案音效' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name:'探案音效' })).toHaveAttribute('aria-pressed', 'true');
  expect((await readIndependentLesson(page)).currentStepIndex).toBe(0);
});

test('earned clue survives navigation and the home shortcut opens the knowledge tree', async ({page}) => {
  await openIndependentFixture(page);
  await submitFixtureAnswer(page, '6');
  await page.getByTestId('continue-feedback').click();
  await expect.poll(async () => (await readIndependentLesson(page)).currentStepIndex).toBe(1);
  await page.getByRole('button',{name:'案件手册'}).click();
  const file = page.getByRole('dialog',{name:'案件手册'});
  await expect(file).toContainText('沙滩上有只漂流瓶');
  await expect(file).not.toContainText('瓶里藏着');
  await file.getByRole('button',{name:'关闭手册'}).click();
  await page.goto('/');
  await expect(page.getByTestId('lesson-progress')).toContainText('沙滩上有只漂流瓶');
  await page.getByRole('link',{name:/知识树/}).click();
  await expect(page.locator('#knowledge-tree')).toBeInViewport();
});