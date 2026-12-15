import { expect, test } from '@playwright/test';
import { getQuestionById } from '../../data/questions';
import { authorizeParentAccess } from './helpers/parent-access';

test('同一上下文的标签同步订正状态和积分', async ({ page, context }) => {
  const question = getQuestionById('g1ll_02')!;
  await page.addInitScript(({ id, text, answer }) => {
    if (sessionStorage.getItem('cross-tab-fixture')) return;
    sessionStorage.setItem('cross-tab-fixture', '1');
    localStorage.setItem('math-detective-state', JSON.stringify({
      mistakes: [{ questionId: id, questionText: text, myAnswer: '0', correctAnswer: answer,
        errorType: 'fixture', date: new Date().toISOString(), retriedCorrect: false, instanceId: 'fixture' }],
    }));
  }, { id: question.id, text: question.text, answer: question.answer });
  await page.goto('/mistakes');
  const other = await context.newPage();
  await other.goto('/mistakes');
  await page.getByRole('button', { name: new RegExp('首错答案') }).click();
  await other.getByRole('button', { name: /首错答案/ }).click();
  await other.evaluate(() => {
    const original = Storage.prototype.setItem;
    (window as Window & { fixtureWrites?: number }).fixtureWrites = 0;
    Storage.prototype.setItem = function(key, value) {
      if (key === 'math-detective-state') (window as Window & { fixtureWrites?: number }).fixtureWrites!++;
      return original.call(this, key, value);
    };
  });
  await page.getByRole('button', { name: '查看原答案与解析' }).click();
  await expect(other.getByRole('button', { name: '明天可重新订正' })).toBeDisabled();
  expect(await other.evaluate(() => (window as Window & { fixtureWrites?: number }).fixtureWrites)).toBe(0);

  await other.goto('/rewards#points');
  await expect(other.getByTestId('points-balance')).toContainText('0');
  await page.goto('/rewards');
  await page.getByRole('button', { name: '家长', exact: true }).click();
  await authorizeParentAccess(page);
  await page.getByLabel('实际积分').fill('1');
  await page.getByTestId('grant-parent-points').click();
  await expect(other.getByTestId('points-balance')).toContainText('1');
});
