'use client';

import type { InteractiveHelpTask } from '@/lib/independentSolving';
import styles from './V3LessonFeedback.module.css';

export function CaseSeal({ variant = 'success' }: { variant?: 'success' | 'hint' | 'info' }) {
  return <svg className={`${styles.seal} ${styles[variant]}`} viewBox="0 0 80 80" aria-hidden="true" fill="none">
    <circle cx="40" cy="40" r="35" className={styles.ring} strokeWidth="1.5" strokeDasharray="2 3" />
    <circle cx="40" cy="40" r="29" className={styles.disc} strokeWidth="1.5" />
    {variant === 'success' ? <>
      <path d="M26 40l10 10 19-22" className={styles.check} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 20l-3-3m52 43 4 4M62 15l3-4M17 59l-4 3" className={styles.spark} strokeWidth="2" strokeLinecap="round" />
    </> : variant === 'hint' ? <>
      <circle cx="35" cy="34" r="11" className={styles.check} strokeWidth="3" />
      <path d="m43 42 11 12" className={styles.check} strokeWidth="4" strokeLinecap="round" />
    </> : <>
      <path d="M29 27h22v28H29zM34 35h12m-12 7h12m-12 7h8" className={styles.check} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </>}
  </svg>;
}

export function CaseFeedback({ independentRun, outcome }: { independentRun: number; outcome: 'independent' | 'retry' | 'supported' | 'unknown' }) {
  const title = independentRun > 1 ? `连续独立答对 ${independentRun} 题`
    : outcome === 'independent' ? '独立破案成功'
      : outcome === 'retry' ? '检查后答对了'
        : outcome === 'supported' ? '找到思路了，继续加油' : '这一题已完成';
  const encouragement = independentRun > 1 ? '每一道都靠自己找到了线索。'
    : outcome === 'retry' ? '你检查了线索，修正了答案。'
      : outcome === 'supported' ? '借助线索完成也是一次进步。' : '看看你用到的解题思路。';
  return <div className={styles.feedback} data-testid="case-feedback" role="status">
    <CaseSeal />
    <div><span className={styles.eyebrow}>案件记录</span>
      <strong>{title}</strong><p>{encouragement}</p>
    </div>
  </div>;
}

const labels: Record<InteractiveHelpTask['skill'], string> = {
  target: '找目标', condition: '找条件', relation: '看关系', intermediate: '拆步骤',
};

export function ReasoningPath({ tasks, index }: { tasks: InteractiveHelpTask[]; index: number }) {
  if (!tasks.length) return null;
  return <div className={styles.path} aria-label="求助推理进度">
    <span className={styles.eyebrow}>推理进度</span>
    <ol>{tasks.map((task, i) => <li key={task.id} aria-current={i === index ? 'step' : undefined} className={i <= index ? styles.active : ''}>
      <span>{i < index ? '✓' : i + 1}</span>{labels[task.skill]}
    </li>)}</ol>
    <p>先完成眼前这一步，再决定要不要继续求助。</p>
  </div>;
}
