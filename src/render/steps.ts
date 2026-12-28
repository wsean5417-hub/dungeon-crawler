/** Work that can be put down after every little bit of it, so that it can be done while somebody plays without holding up a frame. */
export type Steps<T = void> = Generator<void, T, void>;

/** All of it at once, for when it is needed right now. */
export function atOnce<T>(steps: Steps<T>): T {
  for (;;) {
    const { done, value } = steps.next();
    if (done) return value;
  }
}
