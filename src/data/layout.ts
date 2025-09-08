
import type { Slot } from '@/types';
import type { UploadedSlotData } from '@/components/excel-uploader';

// This file now dynamically generates the grid based on uploaded data,
// correctly interpreting the relationship between 20ft (odd) and 40ft (even) modules.

// Base layout definition: specifies streets and heights for each block.
// This is now a blueprint, not a static grid generator.
const YARD_BLUEPRINT: { [block: string]: { maxHeight: number; streets: number } } = {
    'A02': { maxHeight: 5, streets: 6 },
    'A03': { maxHeight: 5, streets: 6 },
    'A04': { maxHeight: 5, streets: 6 },
    'A05': { maxHeight: 5, streets: 6 },
    'A06': { maxHeight: 5, streets: 6 },
    'A07': { maxHeight: 5, streets: 6 },
    'A08': { maxHeight: 5, streets: 6 },
    'A09': { maxHeight: 5, streets: 6 },
    'A11': { maxHeight: 5, streets: 6 },
    'A12': { maxHeight: 5, streets: 6 },
    'A13': { maxHeight: 5, streets: 6 },
    'A14': { maxHeight: 5, streets: 6 },
    'B02': { maxHeight: 5, streets: 6 },
    'B03': { maxHeight: 6, streets: 6 }, // Powered
    'B04': { maxHeight: 6, streets: 6 }, // Powered
    'B05': { maxHeight: 6, streets: 6 }, // Powered
    'B06': { maxHeight: 5, streets: 6 },
    'B07': { maxHeight: 5, streets: 6 },
    'B08': { maxHeight: 5, streets: 6 },
    'B09': { maxHeight: 5, streets: 6 },
    'B11': { maxHeight: 5, streets: 6 },
    'B12': { maxHeight: 5, streets: 6 },
    'B13': { maxHeight: 5, streets: 6 },
    'B14': { maxHeight: 5, streets: 6 },
    'B15': { maxHeight: 5, streets: 6 },
    'C02': { maxHeight: 6, streets: 6 }, // Powered
    'C03': { maxHeight: 6, streets: 6 }, // Powered
    'C04': { maxHeight: 6, streets: 6 }, // Powered
    'C05': { maxHeight: 5, streets: 6 },
    'C06': { maxHeight: 5, streets: 6 },
    'C07': { maxHeight: 5, streets: 6 },
    'C08': { maxHeight: 5, streets: 6 },
    'C09': { maxHeight: 5, streets: 6 },
    'C10': { maxHeight: 5, streets: 6 },
    'C11': { maxHeight: 5, streets: 6 },
    'C12': { maxHeight: 5, streets: 6 },
    'C13': { maxHeight: 5, streets: 6 },
    'C14': { maxHeight: 5, streets: 6 },
};

const POWERED_BLOCKS = ['B03', 'B04', 'B05', 'C02', 'C03', 'C04'];
const ALL_HEIGHTS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * Creates a single, empty slot based on a label.
 * @param label The full position label (e.g., "A020601A").
 * @param idCounter A unique number for the slot ID.
 * @returns A Slot object.
 */
function createSlotFromLabel(label: string, idCounter: number): Slot | null {
    const block = label.substring(0, 3);
    const module = label.substring(3, 5);
    const street = label.substring(5, 7);
    const height = label.substring(7, 8);

    if (!YARD_BLUEPRINT[block]) return null;

    // Assign a base cargoType to every slot upon creation based on block power.
    const initialCargoType = POWERED_BLOCKS.includes(block) ? 'reefer' : 'dry';

    return {
        id: `slot-layout-${idCounter}`,
        label: label,
        available: true,
        isBlocked: false,
        block: block,
        module: module,
        street: parseInt(street, 10).toString(), // Store without leading zero
        height: height,
        containerId: undefined,
        cargoType: initialCargoType, // All slots now have a base capacity type
        shipName: undefined,
        service: undefined,
        category: undefined,
    };
}


/**
 * Generates the entire yard grid dynamically based on the uploaded data.
 * @param uploadedData The data from the Excel file.
 * @param manuallyBlockedSlots A list of slots that were blocked by the user before upload.
 * @returns An object containing the final list of slots and statistics about the upload.
 */
