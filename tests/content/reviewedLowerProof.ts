import type { Question } from '@/lib/types';

// Solve only from the displayed problem, without consulting stored answers or numbers.
function requireMatch(text: string, pattern: RegExp): RegExpMatchArray {
  const match = text.match(pattern);
  if (!match) throw new Error('Unrecognized reviewed problem: ' + text);
  return match;
}

function positive(raw: string, max = 1000): number {
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 1 || value > max) throw new Error('Invalid quantity: ' + raw);
  return value;
}

function digits(raw: string): number[] {
  const result = raw.split('、').map(value => positive(value, 9));
  if (result.length < 2 || new Set(result).size !== result.length) throw new Error('Invalid digit set: ' + raw);
  return result;
}

function shapeList(raw: string): string[] {
  const shapes = raw.split('、');
  if (shapes.length < 2 || shapes.some(shape => !['圆', '三角形', '正方形', '长方形'].includes(shape)) || new Set(shapes).size !== shapes.length) {
    throw new Error('Invalid shape cycle: ' + raw);
  }
  return shapes;
}

function twoDigit(tens: number, ones: number): number {
  let value = ones;
  for (let i = 0; i < 10; i++) value += tens;
  return value;
}

/** Independently solve either member of a reviewed pair from its wording. */
export function verifyLower(id: string, q: Question): number {
  const text = q.text;
  switch (id) {
    case 'g1ll_56': {
      const match = requireMatch(text, /^把图卡按形状分类。图卡上有(.+)，按形状可以分成几类？$/);
      const shapes = match[1].split('、').map(part => {
        const item = requireMatch(part, /^(\d+)个(圆|正方形|三角形|长方形)$/);
        positive(item[1]);
        return item[2];
      });
      return new Set(shapes).size;
    }
    case 'g1ll_65': {
      const match = requireMatch(text, /^(.+)依次重复排列。第(\d+)个图形是(.+)中的第几种？$/);
      const cycle = shapeList(match[1]);
      if (shapeList(match[3]).join('、') !== cycle.join('、')) throw new Error('Cycle labels differ');
      const position = positive(match[2]);
      let number = 0;
      for (;;) {
        for (let i = 0; i < cycle.length; i++) {
          number++;
          if (number === position) return i + 1;
        }
      }
    }
    case 'g1ll_67': {
      const match = requireMatch(text, /^珠子按(\d+)颗(红色|黄色|蓝色|白色)、(\d+)颗(红色|黄色|蓝色|白色)的顺序反复排列。前(\d+)颗中有几颗(红色|黄色|蓝色|白色)珠子？$/);
      const first = positive(match[1]), second = positive(match[3]), count = positive(match[5]);
      if (match[2] === match[4] || ![match[2], match[4]].includes(match[6])) throw new Error('Invalid bead colors');
      const group = [...Array<string>(first).fill(match[2]), ...Array<string>(second).fill(match[4])];
      let seen = 0, result = 0;
      while (seen < count) {
        for (const color of group) {
          if (seen === count) break;
          seen++;
          if (color === match[6]) result++;
        }
      }
      return result;
    }
    case 'g1ll_83': {
      const match = requireMatch(text, /^尺子上每1厘米有10毫米。从(\d+)厘米到(\d+)厘米的长度是多少毫米？$/);
      const start = Number(match[1]), end = Number(match[2]);
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end <= start || end > 1000) throw new Error('Invalid ruler interval');
      let millimeters = 0;
      for (let cm = start; cm < end; cm++) millimeters += 10;
      return millimeters;
    }
    case 'g1t_11': {
      const match = requireMatch(text, /^把铅笔、橡皮、尺子放进编号为([\d、]+)的盒子，每个盒子只放(\d+)件。橡皮在(\d+)号盒，尺子不在(\d+)号盒。铅笔在哪个盒子？填盒子编号。$/);
      const boxes = digits(match[1]), eraser = Number(match[3]), rulerExcluded = Number(match[4]);
      if (boxes.length !== 3 || Number(match[2]) !== 1 || !boxes.includes(eraser) || !boxes.includes(rulerExcluded)) throw new Error('Invalid box arrangement');
      const possible = new Set<number>();
      for (const pencil of boxes) for (const rubber of boxes) for (const ruler of boxes) {
        if (pencil === rubber || pencil === ruler || rubber === ruler || rubber !== eraser || ruler === rulerExcluded) continue;
        possible.add(pencil);
      }
      if (possible.size !== 1) throw new Error('Box position is not unique');
      return [...possible][0];
    }
    case 'g1t_25': {
      const match = requireMatch(text, /^有(\d+)个大三角形，在它内部取一点，分别连到(\d+)个顶点，线段不延长。旁边还有(\d+)个独立的三角形。把外框也算上，一共有几个三角形？$/);
      const frames = positive(match[1], 20), corners = positive(match[2], 20), loose = positive(match[3], 20);
      if (frames !== 1 || corners !== 3) throw new Error('Invalid triangle construction');
      // Every three of the three corners and the interior point form a triangle.
      const vertices = ['A', 'B', 'C', 'P'];
      let count = loose;
      for (let a = 0; a < vertices.length; a++) for (let b = a + 1; b < vertices.length; b++) for (let c = b + 1; c < vertices.length; c++) count++;
      return count;
    }
    case 'g1t_26': {
      const match = requireMatch(text, /^有(\d+)个大正方形，分成(\d+)行(\d+)列一样大的小正方形。旁边还有(\d+)个独立的正方形。把外框也算上，一共有几个正方形？$/);
      const frames = positive(match[1], 20), rows = positive(match[2], 20), columns = positive(match[3], 20), loose = positive(match[4], 20);
      if (frames !== 1 || rows !== columns) throw new Error('Invalid square construction');
      let count = loose;
      for (let size = 1; size <= rows; size++) {
        for (let row = 0; row + size <= rows; row++) for (let col = 0; col + size <= columns; col++) count++;
      }
      return count;
    }
    case 'g1t_27': {
      const match = requireMatch(text, /^用([\d、]+)组成两位数，同一个数里数字不能重复。比(\d+)大的两位数有几个？$/);
      const choices = digits(match[1]), threshold = positive(match[2], 99);
      let count = 0;
      for (const tens of choices) for (const ones of choices) if (tens !== ones && twoDigit(tens, ones) > threshold) count++;
      return count;
    }
    case 'g2_24': {
      const match = requireMatch(text, /^今天是星期[一二三四五六日天]，(?:天气晴朗|窗外下着雨)。一节课(\d+)分钟，课后休息(\d+)分钟。从上课到休息结束一共多少分钟？$/);
      return positive(match[1]) + positive(match[2]);
    }
    case 'g2o_19': {
      const match = requireMatch(text, /^用([\d、]+)组成两位数，同一个数里数字不能重复。能组成几个不同的奇数（单数）？$/);
      const choices = digits(match[1]), odd = new Set([1, 3, 5, 7, 9]);
      const values = new Set<number>();
      for (const tens of choices) for (const ones of choices) if (tens !== ones && odd.has(ones)) values.add(twoDigit(tens, ones));
      return values.size;
    }
    default: throw new Error('Unknown reviewed lower id: ' + id);
  }
}
