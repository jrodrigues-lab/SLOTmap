import type { Slot } from '@/types';

// This function generates a complete grid of all possible slots based on a defined layout.
// This represents the entire yard. The Excel upload will then fill in the occupied slots from this master list.
export function generateInitialGrid(): Slot[] {
  const slots: Slot[] = [];
  const blocks = ['A05']; // Only use block A05 to generate 6 street groups.
  // The user's example data (e.g., A05-31-01-A) implies streets are numbered like this.
  const streets = Array.from({ length: 6 }, (_, i) => `${30 + i}`); // 30-35
  // And modules are numbered sequentially from 1 to 6.
  const modules = Array.from({ length: 6 }, (_, i) => `${1 + i}`.padStart(2, '0')); // 01-06
  const heights = ['A', 'B', 'C', 'D', 'E'];

  let idCounter = 1;

  for (const block of blocks) {
    for (const street of streets) {
      for (const module of modules) {
        for (const height of heights) {
          // The label format must exactly match the one generated in the ExcelUploader
          const label = `${block}-${street}-${module}-${height}`;
          slots.push({
            id: `slot-layout-${idCounter++}`,
            label,
            available: true,
            block,
            street,
            module,
            height,
            containerId: undefined,
            cargoType: undefined,
            shipName: undefined,
          });
        }
      }
    }
  }
  return slots;
}
