'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BadgeCheck, BookOpenCheck, Calculator, Check, ChevronRight, Coins, Compass, Flame, Footprints, Gift, Lightbulb, MapPinned, Search, Settings2, Shirt, TabletSmartphone, Trophy } from 'lucide-react';
import CaseHarbor from '@/components/CaseHarbor';
import AchievementMedal from '@/components/rewards/AchievementMedal';
import { getEquippedLook } from '@/data/avatarItems';
import { getPracticeCount } from '@/lib/mistakeReview';
import { useGameState } from '@/hooks/useGameState';
import DetectiveMascot from '@/components/DetectiveMascot';
import LearningSettingsPanel from '@/components/LearningSettingsPanel';
import { getDateString, getLevelInfo, getStorageRecoveryStatus, getWeekStreakStatus } from '@/lib/storage';
import { getTodayLesson, getCurrentStep, hasLessonStarted, resolveEffectiveLessonSettings } from '@/lib/lessonPlanner';
import { learningUnits } from '@/lib/curriculum/learningPath';
import { getPointsBalance } from '@/lib/familyPoints';
import { getAchievementProgress, getDetectiveLevel } from '@/lib/achievements';
import type { LearningSettings, TodayLesson } from '@/lib/types';

const gradeNames: Record<LearningSettings['grade'], string> = {
  G1: '一年级', G2: '二年级', G3: '三年级', G4: '四年级', G5: '五年级', G6: '六年级',
};
const roleNames: Record<string, string> = {
  due_review: '热身回顾', current_concept: '学会方法', same_skill_variant: '换个问法',
  application: '生活应用', stretch: '提高挑战', olympiad: '奥数探案',
};

function settingsFromLesson(lesson: TodayLesson, current: LearningSettings): LearningSettings {
  if (lesson.settingSnapshot) return { ...current, ...lesson.settingSnapshot };
  const legacy = (lesson as TodayLesson & { curriculumSnapshot?: { grade?: number; semester?: string; unitId?: string } }).curriculumSnapshot;
  if (legacy?.grade && legacy.grade >= 1 && legacy.grade <= 6) {
    return {
      ...current,
      grade: `G${legacy.grade}` as LearningSettings['grade'],
      semester: legacy.semester === 'lower' || legacy.semester === 'upper' ? legacy.semester : current.semester,
      unitId: legacy.unitId ?? null,
    };
  }
  return current;
}

function SettingsSummary({ current, lessonSettings, courseStatus, lessonScopeKnown }: { current: LearningSettings; lessonSettings: LearningSettings; courseStatus: 'not-started' | 'in-progress' | 'completed'; lessonScopeKnown: boolean }) {
  const activeUnit = learningUnits.find((unit) => unit.id === lessonSettings.unitId);
  const nextUnit = learningUnits.find((unit) => unit.id === current.unitId);
  const changed = !lessonScopeKnown || lessonSettings.grade !== current.grade || lessonSettings.semester !== current.semester || lessonSettings.unitId !== current.unitId
    || lessonSettings.challengePreference !== current.challengePreference || lessonSettings.dailyGoal !== current.dailyGoal
    || JSON.stringify(lessonSettings.learnedTableRange) !== JSON.stringify(current.learnedTableRange);
  if (!changed) return null;
  return (
    <div className="mt-2 grid gap-1 rounded-xl bg-amber-50 px-3 py-2 text-xs sm:grid-cols-2 sm:text-sm">
      <p className="text-stone-700"><strong>正在学习：</strong>{lessonScopeKnown ? `${gradeNames[lessonSettings.grade]} · ${activeUnit?.title ?? '学习单元未指定'}` : '旧课程范围未知'}</p>
      <p className="text-amber-900"><strong>{courseStatus === 'in-progress' ? '完成本课后使用：' : '下一课使用：'}</strong>{gradeNames[current.grade]} · {nextUnit?.title ?? '选择学习单元'}；练习设置将按新选择生效。</p>
    </div>
  );
}

