'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { Apple, Bird, BookOpen, Candy, Rabbit, ChevronDown, CircleDot, FileText, FlaskConical, Link2, Pencil, RotateCcw, Undo2 } from 'lucide-react';
import type { Question } from '@/lib/types';
import { visibleClues, type ClueFact as Fact } from '@/lib/visibleClues';
import styles from './V3ClueLab.module.css';

type Grade = 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6';

export default function V3ClueLab({ question, grade, onSupportUsed }: {
  question: Question;
  grade: Grade;
  onSupportUsed: (id: string) => void;
}) {
  const opened = useRef(false);
  const mode = grade === 'G1' || grade === 'G2' ? 'groups' : grade === 'G3' || grade === 'G4' ? 'links' : 'bars';
  const facts = visibleClues(question);
  if (!facts.length) return null;
  return <details className={styles.lab} onToggle={event => {
    if (event.currentTarget.open && !opened.current) { opened.current = true; onSupportUsed(`clue_lab:${mode}`); }
  }}>
    <summary className={styles.summary} data-testid="clue-lab-toggle">
      <span className={styles.icon}><FlaskConical size={21} aria-hidden="true" /></span>
      <span><strong>线索实验室</strong><small>打开后，这道题将记为借助工具</small></span>
      <ChevronDown className={styles.chevron} size={20} aria-hidden="true" />
    </summary>
    <section aria-label="线索实验室" className={styles.body} data-testid="clue-lab">
      <p className={styles.intro}>只用题目里的线索做标记，答案请回到上方自己填写。</p>
      {mode === 'groups' ? <Groups facts={facts} text={question.text} /> : mode === 'links' ? <Links facts={facts} /> : <Bars facts={facts} />}
    </section>
  </details>;
}

function Groups({ facts, text }: { facts: Fact[]; text: string }) {
  const quantities = facts.filter(fact => Number.isInteger(fact.quantity) && fact.quantity! > 0 && fact.quantity! <= 20);
  const sources = quantities;
  const [source, setSource] = useState(0);
  const [bins, setBins] = useState<number[]>([]);
  const [history, setHistory] = useState<Array<{ source: number; bin: number }>>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const suppressClick = useRef(false);
  const iconFor = (clue: string) => /兔/.test(clue) ? Rabbit : /鸟/.test(clue) ? Bird : /苹果|梨|桃/.test(clue) ? Apple
    : /糖|糖果/.test(clue) ? Candy : /书|本/.test(clue) ? BookOpen : /铅笔|笔/.test(clue) ? Pencil : CircleDot;
  const TokenIcon = iconFor(sources[source]?.text || text);
  const count = sources[source]?.quantity || 0;
  const remaining = count - history.filter(item => item.source === source).length;
  const put = (index: number) => {
    if (index < 0 || index >= bins.length || remaining <= 0) return;
    setHistory(old => [...old, { source, bin: index }]); setSelected(null);
  };
  const drop = (event: PointerEvent<HTMLButtonElement>) => {
    if (!drag.current || drag.current.id !== event.pointerId) return;
    const moved = Math.hypot(event.clientX - drag.current.x, event.clientY - drag.current.y) > 7;
    drag.current = null;
    if (!moved) return;
    suppressClick.current = true;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-bin]');
    if (target) put(Number(target.dataset.bin));
  };
  const reset = () => { setHistory([]); setBins([]); setSelected(null); };
  return <div className={styles.work}>
    {sources.length ? <>
      <p className={styles.instruction}>先添加盒子。把物品拖进去，或者点一下物品，再点盒子。</p>
      <label className={styles.field}>使用的线索
        <select value={source} onChange={event => { setSource(Number(event.target.value)); setSelected(null); }}>
          {sources.map((fact, index) => <option key={index} value={index}>{fact.text}</option>)}
        </select>
      </label>
      <div className={styles.tray} aria-label="待分物品" data-bin="-1">
        <span className={styles.caption}>待分物品</span>
        <div className={styles.tokens}>{Array.from({ length: remaining }, (_, index) =>
          <button key={index} type="button" className={`${styles.token} ${selected === index ? styles.chosen : ''}`}
            aria-label={`选择待分物品 ${index + 1}`} aria-pressed={selected === index}
            onPointerDown={event => { suppressClick.current = false; drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); }}
            onPointerUp={drop} onPointerCancel={() => { drag.current = null; }}
            onClick={() => { if (suppressClick.current) { suppressClick.current = false; return; } setSelected(selected === index ? null : index); }}>
            <TokenIcon size={22} aria-hidden="true" />
          </button>)}</div>
      </div>
      <div className={styles.bins}>
        {bins.map((_, index) => <button key={index} type="button" data-bin={index} className={styles.bin}
          onClick={() => { if (selected !== null) put(index); }}>
          <strong>盒子 {index + 1}</strong>
          <span className={styles.tokens} aria-hidden="true">{history.filter(item => item.bin === index).map((item, i) => {
            const Icon = iconFor(sources[item.source]?.text || text);
            return <i key={i} className={`${styles.dot} ${item.source % 2 ? styles.alternate : ''}`}><Icon size={12} /></i>;
          })}</span>
        </button>)}
      </div>
      <button type="button" className={styles.secondary} disabled={bins.length >= 8} onClick={() => setBins(old => [...old, 0])}>＋ 添加盒子</button>
      <p className={styles.status} role="status">{selected !== null ? (bins.length ? '已选中一件，点一个盒子放进去。' : '已选中一件，先添加盒子。') : history.length ? '已放入盒子，可以撤销或继续分组。' : '盒子还是空的，从第一件开始。'}</p>
      <div className={styles.actions}>
        <button type="button" className={styles.secondary} disabled={!history.length} onClick={() => { setHistory(old => old.slice(0, -1)); setSelected(null); }}><Undo2 size={16} /> 撤销一步</button>
        <button type="button" className={styles.secondary} onClick={reset}><RotateCcw size={16} /> 重置</button>
      </div>
    </> : <ClueCardGroups facts={facts} />}
  </div>;
}

