import assert from 'node:assert/strict';
import { generateQuestions, checkMentalMathAnswer, summarizeSession, buildMentalMathMistakes } from '@/lib/mentalMath';

for (const grade of ['G1', 'G2', 'G3', 'G4', 'G5', 'G6']) {
  for (const rng of [() => 0, () => 0.999999999]) {
    const questions = generateQuestions('mixed', grade, 40, { rng, learnedTableRange: [2, 3, 5] });
    assert.equal(new Set(questions.map(q => q.id)).size, questions.length);
    for (const op of new Set(questions.map(q => q.operation))) {
      const group = questions.filter(q => q.operation === op);
      assert.ok(group.length >= 2);
      assert.ok(new Set(group.map(q => q.text)).size >= 2, grade + op);
      for (let i = 1; i < group.length; i++) assert.notEqual(group[i].text, group[i - 1].text, grade + op);
    }
    for (const q of questions) assert.ok(checkMentalMathAnswer(String(q.answer), q), q.text);
  }
}
const g2 = generateQuestions('multiplication', 'G2', 10, { learnedTableRange: [3], rng: () => 0 });
assert.ok(g2.every(q => !q.method?.includes('=')));
const g4 = generateQuestions('subtraction', 'G4', 8, { rng: () => 0.5 });
assert.ok(g4.every(q => /再减去/.test(q.method || '')));
const g3 = generateQuestions('division', 'G3', 8, { rng: () => 0.5 });
assert.ok(g3.every(q => /商|整除|乘几/.test(q.method || '')));
const q = g3[0];
const session = summarizeSession({ id: 'oral', date: '2026-12-15', grade: 'G3', operation: 'division', totalQuestions: 1,
  completedAt: '2026-12-15T00:00:00Z', answers: [{ questionId: q.id, correct: false, submitted: '999', answer: q.answer,
    timeMs: 123, finalCorrect: true, attempts: 2, questionSnapshot: { id: q.id, text: q.text, answer: q.answer, answerType: 'number' } }] });
assert.equal(session.correctCount, 0);
assert.equal(buildMentalMathMistakes(session)[0].questionText, q.text);
assert.equal(buildMentalMathMistakes(session)[0].retriedCorrect, true);
console.log('PASS oral variety and first attempt evidence');
