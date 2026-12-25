/** The listening page: play every version, mark favourites, copy them out. */
import './page.css';
import { GROUPS, keyOf } from './catalog';
import { Mixer } from './kit';
import { bake, playLoop, playOnce, playSoon, toNextBeat, type Looping, type Playing } from './play';
import { BATCH, type Group, type Sound, type Version } from './types';
import { SHIP, type World } from './worlds';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const STORE = 'dungeon-sounds';
const NONE = 'none';

interface Choice {
  /** Name of the favourite version, or NONE. */
  pick?: string;
  note?: string;
}

/** Private pages and some browsers refuse storage. The page then simply forgets when it is closed. */
function load(): { choices: Record<string, Choice>; volume: number } {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? '');
    if (saved && typeof saved.choices === 'object') return { choices: saved.choices ?? {}, volume: Number(saved.volume ?? 70) };
  } catch {
    // Nothing saved yet, or not allowed.
  }
  return { choices: {}, volume: 70 };
}
function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(mine));
  } catch {
    // Not allowed. The text to copy still works.
  }
}

const mine = load();
const ALL = GROUPS.flatMap((g) => g.sounds);
const choice = (s: Sound) => (mine.choices[s.id] ??= {});

// Playing.

let ctx: AudioContext | null = null;
/** Each world has its own echoes. */
const mixers = new Map<World, Mixer>();
/** Goes up when everything is stopped, so that music still being worked out does not start afterwards. */
let turn = 0;
const playing = new Set<{ stop: () => void }>();
let song: { sound: Sound; loop: Looping; button: HTMLElement; stop: (fade?: number) => void } | null = null;
let songTurn = 0;
const baked = new Map<string, AudioBuffer>();

/** Must be called while handling a press: phones allow sound only then. */
function audio(sound?: Sound): Mixer {
  ctx ??= new AudioContext({ latencyHint: 'interactive' });
  if (ctx.state !== 'running') void ctx.resume();
  const world = sound?.world ?? SHIP;
  const mixer = mixers.get(world) ?? new Mixer(ctx, { world });
  mixers.set(world, mixer);
  setVolume();
  return mixer;
}
function setVolume() {
  // Squared, because that is closer to how loudness is heard.
  for (const mixer of mixers.values()) mixer.volume.gain.setTargetAtTime((mine.volume / 70) ** 2 * 1.4, mixer.ctx.currentTime, 0.02);
}

function stopAll() {
  turn++;
  for (const p of playing) p.stop();
  playing.clear();
  song?.stop();
}

/** How far apart steps are in the game, in seconds. Enemies are slower. */
const pace = (s: Sound) => (s.id.startsWith('step') ? 0.11 : 0.17);

function playEffect(sound: Sound, version: Version, button: HTMLElement) {
  const out = audio(sound);
  const started = turn;
  const times = sound.kind === 'step' ? 5 : 1;
  const parts: Playing[] = [];
  const timers: number[] = [];
  const entry = {
    stop: () => {
      timers.forEach(clearTimeout);
      parts.forEach((p) => p.stop());
      button.classList.remove('on');
    },
  };
  const step = () => {
    if (turn === started) parts.push(playOnce(out, sound, version));
  };
  step();
  for (let i = 1; i < times; i++) timers.push(window.setTimeout(step, i * pace(sound) * 1000));
  playing.add(entry);
  button.classList.add('on');
  const length = parts[0]!.ends + (times - 1) * pace(sound);
  timers.push(
    window.setTimeout(() => {
      playing.delete(entry);
      button.classList.remove('on');
    }, length * 1000),
  );
}

/** Keeps the last few loops, since each takes several megabytes. */
function keep(key: string, buffer: AudioBuffer) {
  baked.delete(key);
  baked.set(key, buffer);
  if (baked.size > 4) baked.delete(baked.keys().next().value!);
}

