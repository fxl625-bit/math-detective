import assert from 'node:assert/strict';
import { countedClues, visibleClues } from '../../lib/visibleClues';

const quantities = (text: string) => countedClues(text).map(clue => clue.quantity);
assert.deepEqual(quantities('树上有13只小鸟，飞走了7只'), [13, 7]);
assert.deepEqual(quantities('小明有5个苹果和3个梨'), [5, 3]);
assert.deepEqual(quantities('有21个球，还有二十一个球'), [21, 21]);
assert.deepEqual(quantities('有两百一十个球，还有一百零一个球'), [210, 101]);
assert.deepEqual(quantities('有一百二个球和一二个球'), []);
assert.deepEqual(quantities('有1/2个、1 / 2个、2.5个、2.5升'), []);
assert.deepEqual(quantities('第2个、第二个、每人、一个、一个共有、一共有'), []);
assert.deepEqual(quantities('从3-5个中选择，约2至4个'), []);
assert.deepEqual(quantities('3到5个、3～5个、约3个、2．5个'), []);
assert.deepEqual(visibleClues({ text: '小明有5个苹果，又有3个苹果，现在共有几个？' }).map(clue => clue.quantity), [5, 3]);
assert.deepEqual(visibleClues({ text: '一个盒子里有2.5升水，每人喝多少？' }).map(clue => clue.quantity), [undefined]);
console.log('v3 visible clues passed');
