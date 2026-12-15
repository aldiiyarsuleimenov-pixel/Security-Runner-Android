import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent as RPointerEvent } from 'react';
import type { GamePlatform, GameRect } from './game/GameEngine';
import { EXIT_HEIGHT, EXIT_WIDTH, FLOOR_Y, GRID, ENEMY_SIZE, INTERACTABLE_SIZE, STORY_LEVELS, blankLevel, type LevelData, type LevelPickup, type LevelCounter, type LevelEnemy, type LevelInteractable, type LevelNotice, type LevelText, type LevelTrigger } from './game/levels';
import { drawText, drawTiled, getImg, textBox } from './game/draw';
import EditorPanel from './EditorPanel';
import { deleteDraft, findLevel, loadDrafts, publishLevel, saveDraft, wasTestCleared } from './game/levelStore';
import { onlineEnabled } from './game/online';

type Tool = 'hand' | 'select' | 'block' | 'half' | 'platform' | 'ground' | 'sbb' | 'fragile' | 'crumble' | 'turret' | 'spike' | 'pickup' | 'trigger' | 'counter' | 'notice' | 'door' | 'crate' | 'pipe' | 'crane' | 'button' | 'lever' | 'patrol' | 'guard' | 'drone' | 'text' | 'start' | 'checkpoint' | 'exit' | 'erase';
type Rot = 0 | 1 | 2 | 3;

const TOOLS: Array<{ id: Tool; label: string }> = [
  { id: 'hand', label: '✋ Рука' },
  { id: 'block', label: '■ Блок' },
  { id: 'half', label: '▬ Полублок' },
  { id: 'platform', label: '═ Платформа' },
  { id: 'ground', label: '▓ Земля' },
  { id: 'sbb', label: '▮ СББ' },
  { id: 'fragile', label: '▒ Хрупкий пол' },
  { id: 'crumble', label: '░ Очень хрупкий' },
  { id: 'turret', label: '⌖ Турель' },
  { id: 'door', label: '🚪 Дверь' },
  { id: 'crate', label: '📦 Коробка' },
  { id: 'pipe', label: '🛢 Труба' },
  { id: 'crane', label: '🏗 Кран' },
  { id: 'button', label: '🔘 Кнопка' },
  { id: 'lever', label: '🕹 Рычаг' },
  { id: 'patrol', label: '🤖 Патруль' },
  { id: 'guard', label: '🛡 Охранник' },
  { id: 'drone', label: '🛸 Дрон' },
  { id: 'spike', label: '▲ Шип' },
  { id: 'pickup', label: '◆ Осколок' },
  { id: 'trigger', label: '⚡ Триггер' },
  { id: 'counter', label: '⏱ Счётчик' },
  { id: 'notice', label: '💬 Надпись' },
  { id: 'text', label: 'T Текст' },
  { id: 'start', label: '⚑ Старт' },
  { id: 'checkpoint', label: '✚ Чекпоинт' },
  { id: 'exit', label: '⎆ Выход' },
  { id: 'erase', label: '✕ Ластик' },
];

const VIEW_H = 540;
const MIN_ZOOM = 0.4;
const MAX_ZOOM = 3;
const ARROWS = ['↑', '→', '↓', '←'];

const snapX = (v: number) => Math.round(v / GRID) * GRID;
const snapY = (v: number) => FLOOR_Y + Math.round((v - FLOOR_Y) / GRID) * GRID;
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const clampZoom = (z: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));

interface Item { id: string; type: 'plat' | 'spike' | 'pick' | 'trig' | 'note' | 'ctr' | 'int' | 'enemy' | 'text'; x: number; y: number; w: number; h: number; ref: GamePlatform | GameRect | LevelPickup | LevelTrigger | LevelNotice | LevelCounter | LevelInteractable | LevelEnemy | LevelText }

function itemsOf(l: LevelData): Item[] {
  const out: Item[] = [];
  for (const p of l.platforms) out.push({ id: p.id, type: 'plat', x: p.x, y: p.y, w: p.width, h: p.height, ref: p });
  for (const s of l.spikes) out.push({ id: s.id, type: 'spike', x: s.x, y: s.y, w: s.width, h: s.height, ref: s });
  for (const k of l.pickups) out.push({ id: k.id, type: 'pick', x: k.x - 10, y: k.y - 10, w: 20, h: 20, ref: k });
  for (const t of l.triggers ?? []) out.push({ id: t.id, type: 'trig', x: t.x, y: t.y, w: t.width, h: t.height, ref: t });
  for (const e of l.enemies ?? []) {
    if (e.kind === 'drone') out.push({ id: e.id, type: 'enemy', x: e.x - e.range, y: e.y - (e.roomH ?? 150), w: e.range * 2, h: (e.roomH ?? 150) * 2, ref: e });
    else { const s = ENEMY_SIZE[e.kind]; out.push({ id: e.id, type: 'enemy', x: e.x, y: e.y, w: s.w, h: s.h, ref: e }); }
  }
  for (const i of l.interactables ?? []) { const s = INTERACTABLE_SIZE[i.kind]; out.push({ id: i.id, type: 'int', x: i.x, y: i.y, w: s.w, h: s.h, ref: i }); }
  for (const c of l.counters ?? []) {
    const zone = c.kind === 'time' && c.zw !== undefined && c.zh !== undefined;
    out.push({ id: c.id, type: 'ctr', x: zone ? c.x - c.zw! / 2 : c.x - 18, y: zone ? c.y - c.zh! / 2 : c.y - 18, w: zone ? c.zw! : 36, h: zone ? c.zh! : 36, ref: c });
  }
  for (const n of l.notices ?? []) out.push({ id: n.id, type: 'note', x: n.x, y: n.y, w: n.width, h: n.height, ref: n });
  for (const t of l.texts ?? []) { const b = textBox(t.text, t.size); out.push({ id: t.id, type: 'text', x: t.x, y: t.y, w: b.w, h: b.h, ref: t }); }
  return out;
}
/** Ground tiles and text cannot be rotated. */
const isFixed = (i: Item) => i.type === 'text' || i.type === 'int' || i.type === 'enemy' || (i.type === 'plat' && (i.ref as GamePlatform).kind === 'ground');
const ACTION_LABEL: Record<string, string> = { move: 'двигать', rotate: 'вращать', hide: 'спрятать', show: 'показать', color: 'цвет', drop: 'уронить', tip: 'опрокинуть', music: 'музыка' };
const inside = (i: Item, x: number, y: number, pad = 0) => x >= i.x - pad && x <= i.x + i.w + pad && y >= i.y - pad && y <= i.y + i.h + pad;

function drawSpike(ctx: CanvasRenderingContext2D, sp: GameRect) {
  const dir = sp.dir ?? 0;
  const len = dir === 0 || dir === 2 ? sp.width : sp.height;
  const n = Math.max(1, Math.round(len / 24));
  const e = len / n;
  const { x, y, width: w, height: h } = sp;
  ctx.fillStyle = sp.color ?? '#d6d8c9';
  for (let i = 0; i < n; i++) {
    const a = i * e, b = (i + 1) * e, m = (a + b) / 2;
    ctx.beginPath();
    if (dir === 0) { ctx.moveTo(x + a, y + h); ctx.lineTo(x + m, y); ctx.lineTo(x + b, y + h); }
    else if (dir === 2) { ctx.moveTo(x + a, y); ctx.lineTo(x + m, y + h); ctx.lineTo(x + b, y); }
    else if (dir === 1) { ctx.moveTo(x, y + a); ctx.lineTo(x + w, y + m); ctx.lineTo(x, y + b); }
    else { ctx.moveTo(x + w, y + a); ctx.lineTo(x, y + m); ctx.lineTo(x + w, y + b); }
    ctx.fill();
  }
}

