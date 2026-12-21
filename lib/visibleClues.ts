import type { Question } from './types';

export type ClueFact = { text: string; quantity?: number; unit?: string };

const units = '只|个|颗|张|本|支|块|条|朵|棵|辆|人|把|袋|盒|瓶|件|枚|面|双|套|篮|箱|筐|杯|碗|排|组|行|列|份|段|根';
const digits = '零一二三四五六七八九';
const numberChars = '零〇一二两三四五六七八九十百千万亿';
const places: Record<string, number> = { 十: 10, 百: 100, 千: 1000 };

function chineseInteger(value: string): number | undefined {
  const normalized = value.replace(/两/g, '二').replace(/〇/g, '零').replace(/^一十/, '十');
  if (!normalized || normalized === '一') return undefined;
  let total = 0, pending = 0, lastPlace = Infinity;
  for (const char of normalized) {
    const digit = digits.indexOf(char);
    if (digit >= 0) { pending = digit; continue; }
    const place = places[char];
    if (!place || place >= lastPlace) return undefined;
    total += (pending || 1) * place;
    pending = 0; lastPlace = place;
  }
  const result = total + pending;
  if (result < 1 || result > 9999) return undefined;
  // Reject ambiguous or malformed forms such as 一百二 and 一二.
  let canonical = '', zero = false;
  for (let power = 3; power >= 0; power--) {
    const digit = Math.floor(result / 10 ** power) % 10;
    if (!digit) { if (canonical && result % (10 ** power) !== 0) zero = true; continue; }
    if (zero) { canonical += '零'; zero = false; }
    canonical += digits[digit] + ['', '十', '百', '千'][power];
  }
  canonical = canonical.replace(/^一十/, '十');
  return canonical === normalized ? result : undefined;
}

/** Extract only explicit, whole quantities with a visible classifier. */
export function countedClues(text: string): ClueFact[] {
  const pattern = new RegExp(`([0-9]+|[${numberChars}]+)\\s*(${units})`, 'g');
  const found: ClueFact[] = [];
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    const before = text.slice(0, match.index).trimEnd();
    // A suffix of a decimal, fraction, range, ordinal or generic expression is not a count.
    if (before && new RegExp(`[0-9${numberChars}./／⁄．·%％:：+＋\\-－~～至到第每几幾之约近]$`).test(before)) continue;
    const raw = match[1];
    const quantity = /^\d+$/.test(raw) ? (raw[0] === '0' ? undefined : Number(raw)) : chineseInteger(raw);
    if (!quantity || !Number.isSafeInteger(quantity)) continue;
    let end = pattern.lastIndex;
    while (end < text.length && end - pattern.lastIndex < 8 && !/[，。；！？,;!?、和又\d零〇一二两三四五六七八九十百千万亿还每再现比从给多少剩的到是]/.test(text[end])) end++;
    found.push({ text: text.slice(match.index, end).trim(), quantity, unit: match[2] });
  }
  return found;
}

/** Use only facts visible in the question. Never read answers, plans or equations. */
export function visibleClues(question: Pick<Question, 'text' | 'reasoningFrame'>): ClueFact[] {
  const fromText = (text: string): ClueFact[] => {
    const counts = countedClues(text);
    return counts.length > 1 ? counts : [{ ...counts[0], text: text.trim() }];
  };
  const facts = (question.reasoningFrame?.knownFacts || []).filter(fact =>
    fact.text.trim().length > 0 && question.text.includes(fact.text.trim()) && !/[？?]/.test(fact.text),
  ).flatMap(fact => fromText(fact.text));
  if (facts.length) return facts.slice(0, 6);
  return question.text.split(/[，。；！？,;!?]/).map(text => text.trim())
    .filter(text => text.length > 1 && !/[吗呢么]$|^(问|求)|几|多少|谁/.test(text))
    .flatMap(fromText).slice(0, 6);
}
