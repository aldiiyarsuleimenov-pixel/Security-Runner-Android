import { useState } from 'react';
import type { LevelCounter, LevelData, LevelEnemy, LevelInteractable, LevelNotice, LevelTrigger, TriggerAction } from './game/levels';
import { musicTrackNames } from './game/music';
import { GRID } from './game/levels';

const SWATCHES = ['#ff7a59', '#ffd166', '#7dff9b', '#65e4df', '#59b9ff', '#b48cff', '#ff6fb1', '#eff3dd', '#6a7e75', '#202a2c'];
const ACTIONS: Array<{ id: TriggerAction; label: string }> = [
  { id: 'move', label: '⇄ Двигать' },
  { id: 'rotate', label: '⟳ Вращать' },
  { id: 'hide', label: '◌ Спрятать' },
  { id: 'show', label: '● Показать' },
  { id: 'color', label: '◐ Цвет' },
  { id: 'drop', label: '⬇ Уронить' },
  { id: 'tip', label: '↷ Опрокинуть' },
  { id: 'music', label: '♪ Музыка' },
];

interface Props {
  level: LevelData;
  selIds: string[];
  onApply: (fn: (l: LevelData) => void) => void;
  onPickImage: (target: 'skin' | 'bg') => void;
  onClose: () => void;
}

/** Free-typing number input (no upper limit); a value is applied as soon as it is a valid number. */
function NumField({ label, value, step = 0.1, min, onCommit }: { label: string; value: number; step?: number; min?: number; onCommit: (n: number) => void }) {
  const [text, setText] = useState(String(value));
  return (
    <div className="ed-field">
      <span>{label}</span>
      <input
        type="number" inputMode="decimal" step={step} min={min} value={text}
        onChange={(e) => {
          setText(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value.trim() !== '' && Number.isFinite(n) && (min === undefined || n >= min)) onCommit(n);
        }}
      />
    </div>
  );
}

const DURATION_LABEL: Record<TriggerAction, string> = {
  move: 'Время движения, с',
  rotate: 'Время поворота, с',
  hide: 'Плавное исчезновение, с (0 = сразу)',
  show: 'Плавное появление, с (0 = сразу)',
  color: 'Плавная смена цвета, с (0 = сразу)',
  drop: 'Время, с',
  tip: 'Время падения, с (0 = сразу)',
  music: 'Плавность включения / выключения, с',
};