async function loopFor(sound: Sound, version: Version, button: HTMLElement): Promise<AudioBuffer> {
  const key = keyOf(sound, version);
  let buffer = baked.get(key);
  if (!buffer) {
    button.classList.add('busy');
    buffer = await bake(sound, version);
    button.classList.remove('busy');
  }
  keep(key, buffer);
  return buffer;
}

/** Music of one world runs in step, so it can change over in time. */
const inStep = (a: Sound, b: Sound) => a.bpm === b.bpm && a.loop === b.loop && a.world === b.world;

/** One piece of music at a time. */
async function playSong(sound: Sound, version: Version, button: HTMLElement) {
  const out = audio(sound);
  if (song?.button === button) return song.stop();
  const started = turn;
  const mineNow = ++songTurn;
  const current = () => turn === started && songTurn === mineNow;
  const key = keyOf(sound, version);
  const begin = (loop: Looping) => {
    button.classList.add('on');
    const entry = {
      sound, loop, button,
      stop: (fade = 0.3) => {
        loop.stop(fade);
        button.classList.remove('on');
        if (song === entry) song = null;
      },
    };
    song = entry;
  };

  if (song && inStep(song.sound, sound)) {
    // The old piece plays on until the new one is ready. Then they change over on the beat.
    const buffer = await loopFor(sound, version, button);
    if (!current()) return;
    const last = song;
    if (last) {
      const beat = 60 / sound.bpm!;
      const position = last.loop.position();
      const wait = toNextBeat(position, sound.bpm!);
      song = null;
      window.setTimeout(() => last.stop(beat * 2), Math.max(0, wait * 1000 - 20));
      return begin(playLoop(out, buffer, { at: out.ctx.currentTime + wait, from: position + wait, fade: beat }));
    }
  }
  song?.stop(0.5);
  const buffer = baked.get(key);
  if (buffer) return begin(playLoop(out, buffer));
  button.classList.add('busy');
  const loop = await playSoon(out, sound, version, (whole) => keep(key, whole));
  button.classList.remove('busy');
  if (current()) begin(loop);
  else loop.stop(0.01);
}

const beds = new Map<HTMLElement, { stop: () => void }>();
async function playBed(sound: Sound, version: Version, button: HTMLElement) {
  const out = audio(sound);
  const old = beds.get(button);
  if (old) return old.stop();
  const started = turn;
  const buffer = await loopFor(sound, version, button);
  if (turn !== started || beds.has(button)) return;
  for (const other of [...beds.values()]) other.stop();
  const loop = playLoop(out, buffer, { fade: 0.2 });
  const entry = {
    stop: () => {
      loop.stop(0.2);
      beds.delete(button);
      playing.delete(entry);
      button.classList.remove('on');
    },
  };
  beds.set(button, entry);
  playing.add(entry);
  button.classList.add('on');
}

/** The moment you are noticed: the picked sneaking music turns into the picked fighting music. */
async function playNoticed(button: HTMLButtonElement) {
  const favourite = (id: string) => {
    const sound = ALL.find((s) => s.id === id)!;
    const version = sound.versions.find((v) => v.name === choice(sound).pick) ?? sound.versions[0]!;
    return [sound, version, document.querySelector<HTMLElement>(`[data-key="${keyOf(sound, version)}"]`)!] as const;
  };
  stopAll();
  const started = turn;
  const [sneak, fight, notice] = [favourite('music-sneak'), favourite('music-fight'), favourite('notice')];
  audio();
  button.disabled = true;
  try {
    await loopFor(...fight);
    if (turn !== started) return;
    await playSong(...sneak);
    if (turn !== started) return;
    await new Promise((done) => setTimeout(done, 6000));
    if (turn !== started || song?.button !== sneak[2]) return;
    playEffect(...notice);
    await playSong(...fight);
  } finally {
    button.disabled = false;
  }
}

// The list.

function make<T extends HTMLElement>(html: string): T {
  const holder = document.createElement('template');
  holder.innerHTML = html;
  return holder.content.firstElementChild as T;
}

