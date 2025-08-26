import type { Slot } from '@/types';

// This function generates a complete grid of all possible slots based on a defined layout.
// This represents the entire yard. The Excel upload will then fill in the occupied slots from this master list.
export function generateInitialGrid(): Slot[] {
  const finalSlots: Slot[] = [];
  let idCounter = 1;

  // Combine old and new blocks
  const allBlocks = {
    'A02': 5, 'A03': 5, 'A04': 5, 'A05': 5, // Blocos antigos com 5 alturas
    'B03': 5, 'B04': 5, 'B05': 5,           // Novos blocos com 5 alturas
    'B06': 4, 'B07': 4,                     // Novos blocos com 4 alturas
    'C02': 5, 'C03': 5, 'C04': 5            // Novos blocos com 5 alturas
  };

  const allHeights = ['A', 'B', 'C', 'D', 'E'];
  
  // Dynamically generate modules. They are pairs starting from 06 and incrementing by 4, so 06, 10, 14, ..., 46.
  const modules: string[] = [];
  for (let i = 6; i <= 46; i += 4) {
    modules.push(i.toString().padStart(2, '0'));
  }

  const finalStreetCount = 6;

  Object.entries(allBlocks).forEach(([block, maxHeight]) => {
    const heightsForBlock = allHeights.slice(0, maxHeight);

    modules.forEach(module => {
      // The module key is the main block + submodule, e.g., A0206, A0310
      const moduleKey = `${block}${module}`;
      
      // Exclude module A0522 from generation
      if (moduleKey === 'A0522') {
        return; // Skip this module for A05
      }

      for(let street = 1; street <= finalStreetCount; street++) {
        for(const height of heightsForBlock) {
          const streetPadded = street.toString().padStart(2, '0');
          // The label is the full identifier, e.g., A020601A
          const label = `${moduleKey}${streetPadded}${height}`;
          
          const isPreBlocked = false; // All slots start unblocked now

          finalSlots.push({
            id: `slot-layout-${idCounter++}`,
            label: label,
            available: !isPreBlocked,
            isBlocked: isPreBlocked,
            block: block, // e.g. A02
            module: module, // e.g. 06
            street: street.toString(),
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
