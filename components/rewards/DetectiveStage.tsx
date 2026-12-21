'use client';

import type { GameState } from '@/lib/types';
import { getEquippedLook, type FoxThemeId } from '@/data/avatarItems';
import DetectiveMascot from '@/components/DetectiveMascot';
import { collectionNames } from './collectionLooks';
import styles from './stage.module.css';

const sceneColors: Record<FoxThemeId, [string, string, string]> = {
  classic: ['#fff1d3', '#e8bd75', '#8eb7a5'],
  space: ['#e6e2f5', '#aaa1d4', '#e9b86b'],
  ocean: ['#dcefe8', '#82b9aa', '#e9b86b'],
  forest: ['#e7edd4', '#a4bc83', '#e9b86b'],
  workshop: ['#fae5cb', '#d49b68', '#84ae9f'],
  aurora: ['#e1eaf4', '#9dadd5', '#83c4b3'],
};

export default function DetectiveStage({ state, size = 'large', theme }: {
  state: Readonly<GameState>; size?: 'compact' | 'large'; theme?: FoxThemeId;
}) {
  const { decorations, themeId } = getEquippedLook(state);
  const selectedTheme = theme || themeId;
  const [base, edge, accent] = sceneColors[selectedTheme];
  return <section aria-label="小狐侦探成就舞台" className={`${styles.stage} ${size === 'compact' ? styles.compact : ''}`}
    style={{ backgroundColor: base, borderColor: edge }}>
    <svg viewBox="0 0 700 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={styles.scenery}>
      <path d="M183 255V126Q183 20 350 20Q517 20 517 126V255" fill="none" stroke={edge} strokeWidth="2" />
      <path d="M197 254V126Q197 34 350 34Q503 34 503 126V254" fill="#fffaf0" fillOpacity=".52" stroke={edge} strokeWidth="2" />
      <g fill={accent} fillOpacity=".55" stroke={edge} strokeWidth="1.5">
        <path d="M38 213v-29h21v29m8 0v-43h26v43m9 0v-23h18v23 M578 213v-25h20v25m8 0v-41h22v41m8 0v-31h25v31" />
      </g>
      <g fill={edge}><path d="m129 72 3 7 8 2-8 3-3 7-3-7-8-3 8-2Z M560 96l2 5 6 2-6 2-2 5-2-5-6-2 6-2Z" />
        <circle cx="161" cy="121" r="2" /><circle cx="539" cy="60" r="2.5" /><circle cx="104" cy="125" r="2" /></g>
      <path d="M0 239Q150 224 350 238T700 239V280H0Z" fill={accent} fillOpacity=".24" />
      <path d="M0 247Q170 236 350 247T700 247" fill="none" stroke={edge} strokeWidth="2" />
    </svg>
    <p className={styles.tag}>{collectionNames[selectedTheme]} · 侦探舞台</p>
    <div className={styles.character}>
      <DetectiveMascot mood="happy" size="lg" showMessage={false} decorations={decorations} themeId={selectedTheme} artSize={size === 'large' ? 210 : 145} />
    </div>
  </section>;
}
