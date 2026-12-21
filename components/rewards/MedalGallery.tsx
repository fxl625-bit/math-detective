'use client';

import { useState } from 'react';
import type { GameState } from '@/lib/types';
import { DETECTIVE_LEVEL_QUESTION_THRESHOLDS, getAchievementProgress, getDetectiveLevel, type AchievementProgress } from '@/lib/achievements';
import { getBadgeById } from '@/data/badges';
import type { AchievementCategory, AchievementMetric } from '@/data/achievementCatalog';
import AchievementMedal from './AchievementMedal';
import ClaimCelebration from './ClaimCelebration';
import styles from './collection.module.css';

const categories: { id: AchievementCategory; label: string; mark: string }[] = [
  { id: 'exploration', label: '线索探索', mark: '⌕' },
  { id: 'persistence', label: '坚持练习', mark: '↗' },
  { id: 'recovery', label: '错题重破', mark: '↶' },
  { id: 'first_try', label: '独立首答', mark: '✦' },
  { id: 'thinking', label: '思维挑战', mark: '◇' },
  { id: 'breadth', label: '知识地图', mark: '⌘' },
];
const metricUnits: Record<AchievementMetric, string> = {
  unique_questions: '道不同题', active_days: '个学习日', corrected_questions: '道订正成功的错题',
  independent_first_try: '道独立首答题', challenge_questions: '道思维挑战题', distinct_skills: '种不同技能',
};
const tierNames = { bronze: '铜章', silver: '银章', gold: '金章', legendary: '传奇章' };
const levelTitles = ['见习侦探', '线索侦探', '追踪侦探', '推理侦探', '资深侦探', '传奇侦探'];

function LevelCard({ state, count }: { state: Readonly<GameState>; count: number }) {
  const level = getDetectiveLevel(state);
  const next = DETECTIVE_LEVEL_QUESTION_THRESHOLDS[level];
  const start = DETECTIVE_LEVEL_QUESTION_THRESHOLDS[level - 1] || 0;
  const progress = next === undefined ? 100 : Math.min(100, Math.max(0, (count - start) / (next - start) * 100));
  return <section className={styles.levelCard} aria-label="侦探阶段称号">
    <div className={styles.seal} aria-hidden="true">
      <svg viewBox="0 0 56 56" width="48" height="48">
        <path d="M28 3 49 13 47 35 28 51 9 35 7 13Z" fill="#e9a84b" stroke="#956130" strokeWidth="2" />
        <path d="M28 8 44 16 42 33 28 45 14 33 12 16Z" fill="#fff0c4" stroke="#bd7a36" />
        <circle cx="25" cy="24" r="8" fill="#cce9de" stroke="#277466" strokeWidth="3" />
        <path d="m31 30 7 8" stroke="#277466" strokeWidth="4" strokeLinecap="round" />
        <path d="m20 22 3-3" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
    <div className={styles.levelInfo}>
      <p className={styles.eyebrow}>阶段称号 · Lv. {level}</p>
      <h3>{levelTitles[level - 1]}</h3>
      <p className={styles.muted}>{next === undefined ? '已抵达最高阶段' : `下一阶段：${levelTitles[level]} · ${count} / ${next} 道不同题`}</p>
      <div className={styles.track} role="progressbar" aria-label="阶段进度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
        <span style={{ width: `${progress}%` }} />
      </div>
    </div>
  </section>;
}