/** 'New' or 'Changed' since the last batch. In the very first batch everything is new, so nothing is marked. */
const freshness = (s: Sound) => (BATCH < 2 ? '' : s.batch === BATCH ? 'New' : s.versions.some((v) => v.changed === BATCH) ? 'Changed' : '');

/** `quiet` leaves out the label, for when everything around it is new as well. */
function row(sound: Sound, quiet: boolean): HTMLElement {
  const fresh = quiet ? '' : freshness(sound);
  const el = make<HTMLElement>(`<div class="sound" role="group" aria-label="${sound.name}">
    <h3>${sound.name}</h3>${fresh ? `<span class="badge">${fresh}</span>` : ''}
    <span class="when dim">${sound.when}</span>
    <div class="versions"></div>
    <div class="more">
      <button class="quiet none" aria-pressed="false">None of these</button>
      <button class="quiet add">Add a note</button>
      <input class="note" type="text" maxlength="200" placeholder="Your note" aria-label="Note about ${sound.name}" hidden />
    </div>
  </div>`);
  const none = el.querySelector<HTMLButtonElement>('.none')!;
  const add = el.querySelector<HTMLButtonElement>('.add')!;
  const note = el.querySelector<HTMLInputElement>('.note')!;
  const picks: [string, HTMLButtonElement][] = [];

  const show = () => {
    const { pick } = choice(sound);
    for (const [name, button] of picks) {
      button.setAttribute('aria-pressed', String(pick === name));
      button.textContent = pick === name ? 'Picked' : 'Pick';
    }
    none.setAttribute('aria-pressed', String(pick === NONE));
    count();
  };
  const choose = (pick: string) => {
    const mineNow = choice(sound);
    if (mineNow.pick === pick) delete mineNow.pick;
    else mineNow.pick = pick;
    save();
    show();
  };

  for (const version of sound.versions) {
    const item = make<HTMLElement>(`<div class="version">
      <button class="play" data-key="${keyOf(sound, version)}">${version.name}${version.changed === BATCH && BATCH > 1 ? ' <span class="badge">Changed</span>' : ''}</button>
      <button class="pick" aria-label="Pick ${version.name}" aria-pressed="false"></button>
    </div>`);
    const [play, pick] = item.querySelectorAll('button') as unknown as [HTMLButtonElement, HTMLButtonElement];
    if (sound.loop) play.classList.add('loops');
    play.onclick = () => void (sound.kind === 'music' ? playSong : sound.loop ? playBed : playEffect)(sound, version, play);
    pick.onclick = () => choose(version.name);
    picks.push([version.name, pick]);
    el.querySelector('.versions')!.append(item);
  }
  none.onclick = () => choose(NONE);
  const openNote = () => {
    note.hidden = false;
    add.hidden = true;
  };
  add.onclick = () => {
    openNote();
    note.focus();
  };
  note.oninput = () => {
    choice(sound).note = note.value;
    save();
  };
  if (choice(sound).note) {
    note.value = choice(sound).note!;
    openNote();
  }
  show();
  return el;
}

const NOW = GROUPS.filter((g) => !g.idea);
const IDEAS = GROUPS.filter((g) => g.idea);
/** How many sounds have been chosen, such as '3 of 63'. */
function chosen(groups: Group[]): string {
  const sounds = groups.flatMap((g) => g.sounds);
  return `${sounds.filter((s) => mine.choices[s.id]?.pick).length} of ${sounds.length}`;
}
function count() {
  $('count').textContent = `${chosen(NOW)} chosen`;
  for (const group of IDEAS) {
    const label = document.querySelector(`#${group.id} .chosen`);
    if (label) label.textContent = `${chosen([group])} chosen`;
  }
}

