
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
  const isMisplaced = slot.cargoType === 'reefer' && slot.height === 'E';

  const Icon = slot.isConflict
    ? AlertTriangle
    : slot.isBlocked
    ? Ban
    : isMisplaced
    ? AlertTriangle
    : slot.cargoType === 'reefer' ? Snowflake : Box;
  
  if (isHidden) {
    return <div className="h-4 w-4 bg-muted/20" />;
  }

  const renderSlot = () => (
    <button
      onDoubleClick={onDoubleClick}
      aria-pressed={!slot.available}
      aria-label={`Posição ${slot.label}${slot.isConflict ? ' (Conflito)' : slot.isBlocked ? ' (Bloqueada)' : isMisplaced ? ' (Fora de Posição)' : ''}`}
      className={cn(
        "relative h-4 w-4 transition-colors duration-200 flex items-center justify-center",
        "focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-accent focus:z-10",
        {
          "bg-red-600 text-white": !!slot.isConflict,
          "bg-warning text-warning-foreground": !slot.isConflict && !!slot.isBlocked,
          "bg-destructive text-destructive-foreground": !slot.isConflict && !slot.isBlocked && !!isMisplaced,
          "bg-black text-white dark:bg-gray-300 dark:text-black": !slot.isConflict && !slot.isBlocked && !isMisplaced && !slot.available && isShipFiltered,
          "bg-gray-700 text-white": !slot.isConflict && !slot.isBlocked && !isMisplaced && !slot.available && slot.height === 'E' && !isShipFiltered,
          "bg-blue-600 text-white": !slot.isConflict && !slot.isBlocked && !isMisplaced && !slot.available && slot.cargoType === 'reefer' && !isShipFiltered,
          "bg-green-600 text-white": !slot.isConflict && !slot.isBlocked && !isMisplaced && !slot.available && slot.cargoType === 'dry' && !isShipFiltered,
          "bg-card hover:bg-muted/50": slot.available,
        },
      )}
    >
      {(!slot.available || slot.isBlocked || slot.isConflict || isMisplaced) && (
        <Icon className="h-3 w-3 opacity-80" />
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
