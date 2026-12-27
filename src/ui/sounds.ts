/** Playing and choosing sounds in the testing area. Only for testing, except that what is chosen here goes into the game. */
import { CREDITS, SOUNDS } from './soundlist';

const STORE = 'dungeon-crawler-sounds';
interface Choice { pick?: string; note?: string }
const saved: { on: boolean; volume: number; mine: Record<string, Choice> } = { on: true, volume: 50, mine: {} };
try {
  const was = JSON.parse(localStorage.getItem(STORE) ?? 'null') as Partial<typeof saved> | null;
  if (was?.mine) Object.assign(saved, { on: was.on !== false, mine: was.mine, ...(typeof was.volume === 'number' && { volume: Math.min(100, Math.max(0, was.volume)) }) });
} catch {
  // Nothing saved, or not allowed.
}
const save = () => {
  try {
    localStorage.setItem(STORE, JSON.stringify(saved));
  } catch {
    // They can still be copied.
  }
};
const NONE = 'none of these';

let ctx: AudioContext | null = null;
let out: GainNode;
const loaded = new Map<string, Promise<AudioBuffer | null>>();
/** Squared, because that is closer to how loudness is heard. */
const gain = () => (saved.volume / 100) ** 2;
/** Browsers only allow sound after something was pressed. */
function ready(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = gain();
    out.connect(ctx.destination);
  }
  if (ctx.state !== 'running') void ctx.resume();
  return ctx;
}
const PACK = new Map(Object.values(SOUNDS).flatMap(({ pack, versions }) => (pack ? versions.map(([, file]): [string, string] => [file, pack]) : [])));
const packs = new Map<string, Promise<Record<string, string>>>();
async function get(name: string): Promise<Response> {
  const r = await fetch(`./sounds/${name}`);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return r;
}
async function bytesOf(file: string): Promise<ArrayBuffer> {
  const pack = PACK.get(file);
  if (!pack) return (await get(`${file}.mp3`)).arrayBuffer();
  let all = packs.get(pack);
  if (!all) {
    all = get(`${pack}.json`).then((r) => r.json() as Promise<Record<string, string>>);
    packs.set(pack, all);
    // Another try next time.
    all.catch(() => packs.delete(pack));
  }
  return Uint8Array.from(atob((await all)[file]!), (c) => c.charCodeAt(0)).buffer;
}
function load(file: string): Promise<AudioBuffer | null> {
  const old = loaded.get(file);
  if (old) return old;
  const now = bytesOf(file).then((b) => ready().decodeAudioData(b)).catch(() => null);
  loaded.set(file, now);
  void now.then((b) => b ?? loaded.delete(file));
  // Music is large, and nobody listens to it all at once.
  if (loaded.size > 40) loaded.delete(loaded.keys().next().value!);
  return now;
}

/** The version that plays: what was picked, or else the first. */
function versionOf(id: string): string | undefined {
  const { versions } = SOUNDS[id]!;
  const pick = saved.mine[id]?.pick;
  return pick === NONE ? undefined : (versions.find(([name]) => name === pick) ?? versions[0]!)[1];
}
export interface Playing { stop: () => void }
const playing = new Set<Playing>();
let heard = 0;
async function start(file: string, loop = false, late = 0): Promise<Playing | undefined> {
  const time = heard;
  const audio = ready();
  const asked = audio.currentTime;
  const buffer = await load(file);
  // It is over, or it took so long that it would not fit what is seen.
  if (!buffer || time !== heard || (late && audio.currentTime - asked > late)) return undefined;
  const source = audio.createBufferSource();
  const fade = audio.createGain();
  source.buffer = buffer;
  source.loop = loop;
  source.connect(fade).connect(out);
  const me: Playing = {
    stop: () => {
      playing.delete(me);
      fade.gain.setTargetAtTime(0, audio.currentTime, 0.03);
      source.stop(audio.currentTime + 0.2);
    },
  };
  source.onended = () => playing.delete(me);
  playing.add(me);
  source.start();
  return me;
}
export const cue = (id: string): Promise<Playing | undefined> => {
  const file = saved.on ? versionOf(id) : undefined;
  return file ? start(file, false, 0.25) : Promise.resolve(undefined);
};
export function hush(): void {
  heard++;
  for (const p of [...playing]) p.stop();
}
/** Has these at hand, so that they come in time. Does not wait for ever. */
export async function fetchSounds(ids: string[]): Promise<void> {
  if (!saved.on) return;
  const files = ids.flatMap((id) => versionOf(id) ?? []);
  await Promise.race([Promise.all(files.map(load)), new Promise((r) => setTimeout(r, 2500))]);
}

