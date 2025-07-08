import type { Slot } from '@/types';

// This function generates a complete grid of all possible slots based on a defined layout.
// This represents the entire yard. The Excel upload will then fill in the occupied slots from this master list.
export function generateInitialGrid(): Slot[] {
  const slots: Slot[] = [];
  const blocks = ['A05'];
  // Wider range to accommodate various user data formats (e.g., streets "30" through "35")
  const streets = Array.from({ length: 6 }, (_, i) => `${30 + i}`);
  // Wider range to accommodate various user data formats (e.g., modules "01" through "22")
  const modules = Array.from({ length: 22 }, (_, i) => `${1 + i}`.padStart(2, '0'));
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
