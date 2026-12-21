import { questionLearningMetadata } from '@/data/questions/progression';
import { isQuestionSafeForNewLesson } from '@/data/questions';
import { learningUnits } from './curriculum/learningPath';
import { getKnowledgePointsForGrade } from './curriculum/curriculumMap';
import { inferAnswerSchema } from './answerSchema';
import { getReviewQuestion, getReviewRecordId, hasViewedMistakeExplanation, isMistakeCorrected } from './mistakeReview';
import { isQuestionSafeForLesson } from './questionSafety';
import { summarizeSolving } from './solvingMetrics';
import type { GameState, LearningEvent, MistakeRecord, Question } from './types';

// Labels follow the two skill keys of each existing learning unit, in order.
const SKILL_NAMES: Record<string, readonly [string, string]> = {
  'g1-u1': ['20以内加法', '20以内减法'],
  'g1-u2': ['100以内数的组成', '100以内加减法'],
  'g1-u3': ['求相差数', '寻找未知量'],
  'g1-u4': ['认识平面图形', '图形分类'],
  'g1-u5': ['认识元和角', '时间与数量'],
  'g1-u6': ['寻找重复规律', '有序枚举'],
  'g2-u1': ['理解几个几', '乘法口诀'],
  'g2-u2': ['平均分', '求有几组'],
  'g2-u3': ['100以内加减', '两步应用题'],
  'g2-u4': ['长度单位', '经过的时间'],
  'g2-u5': ['图形特征', '位置与方向'],
  'g2-u6': ['周期规律', '枚举与等量'],
  'g3-u1': ['多位数乘法', '有余数的除法'],
  'g3-u2': ['两步数量关系', '逆向求未知量'],
  'g3-u3': ['单位分数', '十分位与小数'],
  'g3-u4': ['长方形周长', '用铺砖理解面积'],
  'g3-u5': ['经过时间', '质量与容量单位'],
  'g3-u6': ['读取数据表', '有序组合'],
  'g4-u1': ['万以内数位', '四则运算应用'],
  'g4-u2': ['多位数乘法', '运算性质'],
  'g4-u3': ['小数的数位', '小数加减'],
  'g4-u4': ['角的度量', '三角形分类'],
  'g4-u5': ['读取统计图表', '平均数'],
  'g4-u6': ['路程与时间', '周期与优化'],
  'g5-u1': ['小数乘法', '小数除法'],
  'g5-u2': ['因数与倍数', '整除规律'],
  'g5-u3': ['等值分数', '分数加减'],
  'g5-u4': ['多边形面积', '用单位立方体理解体积'],
  'g5-u5': ['解简单方程', '表达数量关系'],
  'g5-u6': ['解释数据', '有序枚举'],
  'g6-u1': ['分数乘法', '分数除法'],
  'g6-u2': ['等值的比', '解比例'],
  'g6-u3': ['求一个量的百分之几', '百分数变化'],
  'g6-u4': ['圆的周长', '圆的面积与体积'],
  'g6-u5': ['读取统计图', '解释统计结果'],
  'g6-u6': ['多步建模', '选择优化策略'],
};

export const GRADE_NAMES = ['一年级', '二年级', '三年级', '四年级', '五年级', '六年级'] as const;

export interface GrowthSkill {
  id: string;
  name: string;
  grade: string;
  firstAnswers: number;
  firstCorrect: number;
  independent: number;
  assisted: number;
  needsReinforcement: number;
  unknown: number;
  openMistakes: number;
  correctedMistakes: number;
  recordIds: string[];
  availableIds: string[];
}

export interface GrowthUnit {
  id: string;
  title: string;
  prerequisites: string[];
  skills: GrowthSkill[];
}

export interface GrowthGrade {
  grade: string;
  label: string;
  units: GrowthUnit[];
}

export interface TrendDay {
  date: string;
  firstAnswers: number;
  firstCorrect: number;
  independent: number;
  assisted: number;
  needsReinforcement: number;
  unknown: number;
}

