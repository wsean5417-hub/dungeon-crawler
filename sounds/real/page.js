const $ = (id) => document.getElementById(id);
const STORE = 'dungeon-sounds-real';
let mine = { choices: {}, volume: 40 };
try { const s = JSON.parse(localStorage.getItem(STORE)); if (s && s.choices) mine = s; } catch { /* Nothing saved, or not allowed. */ }
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(mine)); } catch { /* Copying still works. */ } };
const ALL = GROUPS.flatMap((g) => g.sounds);
const choice = (s) => (mine.choices[s.id] ??= {});

let ctx, volume;
const loaded = new Map();
const now = { loop: null, once: null };
function audio() {
  if (!ctx) { ctx = new AudioContext(); volume = ctx.createGain(); volume.connect(ctx.destination); setVolume(); }
  if (ctx.state !== 'running') void ctx.resume();
}
// Squared, because that is closer to how loudness is heard.
function setVolume() { if (volume) volume.gain.value = (mine.volume / 100) ** 2 * 1.6; }
function stop(kind) { const p = now[kind]; now[kind] = null; if (p) { p.button.classList.remove('on', 'busy'); p.end?.(); } }
/** Many small files travel together in packs, so that the page is a few dozen files and not hundreds. */
const packs = new Map();
async function fileOf(version) {
  if (!packs.has(version.pack)) {
    const got = fetch(version.pack).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
    packs.set(version.pack, got);
    got.catch(() => packs.delete(version.pack));
  }
  const text = (await packs.get(version.pack))[version.file];
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}
async function play(sound, version, button) {
  const kind = sound.loop ? 'loop' : 'once';
  audio();
  if (now[kind]?.button === button && sound.loop) return stop(kind);
  stop(kind);
  const me = (now[kind] = { button });
  button.classList.add('busy');
  try {
    let data = loaded.get(version.file);
    if (!data) {
      data = await ctx.decodeAudioData((await fileOf(version)).buffer);
      loaded.set(version.file, data);
      if (loaded.size > 24) loaded.delete(loaded.keys().next().value);
    }
    if (now[kind] !== me) return;
    const source = ctx.createBufferSource(), fade = ctx.createGain();
    source.buffer = data; source.loop = sound.loop; source.loopEnd = Math.min(version.seconds, data.duration);
    source.connect(fade).connect(volume);
    source.onended = () => { if (now[kind] === me) stop(kind); };
    me.end = () => { fade.gain.setTargetAtTime(0, ctx.currentTime, 0.05); source.stop(ctx.currentTime + 0.3); };
    source.start();
  } catch {
    // Some browsers do not allow the way above. A plain player still works.
    if (now[kind] !== me) return;
    let url;
    try { url = URL.createObjectURL(new Blob([await fileOf(version)], { type: 'audio/mpeg' })); } catch { stop(kind); button.title = 'This did not load. Try again.'; return; }
    if (now[kind] !== me) return URL.revokeObjectURL(url);
    const plain = new Audio(url);
    plain.loop = sound.loop; plain.volume = Math.min(1, (mine.volume / 100) ** 2 * 1.6);
    plain.onended = () => { if (now[kind] === me) stop(kind); };
    me.end = () => { plain.pause(); URL.revokeObjectURL(url); };
    try { await plain.play(); } catch { stop(kind); button.title = 'This did not play. Try again.'; return; }
  }
  button.classList.remove('busy'); button.classList.add('on');
}

const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
function row(sound) {
  const box = el('div', { className: 'sound', id: 's-' + sound.id });
  box.setAttribute('role', 'group'); box.setAttribute('aria-label', sound.name);
  const versions = el('div', { className: 'versions' }), picks = [];
  const none = el('button', { className: 'quiet none', textContent: 'None of these' });
  const show = () => {
    const { pick } = choice(sound);
    for (const [name, b] of picks) { b.setAttribute('aria-pressed', String(pick === name)); b.textContent = pick === name ? 'Picked' : 'Pick'; }
    none.setAttribute('aria-pressed', String(pick === 'none'));
    box.classList.toggle('done', !!pick); count();
  };
  const choose = (pick) => { const c = choice(sound); if (c.pick === pick) delete c.pick; else c.pick = pick; save(); show(); };
  for (const v of sound.versions) {
    const b = el('button', { className: 'play' + (sound.loop ? ' loops' : '') }, v.name);
    b.onclick = () => void play(sound, v, b);
    const p = el('button', { className: 'pick' }); p.setAttribute('aria-label', 'Pick ' + v.name); p.onclick = () => choose(v.name);
    picks.push([v.name, p]); versions.append(el('div', { className: 'version' }, b, p));
  }
  none.onclick = () => choose('none');
  const add = el('button', { className: 'quiet add', textContent: 'Add a note' });
  const note = el('input', { className: 'note', type: 'text', maxLength: 300, placeholder: 'Your note', hidden: true }); note.setAttribute('aria-label', 'Note about ' + sound.name);
  const open = () => { note.hidden = false; add.hidden = true; };
  add.onclick = () => { open(); note.focus(); };
  note.oninput = () => { choice(sound).note = note.value; save(); };
  if (choice(sound).note) { note.value = choice(sound).note; open(); }
  const before = [sound.liked && 'you liked ' + sound.liked, sound.said && '“' + sound.said + '”'].filter(Boolean).join(', ');
  box.append(el('h3', { textContent: sound.name }), el('span', { className: 'when dim', textContent: [sound.when, sound.more].filter(Boolean).join(' ') }), ...(before ? [el('p', { className: 'said', textContent: 'Last time: ' + before })] : []), versions, el('div', { className: 'more' }, none, add, note));
  requestAnimationFrame(show);
  return box;
}
const left = (sounds) => sounds.filter((s) => !mine.choices[s.id]?.pick);
function count() {
  $('count').textContent = `${ALL.length - left(ALL).length} of ${ALL.length} chosen`;
  for (const g of GROUPS) $('nav-' + g.id).textContent = `${g.name} ${g.sounds.length - left(g.sounds).length}/${g.sounds.length}`;
  $('next').disabled = !left(ALL).length;
}
for (const g of GROUPS) {
  $('nav').append(el('a', { href: '#' + g.id, id: 'nav-' + g.id }));
  $('groups').append(el('section', { id: g.id }, el('h2', { textContent: g.name }), ...g.sounds.map(row)));
}
$('volume').value = mine.volume;
$('volume').oninput = (e) => { mine.volume = +e.target.value; setVolume(); save(); };
$('stop').onclick = () => { stop('loop'); stop('once'); };
$('next').onclick = () => $('s-' + left(ALL)[0].id).scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
function text() {
  const out = [`My realistic sound picks (${ALL.length - left(ALL).length} of ${ALL.length})`];
  for (const g of GROUPS) {
    const found = g.sounds.flatMap((s) => {
      const { pick, note } = choice(s), n = note?.trim();
      if (!pick && !n) return [];
      return [`${s.name}: ${!pick ? 'not chosen' : pick === 'none' ? 'none of these' : pick}${n ? ` (note: ${n})` : ''}`];
    });
    if (found.length) out.push('', g.name.toUpperCase(), ...found);
  }
  return out.join('\n');
}
$('copy').onclick = async () => {
  const t = text(); $('picks-text').value = t;
  let ok = true;
  try { await navigator.clipboard.writeText(t); } catch { ok = false; }
  $('picks-status').textContent = ok ? 'Copied. Paste it into our chat.' : 'Select the text below and copy it.';
  $('picks').showModal();
  if (!ok) $('picks-text').select();
};
$('picks-close').onclick = () => $('picks').close();
