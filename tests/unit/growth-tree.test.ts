import assert from 'node:assert/strict';
import { getQuestionById } from '@/data/questions';
import { buildGrowthTree, buildGrowthTrend, getGrowthReviewQuestion, getGrowthSkillLabel, hasGrowthSkillEvidence, isGrowthPracticeAvailable } from '@/lib/growthTree';
import { getReviewRecordId } from '@/lib/mistakeReview';
import { createSolvingEvidence } from '@/lib/independentSolving';
import { DEFAULT_GAME_STATE, type LearningEvent, type MistakeRecord } from '@/lib/types';

const now = new Date(2026, 11, 20, 12);
const timestamp = now.toISOString();
const independent = { ...createSolvingEvidence(), phase: 'review' as const, firstAttemptCorrect: true,
  independentCorrect: true, finalCorrect: true, attemptCount: 1, masteryStatus: 'independent' as const, outcome: 'first_independent' as const };
const skill = 'g1-u1:add-within-20';
function event(id: string, instance: string, type: LearningEvent['eventType'], extra: Partial<LearningEvent> = {}): LearningEvent {
  return { eventId: id, schemaVersion: 1, childProfileId: 'child', deviceId: 'device', sessionId: 'session',
    lessonId: 'lesson', questionInstanceId: instance, questionId: 'g1_01', questionVersion: '1', skillIds: [skill],
    grade: 'G1', eventType: type, actionId: id, attemptId: id, timestamp, hintLevel: 'none', completionMode: 'independent', firstAttemptKnown: true, ...extra };
}
const q = getQuestionById('g1_01')!;
const record: MistakeRecord = { questionId: q.id, questionText: q.text, myAnswer: '0', correctAnswer: q.answer,
  errorType: 'answer_wrong', date: timestamp, retriedCorrect: false, instanceId: 'wrong-instance' };
const unsafe: MistakeRecord = { ...record, questionId: 'unsafe-snapshot', questionText: '不合规旧题', instanceId: 'unsafe-instance',
  questionSnapshot: { id: 'unsafe-snapshot', text: '不合规旧题', answer: 9, answerType: 'number', qualityStatus: 'unsafe' } as MistakeRecord['questionSnapshot'] };
