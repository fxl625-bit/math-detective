import type { Question } from '@/lib/types';
import type { TransferEntry } from '@/data/questions/transfers/types';
import { verifyLower } from './reviewedLowerProof';
import { verifyUpper } from './reviewedUpperProof';

type Criterion = [RegExp, RegExp, RegExp, (x: number, y: number, z: number) => number];
// Capture only the two possible story contexts. In each, vary the absent quantity
// while holding the given data fixed. A distractor leaves multiple totals possible.
const criteria: Record<string, Criterion> = {
  miss_01: [/送给同桌(\d+).+还剩一些/, /^[她他]还剩(\d+)(颗糖|张贴纸)$/, /^(同桌原来有|送出的)/, (x, _, z) => x + z],
  miss_02: [/(?:上来|进来)(\d+).+没有人/, /^(?:到站前车上有|原来有)(\d+)名(?:乘客|读者)$/, /学生|座位/, (x, _, z) => x + z],
  miss_03: [/平均分给(\d+)名同学，正好分完/, /^(?:盒|袋)里一共有(\d+)(?:支铅笔|颗弹珠)$/, /蓝色|绿色|厘米|克/, (x, _, z) => z / x],
  miss_04: [/每[瓶本].+?(\d+)元.+按原价/, /^(?:爸爸|妈妈)买了(\d+)(?:瓶果汁|本画册)$/, /还剩|毫升|页/, (x, _, z) => x * z],
  miss_05: [/长方形.+长(\d+)米.+围一圈.+不留缺口/, /^(?:菜地|花圃)宽(\d+)米$/, /白菜|排花|高/, (x, _, z) => 2 * (x + z)],
  miss_06: [/多(\d+).+少(\d+)/, /^(?:小明有|小苗有)(\d+)(?:本书|张卡片)$/, /科普书|动物卡片|多3/, (x, y, z) => z - x + y],
  miss_07: [/有(\d+).+卖出一部分/, /^卖出(\d+)(?:本故事书|枝玫瑰)$/, /定价|字典|百合/, (x, _, z) => x - z],
  miss_08: [/比是(\d+)∶(\d+)/, /^(?:男生共有|红笔共有)(\d+)(?:人|支)$/, /多1份|戴眼镜|新笔/, (x, y, z) => z / x * (x + y)],
};

function verifyInformation(id: string, q: Question) {
  const [given, sufficient, irrelevant, solve] = criteria[id];
  const match = q.text.match(given);
  const schema = q.answerSchema;
  if (!match || schema?.kind !== 'choice' || schema.multiple || schema.options.length !== 3)
    throw new Error('invalid missing-condition exercise');
  const x = Number(match[1]), y = Number(match[2] || 0);
  const options = schema.options.filter(opt => {
    if (opt.label !== opt.value) throw new Error('label does not reflect the checked condition');
    const extra = opt.label.match(sufficient);
    if (!extra && !irrelevant.test(opt.label)) throw new Error('unknown extra fact');
    const results = new Set<number>();
    for (let z = 1; z <= 100; z++) {
      if (extra && z !== Number(extra[1])) continue;
      if (id === 'miss_05' && z >= x || id === 'miss_06' && z <= x || id === 'miss_08' && z % x) continue;
      const result = solve(x, y, z);
      if (Number.isInteger(result) && result > 0) results.add(result);
    }
    if (results.size === 0) throw new Error('impossible extra condition');
    if (results.size > 1) return false;
    const [value] = results;
    if (!q.equation.endsWith('＝' + value) || !q.explanation.includes(String(value)))
      throw new Error('incorrect verification calculation');
    return true;
  });
  if (options.length !== 1) throw new Error('condition is not uniquely sufficient');
  return options[0].label;
}

export function verifyReviewedPair(source: Question, entry: TransferEntry) {
  const { witness, variant } = entry;
  if (witness.kind !== 'structural' || source.questionVersion !== '2.17.0') throw new Error('wrong reviewed source version');
  const id = source.id;
  const solve = id.startsWith('miss_') ? verifyInformation : /^(?:g1ll|g1t|g2|g2o)_/.test(id) ? verifyLower : verifyUpper;
  for (const [q, proof] of [[source, witness.source], [variant, witness.variant]] as const) {
    if (q.text !== proof.prompt || JSON.stringify(q.numbers) !== JSON.stringify(proof.facts)
      || proof.target !== entry.relation.targetRole) throw new Error('unbound prompt, facts or target');
    const expected = solve(id, q);
    if (q.answer !== expected || (q.subAnswers && q.subAnswers.map(field => field.answer).join(',') !== expected))
      throw new Error('answer differs from independently computed result: ' + expected);
    if (q.gradeBand === 'G1' && /[×÷]|乘法|除法|除以|乘以/.test([q.text, q.equation, q.explanation, ...q.solutionSteps, ...q.hints].join('')))
      throw new Error('G1 requires counting or addition');
  }
  if (source.answer === variant.answer) throw new Error('unchanged outcome');
}