export function generateGridFromData(
    uploadedData: Map<string, UploadedSlotData>,
    manuallyBlockedSlots: Slot[]
): { slots: Slot[]; stats: { updatedCount: number; conflictCount: number; notFoundCount: number } } {
    
    const finalSlotsMap = new Map<string, Slot>();
    let idCounter = 1;
    let updatedCount = 0;
    let conflictCount = 0;

    // --- Step 1: Process uploaded data to determine the required layout ---
    const requiredModules = new Set<string>(); // e.g., "A0205"

    uploadedData.forEach((data, label) => {
        const block = label.substring(0, 3);
        const moduleNumber = parseInt(label.substring(3, 5), 10);
        
        if (!YARD_BLUEPRINT[block]) return;

        const moduleKey = `${block}${label.substring(3, 5)}`;
        requiredModules.add(moduleKey);

        // Your logic: A 40ft module (even number) implies the existence of two 20ft positions.
        // We need to ensure the layout accounts for all positions based on the module numbers present.
        // If an even number (40ft position) is found, its corresponding 20ft modules (e.g., 49 & 51 for position 50)
        // are implicitly part of the structure, but we only need to generate based on the modules listed in the data.
        // The key is to generate all slots for a module that appears in the data.
    });


    // --- Step 2: Build the grid based on the required modules ---
    requiredModules.forEach(moduleKey => {
        const block = moduleKey.substring(0, 3);
        const module = moduleKey.substring(3, 5);
        const blueprint = YARD_BLUEPRINT[block];

        if (!blueprint) return;

        const heightsForBlock = ALL_HEIGHTS.slice(0, blueprint.maxHeight);
        
        for (let s = 1; s <= blueprint.streets; s++) {
            for (const h of heightsForBlock) {
                const streetPadded = s.toString().padStart(2, '0');
                const label = `${block}${module}${streetPadded}${h}`;
                
                if (!finalSlotsMap.has(label)) {
                    const newSlot = createSlotFromLabel(label, idCounter++);
                    if (newSlot) {
                        finalSlotsMap.set(label, newSlot);
                    }
                }
            }
        }
    });
    
    // --- Step 3: Apply uploaded data and manually blocked slots to the generated grid ---
    const manuallyBlockedLabels = new Set(manuallyBlockedSlots.map(s => s.label));

    finalSlotsMap.forEach((slot, label) => {
        const uploadedSlotData = uploadedData.get(label);
        const isManuallyBlocked = manuallyBlockedLabels.has(label);
        
        let finalSlot = slot;

        // Case 1: Slot was manually blocked by the user
        if (isManuallyBlocked) {
            finalSlot = {
                ...slot,
                isBlocked: true,
                available: false,
                containerId: undefined,
                shipName: undefined,
                service: undefined,
                category: undefined,
                // Do not override the base cargoType
                isConflict: false,
            };
            // If it's also in the upload, it's a conflict
            if (uploadedSlotData) {
                conflictCount++;
                finalSlot.isConflict = true;
                finalSlot.containerId = uploadedSlotData.containerId;
                finalSlot.shipName = uploadedSlotData.shipName;
                finalSlot.service = uploadedSlotData.service;
                finalSlot.category = uploadedSlotData.category;
                // The cargoType from the sheet now represents the container, not the slot capacity
                finalSlot.containerCargoType = uploadedSlotData.cargoType; 
            }
        } 
        // Case 2: Slot is in the uploaded data (and not manually blocked)
        else if (uploadedSlotData) {
            updatedCount++;
            finalSlot = {
                ...slot,
                available: false,
                isBlocked: false,
                isConflict: false,
                containerId: uploadedSlotData.containerId,
                shipName: uploadedSlotData.shipName,
                service: uploadedSlotData.service,
                category: uploadedSlotData.category,
                 // The cargoType from the sheet now represents the container, not the slot capacity
                containerCargoType: uploadedSlotData.cargoType,
            };
        }

        finalSlotsMap.set(label, finalSlot);
    });
    
    const finalSlots = Array.from(finalSlotsMap.values());
    const notFoundCount = Array.from(uploadedData.keys()).filter(label => !finalSlotsMap.has(label)).length;

    return {
        slots: finalSlots,
        stats: { updatedCount, conflictCount, notFoundCount }
    };
}
