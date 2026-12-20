import type { Question } from '@/lib/types';
import { makeTransferEntry } from './helpers';
import { reviewedInformation } from './reviewed-information';
import { reviewedLower } from './reviewed-lower';
import { reviewedUpper } from './reviewed-upper';
import type { Side } from './reviewed-types';

const pairs = new Map([...reviewedLower, ...reviewedInformation, ...reviewedUpper].map(pair => [pair.id, pair]));

function content(side: Side): Side {
  if (side.answerSchema) return side;
  if (side.subAnswers) return { ...side, answerType: 'multi_answer', answerSchema: {
    kind: 'multi_field', fields: side.subAnswers.map(({ id, label, unit }) => ({ id, label, unit, kind: 'integer', min: 0 })),
  } };
  return { ...side, answerType: 'number', answerSchema: Number.isInteger(side.answer)
    ? { kind: 'integer', min: 0 } : { kind: 'decimal', min: 0, decimalPlaces: 2 } };
}

// Keep the curriculum identity for old lessons. Never carry obsolete answer fields,
// diagrams, keyword highlighting or reasoning steps into a rewritten prompt.
export function reviseSource(old: Question): Question {
  const pair = pairs.get(old.id);
  if (!pair || old.questionVersion === '2.17.0') return old;
  const side = content(pair.source);
  const { id, gradeBand, domain, cognitiveSkills, operation, difficulty, category,
    curriculumGrade, curriculumSemester, curriculumSkillIds, skillIds, prerequisiteSkills,
    assessmentTier, difficultyProfile, isExtendedThinking, isStretch, isTwoStep, isReview,
    caseId, levelId, problemType, themeTags, sceneType } = old;
  const logic = id === 'g1t_11';
  return {
    id, gradeBand, domain, cognitiveSkills, difficulty,
    operation: id === 'miss_01' ? 'addition' : operation,
    category: id === 'miss_01' ? 'addition' : category,
    curriculumGrade, curriculumSemester, prerequisiteSkills, assessmentTier, difficultyProfile,
    isExtendedThinking, isStretch, isTwoStep, isReview, caseId, levelId, problemType, themeTags, sceneType,
    skillIds: logic ? ['logic:simple_ordering'] : skillIds,
    curriculumSkillIds: logic ? ['logic:simple_ordering'] : curriculumSkillIds,
    questionVersion: '2.17.0', qualityStatus: 'pass', visualKey: 'thinking',
    requiresAnswer: true, requiresEquation: false, stepCompatibility: side.answerType === 'choice'
      ? ['full_solve', 'answer_only', 'spot_missing_info'] : ['full_solve', 'answer_only'],
    questionMeaningOptions: [], questionMeaningMode: 'direct', correctMeaning: '',
    keywords: [], noisePhrases: [], usefulPhrases: [],
    ...side,
    solutionStepsDetailed: side.solutionSteps.map((explanation, i) => ({ stepTitle: `第${i + 1}步`, explanation })),
  };
}

export function reviewedEntries(sources: readonly Question[], progression: boolean) {
  return sources.flatMap(source => {
    const pair = pairs.get(source.id);
    if (!pair || source.id.startsWith('prog_') !== progression || source.questionVersion !== '2.17.0'
      || source.text !== pair.source.text || source.answer !== pair.source.answer) return [];
    const witness = (q: Side) => ({ prompt: q.text, facts: q.numbers, target: pair.target });
    return [makeTransferEntry(source, content(pair.variant), {
      family: `reviewed-${pair.id}`, targetRole: pair.target, roles: ['已知条件', pair.target],
      operations: [pair.strategy], units: [], invariants: [pair.target, pair.strategy],
    }, { kind: 'structural', model: 'reviewed-pair-v1', source: witness(pair.source), variant: witness(pair.variant) },
    source.answerType === 'choice' ? 'structural-proof' : 'numeric-distinct')];
  });
}