/** What was picked, to send on. */
function picks(): string {
  const lines = Object.entries(SOUNDS).flatMap(([id, s]) => {
    const { pick, note } = saved.mine[id] ?? {};
    return pick || note?.trim() ? [`- ${s.name}: ${pick ?? 'not picked'}${note?.trim() ? ` (note: ${note.trim()})` : ''}`] : [];
  });
  const left = Object.entries(SOUNDS).filter(([id, s]) => !s.settled && !saved.mine[id]?.pick).length;
  return ['My sound picks from the testing area', '', ...lines, '', `Still to pick: ${left}`].join('\n');
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') => {
  const e = document.createElement(tag);
  e.textContent = text;
  e.className = className;
  return e;
};
const press = (id: string, text: string, on: (b: HTMLButtonElement) => void) => {
  const b = el('button', text);
  b.type = 'button';
  b.id = id;
  b.onclick = () => on(b);
  return b;
};

/** Sound on or off, and the picks to copy. */
export function soundBar(): HTMLElement {
  const box = el('div', '', 'chips');
  const text = () => `Sound: ${saved.on ? 'on' : 'off'}`;
  const all = press('sounds-copy', 'Copy my sound picks', async (b) => {
    try {
      await navigator.clipboard.writeText(picks());
      b.textContent = 'Copied, now paste it in the chat';
    } catch {
      // Not allowed here, so it is shown to copy by hand.
      const area = box.querySelector('textarea') ?? box.appendChild(el('textarea'));
      area.readOnly = true;
      area.setAttribute('aria-label', 'My sound picks');
      area.value = picks();
      area.select();
    }
  });
  box.append(press('sounds-on', text(), (b) => {
    saved.on = !saved.on;
    save();
    hush();
    if (saved.on) ready();
    b.textContent = text();
  }), all);
  const slider = el('input');
  slider.id = 'sounds-volume';
  slider.type = 'range';
  slider.max = '100';
  slider.value = String(saved.volume);
  slider.oninput = () => {
    saved.volume = Number(slider.value);
    if (ctx) out.gain.setTargetAtTime(gain(), ctx.currentTime, 0.02);
  };
  slider.onchange = save;
  const label = el('label', 'Volume', 'volume');
  label.append(slider);
  box.append(label);
  return box;
}

/** The versions of these sounds, to hear and to choose from. */
export function soundRows(ids: string[]): HTMLElement[] {
  return ids.map((id) => {
    const { name, loop, settled, versions } = SOUNDS[id]!;
    const box = el('div', '', 'sound');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', name);
    const chips = el('div', '', 'chips');
    const mine = () => (saved.mine[id] ??= {});
    let going: Playing | undefined;
    const show = () => [...chips.children].forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === saved.mine[id]?.pick || (!!settled && b.textContent !== 'None' && !saved.mine[id]?.pick) || (b.textContent === 'None' && saved.mine[id]?.pick === NONE))));
    const note = el('input');
    note.id = `note-${id}`;
    note.maxLength = 300;
    note.placeholder = 'What should be different?';
    note.setAttribute('aria-label', `Note about: ${name}`);
    note.value = saved.mine[id]?.note ?? '';
    note.hidden = !note.value && saved.mine[id]?.pick !== NONE;
    note.oninput = () => {
      mine().note = note.value;
      save();
    };
    versions.forEach(([version, file], i) => chips.append(press(`sound-${id}-${i}`, version, async () => {
      const again = loop && going && saved.mine[id]?.pick === version && playing.has(going);
      hush();
      going = undefined;
      mine().pick = version;
      save();
      show();
      if (!again) going = await start(file, loop);
    })));
    chips.append(press(`sound-${id}-none`, 'None', () => {
      hush();
      mine().pick = NONE;
      note.hidden = false;
      save();
      show();
    }), press(`sound-${id}-note`, 'Note', () => {
      note.hidden = false;
      note.focus();
    }));
    show();
    box.append(el('b', settled ? `${name} (picked before)` : name), chips, note);
    return box;
  });
}

export function soundCredits(): HTMLElement {
  const box = el('details');
  const list = el('ul');
  list.append(...CREDITS.map((c) => el('li', c)));
  box.append(el('summary', 'Who made the recordings'), el('p', 'These are used under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) and were changed. The rest are in the public domain.'), list);
  return box;
}
