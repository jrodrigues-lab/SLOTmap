
"use client";

import { cn } from "@/lib/utils";
import type { Slot } from "@/types";
import { Snowflake, Box, AlertTriangle, Ban } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface SlotProps {
  slot: Slot;
  onDoubleClick: (event: React.MouseEvent) => void;
  isHidden?: boolean;
  isShipSelected?: boolean;
  isAnyFilterActive?: boolean;
  shipColor?: string;
}

export default function SlotComponent({ slot, onDoubleClick, isHidden, isShipSelected, isAnyFilterActive, shipColor }: SlotProps) {
  const poweredBlocksOnE = ['B03', 'B04', 'B05', 'C02', 'C03', 'C04'];
  const isMisplaced = slot.cargoType === 'reefer' && slot.height === 'E' && !poweredBlocksOnE.includes(slot.block);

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

  const getSlotBackgroundColor = () => {
    if (isShipSelected && shipColor) {
      return shipColor;
    }
    if (slot.isConflict) return undefined;
    if (slot.isBlocked) return undefined;
    if (isMisplaced) return undefined;
    if (!slot.available) {
       if (isAnyFilterActive && !isShipSelected) {
         return 'hsl(var(--muted-foreground))';
       }
       if (slot.height === 'E') return 'hsl(var(--secondary-foreground))';
       if (slot.cargoType === 'reefer') return 'hsl(var(--primary))';
       if (slot.cargoType === 'dry') return '#16a34a'; // green-600
    }
    return undefined;
  };
  
  const slotStyle = {
    backgroundColor: getSlotBackgroundColor(),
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
          "bg-red-600 text-white": !!slot.isConflict,
          "bg-warning text-warning-foreground": !slot.isConflict && !!slot.isBlocked,
          "bg-destructive text-destructive-foreground": !slot.isConflict && !slot.isBlocked && !!isMisplaced,
          "bg-card hover:bg-muted/50": slot.available,
           // Default occupied colors when no filter is active
          "bg-primary text-white": !isAnyFilterActive && !slot.available && !slot.isConflict && !slot.isBlocked && !isMisplaced && slot.cargoType === 'reefer',
          "bg-green-600 text-white": !isAnyFilterActive && !slot.available && !slot.isConflict && !slot.isBlocked && !isMisplaced && slot.cargoType === 'dry',
          "bg-secondary-foreground text-white": !isAnyFilterActive && !slot.available && !slot.isConflict && !slot.isBlocked && !isMisplaced && slot.height === 'E',
          
          // Gray out non-selected when filter is active
          "bg-muted-foreground/50 text-white": isAnyFilterActive && !slot.available && !isShipSelected && !slot.isConflict && !slot.isBlocked && !isMisplaced,
          
           // Explicit color for selected ship
          "text-white": isShipSelected,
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
