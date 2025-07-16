import type { Slot } from '@/types';

// This function generates a complete grid of all possible slots based on a defined layout.
// This represents the entire yard. The Excel upload will then fill in the occupied slots from this master list.
export function generateInitialGrid(): Slot[] {
  const finalSlots: Slot[] = [];
  let idCounter = 1;
  const mainBlocks = ['A02', 'A03', 'A04', 'A05', 'A06', 'A07', 'A08', 'A09'];
  // Corrected logic: Generates "01", "02", "03" ... "14"
  const subModules = Array.from({length: 14}, (_, i) => (i + 1).toString().padStart(2, '0')); 
  const finalHeights = ['A', 'B', 'C', 'D', 'E'];
  const finalStreetCount = 6;

  mainBlocks.forEach(mainBlock => {
    subModules.forEach(subModule => {
      // The block key is the main block + submodule, e.g., A0201, A0302
      const blockKey = `${mainBlock}${subModule}`;
      for(let street = 1; street <= finalStreetCount; street++) {
        for(const height of finalHeights) {
          const streetPadded = street.toString().padStart(2, '0');
          // The label is the full identifier, e.g., A020101A
          const label = `${blockKey}${streetPadded}${height}`;
          
          finalSlots.push({
            id: `slot-layout-${idCounter++}`,
            label: label,
            available: true,
            block: blockKey,
            street: street.toString(),
            module: mainBlock,
            height: height,
            containerId: undefined,
            cargoType: undefined,
            shipName: undefined,
          });
        }
      }
    })
  });

  return finalSlots;
}
