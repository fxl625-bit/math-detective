import assert from 'node:assert/strict';
import { DEFAULT_GAME_STATE, type LearningEvent } from '@/lib/types';
import { resetProgress } from '@/lib/resetProgress';
import { buildDailyLesson } from '@/lib/lessonPlanner';
import { claimCheckin } from '@/lib/familyPoints';

const now = new Date();
const event: LearningEvent = {
  eventId: 'event-1', schemaVersion: 1, childProfileId: 'child', deviceId: 'device',
  sessionId: 'session', lessonId: 'lesson', questionInstanceId: 'instance', questionId: 'q',
  questionVersion: '1', skillIds: [], eventType: 'attempt_submitted', actionId: 'answer',
  attemptId: 'answer', timestamp: now.toISOString(), hintLevel: 'none', completionMode: 'independent',
  result: 'correct', firstAttemptKnown: true,
};
const checked = claimCheckin({
  ...DEFAULT_GAME_STATE,
  learningEvents: [event, { ...event, eventId: 'event-2', eventType: 'question_completed' },
    { ...event, eventId: 'event-3', eventType: 'explanation_viewed' },
    { ...event, eventId: 'event-4', eventType: 'lesson_completed' }],
}, now).state;
const today = resetProgress(checked, 'today', now);
assert.deepEqual(today.learningEvents, checked.learningEvents);
assert.deepEqual(today.pointsWallet, checked.pointsWallet);
assert.equal(claimCheckin(today, now).pointsDelta, 0);
const profile = { gradeBand: 'G1' as const, streakDays: 0, recentAccuracy: 100, weakSkills: [], dailyQuestionCount: 0, skillLevel: 1 };
const original = buildDailyLesson(profile, [], [], checked);
const regenerated = buildDailyLesson(profile, [], [], today);
assert.notEqual(regenerated.lessonId, original.lessonId);
assert.ok(regenerated.steps.every(step => !original.steps.some(old => old.questionInstanceId === step.questionInstanceId)));
assert.equal(buildDailyLesson(profile, [], [], today).lessonId, regenerated.lessonId);
const cleared = resetProgress(today, 'learning', now);
assert.deepEqual(cleared.learningEvents, []);
assert.deepEqual(cleared.mentalMathRecords, []);
assert.deepEqual(cleared.learningDifficultyProgress, {});
assert.deepEqual(cleared.pointsWallet, checked.pointsWallet);
assert.equal(claimCheckin(resetProgress(cleared, 'all', now), now).pointsDelta, 0);
console.log('PASS parent reset history, lesson identity and points protections');