/** The review screen uses the same catalog and safety checks as lesson selection. */
export function getGrowthReviewQuestion(record: MistakeRecord): Question | undefined {
  const question = getReviewQuestion(record);
  if (!question || !isQuestionSafeForNewLesson(question) || !isQuestionSafeForLesson(question).safe
    || !question.text?.trim() || question.answer === undefined || question.answer === null
    || String(question.answer).trim() === '') return undefined;
  const schema = question.answerSchema || inferAnswerSchema(question);
  if (schema.kind === 'choice' && schema.options.length < 2) return undefined;
  if (schema.kind === 'multi_field' && (!schema.fields.length || schema.fields.some(field => !field.id || !field.label))) return undefined;
  if (schema.kind === 'ordering' && !schema.itemIds.length) return undefined;
  return question;
}

export function isGrowthPracticeAvailable(state: GameState, record: MistakeRecord, now = new Date()): boolean {
  return !isMistakeCorrected(record) && !!getGrowthReviewQuestion(record)
    && !hasViewedMistakeExplanation(state, getReviewRecordId(record), now);
}

function uniqueEvents(events: readonly LearningEvent[]): LearningEvent[] {
  return [...new Map(events.filter(event => event && typeof event.eventId === 'string'
    && event.eventType !== 'legacy_snapshot' && event.eventType !== 'mistake_review_submitted'
    && event.questionInstanceId && Array.isArray(event.skillIds) && Number.isFinite(Date.parse(event.timestamp)))
    .map(event => [event.eventId, event])).values()]
    .sort((a, b) => (Date.parse(a.timestamp) || 0) - (Date.parse(b.timestamp) || 0));
}

/** First attempts belong to the first submission of an instance, never to a later retry. */
function instanceRows(events: readonly LearningEvent[]): LearningEvent[][] {
  const groups = new Map<string, LearningEvent[]>();
  for (const event of uniqueEvents(events)) {
    const rows = groups.get(event.questionInstanceId) || [];
    rows.push(event);
    groups.set(event.questionInstanceId, rows);
  }
  // A transfer instance may include older support rows without a source marker.
  // Exclude the entire instance when any of its rows identifies it as transfer.
  return [...groups.values()].filter(rows => !rows.some(event => event.source === 'transfer'));
}

function firstSubmission(rows: readonly LearningEvent[]) {
  return rows.find(event => event.eventType === 'attempt_submitted' && (event.result === 'correct' || event.result === 'incorrect'));
}

function growthSummary(rows: readonly LearningEvent[]) {
  const summary = summarizeSolving(rows);
  // Older submissions without an explicit first-attempt flag cannot establish independence.
  if (summary.independent && firstSubmission(rows)?.firstAttemptKnown !== true) {
    summary.unknown += summary.independent;
    summary.independent = 0;
  }
  return summary;
}

function emptySkill(id: string, name: string, grade: string): GrowthSkill {
  return { id, name, grade, firstAnswers: 0, firstCorrect: 0, independent: 0, assisted: 0,
    needsReinforcement: 0, unknown: 0, openMistakes: 0, correctedMistakes: 0, recordIds: [], availableIds: [] };
}

export function hasGrowthSkillEvidence(skill: GrowthSkill): boolean {
  return Boolean(skill.recordIds.length || skill.firstAnswers || skill.independent || skill.assisted || skill.needsReinforcement || skill.unknown);
}

