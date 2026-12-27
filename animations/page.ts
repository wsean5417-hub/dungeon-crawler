/** The page to choose attack animations on: watch every version, mark favourites, copy them out. */
import './page.css';
import { ENTRIES, type Entry, GROUPS } from '../src/render/moves/catalog';
import { Stage } from './stage';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
/** A new name for every round, so that notes that have been dealt with do not come back. */
const STORE = 'dungeon-animations-2';
const NONE = 'none';
interface Choice {
  /** Name of the favourite version, or NONE. */
  pick?: string;
  note?: string;
}

/** Private pages and some browsers refuse storage. The page then simply forgets when it is closed. */
function load(): Record<string, Choice> {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? '');
    if (saved && typeof saved.choices === 'object') return saved.choices ?? {};
  } catch {
    // Nothing saved yet, or not allowed.
  }
  return {};
}
function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify({ choices }));
  } catch {
    // Not allowed. The text to copy still works.
  }
}
const choices = load();
const choice = (e: Entry) => (choices[e.id] ??= {});

function make<T extends HTMLElement>(html: string): T {
  const holder = document.createElement('template');
  holder.innerHTML = html;
  return holder.content.firstElementChild as T;
}

const stage = new Stage($<HTMLCanvasElement>('view'), $('labels'));
let now = { entry: ENTRIES[0]!, version: 0 };
const rows = new Map<string, { el: HTMLElement; plays: HTMLButtonElement[]; choose: (name: string) => void }>();

function show(entry: Entry, version: number, scroll = false) {
  const { name } = entry.versions[version]!;
  now = { entry, version };
  for (const [id, { plays }] of rows) plays.forEach((b, i) => b.setAttribute('aria-pressed', String(id === entry.id && i === version)));
  $('title').textContent = `${entry.name}: ${name}`;
  stage.play(entry, name);
  if (scroll) rows.get(entry.id)!.el.scrollIntoView({ block: 'nearest' });
}

function row(entry: Entry): HTMLElement {
  const el = make<HTMLElement>(`<div class="attack" role="group" aria-label="${entry.name}">
    <h3>${entry.name}</h3>
    <p class="when dim">${entry.when}</p>
    <div class="versions"></div>
    <div class="more">
      <button class="quiet none" aria-pressed="false">None of these</button>
      <button class="quiet add">Add a note</button>
      <input class="note" type="text" maxlength="300" placeholder="Your note" aria-label="Note about ${entry.name}" hidden />
    </div>
  </div>`);
  const none = el.querySelector<HTMLButtonElement>('.none')!;
  const add = el.querySelector<HTMLButtonElement>('.add')!;
  const note = el.querySelector<HTMLInputElement>('.note')!;
  const picks: [string, HTMLButtonElement][] = [];
  const refresh = () => {
    const { pick } = choice(entry);
    for (const [name, button] of picks) {
      button.setAttribute('aria-pressed', String(pick === name));
      button.textContent = pick === name ? 'Picked' : 'Pick';
    }
    none.setAttribute('aria-pressed', String(pick === NONE));
    count();
  };
  const choose = (name: string) => {
    const mine = choice(entry);
    if (mine.pick === name) delete mine.pick;
    else mine.pick = name;
    save();
    refresh();
  };
  const plays = entry.versions.map(({ name, about }, i) => {
    const item = make<HTMLElement>(`<div class="version">
      <button class="play" aria-pressed="false"><span>${name}<small>${about}</small></span></button>
      <button class="pick" aria-label="Pick ${name}" aria-pressed="false"></button>
    </div>`);
    const [play, pick] = item.querySelectorAll('button') as unknown as [HTMLButtonElement, HTMLButtonElement];
    play.onclick = () => show(entry, i);
    pick.onclick = () => choose(name);
    picks.push([name, pick]);
    el.querySelector('.versions')!.append(item);
    return play;
  });
  none.onclick = () => choose(NONE);
  const open = () => {
    note.hidden = false;
    add.hidden = true;
  };
  add.onclick = () => {
    open();
    note.focus();
  };
  note.oninput = () => {
    choice(entry).note = note.value;
    save();
  };
  if (choice(entry).note) {
    note.value = choice(entry).note!;
    open();
  }
  rows.set(entry.id, { el, plays, choose });
  refresh();
  return el;
}