/** Reads a PNG/JPEG file and returns a downscaled data URL (square tile for blocks, wide image for backgrounds). */
async function fileToDataUrl(file: File, background: boolean): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('decode'));
      i.src = objectUrl;
    });
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas');
    const isPng = file.type === 'image/png' || /\.png$/i.test(file.name);
    if (background) {
      const scale = Math.min(1, 1600 / img.naturalWidth, 900 / img.naturalHeight);
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.82);
    }
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    canvas.width = canvas.height = Math.min(128, side);
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.9);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

type Gesture =
  | { type: 'paint'; changed: boolean }
  | { type: 'pan'; sx: number; sy: number; vx: number; vy: number }
  | { type: 'move'; sx: number; sy: number; refs: Array<{ o: { x: number; y: number }; ox: number; oy: number }>; changed: boolean }
  | { type: 'marquee'; ax: number; ay: number; bx: number; by: number }
  | { type: 'pinch'; d0: number; z0: number; wx: number; wy: number }
  | { type: 'idle' };

interface Props {
  level: LevelData | null;
  onChange: (level: LevelData | null) => void;
  onTest: (level: LevelData) => void;
  onExit: () => void;
  /** Robots are available after the prologue (or in developer mode). */
  enemiesUnlocked: boolean;
  ask: (message: string) => Promise<boolean>;
  show: (message: string, text: string) => Promise<boolean>;
  input: (message: string, initial?: string) => Promise<string | null>;
  /** Developer mode: only developers can publish levels. */
  isDev: boolean;
  /** Shares the level with everybody online; resolves to a message for the player. */
  onUpload: (level: LevelData) => Promise<string>;
}

