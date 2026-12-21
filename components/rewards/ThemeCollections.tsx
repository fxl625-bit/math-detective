'use client';

import { useMemo } from 'react';
import { getUnlockedItems, type FoxThemeId } from '@/data/avatarItems';
import { getAchievementProgress } from '@/lib/achievements';
import type { GameState } from '@/lib/types';
import { collectionNames, collectionThemes, getThemeCollectionItems } from './collectionLooks';
import styles from './collection.module.css';

const art: Record<Exclude<FoxThemeId, 'classic'>, { bg: string; ink: string; light: string }> = {
  space: { bg: '#dedcf4', ink: '#50598a', light: '#f5ca70' },
  ocean: { bg: '#d4ece5', ink: '#287a78', light: '#f2bd65' },
  forest: { bg: '#e1ebcb', ink: '#527548', light: '#e6a65c' },
  workshop: { bg: '#f3dec7', ink: '#936247', light: '#f6bb55' },
  aurora: { bg: '#dce8f2', ink: '#526b99', light: '#7fc7b3' },
};

/** Small original collection plates, shared by the preview and the collection shelf. */
export function CollectionPlate({ theme }: { theme: Exclude<FoxThemeId, 'classic'> }) {
  const c = art[theme];
  return <svg viewBox="0 0 100 52" width="100%" height="52" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
    <rect x="1" y="1" width="98" height="50" rx="10" fill={c.bg} />
    <g stroke={c.ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      {theme === 'space' && <><circle cx="50" cy="25" r="13" fill={c.light} /><ellipse cx="50" cy="25" rx="25" ry="6" fill="none" transform="rotate(-20 50 25)" /><path d="M18 11v7m-3-3h6m58 18v7m-3-3h6" /></>}
      {theme === 'ocean' && <><path d="M23 29 Q43 13 64 26 L75 17 V36 L64 29 Q43 42 23 29Z" fill={c.light} /><circle cx="35" cy="26" r="2" fill={c.ink} /><path d="M12 40q8-5 16 0t16 0m27-25q5-5 10 0" fill="none" /></>}
      {theme === 'forest' && <><path d="M50 43V12 M50 32 Q26 30 28 14 Q45 13 50 32Z M50 26 Q67 24 74 9 Q55 7 50 26Z" fill={c.light} /><path d="M29 40q7-7 13 0m23 1q7-7 14 0" fill="none" /></>}
      {theme === 'workshop' && <><path d="m44 9 12 0 2 5 5 3 6-2 6 10-4 4-1 5 3 5-11 5-4-4-6-1-5 5-11-6 2-6-2-5-5-3 6-10 6 1Z" fill={c.light} /><circle cx="51" cy="27" r="8" fill={c.bg} /></>}
      {theme === 'aurora' && <><path d="M13 34 Q29 9 45 23 T86 15 Q70 40 52 31 T13 40Z" fill={c.light} /><path d="m26 11 2 4 4 2-4 2-2 4-2-4-4-2 4-2Z M73 34l2 3 4 2-4 1-2 4-2-4-3-1 3-2Z" fill={c.bg} /></>}
    </g>
  </svg>;
}

export default function ThemeCollections({ state, onApply }: { state: Readonly<GameState>; onApply: (theme: FoxThemeId) => void }) {
  const unlocked = useMemo(() => new Set(getUnlockedItems(state).map(item => item.id)), [state]);
  const achievements = useMemo(() => new Map(getAchievementProgress(state).map(item => [item.id, item])), [state]);
  return <details className={styles.wardrobeShelf}>
    <summary className={styles.shelfSummary}>
      <span><b>主题套装收藏</b><small>场景、伙伴与套装光效</small></span>
      <span aria-hidden="true">⌄</span>
    </summary>
    <p className={styles.muted}>主题部件按成就解锁。穿上同主题的 3 件部件，小狐身边会出现专属光效。</p>
    <div className={styles.setGrid}>
      {collectionThemes.map(theme => {
        const items = getThemeCollectionItems(theme);
        const available = items.filter(item => unlocked.has(item.id));
        const next = items.find(item => !unlocked.has(item.id) && item.unlockCondition.achievementId);
        const condition = next?.unlockCondition.achievementId ? achievements.get(next.unlockCondition.achievementId) : undefined;
        return <article key={theme} className={styles.setCard}>
          <div className={styles.setArt}><CollectionPlate theme={theme} /></div>
          <strong>{collectionNames[theme]}</strong>
          <p className={styles.muted}>{available.length} / {items.length} 件已解锁</p>
          {condition && <p className={styles.muted}>下一件：{condition.name} · {Math.min(condition.current, condition.target)}/{condition.target}</p>}
          <button type="button" disabled={!available.length} onClick={() => onApply(theme)}>装备已解锁部件</button>
        </article>;
      })}
    </div>
  </details>;
}
