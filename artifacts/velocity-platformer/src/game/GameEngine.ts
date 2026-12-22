import { ENEMY_HP, ENEMY_SIZE, INTERACTABLE_SIZE, type LevelData, type LevelEnemy, type LevelInteractable, type LevelNotice, type LevelText, type LevelTrigger } from "./levels";

export interface EnemyState {
  id: string;
  kind: "patrol" | "guard" | "drone";
  x: number; y: number; w: number; h: number;
  homeX: number; homeY: number; range: number; roomH: number;
  facing: 1 | -1;
  hp: number; maxHp: number;
  dead: boolean; spawned: boolean;
  mode: "idle" | "patrol" | "alert";
  alertT: number; cd: number; reaction: number; pause: number; flash: number;
  side: number; sideT: number; bob: number;
  /** Animation state: walking, stagger after a hit, shot in progress, delayed shot, death timer, aim-raise progress (0..1). */
  walking: boolean; hitT: number; shootT: number; pendingShot: number; deadT: number; aimP: number; homeFacing: 1 | -1;
  /** Called in by a guard's alarm (not part of the level data). */
  squad?: boolean;
  called?: boolean;
}
export interface Projectile { id: number; kind: "bullet" | "taser" | "emp"; x: number; y: number; vx: number; vy: number; life: number }
export interface Blast { x: number; y: number; age: number }

export interface MusicEvent { op: "play" | "stop" | "volume"; track: string; volume: number; fade: number }

export interface InteractableState extends LevelInteractable { on: boolean; flash: number }

export interface GameInput {
  move: number;
  jump: boolean;
  slide: boolean;
  dash: boolean;
  groundSlam: boolean;
  /** Interact key: presses buttons and levers, opens and closes doors. */
  interact?: boolean;
}

export interface MoveAnim { fx: number; fy: number; tx: number; ty: number; t: number; dur: number; lin?: boolean }
export interface SpinAnim { from: number; t: number; dur: number; lin?: boolean }
export interface FadeAnim { from: number; to: number; t: number; dur: number; lin?: boolean; hideEnd?: boolean }

/** Runtime state that triggers can change on any level object. */
export interface Dynamic {
  group?: string;
  color?: string;
  hidden?: boolean;
  mv?: MoveAnim;
  /** Visual rotation in degrees that eases back to 0 after a rotate trigger. */
  spin?: number;
  spinAnim?: SpinAnim;
  /** Very fragile floor: seconds since the player stepped on it. */
  crumbleT?: number;
  /** Turret state (see updateTurrets). */
  hp?: number;
  tcd?: number;
  aim?: number;
  aimOn?: boolean;
  /** Turrets: aim is frozen for the shot. Doors: only a trigger can open them (the interact key does nothing). */
  locked?: boolean;
  beam?: number;
  beepT?: number;
  pulse?: number;
  flash?: number;
  hitFlash?: number;
  /** Falling props: current downward speed. */
  falling?: { vy: number };
  /** Crates start hanging from a chain until they are dropped. */
  hung?: boolean;
  /** Pivot of the rotate animation when a prop tips over (world coordinates). */
  spinPivot?: { x: number; y: number };
  /** Opacity 0..1 while a trigger fades the object in or out. */
  alpha?: number;
  fade?: FadeAnim;
  /** Smooth colour change: previous colour, progress 0..1 and duration. */
  colorFrom?: string;
  colorK?: number;
  colorDur?: number;
  colorLin?: boolean;
}

export interface GameRect extends Dynamic {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Spikes only: direction the teeth point (0 up, 1 right, 2 down, 3 left). */
  dir?: 0 | 1 | 2 | 3;
  /** Platforms only: id of an image in the level's `images`. */
  skin?: string;
}

export interface GamePlatform extends GameRect {
  kind: "ground" | "platform" | "block" | "half" | "sbb" | "fragile" | "crumble" | "turret" | "door" | "crate" | "pipe" | "crane";
}

export interface GamePickup extends Dynamic {
  id: string;
  x: number;
  y: number;
  size: number;
  collected: boolean;
}

export type GameText = LevelText & Dynamic;

export interface StylePopup { id: number; x: number; y: number; text: string; label: string; amount: number; age: number }

interface WorldCapture {
  platforms: GamePlatform[];
  spikes: GameRect[];
  pickups: GamePickup[];
  texts: GameText[];
  fired: string[];
  inter?: Record<string, { on: boolean; used: boolean }>;
  enemies?: EnemyState[];
  kills?: number;
  counters?: string[];
  timers?: Record<string, number>;
}

export interface TrailGhost { x: number; y: number; width: number; height: number; age: number }

export interface GameEffect {
  id: number;
  x: number;
  y: number;
  kind: "dash" | "slam" | "ground-jump" | "checkpoint" | "pickup" | "death" | "damage" | "tech" | "break";
  age: number;
  duration: number;
}

export interface GamePlayer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  grounded: boolean;
  facing: -1 | 1;
  sliding: boolean;
  dashing: boolean;
  slamming: boolean;
}

export interface GameSnapshot {
  player: GamePlayer;
  cameraX: number;
  /** Vertical camera offset (0 on normal levels, negative on levels taller than one screen). */
  cameraY: number;
  viewportWidth: number;
  viewportHeight: number;
  worldWidth: number;
  worldHeight: number;
  platforms: GamePlatform[];
  spikes: GameRect[];
  pickups: GamePickup[];
  texts: GameText[];
  bg?: string;
  images: Record<string, string>;
  /** 1 right after a successful technique (Ground Jump / Slide Jump), fading to 0. */
  techFlash: number;
  techKind: "ground" | "slide" | "";
  /** What the interact key would do right now ("НАЖАТЬ", "ОТКРЫТЬ"…), or null. */
  interactHint: string | null;
  interactables: InteractableState[];
  enemies: EnemyState[];
  projectiles: Projectile[];
  blasts: Blast[];
  /** Seconds of stun left (taser / EMP): the player cannot act. */
  stunned: number;
  /** True right after a ground slam lands: the short window in which a jump becomes a Ground Jump. */
  slamBounce: boolean;
  /** Speedrun timer in seconds; starts on the first input and stops at the exit. */
  time: number;
  timerRunning: boolean;
  style: number;
  styleActive: boolean;
  popups: StylePopup[];
  trail: TrailGhost[];
  exit: GameRect;
  effects: GameEffect[];
  health: number;
  maxHealth: number;
  dashEnergy: number;
  maxDashEnergy: number;
  controlsLocked: boolean;
  score: number;
  deaths: number;
  complete: boolean;
  checkpointX: number;
}

const VIEW_WIDTH = 960;
/** The camera is zoomed in: the player sees 1/CAMERA_ZOOM of the old view in each direction. */
export const CAMERA_ZOOM = 1.3;
const VISIBLE_HEIGHT = 540 / CAMERA_ZOOM;
const VIEW_HEIGHT = 540;
const PLAYER_WIDTH = 32;
const PLAYER_HEIGHT = 48;
const SLIDE_HEIGHT = 27;
const GRAVITY = 1900;
const MAX_HEALTH = 100;
const MAX_DASH_ENERGY = 100;
const GRID_CELL = 24;
const DASH_CHARGES = 2; // two dashes in a row, then a cooldown
const DASH_REFILL = 1; // seconds after the last dash until both charges are back
const DASH_GAP = 0.1; // pause between the two dashes
const MAX_SLIDE_DURATION = 5;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const TURRET_RANGE = 620;
const TURRET_PERIOD = 3;
const TURRET_LOCK = 0.3;
const TURRET_HP = 6;
const DASH_DAMAGE = 2; // 3 dashes destroy a turret
const SLAM_DAMAGE = 3; // 2 ground slams destroy a turret
const FRAGILE_IMPACT = 380; // landing faster than this (a jump onto it) breaks a fragile floor
const CRUMBLE_DELAY = 1;

const ez = (k: number, lin?: boolean) => (lin ? Math.max(0, Math.min(1, k)) : ease(k));

const ease = (k: number) => {
  const c = Math.max(0, Math.min(1, k));
  return c * c * (3 - 2 * c);
};

