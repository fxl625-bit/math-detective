import { expect, test, type Page } from '@playwright/test';
import { getQuestionById } from '../../data/questions';
import { DEFAULT_GAME_STATE } from '../../lib/types';

const question = getQuestionById('g1_01')!;
const skill = 'g1-u1:add-within-20';

async function seedGrowth(page: Page) {
  const date = new Date().toISOString();
  const state = { ...DEFAULT_GAME_STATE, mistakes: [
    { questionId: question.id, questionText: question.text, myAnswer: '0', correctAnswer: question.answer,
      errorType: 'answer_wrong', date, retriedCorrect: false, instanceId: 'growth-instance' },
    { questionId: 'removed-growth', questionText: '无法恢复的旧题', myAnswer: '0', correctAnswer: '1',
      errorType: 'answer_wrong', date, retriedCorrect: false, instanceId: 'missing-instance' },
  ] };
  await page.addInitScript(saved => {
    if (!sessionStorage.getItem('growth-seeded')) {
      localStorage.setItem('math-detective-state', JSON.stringify(saved));
      sessionStorage.setItem('growth-seeded', '1');
    }
  }, state);
}

test('knowledge tree opens by direct link and practices only matching safe mistakes', async ({ page }) => {
  await seedGrowth(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`/mistakes?skill=${encodeURIComponent(skill)}#knowledge-tree`);
  await expect(page.getByRole('heading', { name: '知识树与专项练习' })).toBeVisible();
  await expect(page.getByText(/暂无可信首答记录/)).toBeVisible();
  await page.getByRole('button', { name: '练习这个知识点' }).click();
  await expect(page.getByText('专项练习 · 20以内加法')).toBeVisible();
  const practice = page.locator('#practice');
  await expect(practice.getByText(question.text, { exact: true })).toBeVisible();
  await expect(practice.getByText('无法恢复的旧题')).toHaveCount(0);
  await practice.getByTestId('lesson-answer-input').fill(String(question.answer));
  await practice.getByRole('button', { name: '提交订正', exact: true }).click();
  await expect(practice.getByText(/订正正确/)).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('math-detective-state') || '{}'));
  expect(saved.mistakes[0].reviewStatus).toBe('corrected');
  expect(saved.mistakes[0].myAnswer).toBe('0');
  await page.getByRole('button', { name: '查看全部错题' }).click();
  await page.getByText('无法恢复的旧题', { exact: true }).click();
  await expect(page.getByText(/当前版本无法恢复这道旧题的完整作答格式/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('empty tree remains navigable and settings retain their password boundary', async ({ page }) => {
  await page.goto('/mistakes#knowledge-tree');
  await expect(page.getByRole('heading', { name: '知识树与专项练习' })).toBeVisible();
  await page.getByRole('button', { name: '六年级', exact: true }).click();
  await page.getByRole('button', { name: /分数乘除与综合应用/ }).click();
  await expect(page.getByRole('button', { name: /分数乘法/ })).toBeVisible();
  await page.goto('/rewards');
  await page.getByRole('button', { name: '家长', exact: true }).click();
  await page.getByLabel('新密码', { exact: true }).fill('growth-test-7462');
  await page.getByLabel('确认密码', { exact: true }).fill('growth-test-7462');
  await page.getByRole('button', { name: '设置密码并继续' }).click();
  await expect(page.getByRole('heading', { name: '家庭奖励设置', exact: true })).toBeVisible();
  await page.goto('/parent-report');
  await expect(page.getByRole('heading', { name: '学习趋势与知识点' })).toBeVisible();
  await expect(page.getByText('暂无可核验的近 7 天记录。继续完成练习后显示趋势。')).toBeVisible();
  await page.getByRole('button', { name: '学习设置' }).click();
  await expect(page.getByRole('button', { name: '保存学习设置' })).toHaveCount(0);
  await expect(page.getByLabel('家长密码', { exact: true }).first()).toBeVisible();
});
