import type { GamePlatform, GameRect } from "./GameEngine";
import bundledRaw from "./bundledStory.json";

export interface LevelPickup {
  id: string;
  x: number;
  y: number;
  size: number;
  group?: string;
  color?: string;
}

export interface LevelText {
  id: string;
  x: number;
  y: number;
  text: string;
  size: number;
  color: string;
  group?: string;
}

/** A zone that shows a banner when the player enters it: a location title or a hint box. */
export interface LevelNotice {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: "location" | "hint";
  title: string;
  text: string;
  once: boolean;
  /** How many seconds the banner stays on screen (default 5.2 for a location, 9 for a hint). */
  duration?: number;
}

/** Counts kills, seconds or shards; when the target is reached it fires the linked trigger once. */
export interface LevelCounter {
  id: string;
  x: number;
  y: number;
  kind: "kills" | "time" | "shards";
  /** Kills or shards needed, or seconds since the run started. */
  count: number;
  /** Id of the trigger to activate. */
  linked: string;
  /**
   * Time counters only: size of the zone centred on (x, y). The countdown starts when the player enters it.
   * Counters without a zone (older levels) count from the start of the run instead.
   */
  zw?: number;
  zh?: number;
}

/** A button or lever the player operates with the interact key; it fires linked triggers. */
export interface LevelInteractable {
  id: string;
  x: number;
  y: number;
  kind: "button" | "lever";
  /** Trigger fired by a button press, or by switching a lever on. */
  linked: string;
  /** Levers only: trigger fired when the lever is switched back off. */
  linkedOff?: string;
  /** Buttons only: can be pressed a single time. */
  once: boolean;
}

/** Robots: a patrol walks a stretch and shoots, a guard watches a spot and tases, a drone appears when the player enters its room. */
export interface LevelEnemy {
  id: string;
  kind: "patrol" | "guard" | "drone";
  /** Top-left corner of the robot (a drone: the centre of its spawn point). */
  x: number;
  y: number;
  /** Patrol: how far (px) it walks each way. Guard: view distance. Drone: half-width of the room. */
  range: number;
  facing: 1 | -1;
  /** Drone only: half-height of the room. */
  roomH?: number;
}

export const ENEMY_SIZE = { patrol: { w: 30, h: 48 }, guard: { w: 34, h: 54 }, drone: { w: 30, h: 20 } } as const;
export const ENEMY_HP = { patrol: 6, guard: 8, drone: 3 } as const;

export const INTERACTABLE_SIZE = { button: { w: 28, h: 20 }, lever: { w: 24, h: 40 } } as const;

export type TriggerAction = "move" | "rotate" | "hide" | "show" | "color" | "drop" | "tip" | "music";

/** An invisible zone: when the player enters it, the action is applied to every object whose group equals `target`. */
export interface LevelTrigger {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  action: TriggerAction;
  target: string;
  once: boolean;
  /** move: offset in world units. */
  dx: number;
  dy: number;
  /** rotate: +90 clockwise, -90 counter-clockwise. */
  angle: 90 | -90;
  /** color: CSS color to apply. */
  color: string;
  /** Seconds the animation takes (move, rotate, fade in / out, colour change). 0 means instantly. No upper limit. */
  duration: number;
  /** Music trigger: what to do, which track (file name in assets/music) and how loud (0-100). */
  musicOp?: "play" | "stop" | "volume";
  track?: string;
  volume?: number;
  /** Seconds to wait after the player enters the zone before the action starts. */
  delay?: number;
  /** "smooth" eases in and out, "linear" moves at a constant speed. */
  ease?: "smooth" | "linear";
}

export interface LevelData {
  id: string;
  name: string;
  worldWidth: number;
  /** Extra height above the first screen, in px: the level is taller than one screen when this is above 0. */
  extraHeight?: number;
  /** Player start: x is the left edge, y is the floor line the player stands on. */
  start: { x: number; y: number };
  /** Optional checkpoint: x is the trigger/spawn position, y the floor line. */
  checkpoint?: { x: number; y: number };
  exit: GameRect;
  /** ground/platform are one-way landings; block/half are fully solid. */
  platforms: GamePlatform[];
  spikes: GameRect[];
  pickups: LevelPickup[];
  texts?: LevelText[];
  triggers?: LevelTrigger[];
  notices?: LevelNotice[];
  counters?: LevelCounter[];
  interactables?: LevelInteractable[];
  enemies?: LevelEnemy[];
  /** Embedded images (data URLs), referenced by id from `bg` and from platform `skin`. */
  images?: Record<string, string>;
  /** Image id used as the level background. */
  bg?: string;
}

/** Fill in fields that older saved levels do not have. */
export function normalizeLevel(l: LevelData): LevelData {
  return { ...l, texts: l.texts ?? [], triggers: l.triggers ?? [], notices: l.notices ?? [], counters: l.counters ?? [], interactables: l.interactables ?? [], enemies: l.enemies ?? [], images: l.images ?? {} };
}

