"use client";

import { cn } from "@/lib/utils";
import type { Slot } from "@/types";
import { Snowflake, Box, AlertTriangle, Ban } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface SlotProps {
  slot: Slot;
  onDoubleClick: (event: React.MouseEvent) => void;
  isHidden?: boolean;
  isShipFiltered?: boolean;
}

export default function SlotComponent({ slot, onDoubleClick, isHidden, isShipFiltered }: SlotProps) {
  const Icon = slot.isConflict
    ? AlertTriangle
    : slot.isBlocked
    ? Ban
    : slot.isMisplaced
    ? AlertTriangle
    : slot.cargoType === 'reefer' ? Snowflake : Box;
  
  if (isHidden) {
    return <div className="h-2.5 w-2.5 bg-muted/20" />;
  }

  const renderSlot = () => (
    <button
      onDoubleClick={onDoubleClick}
      aria-pressed={!slot.available}
      aria-label={`Posição ${slot.label}${slot.isConflict ? ' (Conflito)' : slot.isBlocked ? ' (Bloqueada)' : slot.isMisplaced ? ' (Fora de Posição)' : ''}`}
      className={cn(
        "relative h-2.5 w-2.5 transition-colors duration-200 flex items-center justify-center",
        "focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-accent focus:z-10",
        {
          "bg-red-600 text-white": !!slot.isConflict,
          "bg-warning text-warning-foreground": !slot.isConflict && !!slot.isBlocked,
          "bg-destructive text-destructive-foreground": !slot.isConflict && !slot.isBlocked && !!slot.isMisplaced,
          "bg-black text-white dark:bg-gray-300 dark:text-black": !slot.isConflict && !slot.isBlocked && !slot.isMisplaced && !slot.available && isShipFiltered,
          "bg-gray-700 text-white": !slot.isConflict && !slot.isBlocked && !slot.isMisplaced && !slot.available && slot.height === 'E' && !isShipFiltered,
          "bg-blue-600 text-white": !slot.isConflict && !slot.isBlocked && !slot.isMisplaced && !slot.available && slot.cargoType === 'reefer' && !isShipFiltered,
          "bg-green-600 text-white": !slot.isConflict && !slot.isBlocked && !slot.isMisplaced && !slot.available && slot.cargoType === 'dry' && !isShipFiltered,
          "bg-card hover:bg-muted/50": slot.available,
        },
      )}
    >
      {(!slot.available || slot.isBlocked || slot.isConflict || slot.isMisplaced) && (
        <Icon className="h-2 w-2 opacity-80" />
      )}
    </button>
  );

  if (slot.isMisplaced || (!slot.available && !slot.isBlocked)) {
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
