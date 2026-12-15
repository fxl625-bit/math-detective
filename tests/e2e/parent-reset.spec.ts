import { expect, test, type Page } from '@playwright/test';
import { authorizeParentAccess } from './helpers/parent-access';

const stateKey = 'math-detective-state';
const lessonKey = 'math-detective-today-lesson';

async function seed(page: Page) {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('reset-fixture')) return;
    sessionStorage.setItem('reset-fixture', '1');
    const now = new Date().toISOString();
    const event = {
      eventId: 'fixture-attempt', schemaVersion: 1, childProfileId: 'child', deviceId: 'device',
      sessionId: 'session', lessonId: 'lesson', questionInstanceId: 'instance', questionId: 'q',
      questionVersion: '1', skillIds: [], eventType: 'attempt_submitted', actionId: 'answer',
      attemptId: 'answer', timestamp: now, hintLevel: 'none', completionMode: 'independent',
      result: 'correct', firstAttemptKnown: true,
    };
    const lesson = { lessonId: 'fixture-lesson', date: now.slice(0, 10), steps: [], persistenceRevision: 1 };
    localStorage.setItem('math-detective-state', JSON.stringify({
      completedToday: 1, totalCompleted: 1, correctCount: 1, answerAttempts: 1,
      learningEvents: [event, { ...event, eventId: 'fixture-complete', eventType: 'question_completed' }],
      mentalMathRecords: [{ id: 'fixture-session', date: now.slice(0, 10), totalQuestions: 1 }],
      learningDifficultyProgress: { fixture: { difficulty: 2, consumedEventIds: [], consumedWindowIds: [] } },
      lastCommittedLesson: lesson, lessonPersistenceRevision: 1,
      pointsWallet: { schemaVersion: 1, initializedAt: now, redemptions: [], ledger: [
        { id: 'checkin-entry', actionId: 'checkin:2020-01-01', type: 'checkin', unitsDelta: 1, createdAt: now },
      ] },
    }));
    localStorage.setItem('math-detective-today-lesson', JSON.stringify(lesson));
  });
}

async function read(page: Page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key) || '{}'), stateKey);
}

async function enterParent(page: Page) {
  await page.getByRole('button', { name: '家长', exact: true }).click();
  await authorizeParentAccess(page);
  await expect(page.getByRole('heading', { name: '家庭奖励设置' })).toBeVisible();
}

test('today reset retains answers; learning reset clears statistics and preserves wallet and password', async ({ page }) => {
  await seed(page);
  await page.goto('/rewards');
  await enterParent(page);
  const before = await read(page);
  const password = await page.evaluate(() => localStorage.getItem('math-detective-parent-password-v1'));
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: '重置今日课程' }).click();
  await expect(page.getByRole('status')).toContainText('重置已保存');
  const today = await read(page);
  expect(today.lastCommittedLesson).toBeUndefined();
  expect(today.learningEvents).toEqual(before.learningEvents);
  expect(today.lessonGeneration).toBe((before.lessonGeneration || 0) + 1);
  expect(today.learningEvents.some((event: { eventType: string }) => event.eventType === 'attempt_submitted')).toBe(true);
  expect(today.pointsWallet).toEqual(before.pointsWallet);
  expect(await page.evaluate(key => localStorage.getItem(key), lessonKey)).toBeNull();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: '清空学习进度' }).click();
  const cleared = await read(page);
  expect(cleared.learningEvents).toEqual([]);
  expect(cleared.mentalMathRecords).toEqual([]);
  expect(cleared.learningDifficultyProgress).toEqual({});
  expect(cleared.pointsWallet).toEqual(before.pointsWallet);
  expect(await page.evaluate(() => localStorage.getItem('math-detective-parent-password-v1'))).toBe(password);
  await page.reload();
  expect((await read(page)).lastCommittedLesson).toBeUndefined();
});

test('failed reset retains the prior snapshot and reports failure', async ({ page }) => {
  await seed(page);
  await page.goto('/rewards');
  await enterParent(page);
  const before = await read(page);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === 'math-detective-state') throw new DOMException('Synthetic failure', 'QuotaExceededError');
      return original.call(this, key, value);
    };
  });
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: '重置今日课程' }).click();
  await expect(page.getByRole('status')).toContainText('重置未保存');
  expect(await read(page)).toEqual(before);
  expect(await page.evaluate(key => localStorage.getItem(key), lessonKey)).not.toBeNull();
});

test('child deep links work on load and hash changes; parent hash cannot unlock', async ({ page }) => {
  await page.goto('/rewards#wardrobe');
  await expect(page.getByRole('heading', { name: '试穿与装备' })).toBeVisible();
  await page.evaluate(() => { location.hash = 'honors'; });
  await expect(page.getByRole('button', { name: '荣誉', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.evaluate(() => { location.hash = 'points'; });
  await expect(page.getByRole('button', { name: '积分', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.evaluate(() => { location.hash = 'parent'; });
  await expect(page.getByRole('heading', { name: '家庭奖励设置' })).toHaveCount(0);
  await page.getByRole('button', { name: '家长', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '家长密码验证' })).toBeVisible();
});
