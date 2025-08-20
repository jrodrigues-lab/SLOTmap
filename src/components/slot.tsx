"use client";

import { cn } from "@/lib/utils";
import type { Slot } from "@/types";
import { Snowflake, Box, AlertTriangle, Ban } from "lucide-react";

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
  
  return (
    <button
      onDoubleClick={onDoubleClick}
      aria-pressed={!slot.available}
      aria-label={`Posição ${slot.label}${slot.isConflict ? ' (Conflito)' : slot.isBlocked ? ' (Bloqueada)' : slot.isMisplaced ? ' (Fora de Posição)' : ''}`}
      className={cn(
        "relative h-2.5 w-2.5 transition-colors duration-200 flex items-center justify-center",
        "focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-accent focus:z-10",
        {
          "bg-red-600 text-white": !!slot.isConflict,
          "bg-orange-500 text-white": !slot.isConflict && !!slot.isBlocked && slot.height === 'E',
          "bg-warning text-warning-foreground": !slot.isConflict && !!slot.isBlocked && slot.height !== 'E',
          "bg-destructive text-destructive-foreground": !slot.isConflict && !slot.isBlocked && !!slot.isMisplaced,
          "bg-purple-600 text-white": !slot.isConflict && !slot.isBlocked && !slot.isMisplaced && !slot.available && isShipFiltered,
          "bg-blue-500 text-white": !slot.isConflict && !slot.isBlocked && !slot.isMisplaced && !slot.available && slot.height === 'E' && !isShipFiltered,
          "bg-primary text-primary-foreground": !slot.isConflict && !slot.isBlocked && !slot.isMisplaced && !slot.available && slot.cargoType === 'reefer' && !isShipFiltered,
          "bg-green-600 text-white": !slot.isConflict && !slot.isBlocked && !slot.isMisplaced && !slot.available && slot.cargoType === 'dry' && !isShipFiltered,
          "bg-card hover:bg-muted/50": slot.available,
        },
      )}
    >
      {(!slot.available || slot.isBlocked || slot.isConflict) && (
        <Icon className="h-2 w-2 opacity-80" />
      )}
    </button>
  );
}
