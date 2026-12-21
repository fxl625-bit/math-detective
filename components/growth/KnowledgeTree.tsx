'use client';

import { useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, ChevronRight, Leaf, Sprout } from 'lucide-react';
import type { GrowthGrade, GrowthSkill } from '@/lib/growthTree';
import { hasGrowthSkillEvidence } from '@/lib/growthTree';

function TreeIllustration() {
  return <svg aria-hidden="true" viewBox="0 0 72 72" className="h-14 w-14 shrink-0 sm:h-16 sm:w-16">
    <path d="M14 59 Q35 52 58 59" fill="none" stroke="#e5ab57" strokeWidth="2" strokeLinecap="round" />
    <path d="M35 56V27m0 17L23 35m12 4 13-11" fill="none" stroke="#286c66" strokeWidth="3" strokeLinecap="round" />
    <path d="M35 30C24 25 29 13 35 8c9 7 12 16 0 22Z" fill="#b8ded2" stroke="#286c66" strokeWidth="1.8" />
    <path d="M25 37C13 38 11 28 11 20c11 0 19 5 14 17Z" fill="#e9c483" stroke="#a56a27" strokeWidth="1.8" />
    <path d="M46 31c-2-11 6-17 16-18 1 12-5 19-16 18Z" fill="#b8ded2" stroke="#286c66" strokeWidth="1.8" />
    <circle cx="55" cy="44" r="4" fill="#e9c483" stroke="#a56a27" strokeWidth="1.5" />
  </svg>;
}

function skillStatus(skill: GrowthSkill) {
  if (skill.availableIds.length) return `可订正 ${skill.availableIds.length} 题`;
  if (skill.openMistakes) return `待订正 ${skill.openMistakes} 题`;
  if (skill.correctedMistakes) return `已订正 ${skill.correctedMistakes} 题`;
  if (skill.firstAnswers) return `首答 ${skill.firstAnswers} 题`;
  return '暂无记录';
}

