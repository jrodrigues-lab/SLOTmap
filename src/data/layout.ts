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
      const moduleNumPart = `${i}`.padStart(2, '0');
      
      for (let j = 0; j < 2; j++) { // Two sub-blocks per module number, e.g., 02 and 03 for A02
        const moduleNum = `${parseInt(moduleNumPart) + j}`;
        const blockKey = `${prefix}${moduleNum.padStart(2,'0')}`; // e.g., A0202, A0203
        
        const streetNumbers = Array.from({ length: streetCount }, (_, k) => `${k + 1}`);
        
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
              module: `${prefix}${moduleNumPart}`, // Group by A02, A03, etc.
              height: height,
              containerId: undefined,
              cargoType: undefined,
              shipName: undefined,
            });
          }
        }
      }
    }
  };

  const moduleConfig = { start: 2, end: 8, step: 2 }; // e.g., 2, 4, 6, 8
  const heights = ['A', 'B', 'C', 'D', 'E'];
  const streetCount = 6;

  ['A02', 'A03', 'A04', 'A05', 'A06', 'A07', 'A08', 'A09'].forEach(blockPrefix => {
    const startModule = parseInt(blockPrefix.substring(3,5));
    const config = { start: startModule, end: startModule + 48, step: 2 };
     if (blockPrefix === 'A02') {
       createSlotsForBlock('A', {start: 2, end: 54, step: 2}, streetCount, heights);
     }
  });


  // This is a corrected and simplified version of the logic
  const finalSlots: Slot[] = [];
  idCounter = 1;
  const mainBlocks = ['A02', 'A03', 'A04', 'A05', 'A06', 'A07', 'A08', 'A09'];
  const subModules = Array.from({length: 14}, (_, i) => (i*4+2).toString().padStart(2, '0')); // 02, 06, 10...54
  const finalHeights = ['A', 'B', 'C', 'D', 'E'];
  const finalStreetCount = 6;

  mainBlocks.forEach(mainBlock => {
    subModules.forEach(subModule => {
      const blockKey = `${mainBlock}${subModule}`;
      for(let street = 1; street <= finalStreetCount; street++) {
        for(const height of finalHeights) {
          const streetPadded = street.toString().padStart(2, '0');
          const label = `${blockKey}${streetPadded}${height}`;
          
          finalSlots.push({
            id: `slot-layout-${idCounter++}`,
            label,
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
