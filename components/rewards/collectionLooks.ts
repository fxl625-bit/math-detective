import { allAvatarItems, getAvatarItemById, getUnlockedItems, type AvatarItem, type FoxThemeId } from '@/data/avatarItems';
import type { GameState } from '@/lib/types';

export const collectionThemes: readonly Exclude<FoxThemeId, 'classic'>[] = ['space', 'ocean', 'forest', 'workshop', 'aurora'];
export const collectionNames: Record<FoxThemeId, string> = {
  classic: '经典', space: '星际航行', ocean: '潮汐海湾', forest: '林间调查', workshop: '机械工坊', aurora: '极光观测',
};

export function getThemeCollectionItems(theme: FoxThemeId): AvatarItem[] {
  return allAvatarItems.filter(item => item.themeId === theme && Boolean(item.artKey));
}

/** Build a cosmetic selection using only already available items. Never changes learning or wallet data. */
export function getCollectionDecorations(state: Readonly<GameState>, theme: FoxThemeId): string[] | null {
  const unlocked = getUnlockedItems(state).filter(item => item.themeId === theme && Boolean(item.artKey));
  if (!unlocked.length) return null;
  const slots = new Set(unlocked.map(item => item.slot));
  const kept = (state.decorations || []).filter(id => {
    const item = getAvatarItemById(id);
    if (!item) return true;
    if (item.artKey && item.themeId && item.themeId !== theme) return false;
    return !slots.has(item.slot) || Boolean(item.canStack);
  });
  return Array.from(new Set([...kept, ...unlocked.map(item => item.id)]));
}

/** The set flourish is derived from the equipped pieces; it needs no saved flag. */
export function getMascotSetEffect(items: readonly AvatarItem[], theme: FoxThemeId): boolean {
  if (theme === 'classic') return false;
  const pieces = new Set(items.filter(item => item.themeId === theme && item.artKey).map(item => item.id));
  return pieces.size >= 3;
}