export default function Editor({ level, onChange, onTest, onExit, ask, show, input, isDev, onUpload, enemiesUnlocked }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const levelRef = useRef<LevelData | null>(level);
  const synced = useRef<LevelData | null>(level);
  if (level !== synced.current) { synced.current = level; levelRef.current = level; }

  const [, setTick] = useState(0);
  const bump = () => setTick((n) => n + 1);
  const [tool, setTool] = useState<Tool>('block');
  const toolRef = useRef<Tool>('block');
  const enemiesUnlockedRef = useRef(enemiesUnlocked);
  enemiesUnlockedRef.current = enemiesUnlocked;
  toolRef.current = tool;
  const [placeRot, setPlaceRot] = useState<Rot>(0);
  const placeRotRef = useRef<Rot>(0);
  placeRotRef.current = placeRot;
  const [selected, setSelected] = useState<string[]>([]);
  const selRef = useRef<Set<string>>(new Set());
  const [message, setMessage] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [selMenuOpen, setSelMenuOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const pickTarget = useRef<'skin' | 'bg'>('skin');
  const [drafts, setDrafts] = useState<LevelData[]>(() => loadDrafts());
  const viewRef = useRef({ x: 0, y: 0, zoom: 1 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<Gesture | null>(null);
  const undoRef = useRef<LevelData[]>([]);
  const redoRef = useRef<LevelData[]>([]);
  const actions = useRef<Record<string, () => void>>({});

  const flash = (text: string) => { setMessage(text); window.setTimeout(() => setMessage(''), 2600); };
  const setSel = (ids: string[]) => { selRef.current = new Set(ids); setSelected(ids); };
  const emit = (next: LevelData) => { synced.current = next; levelRef.current = next; onChange(next); };

  // ---------- view helpers ----------
  const metrics = () => {
    const b = canvasRef.current?.getBoundingClientRect();
    const rect = b ?? ({ left: 0, top: 0, width: 960, height: VIEW_H } as DOMRect);
    const k = (rect.height / VIEW_H) * viewRef.current.zoom;
    return { b: rect, k, vw: rect.width / k, vh: rect.height / k };
  };
  const clampView = () => {
    const lvl = levelRef.current;
    if (!lvl) return;
    const { vw, vh } = metrics();
    const v = viewRef.current;
    v.x = vw >= lvl.worldWidth ? (lvl.worldWidth - vw) / 2 : Math.max(0, Math.min(lvl.worldWidth - vw, v.x));
    const top = -(lvl.extraHeight ?? 0);
    const total = VIEW_H - top;
    v.y = vh >= total ? top + (total - vh) / 2 : Math.max(top, Math.min(VIEW_H - vh, v.y));
  };
  const toWorld = (cx: number, cy: number) => {
    const { b, k } = metrics();
    return { x: viewRef.current.x + (cx - b.left) / k, y: viewRef.current.y + (cy - b.top) / k };
  };
  const zoomAt = (zoom: number, cx: number, cy: number) => {
    const before = toWorld(cx, cy);
    viewRef.current.zoom = clampZoom(zoom);
    const { b, k } = metrics();
    viewRef.current.x = before.x - (cx - b.left) / k;
    viewRef.current.y = before.y - (cy - b.top) / k;
    clampView();
    bump();
  };
  const zoomCenter = (factor: number) => {
    const { b } = metrics();
    zoomAt(viewRef.current.zoom * factor, b.left + b.width / 2, b.top + b.height / 2);
  };

  // ---------- history & mutation ----------
  const pushHistory = () => {
    if (!levelRef.current) return;
    undoRef.current.push(clone(levelRef.current));
    if (undoRef.current.length > 60) undoRef.current.shift();
    redoRef.current = [];
  };
  const mutate = (fn: (l: LevelData) => void) => {
    const cur = levelRef.current;
    if (!cur) return;
    pushHistory();
    fn(cur);
    emit({ ...cur });
  };
  const pruneSel = () => {
    if (!levelRef.current) return;
    const ids = new Set(itemsOf(levelRef.current).map((i) => i.id));
    setSel([...selRef.current].filter((id) => ids.has(id)));
  };
  const undo = () => {
    const prev = undoRef.current.pop();
    if (!prev || !levelRef.current) return;
    redoRef.current.push(clone(levelRef.current));
    emit(prev); pruneSel(); bump();
  };
  const redo = () => {
    const nxt = redoRef.current.pop();
    if (!nxt || !levelRef.current) return;
    undoRef.current.push(clone(levelRef.current));
    emit(nxt); pruneSel(); bump();
  };

  // ---------- selection actions ----------
  const selectedItems = () => (levelRef.current ? itemsOf(levelRef.current).filter((i) => selRef.current.has(i.id)) : []);
  const rotateSel = (cw: boolean) => {
    const its = selectedItems().filter((i) => !isFixed(i));
    if (!its.length) { flash('Нечего вращать (земля не вращается).'); return; }
    const gx = (Math.min(...its.map((i) => i.x)) + Math.max(...its.map((i) => i.x + i.w))) / 2;
    const gy = (Math.min(...its.map((i) => i.y)) + Math.max(...its.map((i) => i.y + i.h))) / 2;
    mutate(() => {
      for (const it of its) {
        const vx = it.x + it.w / 2 - gx;
        const vy = it.y + it.h / 2 - gy;
        const cx = cw ? gx - vy : gx + vy;
        const cy = cw ? gy + vx : gy - vx;
        if (it.type === 'pick' || it.type === 'ctr') {
          const p = it.ref as LevelPickup & Partial<LevelCounter>;
          p.x = snapX(cx); p.y = snapY(cy);
          if (it.type === 'ctr' && p.zw !== undefined && p.zh !== undefined) { const zw = p.zw; p.zw = p.zh; p.zh = zw; }
          continue;
        }
        const r = it.ref as GameRect;
        r.width = it.h; r.height = it.w;
        r.x = snapX(cx - it.h / 2); r.y = snapY(cy - it.w / 2);
        if (it.type === 'spike') r.dir = (((r.dir ?? 0) + (cw ? 1 : 3)) % 4) as Rot;
      }
    });
  };
  const flipSel = () => {
    const its = selectedItems();
    if (!its.length) return;
    const sum = Math.min(...its.map((i) => i.x)) + Math.max(...its.map((i) => i.x + i.w));
    mutate(() => {
      for (const it of its) {
        if (it.type === 'pick' || it.type === 'ctr') { const p = it.ref as LevelPickup; p.x = sum - p.x; continue; }
        if (it.type === 'enemy') {
          const en = it.ref as LevelEnemy;
          en.x = en.kind === 'drone' ? sum - en.x : sum - (en.x + it.w);
          en.facing = (en.facing * -1) as 1 | -1;
          continue;
        }
        if (it.type === 'text' || it.type === 'int') { const t = it.ref as LevelText; t.x = sum - (t.x + it.w); continue; }
        const r = it.ref as GameRect;
        r.x = sum - (r.x + r.width);
        if (it.type === 'spike' && r.dir === 1) r.dir = 3;
        else if (it.type === 'spike' && r.dir === 3) r.dir = 1;
      }
    });
  };
  const nudgeSel = (dx: number, dy: number) => {
    const its = selectedItems();
    if (!its.length) return;
    mutate(() => { for (const it of its) { const o = it.ref as { x: number; y: number }; o.x += dx; o.y += dy; } });
  };
  const duplicateSel = () => {
    const its = selectedItems();
    if (!its.length) return;
    const ids: string[] = [];
    mutate((l) => {
      for (const it of its) {
        const copy = { ...clone(it.ref), id: uid(it.type) } as GamePlatform & GameRect & LevelPickup & LevelTrigger & LevelText;
        copy.x += GRID * 2;
        ids.push(copy.id);
        if (it.type === 'plat') l.platforms.push(copy);
        else if (it.type === 'spike') l.spikes.push(copy);
        else if (it.type === 'trig') (l.triggers = l.triggers ?? []).push(copy);
        else if (it.type === 'note') (l.notices = l.notices ?? []).push(copy as unknown as LevelNotice);
        else if (it.type === 'ctr') (l.counters = l.counters ?? []).push(copy as unknown as LevelCounter);
        else if (it.type === 'int') (l.interactables = l.interactables ?? []).push(copy as unknown as LevelInteractable);
        else if (it.type === 'enemy') (l.enemies = l.enemies ?? []).push(copy as unknown as LevelEnemy);
        else if (it.type === 'text') (l.texts = l.texts ?? []).push(copy);
        else l.pickups.push(copy);
      }
    });
    setSel(ids);
  };
  const deleteSel = () => {
    if (!selRef.current.size) return;
    const ids = selRef.current;
    mutate((l) => {
      l.platforms = l.platforms.filter((p) => !ids.has(p.id));
      l.spikes = l.spikes.filter((s) => !ids.has(s.id));
      l.pickups = l.pickups.filter((k) => !ids.has(k.id));
      l.triggers = (l.triggers ?? []).filter((t) => !ids.has(t.id));
      l.notices = (l.notices ?? []).filter((n) => !ids.has(n.id));
      l.counters = (l.counters ?? []).filter((c) => !ids.has(c.id));
      l.interactables = (l.interactables ?? []).filter((i) => !ids.has(i.id));
      l.enemies = (l.enemies ?? []).filter((e) => !ids.has(e.id));
      l.texts = (l.texts ?? []).filter((t) => !ids.has(t.id));
    });
    setSel([]);
  };
  const selectAll = () => { if (levelRef.current) setSel(itemsOf(levelRef.current).map((i) => i.id)); };

  actions.current = {
    undo, redo, deleteSel, duplicateSel,
    rotate: () => rotateSel(true), rotateBack: () => rotateSel(false),
    left: () => nudgeSel(-GRID, 0), right: () => nudgeSel(GRID, 0), up: () => nudgeSel(0, -GRID), down: () => nudgeSel(0, GRID),
    zoomIn: () => zoomCenter(1.25), zoomOut: () => zoomCenter(0.8),
  };

  // ---------- placing with the paint tools ----------
  const paintAt = (wx: number, wy: number): boolean => {
    const next = levelRef.current;
    if (!next) return false;
    const t = toolRef.current;
    const odd = placeRotRef.current % 2 === 1;
    let changed = false;
    const addPlatform = (kind: GamePlatform['kind'], w0: number, h0: number) => {
      const rotatable = kind !== 'ground';
      const w = rotatable && odd ? h0 : w0;
      const h = rotatable && odd ? w0 : h0;
      const x = snapX(wx - w / 2);
      const y = snapY(wy - h / 2);
      if (x < 0 || x + w > next.worldWidth) return;
      if (next.platforms.some((p) => p.kind === kind && p.x === x && p.y === y && p.width === w)) return;
      const height = kind === 'ground' ? VIEW_H + 100 - y : h;
      next.platforms.push({ id: uid(kind), x, y, width: w, height, kind });
      changed = true;
    };
    switch (t) {
      case 'block': addPlatform('block', GRID * 2, GRID * 2); break;
      case 'half': addPlatform('half', GRID * 2, GRID); break;
      case 'platform': addPlatform('platform', GRID * 4, GRID); break;
      case 'ground': addPlatform('ground', GRID * 4, GRID); break;
      case 'sbb': addPlatform('sbb', GRID, GRID * 4); break;
      case 'fragile': addPlatform('fragile', GRID * 4, GRID); break;
      case 'crumble': addPlatform('crumble', GRID * 4, GRID); break;
      case 'turret': addPlatform('turret', GRID * 2, GRID * 2); break;
      case 'spike': {
        const w = odd ? GRID : GRID * 2;
        const h = odd ? GRID * 2 : GRID;
        const x = snapX(wx - w / 2);
        const y = snapY(wy - h / 2);
        if (x < 0 || x + w > next.worldWidth) break;
        if (next.spikes.some((s) => s.x === x && s.y === y && s.width === w && s.dir === placeRotRef.current)) break;
        next.spikes.push({ id: uid('spike'), x, y, width: w, height: h, dir: placeRotRef.current });
        changed = true;
        break;
      }
      case 'pickup': {
        const x = snapX(wx);
        const y = snapY(wy);
        if (x < 0 || x > next.worldWidth || next.pickups.some((p) => p.x === x && p.y === y)) break;
        next.pickups.push({ id: uid('cell'), x, y, size: 18 });
        changed = true;
        break;
      }
      case 'trigger': {
        const w = GRID * 2, h = GRID * 4;
        const x = snapX(wx - w / 2), y = snapY(wy - h / 2);
        const trig: LevelTrigger = { id: uid('trig'), x, y, width: w, height: h, action: 'hide', target: '', once: true, dx: 0, dy: -GRID * 4, angle: 90, color: '#ff7a59', duration: 0.6, delay: 0, ease: 'smooth' };
        (next.triggers = next.triggers ?? []).push(trig);
        setSel([trig.id]);
        setPanelOpen(true);
        changed = true;
        break;
      }
      case 'patrol':
      case 'guard':
      case 'drone': {
        if (!enemiesUnlockedRef.current) break;
        const kind = t === 'patrol' ? 'patrol' : t === 'guard' ? 'guard' : 'drone';
        const s = ENEMY_SIZE[kind];
        const en: LevelEnemy = kind === 'drone'
          ? { id: uid('en'), kind, x: Math.max(0, snapX(wx)), y: snapY(wy), range: GRID * 8, roomH: GRID * 6, facing: 1 }
          : { id: uid('en'), kind, x: Math.max(0, snapX(wx - s.w / 2)), y: snapY(wy + s.h / 2) - s.h, range: kind === 'patrol' ? GRID * 6 : GRID * 12, facing: -1 };
        (next.enemies = next.enemies ?? []).push(en);
        setSel([en.id]);
        setPanelOpen(true);
        changed = true;
        break;
      }
      case 'door': addPlatform('door', GRID, GRID * 4); break;
      case 'crate': addPlatform('crate', GRID * 2, GRID * 2); break;
      case 'pipe': addPlatform('pipe', GRID, GRID * 4); break;
      case 'crane': addPlatform('crane', GRID * 4, GRID); break;
      case 'button':
      case 'lever': {
        const kind = t === 'button' ? 'button' : 'lever';
        const s = INTERACTABLE_SIZE[kind];
        const it: LevelInteractable = { id: uid('int'), x: Math.max(0, snapX(wx - s.w / 2)), y: snapY(wy + s.h / 2) - s.h, kind, linked: next.triggers?.[0]?.id ?? '', once: false };
        (next.interactables = next.interactables ?? []).push(it);
        setSel([it.id]);
        setPanelOpen(true);
        changed = true;
        break;
      }
      case 'counter': {
        const ctr: LevelCounter = { id: uid('ctr'), x: Math.max(0, snapX(wx)), y: snapY(wy), kind: 'kills', count: 1, linked: next.triggers?.[0]?.id ?? '' };
        (next.counters = next.counters ?? []).push(ctr);
        setSel([ctr.id]);
        setPanelOpen(true);
        changed = true;
        break;
      }
      case 'notice': {
        const w = GRID * 4, h = GRID * 4;
        const note: LevelNotice = { id: uid('note'), x: snapX(wx - w / 2), y: snapY(wy - h / 2), width: w, height: h, kind: 'location', title: 'НАЗВАНИЕ ЛОКАЦИИ', text: '', once: true };
        (next.notices = next.notices ?? []).push(note);
        setSel([note.id]);
        setPanelOpen(true);
        changed = true;
        break;
      }
      case 'start': next.start = { x: Math.max(0, snapX(wx - 16)), y: snapY(wy + 24) }; changed = true; break;
      case 'checkpoint': next.checkpoint = { x: Math.max(0, snapX(wx - 16)), y: snapY(wy + 24) }; changed = true; break;
      case 'exit':
        next.exit = { id: 'exit', x: Math.max(0, snapX(wx - EXIT_WIDTH / 2)), y: snapY(wy + 24) - EXIT_HEIGHT, width: EXIT_WIDTH, height: EXIT_HEIGHT };
        changed = true;
        break;
      case 'erase': {
        const its = itemsOf(next).filter((i) => inside(i, wx, wy, i.type === 'pick' ? 4 : 0));
        const target = its.find((i) => i.type === 'pick') ?? its.find((i) => i.type === 'text') ?? its.find((i) => i.type === 'spike')
          ?? [...its].reverse().find((i) => i.type === 'plat') ?? its.find((i) => i.type === 'trig') ?? its.find((i) => i.type === 'note') ?? its.find((i) => i.type === 'ctr') ?? its.find((i) => i.type === 'int') ?? its.find((i) => i.type === 'enemy');
        if (target) {
          next.platforms = next.platforms.filter((p) => p.id !== target.id);
          next.spikes = next.spikes.filter((s) => s.id !== target.id);
          next.pickups = next.pickups.filter((k) => k.id !== target.id);
          next.triggers = (next.triggers ?? []).filter((t) => t.id !== target.id);
          next.notices = (next.notices ?? []).filter((n) => n.id !== target.id);
          next.counters = (next.counters ?? []).filter((c) => c.id !== target.id);
          next.interactables = (next.interactables ?? []).filter((i) => i.id !== target.id);
          next.enemies = (next.enemies ?? []).filter((e) => e.id !== target.id);
          next.texts = (next.texts ?? []).filter((t) => t.id !== target.id);
          changed = true;
        } else if (next.checkpoint && wx >= next.checkpoint.x && wx <= next.checkpoint.x + 32 && wy >= next.checkpoint.y - 48 && wy <= next.checkpoint.y) {
          delete next.checkpoint;
          changed = true;
        }
        break;
      }
      default: break;
    }
    return changed;
  };

  const placeText = async (wx: number, wy: number) => {
    const value = await input('Текст надписи:', '');
    if (!value || !value.trim()) return;
    const id = uid('text');
    mutate((l) => { (l.texts = l.texts ?? []).push({ id, x: Math.max(0, snapX(wx)), y: snapY(wy), text: value, size: 20, color: '#eff3dd' }); });
    setSel([id]);
    setPanelOpen(true);
  };

  const pickImage = (target: 'skin' | 'bg') => {
    pickTarget.current = target;
    if (fileRef.current) { fileRef.current.value = ''; fileRef.current.click(); }
  };
  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const okType = ['image/png', 'image/jpeg'].includes(file.type) || /\.(png|jpe?g)$/i.test(file.name);
    if (!okType) { flash('Поддерживаются только PNG, JPG и JPEG.'); return; }
    const target = pickTarget.current;
    try {
      const url = await fileToDataUrl(file, target === 'bg');
      const id = uid('img');
      const ids = new Set(selRef.current);
      mutate((l) => {
        l.images = { ...(l.images ?? {}), [id]: url };
        if (target === 'bg') l.bg = id;
        else for (const p of l.platforms) if (ids.has(p.id)) p.skin = id;
      });
      flash(target === 'bg' ? 'Фон установлен.' : ids.size ? 'Текстура применена.' : 'Картинка добавлена, выберите блоки.');
    } catch {
      flash('Не удалось открыть картинку.');
    }
  };

  // ---------- pointer handling ----------
  const endGesture = () => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    if (g.type === 'paint' || g.type === 'move') {
      if (!g.changed) undoRef.current.pop();
      else if (levelRef.current) { emit({ ...levelRef.current }); bump(); }
    } else if (g.type === 'marquee' && levelRef.current) {
      const x1 = Math.min(g.ax, g.bx), x2 = Math.max(g.ax, g.bx), y1 = Math.min(g.ay, g.by), y2 = Math.max(g.ay, g.by);
      const k = metrics().k;
      if ((x2 - x1) * k < 8 && (y2 - y1) * k < 8) { setSel([]); return; }
      setSel(itemsOf(levelRef.current).filter((i) => i.x < x2 && i.x + i.w > x1 && i.y < y2 && i.y + i.h > y1).map((i) => i.id));
    }
  };

  const onDown = (e: RPointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const cur = levelRef.current;
    if (!cur) return;
    if (pointers.current.size === 2) {
      endGesture();
      const [a, b] = [...pointers.current.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const w = toWorld(mid.x, mid.y);
      gesture.current = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: viewRef.current.zoom, wx: w.x, wy: w.y };
      return;
    }
    if (pointers.current.size > 2) return;
    const w = toWorld(e.clientX, e.clientY);
    const t = toolRef.current;
    if (t === 'text') { void placeText(w.x, w.y); return; }
    if (t === 'hand') {
      gesture.current = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: viewRef.current.x, vy: viewRef.current.y };
    } else if (t === 'select') {
      const its = itemsOf(cur);
      const rev = [...its].reverse();
      const hitItem = rev.find((i) => i.type === 'pick' && inside(i, w.x, w.y, 6))
        ?? rev.find((i) => i.type === 'ctr' && inside(i, w.x, w.y, 4))
        ?? rev.find((i) => i.type === 'int' && inside(i, w.x, w.y, 4))
        ?? rev.find((i) => i.type === 'enemy' && inside(i, w.x, w.y, 4))
        ?? rev.find((i) => i.type === 'text' && inside(i, w.x, w.y))
        ?? rev.find((i) => i.type === 'spike' && inside(i, w.x, w.y))
        ?? rev.find((i) => i.type === 'plat' && !isFixed(i) && inside(i, w.x, w.y))
        ?? rev.find((i) => i.type === 'trig' && inside(i, w.x, w.y))
        ?? rev.find((i) => i.type === 'note' && inside(i, w.x, w.y))
        ?? rev.find((i) => i.type === 'plat' && inside(i, w.x, w.y));
      if (hitItem) {
        if (!selRef.current.has(hitItem.id)) setSel([hitItem.id]);
        const refs = its.filter((i) => selRef.current.has(i.id)).map((i) => {
          const o = i.ref as { x: number; y: number };
          return { o, ox: o.x, oy: o.y };
        });
        pushHistory();
        gesture.current = { type: 'move', sx: w.x, sy: w.y, refs, changed: false };
      } else {
        setSel([]);
        gesture.current = { type: 'marquee', ax: w.x, ay: w.y, bx: w.x, by: w.y };
      }
    } else {
      pushHistory();
      const changed = paintAt(w.x, w.y);
      gesture.current = { type: 'paint', changed };
    }
  };

  const onMove = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g) return;
    if (g.type === 'pinch' && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      viewRef.current.zoom = clampZoom(g.z0 * (Math.hypot(a.x - b.x, a.y - b.y) / g.d0));
      const { b: rect, k } = metrics();
      viewRef.current.x = g.wx - (mid.x - rect.left) / k;
      viewRef.current.y = g.wy - (mid.y - rect.top) / k;
      clampView();
      return;
    }
    if (g.type === 'pan') {
      const { k } = metrics();
      viewRef.current.x = g.vx - (e.clientX - g.sx) / k;
      viewRef.current.y = g.vy - (e.clientY - g.sy) / k;
      clampView();
      return;
    }
    const w = toWorld(e.clientX, e.clientY);
    if (g.type === 'marquee') { g.bx = w.x; g.by = w.y; return; }
    if (g.type === 'move') {
      const dx = Math.round((w.x - g.sx) / GRID) * GRID;
      const dy = Math.round((w.y - g.sy) / GRID) * GRID;
      for (const r of g.refs) { r.o.x = r.ox + dx; r.o.y = r.oy + dy; }
      if (dx !== 0 || dy !== 0) g.changed = true;
      return;
    }
    if (g.type === 'paint' && !['start', 'checkpoint', 'exit', 'trigger', 'notice', 'counter', 'button', 'lever', 'patrol', 'guard', 'drone'].includes(toolRef.current)) {
      if (paintAt(w.x, w.y)) g.changed = true;
    }
  };

  const onUp = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (g?.type === 'pinch') {
      gesture.current = pointers.current.size === 0 ? null : { type: 'idle' };
      bump();
      return;
    }
    if (g?.type === 'idle') { if (pointers.current.size === 0) gesture.current = null; return; }
    endGesture();
  };

  // ---------- rendering ----------
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      const lvl = levelRef.current;
      if (!canvas || !lvl) return;
      const b = canvas.getBoundingClientRect();
      if (!b.width || !b.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(b.width * dpr) || canvas.height !== Math.round(b.height * dpr)) {
        canvas.width = Math.round(b.width * dpr);
        canvas.height = Math.round(b.height * dpr);
        clampView();
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const v = viewRef.current;
      const k = (b.height / VIEW_H) * v.zoom;
      const vw = b.width / k;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#0c1112';
      ctx.fillRect(0, 0, b.width, b.height);
      ctx.setTransform(dpr * k, 0, 0, dpr * k, -v.x * dpr * k, -v.y * dpr * k);
      const extra = lvl.extraHeight ?? 0;
      ctx.fillStyle = '#141b1c';
      ctx.fillRect(0, -extra, lvl.worldWidth, VIEW_H + extra);
      const bgImg = getImg(lvl.bg ? lvl.images?.[lvl.bg] : undefined);
      if (bgImg) {
        const tileW = bgImg.naturalWidth * (VIEW_H / bgImg.naturalHeight);
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, lvl.worldWidth, VIEW_H); ctx.clip();
        for (let bx = Math.floor(v.x / tileW) * tileW; bx < v.x + vw; bx += tileW) ctx.drawImage(bgImg, bx, 0, tileW + 1, VIEW_H);
        ctx.fillStyle = 'rgba(8,12,13,.35)'; ctx.fillRect(0, 0, lvl.worldWidth, VIEW_H);
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(156,182,168,.10)';
      ctx.lineWidth = 1 / k;
      ctx.beginPath();
      const gx0 = Math.max(0, Math.floor(v.x / GRID) * GRID), gx1 = Math.min(lvl.worldWidth, v.x + vw);
      for (let gx = gx0; gx <= gx1; gx += GRID) { ctx.moveTo(gx, -extra); ctx.lineTo(gx, VIEW_H); }
      for (let gy = FLOOR_Y - Math.ceil((FLOOR_Y + extra) / GRID) * GRID; gy <= VIEW_H; gy += GRID) { ctx.moveTo(0, gy); ctx.lineTo(lvl.worldWidth, gy); }
      ctx.stroke();
      const fills: Record<GamePlatform['kind'], string> = { ground: '#2b3537', platform: '#41605f', block: '#5b6b6e', half: '#6a7e75', sbb: 'rgba(48,255,128,.35)', fragile: '#8a989b', crumble: '#8d7466', turret: '#243033', door: '#7b878a', crate: '#7a5a34', pipe: '#8da0a5', crane: '#42535a' };
      const labels: Partial<Record<GamePlatform['kind'], string>> = { sbb: 'СББ', fragile: 'ХРУП', crumble: 'ОЧ.ХРУП', turret: 'ТУР', door: 'ДВЕРЬ', crate: 'КОР', pipe: 'ТРУБА', crane: 'КРАН' };
      for (const p of lvl.platforms) {
        if (p.x + p.width < v.x || p.x > v.x + vw) continue;
        const skin = getImg(p.skin ? lvl.images?.[p.skin] : undefined);
        if (skin) {
          drawTiled(ctx, skin, p.x, p.y, p.width, p.height, v.x, v.x + vw);
          if (p.color) { ctx.globalAlpha = .4; ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.width, p.height); ctx.globalAlpha = 1; }
        } else {
          ctx.fillStyle = p.color ?? fills[p.kind];
          ctx.fillRect(p.x, p.y, p.width, p.height);
          ctx.fillStyle = '#9fb3aa';
          ctx.fillRect(p.x, p.y, p.width, Math.min(3, p.height));
        }
        ctx.strokeStyle = p.kind === 'sbb' ? '#4dff9a' : 'rgba(0,0,0,.35)';
        ctx.lineWidth = 1 / k;
        ctx.strokeRect(p.x + .5 / k, p.y + .5 / k, p.width - 1 / k, Math.min(p.height, 200) - 1 / k);
        const tag = labels[p.kind];
        if (tag) {
          ctx.save();
          ctx.fillStyle = p.kind === 'sbb' ? '#d2ffe3' : '#eef3ee';
          ctx.font = `bold ${9 / k}px sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.translate(p.x + p.width / 2, p.y + Math.min(p.height, 200) / 2);
          if (p.height > p.width) ctx.rotate(-Math.PI / 2);
          ctx.fillText(tag, 0, 0);
          ctx.restore();
        }
      }
      for (const sp of lvl.spikes) { if (sp.x + sp.width >= v.x && sp.x <= v.x + vw) drawSpike(ctx, sp); }
      for (const pk of lvl.pickups) {
        ctx.fillStyle = pk.color ?? '#65e4df';
        ctx.beginPath();
        ctx.moveTo(pk.x, pk.y - 10); ctx.lineTo(pk.x + 9, pk.y); ctx.lineTo(pk.x, pk.y + 10); ctx.lineTo(pk.x - 9, pk.y);
        ctx.fill();
      }
      for (const t of lvl.texts ?? []) drawText(ctx, t.text, t.x, t.y, t.size, t.color);
      // triggers: amber zones with a label and dashed links to the objects they control
      const sel0 = selRef.current;
      const objectsByGroup = (g: string) => itemsOf(lvl).filter((i) => i.type !== 'trig' && (i.ref as { group?: string }).group === g);
      const trigNo = new Map((lvl.triggers ?? []).map((t, i) => [t.id, i + 1]));
      for (const t of lvl.triggers ?? []) {
        const chosen = sel0.has(t.id);
        ctx.fillStyle = 'rgba(255,209,102,.16)'; ctx.fillRect(t.x, t.y, t.width, t.height);
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = (chosen ? 2.5 : 1.5) / k; ctx.setLineDash([5 / k, 4 / k]);
        ctx.strokeRect(t.x, t.y, t.width, t.height); ctx.setLineDash([]);
        ctx.fillStyle = '#ffd166'; ctx.font = `bold ${11 / k}px sans-serif`;
        ctx.fillText(`№${trigNo.get(t.id)} ⚡ ${ACTION_LABEL[t.action] ?? t.action} → ${t.target || '?'}`, t.x + 2 / k, t.y - 4 / k);
        if (t.target) {
          ctx.strokeStyle = chosen ? 'rgba(255,209,102,.9)' : 'rgba(255,209,102,.3)'; ctx.lineWidth = 1.5 / k; ctx.setLineDash([3 / k, 5 / k]);
          for (const o of objectsByGroup(t.target)) {
            ctx.beginPath(); ctx.moveTo(t.x + t.width / 2, t.y + t.height / 2); ctx.lineTo(o.x + o.w / 2, o.y + Math.min(o.h, 48) / 2); ctx.stroke();
          }
          ctx.setLineDash([]);
        }
      }
      // group tags
      ctx.font = `bold ${10 / k}px sans-serif`;
      for (const it of itemsOf(lvl)) {
        const g = it.type === 'trig' ? '' : (it.ref as { group?: string }).group;
        if (!g || it.x + it.w < v.x || it.x > v.x + vw) continue;
        const tw = ctx.measureText(`#${g}`).width;
        ctx.fillStyle = 'rgba(8,12,13,.8)'; ctx.fillRect(it.x, it.y - 13 / k, tw + 6 / k, 12 / k);
        ctx.fillStyle = '#ffd166'; ctx.fillText(`#${g}`, it.x + 3 / k, it.y - 3 / k);
      }
      for (const en of lvl.enemies ?? []) {
        const chosen = sel0.has(en.id);
        const col = en.kind === 'patrol' ? '#ff8a5c' : en.kind === 'guard' ? '#5cb0ff' : '#7dffa0';
        ctx.lineWidth = (chosen ? 2.5 : 1.5) / k;
        if (en.kind === 'drone') {
          const rh = en.roomH ?? 150;
          ctx.fillStyle = 'rgba(125,255,160,.08)'; ctx.fillRect(en.x - en.range, en.y - rh, en.range * 2, rh * 2);
          ctx.strokeStyle = col; ctx.setLineDash([5 / k, 4 / k]); ctx.strokeRect(en.x - en.range, en.y - rh, en.range * 2, rh * 2); ctx.setLineDash([]);
          ctx.fillStyle = col; ctx.fillRect(en.x - 15, en.y - 10, 30, 20);
        } else {
          const s = ENEMY_SIZE[en.kind];
          const cxm = en.x + s.w / 2;
          ctx.fillStyle = en.kind === 'patrol' ? 'rgba(255,138,92,.12)' : 'rgba(92,176,255,.1)';
          if (en.kind === 'patrol') ctx.fillRect(cxm - en.range, en.y, en.range * 2, s.h);
          else ctx.fillRect(en.facing > 0 ? cxm : cxm - en.range, en.y - 30, en.range, s.h + 60);
          ctx.strokeStyle = col; ctx.setLineDash([5 / k, 4 / k]);
          if (en.kind === 'patrol') ctx.strokeRect(cxm - en.range, en.y, en.range * 2, s.h); else ctx.strokeRect(en.facing > 0 ? cxm : cxm - en.range, en.y - 30, en.range, s.h + 60);
          ctx.setLineDash([]);
          ctx.fillStyle = col; ctx.fillRect(en.x, en.y, s.w, s.h);
          ctx.fillStyle = '#10181a'; ctx.fillRect(en.facing > 0 ? en.x + s.w - 10 : en.x + 2, en.y + 8, 8, 5);
        }
        ctx.fillStyle = '#10181a'; ctx.font = `bold ${9 / k}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(en.kind === 'patrol' ? 'ПАТ' : en.kind === 'guard' ? 'ОХР' : 'ДРОН', en.kind === 'drone' ? en.x : en.x + ENEMY_SIZE[en.kind].w / 2, en.kind === 'drone' ? en.y : en.y + ENEMY_SIZE[en.kind].h / 2);
        ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
      }
      for (const it of lvl.interactables ?? []) {
        const chosen = sel0.has(it.id);
        const s = INTERACTABLE_SIZE[it.kind];
        for (const id of [it.linked, it.linkedOff]) {
          const trg = (lvl.triggers ?? []).find((t) => t.id === id);
          if (!trg) continue;
          ctx.strokeStyle = chosen ? 'rgba(200,160,255,.95)' : 'rgba(200,160,255,.4)'; ctx.lineWidth = 1.5 / k; ctx.setLineDash([3 / k, 5 / k]);
          ctx.beginPath(); ctx.moveTo(it.x + s.w / 2, it.y + s.h / 2); ctx.lineTo(trg.x + trg.width / 2, trg.y + trg.height / 2); ctx.stroke(); ctx.setLineDash([]);
        }
        ctx.fillStyle = 'rgba(200,160,255,.25)'; ctx.fillRect(it.x, it.y, s.w, s.h);
        ctx.strokeStyle = '#c8a0ff'; ctx.lineWidth = (chosen ? 2.5 : 1.5) / k; ctx.strokeRect(it.x, it.y, s.w, s.h);
        ctx.fillStyle = '#e6d2ff'; ctx.font = `bold ${10 / k}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(it.kind === 'lever' ? '🕹' : '🔘', it.x + s.w / 2, it.y + s.h / 2);
        ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
      }
      for (const c of lvl.counters ?? []) {
        const chosen = sel0.has(c.id);
        const linked = (lvl.triggers ?? []).find((t) => t.id === c.linked);
        if (linked) {
          ctx.strokeStyle = chosen ? 'rgba(255,140,90,.95)' : 'rgba(255,140,90,.4)'; ctx.lineWidth = 1.5 / k; ctx.setLineDash([3 / k, 5 / k]);
          ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(linked.x + linked.width / 2, linked.y + linked.height / 2); ctx.stroke(); ctx.setLineDash([]);
        }
        if (c.kind === 'time' && c.zw !== undefined && c.zh !== undefined) {
          ctx.fillStyle = 'rgba(255,140,90,.1)'; ctx.fillRect(c.x - c.zw / 2, c.y - c.zh / 2, c.zw, c.zh);
          ctx.strokeStyle = '#ff8c5a'; ctx.lineWidth = (chosen ? 2.5 : 1.5) / k; ctx.setLineDash([5 / k, 4 / k]);
          ctx.strokeRect(c.x - c.zw / 2, c.y - c.zh / 2, c.zw, c.zh); ctx.setLineDash([]);
        }
        ctx.fillStyle = 'rgba(255,140,90,.2)'; ctx.fillRect(c.x - 18, c.y - 18, 36, 36);
        ctx.strokeStyle = '#ff8c5a'; ctx.lineWidth = (chosen ? 2.5 : 1.5) / k; ctx.strokeRect(c.x - 18, c.y - 18, 36, 36);
        ctx.fillStyle = '#ffb08a'; ctx.font = `bold ${11 / k}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(`${c.kind === 'kills' ? '☠' : c.kind === 'time' ? '⏱' : '◆'}${c.count}`, c.x, c.y);
        ctx.fillText(linked ? `→№${(lvl.triggers ?? []).indexOf(linked) + 1}` : 'нет цели', c.x, c.y + 28 / k);
        ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
      }
      for (const n of lvl.notices ?? []) {
        const chosen = sel0.has(n.id);
        ctx.fillStyle = 'rgba(110,200,255,.13)'; ctx.fillRect(n.x, n.y, n.width, n.height);
        ctx.strokeStyle = '#6ec8ff'; ctx.lineWidth = (chosen ? 2.5 : 1.5) / k; ctx.setLineDash([5 / k, 4 / k]);
        ctx.strokeRect(n.x, n.y, n.width, n.height); ctx.setLineDash([]);
        ctx.fillStyle = '#6ec8ff'; ctx.font = `bold ${11 / k}px sans-serif`;
        ctx.fillText(`${n.kind === 'hint' ? '💡' : '📍'} ${n.title}`, n.x + 2 / k, n.y - 4 / k);
      }
      const marker = (x: number, y: number, w: number, h: number, color: string, text: string) => {
        ctx.globalAlpha = .35; ctx.fillStyle = color; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1;
        ctx.strokeStyle = color; ctx.lineWidth = 2 / k; ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = color; ctx.font = 'bold 11px sans-serif'; ctx.fillText(text, x, y - 5);
      };
      marker(lvl.start.x, lvl.start.y - 48, 32, 48, '#7dff9b', 'СТАРТ');
      if (lvl.checkpoint) marker(lvl.checkpoint.x, lvl.checkpoint.y - 48, 32, 48, '#ffd166', 'ЧЕКПОИНТ');
      marker(lvl.exit.x, lvl.exit.y, lvl.exit.width, lvl.exit.height, '#ff7a59', 'ВЫХОД');
      ctx.strokeStyle = '#65e4df'; ctx.lineWidth = 2 / k;
      ctx.strokeRect(0, -extra, lvl.worldWidth, VIEW_H + extra);
      if (extra > 0) {
        ctx.strokeStyle = 'rgba(255,209,102,.55)'; ctx.lineWidth = 1.5 / k; ctx.setLineDash([8 / k, 6 / k]);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(lvl.worldWidth, 0); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,209,102,.8)'; ctx.font = `bold ${10 / k}px sans-serif`; ctx.fillText('обычная высота экрана', 6 / k + v.x, -4 / k);
      }
      if (selRef.current.size) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 / k; ctx.setLineDash([6 / k, 4 / k]);
        for (const it of itemsOf(lvl)) {
          if (!selRef.current.has(it.id)) continue;
          ctx.strokeRect(it.x - 1 / k, it.y - 1 / k, it.w + 2 / k, Math.min(it.h, 240) + 2 / k);
        }
        ctx.setLineDash([]);
      }
      const g = gesture.current;
      if (g?.type === 'marquee') {
        ctx.fillStyle = 'rgba(101,228,223,.15)'; ctx.strokeStyle = '#65e4df'; ctx.lineWidth = 1.5 / k;
        ctx.fillRect(Math.min(g.ax, g.bx), Math.min(g.ay, g.by), Math.abs(g.bx - g.ax), Math.abs(g.by - g.ay));
        ctx.strokeRect(Math.min(g.ax, g.bx), Math.min(g.ay, g.by), Math.abs(g.bx - g.ax), Math.abs(g.by - g.ay));
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level === null]);

  // mouse wheel zoom (needs a non-passive native listener)
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomAt(viewRef.current.zoom * Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
    };
    c.addEventListener('wheel', onWheel, { passive: false });
    return () => c.removeEventListener('wheel', onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level === null]);

  // keyboard shortcuts (desktop)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return;
      const a = actions.current;
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 'z') { e.preventDefault(); (e.shiftKey ? a.redo : a.undo)(); }
      else if ((e.ctrlKey || e.metaKey) && key === 'y') { e.preventDefault(); a.redo(); }
      else if ((e.ctrlKey || e.metaKey) && key === 'd') { e.preventDefault(); a.duplicateSel(); }
      else if (key === 'delete' || key === 'backspace') a.deleteSel();
      else if (key === 'r') (e.shiftKey ? a.rotateBack : a.rotate)();
      else if (key === 'arrowleft') a.left();
      else if (key === 'arrowright') a.right();
      else if (key === 'arrowup') a.up();
      else if (key === 'arrowdown') a.down();
      else if (key === '+' || key === '=') a.zoomIn();
      else if (key === '-') a.zoomOut();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // reset editor state when a different level is opened
  useEffect(() => {
    undoRef.current = []; redoRef.current = [];
    setSel([]);
    viewRef.current = { x: 0, y: 0, zoom: 1 };
    clampView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level?.id]);

  // ---------- save / publish / misc ----------
  const validate = (l: LevelData): string | null => {
    if (!l.name.trim()) return 'Введите название уровня.';
    if (l.exit.x > l.worldWidth) return 'Выход находится за пределами уровня.';
    if (l.platforms.length === 0) return 'Добавьте хотя бы одну платформу или землю.';
    const groups = new Set([...l.platforms, ...l.spikes, ...l.pickups, ...(l.texts ?? [])].map((o) => o.group).filter(Boolean));
    for (const i of l.interactables ?? []) {
      if (!(l.triggers ?? []).some((t) => t.id === i.linked)) return 'Кнопка или рычаг не привязан к триггеру (выберите его в свойствах).';
    }
    for (const c of l.counters ?? []) {
      if (!(l.triggers ?? []).some((t) => t.id === c.linked)) return 'Счётчик не привязан к триггеру (выберите его в свойствах).';
    }
    for (const t of l.triggers ?? []) {
      if (t.action === 'music') {
        if ((t.musicOp ?? 'play') === 'play' && !t.track) return 'У музыкального триггера не выбран трек.';
        continue;
      }
      if (!t.target) return 'У триггера не задана цель (группа).';
      if (!groups.has(t.target)) return `Триггер ссылается на группу «${t.target}», в которой нет объектов.`;
    }
    return null;
  };
  const doSave = () => {
    const cur = levelRef.current;
    if (!cur) return;
    const ok = saveDraft(cur); setDrafts(loadDrafts()); flash(ok ? 'Сохранено на этом устройстве.' : 'Не хватило места: уменьшите картинки.');
  };
  const doPublish = async () => {
    const cur = levelRef.current;
    if (!cur) return;
    const problem = validate(cur);
    if (problem) { flash(problem); return; }
    if (!(await ask('Опубликовать уровень? Он появится в меню «Уровни».'))) return;
    const ok = saveDraft(cur) && publishLevel(cur); setDrafts(loadDrafts()); flash(ok ? 'Опубликовано. Смотрите меню «Уровни».' : 'Не хватило места: уменьшите картинки.');
  };
  const doUpload = async () => {
    const cur = levelRef.current;
    if (!cur) return;
    if (!onlineEnabled()) { flash('Онлайн-сервер ещё не настроен.'); return; }
    const problem = validate(cur);
    if (problem) { flash(problem); return; }
    if (!wasTestCleared(cur)) { flash('Сначала пройдите уровень в режиме «▶ Тест» (без правок после прохождения).'); return; }
    flash(await onUpload(cur));
  };
  const doExport = async () => {
    const cur = levelRef.current;
    if (!cur) return;
    try { await navigator.clipboard.writeText(JSON.stringify(cur)); flash('JSON ОДНОГО уровня скопирован. Для сюжета нужен «Экспорт сюжета» в меню «Уровни».'); }
    catch { void show('Скопируйте JSON уровня:', JSON.stringify(cur)); }
  };
  const changeWidth = (delta: number) => {
    mutate((l) => {
      l.worldWidth = Math.max(1440, Math.min(9600, l.worldWidth + delta));
      const g0 = l.platforms.find((p) => p.id === 'g0');
      if (g0) g0.width = 1000 + l.worldWidth;
    });
    clampView();
  };
  const changeHeight = (delta: number) => {
    mutate((l) => { l.extraHeight = Math.max(0, Math.min(2400, (l.extraHeight ?? 0) + delta)); });
    clampView();
  };
  const clearAll = async () => {
    const cur = levelRef.current;
    if (!cur || !(await ask('Очистить весь уровень?'))) return;
    const fresh = blankLevel();
    mutate((l) => {
      l.platforms = [{ ...fresh.platforms[0], width: 1000 + l.worldWidth }];
      l.spikes = []; l.pickups = []; delete l.checkpoint;
      l.start = fresh.start;
      l.exit = { ...fresh.exit, x: l.worldWidth - 144 };
    });
    setSel([]);
  };

  // ---------- level list ----------
  if (!level) {
    return (
      <main className="ed-page">
        <header className="ed-bar">
          <strong>РЕДАКТОР УРОВНЕЙ</strong>
          <button className="settings-trigger" onClick={onExit}>В меню</button>
        </header>
        <div className="ed-list">
          <button className="sr-menu-button is-primary" onClick={() => onChange(blankLevel())}><span>＋</span> НОВЫЙ УРОВЕНЬ</button>
          <p className="ed-empty" style={{ margin: '6px 0 0' }}>ВСТРОЕННЫЕ УРОВНИ</p>
          {STORY_LEVELS.map((b) => (
            <div className="ed-row" key={b.id}>
              <span>{b.name} <small style={{ opacity: .6 }}>(встроенный)</small></span>
              <button className="settings-trigger" onClick={() => { const c = clone(findLevel(b.id) ?? b); onChange({ ...c, id: blankLevel().id, name: `${c.name} (копия)` }); }}>Копия</button>
              {isDev && <button className="settings-trigger" onClick={() => onChange(clone(findLevel(b.id) ?? b))}>Править оригинал</button>}
            </div>
          ))}
          <p className="ed-empty" style={{ margin: '6px 0 0' }}>МОИ ЧЕРНОВИКИ</p>
          {drafts.length === 0 && <p className="ed-empty">Сохранённых черновиков пока нет.</p>}
          {drafts.map((d) => (
            <div className="ed-row" key={d.id}>
              <span>{d.name}</span>
              <button className="settings-trigger" onClick={() => onChange(clone(d))}>Открыть</button>
              <button className="settings-trigger" onClick={async () => { if (await ask('Удалить черновик?')) { deleteDraft(d.id); setDrafts(loadDrafts()); } }}>Удалить</button>
            </div>
          ))}
        </div>
      </main>
    );
  }

  const cur = levelRef.current ?? level;
  const v = viewRef.current;
  const { vw } = metrics();
  const maxX = Math.max(0, cur.worldWidth - vw);
  const hasSel = selected.length > 0;

  return (
    <main className="ed-page">
      <header className="ed-bar">
        <button className="settings-trigger" onClick={() => setMenuOpen((o) => !o)} aria-label="Меню">☰</button>
        <input className="ed-name" value={cur.name} maxLength={40} onChange={(e) => { cur.name = e.target.value; emit({ ...cur }); }} aria-label="Название уровня" />
        <div className="ed-actions">
          <button className={`settings-trigger ${selMenuOpen ? 'is-on' : ''}`} onClick={() => { const next = !selMenuOpen; setSelMenuOpen(next); if (next) setTool('select'); }} aria-label="Действия с выделением">⬚ Действия{hasSel ? ` · ${selected.length}` : ''}</button>
          <button className="settings-trigger" onClick={() => onTest(levelRef.current ?? level)}>▶ Тест</button>
          <button className="settings-trigger" disabled={!undoRef.current.length} onClick={undo} aria-label="Отменить">↶</button>
          <button className="settings-trigger" disabled={!redoRef.current.length} onClick={redo} aria-label="Повторить">↷</button>
          <button className="settings-trigger" onClick={() => zoomCenter(0.8)} aria-label="Уменьшить">−</button>
          <button className="settings-trigger" onClick={() => { viewRef.current.zoom = 1; clampView(); bump(); }}>{Math.round(v.zoom * 100)}%</button>
          <button className="settings-trigger" onClick={() => zoomCenter(1.25)} aria-label="Увеличить">＋</button>
        </div>
      </header>
      {menuOpen && (
        <div className="ed-menu">
          <button className="settings-trigger" onClick={doSave}>Сохранить</button>
          {isDev && <button className="settings-trigger" onClick={doPublish}>Опубликовать</button>}
          <button className="settings-trigger" onClick={doExport}>JSON</button>
          <button className="settings-trigger" onClick={doUpload}>☁ Выложить в сеть</button>
          <button className="settings-trigger" onClick={selectAll}>Выбрать всё</button>
          <button className="settings-trigger" onClick={() => pickImage('bg')}>Фон: выбрать</button>
          {cur.bg && <button className="settings-trigger" onClick={() => mutate((l) => { delete l.bg; })}>Фон: убрать</button>}
          <button className="settings-trigger" onClick={() => changeHeight(-240)}>Высота −</button>
          <button className="settings-trigger" onClick={() => changeHeight(240)}>Высота ＋</button>
          <span className="ed-len">{540 + (cur.extraHeight ?? 0)}</span>
          <button className="settings-trigger" onClick={() => changeWidth(-480)}>Длина −</button>
          <button className="settings-trigger" onClick={() => changeWidth(480)}>Длина ＋</button>
          <span className="ed-len">{cur.worldWidth}</span>
          <button className="settings-trigger" onClick={clearAll}>Очистить</button>
          <button className="settings-trigger" onClick={() => { doSave(); onChange(null); setMenuOpen(false); }}>К списку</button>
          <button className="settings-trigger" onClick={onExit}>В меню</button>
        </div>
      )}
      <div className="ed-tools" role="toolbar" aria-label="Инструменты">
        {TOOLS.filter((t) => enemiesUnlocked || !['patrol', 'guard', 'drone'].includes(t.id)).map((t) => (
          <button key={t.id} className={`ed-tool ${tool === t.id ? 'is-on' : ''}`} onClick={() => { setTool(t.id); setSelMenuOpen(false); }}>{t.label}</button>
        ))}
        <button className="ed-tool" onClick={() => setPlaceRot(((placeRot + 1) % 4) as Rot)} aria-label="Поворот нового предмета">⟳ Поворот {ARROWS[placeRot]}</button>
      </div>
      {selMenuOpen && (
        <div className="ed-menu ed-selmenu" role="toolbar" aria-label="Действия с выделением">
          <span className="ed-selcount">{hasSel ? `Выбрано: ${selected.length}` : 'Выделите предметы'}</span>
          <button className="ed-tool" disabled={!hasSel} onClick={() => rotateSel(false)}>⟲ 90°</button>
          <button className="ed-tool" disabled={!hasSel} onClick={() => rotateSel(true)}>⟳ 90°</button>
          <button className="ed-tool" disabled={!hasSel} onClick={flipSel}>⇋ Зеркало</button>
          <button className="ed-tool" disabled={!hasSel} onClick={() => nudgeSel(-GRID, 0)}>◀</button>
          <button className="ed-tool" disabled={!hasSel} onClick={() => nudgeSel(0, -GRID)}>▲</button>
          <button className="ed-tool" disabled={!hasSel} onClick={() => nudgeSel(0, GRID)}>▼</button>
          <button className="ed-tool" disabled={!hasSel} onClick={() => nudgeSel(GRID, 0)}>▶</button>
          <button className="ed-tool" disabled={!hasSel} onClick={duplicateSel}>⧉ Дубль</button>
          <button className="ed-tool" disabled={!hasSel} onClick={deleteSel}>🗑 Удалить</button>
          <button className="ed-tool" onClick={selectAll}>Всё</button>
          <button className={`ed-tool ${panelOpen ? 'is-on' : ''}`} disabled={!hasSel} onClick={() => setPanelOpen((o) => !o)}>⚙ Свойства</button>
        </div>
      )}
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg" hidden onChange={onFile} />
      <canvas ref={canvasRef} className="ed-canvas" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
      {panelOpen && hasSel && (
        <EditorPanel
          key={selected.join(',')}
          level={cur}
          selIds={selected}
          onApply={mutate}
          onPickImage={pickImage}
          onClose={() => setPanelOpen(false)}
        />
      )}
      <footer className="ed-foot">
        <input
          type="range" className="ed-scroll" min={0} max={Math.max(1, Math.round(maxX))} value={Math.min(Math.round(v.x), Math.max(1, Math.round(maxX)))}
          disabled={maxX <= 0}
          onChange={(e) => { viewRef.current.x = Number(e.target.value); clampView(); bump(); }}
          aria-label="Прокрутка уровня"
        />
        {(cur.extraHeight ?? 0) > 0 && (
          <input
            type="range" className="ed-scroll" min={-(cur.extraHeight ?? 0)} max={Math.max(-(cur.extraHeight ?? 0), Math.round(VIEW_H - metrics().vh))}
            value={Math.round(Math.min(Math.max(v.y, -(cur.extraHeight ?? 0)), Math.max(-(cur.extraHeight ?? 0), VIEW_H - metrics().vh)))}
            onChange={(e) => { viewRef.current.y = Number(e.target.value); clampView(); bump(); }}
            aria-label="Прокрутка по высоте" title="Вверх / вниз"
          />
        )}
        {message && <b className="ed-msg">{message}</b>}
      </footer>
    </main>
  );
}