export default function KnowledgeTree({ grades, unassigned, initialGrade, initialSkill, onPractice }: {
  grades: GrowthGrade[];
  unassigned: GrowthSkill;
  initialGrade: string;
  initialSkill?: string;
  onPractice: (skill: GrowthSkill) => void;
}) {
  const initialMatch = grades.flatMap(g => g.units.map(u => ({ grade: g.grade, unit: u })))
    .find(item => item.unit.skills.some(skill => skill.id === initialSkill));
  const [grade, setGrade] = useState(initialMatch?.grade || initialGrade);
  const [unit, setUnit] = useState<string | null>(initialMatch?.unit.id || null);
  const [selected, setSelected] = useState<string | null>(initialSkill || null);
  const activeGrade = grades.find(item => item.grade === grade);

  function renderSkill(skill: GrowthSkill) {
    const open = selected === skill.id;
    return <div key={skill.id} className="rounded-xl border border-[#cadbd1] bg-[#fffdf6]">
      <button type="button" aria-expanded={open} onClick={() => setSelected(open ? null : skill.id)}
        className="flex min-h-11 w-full items-center gap-2 px-3 py-2 text-left text-[#20384b] focus-visible:outline-2 focus-visible:outline-[#28746d]">
        <Leaf size={16} className="shrink-0 text-[#28746d]" />
        <span className="min-w-0 flex-1 font-bold">{skill.name}</span>
        <span className={`rounded-full px-2 py-1 text-xs ${skill.availableIds.length ? 'bg-[#ffedcb] text-[#805019]' : 'bg-[#e6f1e9] text-[#28655d]'}`}>{skillStatus(skill)}</span>
        <ChevronDown size={16} className={`shrink-0 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="space-y-2 border-t border-[#dbe5d9] px-3 py-3 text-sm text-[#344c5c]">
        <p>{skill.firstAnswers ? `可信首答 ${skill.firstCorrect}/${skill.firstAnswers} 题正确` : '暂无可信首答记录'} · 独立完成记录 {skill.independent} 题</p>
        {(skill.assisted > 0 || skill.needsReinforcement > 0 || skill.unknown > 0) && <p>辅助 {skill.assisted} · 待巩固 {skill.needsReinforcement} · 证据未知 {skill.unknown}</p>}
        <p>{skill.availableIds.length ? '先读题，自己想一遍，再提交订正。' : skill.openMistakes ? '暂时没有可练的题。已查看解析的题可在次日重新订正。' : '目前没有可订正的错题。继续做题，记录会自动更新。'}</p>
        {skill.availableIds.length > 0 && <button type="button" onClick={() => onPractice(skill)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#246c64] px-4 font-bold text-white hover:bg-[#19564f]">练习这个知识点 <ArrowRight size={16} /></button>}
      </div>}
    </div>;
  }

  return <section className="rounded-3xl border border-[#dfc697] bg-[#fff7e6] p-4 text-[#20384b] sm:p-5">
    <div className="flex items-center gap-3">
      <TreeIllustration />
      <div><p className="text-xs font-bold tracking-widest text-[#356c65]">知识探索</p><h2 className="text-xl font-extrabold">知识树与专项练习</h2><p className="mt-1 text-sm text-[#43596a]">选年级和知识点，找到下一次练习。</p></div>
    </div>
    <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label="选择年级">
      {grades.map(item => <button type="button" key={item.grade} aria-pressed={grade === item.grade}
        onClick={() => { setGrade(item.grade); setUnit(null); setSelected(null); }}
        className={`min-h-11 rounded-xl border px-2 text-sm font-bold ${grade === item.grade ? 'border-[#28746d] bg-[#28746d] text-white' : 'border-[#d8c39c] bg-[#fffdf6] text-[#20384b] hover:bg-[#f7e9cf]'}`}>{item.label}</button>)}
    </div>
    <div className="mt-4 space-y-2">
      {activeGrade?.units.map((item, index) => {
        const open = unit === item.id;
        const count = new Set(item.skills.flatMap(skill => skill.availableIds)).size;
        const hasRecords = item.skills.some(hasGrowthSkillEvidence);
        return <div key={item.id} className="overflow-hidden rounded-2xl border border-[#b9d2c4] bg-[#f2f7ed]">
          <button type="button" aria-expanded={open} onClick={() => { setUnit(open ? null : item.id); setSelected(null); }} className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-[#b6d0c2] bg-[#e0eee1] text-[#286c66]"><Sprout size={18} /></span>
            <span className="min-w-0 flex-1 font-extrabold"><span className="mr-2 text-xs text-[#52756c]">{String(index + 1).padStart(2, '0')}</span>{item.title}</span>
            {count > 0 ? <span className="text-xs font-bold text-[#8b5417]">待练 {count}</span> : <span className="text-xs text-[#52756c]">{hasRecords ? '有记录' : '暂无记录'}</span>}
            {open ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
          </button>
          {open && <div className="space-y-2 border-t border-[#c9d9cb] p-3">
            <div className="ml-2 space-y-2 border-l-2 border-[#a8c8b6] pl-3">{item.skills.map(renderSkill)}</div>
            {item.prerequisites.length > 0 && <div className="pt-1 text-xs text-[#43596a]">
              <p className="font-bold">相关前置单元</p>
              <div className="mt-1 flex flex-wrap gap-1">{item.prerequisites.map(id => {
                const prior = grades.flatMap(g => g.units.map(u => ({ grade: g.grade, unit: u }))).find(row => row.unit.id === id);
                return prior && <button key={id} type="button" className="min-h-11 rounded-lg border border-[#dfc697] bg-[#fff7e6] px-2 font-bold text-[#805019]"
                  onClick={() => { setGrade(prior.grade); setUnit(id); setSelected(null); }}>{prior.unit.title}</button>;
              })}</div>
            </div>}
          </div>}
        </div>;
      })}
      {hasGrowthSkillEvidence(unassigned) && <div className="rounded-2xl border border-[#dfc697] bg-[#fff3da] p-3">
        <p className="mb-2 flex items-center gap-2 text-sm font-bold text-[#805019]"><BookOpen size={17} /> 历史记录</p>
        {renderSkill(unassigned)}
      </div>}
    </div>
  </section>;
}
