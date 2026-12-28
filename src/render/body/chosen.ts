/** Which model the player has. The old one stays for comparing, in the testing area. */
export type Body = 'old' | 'new';

const KEY = 'dungeon-crawler-body';
export function body(): Body {
  try {
    return localStorage.getItem(KEY) === 'old' ? 'old' : 'new';
  } catch {
    return 'new';
  }
}
/** False if the browser keeps nothing, and then it cannot be changed. Models are made once, so the page has to start again. */
export function wear(which: Body): boolean {
  try {
    localStorage.setItem(KEY, which);
    return true;
  } catch {
    return false;
  }
}
