// Achievements: definitions and storage. Unlock them from the game with `unlockAchievement(id)`.
export interface Achievement { id: string; name: string; description: string; icon: string }

export const ACHIEVEMENTS: Achievement[] = [
  { id: "no-barrier", name: "Смерть не преграда", description: "Пройди любой уровень, умерев 5 раз или больше.", icon: "☠" },
  { id: "happens", name: "С кем не бывает", description: "Упади на шипы после Граунд слэма или Слайд джампа.", icon: "▲" },
  { id: "clear-way", name: "С дороги!", description: "Уничтожь первого врага (турель тоже считается).", icon: "⌖" },
  { id: "style-giver", name: "Раздал Стиля", description: "Побей свой рекорд стиля на каждом уровне пролога.", icon: "★" },
  { id: "creator", name: "Создатель", description: "Построй и пройди свой первый уровень.", icon: "✎" },
];

const KEY = "sr-achievements";
const KEY_IMPROVED = "sr-style-improved";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage is optional */ }
}

/** Map of achievement id → time it was unlocked. */
export const unlockedAchievements = () => read<Record<string, number>>(KEY, {});

/** Returns true only the first time an achievement is unlocked. */
export function unlockAchievement(id: string): boolean {
  const all = unlockedAchievements();
  if (all[id] || !ACHIEVEMENTS.some((a) => a.id === id)) return false;
  write(KEY, { ...all, [id]: Date.now() });
  return true;
}

/** Remembers that the player beat their own style record on this level. */
export function markStyleImproved(levelId: string): void {
  const ids = read<string[]>(KEY_IMPROVED, []);
  if (!ids.includes(levelId)) write(KEY_IMPROVED, [...ids, levelId]);
}
export const styleImprovedOn = (levelIds: string[]) => {
  const done = read<string[]>(KEY_IMPROVED, []);
  return levelIds.length > 0 && levelIds.every((id) => done.includes(id));
};