function ClueCardGroups({ facts }: { facts: Fact[] }) {
  const [bins, setBins] = useState<number[]>(facts.map(() => -1));
  const [history, setHistory] = useState<number[][]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const move = (bin: number) => {
    if (selected === null || bins[selected] === bin) return;
    setHistory(old => [...old, bins]);
    setBins(old => old.map((value, i) => i === selected ? bin : value));
    setSelected(null);
  };
  return <div className={styles.work}>
    <p className={styles.instruction}>题目没有适合逐件分组的小数量。选一张线索卡，把有关的条件放在一起。</p>
    {[-1, 0, 1].map(bin => <div key={bin} className={styles.bin}>
      <strong>{bin === -1 ? '待整理线索' : `线索盒 ${bin + 1}`}</strong>
      <div className={styles.clueList}>{facts.map((fact, index) => bins[index] === bin && <button key={index} type="button" className={`${styles.clue} ${selected === index ? styles.circled : ''}`}
        aria-pressed={selected === index} onClick={() => setSelected(index)}><FileText size={16} /> {fact.text}</button>)}</div>
      <button type="button" className={styles.secondary} disabled={selected === null || bins[selected] === bin} onClick={() => move(bin)}>移到这里</button>
    </div>)}
    <div className={styles.actions}>
      <button type="button" className={styles.secondary} disabled={!history.length} onClick={() => { setBins(history[history.length - 1]); setHistory(old => old.slice(0, -1)); setSelected(null); }}><Undo2 size={16} /> 撤销一步</button>
      <button type="button" className={styles.secondary} onClick={() => { setBins(facts.map(() => -1)); setHistory([]); setSelected(null); }}><RotateCcw size={16} /> 重置</button>
    </div>
  </div>;
}

