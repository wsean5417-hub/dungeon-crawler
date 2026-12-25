/** The listening page: play every version, mark favourites, copy them out. */
import './page.css';
import { GROUPS, keyOf } from './catalog';
import { Mixer } from './kit';
import { bake, playLoop, playOnce, toNextBeat, type Looping, type Playing } from './play';
import { BATCH, type Sound, type Version } from './types';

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

let mixer: Mixer | null = null;
/** Goes up when everything is stopped, so that music still being worked out does not start afterwards. */
let turn = 0;
const playing = new Set<{ stop: () => void }>();
let song: { sound: Sound; loop: Looping; button: HTMLElement; stop: (fade?: number) => void } | null = null;
let songTurn = 0;
const baked = new Map<string, AudioBuffer>();

/** Must be called while handling a press: phones allow sound only then. */
function audio(): Mixer {
  mixer ??= new Mixer(new AudioContext({ latencyHint: 'interactive' }));
  const ctx = mixer.ctx as AudioContext;
  if (ctx.state !== 'running') void ctx.resume();
  setVolume();
  return mixer;
}
function setVolume() {
  // Squared, because that is closer to how loudness is heard.
  if (mixer) mixer.volume.gain.setTargetAtTime((mine.volume / 70) ** 2 * 1.4, mixer.ctx.currentTime, 0.02);
}

function stopAll() {
  turn++;
  for (const p of playing) p.stop();
  playing.clear();
  song?.stop();
}

/** How far apart steps are in the game, in seconds. Enemies are slower. */
const PACE: Record<string, number> = { step: 0.11, 'step-ice': 0.11, 'step-water': 0.11 };

function playEffect(sound: Sound, version: Version, button: HTMLElement) {
  const out = audio();
  const started = turn;
  const times = sound.kind === 'step' ? 5 : 1;
  const pace = PACE[sound.id] ?? 0.17;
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
  for (let i = 1; i < times; i++) timers.push(window.setTimeout(step, i * pace * 1000));
  playing.add(entry);
  button.classList.add('on');
  const length = parts[0]!.ends + (times - 1) * pace;
  timers.push(
    window.setTimeout(() => {
      playing.delete(entry);
      button.classList.remove('on');
    }, length * 1000),
  );
}

/** Works out a loop once and keeps the last few, since each takes several megabytes. */
async function loopFor(sound: Sound, version: Version, button: HTMLElement): Promise<AudioBuffer> {
  const key = keyOf(sound, version);
  let buffer = baked.get(key);
  if (!buffer) {
    button.classList.add('busy');
    buffer = await bake(sound, version);
    button.classList.remove('busy');
  }
  baked.delete(key);
  baked.set(key, buffer);
  if (baked.size > 4) baked.delete(baked.keys().next().value!);
  return buffer;
}

/** One piece of music at a time. Two in the same tempo change over on the beat. */
async function playSong(sound: Sound, version: Version, button: HTMLElement) {
  const out = audio();
  if (song?.button === button) return song.stop();
  const started = turn;
  const mineNow = ++songTurn;
  const buffer = await loopFor(sound, version, button);
  if (turn !== started || songTurn !== mineNow) return;
  const now = out.ctx.currentTime;
  const last = song;
  const beat = 60 / (sound.bpm ?? 60);
  const together = last !== null && last.sound.bpm === sound.bpm && sound.bpm !== undefined;
  const wait = together ? toNextBeat(last.loop.position(), sound.bpm!, 1) : 0.05;
  if (last) {
    song = null;
    window.setTimeout(() => last.stop(together ? beat * 2 : 0.5), Math.max(0, wait * 1000 - 20));
  }
  const loop = playLoop(out, buffer, { at: now + wait, from: together ? last.loop.position() + wait : 0, fade: together ? beat : 0.02 });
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
}

const beds = new Map<HTMLElement, { stop: () => void }>();
async function playBed(sound: Sound, version: Version, button: HTMLElement) {
  const out = audio();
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

function row(sound: Sound): HTMLElement {
  const fresh = freshness(sound);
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
  if (fresh) el.dataset.fresh = '';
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

function count() {
  const done = ALL.filter((s) => mine.choices[s.id]?.pick).length;
  $('count').textContent = `${done} of ${ALL.length} chosen`;
}

function picksAsText(): string {
  const lines: string[] = [];
  let left = 0;
  for (const group of GROUPS) {
    const found: string[] = [];
    for (const s of group.sounds) {
      const { pick, note } = choice(s);
      // A favourite that has since been taken out no longer counts.
      const known = pick === NONE || s.versions.some((v) => v.name === pick);
      if (!known) left++;
      if (!known && !note?.trim()) continue;
      const said = !known ? 'not chosen' : pick === NONE ? 'none of these' : pick;
      found.push(`${s.name}: ${said}${note?.trim() ? ` (note: ${note.trim()})` : ''}`);
    }
    if (found.length) lines.push('', group.name.toUpperCase(), ...found);
  }
  return [`My sound picks, batch ${BATCH}`, ...(lines.length ? lines : ['', 'Nothing chosen yet.']), '', `Not chosen yet: ${left} of ${ALL.length}`].join('\n');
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

for (const group of GROUPS) {
  const section = make<HTMLElement>(`<section id="${group.id}"><h2>${group.name}</h2>${group.intro ? `<p class="dim">${group.intro}</p>` : ''}</section>`);
  if (group.id === 'music') {
    const button = make<HTMLButtonElement>('<button>Hear sneaking turn into fighting</button>');
    button.id = 'noticed';
    button.onclick = () => void playNoticed(button);
    section.append(button);
  }
  section.append(...group.sounds.map(row));
  $('groups').append(section);
  $('nav').append(make(`<a href="#${group.id}">${group.name}</a>`));
}

const onlyFresh = $<HTMLButtonElement>('only-fresh');
$('fresh').hidden = BATCH < 2;
onlyFresh.onclick = () => {
  const on = onlyFresh.getAttribute('aria-pressed') !== 'true';
  onlyFresh.setAttribute('aria-pressed', String(on));
  for (const el of document.querySelectorAll<HTMLElement>('.sound')) el.hidden = on && el.dataset.fresh === undefined;
  for (const el of document.querySelectorAll<HTMLElement>('main section')) el.hidden = !el.querySelector('.sound:not([hidden])');
};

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
