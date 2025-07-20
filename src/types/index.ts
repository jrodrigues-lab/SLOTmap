export interface Slot {
  id: string;
  label: string;
  available: boolean;
  block: string;
  module: string;
  street: string;
  height: string;
  containerId?: string;
  cargoType?: 'reefer' | 'dry';
  shipName?: string;
  isMisplaced?: boolean;
  isBlocked?: boolean;
  isConflict?: boolean;
}
