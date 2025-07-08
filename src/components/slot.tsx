import { cn } from "@/lib/utils";
import type { Slot } from "@/types";
import { Snowflake, Box, AlertTriangle } from "lucide-react";

interface SlotProps {
  slot: Slot;
  onDoubleClick: () => void;
  isSelected: boolean;
  isHidden?: boolean;
}

export default function SlotComponent({ slot, onDoubleClick, isSelected, isHidden }: SlotProps) {
  const Icon = slot.isMisplaced
    ? AlertTriangle
    : slot.cargoType === 'reefer' ? Snowflake : Box;
  
  return (
    <button
      onDoubleClick={onDoubleClick}
      aria-pressed={!slot.available}
      aria-label={`Posição ${slot.label}${slot.isMisplaced ? ' (Fora de Posição)' : ''}`}
      className={cn(
        "relative h-8 w-8 transition-colors duration-200 flex items-center justify-center p-1",
        "focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-accent focus:z-10",
        {
          "bg-card hover:bg-muted/50": slot.available,
          "bg-destructive text-destructive-foreground": !!slot.isMisplaced,
          "bg-primary text-primary-foreground": !slot.available && !slot.isMisplaced && slot.cargoType === 'reefer',
          "bg-secondary text-secondary-foreground": !slot.available && !slot.isMisplaced && slot.cargoType === 'dry',
        },
        isSelected && "ring-2 ring-accent ring-offset-1 z-10",
        isHidden && "opacity-20 pointer-events-none",
      )}
    >
      {!slot.available && (
        <Icon className={cn(
          "h-4 w-4",
          {
            "text-destructive-foreground/80": !!slot.isMisplaced,
            "text-primary-foreground/80": !slot.isMisplaced && slot.cargoType === 'reefer',
            "text-secondary-foreground/80": !slot.isMisplaced && slot.cargoType === 'dry',
          }
        )} />
      )}
    </button>
  );
}