export function buildGrowthTree(state: GameState, now = new Date()): { grades: GrowthGrade[]; unassigned: GrowthSkill } {
  const grades: GrowthGrade[] = GRADE_NAMES.map((label, index) => ({ grade: `G${index + 1}`, label,
    units: learningUnits.filter(unit => unit.grade === `G${index + 1}`).map(unit => ({ id: unit.id, title: unit.title, prerequisites: [...unit.prerequisiteUnitIds],
      skills: unit.skillKeys.map((key, i) => emptySkill(key, SKILL_NAMES[unit.id]?.[i] || unit.title, unit.grade)) })) }));
  const byId = new Map(grades.flatMap(grade => grade.units.flatMap(unit => unit.skills.map(skill => [skill.id, skill] as const))));
  const unassigned = emptySkill('unassigned', '未归属的历史记录', 'unknown');
  const rows = instanceRows(state.learningEvents || []);
  const byInstance = new Map(rows.map(group => [group[0].questionInstanceId, group]));
  for (const group of rows) {
    const first = firstSubmission(group);
    const summary = growthSummary(group);
    const ids = [...new Set(group.flatMap(event => event.skillIds))];
    const matched = ids.map(id => byId.get(id)).filter((skill): skill is GrowthSkill => !!skill);
    const targets = matched.length ? matched : [unassigned];
    for (const target of targets) {
      if (first && first.firstAttemptKnown === true) {
        target.firstAnswers++;
        if (first.result === 'correct') target.firstCorrect++;
      }
      target.independent += summary.independent;
      target.assisted += summary.assisted;
      target.needsReinforcement += summary.needsReinforcement;
      target.unknown += summary.unknown;
    }
  }
  const metadata = new Map(questionLearningMetadata.map(item => [item.questionId, item]));
  const seenRecords = new Set<string>();
  for (const record of state.mistakes || []) {
    const recordId = getReviewRecordId(record);
    if (seenRecords.has(recordId)) continue;
    seenRecords.add(recordId);
    const question = getReviewQuestion(record);
    const evidence = record.instanceId ? byInstance.get(record.instanceId)?.filter(event => event.questionId === record.questionId) || [] : [];
    let ids = [...new Set(evidence.flatMap(event => event.skillIds))].filter(id => byId.has(id));
    // Current catalog classification is usable only when the saved wording still matches.
    if (!ids.length && question?.text === record.questionText) {
      const entry = metadata.get(record.questionId);
      if (entry && question.gradeBand === `G${entry.unitId.match(/^g([1-6])-/)?.[1]}`) ids = entry.targetSkillKeys.filter(id => byId.has(id));
    }
    const targets = ids.length ? [...new Set(ids)].map(id => byId.get(id)!) : [unassigned];
    for (const target of targets) {
      target.recordIds.push(recordId);
      if (isMistakeCorrected(record)) target.correctedMistakes++;
      else target.openMistakes++;
      if (isGrowthPracticeAvailable(state, record, now)) target.availableIds.push(recordId);
    }
  }
  return { grades, unassigned };
}

/** Show only days with recorded evidence. Dates use the learner's local calendar. */
export function buildGrowthTrend(events: readonly LearningEvent[], now = new Date(), days = 7): TrendDay[] {
  const localDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const allowed = new Set<string>();
  for (let i = 0; i < days; i++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    allowed.add(localDay(date));
  }
  const grouped = new Map<string, TrendDay>();
  for (const rows of instanceRows(events)) {
    const first = firstSubmission(rows);
    const completion = rows.find(event => event.eventType === 'question_completed' || event.eventType === 'explanation_viewed');
    const timestamp = first?.timestamp || completion?.timestamp;
    if (!timestamp || !Number.isFinite(Date.parse(timestamp))) continue;
    const date = localDay(new Date(timestamp));
    if (!allowed.has(date)) continue;
    const row = grouped.get(date) || { date, firstAnswers: 0, firstCorrect: 0, independent: 0, assisted: 0, needsReinforcement: 0, unknown: 0 };
    if (first && first.firstAttemptKnown === true) {
      row.firstAnswers++;
      if (first.result === 'correct') row.firstCorrect++;
    }
    const summary = growthSummary(rows);
    row.independent += summary.independent;
    row.assisted += summary.assisted;
    row.needsReinforcement += summary.needsReinforcement;
    row.unknown += summary.unknown;
    if (row.firstAnswers || row.independent || row.assisted || row.needsReinforcement || row.unknown) grouped.set(date, row);
  }
  return [...grouped.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function getGrowthSkillLabel(id: string): string | undefined {
  for (const unit of learningUnits) {
    const index = unit.skillKeys.indexOf(id);
    if (index >= 0) return SKILL_NAMES[unit.id]?.[index] || unit.title;
  }
  for (let grade = 1; grade <= 6; grade++) {
    for (const semester of ['upper', 'lower'] as const) {
      const point = getKnowledgePointsForGrade(grade, semester).find(item => item.id === id);
      if (point) return point.name;
    }
  }
  return undefined;
}
