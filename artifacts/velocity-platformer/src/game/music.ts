// Background music player driven by music triggers. Put .mp3 / .ogg / .wav files into src/assets/music
// and they show up in the editor's music trigger automatically.
const urls = (import.meta as unknown as { glob: (p: string, o: object) => Record<string, string> }).glob("../assets/music/*.{mp3,ogg,wav,m4a}", {
  eager: true,
  query: "?url",
  import: "default",
});
const tracks: Record<string, string> = {};
for (const [path, url] of Object.entries(urls)) tracks[path.split("/").pop()!] = url;

export const musicTrackNames = (): string[] => Object.keys(tracks).sort();

let audio: HTMLAudioElement | null = null;
let current = "";
let level = 0.8; // 0..1 chosen by the music trigger
let ramp = 0;

function userVolume(): number {
  const read = (key: string, fallback: number) => {
    try { return Number(localStorage.getItem(key) ?? fallback) / 100; } catch { return fallback / 100; }
  };
  return Math.max(0, Math.min(1, read("sr-master-volume", 80) * read("sr-music-volume", 70)));
}

function fadeTo(target: number, seconds: number, done?: () => void) {
  window.clearInterval(ramp);
  const el = audio;
  if (!el) return;
  if (seconds <= 0.02) {
    el.volume = Math.max(0, Math.min(1, target));
    done?.();
    return;
  }
  const from = el.volume;
  const start = performance.now();
  ramp = window.setInterval(() => {
    const k = Math.min(1, (performance.now() - start) / (seconds * 1000));
    el.volume = Math.max(0, Math.min(1, from + (target - from) * k));
    if (k >= 1) { window.clearInterval(ramp); done?.(); }
  }, 40);
}

export function stopMusic(): void {
  window.clearInterval(ramp);
  if (audio) { audio.pause(); audio = null; }
  current = "";
}

/** Called when the volume sliders in Settings move. */
export function refreshMusicVolume(): void {
  if (audio) audio.volume = Math.max(0, Math.min(1, level * userVolume()));
}

export function applyMusic(ev: { op: "play" | "stop" | "volume"; track: string; volume: number; fade: number }): void {
  if (ev.op === "stop") {
    fadeTo(0, ev.fade, stopMusic);
    return;
  }
  level = Math.max(0, Math.min(1, ev.volume / 100));
  if (ev.op === "play") {
    const url = tracks[ev.track];
    if (!url) return;
    if (!audio || current !== ev.track) {
      stopMusic();
      audio = new Audio(url);
      audio.loop = true;
      audio.volume = 0;
      current = ev.track;
      void audio.play().catch(() => { /* the browser may block sound until the first tap */ });
    }
  }
  fadeTo(level * userVolume(), ev.fade);
}
