'use client';

import Link from 'next/link';
import { ArrowRight, ChartNoAxesCombined, Leaf, Route } from 'lucide-react';
import { buildGrowthTrend, buildGrowthTree, hasGrowthSkillEvidence } from '@/lib/growthTree';
import type { GameState } from '@/lib/types';

export default function GrowthReport({ state }: { state: GameState }) {
  const trend = buildGrowthTrend(state.learningEvents || []);
  const tree = buildGrowthTree(state);
  const grades = tree.grades.map(grade => ({ ...grade, skills: grade.units.flatMap(unit => unit.skills)
    .filter(hasGrowthSkillEvidence) }))
    .filter(grade => grade.skills.length);
  const next = [...grades.flatMap(grade => grade.skills), tree.unassigned]
    .filter(skill => skill.availableIds.length).sort((a, b) => b.availableIds.length - a.availableIds.length)[0];

  return <section className="space-y-4 rounded-3xl border border-[#dfc697] bg-[#fff7e6] p-4 text-[#20384b] sm:p-5" aria-labelledby="growth-report-title">
    <div className="flex items-center gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-[#b6d0c2] bg-[#e0eee1] text-[#286c66]"><ChartNoAxesCombined size={23} /></span>
      <div><p className="text-xs font-bold tracking-widest text-[#356c65]">学习成长</p><h2 id="growth-report-title" className="text-xl font-extrabold">学习趋势与知识点</h2></div>
    </div>
    <div className="rounded-2xl border border-[#b9d2c4] bg-[#f2f7ed] p-3">
      <h3 className="font-extrabold">近 7 天的可信记录</h3>
      <p className="mt-1 text-xs text-[#43596a]">按首次提交日期归集，未提交时使用讲解或完成日期。仅显示有记录的日期。</p>
      {trend.length ? <div className="mt-3 space-y-3" data-testid="growth-trend">
        {trend.map(day => <div key={day.date} className="space-y-1 text-sm">
          <div className="flex flex-wrap justify-between gap-x-2 font-semibold"><span>{day.date.slice(5).replace('-', '月')}日</span><span>{day.firstAnswers ? `首答 ${day.firstCorrect}/${day.firstAnswers}` : '首答未知'}</span></div>
          {day.firstAnswers > 0 && <div className="h-2 overflow-hidden rounded-full bg-[#efd9af]" role="img" aria-label={`首答正确 ${day.firstCorrect} 题，共 ${day.firstAnswers} 题`}><div className="h-full rounded-full bg-[#28746d]" style={{ width: `${day.firstCorrect / day.firstAnswers * 100}%` }} /></div>}
          <p className="text-xs text-[#43596a]">独立 {day.independent} · 辅助 {day.assisted} · 待巩固 {day.needsReinforcement} · 证据未知 {day.unknown}</p>
        </div>)}
      </div> : <p className="mt-3 text-sm text-[#43596a]">暂无可核验的近 7 天记录。继续完成练习后显示趋势。</p>}
    </div>
    <div className="rounded-2xl border border-[#dfc697] bg-[#fffdf6] p-3">
      <h3 className="flex items-center gap-2 font-extrabold"><Leaf size={18} className="text-[#286c66]" /> 知识点表现</h3>
      <p className="mt-1 text-xs text-[#43596a]">首答和独立完成按题次统计。一次作答涉及多个知识点时，各点分别记录。</p>
      {grades.length ? <div className="mt-3 space-y-2">
        {grades.map(grade => <details key={grade.grade} className="rounded-xl border border-[#c6d9cb] bg-[#f2f7ed] p-3">
          <summary className="cursor-pointer font-bold text-[#28655d]">{grade.label} · {grade.skills.length} 个有记录的知识点</summary>
          <div className="mt-2 space-y-2">{grade.skills.map(skill => <div key={skill.id} className="rounded-lg border border-[#d9e4d8] bg-[#fffdf6] p-2 text-sm">
            <p className="font-bold">{skill.name}</p>
            <p className="text-xs text-[#43596a]">{skill.firstAnswers ? `首答 ${skill.firstCorrect}/${skill.firstAnswers}` : '首答未知'} · 独立 {skill.independent} · 辅助 {skill.assisted} · 待巩固 {skill.needsReinforcement} · 证据未知 {skill.unknown} · 待订正 {skill.openMistakes}</p>
          </div>)}</div>
        </details>)}
      </div> : <p className="mt-3 text-sm text-[#43596a]">暂无可归属的知识点记录。</p>}
      {hasGrowthSkillEvidence(tree.unassigned) && <div className="mt-2 rounded-xl border border-[#dfc697] bg-[#fff3da] p-3 text-xs text-[#805019]">
        <p className="font-bold">未归属的历史记录</p>
        <p>{tree.unassigned.firstAnswers ? `首答 ${tree.unassigned.firstCorrect}/${tree.unassigned.firstAnswers}` : '首答未知'} · 独立 {tree.unassigned.independent} · 辅助 {tree.unassigned.assisted} · 待巩固 {tree.unassigned.needsReinforcement} · 证据未知 {tree.unassigned.unknown} · 错题 {tree.unassigned.recordIds.length}</p>
      </div>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dfc697] bg-[#ffedcb] p-3">
      <div className="flex min-w-0 items-center gap-2"><Route size={20} className="shrink-0 text-[#805019]" /><p className="text-sm font-bold">{next ? `下一步：订正「${next.name}」` : '下一步：查看知识树与练习记录'}</p></div>
      <Link href={next ? `/mistakes?skill=${encodeURIComponent(next.id)}#knowledge-tree` : '/mistakes#knowledge-tree'} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#246c64] px-3 text-sm font-bold text-white hover:bg-[#19564f]">查看知识树 <ArrowRight size={16} /></Link>
    </div>
  </section>;
}
