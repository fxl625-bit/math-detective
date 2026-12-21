import { expect, test, type Page } from '@playwright/test';

async function seedEvidence(page: Page) {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('v3-rewards-seeded')) return;
    sessionStorage.setItem('v3-rewards-seeded', '1');
    const today = new Date().toISOString();
    const day = today.slice(0, 10);
    const events = Array.from({ length: 3 }, (_, index) => ({
      eventId: `v3-event-${index}`, schemaVersion: 1, childProfileId: 'fixture-child', deviceId: 'fixture-device',
      sessionId: 'fixture-session', lessonId: 'fixture-lesson', questionInstanceId: `instance-${index}`,
      questionId: `fixture-question-${index}`, questionVersion: '1', skillIds: [`skill-${index}`],
      role: 'stretch', eventType: 'question_completed', actionId: `action-${index}`, attemptId: `attempt-${index}`,
      timestamp: today, hintLevel: 'none', completionMode: 'independent', result: 'completed', source: 'original',
    }));
    localStorage.setItem('math-detective-state', JSON.stringify({
      version: 9, stars: 0, streak: 0, lastPlayDate: day, lastCheckinDate: '', lastStreakCheckDate: day,
      completedToday: 0, totalCompleted: 3, correctCount: 3, wrongCount: 0, answerAttempts: 3, level: 1,
      badges: [], completedQuestions: events.map(event => event.questionId), mistakes: [],
      parentRewards: [], rewardRedemptions: [], parentGateAttempts: [], weeklySnapshots: [], resumeCards: 1,
      parentSettings: { gradeBand: 'G1', dailyGoal: 6, maxDifficulty: 5, semester: 'lower' },
      skillMistakes: {}, skillLevel: 1, decorations: [], collectibleCards: [], questionReviewDates: {},
      questionReviewCounts: {}, attemptRecords: [], learningEvents: events,
    }));
  });
}

test('collection reveals conditions and derives stage titles from recorded questions', async ({ page }) => {
  await seedEvidence(page);
  await page.goto('/rewards#honors');
  await expect(page.getByRole('heading', { name: '成就勋章', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: '侦探阶段称号' })).toContainText('见习侦探');
  const first = page.locator('details').filter({ hasText: '线索探索·初探' }).first();
  await first.locator('summary').click();
  await expect(first).toContainText('累计1道不同题');
  await first.getByRole('button', { name: '展示勋章' }).click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: '线索探索·初探' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(first.getByRole('button', { name: '展示勋章' })).toBeFocused();
  const hidden = page.locator('details').filter({ hasText: '未揭晓的隐藏成就' }).first();
  await hidden.locator('summary').click();
  await expect(hidden).toContainText('累计40道不同题');
  const thinking = page.getByRole('button', { name: /^思维挑战/ });
  await thinking.click();
  await expect(thinking).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText('思维挑战·初探', { exact: true })).toBeVisible();
});

test('theme set equips earned pieces only and renders its effect on the home fox', async ({ page }) => {
  await seedEvidence(page);
  await page.goto('/rewards#wardrobe');
  await expect(page.getByRole('heading', { name: '换上你的侦探装备' })).toBeVisible();
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('math-detective-state') || '{}'));
  await page.getByText('主题套装收藏', { exact: true }).click();
  const space = page.getByRole('article').filter({ hasText: '星际航行' });
  await expect(space).toContainText('5 / 7 件已解锁');
  await space.getByRole('button', { name: '装备已解锁部件' }).click();
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('math-detective-state') || '{}'));
  expect(after.decorations).toEqual(expect.arrayContaining(['fox_space_hat', 'fox_space_coat', 'fox_space_pet', 'fox_space_aura', 'fox_space_background']));
  expect(after.decorations).not.toContain('fox_space_badge');
  expect(after.learningEvents).toEqual(before.learningEvents);
  expect(after.pointsWallet).toEqual(before.pointsWallet);
  await page.getByRole('button', { name: '伙伴', exact: true }).click();
  const pet = page.getByRole('article').filter({ hasText: '星际主题伙伴' });
  await expect(pet.getByRole('button', { name: '卸下' })).toBeVisible();
  await page.goto('/');
  await expect(page.getByTestId('mascot-set-effect')).toHaveAttribute('data-theme', 'space');
  await page.reload();
  await expect(page.getByTestId('mascot-set-effect')).toHaveAttribute('data-theme', 'space');
});

test('locked previews and mobile collection do not change saved data or overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seedEvidence(page);
  await page.goto('/rewards#wardrobe');
  await expect(page.getByRole('heading', { name: '换上你的侦探装备' })).toBeVisible();
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('math-detective-state') || '{}'));
  await page.getByRole('button', { name: '场景', exact: true }).click();
  const locked = page.getByRole('article').filter({ hasText: '未解锁' }).first();
  await locked.getByRole('button', { name: '试穿' }).click();
  await expect(locked.getByRole('button', { name: '未解锁' })).toBeDisabled();
  await page.getByText('主题套装收藏', { exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('math-detective-state') || '{}'));
  expect(after.decorations).toEqual(before.decorations);
  expect(after.learningEvents).toEqual(before.learningEvents);
  expect(after.pointsWallet).toEqual(before.pointsWallet);
});
