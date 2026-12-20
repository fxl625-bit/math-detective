'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronUp, BookOpenCheck, RotateCcw } from 'lucide-react';
import { useGameState } from '@/hooks/useGameState';
import { AnswerInputRouter } from '@/components/lesson/AnswerInputRouter';
import DetectiveMascot from '@/components/DetectiveMascot';
import AppCard from '@/components/ui/AppCard';
import PageContainer from '@/components/layout/PageContainer';
import { inferAnswerSchema } from '@/lib/answerSchema';
import { formatAnswer, isAnswerComplete } from '@/lib/answerPresentation';
import { getReviewQuestion, getReviewRecordId, hasViewedMistakeExplanation, isMistakeCorrected, isPracticeAvailable, revealMistakeExplanation, submitMistakeReview } from '@/lib/mistakeReview';

type AnswerValue = string | Record<string, string>;


function createActionId() {
  const secureUuid = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : null;
  return `mistake-review:${secureUuid || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
}

export default function MistakesPage() {
  const { state, getState, commitGameState } = useGameState();
  const [mounted, setMounted] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'practice' | 'completed'>('all');
  const [practiceTarget, setPracticeTarget] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [intentIds, setIntentIds] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [showSolution, setShowSolution] = useState<Record<string, boolean>>({});
  useEffect(() => setMounted(true), []);
  const [reviewDay, refreshReviewDay] = useState(() => new Date().toDateString());
  useEffect(() => {
    const checkDay = () => {
      const day = new Date().toDateString();
      if (day !== reviewDay) {
        refreshReviewDay(day);
        setShowSolution({});
        setMessages({});
        setAnswers({});
      }
    };
    const timer = setInterval(checkDay, 30_000);
    window.addEventListener('focus', checkDay);
    return () => { clearInterval(timer); window.removeEventListener('focus', checkDay); };
  }, [reviewDay]);

  const mistakes = useMemo(() => [...(state.mistakes || [])].reverse(), [state.mistakes]);
  const available = mistakes.filter(row => isPracticeAvailable(state, row));
  useEffect(() => {
    function applyPracticeHash() {
      if (window.location.hash !== '#practice') return;
      const current = getState();
      const first = [...(current.mistakes || [])].reverse().find(row => isPracticeAvailable(current, row));
      setFilter('practice');
      if (first) {
        const id = getReviewRecordId(first);
        setExpanded(id);
        setPracticeTarget(id);
      }
    }
    applyPracticeHash();
    window.addEventListener('hashchange', applyPracticeHash);
    return () => window.removeEventListener('hashchange', applyPracticeHash);
  }, [getState]);
  useEffect(() => {
    if (practiceTarget) document.getElementById(`mistake-${practiceTarget}`)?.scrollIntoView({ block: 'nearest' });
  }, [practiceTarget, filter]);
  const visibleMistakes = mistakes.filter(row => filter === 'all'
    || (filter === 'completed' ? isMistakeCorrected(row) : isPracticeAvailable(state, row) || getReviewRecordId(row) === practiceTarget));

  function openNext(currentId: string) {
    const index = available.findIndex(row => getReviewRecordId(row) === currentId);
    const next = [...available.slice(index + 1), ...available.slice(0, index + 1)]
      .find(row => getReviewRecordId(row) !== currentId);
    if (!next) { setPracticeTarget(null); setExpanded(null); return; }
    const id = getReviewRecordId(next);
    setExpanded(id);
    setPracticeTarget(id);
  }
  if (!mounted) return <div className="min-h-[55vh] flex items-center justify-center"><p className="font-bold text-teal-700">正在加载错题本…</p></div>;

  function submit(record: (typeof mistakes)[number], recordId: string) {
    if (busy[recordId]) return;
    const answer = answers[recordId] ?? '';
    const question = getReviewQuestion(record);
    if (question && !isAnswerComplete(answer, question.answerSchema || inferAnswerSchema(question))) {
      setMessages(current => ({ ...current, [recordId]: '请先把答案填完整。' }));
      return;
    }
    const actionId = intentIds[recordId] ?? `${createActionId()}:${recordId}`;
    setIntentIds((current) => ({ ...current, [recordId]: actionId }));
    setBusy((current) => ({ ...current, [recordId]: true }));
    const result = submitMistakeReview(getState(), { recordId: getReviewRecordId(record), answer, actionId });
    if (!result.ok) {
      setMessages((current) => ({ ...current, [recordId]: result.message }));
      setBusy((current) => ({ ...current, [recordId]: false }));
      return;
    }
    if (!commitGameState(result.state)) {
      setMessages((current) => ({ ...current, [recordId]: '暂时没有保存成功。答案和这次操作已保留，请点提交重试。' }));
      setBusy((current) => ({ ...current, [recordId]: false }));
      return;
    }
    if (result.correct) {
      setPracticeTarget(recordId);
      setMessages((current) => ({ ...current, [recordId]: result.message }));
      setIntentIds((current) => { const next = { ...current }; delete next[recordId]; return next; });
    } else {
      setMessages((current) => ({ ...current, [recordId]: result.message || '还不正确，再试一次。' }));
      setIntentIds((current) => { const next = { ...current }; delete next[recordId]; return next; });
    }
    setBusy((current) => ({ ...current, [recordId]: false }));
  }

  function toggleExplanation(recordId: string, record: (typeof mistakes)[number]) {
    setPracticeTarget(recordId);
    const currentState = getState();
    const visible = showSolution[recordId] ?? false;
    if (visible) {
      setShowSolution((current) => ({ ...current, [recordId]: false }));
      return;
    }
    if (hasViewedMistakeExplanation(currentState, recordId)) {
      setShowSolution((current) => ({ ...current, [recordId]: true }));
      return;
    }
    const result = revealMistakeExplanation(currentState, getReviewRecordId(record));
    if (!result.ok || !commitGameState(result.state)) {
      setMessages((current) => ({ ...current, [recordId]: result.ok ? '解析尚未保存，请重试后再查看。' : result.message }));
      return;
    }
    setShowSolution((current) => ({ ...current, [recordId]: true }));
    setMessages((current) => ({ ...current, [recordId]: '今天已查看解析，明天可以重新订正。' }));
  }

  return (
    <PageContainer className="max-w-4xl space-y-4">
      <header className="flex items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-100 text-teal-800"><BookOpenCheck size={25} /></div>
        <div><h1 className="text-2xl font-extrabold text-teal-950">错题侦查室</h1><p className="text-sm text-slate-600">认真订正会留下学习记录；每天最多通过订正获得 0.5 积分。</p></div>
      </header>
      {mistakes.length > 0 && <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-sm font-bold text-slate-800">
        查看范围
        <select value={filter} onChange={event => {
          setFilter(event.target.value as typeof filter);
          setExpanded(null);
          setPracticeTarget(null);
        }} className="min-h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3">
          <option value="all">全部</option>
          <option value="practice">今日可练</option>
          <option value="completed">已完成</option>
        </select>
      </label>}
      {mistakes.length === 0 ? (
        <AppCard variant="green"><div className="py-5 text-center"><h2 className="text-lg font-extrabold text-teal-700">目前没有待复习的错题</h2><p className="mt-1 text-sm text-slate-600">完成练习后，首答错误的题目会保留在这里。</p><DetectiveMascot mood="excited" size="sm" /><Link href="/play" className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-teal-700 px-4 font-bold text-white">去做题</Link></div></AppCard>
      ) : (
        <>
          <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-950"><strong>{mistakes.length} 道错题</strong> · 答错后可以继续尝试。看答案和解析需要主动展开；订正不会重写原来的首答记录。</div>
          <div className="space-y-3">
            {visibleMistakes.length === 0 && <div className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-800">
              <p>{filter === 'practice' ? '今天没有可练的错题。' : '还没有完成订正的错题。'}</p>
              <Link href="/play" className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-teal-700 px-4 font-bold text-white">去做题</Link>
            </div>}
            {visibleMistakes.map((record) => {
              const q = getReviewQuestion(record);
              const recordId = getReviewRecordId(record);
              const isOpen = expanded === recordId;
              const revised = q?.questionVersion === '2.17.0' && q.text !== record.questionText;
              const isCorrected = isMistakeCorrected(record);
              const explanationViewed = hasViewedMistakeExplanation(state, recordId);
              const solutionVisible = showSolution[recordId] ?? false;
              const schema = q ? q.answerSchema || inferAnswerSchema(q) : undefined;
              return <article id={`mistake-${recordId}`} key={recordId} className="scroll-mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <button type="button" className="flex min-h-16 w-full items-start gap-3 p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : recordId)}>
                  <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${isCorrected ? 'bg-green-100 text-teal-700' : 'bg-rose-100 text-rose-800'}`}>{isCorrected ? '✓' : '!'}</span>
                  <span className="min-w-0 flex-1"><span className="block font-bold text-slate-800">{revised ? q.text : record.questionText}</span><span className="mt-1 block text-xs text-slate-600">首错答案：已隐藏 · {isCorrected ? '已订正' : '待订正'}</span></span>
                  {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
                {isOpen && <div className="space-y-4 border-t border-slate-100 p-4">
                  {revised && <p className="text-sm text-teal-800">这道题已更新。请按上面的新题订正，原来的首错记录仍会保留。</p>}
                  {q && <div className="rounded-xl bg-slate-50 p-3"><p className="text-sm text-slate-600">看过解析后，明天才能重新订正。还在做的原题会转入讲解和复练。</p><button type="button" className="mt-2 min-h-11 rounded-lg px-3 text-sm font-bold text-teal-800 underline" aria-expanded={solutionVisible} onClick={() => toggleExplanation(recordId, record)}>{solutionVisible ? '收起答案与解析' : revised ? '查看新题答案与解析' : '查看原答案与解析'}</button>{solutionVisible && <div className="mt-2 border-t border-slate-200 pt-2 text-sm">{!revised && <p>首次作答：{formatAnswer(record.myAnswer, schema)}</p>}<p>参考答案：{formatAnswer(q.subAnswers?.length ? Object.fromEntries(q.subAnswers.map(field => [field.id, field.answer])) : revised ? q.answer : record.correctAnswer, schema)}</p><p className="mt-1 text-slate-600">{q.explanation}</p></div>}</div>}
                  {schema ? <div className="space-y-3"><p className="text-sm font-bold text-slate-800">{explanationViewed ? '今天已查看解析，明天可以重新订正。' : isCorrected ? '已订正，也可以继续练习；重复练习不会重复加分。' : '自己再想一遍，再提交订正'}</p><AnswerInputRouter schema={schema} value={answers[recordId] ?? ''} onChange={(value) => setAnswers((current) => ({ ...current, [recordId]: value }))} onSubmit={() => submit(record, recordId)} disabled={Boolean(busy[recordId]) || explanationViewed} autoFocus={false} /><button type="button" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 font-bold text-white hover:bg-teal-800 disabled:opacity-50" onClick={() => submit(record, recordId)} disabled={Boolean(busy[recordId]) || explanationViewed}><RotateCcw size={17} />{busy[recordId] ? '正在保存…' : explanationViewed ? '明天可重新订正' : isCorrected ? '继续练习' : '提交订正'}</button>{messages[recordId] && <p role="status" aria-live="polite" className={`text-sm font-semibold ${/还不对|不正确|保存/.test(messages[recordId]) ? 'text-amber-800' : isCorrected ? 'text-teal-700' : 'text-amber-800'}`}>{messages[recordId]}</p>}</div> : <p role="status" className="text-sm text-amber-800">当前版本无法恢复这道旧题的完整作答格式。首错记录保留，但暂不能在线判题。</p>}
                  {isCorrected && available.some(row => getReviewRecordId(row) !== recordId) && <button type="button" onClick={() => openNext(recordId)} className="min-h-11 rounded-xl bg-teal-700 px-4 font-bold text-white">下一题</button>}
                </div>}
              </article>;
            })}
          </div>
        </>
      )}
    </PageContainer>
  );
}
