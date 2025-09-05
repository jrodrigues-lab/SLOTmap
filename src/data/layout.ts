
import type { Slot } from '@/types';

// This function generates a complete grid of all possible slots based on a defined layout.
// This represents the entire yard. The Excel upload will then fill in the occupied slots from this master list.
export function generateInitialGrid(): Slot[] {
  const finalSlots: Slot[] = [];
  let idCounter = 1;

  // Define the structure of the yard, with specific modules for each block.
  // This structure now reflects the understanding that even-numbered modules are for 40ft containers,
  // and odd-numbered ones are for 20ft containers, and they might occupy the same physical space.
  // We will generate slots only for the specified module numbers to represent the actual layout.
  const YARD_STRUCTURE: { [block: string]: { modules: number[]; maxHeight: number; streets: number } } = {
    'A02': { modules: [6, 10, 14, 18, 26, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66, 70, 74, 78, 82], maxHeight: 5, streets: 6 },
    'A03': { modules: [6, 10, 14, 18, 26, 30, 34, 38, 42, 46], maxHeight: 5, streets: 6 },
    'A04': { modules: [6, 10, 14, 18, 26, 30, 34, 38, 42, 46], maxHeight: 5, streets: 6 },
    'A05': { modules: [6, 10, 14, 18, 30, 34, 38, 42, 46], maxHeight: 5, streets: 6 },
    'A06': { modules: [6, 10, 14, 18, 26, 30, 34, 38, 42, 46], maxHeight: 5, streets: 6 },
    'A07': { modules: [6, 10, 14, 18, 26, 30, 34, 38, 42, 46], maxHeight: 5, streets: 6 },
    'A08': { modules: [6, 10, 14, 18, 26, 30, 34, 38, 42, 46], maxHeight: 5, streets: 6 },
    'A09': { modules: [6, 10, 14, 18, 26, 30, 34, 38, 42, 46], maxHeight: 5, streets: 6 },
    'B03': { modules: [26, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66, 70], maxHeight: 6, streets: 6 },
    'B04': { modules: [26, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66, 70], maxHeight: 6, streets: 6 },
    'B05': { modules: [26, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66, 70], maxHeight: 6, streets: 6 },
    'B06': { modules: [22, 26, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66, 70], maxHeight: 5, streets: 6 },
    'B07': { modules: [26, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66, 70], maxHeight: 5, streets: 6 },
    'B08': { modules: [26, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66, 70], maxHeight: 5, streets: 6 },
    'C02': { modules: [2, 5, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 67], maxHeight: 6, streets: 6 },
    'C03': { modules: [2, 6, 10, 14, 18, 22, 26, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66], maxHeight: 6, streets: 6 },
    'C04': { modules: [2, 6, 10, 14, 18, 22, 26, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66], maxHeight: 6, streets: 6 },
  };

  const allHeights = ['A', 'B', 'C', 'D', 'E', 'F'];

  for (const [block, { modules, maxHeight, streets }] of Object.entries(YARD_STRUCTURE)) {
    const heightsForBlock = allHeights.slice(0, maxHeight);

    for (const module of modules) {
      // Specific rule for C02 module 30, which has only 4 streets.
      const streetsForModule = (block === 'C02' && module === 30) ? 4 : streets;
      const modulePadded = module.toString().padStart(2, '0');

      for (let street = 1; street <= streetsForModule; street++) {
        for (const height of heightsForBlock) {
          const streetPadded = street.toString().padStart(2, '0');
          const label = `${block}${modulePadded}${streetPadded}${height}`;

          finalSlots.push({
            id: `slot-layout-${idCounter++}`,
            label: label,
            available: true,
            isBlocked: false,
            block: block,
            module: modulePadded,
            street: street.toString(),
            height: height,
            containerId: undefined,
            cargoType: undefined,
            shipName: undefined,
            service: undefined,
            category: undefined,
          });
        }
      }
    }
  }

  return finalSlots;
}
