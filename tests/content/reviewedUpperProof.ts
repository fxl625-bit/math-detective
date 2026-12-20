import type { Question } from '@/lib/types';

// Parse the displayed question only. No answer, solution, or generator data is consulted.
function matchText(text: string, pattern: RegExp): RegExpMatchArray {
  const match = text.match(pattern);
  if (!match) throw new Error(`Unrecognized upper-grade question: ${text}`);
  return match;
}

function digits(text: string): number[] {
  const values = text.split('、').map(Number);
  if (values.length < 2 || values.some(v => !Number.isInteger(v) || v < 0 || v > 9) || new Set(values).size !== values.length) {
    throw new Error(`Invalid digits: ${text}`);
  }
  return values;
}

function exactInteger(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error(`Expected nonnegative integer, got ${value}`);
  return value;
}

function countDigitNumbers(pool: number[], length: number, lowerBound = -1): number {
  const found = new Set<number>();
  function visit(prefix: number, remaining: number[], used: number): void {
    if (used === length) {
      if (prefix > lowerBound) found.add(prefix);
      return;
    }
    for (const digit of remaining) {
      if (used === 0 && digit === 0) continue;
      visit(prefix * 10 + digit, remaining.filter(d => d !== digit), used + 1);
    }
  }
  visit(0, pool, 0);
  return found.size;
}