const overlaps = (
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

export class GameEngine {
  private level: LevelData;
  private platforms: GamePlatform[] = [];
  private spikes: GameRect[] = [];
  private texts: GameText[] = [];
  private triggers: LevelTrigger[] = [];
  private noticeInside = new Set<string>();
  private kills = 0;
  private prevInteract = false;
  private inter = new Map<string, { on: boolean; used: boolean; flash: number }>();
  private hint: string | null = null;
  private enemies: EnemyState[] = [];
  private projectiles: Projectile[] = [];
  private blasts: Blast[] = [];
  private stunTimer = 0;
  private projId = 0;
  private musicEvents: MusicEvent[] = [];
  private counterFired = new Set<string>();
  /** Time counters with a zone: seconds since the player entered it (absent = not started). */
  private counterTimers = new Map<string, number>();
  private noticeShown = new Set<string>();
  private noticeQueue: LevelNotice[] = [];
  private fired = new Set<string>();
  private inside = new Set<string>();
  private checkpointWorld: WorldCapture | null = null;
  private techTimer = 0;
  private techDuration = 0.5;
  private techKind: "ground" | "slide" | "" = "";
  private trail: TrailGhost[] = [];
  private trailTimer = 0;
  private sounds: string[] = [];
  private pending: Array<{ t: number; trig: LevelTrigger }> = [];
  private runTime = 0;
  private lastDt = 0;
  private runStarted = false;
  private styleActive = false;
  private style = 0;
  private popups: StylePopup[] = [];
  private popupId = 0;
  private visitedBins = new Set<number>();
  private styleAtCheckpoint = 0;
  private events: string[] = [];
  private standingId: string | null = null;
  private pendingTech: { kind: "ground" | "slide"; platformId: string | null; bottom: number; left: boolean; over: boolean; pickup: boolean } | null = null;
  private dashHits = new Set<string>();
  private lastLand: { p: GamePlatform; vy: number } | null = null;
  private x = 0;
  private y = 0;
  private vx = 0;
  private vy = 0;
  private width = PLAYER_WIDTH;
  private height = PLAYER_HEIGHT;
  private grounded = true;
  private facing: -1 | 1 = 1;
  private sliding = false;
  private dashing = false;
  private slamming = false;
  private dashTimer = 0;
  private dashCooldown = 0;
  private slideTimer = 0;
  private coyoteTimer = 0.1;
  private previousJump = false;
  private previousDash = false;
  private previousSlide = false;
  private previousGroundSlam = false;
  private slideJumpTimer = 0;
  /** After a ground slam lands the player stays "charged" while touching the ground: the next jump is a Ground Jump. */
  private slamCharged = false;
  private checkpointX = 0;
  private cameraX = 0;
  private cameraY = 0;
  private viewportWidth = VIEW_WIDTH / CAMERA_ZOOM;
  private score = 0;
  private deaths = 0;
  private complete = false;
  private health = MAX_HEALTH;
  private dashEnergy = MAX_DASH_ENERGY;
  private dashCharges = DASH_CHARGES;
  private dashRefill = 0;
  private hitInvulnerability = 0;
  private controlsLocked = false;
  private effectId = 0;
  private effects: GameEffect[] = [];
  private pickups: GamePickup[] = [];

  constructor(level: LevelData) {
    this.level = level;
    this.restart();
  }

  loadLevel(level: LevelData): void {
    this.level = level;
    this.restart();
  }

  /** Style points only count on levels the player has already cleared once. */
  setStyleActive(on: boolean): void {
    this.styleActive = on;
  }

  setViewportAspectRatio(aspectRatio: number): void {
    if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) return;
    this.viewportWidth = clamp((VIEW_HEIGHT / CAMERA_ZOOM) * aspectRatio, 250, 2000);
    if (this.x === this.level.start.x && this.score === 0 && this.deaths === 0) {
      this.cameraX = this.cameraTargetX();
      this.cameraY = this.cameraTargetY();
    } else {
      this.cameraX = clamp(this.cameraX, this.cameraMinX(), this.level.worldWidth - this.viewportWidth);
    }
  }

  step(input: GameInput, dtSeconds: number): void {
    if (this.complete) return;
    const dt = clamp(dtSeconds, 0, 1 / 30);
    if (dt === 0) return;
    this.lastDt = dt;
    if (this.stunTimer > 0) {
      // Stunned (taser / EMP): no control for a few seconds.
      this.stunTimer = Math.max(0, this.stunTimer - dt);
      input = { move: 0, jump: false, dash: false, slide: false, groundSlam: false, interact: false };
      this.dashing = false;
      this.dashTimer = 0;
    }
    if (!this.runStarted && (input.move !== 0 || input.jump || input.dash || input.slide || input.groundSlam)) this.runStarted = true;
    if (this.runStarted) this.runTime += dt;
    this.popups = this.popups.map((p) => ({ ...p, age: p.age + dt })).filter((p) => p.age < 6);

    this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    this.hitInvulnerability = Math.max(0, this.hitInvulnerability - dt);
    this.slideJumpTimer = Math.max(0, this.slideJumpTimer - dt);
    // The charge lasts exactly as long as the player keeps touching the ground (no timer).
    if (this.slamCharged && !this.grounded && this.coyoteTimer <= 0 && !this.slamming) this.slamCharged = false;
    this.techTimer = Math.max(0, this.techTimer - dt);
    this.updateWorld(dt);
    this.updateTrail(dt);
    if (this.dashCharges < DASH_CHARGES) {
      this.dashRefill = Math.max(0, this.dashRefill - dt);
      if (this.dashRefill === 0) this.dashCharges = DASH_CHARGES;
    }
    // HUD bar: full charges plus the progress of the refill.
    this.dashEnergy =
      ((this.dashCharges + (this.dashCharges < DASH_CHARGES ? (1 - this.dashRefill / DASH_REFILL) * (DASH_CHARGES - this.dashCharges) : 0)) /
        DASH_CHARGES) * MAX_DASH_ENERGY;
    this.coyoteTimer = this.grounded
      ? 0.11
      : Math.max(0, this.coyoteTimer - dt);
    this.effects = this.effects
      .map((effect) => ({ ...effect, age: effect.age + dt }))
      .filter((effect) => effect.age < effect.duration);

    const requestedMove = clamp(input.move, -1, 1);
    const jumpPressed = input.jump && !this.previousJump;
    const dashPressed = input.dash && !this.previousDash;
    const slidePressed = input.slide && !this.previousSlide;
    const slamPressed = input.groundSlam && !this.previousGroundSlam;
    this.previousJump = input.jump;
    this.previousDash = input.dash;
    this.previousSlide = input.slide;
    this.previousGroundSlam = input.groundSlam;

    if (!input.slide && this.sliding) this.setSliding(false);
    if (this.sliding && !this.grounded && !this.dashing) this.setSliding(false);
    if (this.sliding) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
      if (this.slideTimer === 0) this.setSliding(false);
    }

    if (this.controlsLocked) {
      if (dashPressed && this.dashCharges > 0 && !this.dashing) {
        const direction = requestedMove === 0 ? this.facing : requestedMove < 0 ? -1 : 1;
        this.activateDash(direction);
      }
    } else {
      const move = requestedMove;
      if (move !== 0) this.facing = move < 0 ? -1 : 1;

      if (slidePressed && this.grounded && !this.dashing && !this.sliding) {
        this.setSliding(true);
      }

      // Right after a slam the player bounces; pressing jump during that short window is a Ground Jump.
      const slamWindow = this.slamCharged && !this.slamming && (this.grounded || this.coyoteTimer > 0);
      if (jumpPressed && (this.grounded || this.coyoteTimer > 0)) {
        const jumpingOutOfSlide = this.sliding;
        const boostedAfterSlam = slamWindow;
        if (this.sliding) this.setSliding(false);
        this.grounded = false;
        this.coyoteTimer = 0;
        // A Ground Jump rises roughly twice as high as a normal jump so it reads at a glance.
        this.vy = boostedAfterSlam ? -960 : -690;
        if (jumpingOutOfSlide) {
          // Preserve the slide's horizontal momentum through the jump.
          this.slideJumpTimer = 0.34;
          this.vx = clamp(this.vx, -520, 520);
          if (!boostedAfterSlam) this.startTech("slide");
        }
        if (boostedAfterSlam) {
          this.slamCharged = false;
          this.startTech("ground");
        }
        this.slamming = false;
      }

      if (
        dashPressed &&
        this.dashCooldown === 0 &&
        this.dashCharges > 0 &&
        !this.dashing
      ) {
        const direction = move === 0 ? this.facing : move < 0 ? -1 : 1;
        this.activateDash(direction);
      }

      if (
        slamPressed &&
        !this.grounded &&
        !this.dashing &&
        !this.slamming
      ) {
        if (this.sliding) this.setSliding(false);
        this.slamming = true;
        this.controlsLocked = true;
        this.dashCharges = Math.max(this.dashCharges, 1);
        this.dashCooldown = 0;
        this.vy = 1180;
        this.vx = 0;
      }
    }

    if (this.dashing) {
      this.dashTimer -= dt;
      if (this.dashTimer <= 0) {
        this.dashing = false;
        this.vx = this.facing * Math.max(Math.abs(this.vx) * 0.42, 300);
      }
    } else {
      const move = this.controlsLocked ? 0 : requestedMove;
      const acceleration = this.grounded ? 2050 : 1280;
      const maxSpeed = this.sliding || this.slideJumpTimer > 0 ? 520 : 385;
      if (move !== 0) {
        this.vx += move * acceleration * dt;
      } else if (this.grounded) {
        this.vx = this.approachZero(this.vx, (this.sliding ? 280 : 2200) * dt);
      } else {
        this.vx = this.approachZero(this.vx, 165 * dt);
      }
      this.vx = clamp(this.vx, -maxSpeed, maxSpeed);
      this.vy += GRAVITY * dt;
    }

    const previousBottom = this.y + this.height;
    const previousX = this.x;
    const previousY = this.y;
    this.x = clamp(this.x + this.vx * dt, 0, this.level.worldWidth - this.width);
    this.resolveSolidsX(previousX);
    this.y += this.vy * dt;

    const landed = this.resolveLanding(previousBottom);
    if (landed) this.onLanded();
    this.resolveSolidsY(previousY);
    if (landed && this.slamming) {
      this.hitEnemiesBelow();
      this.slamming = false;
      this.controlsLocked = false;
      this.vy = 0;
      // Touching the ground after a slam charges the next jump (a Ground Jump), with no time limit.
      this.slamCharged = true;
      this.addEffect("slam", this.x + this.width / 2, this.y + this.height, 0.58);
    }

    if (this.y > VIEW_HEIGHT + 130) {
      this.health = 0;
      this.respawn();
      return;
    }

    const hitSpike =
      this.hitInvulnerability === 0 &&
      this.spikes.some((spike) => {
        if (spike.hidden) return false;
        const d = spike.dir ?? 0;
        const hx = d === 1 ? 0 : d === 3 ? 5 : 4;
        const hy = d === 0 ? 5 : d === 2 ? 0 : 4;
        const hw = spike.width - (d === 1 || d === 3 ? 5 : 8);
        const hh = spike.height - (d === 0 || d === 2 ? 5 : 8);
        return overlaps(this.x + 4, this.y + 3, this.width - 8, this.height - 5, spike.x + hx, spike.y + hy, hw, hh);
      });
    if (hitSpike) {
      if (this.slamming || this.slideJumpTimer > 0 || this.pendingTech?.kind === "slide") this.events.push("spike-tech");
      if (this.styleActive && this.style > 0) this.addStyle(-Math.round(this.style * 0.2), "УРОН");
      this.health = Math.max(0, this.health - 34);
      this.hitInvulnerability = 1.15;
      if (this.sliding) this.setSliding(false);
      this.slamming = false;
      this.controlsLocked = false;
      this.dashing = false;
      this.dashTimer = 0;
      this.vx = -this.facing * 230;
      this.vy = -360;
      this.grounded = false;
      this.addEffect("damage", this.x + this.width / 2, this.y + this.height / 2, 0.42);
      if (this.health === 0) {
        this.respawn();
        return;
      }
    }

    if (this.updateTurrets(dt)) return;
    if (this.updateEnemies(dt)) return;
    this.trackTech();
    // Travelling far earns style: +5 for every new 6-cell stretch of the level reached in this run.
    const bin = Math.floor((this.x + this.width / 2) / (GRID_CELL * 6));
    if (!this.visitedBins.has(bin)) {
      if (this.visitedBins.size > 0) this.addStyle(5, "ДИСТАНЦИЯ");
      this.visitedBins.add(bin);
    }

    for (const pickup of this.pickups) {
      if (
        !pickup.collected &&
        !pickup.hidden &&
        overlaps(
          this.x,
          this.y,
          this.width,
          this.height,
          pickup.x - pickup.size / 2,
          pickup.y - pickup.size / 2,
          pickup.size,
          pickup.size,
        )
      ) {
        pickup.collected = true;
        if (this.pendingTech) this.pendingTech.pickup = true;
        this.score += 1;
        this.addEffect("pickup", pickup.x, pickup.y, 0.48);
      }
    }

    const checkpoint = this.level.checkpoint;
    if (checkpoint && this.checkpointX === 0 && this.x > checkpoint.x - 30) {
      this.checkpointX = checkpoint.x;
      this.checkpointWorld = this.captureWorld();
      this.styleAtCheckpoint = this.style;
      this.addEffect("checkpoint", checkpoint.x, checkpoint.y - 68, 0.8);
    }

    this.updateInteraction(!!input.interact && !this.prevInteract);
    this.prevInteract = !!input.interact;
    this.updateTriggers();
    this.updateCounters();
    this.updateNotices();

    if (
      overlaps(
        this.x,
        this.y,
        this.width,
        this.height,
        this.level.exit.x,
        this.level.exit.y,
        this.level.exit.width,
        this.level.exit.height,
      )
    ) {
      this.complete = true;
    }

    const desiredCameraX = this.cameraTargetX();
    this.cameraX += (desiredCameraX - this.cameraX) * Math.min(1, dt * 12);
    this.cameraY += (this.cameraTargetY() - this.cameraY) * Math.min(1, dt * 8);
  }

  getSnapshot(): GameSnapshot {
    return {
      player: {
        x: this.x,
        y: this.y,
        vx: this.vx,
        vy: this.vy,
        width: this.width,
        height: this.height,
        grounded: this.grounded,
        facing: this.facing,
        sliding: this.sliding,
        dashing: this.dashing,
        slamming: this.slamming,
      },
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      viewportWidth: this.viewportWidth,
      viewportHeight: VISIBLE_HEIGHT,
      worldWidth: this.level.worldWidth,
      worldHeight: VIEW_HEIGHT + (this.level.extraHeight ?? 0),
      platforms: this.platforms,
      spikes: this.spikes,
      pickups: this.pickups.map((pickup) => ({ ...pickup })),
      texts: this.texts,
      bg: this.level.bg,
      images: this.level.images ?? {},
      enemies: this.enemies.filter((e) => e.spawned && (!e.dead || (e.kind === "guard" && e.deadT < 1.4))),
      projectiles: this.projectiles,
      blasts: this.blasts,
      stunned: this.stunTimer,
      interactHint: this.hint,
      interactables: (this.level.interactables ?? []).map((i) => {
        const s = this.inter.get(i.id);
        return { ...i, on: s?.on ?? false, flash: s?.flash ?? 0 };
      }),
      slamBounce: this.slamCharged && this.grounded && !this.slamming,
      time: this.runTime,
      timerRunning: this.runStarted && !this.complete,
      style: this.style,
      styleActive: this.styleActive,
      popups: this.popups,
      techFlash: this.techDuration > 0 ? this.techTimer / this.techDuration : 0,
      techKind: this.techTimer > 0 ? this.techKind : "",
      trail: this.trail.map((g) => ({ ...g })),
      exit: this.level.exit,
      effects: this.effects.map((effect) => ({ ...effect })),
      health: this.health,
      maxHealth: MAX_HEALTH,
      dashEnergy: this.dashEnergy,
      maxDashEnergy: MAX_DASH_ENERGY,
      controlsLocked: this.controlsLocked,
      score: this.score,
      deaths: this.deaths,
      complete: this.complete,
      checkpointX: this.checkpointX,
    };
  }

  /** On taller levels the camera follows the player up and down; normal levels keep it at 0. */
  private cameraTargetY(): number {
    // The view is shorter than the level now, so the camera follows the player vertically on every level.
    const extra = this.level.extraHeight ?? 0;
    return clamp(this.y + this.height / 2 - VISIBLE_HEIGHT * 0.55, -extra, VIEW_HEIGHT - VISIBLE_HEIGHT);
  }

  private cameraMinX(): number {
    return Math.min(0, this.level.start.x + PLAYER_WIDTH / 2 - this.viewportWidth / 2);
  }

  private cameraTargetX(): number {
    return clamp(
      this.x + this.width / 2 - this.viewportWidth / 2,
      this.cameraMinX(),
      this.level.worldWidth - this.viewportWidth,
    );
  }

  restart(): void {
    this.restoreWorld(null);
    this.noticeShown = new Set();
    this.noticeQueue = [];
    this.kills = 0;
    this.inter = new Map();
    this.counterFired = new Set();
    this.counterTimers = new Map();
    this.runTime = 0;
    this.runStarted = false;
    this.style = 0;
    this.styleAtCheckpoint = 0;
    this.visitedBins = new Set();
    this.popups = [];
    this.pendingTech = null;
    this.standingId = null;
    this.pickups = this.level.pickups.map((pickup) => ({ ...pickup, collected: false }));
    this.checkpointWorld = null;
    this.techTimer = 0;
    this.trail = [];
    this.x = this.level.start.x;
    this.y = this.level.start.y - PLAYER_HEIGHT;
    this.vx = 0;
    this.vy = 0;
    this.width = PLAYER_WIDTH;
    this.height = PLAYER_HEIGHT;
    this.grounded = true;
    this.facing = 1;
    this.sliding = false;
    this.dashing = false;
    this.slamming = false;
    this.controlsLocked = false;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.slideTimer = 0;
    this.health = MAX_HEALTH;
    this.dashEnergy = MAX_DASH_ENERGY;
    this.dashCharges = DASH_CHARGES;
    this.dashRefill = 0;
    this.hitInvulnerability = 0;
    this.coyoteTimer = 0.1;
    this.previousJump = false;
    this.previousDash = false;
    this.previousSlide = false;
    this.previousGroundSlam = false;
    this.slideJumpTimer = 0;
    this.slamCharged = false;
    this.checkpointX = 0;
    this.cameraX = this.cameraTargetX();
    this.cameraY = this.cameraTargetY();
    this.score = 0;
    this.deaths = 0;
    this.complete = false;
    this.effects = [];
  }

  private resolveLanding(previousBottom: number): boolean {
    this.lastLand = null;
    if (this.vy < 0) {
      this.grounded = false;
      return false;
    }

    const currentBottom = this.y + this.height;
    const landing = this.platforms.find(
      (platform) =>
        !platform.hidden &&
        previousBottom <= platform.y + 2 &&
        currentBottom >= platform.y &&
        this.x + this.width > platform.x &&
        this.x < platform.x + platform.width,
    );

    if (!landing) {
      this.grounded = false;
      return false;
    }

    this.lastLand = { p: landing, vy: this.vy };
    this.y = landing.y - this.height;
    this.vy = 0;
    this.grounded = true;
    this.coyoteTimer = 0.11;
    return true;
  }

  private solidList(): GamePlatform[] {
    return this.platforms.filter(
      (p) => !p.hidden && (p.kind === "block" || p.kind === "half" || p.kind === "sbb" || p.kind === "turret" || p.kind === "door" || p.kind === "crate" || p.kind === "pipe"),
    );
  }

  private resolveSolidsX(previousX: number): void {
    for (const s of this.solidList()) {
      if (!overlaps(this.x, this.y, this.width, this.height, s.x, s.y, s.width, s.height)) continue;
      // A dash smashes through green SBB walls and chips turrets.
      if (s.kind === "sbb" && this.dashing) { this.breakPlatform(s); this.addStyle(30, "СББ"); continue; }
      if (s.kind === "turret" && this.dashing && !this.dashHits.has(s.id)) {
        this.dashHits.add(s.id);
        this.damageTurret(s, DASH_DAMAGE, "dash");
        if (s.hidden) continue;
      }
      if (previousX + this.width <= s.x + 0.01) this.x = s.x - this.width;
      else if (previousX >= s.x + s.width - 0.01) this.x = s.x + s.width;
      else continue; // already inside vertically-resolved overlap; Y pass handles it
      this.vx = 0;
      if (this.dashing) this.dashTimer = 0;
    }
  }

  private resolveSolidsY(previousY: number): void {
    for (const s of this.solidList()) {
      if (!overlaps(this.x, this.y, this.width, this.height, s.x, s.y, s.width, s.height)) continue;
      if (this.vy < 0 && previousY >= s.y + s.height - 1) {
        this.y = s.y + s.height;
        this.vy = 0;
      } else if (this.y + this.height / 2 < s.y + s.height / 2) {
        this.y = s.y - this.height;
        this.vy = Math.min(this.vy, 0);
        this.grounded = true;
      } else {
        this.y = s.y + s.height;
        this.vy = Math.max(this.vy, 0);
      }
    }
  }

  private setSliding(sliding: boolean): void {
    if (sliding) {
      if (this.sliding) return;
      this.y += this.height - SLIDE_HEIGHT;
      this.height = SLIDE_HEIGHT;
      this.sliding = true;
      this.slideTimer = MAX_SLIDE_DURATION;
      return;
    }

    if (!this.sliding) {
      this.slideTimer = 0;
      return;
    }
    this.y -= PLAYER_HEIGHT - this.height;
    this.height = PLAYER_HEIGHT;
    this.sliding = false;
    this.slideTimer = 0;
  }

  private respawn(): void {
    this.deaths += 1;
    if (this.styleActive) {
      // Death: style returns to what it was at the last checkpoint, minus half of that.
      const kept = Math.round(this.styleAtCheckpoint * 0.5);
      if (kept !== this.style) this.addStyle(kept - this.style, "СМЕРТЬ");
    }
    const cp = this.level.checkpoint;
    this.x = this.checkpointX && cp ? cp.x : this.level.start.x;
    this.y = (this.checkpointX && cp ? cp.y : this.level.start.y) - PLAYER_HEIGHT;
    this.vx = 0;
    this.vy = 0;
    this.width = PLAYER_WIDTH;
    this.height = PLAYER_HEIGHT;
    this.grounded = true;
    this.sliding = false;
    this.dashing = false;
    this.slamming = false;
    this.controlsLocked = false;
    this.dashTimer = 0;
    this.dashCooldown = 0.45;
    this.slideTimer = 0;
    this.health = MAX_HEALTH;
    this.dashEnergy = MAX_DASH_ENERGY;
    this.dashCharges = DASH_CHARGES;
    this.dashRefill = 0;
    this.hitInvulnerability = 1.15;
    this.coyoteTimer = 0.1;
    this.previousJump = false;
    this.previousDash = false;
    this.previousSlide = false;
    this.previousGroundSlam = false;
    this.slideJumpTimer = 0;
    this.slamCharged = false;
    this.restoreWorld(this.checkpointWorld);
    this.pendingTech = null;
    this.techTimer = 0;
    this.trail = [];
    this.cameraX = this.cameraTargetX();
    this.cameraY = this.cameraTargetY();
    this.addEffect("death", this.x + this.width / 2, this.y + this.height / 2, 0.55);
  }

  private activateDash(direction: -1 | 1): void {
    this.facing = direction;
    this.controlsLocked = false;
    this.dashing = true;
    this.dashHits.clear();
    this.slamming = false;
    this.dashTimer = 0.16;
    this.dashCooldown = 0.16 + DASH_GAP;
    this.dashCharges = Math.max(0, this.dashCharges - 1);
    this.dashRefill = DASH_REFILL;
    this.vx = direction * 900;
    this.vy = 0;
    this.addEffect("dash", this.x + this.width / 2, this.y + this.height / 2, 0.34);
  }

  // ---------- dynamic world: triggers, moving / rotating / hiding objects ----------

  private startTech(kind: "ground" | "slide"): void {
    this.pendingTech = { kind, platformId: this.standingId, bottom: this.y + this.height, left: false, over: false, pickup: false };
    this.techKind = kind;
    this.techDuration = kind === "ground" ? 0.85 : 0.5;
    this.techTimer = this.techDuration;
    this.trailTimer = 0;
    this.sound("tech");
    this.addEffect("tech", this.x + this.width / 2, this.y + this.height, kind === "ground" ? 0.7 : 0.5);
  }

  /** Things that happened since the last call: "spike-tech", "enemy-killed". Used for achievements. */
  drainEvents(): string[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  // ---------- robots: patrol, guard, drone ----------

  private makeEnemy(le: LevelEnemy): EnemyState {
    const s = ENEMY_SIZE[le.kind];
    const hp = ENEMY_HP[le.kind];
    return {
      id: le.id, kind: le.kind,
      x: le.kind === "drone" ? le.x - s.w / 2 : le.x, y: le.kind === "drone" ? le.y - s.h / 2 : le.y, w: s.w, h: s.h,
      homeX: le.kind === "drone" ? le.x : le.x + s.w / 2, homeY: le.y, range: le.range, roomH: le.roomH ?? 150,
      facing: le.facing, hp, maxHp: hp, dead: false, spawned: le.kind !== "drone",
      mode: le.kind === "patrol" ? "patrol" : "idle",
      alertT: 0, cd: 0, reaction: 0, pause: 0, flash: 0, side: 1, sideT: 2, bob: 0,
      walking: false, hitT: 0, shootT: 0, pendingShot: 0, deadT: 0, aimP: 0, homeFacing: le.facing,
    };
  }

  /** Damage from the player's moves. Weapons will use the same entry point later. */
  private damageEnemy(e: EnemyState, amount: number, by: "dash" | "slam" | "sword"): void {
    if (e.dead) return;
    e.hp -= amount;
    e.flash = 0.18;
    e.hitT = 0.4;
    e.shootT = 0;
    e.pendingShot = 0;
    this.sound("hit");
    if (e.mode !== "alert") this.raiseAlarm(e);
    if (e.hp > 0) return;
    e.dead = true;
    e.deadT = 0;
    this.kills += 1;
    this.events.push("enemy-killed");
    this.sound("break");
    this.addEffect("break", e.x + e.w / 2, e.y + e.h / 2, 0.55);
    if (by === "slam") this.addStyle(200, "РОБОТ СЛЭМОМ");
    else if (by === "dash") this.addStyle(100, "РОБОТ РЫВКОМ");
    else this.addStyle(150, "РОБОТ МЕЧОМ");
  }

  private hitEnemiesBelow(): void {
    for (const e of this.enemies) {
      if (e.dead || !e.spawned) continue;
      if (overlaps(this.x - 6, this.y, this.width + 12, this.height + 10, e.x, e.y, e.w, e.h)) this.damageEnemy(e, 3, "slam");
    }
  }

  private seesPlayer(e: EnemyState, maxDist: number, forwardOnly: boolean): boolean {
    const ex = e.x + e.w / 2, ey = e.y + e.h * 0.33;
    const px = this.x + this.width / 2, py = this.y + this.height / 2;
    const dx = px - ex, dy = py - ey, dist = Math.hypot(dx, dy);
    if (dist > maxDist) return false;
    if (forwardOnly && dx * e.facing < -14) return false;
    if (Math.abs(dy) > 150 + Math.abs(dx) * 0.35) return false;
    return this.rayDistance(ex, ey, dx, dy, dist, null) >= dist - 1;
  }

  private raiseAlarm(e: EnemyState): void {
    if (e.mode !== "alert") this.sound("lock");
    e.mode = "alert";
    e.alertT = 6;
    e.reaction = 0.45;
    // The alarm wakes nearby robots too.
    const ex = e.x + e.w / 2, ey = e.y + e.h / 2;
    for (const o of this.enemies) {
      if (o === e || o.dead || !o.spawned || o.kind === "drone") continue;
      if (Math.hypot(o.x + o.w / 2 - ex, o.y + o.h / 2 - ey) < 600 && o.mode !== "alert") { o.mode = "alert"; o.alertT = 6; o.reaction = 0.55; }
    }
  }

  private callSquad(guard: EnemyState): void {
    // A random mix of robots; later chapters will use squads on purpose.
    const count = 2 + (Math.random() < 0.5 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const kind: "patrol" | "drone" = Math.random() < 0.5 ? "patrol" : "drone";
      const side = i % 2 === 0 ? 1 : -1;
      const base: LevelEnemy = {
        id: `squad-${++this.projId}`, kind, range: 120, facing: (side * -1) as 1 | -1,
        x: guard.x + guard.w / 2 + side * (110 + 60 * i), y: kind === "patrol" ? guard.y + guard.h - ENEMY_SIZE.patrol.h : guard.y - 90, roomH: 200,
      };
      const e = this.makeEnemy(base);
      e.squad = true; e.spawned = true; e.mode = "alert"; e.alertT = 6; e.reaction = 0.6; e.cd = 1.2;
      if (kind === "drone") { e.x = base.x - e.w / 2; e.y = base.y; e.range = 600; e.homeX = guard.x; e.homeY = guard.y; e.roomH = 250; }
      this.enemies.push(e);
      this.addEffect("tech", e.x + e.w / 2, e.y + e.h / 2, 0.5);
    }
    this.sound("lock");
  }

  private shoot(e: EnemyState, kind: "bullet" | "taser", speed: number): void {
    const reach = e.kind === "guard" ? 40 : e.w / 2; // the guard's cannon sticks out
    const gx = e.x + e.w / 2 + e.facing * reach, gy = e.y + e.h * 0.36;
    const px = this.x + this.width / 2, py = this.y + this.height / 2;
    const d = Math.hypot(px - gx, py - gy) || 1;
    this.projectiles.push({ id: ++this.projId, kind, x: gx, y: gy, vx: ((px - gx) / d) * speed, vy: ((py - gy) / d) * speed, life: 1.8 });
    this.sound("shot");
  }

  private throwGrenade(e: EnemyState): void {
    const gx = e.x + e.w / 2, gy = e.y + e.h / 2;
    const px = this.x + this.width / 2, py = this.y + this.height / 2;
    const T = 0.85, G = 800;
    this.projectiles.push({ id: ++this.projId, kind: "emp", x: gx, y: gy, vx: (px - gx) / T, vy: (py - gy) / T - 0.5 * G * T, life: 1.6 });
    this.sound("beep");
  }

  private hurtPlayer(amount: number): boolean {
    if (this.hitInvulnerability > 0) return false;
    if (this.styleActive && this.style > 0) this.addStyle(-Math.round(this.style * 0.2), "УРОН");
    this.health = Math.max(0, this.health - amount);
    this.hitInvulnerability = 0.4;
    this.sound("hit");
    this.addEffect("damage", this.x + this.width / 2, this.y + this.height / 2, 0.42);
    if (this.health === 0) { this.respawn(); return true; }
    return false;
  }

  private explode(x: number, y: number): void {
    this.blasts.push({ x, y, age: 0 });
    this.sound("shot");
    const px = this.x + this.width / 2, py = this.y + this.height / 2;
    if (Math.hypot(px - x, py - y) < 78) { this.stunTimer = Math.max(this.stunTimer, 2); this.sound("lock"); }
  }

  /** Runs every robot and every projectile. Returns true when the player died. */
  private updateEnemies(dt: number): boolean {
    if (!this.enemies.length && !this.projectiles.length && !this.blasts.length) return false;
    const px = this.x + this.width / 2, py = this.y + this.height / 2;
    // The player's dash hurts robots it passes through.
    if (this.dashing) {
      for (const e of this.enemies) {
        if (e.dead || !e.spawned || this.dashHits.has(e.id)) continue;
        if (overlaps(this.x, this.y, this.width, this.height, e.x, e.y, e.w, e.h)) { this.dashHits.add(e.id); this.damageEnemy(e, 2, "dash"); }
      }
    }
    for (const e of [...this.enemies]) {
      if (e.dead) { e.deadT += dt; continue; }
      e.flash = Math.max(0, e.flash - dt);
      e.hitT = Math.max(0, e.hitT - dt);
      e.shootT = Math.max(0, e.shootT - dt);
      if (e.pendingShot > 0) {
        e.pendingShot -= dt;
        if (e.pendingShot <= 0) this.shoot(e, "taser", 700);
      }
      e.cd -= dt;
      e.walking = false;
      if (e.kind === "drone") {
        if (!e.spawned) {
          const inRoom = Math.abs(px - e.homeX) < e.range && Math.abs(py - e.homeY) < e.roomH;
          if (!inRoom) continue;
          e.spawned = true; e.mode = "alert"; e.cd = 0.9; e.x = e.homeX - e.w / 2; e.y = e.homeY - e.h / 2;
          this.addEffect("tech", e.homeX, e.homeY, 0.5);
          this.sound("lock");
        }
        e.bob += dt; e.sideT -= dt;
        if (e.sideT <= 0) { e.side = -e.side; e.sideT = 2.4; }
        const tx = Math.max(e.homeX - e.range, Math.min(e.homeX + e.range, px + e.side * 190)) - e.w / 2;
        const ty = Math.max(e.homeY - e.roomH, Math.min(e.homeY + e.roomH, py - 100 + Math.sin(e.bob * 3) * 10)) - e.h / 2;
        e.x += (tx - e.x) * Math.min(1, 3.2 * dt);
        e.y += (ty - e.y) * Math.min(1, 3.2 * dt);
        e.facing = px >= e.x + e.w / 2 ? 1 : -1;
        if (e.cd <= 0 && Math.hypot(px - e.x, py - e.y) < 560) { this.throwGrenade(e); e.cd = 2.2; }
        continue;
      }
      const sees = this.seesPlayer(e, e.kind === "guard" ? e.range : 380, e.mode !== "alert");
      if (e.mode === "alert") {
        e.facing = px >= e.x + e.w / 2 ? 1 : -1;
        if (this.seesPlayer(e, e.kind === "guard" ? e.range * 1.5 : 540, false)) {
          e.alertT = 6;
          e.reaction -= dt;
          e.aimP = Math.max(0, Math.min(1, 1 - e.reaction / 0.45));
          const busy = e.hitT > 0 || e.shootT > 0;
          if (e.kind === "guard" && !busy) {
            // The guard steps toward the player (a short leash) until it is in comfortable range.
            const dxp = px - (e.x + e.w / 2);
            const away = Math.abs(e.x + e.w / 2 - e.homeX);
            if (Math.abs(dxp) > e.range * 0.55 && (away < 90 || Math.sign(dxp) !== Math.sign(e.x + e.w / 2 - e.homeX))) {
              e.x += Math.sign(dxp) * 45 * dt;
              e.walking = true;
            }
          }
          if (e.reaction <= 0 && e.cd <= 0 && !busy) {
            if (e.kind === "guard") { e.shootT = 0.55; e.pendingShot = 0.2; e.cd = 2.5; }
            else { this.shoot(e, "bullet", 480); e.cd = 2; }
          }
        } else {
          e.alertT -= dt;
          if (e.alertT <= 0) e.mode = e.kind === "patrol" ? "patrol" : "idle";
        }
      } else if (e.kind === "guard" && !sees && Math.abs(e.x + e.w / 2 - e.homeX) > 3) {
        // Calm again: walk back to the post and face the original way.
        const dirHome = Math.sign(e.homeX - (e.x + e.w / 2)) as 1 | -1;
        e.facing = dirHome;
        e.x += dirHome * 45 * dt;
        e.walking = true;
        if (Math.abs(e.x + e.w / 2 - e.homeX) <= 3) e.facing = e.homeFacing;
      } else if (sees) {
        this.raiseAlarm(e);
        if (e.kind === "guard" && !e.called) { e.called = true; this.callSquad(e); }
      } else if (e.kind === "patrol") {
        if (e.pause > 0) e.pause -= dt;
        else {
          e.x += e.facing * 60 * dt;
          const cx = e.x + e.w / 2;
          const wall = this.solidList().some((s) => overlaps(e.x + e.facing * 4, e.y, e.w, e.h - 6, s.x, s.y, s.width, s.height));
          if (wall || cx > e.homeX + e.range || cx < e.homeX - e.range) {
            e.facing = (e.facing * -1) as 1 | -1;
            e.x += e.facing * 4;
            e.pause = 0.6;
          }
        }
      }
    }
    // projectiles
    const keep: Projectile[] = [];
    for (const p of this.projectiles) {
      p.life -= dt;
      if (p.kind === "emp") p.vy += 800 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const hitsWall = this.platforms.some((q) => !q.hidden && p.x > q.x && p.x < q.x + q.width && p.y > q.y && p.y < q.y + q.height);
      const hitsPlayer = overlaps(this.x - 2, this.y - 2, this.width + 4, this.height + 4, p.x - 2, p.y - 2, 4, 4);
      if (p.kind === "emp") {
        if (hitsWall || hitsPlayer || p.life <= 0) { this.explode(p.x, p.y); continue; }
      } else if (hitsPlayer) {
        if (p.kind === "bullet") { if (this.hurtPlayer(25)) return true; }
        else { this.stunTimer = 3; this.sound("lock"); this.addEffect("damage", px, py, 0.42); }
        continue;
      } else if (hitsWall || p.life <= 0) continue;
      keep.push(p);
    }
    this.projectiles = keep;
    this.blasts = this.blasts.map((b) => ({ ...b, age: b.age + dt })).filter((b) => b.age < 0.4);
    return false;
  }

  /** Music commands from music triggers since the last call. */
  drainMusic(): MusicEvent[] {
    const out = this.musicEvents;
    this.musicEvents = [];
    return out;
  }

  /** Fires a trigger by id (used by buttons and levers; the trigger's own zone is not needed). */
  private activateTrigger(id: string | undefined): void {
    if (!id) return;
    const trig = (this.level.triggers ?? []).find((t) => t.id === id);
    if (!trig) return;
    if ((trig.delay ?? 0) > 0.01) this.pending.push({ t: trig.delay ?? 0, trig });
    else this.fireTrigger(trig);
  }

  private toggleDoor(d: GamePlatform): void {
    const open = !!d.hidden || !!d.fade?.hideEnd;
    if (open) {
      d.hidden = false;
      d.alpha = 0;
      d.fade = { from: 0, to: 1, t: 0, dur: 0.35 };
    } else {
      d.fade = { from: d.alpha ?? 1, to: 0, t: 0, dur: 0.35, hideEnd: true };
    }
    this.sound("click");
  }

  /** Finds the nearest thing the interact key can operate, publishes its prompt, and uses it on a fresh key press. */
  private updateInteraction(pressed: boolean): void {
    for (const s of this.inter.values()) s.flash = Math.max(0, s.flash - this.lastDt);
    const rx = this.x - 22, ry = this.y - 8, rw = this.width + 44, rh = this.height + 16;
    const cx = this.x + this.width / 2, cy = this.y + this.height / 2;
    const found: Array<{ dist: number; label: string; act: () => void }> = [];
    const consider = (x: number, y: number, w: number, h: number, label: string, act: () => void) => {
      if (overlaps(rx, ry, rw, rh, x, y, w, h)) found.push({ dist: Math.hypot(x + w / 2 - cx, y + h / 2 - cy), label, act });
    };
    for (const i of this.level.interactables ?? []) {
      const size = INTERACTABLE_SIZE[i.kind];
      const st = this.inter.get(i.id) ?? { on: false, used: false, flash: 0 };
      if (i.kind === "button") {
        if (i.once && st.used) continue;
        consider(i.x, i.y, size.w, size.h, "НАЖАТЬ", () => {
          st.used = true;
          st.flash = 0.25;
          this.inter.set(i.id, st);
          this.sound("click");
          this.activateTrigger(i.linked);
        });
      } else {
        consider(i.x, i.y, size.w, size.h, st.on ? "ВЫКЛЮЧИТЬ" : "ВКЛЮЧИТЬ", () => {
          st.on = !st.on;
          st.flash = 0.2;
          this.inter.set(i.id, st);
          this.sound("click");
          this.activateTrigger(st.on ? i.linked : i.linkedOff);
        });
      }
    }
    for (const d of this.platforms) {
      if (d.kind !== "door" || d.locked) continue;
      const open = !!d.hidden || !!d.fade?.hideEnd;
      consider(d.x, d.y, d.width, d.height, open ? "ЗАКРЫТЬ" : "ОТКРЫТЬ", () => this.toggleDoor(d));
    }
    found.sort((a, b) => a.dist - b.dist);
    this.hint = found[0]?.label ?? null;
    if (pressed && found[0]) found[0].act();
  }

  /** Banners (location titles / hints) the player walked into since the last call. */
  drainNotices(): LevelNotice[] {
    const out = this.noticeQueue;
    this.noticeQueue = [];
    return out;
  }

  /** Counters fire their linked trigger once, when enough enemies were destroyed / shards collected / seconds passed. */
  private updateCounters(): void {
    const counters = this.level.counters ?? [];
    if (!counters.length) return;
    for (const c of counters) {
      if (this.counterFired.has(c.id)) continue;
      let value: number;
      if (c.kind === "time" && c.zw !== undefined && c.zh !== undefined) {
        // Zone timer: starts when the player first steps into the zone and keeps running after they leave.
        if (!this.counterTimers.has(c.id)) {
          if (!overlaps(this.x, this.y, this.width, this.height, c.x - c.zw / 2, c.y - c.zh / 2, c.zw, c.zh)) continue;
          this.counterTimers.set(c.id, 0);
        } else {
          this.counterTimers.set(c.id, (this.counterTimers.get(c.id) ?? 0) + this.lastDt);
        }
        value = this.counterTimers.get(c.id) ?? 0;
      } else {
        value = c.kind === "kills" ? this.kills : c.kind === "shards" ? this.score : this.runTime;
      }
      if (value < c.count) continue;
      this.counterFired.add(c.id);
      const trig = (this.level.triggers ?? []).find((t) => t.id === c.linked);
      if (!trig) continue;
      if ((trig.delay ?? 0) > 0.01) this.pending.push({ t: trig.delay ?? 0, trig });
      else this.fireTrigger(trig);
    }
  }

  private updateNotices(): void {
    for (const n of this.level.notices ?? []) {
      const inZone = overlaps(this.x, this.y, this.width, this.height, n.x, n.y, n.width, n.height);
      const was = this.noticeInside.has(n.id);
      if (inZone && !was) {
        this.noticeInside.add(n.id);
        if (!(n.once && this.noticeShown.has(n.id))) {
          this.noticeShown.add(n.id);
          this.noticeQueue.push(n);
        }
      } else if (!inZone && was) {
        this.noticeInside.delete(n.id);
      }
    }
  }

  drainSounds(): string[] {
    const out = this.sounds;
    this.sounds = [];
    return out;
  }

  private sound(name: string): void {
    if (this.sounds.length < 16) this.sounds.push(name);
  }

  private breakPlatform(p: GamePlatform): void {
    p.hidden = true;
    this.sound("break");
    this.addEffect("break", p.x + p.width / 2, p.y + p.height / 2, 0.55);
  }

  private damageTurret(t: GamePlatform, amount: number, by: "dash" | "slam"): void {
    t.hp = (t.hp ?? TURRET_HP) - amount;
    t.hitFlash = 0.18;
    this.sound("hit");
    if (t.hp <= 0) {
      this.breakPlatform(t);
      this.kills += 1;
      this.events.push("enemy-killed");
      // A ground slam is the harder, flashier kill.
      if (by === "slam") this.addStyle(200, "ТУРЕЛЬ СЛЭМОМ");
      else this.addStyle(100, "ТУРЕЛЬ РЫВКОМ");
    }
  }

  private addStyle(amount: number, label: string): void {
    if (!this.styleActive) return;
    this.style += amount;
    const last = this.popups[this.popups.length - 1];
    const fmt = (n: number) => `${n > 0 ? "+" : ""}${n} ${label}`;
    if (last && last.label === label && last.age < 1.5) {
      // Repeated bonuses (distance) merge into one line instead of flooding the log.
      last.amount += amount;
      last.text = fmt(last.amount);
      last.age = 0;
    } else {
      this.popups.push({ id: ++this.popupId, x: this.x + this.width / 2, y: this.y - 8, text: fmt(amount), label, amount, age: 0 });
      if (this.popups.length > 5) this.popups.shift();
    }
  }

  /** While a technique jump is in the air, remember whether it flew over a hazard or grabbed a shard. */
  private trackTech(): void {
    const pt = this.pendingTech;
    if (!pt) return;
    if (!this.grounded) pt.left = true;
    const cx = this.x + this.width / 2;
    const bottom = this.y + this.height;
    for (const sp of this.spikes) {
      if (!sp.hidden && cx >= sp.x && cx <= sp.x + sp.width && bottom <= sp.y + 6 && sp.y - bottom < 140) pt.over = true;
    }
  }

  /** Called every frame the player rests on a platform; `lastLand.vy` is the speed of the touchdown. */
  private onLanded(): void {
    const land = this.lastLand;
    if (!land) return;
    const p = land.p;
    const pt = this.pendingTech;
    if (pt && pt.left) {
      // A technique counts as style only if it achieved something: a new platform, real height, a hazard or a shard.
      const useful = p.id !== pt.platformId || pt.bottom - p.y >= 80 || pt.over || pt.pickup;
      if (useful) this.addStyle(pt.kind === "ground" ? 60 : 40, pt.kind === "ground" ? "ГРАУНД ДЖАМП" : "СЛАЙД ДЖАМП");
      else this.addStyle(pt.kind === "ground" ? -30 : -20, "ЗРЯ");
      this.pendingTech = null;
    }
    this.standingId = p.id;
    if (p.kind === "fragile" && (this.slamming || land.vy >= FRAGILE_IMPACT)) {
      this.breakPlatform(p);
    } else if (p.kind === "crumble" && p.crumbleT === undefined) {
      p.crumbleT = 0;
      this.sound("crack");
    } else if (p.kind === "turret" && this.slamming) {
      this.damageTurret(p, SLAM_DAMAGE, "slam");
    }
  }

  /** Distance along a ray (unit direction) to a rectangle, or null if it is not hit within maxLen. */
  private rayRect(ox: number, oy: number, ux: number, uy: number, maxLen: number, rx: number, ry: number, rw: number, rh: number): number | null {
    let tmin = 0;
    let tmax = maxLen;
    const axes: Array<[number, number, number, number]> = [[ox, ux, rx, rx + rw], [oy, uy, ry, ry + rh]];
    for (const [o, d, lo, hi] of axes) {
      if (Math.abs(d) < 1e-9) {
        if (o < lo || o > hi) return null;
      } else {
        let t1 = (lo - o) / d;
        let t2 = (hi - o) / d;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) return null;
      }
    }
    return tmin;
  }

  /** How far a laser from (ox, oy) travels before something solid stops it. */
  private rayDistance(ox: number, oy: number, dx: number, dy: number, maxLen: number, exclude: GamePlatform | null): number {
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    let best = maxLen;
    for (const p of this.platforms) {
      if (p === exclude || p.hidden) continue;
      const t = this.rayRect(ox, oy, ux, uy, best, p.x, p.y, p.width, p.height);
      if (t !== null && t < best) best = t;
    }
    return best;
  }

  /**
   * Turrets: every 3 s they track the player (beeping, with an aim line). During the last 0.3 s the line
   * freezes, then they fire along it. Returns true when the player was killed.
   */
  private updateTurrets(dt: number): boolean {
    const px = this.x + this.width / 2;
    const py = this.y + this.height / 2;
    for (const t of this.platforms) {
      if (t.kind !== "turret" || t.hidden) continue;
      const cx = t.x + t.width / 2;
      const cy = t.y + t.height / 2;
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy);
      if (!t.locked) {
        const seen = dist <= TURRET_RANGE && this.rayDistance(cx, cy, dx, dy, dist, t) >= dist - 1;
        if (!seen) { t.tcd = 0; t.aimOn = false; t.beepT = 0; continue; }
        t.aimOn = true;
        t.aim = Math.atan2(dy, dx);
      }
      const before = t.tcd ?? 0;
      t.tcd = before + dt;
      if (!t.locked) {
        t.beepT = (t.beepT ?? 0) - dt;
        if (t.beepT <= 0) {
          this.sound("beep");
          t.pulse = 0.09;
          // The closer to the shot, the faster it beeps.
          t.beepT = 0.55 - 0.4 * Math.min(1, t.tcd / (TURRET_PERIOD - TURRET_LOCK));
        }
        if (t.tcd >= TURRET_PERIOD - TURRET_LOCK) {
          t.locked = true;
          this.sound("lock");
        }
      }
      const ang = t.aim ?? 0;
      const ux = Math.cos(ang);
      const uy = Math.sin(ang);
      t.beam = this.rayDistance(cx, cy, ux, uy, TURRET_RANGE * 1.25, t);
      if (t.tcd >= TURRET_PERIOD) {
        const hit = this.rayRect(cx, cy, ux, uy, t.beam, this.x - 3, this.y - 3, this.width + 6, this.height + 6);
        t.flash = 0.22;
        t.tcd = 0;
        t.locked = false;
        t.aimOn = false;
        t.beepT = 0;
        this.sound("shot");
        if (hit !== null) {
          this.health = 0;
          this.respawn();
          return true;
        }
      }
    }
    return false;
  }

  private updateTrail(dt: number): void {
    this.trail = this.trail.map((g) => ({ ...g, age: g.age + dt })).filter((g) => g.age < 0.42);
    if (this.techTimer > 0) {
      this.trailTimer -= dt;
      if (this.trailTimer <= 0) {
        this.trailTimer = 0.035;
        this.trail.push({ x: this.x, y: this.y, width: this.width, height: this.height, age: 0 });
      }
    }
  }

  private buildWorld(): WorldCapture {
    return {
      platforms: this.level.platforms.map((p) => ({ ...p, hp: p.kind === "turret" ? TURRET_HP : undefined, hung: p.kind === "crate" ? true : undefined })),
      spikes: this.level.spikes.map((s) => ({ ...s })),
      pickups: this.level.pickups.map((p) => ({ ...p, collected: false })),
      texts: (this.level.texts ?? []).map((t) => ({ ...t })),
      fired: [],
      inter: {},
      enemies: (this.level.enemies ?? []).map((e) => this.makeEnemy(e)),
      kills: 0,
      counters: [],
      timers: {},
    };
  }

  private captureWorld(): WorldCapture {
    return JSON.parse(
      JSON.stringify({
        platforms: this.platforms,
        spikes: this.spikes,
        pickups: this.pickups,
        texts: this.texts,
        fired: [...this.fired],
        inter: Object.fromEntries([...this.inter].map(([k, v]) => [k, { on: v.on, used: v.used }])),
        enemies: this.enemies.filter((e) => !e.squad),
        kills: this.kills,
        counters: [...this.counterFired],
        timers: Object.fromEntries(this.counterTimers),
      }),
    ) as WorldCapture;
  }

  /** Put every level object back to its initial state, or to the state it had at the checkpoint. */
  private restoreWorld(from: WorldCapture | null): void {
    const collected = new Map(this.pickups.map((p) => [p.id, p.collected]));
    const base = from ? (JSON.parse(JSON.stringify(from)) as WorldCapture) : this.buildWorld();
    this.platforms = base.platforms;
    for (const p of this.platforms) {
      // Timers of half-finished crumbling or aiming never carry over a respawn.
      delete p.crumbleT; delete p.tcd; delete p.aimOn; if (p.kind === "turret") delete p.locked; delete p.beam; delete p.beepT; delete p.pulse; delete p.flash;
    }
    this.spikes = base.spikes;
    this.texts = base.texts;
    this.pickups = base.pickups.map((p) => ({ ...p, collected: collected.get(p.id) ?? false }));
    this.triggers = this.level.triggers ?? [];
    this.fired = new Set(base.fired);
    this.enemies = (base.enemies ?? []).filter((e) => !e.squad).map((e) => ({ ...e, mode: e.kind === "patrol" ? "patrol" : "idle", alertT: 0, cd: 0, reaction: 0, called: false, flash: 0, walking: false, hitT: 0, shootT: 0, pendingShot: 0, aimP: 0, facing: e.homeFacing, x: e.kind === "guard" ? e.homeX - e.w / 2 : e.x }));
    this.projectiles = [];
    this.blasts = [];
    this.stunTimer = 0;
    this.kills = base.kills ?? 0;
    this.inter = new Map(Object.entries(base.inter ?? {}).map(([k, v]) => [k, { ...v, flash: 0 }]));
    this.counterFired = new Set(base.counters ?? []);
    this.counterTimers = new Map(Object.entries(base.timers ?? {}));
    this.inside = new Set();
    this.noticeInside = new Set();
    this.pending = [];
  }

  private updateWorld(dt: number): void {
    const ride = this.grounded
      ? this.platforms.find(
          (p) =>
            !p.hidden &&
            p.mv &&
            Math.abs(this.y + this.height - p.y) <= 3 &&
            this.x + this.width > p.x &&
            this.x < p.x + p.width,
        )
      : undefined;
    if (this.pending.length) {
      const due = this.pending.filter((p) => (p.t -= dt) <= 0);
      this.pending = this.pending.filter((p) => p.t > 0);
      for (const p of due) this.fireTrigger(p.trig);
    }
    for (const p of this.platforms) {
      if (!p.falling || p.hidden) continue;
      p.falling.vy = Math.min(1500, p.falling.vy + 1700 * dt);
      const ny = p.y + p.falling.vy * dt;
      let support = Infinity;
      for (const q of this.platforms) {
        if (q === p || q.hidden || q.falling) continue;
        if (p.x + p.width <= q.x || p.x >= q.x + q.width) continue;
        if (q.y < p.y + p.height - 2) continue;
        support = Math.min(support, q.y);
      }
      if (ny + p.height >= support) {
        p.y = support - p.height;
        delete p.falling;
        this.sound("hit");
        this.addEffect("slam", p.x + p.width / 2, p.y + p.height, 0.4);
      } else {
        p.y = ny;
      }
      if (p.y > 1600) { p.hidden = true; delete p.falling; }
    }
    const all: Array<GameRect | GamePickup | GameText> = [...this.platforms, ...this.spikes, ...this.pickups, ...this.texts];
    for (const o of all) {
      if (o.fade) {
        o.fade.t = Math.min(o.fade.dur, o.fade.t + dt);
        o.alpha = o.fade.from + (o.fade.to - o.fade.from) * ez(o.fade.t / o.fade.dur, o.fade.lin);
        if (o.fade.t >= o.fade.dur) {
          if (o.fade.hideEnd) o.hidden = true;
          delete o.fade;
          delete o.alpha;
        }
      }
      if (o.colorK !== undefined && o.colorK < 1) {
        o.colorK = Math.min(1, o.colorK + dt / Math.max(0.02, o.colorDur ?? 0.5));
      }
      if (o.mv) {
        const ox = o.x;
        const oy = o.y;
        o.mv.t = Math.min(o.mv.dur, o.mv.t + dt);
        const k = ez(o.mv.t / o.mv.dur, o.mv.lin);
        o.x = o.mv.fx + (o.mv.tx - o.mv.fx) * k;
        o.y = o.mv.fy + (o.mv.ty - o.mv.fy) * k;
        if (o === ride) {
          this.x += o.x - ox;
          this.y += o.y - oy;
        }
        if (o.mv.t >= o.mv.dur) delete o.mv;
      }
      if (o.spinAnim) {
        o.spinAnim.t = Math.min(o.spinAnim.dur, o.spinAnim.t + dt);
        o.spin = o.spinAnim.from * (1 - ez(o.spinAnim.t / o.spinAnim.dur, o.spinAnim.lin));
        if (o.spinAnim.t >= o.spinAnim.dur) {
          delete o.spinAnim;
          delete o.spin;
          delete o.spinPivot;
        }
      }
    }
    for (const p of this.platforms) {
      if (p.kind === "crumble" && !p.hidden && p.crumbleT !== undefined) {
        p.crumbleT += dt;
        if (p.crumbleT >= CRUMBLE_DELAY) this.breakPlatform(p);
      }
      if (p.hitFlash) p.hitFlash = Math.max(0, p.hitFlash - dt);
      if (p.pulse) p.pulse = Math.max(0, p.pulse - dt);
      if (p.flash) p.flash = Math.max(0, p.flash - dt);
    }
    // A moving or rotating block can end up inside the player: push out along the shortest way.
    for (const s of this.solidList()) {
      if (!overlaps(this.x, this.y, this.width, this.height, s.x, s.y, s.width, s.height)) continue;
      const left = this.x + this.width - s.x;
      const right = s.x + s.width - this.x;
      const up = this.y + this.height - s.y;
      const down = s.y + s.height - this.y;
      const m = Math.min(left, right, up, down);
      if (m === up) { this.y -= up; this.vy = Math.min(this.vy, 0); this.grounded = true; }
      else if (m === down) { this.y += down; this.vy = Math.max(this.vy, 0); }
      else if (m === left) { this.x -= left; this.vx = 0; }
      else { this.x += right; this.vx = 0; }
    }
  }

  private updateTriggers(): void {
    for (const t of this.triggers) {
      const inZone = overlaps(this.x, this.y, this.width, this.height, t.x, t.y, t.width, t.height);
      const was = this.inside.has(t.id);
      if (inZone && !was) {
        this.inside.add(t.id);
        if (!(t.once && this.fired.has(t.id))) {
          this.fired.add(t.id);
          if ((t.delay ?? 0) > 0.01) this.pending.push({ t: t.delay ?? 0, trig: t });
          else this.fireTrigger(t);
        }
      } else if (!inZone && was) {
        this.inside.delete(t.id);
      }
    }
  }

  private fireTrigger(t: LevelTrigger): void {
    if (t.action === "music") {
      this.musicEvents.push({ op: t.musicOp ?? "play", track: t.track ?? "", volume: Math.max(0, Math.min(100, t.volume ?? 80)), fade: Math.max(0, t.duration ?? 0) });
      return;
    }
    if (!t.target) return;
    const dur = Math.max(0, t.duration ?? 0);
    const instant = dur < 0.02;
    const lin = t.ease === "linear";
    const hit = <T extends Dynamic>(list: T[]) => list.filter((o) => o.group === t.target);
    const everything: Array<GameRect | GamePickup | GameText> = [
      ...hit(this.platforms), ...hit(this.spikes), ...hit(this.pickups), ...hit(this.texts),
    ];
    if (t.action === "move") {
      for (const o of everything) {
        if (instant) { o.x += t.dx; o.y += t.dy; delete o.mv; continue; }
        // Re-triggering while moving continues from the current position.
        o.mv = { fx: o.x, fy: o.y, tx: o.x + t.dx, ty: o.y + t.dy, t: 0, dur, lin };
      }
    } else if (t.action === "show") {
      for (const o of everything) {
        if (!o.hidden && !o.fade) continue;
        o.hidden = false;
        if (instant) { delete o.fade; delete o.alpha; continue; }
        o.alpha = 0;
        o.fade = { from: 0, to: 1, t: 0, dur, lin };
      }
    } else if (t.action === "hide") {
      for (const o of everything) {
        if (o.hidden) continue;
        if (instant) { o.hidden = true; delete o.fade; delete o.alpha; continue; }
        o.fade = { from: o.alpha ?? 1, to: 0, t: 0, dur, lin, hideEnd: true };
      }
    } else if (t.action === "drop") {
      // Hanging crates (or anything in the group) fall until they land on something.
      for (const o of hit(this.platforms)) {
        if (o.hidden || o.falling) continue;
        o.falling = { vy: 0 };
        o.hung = false;
        this.sound("crack");
      }
    } else if (t.action === "tip") {
      // A pipe (or other tall prop) tips over about its bottom corner and ends up lying down.
      for (const o of hit(this.platforms)) {
        if (o.hidden) continue;
        const cw = t.angle > 0;
        const w = o.width;
        const h = o.height;
        const pivot = cw ? { x: o.x + w, y: o.y + h } : { x: o.x, y: o.y + h };
        o.x = cw ? o.x + w : o.x - h;
        o.y = o.y + h - w;
        o.width = h;
        o.height = w;
        delete o.mv;
        if (!instant) {
          o.spinAnim = { from: -t.angle, t: 0, dur, lin };
          o.spin = -t.angle;
          o.spinPivot = pivot;
        }
        this.sound("hit");
      }
    } else if (t.action === "color") {
      for (const o of everything) {
        o.colorFrom = (o.colorK ?? 1) < 1 ? o.colorFrom : o.color;
        o.color = (t.color || undefined) as string;
        o.colorDur = dur;
        o.colorLin = lin;
        o.colorK = instant ? 1 : 0;
      }
    } else if (t.action === "rotate") {
      for (const o of [...hit(this.platforms), ...hit(this.spikes)]) {
        if ("kind" in o && o.kind === "ground") continue;
        const cx = o.x + o.width / 2;
        const cy = o.y + o.height / 2;
        const oldX = o.x;
        const oldY = o.y;
        const w = o.width;
        o.width = o.height;
        o.height = w;
        o.x = cx - o.width / 2;
        o.y = cy - o.height / 2;
        if (o.mv) {
          o.mv.fx += o.x - oldX; o.mv.tx += o.x - oldX;
          o.mv.fy += o.y - oldY; o.mv.ty += o.y - oldY;
        }
        if (!("kind" in o)) o.dir = (((o.dir ?? 0) + (t.angle > 0 ? 1 : 3)) % 4) as 0 | 1 | 2 | 3;
        if (!instant) {
          o.spinAnim = { from: -t.angle, t: 0, dur, lin };
          o.spin = -t.angle;
        }
      }
    }
  }

  private addEffect(
    kind: GameEffect["kind"],
    x: number,
    y: number,
    duration: number,
  ): void {
    this.effects.push({
      id: ++this.effectId,
      x,
      y,
      kind,
      age: 0,
      duration,
    });
  }

  private approachZero(value: number, amount: number): number {
    if (Math.abs(value) <= amount) return 0;
    return value - Math.sign(value) * amount;
  }
}
