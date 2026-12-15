import assert from 'node:assert/strict';
import { DEFAULT_GAME_STATE, type LearningEvent, type MistakeRecord } from '@/lib/types';
import { getPracticeCount, getReviewRecordId, hasViewedMistakeExplanation, isMistakeCorrected, isPracticeAvailable, submitMistakeReview } from '@/lib/mistakeReview';

const now = new Date();
const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12);
const row: MistakeRecord = {
  questionId: 'g1_01', questionText: '6 + 3 = ?', myAnswer: '8', correctAnswer: 9,
  errorType: 'answer_wrong', date: now.toISOString(), retriedCorrect: false, instanceId: 'instance-1',
};
const event: LearningEvent = {
  eventId: 'view', schemaVersion: 1, childProfileId: 'child', deviceId: 'device',
  sessionId: 'session', lessonId: 'lesson', questionInstanceId: 'instance-1', questionId: row.questionId,
  questionVersion: '1', skillIds: [], eventType: 'explanation_viewed', actionId: 'view',
  attemptId: 'view', timestamp: now.toISOString(), hintLevel: 'full', completionMode: 'assisted',
};
const state = { ...DEFAULT_GAME_STATE, mistakes: [row], learningEvents: [event] };
const id = getReviewRecordId(row);
assert.equal(hasViewedMistakeExplanation(state, id, now), true);
assert.equal(hasViewedMistakeExplanation(state, id, tomorrow), false);
assert.equal(isPracticeAvailable(state, row, now), false);
assert.equal(isPracticeAvailable(state, row, tomorrow), true);
assert.equal(getPracticeCount(state), 0);
assert.equal(submitMistakeReview(state, { recordId: id, answer: '9', actionId: 'review' }, now).ok, false);
assert.equal(isMistakeCorrected({ ...row, retriedCorrect: true }), true);
assert.equal(isMistakeCorrected({ ...row, retriedCorrect: true, reviewStatus: 'open' }), false);
assert.equal(isMistakeCorrected({ ...row, reviewStatus: 'corrected' }), true);
assert.equal(getPracticeCount({ ...state, learningEvents: [{ ...event, questionInstanceId: 'other' }] }), 1);
console.log('PASS practice availability, correction status and explanation gate');
