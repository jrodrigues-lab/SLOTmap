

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
  service?: string;
  category?: string;
  frghtKind?: string;
  isBlocked?: boolean;
  isConflict?: boolean;
  isPerfectStack?: boolean;
}

export interface Move {
  id: string;
  containerId: string;
  fromPosition: string;
  toPosition: string;
  date: string | null;
  turno?: string;
  moveKind?: string;
  carryChe?: string;
  category?: string;
  frghtKind?: string;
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
    
    
