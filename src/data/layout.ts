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
      const blockKey = `${prefix}${moduleNum}`; // e.g. A0202
      const streetNumbers = Array.from({ length: streetCount }, (_, j) => `${j + 1}`);

      for (const streetNum of streetNumbers) {
        for (const height of heights) {
          const streetPadded = streetNum.padStart(2, '0');
          // e.g. A020201A
          const label = `${blockKey}${streetPadded}${height}`; 
          
          slots.push({
            id: `slot-layout-${idCounter++}`,
            label,
            available: true,
            block: blockKey,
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

  // Standard configuration for all blocks: start at module 2, end at 54, increment by 4.
  const moduleConfig = { start: 2, end: 54, step: 4 };
  const heights = ['A', 'B', 'C', 'D', 'E'];
  const streetCount = 6;

  createSlotsForBlock('A02', moduleConfig, streetCount, heights);
  createSlotsForBlock('A03', moduleConfig, streetCount, heights);
  createSlotsForBlock('A04', moduleConfig, streetCount, heights);
  createSlotsForBlock('A05', moduleConfig, streetCount, heights);
  createSlotsForBlock('A06', moduleConfig, streetCount, heights);
  createSlotsForBlock('A07', moduleConfig, streetCount, heights);
  createSlotsForBlock('A08', moduleConfig, streetCount, heights);
  createSlotsForBlock('A09', moduleConfig, streetCount, heights);

  return slots;
}