function picksAsText(): string {
  const list = (groups: Group[]) =>
    groups.flatMap((group) => {
      const found = group.sounds.flatMap((s) => {
        const { pick, note } = choice(s);
        // A favourite that has since been taken out no longer counts.
        const known = pick === NONE || s.versions.some((v) => v.name === pick);
        if (!known && !note?.trim()) return [];
        const said = !known ? 'not chosen' : pick === NONE ? 'none of these' : pick;
        return [`${s.name}: ${said}${note?.trim() ? ` (note: ${note.trim()})` : ''}`];
      });
      return found.length ? ['', group.name.toUpperCase(), ...found] : [];
    });
  const now = list(NOW);
  const ideas = list(IDEAS);
  return [
    `My sound picks, batch ${BATCH}`,
    ...(now.length || ideas.length ? now : ['', 'Nothing chosen yet.']),
    ...(ideas.length ? ['', '--- Ideas for later ---', ...ideas] : []),
    '',
    `Chosen for the current game: ${chosen(NOW)}`,
    ...(ideas.length ? [`Chosen from the ideas: ${chosen(IDEAS)}`] : []),
  ].join('\n');
}

async function copyPicks() {
  const text = picksAsText();
  const box = $<HTMLTextAreaElement>('picks-text');
  box.value = text;
  $<HTMLDialogElement>('picks').showModal();
  box.focus();
  box.select();
  let copied = false;
  try {
    await navigator.clipboard.writeText(text);
    copied = true;
  } catch {
    try {
      copied = document.execCommand('copy');
    } catch {
      // The text is selected, so it can still be copied by hand.
    }
  }
  $('picks-status').textContent = copied ? 'Copied. Now paste it into our chat.' : 'Select the text below, copy it, and paste it into our chat.';
}

/** The rows of a group, with a heading wherever a new part starts. */
function rows(group: Group): HTMLElement[] {
  let part: string | undefined;
  const allNew = group.sounds.every((s) => freshness(s) === 'New');
  return group.sounds.flatMap((s) => {
    const heading = s.part && s.part !== part ? [make(`<h3 class="part">${s.part}</h3>`)] : [];
    part = s.part;
    return [...heading, row(s, allNew)];
  });
}
const intro = (text?: string) => (text ? `<p class="dim">${text}</p>` : '');

for (const group of NOW) {
  const section = make<HTMLElement>(`<section id="${group.id}"><h2>${group.name}</h2>${intro(group.intro)}</section>`);
  if (group.id === 'music') {
    const button = make<HTMLButtonElement>('<button>Hear sneaking turn into fighting</button>');
    button.id = 'noticed';
    button.onclick = () => void playNoticed(button);
    section.append(button);
  }
  section.append(...rows(group));
  $('groups').append(section);
  $('nav').append(make(`<a href="#${group.id}">${group.name}</a>`));
}

const ideas = make<HTMLElement>(`<section id="ideas"><h2>Ideas for later</h2>
  ${intro('None of this is in the game yet, and much of it may change. There is no hurry: open a group when you feel like it.')}</section>`);
for (const group of IDEAS) {
  const fold = make<HTMLDetailsElement>(`<details id="${group.id}"><summary><b>${group.name}</b>${group.sounds.some(freshness) ? '<span class="badge">New</span>' : ''} <span class="chosen dim"></span></summary>${intro(group.intro)}</details>`);
  // The rows are only made when the group is first opened, which keeps the page quick on a phone.
  fold.addEventListener('toggle', () => fold.append(...rows(group)), { once: true });
  ideas.append(fold);
}
$('groups').append(ideas);
$('nav').append(make('<a href="#ideas">Ideas for later</a>'));

const volume = $<HTMLInputElement>('volume');
volume.value = String(mine.volume);
volume.oninput = () => {
  mine.volume = Number(volume.value);
  setVolume();
  save();
};
$('stop').onclick = stopAll;
$('copy').onclick = () => void copyPicks();
$('picks-close').onclick = () => $<HTMLDialogElement>('picks').close();
count();
