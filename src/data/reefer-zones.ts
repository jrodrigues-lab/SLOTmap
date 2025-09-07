
// Defines the start and end modules for Reefer (RH) capacity for each block.
// Any module outside this range for a given block is considered Dry.
const REEFER_ZONES: { [block: string]: { start: number; end: number } } = {
    'A02': { start: 6, end: 46 },
    'A03': { start: 6, end: 46 },
    'A04': { start: 6, end: 46 },
    'A05': { start: 6, end: 46 },
    'A06': { start: 6, end: 46 },
    'A07': { start: 6, end: 46 },
    'A08': { start: 6, end: 46 },
    'A09': { start: 6, end: 46 },
    'B03': { start: 26, end: 70 },
    'B04': { start: 26, end: 70 },
    'B05': { start: 26, end: 70 },
    'B06': { start: 26, end: 70 },
    'B07': { start: 26, end: 70 },
    'B08': { start: 26, end: 70 },
    'C02': { start: 2, end: 62 },
    'C03': { start: 2, end: 62 },
    'C04': { start: 2, end: 62 },
    'B15': { start: 14, end: 44 },
    'B14': { start: 10, end: 78 },
};

/**
 * Determines if a slot is in a Reefer (RH) or Dry zone based on its block and module.
 * @param block The block identifier (e.g., 'A02').
 * @param module The module number as a string (e.g., '06').
 * @returns 'rh' if it's in a reefer zone, otherwise 'dry'.
 */
export function getSlotZone(block: string, module: string): 'rh' | 'dry' {
    const zone = REEFER_ZONES[block];
    if (!zone) {
        // If a block is not in the zone map, it's considered fully Dry.
        return 'dry';
    }

    const moduleNum = parseInt(module, 10);
    if (moduleNum >= zone.start && moduleNum <= zone.end) {
        return 'rh';
    }

    return 'dry';
}