function MedalCard({ item, onReveal }: { item: AchievementProgress; onReveal: (item: AchievementProgress, button: HTMLElement) => void }) {
  const hidden = item.rarity === 'legendary' && !item.unlocked;
  const percent = Math.min(100, item.current / item.target * 100);
  return <details className={`${styles.medal} ${item.unlocked ? styles.earned : ''}`}>
    <summary>
      <AchievementMedal rarity={item.rarity} iconKey={hidden ? '' : item.iconKey} size={43} muted={!item.unlocked} />
      <span className={styles.medalText}>
        <strong>{hidden ? '未揭晓的隐藏成就' : item.name}</strong>
        <small>{tierNames[item.rarity]} · {item.unlocked ? '已获得' : '未解锁'}</small>
        <span className={styles.miniTrack} aria-hidden="true"><span style={{ width: `${percent}%` }} /></span>
        <small>{Math.min(item.current, item.target)} / {item.target}</small>
      </span>
    </summary>
    <div className={styles.medalDetail}>
      <p><b>解锁条件：</b>累计{item.target}{metricUnits[item.currentMetric]}。</p>
      <p>{hidden ? '达成后揭晓成就名称。' : item.description}</p>
      <div className={styles.track} role="progressbar" aria-label={`${hidden ? '隐藏成就' : item.name}进度`} aria-valuemin={0} aria-valuemax={item.target} aria-valuenow={Math.min(item.current, item.target)}>
        <span style={{ width: `${percent}%` }} />
      </div>
      {item.unlocked && <button type="button" onClick={event => onReveal(item, event.currentTarget)}>展示勋章</button>}
    </div>
  </details>;
}

export default function MedalGallery({ state }: { state: Readonly<GameState> }) {
  const progress = getAchievementProgress(state);
  const earned = progress.filter(item => item.unlocked).length;
  const questionCount = progress.find(item => item.id === 'exploration_legendary')?.current || 0;
  const historicalBadges = Array.from(new Set(state.badges || []));
  const [open, setOpen] = useState<AchievementCategory[]>(['exploration']);
  const [revealed, setRevealed] = useState<{ achievement: AchievementProgress; returnFocusTo: HTMLElement } | null>(null);
  return <section aria-label="成就勋章收藏" className={styles.collection}>
    <header className={styles.collectionHeader}>
      <div><p className={styles.eyebrow}>侦探档案</p><h2>成就勋章</h2></div>
      <span className={styles.count}>已收藏 {earned} / {progress.length}</span>
    </header>
    <p className={styles.muted}>每枚勋章来自实际学习记录。展开分类查看条件与进度；传奇章达成后揭晓名称。</p>
    <LevelCard state={state} count={questionCount} />
    <div className={styles.families}>
      {categories.map(category => {
        const family = progress.filter(item => item.category === category.id);
        const expanded = open.includes(category.id);
        return <section key={category.id} className={styles.family}>
          <h3><button type="button" className={styles.familyButton} aria-expanded={expanded} aria-controls={`family-${category.id}`} onClick={() => setOpen(previous => expanded ? previous.filter(id => id !== category.id) : [...previous, category.id])}>
            <span className={styles.familyMark} aria-hidden="true">{category.mark}</span>
            <span>{category.label}</span>
            <small>{family.filter(item => item.unlocked).length} / {family.length}</small>
            <span className={styles.chevron} aria-hidden="true">{expanded ? '−' : '+'}</span>
          </button></h3>
          <div id={`family-${category.id}`} hidden={!expanded} className={styles.medalGrid}>
            {family.map(item => <MedalCard key={item.id} item={item} onReveal={(achievement, returnFocusTo) => setRevealed({ achievement, returnFocusTo })} />)}
          </div>
        </section>;
      })}
    </div>
    {historicalBadges.length > 0 && <section aria-label="历史徽章收藏" className={styles.family}>
      <h3 className={styles.historyHeading}>历史徽章</h3>
      <p className={styles.muted}>保留此前获得的徽章；它们不会重复计入新的学习成就。</p>
      <div className={styles.medalGrid}>{historicalBadges.map(id => {
        const badge = getBadgeById(id);
        return <article key={id} className={styles.medal}><div className={styles.historyBadge}>
          <span aria-hidden="true">{badge?.icon || '🏅'}</span>
          <div><strong>{badge?.name || '历史徽章'}</strong>{badge?.description && <p className={styles.muted}>{badge.description}</p>}</div>
        </div></article>;
      })}</div>
    </section>}
    {revealed && <ClaimCelebration kind="achievement" title={revealed.achievement.name} rarity={revealed.achievement.rarity}
      iconKey={revealed.achievement.iconKey} returnFocusTo={revealed.returnFocusTo} onClose={() => setRevealed(null)} />}
  </section>;
}
