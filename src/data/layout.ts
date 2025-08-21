import type { Slot } from '@/types';

// This function generates a complete grid of all possible slots based on a defined layout.
// This represents the entire yard. The Excel upload will then fill in the occupied slots from this master list.
export function generateInitialGrid(): Slot[] {
  const finalSlots: Slot[] = [];
  let idCounter = 1;
  const mainBlocks = ['A02', 'A03', 'A04', 'A05', 'A06', 'A07', 'A08', 'A09'];
  
  // Dynamically generate sub-modules. They are pairs starting from 02 and incrementing by 4, so 02, 06, 10, 14, etc.
  const subModules: string[] = [];
  for (let i = 2; i <= 46; i += 4) {
    subModules.push(i.toString().padStart(2, '0'));
  }

  const finalHeights = ['A', 'B', 'C', 'D', 'E'];
  const finalStreetCount = 6;

  mainBlocks.forEach(mainBlock => {
    subModules.forEach(subModule => {
      // The block key is the main block + submodule, e.g., A0202, A0306
      const blockKey = `${mainBlock}${subModule}`;
      for(let street = 1; street <= finalStreetCount; street++) {
        for(const height of finalHeights) {
          const streetPadded = street.toString().padStart(2, '0');
          // The label is the full identifier, e.g., A020201A
          const label = `${blockKey}${streetPadded}${height}`;
          
          const isPreBlocked = false; // All slots start unblocked now

          finalSlots.push({
            id: `slot-layout-${idCounter++}`,
            label: label,
            available: !isPreBlocked,
            isBlocked: isPreBlocked,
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
