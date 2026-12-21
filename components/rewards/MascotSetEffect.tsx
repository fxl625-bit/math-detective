import type { FoxThemeId } from '@/data/avatarItems';
import styles from './mascot.module.css';

/** Decorative marks sit inside the fox canvas and follow the selected set. */
export default function MascotSetEffect({ theme }: { theme: Exclude<FoxThemeId, 'classic'> }) {
  return <svg className={styles.effect} viewBox="0 0 240 280" aria-hidden="true" data-testid="mascot-set-effect" data-theme={theme}>
    <g className={styles.glints} strokeLinecap="round" strokeLinejoin="round">
      {theme === 'space' && <g fill="#ffdb78" stroke="#6c6aa5" strokeWidth="2">
        <path d="m24 87 3 7 8 3-8 3-3 8-3-8-7-3 7-3Z M211 111l2 5 6 2-6 2-2 6-2-6-5-2 5-2Z" />
        <path d="M17 140q8-9 15-3 M205 63q7-6 14-3" fill="none" stroke="#b9a4f2" />
      </g>}
      {theme === 'ocean' && <g fill="#b6ece2" fillOpacity=".8" stroke="#328b87" strokeWidth="2">
        <circle cx="23" cy="93" r="7" /><circle cx="34" cy="77" r="4" /><circle cx="207" cy="96" r="8" /><circle cx="219" cy="79" r="3" />
        <path d="M19 91l3-3 M203 93l3-3" fill="none" stroke="#fff8dc" />
      </g>}
      {theme === 'forest' && <g fill="#b0cf78" stroke="#52754e" strokeWidth="2">
        <path d="M18 116q-3-14 14-21 4 14-14 21Z M18 116l10-14 M207 79q-4-13 11-20 5 13-11 20Z M207 79l8-13" />
        <path d="M23 137q8-6 13-3 M207 112q7-5 15-3" fill="none" />
      </g>}
      {theme === 'workshop' && <g fill="#f4c772" stroke="#946344" strokeWidth="2">
        <path d="m25 87 3 5 5 1-3 4 1 6-6-2-5 2 1-6-4-4 6-1Z M211 121l3 5 5 1-3 4 1 6-6-2-5 2 1-6-4-4 6-1Z" />
        <circle cx="25" cy="94" r="2" fill="#fff3cf" /><circle cx="211" cy="128" r="2" fill="#fff3cf" />
      </g>}
      {theme === 'aurora' && <g fill="none" strokeWidth="3">
        <path d="M12 110q9-16 22-8t15-2 M194 82q9-16 22-8t15-2" stroke="#71bcb3" />
        <path d="M14 116q9-13 20-6t16-3 M195 90q9-13 20-6t16-3" stroke="#a293d6" />
      </g>}
    </g>
  </svg>;
}
