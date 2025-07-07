import { cn } from "@/lib/utils";
import type { Slot } from "@/types";
import { Snowflake, Box } from "lucide-react";

interface SlotProps {
  slot: Slot;
  onClick: () => void;
  onDoubleClick: () => void;
  isSelected: boolean;
  isHidden?: boolean;
}

export default function SlotComponent({ slot, onClick, onDoubleClick, isSelected, isHidden }: SlotProps) {
  const Icon = slot.cargoType === 'reefer' ? Snowflake : Box;
  
  return (
    <button
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      aria-pressed={!slot.available}
      aria-label={`Posição ${slot.label}`}
      className={cn(
        "relative h-12 w-12 transition-colors duration-200 flex items-center justify-center p-1",
        "focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-accent focus:z-10",
        slot.available
          ? "bg-card hover:bg-muted/50"
          : "bg-primary text-primary-foreground",
        isSelected && "ring-2 ring-accent ring-offset-1 z-10",
        isHidden && "opacity-20 pointer-events-none",
      )}
    >
      {!slot.available && (
        <Icon className="h-6 w-6 text-primary-foreground/80" />
      )}
    </button>
  );
}
