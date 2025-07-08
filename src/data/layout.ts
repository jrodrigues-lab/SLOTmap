import type { Slot } from '@/types';

// This function generates a complete grid of all possible slots based on a defined layout.
// This represents the entire yard. The Excel upload will then fill in the occupied slots from this master list.
export function generateInitialGrid(): Slot[] {
  const slots: Slot[] = [];
  
  // The module numbers start at 2 and increment by 4.
  const moduleNumbers: string[] = [];
  for (let i = 2; i <= 54; i += 4) {
      moduleNumbers.push(`${i}`.padStart(2, '0'));
  }
  
  // Per user request, the streets (columns) for every group are numbered 1 through 6.
  const streetNumbers = Array.from({ length: 6 }, (_, i) => `${i + 1}`);
  
  // Heights (rows) are letters A through D. 'E' is blocked as per user request.
  const heights = ['A', 'B', 'C', 'D'];

  let idCounter = 1;

  for (const moduleNum of moduleNumbers) {
    const groupKey = `A05${moduleNum}`; // This creates 'A0502', 'A0506', etc.
    
    for (const streetNum of streetNumbers) {
      for (const height of heights) {
        
        // The slot label is a concatenation of the parts, used for matching with uploaded data.
        // e.g., A053403D
        const streetPadded = streetNum.padStart(2, '0');
        const label = `${groupKey}${streetPadded}${height}`;
        
        slots.push({
          id: `slot-layout-${idCounter++}`,
          label,
          available: true,
          block: groupKey,      // Used for grouping in the grid view.
          street: streetNum,    // Used for column headers in the grid view.
          module: moduleNum,    // Stored for consistency.
          height: height,       // Used for row headers in the grid view.
          containerId: undefined,
          cargoType: undefined,
          shipName: undefined,
        });
      }
    }
  }
  return slots;
}
