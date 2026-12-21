import { expect, test, type Page } from '@playwright/test';
import type { TodayLesson } from '../../lib/types';
import { openIndependentFixture, readIndependentGame, readIndependentLesson, submitFixtureAnswer } from './helpers/independent-lesson';

async function setLessonGrade(page: Page, grade: 'G3' | 'G5') {
  await page.evaluate(value => {
    const api = window.MATH_DETECTIVE_TEST!;
    const lesson = api.getLesson() as TodayLesson;
    api.setLesson({ ...lesson, settingSnapshot: { ...lesson.settingSnapshot, grade: value } });
  }, grade);
}

test('grouping uses visible clues, supports touch and undo, and never submits', async ({ page }) => {
  const question = await openIndependentFixture(page);
  const answer = page.locator('form input[name="answer"]');
  await answer.fill('6');
  await page.getByTestId('clue-lab-toggle').click();
  const lab = page.getByTestId('clue-lab');
  await expect(lab).toBeVisible();
  await expect(lab.getByText(question.answerSentence, { exact: true })).toHaveCount(0);
  await lab.getByRole('button', { name: '＋ 添加盒子' }).click();
  await lab.getByRole('button', { name: '选择待分物品 1', exact: true }).click();
  await lab.getByRole('button', { name: '盒子 1' }).click();
  await expect(lab.getByRole('status')).toContainText('已放入盒子');
  await lab.getByRole('button', { name: '撤销一步' }).click();
  await expect(lab.getByRole('status')).toContainText('盒子还是空的');
  const token = await lab.getByRole('button', { name: '选择待分物品 1', exact: true }).boundingBox();
  const box = await lab.getByRole('button', { name: '盒子 1' }).boundingBox();
  expect(token && box).toBeTruthy();
  await page.mouse.move(token!.x + token!.width / 2, token!.y + token!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(lab.getByRole('status')).toContainText('已放入盒子');
  await lab.getByRole('button', { name: '重置' }).click();
  await expect(lab.getByRole('button', { name: '盒子 1' })).toHaveCount(0);
  await expect(answer).toHaveValue('6');
  await page.getByTestId('clue-lab-toggle').click();
  await page.getByTestId('clue-lab-toggle').click();
  await expect.poll(async () => (await readIndependentGame(page)).learningEvents?.filter(event => event.eventType === 'support_used').length).toBe(1);
  const before = await readIndependentGame(page);
  expect(before.learningEvents?.filter(event => event.eventType === 'attempt_submitted') || []).toHaveLength(0);
  await page.getByTestId('submit-answer').click();
  await expect(page.getByTestId('question-review')).toBeVisible();
  await expect(page.getByTestId('mastery-status')).toHaveText('使用帮助后完成');
  await page.getByTestId('continue-feedback').click();
  await expect.poll(async () => (await readIndependentLesson(page)).currentStepIndex).toBe(1);
  await page.getByTestId('clue-lab-toggle').click();
  await expect(page.getByTestId('clue-lab').getByRole('button', { name: '盒子 1' })).toHaveCount(0);
});

test('middle grades circle and connect the actual question clues', async ({ page }) => {
  await openIndependentFixture(page, 'g3_01');
  await setLessonGrade(page, 'G3');
  await page.getByTestId('clue-lab-toggle').click();
  const lab = page.getByTestId('clue-lab');
  await expect(lab).toContainText('绳子长36米');
  const clues = lab.getByRole('button', { name: /^\d/ });
  await clues.first().click();
  await expect(clues.first()).toHaveAttribute('aria-pressed', 'true');
  await lab.getByRole('button', { name: /^连线\s*线索1$/ }).click();
  await lab.getByRole('button', { name: /^连线\s*线索2$/ }).click();
  await expect(lab.getByRole('status')).toContainText('线索 1 ↔ 2');
  await lab.getByRole('button', { name: '撤销一步' }).click();
  await expect(lab.getByRole('status')).toContainText('还没有连线');
  await lab.getByRole('button', { name: '重置' }).click();
  await expect(clues.first()).toHaveAttribute('aria-pressed', 'false');
});

test('upper grades build a bar model with an unknown and no computed answer', async ({ page }) => {
  const question = await openIndependentFixture(page, 'g5_01');
  await setLessonGrade(page, 'G5');
  await page.getByTestId('clue-lab-toggle').click();
  const lab = page.getByTestId('clue-lab');
  await expect(lab).toContainText('一瓶果汁2.5升');
  await lab.getByLabel('第 1 条线段').selectOption('0');
  await lab.getByLabel('第 2 条线段').selectOption('unknown');
  await lab.getByRole('button', { name: '多一格' }).nth(1).click();
  await expect(lab.getByLabel('2个等长格')).toBeVisible();
  await lab.getByRole('button', { name: '撤销一步' }).click();
  await expect(lab.getByLabel('2个等长格')).toHaveCount(0);
  await expect(lab.getByText(question.answerSentence, { exact: true })).toHaveCount(0);
  expect((await readIndependentGame(page)).learningEvents?.filter(event => event.eventType === 'attempt_submitted') || []).toHaveLength(0);
});

test('help remains gated and independent streak follows manual answers', async ({ page }) => {
  await openIndependentFixture(page);
  await page.getByTestId('request-help').click();
  await expect(page.getByLabel('求助推理进度')).toBeVisible();
  await expect(page.getByTestId('submit-help-task')).toBeDisabled();
  await page.getByTestId('return-to-answer').click();
  await submitFixtureAnswer(page, '6', true);
  await expect(page.getByTestId('case-feedback')).toContainText('找到思路了');
  await page.getByTestId('continue-feedback').click();
  await expect.poll(async () => (await readIndependentLesson(page)).currentStepIndex).toBe(1);
  await submitFixtureAnswer(page, '7', true);
  await expect(page.getByTestId('case-feedback')).toContainText('独立破案成功');
  expect((await readIndependentGame(page)).learningEvents?.filter(event => event.eventType === 'attempt_submitted')).toHaveLength(2);
});

test('two independently solved questions show the lesson streak', async ({ page }) => {
  await openIndependentFixture(page);
  await submitFixtureAnswer(page, '6', true);
  await expect(page.getByTestId('case-feedback')).toContainText('独立破案成功');
  await page.getByTestId('continue-feedback').click();
  await expect.poll(async () => (await readIndependentLesson(page)).currentStepIndex).toBe(1);
  await submitFixtureAnswer(page, '7', true);
  await expect(page.getByTestId('case-feedback')).toContainText('连续独立答对 2 题');
});
