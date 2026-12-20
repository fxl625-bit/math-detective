import type { Question } from '@/lib/types';
import { makeTransferEntry } from './helpers';
import type { TransferBatch, TransferExpression, TransferProof, TransferRelation } from './types';
import { buildLegacyGrade3Transfers } from './legacy-grade3';
import { buildLegacyGrade4Transfers } from './legacy-grade4';
import { buildLegacyGrade5Transfers } from './legacy-grade5';
import { buildLegacyGrade6Transfers } from './legacy-grade6';

/** Legacy upper-grade content is split into fixed, source-bound grade recipes. */
export function buildLegacyUpperTransfers(sources: readonly Question[]): TransferBatch {
  const batches = [buildLegacyGrade3Transfers(sources), buildLegacyGrade4Transfers(sources),
    buildLegacyGrade5Transfers(sources), buildLegacyGrade6Transfers(sources)];
  const entries = batches.flatMap(batch => batch.entries);
  const gaps = batches.flatMap(batch => batch.gaps);
  return { entries, gaps };
}

export interface UpperArithmeticRecipe {
  id: string; tree: TransferExpression; sourceFacts: Record<string, number>; sourceAnchors: Record<string, string>;
  facts: Record<string, number>; anchors: Record<string, string>; text: string; numbers: number[];
  unit: string; relationText: string; sourceAnswer: number; decimals?: number; format?: TransferProof['format'];
}

function evaluate(node: TransferExpression, facts: Record<string, number>): number {
  if (typeof node === 'number') return node;
  if ('fact' in node) return facts[node.fact];
  const values = node.args.map(arg => evaluate(arg, facts));
  switch (node.op) {
    case 'add': return values.reduce((a, b) => a + b, 0);
    case 'sub': return values[0] - values[1];
    case 'mul': return values.reduce((a, b) => a * b, 1);
    case 'div': return values[0] / values[1];
    case 'pow': return values[0] ** values[1];
    case 'min': return Math.min(...values);
    case 'max': return Math.max(...values);
    case 'floor': return Math.floor(values[0]);
    case 'ceil': return Math.ceil(values[0]);
  }
}
export function buildUpperArithmeticBatch(sources: readonly Question[], grade: 'G4'|'G5'|'G6', recipes: readonly UpperArithmeticRecipe[]): TransferBatch {
  const byId = new Map(sources.filter(source => source.gradeBand === grade).map(source => [source.id, source]));
  const entries: TransferBatch['entries'] = [], gaps: TransferBatch['gaps'] = [];
  const storedAnswer = (answer: Question['answer']): number => typeof answer === 'string' && /%$/.test(answer)
    ? Number(answer.slice(0, -1)) / 100 : Number(answer);
  for (const recipe of recipes) {
    const source = byId.get(recipe.id);
    if (!source) continue;
    if (Math.abs(evaluate(recipe.tree, recipe.sourceFacts) - recipe.sourceAnswer) > 1e-10 || Math.abs(storedAnswer(source.answer) - recipe.sourceAnswer) > 1e-10) {
      gaps.push({ sourceId: recipe.id, reason: 'source-proof-conflict', detail: '固定题干事实和显式运算关系不匹配当前原题答案。' }); continue;
    }
    const rawAnswer = evaluate(recipe.tree, recipe.facts);
    const answer = recipe.format === 'percent' ? rawAnswer : recipe.decimals !== undefined ? Number(rawAnswer.toFixed(recipe.decimals)) : Math.abs(rawAnswer - Math.round(rawAnswer)) < 1e-10 ? Math.round(rawAnswer) : rawAnswer;
    if (!Number.isFinite(answer) || answer === recipe.sourceAnswer || (recipe.format !== 'percent' && recipe.decimals === undefined && !Number.isInteger(answer)) || (recipe.format !== 'percent' && recipe.decimals !== undefined && Math.abs(Number(answer.toFixed(recipe.decimals)) - answer) > 1e-10)) {
      gaps.push({ sourceId: recipe.id, reason: 'variant-domain-conflict', detail: '候选值不满足答案差异、有限数或题型精度约束。' }); continue;
    }
    const displayValue = recipe.format === 'percent' ? answer * 100 : answer;
    const display = recipe.format === 'percent' ? `${displayValue}%` : recipe.decimals === undefined ? String(answer) : answer.toFixed(recipe.decimals).replace(/0+$/, '').replace(/\.$/, '');
    const relation: TransferRelation = { family: `legacy-${recipe.id}`, targetRole: '题干要求的量', roles: Object.keys(recipe.facts), operations: [recipe.relationText], units: [recipe.unit], invariants: ['源题与变式使用同一显式算术树', '事实锚点逐项存在于完整题干', '答案数值与原题不同'] };
    const proof = (facts: Record<string, number>, anchors: Record<string, string>): TransferProof => ({ facts, anchors, result: recipe.tree, format: recipe.format || 'number', precision: recipe.decimals });
    const content = makeTransferEntry(source, { text: recipe.text, numbers: recipe.numbers, answer: recipe.format === 'percent' ? display : answer, answerType: 'number', equation: `${recipe.relationText}，结果为${display}`, answerSentence: `答案是${display}${recipe.format === 'percent' ? '' : recipe.unit}。`, explanation: `${recipe.relationText}，计算得到${display}${recipe.format === 'percent' ? '' : recipe.unit}。`, solutionSteps: [`根据题干中的已知数量，按“${recipe.relationText}”列式。`, `计算结果：${display}${recipe.format === 'percent' ? '' : recipe.unit}。`], hints: ['逐项找出题干中的已知条件。', `保持“${recipe.relationText}”的数量关系计算。`] }, relation, { kind: 'arithmetic', source: proof(recipe.sourceFacts, recipe.sourceAnchors), variant: proof(recipe.facts, recipe.anchors) });
    entries.push(content);
  }
  return { entries, gaps };
}
