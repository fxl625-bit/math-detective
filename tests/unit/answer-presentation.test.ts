import assert from 'node:assert/strict';
import { formatAnswer, isAnswerComplete } from '@/lib/answerPresentation';
import type { AnswerSchema } from '@/lib/types';

const schema: AnswerSchema = { kind: 'multi_field', fields: [
  { id: 'first', label: '苹果', kind: 'integer', unit: '个' },
  { id: 'second', label: '占比', kind: 'percent' },
] };
assert.equal(isAnswerComplete({ first: '0', second: '25%' }, schema), true);
assert.equal(isAnswerComplete('{"first":"0","second":"25%"}', schema), true);
assert.equal(isAnswerComplete({ first: 0, second: '  ' }, schema), false);
assert.equal(isAnswerComplete('{"first":"1"}', schema), false);
assert.equal(isAnswerComplete('not json', schema), false);
assert.equal(formatAnswer('{"first":"3","second":"25%"}', schema), '苹果：3个，占比：25%');
assert.equal(formatAnswer({ first: 3 }, schema), '苹果：3个，占比：未填写');
assert.equal(formatAnswer({ internal_id: '4', another_id: '5' }), '第1项：4，第2项：5');
assert.equal(formatAnswer('{broken'), '答案暂无法显示');
assert.equal(isAnswerComplete('0', { kind: 'integer' }), true);
assert.equal(isAnswerComplete(' ', { kind: 'integer' }), false);
assert.equal(formatAnswer('a', { kind: 'choice', multiple: false, options: [{ id: 'a', label: '正确', value: 'yes' }] }), '正确');
assert.equal(formatAnswer('yes', { kind: 'choice', multiple: false, options: [{ id: 'a', label: '正确', value: 'yes' }] }), '正确');
console.log('PASS answer presentation');
