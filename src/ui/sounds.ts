/** Playing and choosing sounds in the testing area. Only for testing, except that what is chosen here goes into the game. */
import { vary } from './cues';
import { button, copyBar, el, row, type Row } from './picking';
import { murmur } from './murmur';
import { CREDITS, SOUNDS } from './soundlist';

const STORE = 'dungeon-crawler-sounds';
/** `of` is which versions there were when it was chosen, for sounds that have been made again: see `roundOf`. */
interface Choice { pick?: string; note?: string; of?: string }
const saved: { on: boolean; volume: number; mine: Record<string, Choice>; cleared?: number } = { on: true, volume: 50, mine: {} };
try {
  const was = JSON.parse(localStorage.getItem(STORE) ?? 'null') as Partial<typeof saved> | null;
  if (was?.mine) Object.assign(saved, { cleared: was.cleared, on: was.on !== false, mine: was.mine, ...(typeof was.volume === 'number' && { volume: Math.min(100, Math.max(0, was.volume)) }) });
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
/** Counts how often the notes have been read and cleared. */
const NOTES = 2;
/** Once: every note was read on 31 December, and what is still to pick was made again after them. Whatever is written from now on stays. */
if (saved.cleared !== NOTES) {
  for (const mine of Object.values(saved.mine)) delete mine.note;
  saved.cleared = NOTES;
  save();
}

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

/** A name for the versions made since the last choice. */
const roundOf = (id: string) => SOUNDS[id]!.fresh?.[0];
/** What was picked and still counts: a version's name, or `NONE`. A pick from before a sound was made again does not, except where that one was right already. */
function pickOf(id: string): string | undefined {
  const { fresh, settled, versions } = SOUNDS[id]!;
  const { pick, of } = saved.mine[id] ?? {};
  const known = pick === NONE || versions.some(([name]) => name === pick);
  const since = !fresh || of === roundOf(id) || fresh.includes(pick!);
  if (pick && known && (since || (settled && pick !== NONE))) return pick;
  return settled ? versions[0]![0] : undefined;
}
/** Nobody has said anything yet about the versions that were made last. */
const isNew = (id: string) => !!SOUNDS[id]!.fresh && saved.mine[id]?.of !== roundOf(id) && !SOUNDS[id]!.fresh!.includes(saved.mine[id]?.pick ?? '');
/** The version that plays: what was picked, or else the first. */
function versionOf(id: string): string | undefined {
  const { versions } = SOUNDS[id]!;
  const pick = pickOf(id);
  return pick === NONE ? undefined : (versions.find(([name]) => name === pick) ?? versions[0]!)[1];
}
export interface Playing { stop: () => void; ended?: () => void }
const playing = new Set<Playing>();
let heard = 0;
async function start(file: string, { loop = false, late = 0, rate = 1, loud = 1 } = {}): Promise<Playing | undefined> {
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
  source.playbackRate.value = rate;
  fade.gain.value = loud;
  source.connect(fade).connect(out);
  const me: Playing = {
    stop: () => {
      playing.delete(me);
      fade.gain.setTargetAtTime(0, audio.currentTime, 0.03);
      source.stop(audio.currentTime + 0.2);
    },
  };
  source.onended = () => {
    playing.delete(me);
    me.ended?.();
  };
  playing.add(me);
  source.start();
  return me;
}
export const cue = (id: string): Promise<Playing | undefined> => {
  const file = versionOf(id);
  const { rate, gain: loud } = vary(id);
  return file ? start(file, { late: 0.25, rate, loud }) : Promise.resolve(undefined);
};
/** Somebody hums. Not at all if sounds are off, or before the browser allows any. */
export function hum(what: string): void {
  if (!saved.on || !saved.volume) return;
  try {
    const audio = ready();
    if (audio.state === 'running') murmur(audio, out, what);
    else void audio.resume().then(() => murmur(audio, out, what));
  } catch {
    // No sound here. The words can still be read.
  }
}
/** How many can be heard right now, for the check that it is never more than one while choosing. */
export const sounding = () => playing.size;
export function hush(): void {
  heard++;
  for (const p of [...playing]) p.stop();
}
/** Has these at hand, so that they come in time. Does not wait for ever. */
export async function fetchSounds(ids: string[]): Promise<void> {
  const files = ids.flatMap((id) => versionOf(id) ?? []);
  await Promise.race([Promise.all(files.map(load)), new Promise((r) => setTimeout(r, 2500))]);
}


/** The headings, in order, and what goes under each. The first that fits is taken. */
const HEADINGS: [title: string, fits: (id: string, pack: string) => boolean][] = [
  ['Music', (id) => /^music-|-theme$/.test(id)],
  ['What is hit', (_, pack) => pack === 'hits'],
  ['You', (id) => ['defend', 'block', 'hurt', 'down', 'catch-fire', 'burn', 'heal', 'bonus', 'trooper-step', 'stunned'].includes(id)],
  ['Weapons', (id, pack) => (pack === 'you' || pack === 'more-weapons' || id.startsWith('frag-'))],
  ['Bosses', (_, pack) => pack === 'bosses' || pack === 'more-bosses'],
  ['Your ship', (id, pack) => pack === 'ship' || id.startsWith('ship-')],
  ['Space Station', (id, pack) => pack === 'station' || pack === 'enemies' || id === 'acid'],
  ['Pirate Ship', (id, pack) => pack === 'pirate' || id.startsWith('pirate-')],
  ['Frozen Mine', (id, pack) => pack === 'mine' || id.startsWith('mine-')],
  ['Haunted Castle', (id, pack) => pack === 'castle' || id.startsWith('castle-')],
  ['Jungle Temple', (id, pack) => pack === 'jungle' || id.startsWith('jungle-')],
  ['Volcano Forge', (id, pack) => pack === 'volcano' || id.startsWith('volcano-')],
  ['Neon Rooftops', (id, pack) => pack === 'neon' || id.startsWith('neon-')],
  ['Desert Tomb', (id, pack) => pack === 'tomb' || id.startsWith('tomb-')],
  ['Rooms', () => true],
];
const ORDER = ['You', 'Weapons', 'What is hit', 'Your ship', 'Space Station', 'Pirate Ship', 'Frozen Mine', 'Haunted Castle', 'Jungle Temple', 'Volcano Forge', 'Neon Rooftops', 'Desert Tomb', 'Bosses', 'Rooms', 'Music'];
const under = (title: string) => {
  const ids = Object.keys(SOUNDS).filter((id) => HEADINGS.find(([, fits]) => fits(id, SOUNDS[id]!.pack ?? ''))![0] === title);
  // Each boss together, also those that got more sounds later.
  const who = [...new Set(ids.map((id) => id.split('-')[0]!))];
  return title === 'Bosses' ? ids.sort((a, b) => who.indexOf(a.split('-')[0]!) - who.indexOf(b.split('-')[0]!)) : ids;
};

/** What was picked, to send on: everything there is a pick or a note for, also what was settled before. */
function picks(): string {
  const lines = Object.entries(SOUNDS).flatMap(([id, s]) => {
    const [pick, note] = [pickOf(id), saved.mine[id]?.note?.trim()];
    return pick || note ? [`- ${s.name}: ${pick ?? 'not picked'}${isNew(id) ? ' (new versions still to hear)' : ''}${note ? ` (note: ${note})` : ''}`] : [];
  });
  return ['My sound picks from the testing area', '', ...lines, '', `Still to pick: ${toPick().length}`].join('\n');
}
const toPick = () => Object.keys(SOUNDS).filter((id) => !pickOf(id));

type Filter = 'all' | 'left' | 'new';
let filter: Filter = 'all';
/** Where the list was left, for coming back from an animation. */
let place = 0;

/** Every sound there is, in one list: a name to hear it, and beside it a button to pick it. */
export function soundList(panel: HTMLElement, { shows, see }: { shows: (id: string) => boolean; see: (id: string) => void }): void {
  hush();
  /** What plays, and its button. A new one always stops the last. */
  let on: HTMLButtonElement | null = null;
  const quiet = () => {
    hush();
    on?.classList.remove('on');
    on = null;
  };
  const hear = async (b: HTMLButtonElement, file: string, loop: boolean) => {
    const again = loop && on === b;
    quiet();
    if (again) return;
    on = b;
    b.classList.add('on');
    b.title = '';
    const going = await start(file, { loop });
    if (on !== b) return;
    if (!going) {
      b.title = 'This did not load. Press it again.';
      quiet();
    } else going.ended = () => on === b && quiet();
  };
  const rows = new Map<string, Row>();
  const left = el('span', '', 'picker-left');
  left.setAttribute('role', 'status');
  const chips = ([['all', 'All'], ['left', 'Still to pick'], ['new', 'New versions']] as [Filter, string][]).map(([f, text]) => {
    const b = button(`sounds-${f}`, text, () => {
      filter = f;
      refresh();
      list.scrollTop = 0;
    });
    return { f, b, text };
  });
  const list = el('div', '', 'picker-list');
  const shown = (id: string) => filter === 'all' || (filter === 'left' ? !pickOf(id) : isNew(id));
  const refresh = () => {
    const [open, fresh] = [toPick().length, Object.keys(SOUNDS).filter(isNew).length];
    for (const { f, b, text } of chips) {
      b.textContent = `${text} ${f === 'all' ? Object.keys(SOUNDS).length : f === 'left' ? open : fresh}`;
      b.setAttribute('aria-pressed', String(f === filter));
    }
    left.textContent = open ? `${open} still to pick` : 'All picked';
    next.disabled = !open;
    for (const [id, r] of rows) r.box.hidden = !shown(id);
    for (const s of list.querySelectorAll('section')) s.hidden = ![...rows].some(([id, r]) => s.contains(r.box) && shown(id));
    empty.hidden = [...rows.keys()].some(shown);
  };
  const next = button('sounds-next', 'Next to pick', () => {
    // The first below what is in view, or else the very first.
    const from = list.getBoundingClientRect().top + 60;
    const open = [...rows].filter(([id, r]) => !pickOf(id) && !r.box.hidden);
    if (!open.length) {
      filter = 'left';
      refresh();
      return next.click();
    }
    const { box } = (open.find(([, r]) => r.box.getBoundingClientRect().top > from) ?? open[0]!)[1];
    box.scrollIntoView({ block: 'start' });
    box.querySelector<HTMLElement>('button')!.focus({ preventScroll: true });
  });
  const empty = el('p', 'Nothing left here.', 'picker-empty');
  const jump = el('select');
  jump.id = 'sounds-jump';
  jump.setAttribute('aria-label', 'Go to');
  jump.append(new Option('Go to…', ''), ...ORDER.map((t) => new Option(t)));
  jump.onchange = () => {
    if (filter !== 'all') {
      filter = 'all';
      refresh();
    }
    list.querySelector(`[data-title="${jump.value}"]`)?.scrollIntoView({ block: 'start' });
    jump.value = '';
  };
  for (const title of ORDER) {
    const part = el('section');
    part.dataset.title = title;
    part.append(el('h3', title));
    for (const id of under(title)) {
      const { name, loop, versions, fresh = [] } = SOUNDS[id]!;
      const mine = () => (saved.mine[id] ??= {});
      const r = row({
        id, name, versions: versions.map(([v]) => ({ name: v, tag: fresh.includes(v) ? 'New' : '', hint: loop ? 'plays until you press it again' : '' })),
        about: loop ? 'Press again to stop.' : '',
        none: NONE,
        picked: () => pickOf(id),
        news: () => isNew(id),
        play: (b, i) => void hear(b, versions[i]![1], !!loop),
        pick: (v) => {
          const c = mine();
          if (c.pick === v && !isNew(id)) delete c.pick;
          else c.pick = v;
          if (roundOf(id)) c.of = roundOf(id)!;
          save();
          refresh();
        },
        note: { text: saved.mine[id]?.note ?? '', write: (text) => {
          mine().note = text;
          save();
        } },
        ...(shows(id) && { more: button(`see-${id}`, 'Hear it in the game', () => {
          quiet();
          place = list.scrollTop;
          see(id);
        }) }),
      });
      rows.set(id, r);
      part.append(r.box);
    }
    list.append(part);
  }
  list.append(empty, soundCredits());
  const bar = el('div', '', 'picker-top');
  bar.append(...chips.map((c) => c.b), jump);
  const foot = el('div', '', 'picker-foot');
  foot.append(volume(), button('sounds-stop', 'Stop', quiet), next, ...copyBar('sounds-copy', picks, panel), left);
  panel.replaceChildren(bar, list, foot);
  refresh();
  list.scrollTop = place;
}

export function volume(): HTMLElement {
  const slider = el('input');
  slider.type = 'range';
  slider.max = '100';
  slider.id = 'sounds-volume';
  slider.value = String(saved.volume);
  slider.oninput = () => {
    saved.volume = Number(slider.value);
    if (ctx) out.gain.setTargetAtTime(gain(), ctx.currentTime, 0.02);
  };
  slider.onchange = save;
  const label = el('label', 'Volume', 'volume');
  label.append(slider);
  return label;
}

function soundCredits(): HTMLElement {
  const box = el('details');
  const list = el('ul');
  list.append(...CREDITS.map((c) => el('li', c)));
  box.append(el('summary', 'Who made the recordings'), el('p', 'These are used under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) and were changed. The rest are in the public domain.'), list);
  return box;
}
