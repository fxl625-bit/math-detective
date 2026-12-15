import { expect, test, type Page } from '@playwright/test';
import { getQuestionById } from '../../data/questions';
import type { TodayLesson } from '../../lib/types';
import { openPlayE2E } from './helpers';
import { openIndependentFixture, readIndependentGame, readIndependentLesson, submitFixtureAnswer } from './helpers/independent-lesson';
import { authorizeParentAccess } from './helpers/parent-access';

const stateKey = 'math-detective-state';
const mirrorKey = 'math-detective-today-lesson';
type StorageProbeWindow = Window & { restoreLessonStorage?: () => number };

async function failStorageKey(page: Page, failedKey: string) {
  await page.evaluate(({ failedKey, stateKey }) => {
    const original = Storage.prototype.setItem;
    let primaryWrites = 0;
    (window as StorageProbeWindow).restoreLessonStorage = () => {
      Storage.prototype.setItem = original;
      return primaryWrites;
    };
    Storage.prototype.setItem = function (key, value) {
      if (key === failedKey) throw new DOMException('Injected storage write failure', 'QuotaExceededError');
      if (key === stateKey) primaryWrites += 1;
      original.call(this, key, value);
    };
  }, { failedKey, stateKey });
}

function restoreStorage(page: Page) {
  return page.evaluate(() => (window as StorageProbeWindow).restoreLessonStorage!());
}

test('a failed compatibility copy leaves one saved answer and does not request a retry', async ({ page }) => {
  const question = await openIndependentFixture(page);
  const before = await readIndependentGame(page);
  await failStorageKey(page, mirrorKey);
  await submitFixtureAnswer(page, String(question.answer));
  await expect(page.getByTestId('question-review')).toBeVisible();
  await expect(page.getByTestId('pending-save-error')).toHaveCount(0);
  expect(await restoreStorage(page)).toBe(1);

  const saved = await readIndependentGame(page);
  expect(saved.lessonPersistenceRevision).toBe((before.lessonPersistenceRevision || 0) + 1);
  expect(saved.lastCommittedLesson?.persistenceRevision).toBe(saved.lessonPersistenceRevision);
  expect(saved.learningEvents?.filter(event => event.eventType === 'attempt_submitted')).toHaveLength(1);
  expect((await readIndependentLesson(page)).persistenceRevision).toBe(before.lessonPersistenceRevision);

  await page.reload();
  await expect(page.getByTestId('question-review')).toBeVisible();
  const reloaded = await readIndependentGame(page);
  expect(reloaded.lessonPersistenceRevision).toBe(saved.lessonPersistenceRevision);
  expect((await readIndependentLesson(page)).persistenceRevision).toBe(saved.lessonPersistenceRevision);
  expect(reloaded.learningEvents).toEqual(saved.learningEvents);
});

test('a stale answer does not submit to the next question after another tab advances', async ({ page, context }) => {
  const question = await openIndependentFixture(page);
  const sibling = await context.newPage();
  await openPlayE2E(sibling);
  await expect(sibling.getByTestId('lesson-question-prompt')).toHaveText(question.text);
  await sibling.getByTestId('lesson-answer-input').fill(String(question.answer));

  await submitFixtureAnswer(page, String(question.answer));
  await expect(page.getByTestId('question-review')).toBeVisible();
  await page.getByTestId('continue-feedback').click();
  await expect(page.getByTestId('submit-answer')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const advanced = await readIndependentGame(page);
  expect(advanced.lastCommittedLesson?.currentStepIndex).toBe(1);
  const nextQuestion = getQuestionById(advanced.lastCommittedLesson!.steps[1].questionId)!;

  await sibling.getByTestId('submit-answer').click();
  await expect(sibling.getByRole('dialog')).toContainText('课程进度已在另一个页面更新');
  await sibling.getByRole('button', { name: '我知道了', exact: true }).click();
  await expect(sibling.getByTestId('lesson-question-prompt')).toHaveText(nextQuestion.text);
  await expect(sibling.getByTestId('lesson-answer-input')).toHaveValue('');
  const after = await readIndependentGame(page);
  expect(after.lastCommittedLesson).toEqual(advanced.lastCommittedLesson);
  expect(after.learningEvents).toEqual(advanced.learningEvents);
});

test('retrying a primary save after a parent resets the lesson does not resurrect it', async ({ page, context }) => {
  const question = await openIndependentFixture(page);
  const before = await readIndependentGame(page);
  await failStorageKey(page, stateKey);
  await submitFixtureAnswer(page, String(question.answer));
  await expect(page.getByTestId('pending-save-error')).toBeVisible();

  const parent = await context.newPage();
  await parent.goto('/rewards');
  await parent.getByRole('button', { name: '家长', exact: true }).click();
  await authorizeParentAccess(parent);
  parent.once('dialog', dialog => dialog.accept());
  await parent.getByRole('button', { name: '重置今日课程', exact: true }).click();
  await expect(parent.getByRole('status')).toContainText('重置已保存');
  const reset = await readIndependentGame(parent);
  expect(reset.lastCommittedLesson).toBeUndefined();

  // A leftover compatibility copy must never override the reset in the primary record.
  await parent.evaluate(({ mirrorKey, lesson }) => localStorage.setItem(mirrorKey, JSON.stringify(lesson)), {
    mirrorKey, lesson: before.lastCommittedLesson,
  });
  const newTab = await context.newPage();
  await openPlayE2E(newTab);
  const restarted = await readIndependentGame(newTab);
  expect(restarted.lastCommittedLesson?.lessonId).not.toBe(before.lastCommittedLesson?.lessonId);
  // The same library question may be assigned again in the new course.
  await newTab.evaluate(steps => {
    const api = window.MATH_DETECTIVE_TEST!;
    const newCourse = api.getLesson() as TodayLesson;
    api.setLesson({
      ...newCourse, steps: steps.map((step, index) => ({
        ...step, questionInstanceId: `${newCourse.lessonId}:${index}:${step.questionId}`,
      })),
    });
  }, before.lastCommittedLesson!.steps);
  const newSnapshot = await readIndependentGame(newTab);
  expect(newSnapshot.lastCommittedLesson?.steps[0].questionId).toBe(question.id);
  await restoreStorage(page);
  await page.getByTestId('pending-save-retry').click();
  await expect(page.getByRole('dialog')).toContainText('课程进度已在另一个页面更新');
  await page.getByRole('button', { name: '我知道了', exact: true }).click();
  await expect(page.getByTestId('pending-save-error')).toHaveCount(0);
  const fresh = await readIndependentGame(page);
  expect(fresh.lastCommittedLesson).toEqual(newSnapshot.lastCommittedLesson);
  expect(fresh.learningEvents).toEqual(reset.learningEvents);
  expect(fresh.pointsWallet).toEqual(reset.pointsWallet);
});
