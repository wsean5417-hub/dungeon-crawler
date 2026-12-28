/** What the lists of sounds and animations in the testing area have in common: a row for each, with its versions to try and to pick. Only for testing. */
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') => {
  const e = document.createElement(tag);
  e.textContent = text;
  e.className = className;
  return e;
};
export const button = (id: string, text: string, press: (b: HTMLButtonElement) => void, className = '') => {
  const b = el('button', text, className);
  b.type = 'button';
  if (id) b.id = id;
  b.onclick = () => press(b);
  return b;
};

interface Choices {
  id: string;
  name: string;
  about: string;
  versions: { name: string; tag?: string; hint?: string; about?: string }[];
  /** What it is called when none of them will do. Without it nothing can be picked, because there is only one. */
  none?: string;
  picked: () => string | undefined;
  /** Versions have been made that nobody has looked at yet. */
  news?: () => boolean;
  play: (b: HTMLButtonElement, version: number) => void;
  pick: (name: string) => void;
  note: { text: string; write: (text: string) => void };
  more?: HTMLElement;
}
export interface Row { box: HTMLElement; plays: HTMLButtonElement[] }

export function row({ id, name, about, versions, none, picked, news, play, pick, note, more }: Choices): Row {
  const box = el('div', '', 'choice');
  box.id = `row-${id}`;
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', name);
  const mark = el('span', '', 'choice-mark');
  const title = el('h4', name);
  title.append(mark);
  const buttons: [string, HTMLButtonElement][] = [];
  const show = () => {
    const now = picked();
    for (const [v, b] of buttons) {
      b.setAttribute('aria-pressed', String(v === now));
      if (v !== none) b.textContent = v === now ? 'Picked' : 'Pick';
    }
    mark.textContent = news?.() ? 'New' : now ? '✓' : '';
    mark.className = `choice-mark${news?.() ? ' new' : ''}`;
    mark.setAttribute('aria-label', news?.() ? 'New versions' : now ? 'Picked' : '');
  };
  const choose = (v: string) => {
    pick(v);
    show();
  };
  const plays = versions.map((v, i) => {
    const b = button(`play-${id}-${i}`, '', () => play(b, i), 'play');
    b.append(el('span', v.name));
    if (v.tag) b.append(el('i', v.tag));
    if (v.about) b.append(el('small', v.about));
    if (v.hint) b.setAttribute('aria-label', `${v.name}, ${v.hint}`);
    return b;
  });
  const lines = plays.map((b, i) => {
    const line = el('div', '', 'version');
    line.append(b);
    if (none !== undefined) {
      const p = button(`pick-${id}-${i}`, 'Pick', () => choose(versions[i]!.name), 'pick');
      p.setAttribute('aria-describedby', b.id);
      buttons.push([versions[i]!.name, p]);
      line.append(p);
    }
    return line;
  });
  const field = el('input');
  field.id = `note-${id}`;
  field.maxLength = 300;
  field.placeholder = 'What should be different?';
  field.setAttribute('aria-label', `Note about: ${name}`);
  field.value = note.text;
  field.hidden = !note.text;
  field.oninput = () => note.write(field.value);
  const under = el('div', '', 'choice-more');
  if (none !== undefined) {
    const b = button(`none-${id}`, 'None of these', () => {
      choose(none);
      field.hidden = picked() !== none && !field.value;
    });
    buttons.push([none, b]);
    under.append(b);
  }
  under.append(button(`add-${id}`, 'Note', () => {
    field.hidden = false;
    field.focus();
  }), ...(more ? [more] : []));
  const all = el('div', '', 'versions');
  all.append(...lines);
  box.append(title, ...(about ? [el('p', about)] : []), all, under, field);
  show();
  return { box, plays };
}

/** A button that copies, and a box to copy from by hand where that is not allowed. */
export function copyBar(id: string, text: () => string, panel: HTMLElement): HTMLElement[] {
  return [button(id, 'Copy my picks', async (b) => {
    try {
      await navigator.clipboard.writeText(text());
      b.textContent = 'Copied, paste it in the chat';
      setTimeout(() => (b.textContent = 'Copy my picks'), 3000);
    } catch {
      const area = panel.querySelector('textarea') ?? b.parentElement!.appendChild(el('textarea'));
      area.readOnly = true;
      area.setAttribute('aria-label', 'My picks');
      area.value = text();
      area.select();
    }
  }, 'picker-copy')];
}

/** Up and down go from one row to the next, left and right within one. */
export function arrows(e: KeyboardEvent, panel: HTMLElement): void {
  const here = document.activeElement;
  if (!(here instanceof HTMLButtonElement) || !panel.contains(here) || e.ctrlKey || e.metaKey || e.altKey) return;
  const line = here.closest('.version');
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (step && line) {
    const lines = [...panel.querySelectorAll<HTMLElement>('.version')].filter((v) => v.offsetParent);
    const to = lines[lines.indexOf(line as HTMLElement) + step];
    if (!to) return;
    e.preventDefault();
    (to.querySelector<HTMLElement>(`.${here.classList.contains('pick') ? 'pick' : 'play'}`) ?? to.querySelector('button'))?.focus();
  } else if (line && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    e.preventDefault();
    line.querySelector<HTMLElement>(e.key === 'ArrowRight' ? '.pick' : '.play')?.focus();
  }
}
