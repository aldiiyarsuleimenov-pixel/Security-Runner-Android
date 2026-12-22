import { PLAYER_FRAME_META } from "./playerFrameMeta";
import { GUARD_FRAME_META } from "./guardFrameMeta";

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
  if (slamBounce && Math.abs(p.vx) < 25) return "slam_1";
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

// ---------- turret frames and the platform sprite ----------
const turretUrls = (import.meta as unknown as { glob: (p: string, o: object) => Record<string, string> }).glob("../assets/turret/*.png", {
  eager: true, query: "?url", import: "default",
});
const turretFrames = new Map<string, HTMLImageElement>();
for (const [path, url] of Object.entries(turretUrls)) {
  const img = new Image();
  img.src = url;
  turretFrames.set(path.split("/").pop()!.replace(".png", ""), img);
}
/** Turret frames are 135x119 with the barrel pointing down and the pivot (the lens) at (67.5, 40.5). */
export const TURRET_FRAME = { w: 135, h: 119, px: 67.5, py: 40.5 };

export function turretFrame(name: string): HTMLImageElement | null {
  const img = turretFrames.get(name);
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

export function pickTurretFrame(t: { aimOn?: boolean; locked?: boolean; flash?: number }, clock: number): string {
  if ((t.flash ?? 0) > 0) return `turret_fire_${Math.min(4, Math.floor((1 - (t.flash ?? 0) / 0.22) * 5))}`;
  if (t.locked) return `turret_charge_${Math.floor(clock * 14) % 5}`;
  if (t.aimOn) return `turret_aim_${Math.floor(clock * 9) % 5}`;
  return `turret_idle_${Math.floor(clock * 4) % 5}`;
}

const propUrls = (import.meta as unknown as { glob: (p: string, o: object) => Record<string, string> }).glob("../assets/props/*.png", {
  eager: true, query: "?url", import: "default",
});
const propImages = new Map<string, HTMLImageElement>();
for (const [path, url] of Object.entries(propUrls)) {
  const img = new Image();
  img.src = url;
  propImages.set(path.split("/").pop()!.replace(".png", ""), img);
}
/** Platform sprite: `body` is the height of the slab (thrusters hang below it), `cap` the width of each end piece. */
export const PLATFORM_SPRITE = { w: 480, h: 108, body: 80, cap: 59 };
export function platformSprite(): HTMLImageElement | null {
  const img = propImages.get("platform");
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

// ---------- guard animation (walk, aim, shoot, hit and fall) ----------
const guardUrls = (import.meta as unknown as { glob: (p: string, o: object) => Record<string, string> }).glob("../assets/guard/*.png", {
  eager: true, query: "?url", import: "default",
});
const guardImages = new Map<string, HTMLImageElement>();
for (const [path, url] of Object.entries(guardUrls)) {
  const img = new Image();
  img.src = url;
  guardImages.set(path.split("/").pop()!.replace(".png", ""), img);
}

export interface GuardFrame { img: HTMLImageElement; w: number; h: number; ax: number; fy: number }
export function guardFrame(name: string): GuardFrame | null {
  const img = guardImages.get(name);
  const meta = GUARD_FRAME_META[name];
  if (!img || !meta || !img.complete || img.naturalWidth === 0) return null;
  return { img, ...meta };
}

/** Which guard frame to show: death, stagger, shot, aiming, walking or standing guard. */
export function pickGuardFrame(e: { dead?: boolean; deadT?: number; hitT?: number; shootT?: number; mode: string; aimP?: number; walking?: boolean }, clock: number): string {
  if (e.dead) {
    const t = e.deadT ?? 0;
    return `guard_hit_${t < 0.12 ? 4 : t < 0.28 ? 5 : 6}`;
  }
  if ((e.hitT ?? 0) > 0) return `guard_hit_${Math.min(3, Math.floor((1 - (e.hitT ?? 0) / 0.4) * 4))}`;
  if ((e.shootT ?? 0) > 0) return `guard_shoot_${Math.min(6, Math.floor((1 - (e.shootT ?? 0) / 0.55) * 7))}`;
  if (e.mode === "alert" && !e.walking) return `guard_aim_${Math.min(4, Math.floor((e.aimP ?? 1) * 5))}`;
  if (e.walking) return `guard_walk_${Math.floor(clock * 8) % 6}`;
  return "guard_walk_0";
}

// ---------- robot sprites (guard, drone) ----------
const enemyUrls = (import.meta as unknown as { glob: (p: string, o: object) => Record<string, string> }).glob("../assets/enemies/*.png", {
  eager: true, query: "?url", import: "default",
});
const enemyImages = new Map<string, HTMLImageElement>();
for (const [path, url] of Object.entries(enemyUrls)) {
  const img = new Image();
  img.src = url;
  enemyImages.set(path.split("/").pop()!.replace(".png", ""), img);
}
/** Robot sprite by name ("guard", "drone"); both are drawn facing LEFT in the source art. */
export function enemySprite(name: string): HTMLImageElement | null {
  const img = enemyImages.get(name);
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

/** Frame i (0-4) of the animated laser wall (СББ), or null while loading. */
export function sbbFrame(i: number): HTMLImageElement | null {
  const img = propImages.get(`sbb_${i}`);
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

/** Draws the hovering platform sprite over a platform rectangle: the end caps keep their shape, the middle stretches. */
export function drawPlatformSprite(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number): void {
  const S = PLATFORM_SPRITE;
  const s = Math.min(h / S.body, w / S.w);
  const dw = S.w * s;
  const dh = S.h * s;
  ctx.imageSmoothingEnabled = false;
  if (w <= dw + 1) {
    ctx.drawImage(img, x + (w - dw) / 2, y, dw, dh);
    return;
  }
  const cap = S.cap * s;
  ctx.drawImage(img, 0, 0, S.cap, S.h, x, y, cap, dh);
  ctx.drawImage(img, S.cap, 0, S.w - 2 * S.cap, S.h, x + cap, y, w - 2 * cap, dh);
  ctx.drawImage(img, S.w - S.cap, 0, S.cap, S.h, x + w - cap, y, cap, dh);
}