const unknown: MistakeRecord = { ...record, questionId: 'removed', questionText: '旧题', instanceId: 'unknown-instance' };
const corrected: MistakeRecord = { ...record, instanceId: 'corrected-instance', reviewStatus: 'corrected', retriedCorrect: true };
const events = [
  event('a', 'right', 'attempt_submitted', { result: 'correct', solvingEvidence: independent }),
  event('b', 'right', 'question_completed', { solvingEvidence: independent }),
  event('c', 'wrong-instance', 'attempt_submitted', { result: 'incorrect' }),
  event('d', 'wrong-instance', 'attempt_submitted', { result: 'correct', firstAttemptKnown: false }),
  event('e', 'wrong-instance', 'question_completed', { completionMode: 'assisted', solvingEvidence: {
    ...independent, firstAttemptCorrect: false, independentCorrect: false, attemptCount: 2, masteryStatus: 'assisted', outcome: 'retry_correct',
  } }),
  event('f', 'legacy', 'legacy_snapshot', { result: 'correct', firstAttemptKnown: false }),
  event('g', 'transfer', 'attempt_submitted', { result: 'correct', source: 'transfer', parentQuestionInstanceId: 'right' }),
  event('h', 'review', 'mistake_review_submitted', { result: 'correct' }),
  event('i', 'old-complete', 'question_completed'),
];
const state = { ...DEFAULT_GAME_STATE, mistakes: [record, unsafe, unknown, corrected], learningEvents: [...events, events[0]] };
const tree = buildGrowthTree(state, now);
assert.equal(tree.grades.length, 6);
assert.ok(tree.grades.every(grade => grade.units.length > 0));
const node = tree.grades[0].units.flatMap(unit => unit.skills).find(item => item.id === skill)!;
assert.equal(node.firstAnswers, 2, 'retries, transfer, review, legacy and duplicate events do not inflate first answers');
assert.equal(node.firstCorrect, 1);
assert.equal(node.independent, 1);
assert.equal(node.assisted, 1);
assert.ok(node.availableIds.includes(getReviewRecordId(record)));
assert.ok(!node.availableIds.includes(getReviewRecordId(corrected)));
assert.equal(getGrowthReviewQuestion(unsafe), undefined, 'quarantined questions cannot be practiced');
assert.equal(getGrowthReviewQuestion(unknown), undefined, 'missing questions cannot be practiced');
assert.ok(tree.unassigned.recordIds.includes(getReviewRecordId(unknown)), 'unknown history stays unassigned');
assert.equal(isGrowthPracticeAvailable({ ...state, reviewExplanationViews: { [getReviewRecordId(record)]: timestamp } }, record, now), false);
assert.equal(isGrowthPracticeAvailable({ ...state, reviewExplanationViews: { [getReviewRecordId(record)]: new Date(2026, 11, 19, 12).toISOString() } }, record, now), true);
assert.equal(getGrowthSkillLabel(skill), '20以内加法');
assert.equal(getGrowthSkillLabel('unknown:unknown'), undefined);
const trend = buildGrowthTrend([...events, events[0]], now);
assert.equal(trend.length, 1);
assert.equal(trend[0].firstAnswers, 2);
assert.equal(trend[0].firstCorrect, 1);
assert.equal(trend[0].independent, 1);
assert.equal(trend[0].assisted, 1);
assert.equal(trend[0].unknown, 1);
assert.deepEqual(buildGrowthTrend([], now), []);
assert.deepEqual(buildGrowthTrend([event('old', 'old', 'attempt_submitted', {
  result: 'correct', timestamp: new Date(2026, 11, 1, 12).toISOString(),
})], now), []);

const boundaryEvents = [
  event('transfer-help', 'mixed-transfer', 'support_used', { source: undefined }),
  event('transfer-answer', 'mixed-transfer', 'attempt_submitted', { source: 'transfer', result: 'correct', solvingEvidence: independent }),
  event('transfer-complete', 'mixed-transfer', 'question_completed', { source: undefined, solvingEvidence: independent }),
  event('unknown-first', 'old-unknown', 'attempt_submitted', { firstAttemptKnown: undefined, result: 'correct', solvingEvidence: independent, skillIds: [] }),
  event('unknown-complete', 'old-unknown', 'question_completed', { solvingEvidence: independent, skillIds: [] }),
  event('explained', 'explanation-only', 'explanation_viewed', { firstAttemptKnown: false, skillIds: [] }),
];
const boundaryTree = buildGrowthTree({ ...DEFAULT_GAME_STATE, learningEvents: boundaryEvents }, now);
const boundaryNode = boundaryTree.grades[0].units[0].skills[0];
assert.equal(boundaryNode.firstAnswers, 0, 'all rows of a transfer instance are excluded');
assert.equal(boundaryNode.independent, 0, 'unmarked transfer support cannot leak into original evidence');
assert.equal(boundaryTree.unassigned.firstAnswers, 0, 'missing firstAttemptKnown remains unknown');
assert.equal(boundaryTree.unassigned.independent, 0, 'unknown first attempt cannot prove independence');
assert.equal(boundaryTree.unassigned.unknown, 1);
assert.equal(boundaryTree.unassigned.needsReinforcement, 1, 'explanation-only instances remain visible');
assert.equal(boundaryTree.unassigned.recordIds.length, 0);
assert.equal(hasGrowthSkillEvidence(boundaryTree.unassigned), true);
const boundaryTrend = buildGrowthTrend(boundaryEvents, now);
assert.equal(boundaryTrend[0].firstAnswers, 0);
assert.equal(boundaryTrend[0].independent, 0);
assert.equal(boundaryTrend[0].unknown, 1);
assert.equal(boundaryTrend[0].needsReinforcement, 1);
console.log('PASS growth tree: recorded evidence, safe review, unknown history and daily trends');
