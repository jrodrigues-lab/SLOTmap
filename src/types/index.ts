

export interface Slot {
  id: string;
  label: string;
  available: boolean;
  block: string; // e.g. A02, A03, A04
  module: string; // e.g. 06, 10, 14
  street: string;
  height: string;
  containerId?: string;
  // This represents the capacity of the slot itself (e.g. a reefer-enabled slot)
  cargoType?: 'reefer' | 'dry' | 'universal'; 
  // This represents the type of the container in the slot, from the upload
  containerCargoType?: 'reefer' | 'dry';
  shipName?: string;
  service?: string;
  category?: string;
  isBlocked?: boolean;
  isConflict?: boolean;
  isPerfectStack?: boolean;
}


// --- AI Flow Types ---

interface YardStats {
  totalCapacity: number;
  occupied: number;
  available: number;
  blocked: number;
  occupationPercentage: number;
}

interface BlockStat {
  block: string;
  total: number;
  occupied: number;
  occupationPercentage: number;
}

interface RemovalStat {
  shipName: string;
  dryRemovals: number;
  reeferRemovals: number;
}

interface ServiceStat {
    service: string;
    total: number;
    reefer: number;
    dry: number;
}

interface OccupiedSlotInfo {
  containerId?: string;
  label: string;
  block: string;
  height: string;
  cargoType?: 'reefer' | 'dry';
  shipName?: string;
  service?: string;
}

export interface YardData {
  yardStats: YardStats;
  blockStats: BlockStat[];
  removalStats: RemovalStat[];
  serviceStats: ServiceStat[];
  poweredBlocksOnE: string[];
}

export interface ChatMessage {
    role: 'user' | 'model';
    content: string;
}

export interface ChatInput {
    yardData: Omit<YardData, 'occupiedSlotsList'>;
    history: ChatMessage[];
}

export interface ChatOutput {
    answer: string;
}

export interface YardInsightsInput {
  yardData: YardData;
}

export interface YardInsightsOutput {
  insights: string;
}

    