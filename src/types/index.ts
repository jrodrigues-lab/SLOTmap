export interface Slot {
  id: string;
  label: string;
  available: boolean;
  block: string; // e.g. A02, A03, A04
  module: string; // e.g. 06, 10, 14
  street: string;
  height: string;
  containerId?: string;
  cargoType?: 'reefer' | 'dry';
  shipName?: string;
  isMisplaced?: boolean;
  isBlocked?: boolean;
  isConflict?: boolean;
}
