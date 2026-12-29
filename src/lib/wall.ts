/**
 * Places photographs on the gallery wall. Used by the build and by the filter,
 * so a filtered wall is arranged as carefully as the full one.
 */
export type Slot = 'wide' | 'inset' | 'solo-right' | 'solo-left' | 'pair-left' | 'pair-right';

/** Blog: one lead story, then the pictures change sides. */
export const postSlot = (i: number) => (i === 0 ? 'lead' : i % 2 ? 'right' : 'left');

export function arrange(landscape: boolean[]): Slot[] {
  const slots: Slot[] = [];
  let wides = 0;
  let solos = 0;
  for (let i = 0; i < landscape.length; i += 1) {
    if (landscape[i]) {
      slots.push(wides % 2 ? 'inset' : 'wide');
      wides += 1;
      // The first upright photo stands beside the page title, so it is never half of a pair.
    } else if (i > 0 && i + 1 < landscape.length && !landscape[i + 1]) {
      slots.push('pair-left', 'pair-right');
      i += 1;
    } else {
      slots.push(solos % 2 ? 'solo-left' : 'solo-right');
      solos += 1;
    }
  }
  return slots;
}
