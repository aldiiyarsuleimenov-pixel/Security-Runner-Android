import { PLAYER_FRAME_META } from "./playerFrameMeta";

// Vite turns every file in assets/player into a URL that works with any base path (web, Android, desktop).
const urls = (import.meta as unknown as { glob: (p: string, o: object) => Record<string, string> }).glob("../assets/player/*.png", {
  eager: true,
  query: "?url",
  import: "default",
});

const frames = new Map<string, HTMLImageElement>();
for (const [path, url] of Object.entries(urls)) {
  const name = path.split("/").pop()!.replace(".png", "");
  const img = new Image();
  img.src = url;
  frames.set(name, img);
}

export interface PlayerFrame { img: HTMLImageElement; w: number; h: number; ax: number; fy: number }

/** A decoded player frame by name (e.g. "run_3"), or null while loading / if missing. */
export function playerFrame(name: string): PlayerFrame | null {
  const img = frames.get(name);
  const meta = PLAYER_FRAME_META[name];
  if (!img || !meta || !img.complete || img.naturalWidth === 0) return null;
  return { img, ...meta };
}

/** Chooses the sprite for the player's current action. */
export function pickPlayerFrame(p: {
  grounded: boolean; vx: number; vy: number; sliding: boolean; dashing: boolean; slamming: boolean;
}, clock: number, techKind: string, techFlash: number, slamBounce: boolean): string {
  if (p.slamming) return "slam_0";
  // Technique poses: the take-off burst first, then the rising poses with their blue trails.
  if (techFlash > 0 && techKind === "ground") {
    if (techFlash > 0.9) return "groundjump_1";
    if (p.vy < 200) return p.vy < -380 ? "groundjump_3" : "groundjump_2";
  }
  if (techFlash > 0 && techKind === "slide") {
    if (p.grounded || techFlash > 0.88) return "slidejump_0";
    return p.vy < -120 ? "slidejump_1" : "slidejump_2";
  }
  if (p.dashing) return clock % 0.12 < 0.06 ? "dash_1" : "dash_2";
  // Crouched on the shockwave: this is the moment a Ground Jump can be started.
  if (slamBounce) return "slam_1";
  if (p.sliding) return clock % 0.5 < 0.14 ? "slide_1" : "slide_2";
  if (!p.grounded) {
    if (p.vy < -260) return "jump_1";
    if (p.vy < 140) return "jump_2";
    return "jump_3";
  }
  if (Math.abs(p.vx) < 25) return "run_3";
  const fps = 7 + Math.min(8, Math.abs(p.vx) / 60);
  return `run_${Math.floor(clock * fps) % 8}`;
}
