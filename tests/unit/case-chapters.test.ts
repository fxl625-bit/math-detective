import assert from 'node:assert/strict';
import { caseChapter, chapters } from '@/lib/caseChapters';
import type { LearningEvent, TodayLesson } from '@/lib/types';

const today = { date: '2026-12-21', lessonId: 'now', completed: false, steps: [], settingSnapshot: { grade: 'G2' } } as unknown as TodayLesson;
function evidence(day: number, grade = 'G2', kind = 'lesson_completed') {
  return { lessonId: 'past' + day, timestamp: '2026-12-' + day + 'T12:00:00', grade, eventType: kind } as LearningEvent;
}
const history = [evidence(18),evidence(18),evidence(19,'G1'),evidence(19,'G2','question_completed'),evidence(20),evidence(21),evidence(22)];
assert.equal(caseChapter(today, history).index, 2);
assert.equal(caseChapter(today, history).unlocked, 3);
assert.equal(caseChapter(today, history).tier, 'junior');
assert.equal(caseChapter(today, history).district, '风车港');
assert.equal(caseChapter({ ...today, completed:true }, history).index, 2);
assert.equal(caseChapter({ ...today, settingSnapshot:undefined }, history, 'G3').tier, 'middle');
assert.equal(caseChapter({ ...today, settingSnapshot:undefined }, history, 'G6').tier, 'senior');
assert.equal(caseChapter(today, Array.from({length:7},(_,i)=>evidence(10+i))).unlocked,6);
assert.equal(caseChapter(today, Array.from({length:7},(_,i)=>evidence(10+i))).index,1);
assert.equal(chapters.length,6);
assert.ok(chapters.every(c => c.clues.length === 6 && new Set(c.clues).size === 6));