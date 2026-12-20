import { getQuestionById } from '../../data/questions';
import { expect, test } from '@playwright/test';
import { openIndependentFixture, readIndependentGame, submitFixtureAnswer } from './helpers/independent-lesson';

test('viewing a mistake solution locks correction and reward until the next day, including after reload', async ({ page }) => {
  await openIndependentFixture(page);
  await submitFixtureAnswer(page, '999');
  await page.goto('/mistakes');
  await page.getByRole('button', { name: /待订正/ }).click();
  await expect(page.getByRole('button', { name: '提交订正', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: '查看原答案与解析', exact: true }).click();
  await expect(page.getByRole('button', { name: '明天可重新订正', exact: true })).toBeDisabled();
  await expect(page.getByTestId('lesson-answer-input')).toBeDisabled();
  const viewed = await readIndependentGame(page);
  expect(Object.keys(viewed.reviewExplanationViews || {})).toHaveLength(1);
  expect(viewed.mistakes[0].retriedCorrect).toBe(false);
  expect(viewed.pointsWallet?.ledger.filter(entry => entry.type === 'mistake_review')).toHaveLength(0);
  await page.reload();
  await page.getByRole('button', { name: /待订正/ }).click();
  await expect(page.getByRole('button', { name: '明天可重新订正', exact: true })).toBeDisabled();
  const restored = await readIndependentGame(page);
  expect(restored.reviewExplanationViews).toEqual(viewed.reviewExplanationViews);
  expect(restored.answerAttempts).toBe(viewed.answerAttempts);
  expect(restored.pointsWallet).toEqual(viewed.pointsWallet);
  await page.goto('/play');
  await expect(page.getByTestId('full-explanation')).toBeVisible();
  await expect(page.getByTestId('submit-answer')).toHaveCount(0);
  await expect(page.getByTestId('start-transfer')).toBeVisible();
  expect((await readIndependentGame(page)).needsReinforcementQueue).toHaveLength(1);
});

test('a saved mistake keeps the first record and grades the newly displayed revision', async ({ page }) => {
  const current = getQuestionById('miss_01')!;
  await page.addInitScript(() => {
    localStorage.setItem('math-detective-state', JSON.stringify({
      version: 8, mistakes: [{ questionId: 'miss_01', questionText: '旧版糖果题', myAnswer: '0',
        correctAnswer: '无法计算', date: '2026-12-01', errorType: 'answer_wrong', retriedCorrect: false }],
    }));
  });
  await page.goto('/mistakes');
  await page.getByText(current.text, { exact: true }).click();
  await expect(page.getByText(/这道题已更新/)).toBeVisible();
  await page.getByRole('button', { name: String(current.answer), exact: true }).click();
  await page.getByRole('button', { name: '提交订正', exact: true }).click();
  await expect.poll(async () => (await readIndependentGame(page)).mistakes[0].retriedCorrect).toBe(true);
  expect((await readIndependentGame(page)).mistakes[0]).toMatchObject({
    questionText: '旧版糖果题', myAnswer: '0', correctAnswer: '无法计算',
  });
});