function Links({ facts }: { facts: Fact[] }) {
  const [circles, setCircles] = useState<number[]>([]);
  const [start, setStart] = useState<number | null>(null);
  const [links, setLinks] = useState<[number, number][]>([]);
  const [history, setHistory] = useState<Array<{ circles: number[]; links: [number, number][] }>>([]);
  const remember = () => setHistory(old => [...old, { circles, links }]);
  const connect = (index: number) => {
    if (start === null) { setStart(index); return; }
    if (start !== index && !links.some(([a, b]) => (a === start && b === index) || (b === start && a === index))) {
      remember(); setLinks(old => [...old, [start, index]]);
    }
    setStart(null);
  };
  return <div className={styles.work}>
    <p className={styles.instruction}>{facts.length > 1 ? '圈出有用的条件，再选两条线索连起来。' : '圈出已知条件，想想还需要知道什么。'}</p>
    {links.length > 0 && <svg className={styles.linkDiagram} aria-hidden="true" viewBox="0 0 300 80">
      {links.map(([a, b]) => <path key={a + '-' + b} d={`M${25+a*50} 57 Q${25+(a+b)*25} ${30-Math.abs(b-a)*6} ${25+b*50} 57`} stroke="#177964" strokeWidth="2.5" fill="none"/>)}
      {facts.map((_, i) => <g key={i} transform={`translate(${25+i*50} 57)`}>
        <circle r="15" fill={circles.includes(i) ? '#ffda78' : '#d5ede2'} stroke="#357266" strokeWidth="1.5" />
        <text textAnchor="middle" y="5" fontWeight="700" fill="#163951">{i+1}</text>
      </g>)}
    </svg>}
    <div className={styles.clueList}>{facts.map((fact, index) => <div key={index} className={styles.clueRow}>
      <button type="button" className={`${styles.clue} ${circles.includes(index) ? styles.circled : ''}`} aria-pressed={circles.includes(index)}
        onClick={() => { remember(); setCircles(old => old.includes(index) ? old.filter(i => i !== index) : [...old, index]); }}>
        <b>{index + 1}</b> {fact.text}
      </button>
      {facts.length > 1 && <button type="button" className={styles.secondary} aria-pressed={start === index} onClick={() => connect(index)}>
        <Link2 size={16} /> {start === index ? '已选起点' : '连线'}<span className="sr-only">线索{index + 1}</span>
      </button>}
    </div>)}</div>
    <div className={styles.linkList} role="status">{links.length ? links.map(([a, b], index) => <span key={index}>线索 {a + 1} ↔ {b + 1}</span>) : '还没有连线'}</div>
    <div className={styles.actions}>
      <button type="button" className={styles.secondary} disabled={!history.length} onClick={() => {
        const previous = history[history.length - 1]; if (!previous) return;
        setCircles(previous.circles); setLinks(previous.links); setHistory(old => old.slice(0, -1)); setStart(null);
      }}><Undo2 size={16} /> 撤销一步</button>
      <button type="button" className={styles.secondary} onClick={() => { setCircles([]); setLinks([]); setHistory([]); setStart(null); }}><RotateCcw size={16} /> 重置</button>
    </div>
  </div>;
}

type BarState = { labels: string[]; parts: number[] };
const emptyBars = (): BarState => ({ labels: ['', ''], parts: [1, 1] });
function Bars({ facts }: { facts: Fact[] }) {
  const [bars, setBars] = useState<BarState>(emptyBars);
  const [history, setHistory] = useState<BarState[]>([]);
  const update = (next: BarState) => { setHistory(old => [...old, bars]); setBars(next); };
  return <div className={styles.work}>
    <p className={styles.instruction}>给线段选条件，再调整等长格数。图只表示关系，未知量留空。</p>
    {[0, 1].map(row => <div key={row} className={styles.barRow}>
      <label className={styles.field}>第 {row + 1} 条线段
        <select value={bars.labels[row]} onChange={event => update({ ...bars, labels: bars.labels.map((label, i) => i === row ? event.target.value : label) })}>
          <option value="">选择线段标记</option><option value="unknown">待求的量（？）</option>
          {facts.map((fact, index) => <option key={index} value={String(index)}>线索 {index + 1} · {fact.text}</option>)}
        </select>
      </label>
      <div className={styles.barGraphic} aria-label={`${bars.parts[row]}个等长格`}>
        {Array.from({ length: bars.parts[row] }, (_, index) => <span key={index}>{index === 0 && bars.labels[row] === 'unknown' ? '？' : '\u00a0'}</span>)}
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.secondary} disabled={bars.parts[row] <= 1} onClick={() => update({ ...bars, parts: bars.parts.map((n, i) => i === row ? n - 1 : n) })}>少一格</button>
        <button type="button" className={styles.secondary} disabled={bars.parts[row] >= 6} onClick={() => update({ ...bars, parts: bars.parts.map((n, i) => i === row ? n + 1 : n) })}>多一格</button>
      </div>
    </div>)}
    <div className={styles.actions}>
      <button type="button" className={styles.secondary} disabled={!history.length} onClick={() => { setBars(history[history.length - 1]); setHistory(old => old.slice(0, -1)); }}><Undo2 size={16} /> 撤销一步</button>
      <button type="button" className={styles.secondary} onClick={() => { setBars(emptyBars()); setHistory([]); }}><RotateCcw size={16} /> 重置</button>
    </div>
  </div>;
}
