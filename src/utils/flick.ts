/** Whether a drag goes through when the finger lifts: past a third of the way, or flicked toward it. */
export function goes(moved: number, velocity: number, reach: number) {
  'worklet';
  // Half a second at its speed is about where a flick would come to rest.
  return moved + velocity / 2 > reach / 3;
}

/** How far something follows a finger past its end: less and less, and never as far as `most`. */
export function give(over: number, most: number) {
  'worklet';
  return (over * most) / (most + Math.abs(over));
}