export default function DashboardPage() {
  const { state, claimDailyCheckin, saveParentSettings } = useGameState();
  const [mounted, setMounted] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [checkinMessage, setCheckinMessage] = useState('');
  const displaySettings = useMemo(() => resolveEffectiveLessonSettings(state).settings, [state]);
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    setMounted(true);
    const checkDay = () => {
      const now = new Date();
      if (getDateString(now) !== getDateString(today)) { setToday(now); setCheckinMessage(''); }
    };
    const timer = window.setInterval(checkDay, 30_000);
    window.addEventListener('pageshow', checkDay);
    return () => { window.clearInterval(timer); window.removeEventListener('pageshow', checkDay); };
  }, [today]);

  if (!mounted) {
    return <div className="flex min-h-[55vh] items-center justify-center px-4"><div className="text-center"><div className="mb-3 text-4xl" aria-hidden="true">🔍</div><p className="font-bold text-amber-800">小侦探正在准备课程…</p></div></div>;
  }

  const detectiveLevel = getDetectiveLevel(state);
  const levelInfo = getLevelInfo(detectiveLevel);
  const lesson = getTodayLesson();
  const currentStep = getCurrentStep(lesson);
  const lessonSettings = settingsFromLesson(lesson, displaySettings);
  const lessonScopeKnown = Boolean(lesson.settingSnapshot || (lesson as TodayLesson & { curriculumSnapshot?: { grade?: number } }).curriculumSnapshot?.grade);
  const completedCount = lesson.steps.filter((step) => step.status === 'completed').length;
  const lessonDone = lesson.completed || (lesson.steps.length > 0 && completedCount === lesson.steps.length);
  const courseStarted = hasLessonStarted(lesson);
  const courseStatus = lessonDone ? 'completed' : courseStarted ? 'in-progress' : 'not-started';
  const weekStatus = getWeekStreakStatus(state);
  const storageRecovery = getStorageRecoveryStatus();
  const activeUnit = learningUnits.find((unit) => unit.id === lessonSettings.unitId);

  const balance = getPointsBalance(state);
  const checkedIn = state.lastCheckinDate === getDateString(today)
    || state.pointsWallet?.ledger.some(entry => entry.actionId === 'checkin:' + getDateString(today));
  const pending = getPracticeCount(state);
  const medals = getAchievementProgress(state);
  const nextMedal = medals.filter(medal => !medal.unlocked)
    .sort((a, b) => b.current / b.target - a.current / a.target || a.target - b.target)[0];
  const medalTasks = {
    unique_questions: '道不同的题', active_days: '天练习', corrected_questions: '道错题订正',
    independent_first_try: '道独立首答', challenge_questions: '道提高或奥数题', distinct_skills: '种不同的方法',
  };
  const pathIcons = [Footprints, Lightbulb, Compass, MapPinned, BadgeCheck, Trophy];
  const lessonTitle = activeUnit?.title ?? '今日数学任务';
  const extraCount = Math.min(30, Math.max(0, displaySettings.dailyGoal - 6));
  const resumeIndex = lesson.steps.findIndex(step => step.id === currentStep?.id);
  const stage = currentStep?.transfer?.status === 'pending' || currentStep?.transfer?.status === 'answering'
    ? '继续相似题' : currentStep?.solving?.phase === 'explanation' || currentStep?.solving?.phase === 'review'
      ? '继续看讲解' : courseStarted ? '继续第 ' + (Math.max(0, resumeIndex) + 1) + ' 题' : '开始今日任务';

  return <div className="case-home">
    <header className="case-header">
      <div className="case-brand">
        <span className="brand-mark"><Search size={24} strokeWidth={3}/></span>
        <div><h1>傅星扬的数学侦探</h1><a href="/rewards#honors">{levelInfo.name} · {medals.filter(m => m.unlocked).length} 枚勋章 <ChevronRight size={14}/></a></div>
      </div>
      <div className="case-controls">
        <a data-testid="points-balance" className="case-coins" href="/rewards#points"><Coins size={20}/>{balance} 积分</a>
        <button data-testid="learning-settings-toggle" type="button" aria-label="设置" aria-expanded={settingsOpen}
          aria-controls="learning-settings-panel" onClick={() => setSettingsOpen(value => !value)}>
          <Settings2 size={21}/><span>设置</span>
        </button>
      </div>
    </header>
    {storageRecovery && <div role="alert" data-testid="storage-recovery-warning" className="mb-4 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-rose-900">
      <p className="font-bold">{storageRecovery === 'corrupt' ? '本机学习数据读取损坏' : '浏览器本机存储暂不可用'}</p>
      <p className="mt-1 text-sm">{storageRecovery === 'corrupt'
        ? '原始数据已保留，恢复前不会用空白数据覆盖。请先备份或恢复可读取的数据。'
        : '当前无法读取或保存学习记录。请检查浏览器存储权限后重试。'}</p>
    </div>}
    {settingsOpen && <div id="learning-settings-panel" className="mb-4">
      <LearningSettingsPanel settings={displaySettings} courseStatus={courseStatus} onSave={saveParentSettings} onClose={() => setSettingsOpen(false)} />
    </div>}
    <SettingsSummary current={displaySettings} lessonSettings={lessonSettings} courseStatus={courseStatus} lessonScopeKnown={lessonScopeKnown} />
    <div className="case-grid">
      <div className="case-main">
        <section aria-labelledby="today-lesson-title" className="case-banner">
          <CaseHarbor/>
          <div className="case-intro">
            <p className="case-kicker"><Compass size={16}/>{lessonScopeKnown ? gradeNames[lessonSettings.grade] : '之前的课程'} · {lessonDone ? '任务完成' : lesson.date === getDateString(today) ? '今日探案' : '上次的任务'}</p>
            <h2 id="today-lesson-title">{lessonTitle}</h2>
            <p className="case-subtitle">{lessonDone ? '今日课程已完成' : currentStep ? '第 ' + (resumeIndex + 1) + ' 关 · ' + (roleNames[currentStep.role || ''] || currentStep.title) : '准备出发'}</p>
            <a className="case-cta" data-testid={lessonDone ? 'extra-practice' : 'start-lesson'}
              href={lessonDone ? (extraCount ? '/mental-math?count=' + extraCount : '/mental-math') : '/play'}>
              {lessonDone ? (extraCount ? '自选加练 ' + extraCount + ' 题' : '自选口算练习') : stage}
              <ArrowRight size={20} strokeWidth={3}/>
            </a>
          </div>
          <a className="case-partner" href="/rewards#wardrobe" aria-label="给小狐换装">
            <DetectiveMascot {...getEquippedLook(state)} mood={lessonDone ? 'excited' : 'happy'} showMessage={false} size="lg"/>
            <span><Shirt size={15}/>换装</span>
          </a>
        </section>
        <section className="trail-sheet" data-testid="lesson-progress">
          <div className="trail-heading"><h2>今日路线</h2>
            <span role="progressbar" aria-label="本课任务进度" aria-valuenow={completedCount} aria-valuemin={0} aria-valuemax={lesson.steps.length}>{completedCount} / {lesson.steps.length} 关</span>
          </div>
          <ol className="case-trail">
            {lesson.steps.map((step, index) => {
              const done = step.status === 'completed';
              const active = currentStep?.id === step.id && !lessonDone;
              const Icon = done ? Check : pathIcons[index] || Search;
              return <li key={step.id} aria-current={active ? 'step' : undefined} className={done ? 'trail-done' : active ? 'trail-now' : ''}>
                <span className="trail-stop"><Icon size={23} strokeWidth={2.5}/></span>
                <span>{roleNames[step.role || ''] || step.title}</span>
                <span className="sr-only">{done ? '已完成' : active ? '进行中' : '未开始'}</span>
              </li>;
            })}
          </ol>
        </section>
        <div className="case-library">
          <a href="/mistakes" className="case-shortcut"><span><BookOpenCheck/></span><div><strong>错题本</strong>
            <p>{pending ? '今天可以订正 ' + pending + ' 道' : state.mistakes.length ? '回顾做过的题' : '还没有错题'}</p></div><ChevronRight/></a>
          <a href="/mental-math?count=5" className="case-shortcut"><span><Calculator/></span><div><strong>口算练习</strong><p>来一组 5 题热热身</p></div><ChevronRight/></a>
        </div>
      </div>
      <aside className="case-aside">
        <section className="case-week" aria-labelledby="weekly-title">
          <div className="trail-heading"><h2 id="weekly-title">学习日历</h2><span><Flame size={18}/>近 7 天练了 {weekStatus.filter(Boolean).length} 天</span></div>
          <div className="case-days" aria-label="最近一周学习记录">
            {weekStatus.map((done, index) => {
              const date = new Date(today);
              date.setDate(today.getDate() + index - 6);
              return <span key={index} className={done ? 'did-practice' : ''} aria-current={index === 6 ? 'date' : undefined}
                aria-label={getDateString(date) + (done ? '已学习' : '未记录')}>
                {index === 6 ? '今天' : '日一二三四五六'[date.getDay()]}<b>{done ? <Check size={17} strokeWidth={3}/> : date.getDate()}</b>
              </span>;
            })}
          </div>
          <button type="button" className="case-checkin" disabled={checkedIn}
            onClick={() => { const result = claimDailyCheckin(); setCheckinMessage(result.message); }}>
            {checkedIn ? <><Check size={18}/>每日签到 · 今天已领取</> : <><Gift size={19}/>每日签到 · +0.5 积分</>}
          </button>
          {checkinMessage && <p role="status" className="mt-2 text-center text-sm text-teal-900">{checkinMessage}</p>}
        </section>
        <a className="case-medal" href="/rewards#honors">
          <AchievementMedal rarity={nextMedal?.rarity || 'legendary'} iconKey={nextMedal?.iconKey || 'spark'} size={56}/>
          <div><p>{nextMedal ? '下一枚勋章' : '全部勋章已点亮'}</p><h2>{nextMedal?.name || '我的荣誉馆'}</h2>
            {nextMedal && <p>还差 {nextMedal.target - nextMedal.current} {medalTasks[nextMedal.currentMetric]}</p>}</div><ChevronRight size={18}/>
        </a>
        <a className="case-wallet" href="/rewards#points"><Gift size={21}/><div><strong>家庭奖励</strong>
          <p>{balance < 15 ? '再攒 ' + (15 - balance) + ' 积分就能申请' : '可申请 ' + Math.floor(balance / 15) + ' 次奖励'}</p>
          <div><span style={{ width: Math.min(100, balance / 15 * 100) + '%' }}/></div></div><ChevronRight size={18}/></a>
        <a href="/parent-report#devices" className="case-device"><TabletSmartphone size={17}/>记录保存在本机 · 换设备与离线学习<ChevronRight size={15}/></a>
      </aside>
    </div>
  </div>;
}
