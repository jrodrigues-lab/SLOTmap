import type { Slot } from '@/types';

// This function generates a complete grid of all possible slots based on a defined layout.
// This represents the entire yard. The Excel upload will then fill in the occupied slots from this master list.
export function generateInitialGrid(): Slot[] {
  const slots: Slot[] = [];
  let idCounter = 1;

  const createSlotsForBlock = (
    prefix: string,
    moduleConfig: { start: number; end: number; step: number },
    streetCount: number,
    heights: string[]
  ) => {
    for (let i = moduleConfig.start; i <= moduleConfig.end; i += moduleConfig.step) {
      const moduleNum = `${i}`.padStart(2, '0');
      const groupKey = `${prefix}${moduleNum}`;
      const streetNumbers = Array.from({ length: streetCount }, (_, j) => `${j + 1}`);

      for (const streetNum of streetNumbers) {
        for (const height of heights) {
          const streetPadded = streetNum.padStart(2, '0');
          const label = `${groupKey}${streetPadded}${height}`;
          
          slots.push({
            id: `slot-layout-${idCounter++}`,
            label,
            available: true,
            block: groupKey,
            street: streetNum,
            module: moduleNum,
            height: height,
            containerId: undefined,
            cargoType: undefined,
            shipName: undefined,
          });
        }
      }
    }
  };

  // Configuration for A02 blocks. Assuming modules 01 through 05.
  createSlotsForBlock('A02', { start: 1, end: 5, step: 1 }, 6, ['A', 'B', 'C', 'D', 'E']);
  createSlotsForBlock('A03', { start: 1, end: 5, step: 1 }, 6, ['A', 'B', 'C', 'D', 'E']);
  createSlotsForBlock('A04', { start: 1, end: 5, step: 1 }, 6, ['A', 'B', 'C', 'D', 'E']);

  // Configuration for A05 blocks
  createSlotsForBlock('A05', { start: 2, end: 54, step: 4 }, 6, ['A', 'B', 'C', 'D', 'E']);

  createSlotsForBlock('A06', { start: 1, end: 5, step: 1 }, 6, ['A', 'B', 'C', 'D', 'E']);
  createSlotsForBlock('A07', { start: 1, end: 5, step: 1 }, 6, ['A', 'B', 'C', 'D', 'E']);
  createSlotsForBlock('A08', { start: 1, end: 5, step: 1 }, 6, ['A', 'B', 'C', 'D', 'E']);
  createSlotsForBlock('A09', { start: 1, end: 5, step: 1 }, 6, ['A', 'B', 'C', 'D', 'E']);

  return slots;
}
