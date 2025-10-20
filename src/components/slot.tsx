
"use client";

import { cn } from "@/lib/utils";
import type { Slot } from "@/types";
import { Snowflake, Box, AlertTriangle, Ban } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const POWERED_BLOCKS_ON_E = ['B03', 'B04', 'B05', 'C02', 'C03', 'C04'];

interface SlotProps {
  slot: Slot;
  onDoubleClick: (event: React.MouseEvent) => void;
  isHidden?: boolean;
  isShipSelected?: boolean;
  isAnyFilterActive?: boolean;
  shipColor?: string;
}

export default function SlotComponent({ slot, onDoubleClick, isHidden, isShipSelected, isAnyFilterActive, shipColor }: SlotProps) {
  const isMisplaced = slot.cargoType === 'reefer' && slot.height === 'E' && !POWERED_BLOCKS_ON_E.includes(slot.block);

  const Icon = slot.isConflict
    ? AlertTriangle
    : slot.isBlocked
    ? Ban
    : isMisplaced
    ? AlertTriangle
    : slot.cargoType === 'reefer' ? Snowflake : Box;
  
  if (isHidden) {
    return <div className="h-3 w-3 bg-muted/20" />;
  }
  
  const slotStyle = {
    backgroundColor: shipColor ? shipColor : undefined,
  };

  const renderSlot = () => (
    <button
      onDoubleClick={onDoubleClick}
      aria-pressed={!slot.available}
      aria-label={`Posição ${slot.label}${slot.isConflict ? ' (Conflito)' : slot.isBlocked ? ' (Bloqueada)' : isMisplaced ? ' (Fora de Posição)' : ''}`}
      className={cn(
        "relative h-3 w-3 transition-colors duration-200 flex items-center justify-center",
        "focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-accent focus:z-10",
        {
          // Highest priority: special states
          "bg-red-600 text-white": !!slot.isConflict,
          "bg-warning text-warning-foreground": !slot.isConflict && !!slot.isBlocked,
          "bg-destructive text-destructive-foreground": !slot.isConflict && !slot.isBlocked && !!isMisplaced,
          
          // Perfect Stack highlight (high priority)
          "bg-black text-white": slot.isPerfectStack,

          // Available slot
          "bg-card hover:bg-muted/50": slot.available,

          // Occupied states
          "text-white": !slot.available, // White icon for all occupied
          
          // Filter behaviors (only apply if not in a special state and not a perfect stack)
          "bg-muted-foreground/50": isAnyFilterActive && !isShipSelected && !slot.available && !slot.isConflict && !slot.isBlocked && !isMisplaced && !slot.isPerfectStack,
          
          // Default occupied colors (when no filter is active and not perfect stack)
          "bg-blue-600": !isAnyFilterActive && !slot.available && !slot.isConflict && !slot.isBlocked && !isMisplaced && slot.cargoType === 'reefer' && !slot.isPerfectStack,
          "bg-green-600": !isAnyFilterActive && !slot.available && !slot.isConflict && !slot.isBlocked && !isMisplaced && slot.cargoType === 'dry' && !slot.isPerfectStack,
          "bg-secondary-foreground": !isAnyFilterActive && !slot.available && !slot.isConflict && !slot.isBlocked && !isMisplaced && slot.height === 'E' && !slot.cargoType && !slot.isPerfectStack,
        }
      )}
      style={slotStyle}
    >
      {(!slot.available || slot.isBlocked || slot.isConflict || isMisplaced) && (
        <Icon className="h-2 w-2 opacity-80" />
      )}
    </button>
  );

  if (isMisplaced || (!slot.available && !slot.isBlocked)) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            {renderSlot()}
          </TooltipTrigger>
          <TooltipContent>
            <div className="text-sm">
              <p><span className="font-semibold">Contêiner:</span> {slot.containerId}</p>
              <p><span className="font-semibold">Navio:</span> {slot.shipName || 'N/A'}</p>
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }
  
  return renderSlot();
}