/** Properties of the current selection: group tag, colour, texture, text and trigger settings. */
export default function EditorPanel({ level, selIds, onApply, onPickImage, onClose }: Props) {
  const ids = new Set(selIds);
  const plats = level.platforms.filter((p) => ids.has(p.id));
  const spikes = level.spikes.filter((s) => ids.has(s.id));
  const picks = level.pickups.filter((k) => ids.has(k.id));
  const texts = (level.texts ?? []).filter((t) => ids.has(t.id));
  const trigs = (level.triggers ?? []).filter((t) => ids.has(t.id));
  const notes = (level.notices ?? []).filter((n) => ids.has(n.id));
  const ctrs = (level.counters ?? []).filter((c) => ids.has(c.id));
  const ints = (level.interactables ?? []).filter((i) => ids.has(i.id));
  const doors = plats.filter((p) => p.kind === 'door');
  const robots = (level.enemies ?? []).filter((e) => ids.has(e.id));
  const groupable = plats.length + spikes.length + picks.length + texts.length;
  const firstGroup = [...plats, ...spikes, ...picks, ...texts].find((o) => o.group)?.group ?? '';
  const t0 = trigs[0];

  const [group, setGroup] = useState(firstGroup);
  const [target, setTarget] = useState(t0?.target ?? '');
  const [textValue, setTextValue] = useState(texts[0]?.text ?? '');
  const [noteTitle, setNoteTitle] = useState(notes[0]?.title ?? '');
  const [noteText, setNoteText] = useState(notes[0]?.text ?? '');

  const forObjects = (fn: (o: { group?: string; color?: string }) => void) =>
    onApply((l) => {
      for (const o of [...l.platforms, ...l.spikes, ...l.pickups, ...(l.texts ?? [])]) if (ids.has(o.id)) fn(o);
    });
  const forTriggers = (fn: (t: LevelTrigger) => void) =>
    onApply((l) => { for (const t of l.triggers ?? []) if (ids.has(t.id)) fn(t); });
  const forRobots = (fn: (e: LevelEnemy) => void) =>
    onApply((l) => { for (const e of l.enemies ?? []) if (ids.has(e.id)) fn(e); });
  const forInts = (fn: (i: LevelInteractable) => void) =>
    onApply((l) => { for (const i of l.interactables ?? []) if (ids.has(i.id)) fn(i); });
  const forCtrs = (fn: (c: LevelCounter) => void) =>
    onApply((l) => { for (const c of l.counters ?? []) if (ids.has(c.id)) fn(c); });
  const forNotes = (fn: (n: LevelNotice) => void) =>
    onApply((l) => { for (const n of l.notices ?? []) if (ids.has(n.id)) fn(n); });
  const stepper = (label: string, value: string, minus: () => void, plus: () => void) => (
    <div className="ed-field">
      <span>{label}</span>
      <button className="ed-tool" onClick={minus}>−</button>
      <b>{value}</b>
      <button className="ed-tool" onClick={plus}>＋</button>
    </div>
  );
  const swatchRow = (apply: (c: string) => void, reset?: () => void) => (
    <div className="ed-swatches">
      {SWATCHES.map((c) => (
        <button key={c} className="ed-swatch" style={{ background: c }} onClick={() => apply(c)} aria-label={`Цвет ${c}`} />
      ))}
      {reset && <button className="ed-tool" onClick={reset}>Сброс</button>}
    </div>
  );

  return (
    <section className="ed-panel" aria-label="Свойства">
      <div className="ed-panel-head">
        <strong>Свойства · {selIds.length}</strong>
        <button className="ed-tool" onClick={onClose}>✕ Закрыть</button>
      </div>

      {groupable > 0 && (
        <>
          <div className="ed-field">
            <span>Группа</span>
            <input value={group} maxLength={16} placeholder="например A" onChange={(e) => setGroup(e.target.value)} />
            <button className="ed-tool" onClick={() => { const g = group.trim(); forObjects((o) => { o.group = g || undefined; }); }}>✓</button>
          </div>
          <div className="ed-hint">Триггер действует на все объекты с такой же группой.</div>
          <div className="ed-field"><span>Цвет</span></div>
          {swatchRow(
            (c) => forObjects((o) => { o.color = c; }),
            () => forObjects((o) => { if ('text' in o) o.color = '#eff3dd'; else delete o.color; }),
          )}
        </>
      )}

      {plats.length > 0 && (
        <>
          <div className="ed-field"><span>Текстура блока (PNG / JPG)</span></div>
          <div className="ed-swatches">
            <button className="ed-tool" onClick={() => onPickImage('skin')}>📁 Загрузить…</button>
            {Object.entries(level.images ?? {}).map(([id, url]) => (
              <button
                key={id} className="ed-swatch ed-thumb" style={{ backgroundImage: `url(${url})` }} aria-label="Применить текстуру"
                onClick={() => onApply((l) => { for (const p of l.platforms) if (ids.has(p.id)) p.skin = id; })}
              />
            ))}
            <button className="ed-tool" onClick={() => onApply((l) => { for (const p of l.platforms) if (ids.has(p.id)) delete p.skin; })}>Без текстуры</button>
          </div>
        </>
      )}

      {texts.length > 0 && (
        <>
          <div className="ed-field">
            <span>Текст</span>
            <textarea rows={2} value={textValue} onChange={(e) => setTextValue(e.target.value)} />
            <button className="ed-tool" onClick={() => onApply((l) => { for (const t of l.texts ?? []) if (ids.has(t.id)) t.text = textValue; })}>✓</button>
          </div>
          {stepper('Размер', String(texts[0].size),
            () => onApply((l) => { for (const t of l.texts ?? []) if (ids.has(t.id)) t.size = Math.max(10, t.size - 4); }),
            () => onApply((l) => { for (const t of l.texts ?? []) if (ids.has(t.id)) t.size = Math.min(64, t.size + 4); }))}
        </>
      )}

      {robots[0] && (
        <>
          <NumField
            label={robots[0].kind === 'patrol' ? 'Дальность патруля, клеток (в каждую сторону)' : robots[0].kind === 'guard' ? 'Дальность обзора, клеток' : 'Полуширина комнаты, клеток'}
            value={robots[0].range / GRID} min={1} step={1} onCommit={(n) => forRobots((e) => { e.range = Math.max(1, Math.round(n)) * GRID; })}
          />
          {robots[0].kind === 'drone' && (
            <NumField label="Полувысота комнаты, клеток" value={(robots[0].roomH ?? 150) / GRID} min={1} step={1} onCommit={(n) => forRobots((e) => { e.roomH = Math.max(1, Math.round(n)) * GRID; })} />
          )}
          {robots[0].kind !== 'drone' && (
            <div className="ed-field">
              <span>Смотрит</span>
              <button className={`ed-tool ${robots[0].facing < 0 ? 'is-on' : ''}`} onClick={() => forRobots((e) => { e.facing = -1; })}>← влево</button>
              <button className={`ed-tool ${robots[0].facing > 0 ? 'is-on' : ''}`} onClick={() => forRobots((e) => { e.facing = 1; })}>вправо →</button>
            </div>
          )}
          <div className="ed-hint">
            {robots[0].kind === 'patrol' && 'Патрулирует участок. Заметив игрока, поднимает тревогу и стреляет из пистолета (25 урона, выстрел раз в 2 секунды).'}
            {robots[0].kind === 'guard' && 'Стоит на месте, зона обзора невидима. Заметив игрока, поднимает тревогу, вызывает отряд бойцов и бьёт тазером (оглушение 3 секунды).'}
            {robots[0].kind === 'drone' && 'Появляется, когда игрок входит в комнату, и бросает ЭМИ-гранаты (оглушение 2 секунды). Роботов уничтожают рывком, ударом по земле и (позже) мечом.'}
          </div>
        </>
      )}

      {doors.length > 0 && (
        <>
          <div className="ed-field">
            <span>Дверь</span>
            <button className={`ed-tool ${!doors[0].locked ? 'is-on' : ''}`} onClick={() => onApply((l) => { for (const p of l.platforms) if (ids.has(p.id) && p.kind === 'door') delete p.locked; })}>Открывается кнопкой действия</button>
            <button className={`ed-tool ${doors[0].locked ? 'is-on' : ''}`} onClick={() => onApply((l) => { for (const p of l.platforms) if (ids.has(p.id) && p.kind === 'door') p.locked = true; })}>Заперта (только триггер)</button>
          </div>
          <div className="ed-hint">Чтобы дверью управлял рычаг или кнопка, задайте ей группу и сделайте триггер «Спрятать» / «Показать» на эту группу.</div>
        </>
      )}

      {ints[0] && (
        <>
          <div className="ed-field"><span>{ints[0].kind === 'lever' ? 'Рычаг ВКЛ → триггер' : 'Кнопка → триггер'}</span></div>
          <div className="ed-swatches">
            {(level.triggers ?? []).length === 0 && <span className="ed-hint">Сначала поставьте триггер ⚡: кнопка и рычаг запускают его.</span>}
            {(level.triggers ?? []).map((t, i) => (
              <button key={t.id} className={`ed-tool ${ints[0].linked === t.id ? 'is-on' : ''}`} onClick={() => forInts((x) => { x.linked = t.id; })}>№{i + 1} {t.action} → {t.target || '?'}</button>
            ))}
          </div>
          {ints[0].kind === 'lever' && (
            <>
              <div className="ed-field"><span>Рычаг ВЫКЛ → триггер</span></div>
              <div className="ed-swatches">
                <button className={`ed-tool ${!ints[0].linkedOff ? 'is-on' : ''}`} onClick={() => forInts((x) => { delete x.linkedOff; })}>Ничего</button>
                {(level.triggers ?? []).map((t, i) => (
                  <button key={t.id} className={`ed-tool ${ints[0].linkedOff === t.id ? 'is-on' : ''}`} onClick={() => forInts((x) => { x.linkedOff = t.id; })}>№{i + 1} {t.action} → {t.target || '?'}</button>
                ))}
              </div>
            </>
          )}
          {ints[0].kind === 'button' && (
            <div className="ed-field">
              <span>Нажатий</span>
              <button className={`ed-tool ${ints[0].once ? 'is-on' : ''}`} onClick={() => forInts((x) => { x.once = true; })}>1 раз</button>
              <button className={`ed-tool ${!ints[0].once ? 'is-on' : ''}`} onClick={() => forInts((x) => { x.once = false; })}>много раз</button>
            </div>
          )}
          <div className="ed-hint">Игрок подходит и нажимает кнопку «Действие» (E на клавиатуре).</div>
        </>
      )}

      {ctrs[0] && (
        <>
          <div className="ed-field">
            <span>Считает</span>
            <button className={`ed-tool ${ctrs[0].kind === 'kills' ? 'is-on' : ''}`} onClick={() => forCtrs((c) => { c.kind = 'kills'; })}>☠ Убийства</button>
            <button className={`ed-tool ${ctrs[0].kind === 'time' ? 'is-on' : ''}`} onClick={() => forCtrs((c) => { c.kind = 'time'; if (c.zw === undefined) c.zw = GRID * 4; if (c.zh === undefined) c.zh = GRID * 4; })}>⏱ Время</button>
            <button className={`ed-tool ${ctrs[0].kind === 'shards' ? 'is-on' : ''}`} onClick={() => forCtrs((c) => { c.kind = 'shards'; })}>◆ Осколки</button>
          </div>
          <NumField
            label={ctrs[0].kind === 'kills' ? 'Сколько убийств' : ctrs[0].kind === 'time' ? (ctrs[0].zw !== undefined ? 'Секунд после входа в зону' : 'Секунд от начала забега') : 'Сколько осколков'}
            value={ctrs[0].count} min={1} step={ctrs[0].kind === 'time' ? 0.5 : 1} onCommit={(n) => forCtrs((c) => { c.count = n; })}
          />
          {ctrs[0].kind === 'time' && ctrs[0].zw !== undefined && ctrs[0].zh !== undefined && (
            <>
              <div className="ed-hint">Отсчёт начнётся, когда игрок войдёт в оранжевую зону, и идёт дальше, даже если он выйдет.</div>
              {stepper('Зона: ширина', String(ctrs[0].zw / GRID),
                () => forCtrs((c) => { c.zw = Math.max(GRID, (c.zw ?? GRID * 4) - GRID); }), () => forCtrs((c) => { c.zw = (c.zw ?? GRID * 4) + GRID; }))}
              {stepper('Зона: высота', String(ctrs[0].zh / GRID),
                () => forCtrs((c) => { c.zh = Math.max(GRID, (c.zh ?? GRID * 4) - GRID); }), () => forCtrs((c) => { c.zh = (c.zh ?? GRID * 4) + GRID; }))}
            </>
          )}
          <div className="ed-field"><span>Активирует триггер</span></div>
          <div className="ed-swatches">
            {(level.triggers ?? []).length === 0 && <span className="ed-hint">Сначала поставьте триггер ⚡: счётчик запускает его.</span>}
            {(level.triggers ?? []).map((t, i) => (
              <button key={t.id} className={`ed-tool ${ctrs[0].linked === t.id ? 'is-on' : ''}`} onClick={() => forCtrs((c) => { c.linked = t.id; })}>
                №{i + 1} {t.action} → {t.target || '?'}
              </button>
            ))}
          </div>
          <div className="ed-hint">Счётчик срабатывает один раз. Привязанный триггер может стоять где угодно: его зона не нужна.</div>
        </>
      )}

      {notes[0] && (
        <>
          <div className="ed-field">
            <span>Вид надписи</span>
            <button className={`ed-tool ${notes[0].kind === 'location' ? 'is-on' : ''}`} onClick={() => forNotes((n) => { n.kind = 'location'; })}>📍 Локация</button>
            <button className={`ed-tool ${notes[0].kind === 'hint' ? 'is-on' : ''}`} onClick={() => forNotes((n) => { n.kind = 'hint'; })}>💡 Подсказка</button>
          </div>
          <div className="ed-field">
            <span>{notes[0].kind === 'hint' ? 'Заголовок' : 'Название'}</span>
            <input value={noteTitle} maxLength={40} onChange={(e) => setNoteTitle(e.target.value)} />
            <button className="ed-tool" onClick={() => forNotes((n) => { n.title = noteTitle; })}>✓</button>
          </div>
          <div className="ed-field">
            <span>{notes[0].kind === 'hint' ? 'Текст подсказки' : 'Подпись (необязательно)'}</span>
            <textarea rows={3} maxLength={300} value={noteText} onChange={(e) => setNoteText(e.target.value)} />
            <button className="ed-tool" onClick={() => forNotes((n) => { n.text = noteText; })}>✓</button>
          </div>
          <div className="ed-field">
            <span>Показывать</span>
            <button className={`ed-tool ${notes[0].once ? 'is-on' : ''}`} onClick={() => forNotes((n) => { n.once = true; })}>1 раз</button>
            <button className={`ed-tool ${!notes[0].once ? 'is-on' : ''}`} onClick={() => forNotes((n) => { n.once = false; })}>каждый вход</button>
          </div>
          <NumField label="Висит на экране, секунд" value={notes[0].duration ?? (notes[0].kind === 'hint' ? 9 : 5.2)} min={1} step={0.5} onCommit={(n) => forNotes((x) => { x.duration = n; })} />
          {stepper('Зона: ширина', String(notes[0].width / GRID),
            () => forNotes((n) => { n.width = Math.max(GRID, n.width - GRID); }), () => forNotes((n) => { n.width += GRID; }))}
          {stepper('Зона: высота', String(notes[0].height / GRID),
            () => forNotes((n) => { n.height = Math.max(GRID, n.height - GRID); }), () => forNotes((n) => { n.height += GRID; }))}
        </>
      )}

      {t0 && (
        <>
          <div className="ed-field"><span>Действие триггера</span></div>
          <div className="ed-swatches">
            {ACTIONS.map((a) => (
              <button key={a.id} className={`ed-tool ${t0.action === a.id ? 'is-on' : ''}`} onClick={() => forTriggers((t) => { t.action = a.id; })}>{a.label}</button>
            ))}
          </div>
          {t0.action !== 'music' && (
            <div className="ed-field">
              <span>Цель (группа)</span>
              <input value={target} maxLength={16} placeholder="A" onChange={(e) => setTarget(e.target.value)} />
              <button className="ed-tool" onClick={() => { const g = target.trim(); forTriggers((t) => { t.target = g; }); }}>✓</button>
            </div>
          )}
          {t0.action === 'music' && (
            <>
              <div className="ed-field">
                <span>Музыка</span>
                <button className={`ed-tool ${(t0.musicOp ?? 'play') === 'play' ? 'is-on' : ''}`} onClick={() => forTriggers((t) => { t.musicOp = 'play'; })}>▶ Включить</button>
                <button className={`ed-tool ${t0.musicOp === 'stop' ? 'is-on' : ''}`} onClick={() => forTriggers((t) => { t.musicOp = 'stop'; })}>■ Выключить</button>
                <button className={`ed-tool ${t0.musicOp === 'volume' ? 'is-on' : ''}`} onClick={() => forTriggers((t) => { t.musicOp = 'volume'; })}>🔊 Громкость</button>
              </div>
              {(t0.musicOp ?? 'play') === 'play' && (
                <>
                  <div className="ed-field"><span>Трек</span></div>
                  <div className="ed-swatches">
                    {musicTrackNames().length === 0 && <span className="ed-hint">Музыки пока нет. Положите mp3 / ogg в src/assets/music, и треки появятся здесь.</span>}
                    {musicTrackNames().map((n) => (
                      <button key={n} className={`ed-tool ${t0.track === n ? 'is-on' : ''}`} onClick={() => forTriggers((t) => { t.track = n; })}>{n}</button>
                    ))}
                  </div>
                </>
              )}
              {t0.musicOp !== 'stop' && <NumField label="Громкость, 0–100" value={t0.volume ?? 80} min={0} step={5} onCommit={(n) => forTriggers((t) => { t.volume = Math.min(100, n); })} />}
            </>
          )}
          <div className="ed-field">
            <span>Срабатывает</span>
            <button className={`ed-tool ${t0.once ? 'is-on' : ''}`} onClick={() => forTriggers((t) => { t.once = true; })}>1 раз</button>
            <button className={`ed-tool ${!t0.once ? 'is-on' : ''}`} onClick={() => forTriggers((t) => { t.once = false; })}>каждый вход</button>
          </div>
          <NumField label="Задержка, с" value={t0.delay ?? 0} min={0} onCommit={(n) => forTriggers((t) => { t.delay = n; })} />
          <NumField label={DURATION_LABEL[t0.action]} value={t0.duration} min={0} onCommit={(n) => forTriggers((t) => { t.duration = n; })} />
          {t0.action !== 'drop' && t0.action !== 'music' && t0.duration > 0 && (
            <div className="ed-field">
              <span>Скорость</span>
              <button className={`ed-tool ${(t0.ease ?? 'smooth') === 'smooth' ? 'is-on' : ''}`} onClick={() => forTriggers((t) => { t.ease = 'smooth'; })}>Плавно</button>
              <button className={`ed-tool ${t0.ease === 'linear' ? 'is-on' : ''}`} onClick={() => forTriggers((t) => { t.ease = 'linear'; })}>Равномерно</button>
            </div>
          )}
          {t0.action === 'move' && (
            <>
              <NumField label="Сдвиг по X, клеток (вправо +)" value={t0.dx / GRID} step={1} onCommit={(n) => forTriggers((t) => { t.dx = n * GRID; })} />
              <NumField label="Сдвиг по Y, клеток (вниз +)" value={t0.dy / GRID} step={1} onCommit={(n) => forTriggers((t) => { t.dy = n * GRID; })} />
            </>
          )}
          {(t0.action === 'rotate' || t0.action === 'tip') && (
            <div className="ed-field">
              <span>{t0.action === 'tip' ? 'Падает' : 'Поворот'}</span>
              <button className={`ed-tool ${t0.angle === -90 ? 'is-on' : ''}`} onClick={() => forTriggers((t) => { t.angle = -90; })}>{t0.action === 'tip' ? '← влево' : '⟲ 90°'}</button>
              <button className={`ed-tool ${t0.angle === 90 ? 'is-on' : ''}`} onClick={() => forTriggers((t) => { t.angle = 90; })}>{t0.action === 'tip' ? 'вправо →' : '⟳ 90°'}</button>
            </div>
          )}
          {t0.action === 'color' && (
            <>
              <div className="ed-field"><span>Новый цвет</span></div>
              {swatchRow((c) => forTriggers((t) => { t.color = c; }))}
            </>
          )}
          {stepper('Зона: ширина', String(t0.width / GRID),
            () => forTriggers((t) => { t.width = Math.max(GRID, t.width - GRID); }), () => forTriggers((t) => { t.width += GRID; }))}
          {stepper('Зона: высота', String(t0.height / GRID),
            () => forTriggers((t) => { t.height = Math.max(GRID, t.height - GRID); }), () => forTriggers((t) => { t.height += GRID; }))}
        </>
      )}
    </section>
  );
}
