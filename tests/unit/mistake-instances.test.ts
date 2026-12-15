import assert from 'node:assert/strict';
import { addMistake, mergeMistakeInstances } from '@/lib/storage';
import { DEFAULT_GAME_STATE, type MistakeRecord } from '@/lib/types';

const row: MistakeRecord = {
  questionId: 'q1', instanceId: 'a', date: '2026-12-12T08:10:00.000Z',
  questionText: '1+1', correctAnswer: '2', myAnswer: '3', errorType: 'answer_wrong', retriedCorrect: false,
};
const retry = { ...row, date: '2026-12-12T08:11:00.000Z', myAnswer: '4' };
const first = addMistake(structuredClone(DEFAULT_GAME_STATE), row);
assert.equal(addMistake(first, retry), first);
const earlier = mergeMistakeInstances([{ ...retry, reviewStatus: 'corrected', correctedAt: retry.date }, row]);
assert.equal(earlier.length, 1);
assert.equal(earlier[0].myAnswer, '3');
assert.equal(earlier[0].reviewStatus, 'corrected');
assert.equal(earlier[0].correctedAt, retry.date);
assert.equal(mergeMistakeInstances([row, { ...row, instanceId: 'b' }, { ...row, instanceId: undefined }, { ...row, instanceId: undefined }]).length, 4);