export function verifyUpper(id: string, q: Question): number | string {
  const t = q.text;
  switch (id) {
    case 'g4o_13': {
      const b = matchText(t, /^用数字(\d(?:、\d)+)组成没有重复数字的三位数，其中大于(\d+)的有多少个？$/);
      return countDigitNumbers(digits(b[1]), 3, Number(b[2]));
    }
    case 'g4o_28': {
      const m = matchText(t, /^袋中有红球(\d+)个、黄球(\d+)个、蓝球(\d+)个。闭眼摸球，摸出后不放回，至少摸几个才能保证有(\d+)个同色球？$/);
      const capacities = m.slice(1, 4).map(Number), target = Number(m[4]);
      if (target < 2 || !capacities.some(n => n >= target)) throw new Error('Impossible color guarantee');
      // Enumerate all draws that still fail the guarantee.
      let maxWithout = 0;
      for (let r = 0; r <= capacities[0]; r++) for (let y = 0; y <= capacities[1]; y++) for (let b = 0; b <= capacities[2]; b++) {
        if (Math.max(r, y, b) < target) maxWithout = Math.max(maxWithout, r + y + b);
      }
      return maxWithout + 1;
    }
    case 'g5o_13': {
      const m = matchText(t, /^甲单独完成一项工作需要(\d+)天，乙单独完成需要(\d+)天。两人合作若干天后乙离开，甲又做了(\d+)天才完成。两人合作了几天？$/);
      const [a, b, solo] = m.slice(1).map(Number);
      if (a <= solo || b <= 0) throw new Error('Invalid work durations');
      return exactInteger((a * b - solo * b) / (a + b));
    }
    case 'g5o_25': {
      const m = matchText(t, /^一个长方体长(\d+)厘米、宽(\d+)厘米、高(\d+)厘米。它的表面积和体积各是多少？把它切成棱长(\d+)厘米的小正方体，可以切成几个？$/);
      const [l, w, h, edge] = m.slice(1).map(Number);
      if (edge <= 0 || [l, w, h].some(n => n <= 0 || n % edge !== 0)) throw new Error('Cuboid cannot be cut completely');
      const surface = 2 * (l * w + l * h + w * h), volume = l * w * h;
      const cubes = (l / edge) * (w / edge) * (h / edge);
      return `${surface},${volume},${cubes}`;
    }
    case 'g5o_32': {
      const m = matchText(t, /^某商店按进价每100元加(\d+)元定价，再打([89])折（按标价的十分之([八九])售出），获利(\d+)元。进价多少元？$/);
      const markup = Number(m[1]), discount = Number(m[2]), profit = Number(m[4]);
      if (discount !== (m[3] === '九' ? 9 : 8)) throw new Error('Discount wording differs from rate');
      const profitThousandths = (100 + markup) * discount - 1000;
      if (profitThousandths <= 0 || discount > 10) throw new Error('Invalid profit conditions');
      return exactInteger(profit * 1000 / profitThousandths);
    }
    case 'prog_g1_u4_04': {
      const m = matchText(t, /^(\d+)张边长(\d+)厘米的正方形纸片拼成T形。下面横排(\d+)张，另一张放在中间那张的正上方，沿整条边相接。T形外框长多少厘米？$/);
      const [count, side, row] = m.slice(1).map(Number);
      if (row < 3 || row % 2 !== 1 || count !== row + 1 || side <= 0) throw new Error('Invalid T arrangement');
      const cells = Array.from({ length: row }, (_, x) => [x, 0]);
      cells.push([Math.floor(row / 2), 1]);
      const occupied = new Set(cells.map(([x, y]) => `${x},${y}`));
      let exposed = 0;
      for (const [x, y] of cells) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!occupied.has(`${x + dx},${y + dy}`)) exposed++;
      }
      return exposed * side;
    }
    case 'prog_g3_u6_03': {
      const m = matchText(t, /^午餐有(.+)两种主食，(.+)三种饮料。每份选1种主食和1种饮料，把所有不同搭配各买1份，一共多少元？$/);
      function prices(list: string, expected: number): number[] {
        const items = list.split('、').map(item => {
          const p = item.match(/^([^\d]+)(\d+)元$/);
          if (!p) throw new Error(`Invalid price: ${item}`);
          return { name: p[1], price: Number(p[2]) };
        });
        if (items.length !== expected || new Set(items.map(i => i.name)).size !== expected) throw new Error('Choice counts disagree');
        return items.map(i => i.price);
      }
      const foods = prices(m[1], 2), drinks = prices(m[2], 3);
      let total = 0;
      for (const food of foods) for (const drink of drinks) total += food + drink;
      return total;
    }
    case 'prog_g3_u6_04': {
      const m = matchText(t, /^从编号(\d(?:、\d)+)的同学中选1名组长和1名记录员，两职不能由同一人担任。先按组长编号从小到大排列，组长相同再按记录员编号从小到大排列。组长(\d+)号、记录员(\d+)号的安排排第几？$/);
      const people = digits(m[1]).sort((a, b) => a - b), choices: number[][] = [];
      for (const leader of people) for (const recorder of people) if (leader !== recorder) choices.push([leader, recorder]);
      const position = choices.findIndex(([a, b]) => a === Number(m[2]) && b === Number(m[3]));
      if (position < 0) throw new Error('Invalid office assignment');
      return position + 1;
    }
    case 'prog_g3_u6_09': {
      const m = matchText(t, /^三名同学编号为(\d(?:、\d)+)，排成一列。1号不能站第一位。先按1号所在位置从前到后分组，组内按2号所在位置从前到后排列。1号站(第一位|第二位|第三位)、2号站(第一位|第二位|第三位)的排法排第几？$/);
      const people = digits(m[1]);
      if (people.length !== 3 || !people.includes(1) || !people.includes(2)) throw new Error('Invalid pupil numbers');
      const orders: number[][] = [];
      function visit(order: number[], rest: number[]): void {
        if (!rest.length) {
          if (order[0] !== 1) orders.push(order);
          return;
        }
        for (const person of rest) visit([...order, person], rest.filter(p => p !== person));
      }
      visit([], people);
      orders.sort((a, b) => a.indexOf(1) - b.indexOf(1) || a.indexOf(2) - b.indexOf(2));
      const places: Record<string, number> = { 第一位: 0, 第二位: 1, 第三位: 2 };
      const index = orders.findIndex(order => order[places[m[2]]] === 1 && order[places[m[3]]] === 2);
      if (index < 0) throw new Error('Invalid specified order');
      return index + 1;
    }
    case 'prog_g4_u4_09': {
      const m = matchText(t, /^一个等腰三角形的顶角是(\d+)度。每个底角是多少度？$/);
      const vertex = Number(m[1]);
      if (vertex <= 0 || vertex >= 180) throw new Error('Invalid vertex angle');
      return (180 - vertex) / 2;
    }
    case 'prog_g5_u6_02': {
      const m = matchText(t, /^用数字(\d(?:、\d)+)组成没有重复数字的两位数，其中大于(\d+)的有几个？$/);
      return countDigitNumbers(digits(m[1]), 2, Number(m[2]));
    }
    case 'prog_g6_u4_06': {
      const m = matchText(t, /^一个圆的周长是(\d+(?:\.\d+)?)厘米。取π=(\d+(?:\.\d+)?)，圆的面积是多少平方厘米？$/);
      if (!/^\d+\.\d{2}$/.test(m[1]) || m[2] !== '3.14') throw new Error('Invalid circle precision');
      const hundredths = Number(m[1].replace('.', ''));
      const radius = exactInteger(hundredths / 628);
      if (!radius || radius > 9) throw new Error('Expected a one-digit radius');
      return 314 * radius * radius / 100;
    }
    default: throw new Error(`Unknown upper-grade question ID: ${id}`);
  }
}