function count() {
  $('count').textContent = `${ENTRIES.filter((e) => choices[e.id]?.pick).length} of ${ENTRIES.length} chosen`;
}

function picksAsText(): string {
  const lines = GROUPS.flatMap((group) => {
    const found = group.entries.flatMap((e) => {
      const { pick, note } = choice(e);
      // A favourite that has since been taken out no longer counts.
      const known = pick === NONE || e.versions.some((v) => v.name === pick);
      if (!known && !note?.trim()) return [];
      return [`${e.name}: ${!known ? 'not chosen' : pick === NONE ? 'none of these' : pick}${note?.trim() ? ` (note: ${note.trim()})` : ''}`];
    });
    return found.length ? ['', group.name.toUpperCase(), ...found] : [];
  });
  return ['My animation picks', ...(lines.length ? lines : ['', 'Nothing chosen yet.']), '', $('count').textContent].join('\n');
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
  const section = make<HTMLElement>(`<section id="${group.id}"><h2>${group.name}</h2></section>`);
  section.append(...group.entries.map(row));
  $('groups').append(section);
  const link = make<HTMLAnchorElement>(`<a href="#${group.id}">${group.name}</a>`);
  // Without changing the address, which some places that show this page do not allow.
  link.onclick = (e) => {
    e.preventDefault();
    section.scrollIntoView();
    show(group.entries[0]!, 1);
  };
  $('nav').append(link);
}

const closer = () => {
  stage.close = !stage.close;
  $('close').setAttribute('aria-pressed', String(stage.close));
  $('stage').classList.toggle('close', stage.close);
  stage.aim();
};
const slower = () => {
  stage.view.rate = stage.view.rate === 1 ? 0.25 : 1;
  stage.view.invalidate();
  $('slow').setAttribute('aria-pressed', String(stage.view.rate !== 1));
};
$('close').onclick = closer;
$('slow').onclick = slower;
$('copy').onclick = () => void copyPicks();
$('picks-close').onclick = () => $<HTMLDialogElement>('picks').close();
$('still').hidden = !stage.view.reducedMotion;

// Dragging turns the close camera.
let drag: { x: number; y: number } | null = null;
const view = $('view');
view.addEventListener('pointerdown', (e) => {
  if (!stage.close) return;
  drag = { x: e.clientX, y: e.clientY };
  view.setPointerCapture(e.pointerId);
});
view.addEventListener('pointermove', (e) => {
  if (!drag) return;
  stage.yaw -= (e.clientX - drag.x) * 0.008;
  stage.pitch = Math.max(0.08, Math.min(1.4, stage.pitch + (e.clientY - drag.y) * 0.006));
  drag = { x: e.clientX, y: e.clientY };
  stage.aim();
});
for (const end of ['pointerup', 'pointercancel'] as const) view.addEventListener(end, () => (drag = null));
view.addEventListener('wheel', (e) => {
  if (!stage.close) return;
  e.preventDefault();
  stage.far = Math.max(0.5, Math.min(2, stage.far * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.002)));
  stage.aim();
}, { passive: false });

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || $<HTMLDialogElement>('picks').open) return;
  const key = e.key.toLowerCase();
  const i = ENTRIES.indexOf(now.entry);
  if (/^[1-9]$/.test(key) && now.entry.versions[+key - 1]) show(now.entry, +key - 1);
  else if (key === 'arrowdown' || key === 'arrowup') {
    const next = ENTRIES[i + (key === 'arrowdown' ? 1 : -1)];
    if (next) show(next, 1, true);
    e.preventDefault();
  } else if (key === 'c') closer();
  else if (key === 's') slower();
  else if (key === 'p') rows.get(now.entry.id)!.choose(now.entry.versions[now.version]!.name);
});

show(ENTRIES[0]!, 1);
// For taking pictures of it frame by frame.
Object.assign(window, { __stage: stage, __show: (id: string, version: number) => show(ENTRIES.find((e) => e.id === id)!, version), __entries: ENTRIES.map((e) => ({ id: e.id, versions: e.versions.length })) });
