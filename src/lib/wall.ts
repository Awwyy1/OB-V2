/**
 * Places photographs on the wall. There are only two rows: one photo across the full width,
 * or two equal photos side by side. Used by the build and by the filter,
 * so a filtered wall is as even as the full one.
 */
export type Slot = 'wide' | 'left' | 'right';

export function arrange(landscape: boolean[]): Slot[] {
  const slots: Slot[] = [];
  for (let i = 0; i < landscape.length;) {
    const left = landscape.length - i;
    const afterWide = slots.at(-1) === 'wide';
    if (left === 1 && afterWide) {
      // Nobody hangs alone under a full row: the last two share one.
      slots.splice(-1, 1, 'left', 'right');
      i += 1;
    } else if (left === 1 || (left > 2 && landscape[i] && !afterWide)) {
      slots.push('wide');
      i += 1;
    } else {
      slots.push('left', 'right');
      i += 2;
    }
  }
  return slots;
}

/** Image widths for the two kinds of place. */
export const slotSizes = (slot: Slot) => (slot === 'wide' ? '94vw' : '(max-width: 700px) 90vw, 47vw');
