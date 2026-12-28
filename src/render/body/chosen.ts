/** Which models the player and the troopers have. The old ones stay for comparing, in the testing area. */
export type Body = 'old' | 'new';

export type Wearer = 'player' | 'trooper';
const KEYS: Record<Wearer, string> = { player: 'dungeon-crawler-body', trooper: 'dungeon-crawler-troopers' };
export function body(who: Wearer = 'player'): Body {
  try {
    return localStorage.getItem(KEYS[who]) === 'old' ? 'old' : 'new';
  } catch {
    return 'new';
  }
}
/** False if the browser keeps nothing, and then it cannot be changed. Models are made once, so the page has to start again. */
export function wear(which: Body, who: Wearer = 'player'): boolean {
  try {
    localStorage.setItem(KEYS[who], which);
    return true;
  } catch {
    return false;
  }
}