/** Drop embedded images nothing refers to, so saved levels stay small. */
export function pruneImages(l: LevelData): LevelData {
  const used = new Set<string>();
  if (l.bg) used.add(l.bg);
  for (const p of l.platforms) if (p.skin) used.add(p.skin);
  const images: Record<string, string> = {};
  for (const [id, url] of Object.entries(l.images ?? {})) if (used.has(id)) images[id] = url;
  return { ...l, images };
}

export const GRID = 24;
export const FLOOR_Y = 458;
export const EXIT_WIDTH = 52;
export const EXIT_HEIGHT = 98;

const p = (id: string, x: number, y: number, width: number, height: number, kind: GamePlatform["kind"]): GamePlatform => ({
  id, x, y, width, height, kind,
});
const spike = (id: string, x: number, width: number): GameRect => ({
  id, x, y: FLOOR_Y - 25, width, height: 25,
});

export const LEVEL_1: LevelData = {
  id: "story-1",
  name: "Прорыв вперёд",
  worldWidth: 3240,
  start: { x: 160, y: FLOOR_Y },
  checkpoint: { x: 1450, y: FLOOR_Y },
  exit: { id: "exit", x: 3132, y: FLOOR_Y - EXIT_HEIGHT, width: EXIT_WIDTH, height: EXIT_HEIGHT },
  platforms: [
    p("start", -1000, FLOOR_Y, 1570, 100, "ground"),
    p("step-a", 615, 416, 118, 24, "platform"),
    p("step-b", 778, 374, 150, 26, "platform"),
    p("lower-run", 970, FLOOR_Y, 385, 100, "ground"),
    p("upper-run", 1060, 356, 170, 24, "platform"),
    p("high-run", 1280, 316, 118, 24, "platform"),
    p("checkpoint-floor", 1410, FLOOR_Y, 440, 100, "ground"),
    p("checkpoint-step", 1508, 384, 156, 24, "platform"),
    p("sky-step", 1738, 346, 142, 24, "platform"),
    p("mid-run", 1905, FLOOR_Y, 360, 100, "ground"),
    p("mid-platform", 1972, 386, 168, 24, "platform"),
    p("upper-platform", 2182, 334, 136, 24, "platform"),
    p("last-run", 2320, FLOOR_Y, 920, 100, "ground"),
    p("last-step", 2465, 388, 176, 24, "platform"),
    p("finish-step", 2710, 348, 150, 24, "platform"),
  ],
  spikes: [
    spike("spike-a", 418, 66),
    spike("spike-b", 1090, 76),
    spike("spike-c", 1798, 66),
    spike("spike-d", 2020, 74),
    spike("spike-e", 2542, 68),
    spike("spike-f", 2940, 86),
  ],
  pickups: [
    { id: "cell-a", x: 835, y: 334, size: 18 },
    { id: "cell-b", x: 1340, y: 274, size: 18 },
    { id: "cell-c", x: 1795, y: 304, size: 18 },
    { id: "cell-d", x: 2778, y: 306, size: 18 },
  ],
};

/** Story levels shipped with the game, in default order. */
export const STORY_LEVELS: LevelData[] = [normalizeLevel(LEVEL_1)];

/** Levels the developer published and bundled into the build (paste exported JSON here). */
/**
 * Reads game/bundledStory.json. Normally it holds {"levels": [...], "order": [...]} from «Экспорт сюжета».
 * If a single level (the editor's «JSON» button) was pasted by mistake, it is bundled and appended to the story.
 */
function readBundled(raw: unknown): { levels: LevelData[]; order: string[] } {
  const r = raw as { levels?: LevelData[]; order?: string[]; platforms?: unknown; id?: string };
  if (Array.isArray(r.levels)) return { levels: r.levels, order: Array.isArray(r.order) ? r.order : [] };
  if (Array.isArray(r.platforms) && typeof r.id === "string") return { levels: [r as unknown as LevelData], order: [LEVEL_1.id, r.id] };
  return { levels: [], order: [] };
}
export const BUNDLED_STORY = readBundled(bundledRaw);
export const BUNDLED_PUBLISHED: LevelData[] = BUNDLED_STORY.levels;

export function blankLevel(): LevelData {
  const id = `custom-${Date.now().toString(36)}`;
  return {
    id,
    name: "Новый уровень",
    worldWidth: 2400,
    extraHeight: 0,
    start: { x: 96, y: FLOOR_Y },
    exit: { id: "exit", x: 2400 - 144, y: FLOOR_Y - EXIT_HEIGHT, width: EXIT_WIDTH, height: EXIT_HEIGHT },
    platforms: [p("g0", -1000, FLOOR_Y, 1000 + 2400, 100, "ground")],
    spikes: [],
    pickups: [],
    texts: [],
    triggers: [],
    notices: [],
    counters: [],
    interactables: [],
    enemies: [],
    images: {},
  };
}
