import { cn } from "@/lib/utils";
import type { Slot } from "@/types";
import { Snowflake, Box, AlertTriangle, Ban } from "lucide-react";

interface SlotProps {
  slot: Slot;
  onDoubleClick: (event: React.MouseEvent) => void;
  isHidden?: boolean;
}

export default function SlotComponent({ slot, onDoubleClick, isHidden }: SlotProps) {
  const Icon = slot.isBlocked
    ? Ban
    : slot.isMisplaced
    ? AlertTriangle
    : slot.cargoType === 'reefer' ? Snowflake : Box;
  
  return (
    <button
      onDoubleClick={onDoubleClick}
      aria-pressed={!slot.available}
      aria-label={`Posição ${slot.label}${slot.isBlocked ? ' (Bloqueada)' : slot.isMisplaced ? ' (Fora de Posição)' : ''}`}
      className={cn(
        "relative h-8 w-8 transition-colors duration-200 flex items-center justify-center p-1",
        "focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-accent focus:z-10",
        {
          "bg-warning text-warning-foreground": !!slot.isBlocked,
          "bg-destructive text-destructive-foreground": !slot.isBlocked && !!slot.isMisplaced,
          "bg-primary text-primary-foreground": !slot.isBlocked && !slot.isMisplaced && !slot.available && slot.cargoType === 'reefer',
          "bg-info text-info-foreground": !slot.isBlocked && !slot.isMisplaced && !slot.available && slot.cargoType === 'dry',
          "bg-card hover:bg-muted/50": slot.available,
        },
        isHidden && "opacity-20 pointer-events-none",
      )}
    >
      {(!slot.available || slot.isBlocked) && (
        <Icon className="h-4 w-4 opacity-80" />
      )}
    </button>
  );
}
