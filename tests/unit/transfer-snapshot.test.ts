import assert from 'node:assert/strict';
import { getQuestionById } from '@/data/questions';
import { getDefaultPhasesForStepType } from '@/lib/lessonPlanner';
import { commitLessonTransaction } from '@/lib/lessonTransaction';
import { DEFAULT_GAME_STATE, type LearningSettings, type TodayLesson } from '@/lib/types';

const sourceId = 'prog_g2_u1_03';
const originalScope: LearningSettings = {
  schemaVersion: 1,
  grade: 'G2',
  semester: 'upper',
  semesterSource: 'manual',
  textbookEdition: 'generic_cn',
  unitId: 'g2-u1',
  learnedTableRange: [3, 5],
  dailyGoal: 6,
  challengePreference: 'balanced',
};
const learnedScope = { ...originalScope, learnedTableRange: [2, 4] };
const nextGrade: LearningSettings = { ...learnedScope, grade: 'G3', unitId: 'g3-u1', learnedTableRange: null };
const nextUnit: LearningSettings = { ...learnedScope, unitId: 'g2-u3', learnedTableRange: null };

function tryTransfer(
  settingSnapshot: TodayLesson['settingSnapshot'],
  currentSettings: LearningSettings,
  olderCourse?: Pick<LearningSettings, 'unitId' | 'learnedTableRange'>,
  questionId = sourceId,
) {
  const question = getQuestionById(questionId)!;
  const lesson: TodayLesson & { curriculumSnapshot?: typeof olderCourse } = {
    date: '2026-12-15',
    lessonId: 'course-with-fixed-table-range',
    steps: [{
      id: 'table-question', type: 'answer_only', title: '做一题', description: '独立作答',
      questionId: question.id, phases: getDefaultPhasesForStepType('answer_only', question),
      currentPhaseIndex: 0, status: 'current', requiresAnswer: true, questionInstanceId: 'original-table-question',
    }],
    currentStepIndex: 0,
    completed: false,
    settingSnapshot,
    curriculumSnapshot: olderCourse,
  };
  const gameState = { ...DEFAULT_GAME_STATE, parentSettings: {
    ...DEFAULT_GAME_STATE.parentSettings, gradeBand: currentSettings.grade, learningSettings: currentSettings,
  } };
  const reveal = commitLessonTransaction({
    state: { lesson, gameState },
    action: 'reveal_explanation', payload: { questionId: question.id, actionId: 'show-solution' }, source: 'transfer-snapshot-test',
  });
  assert.equal(reveal.changed, true);
  const start = commitLessonTransaction({
    state: reveal.nextState, action: 'start_transfer',
    payload: { questionId: question.id, actionId: 'start-variant' }, source: 'transfer-snapshot-test',
  });
  assert.equal(start.changed, true);
  assert.equal(start.nextLesson.steps[0].solving?.independentCorrect, false);
  return start.nextLesson.steps[0].transfer;
}

for (const currentSettings of [originalScope, learnedScope, nextGrade, nextUnit]) {
  const transfer = tryTransfer(originalScope, currentSettings);
  assert.equal(transfer?.status, 'deferred', 'the original lesson did not authorize the variant factors');
  assert.match(transfer?.unavailableReason || '', /乘除口诀尚未确认/);
  assert.equal(tryTransfer(learnedScope, currentSettings)?.status, 'pending', 'the original lesson covered the variant factors');
}

assert.equal(tryTransfer(undefined, nextGrade)?.status, 'deferred', 'legacy source metadata still identifies the G2 multiplication unit');
assert.equal(tryTransfer(undefined, nextGrade, originalScope)?.status, 'deferred');
assert.equal(tryTransfer(undefined, nextGrade, learnedScope)?.status, 'pending', 'legacy curriculum snapshots can prove the learned rows');
assert.equal(tryTransfer(undefined, nextGrade, undefined, 'prog_g2_u1_01')?.status, 'pending', 'equal-groups concepts do not require memorized facts');
console.log('PASS transfer scope remains fixed across grade, unit and learned-row changes; legacy scope is preserved');
