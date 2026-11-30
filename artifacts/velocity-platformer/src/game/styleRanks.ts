// Style meter ranks, from worst to best. Tune the `min` thresholds here.
export interface StyleRank { code: string; name: string; min: number }

export const STYLE_RANKS: StyleRank[] = [
  { code: "D", name: "D-ISGRACE", min: -Infinity },
  { code: "F", name: "F-LAILING", min: 20 },
  { code: "B", name: "B-ASELINE", min: 50 },
  { code: "H", name: "H-USTLING", min: 100 },
  { code: "C", name: "C-RUISING", min: 170 },
  { code: "E", name: "E-XPLOSIVE", min: 260 },
  { code: "S", name: "S-TYLISH", min: 380 },
  { code: "SS", name: "S-UPER S-TYLE", min: 520 },
  { code: "SSS", name: "S-UPER S-LAUGHTER S-TYLE", min: 700 },
  { code: "Ω", name: "THE APOSTATE OF HATE", min: 1000 },
];

export function rankFor(style: number): { rank: StyleRank; index: number; next: StyleRank | null; progress: number } {
  let index = 0;
  for (let i = 0; i < STYLE_RANKS.length; i++) if (style >= STYLE_RANKS[i].min) index = i;
  const rank = STYLE_RANKS[index];
  const next = STYLE_RANKS[index + 1] ?? null;
  const from = index === 0 ? 0 : rank.min;
  const progress = next ? Math.max(0, Math.min(1, (style - from) / (next.min - from))) : 1;
  return { rank, index, next, progress };
}
