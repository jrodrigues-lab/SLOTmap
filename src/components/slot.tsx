import { cn } from "@/lib/utils";
import type { Slot } from "@/types";
import { Snowflake } from "lucide-react";

interface SlotProps {
  slot: Slot;
  onClick: () => void;
  onDoubleClick: () => void;
  isSelected: boolean;
  isHidden?: boolean;
}

export default function SlotComponent({ slot, onClick, onDoubleClick, isSelected, isHidden }: SlotProps) {
  return (
    <button
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      aria-pressed={!slot.available}
      aria-label={`Posição ${slot.label}`}
      className={cn(
        "relative aspect-square w-full rounded-md font-semibold transition-all duration-300 ease-in-out flex items-center justify-center border-2 transform hover:scale-105",
        "focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-background",
        slot.available
          ? "bg-card text-card-foreground border-transparent shadow-sm"
          : "bg-primary text-primary-foreground border-primary/50 shadow-lg",
        isSelected && "ring-2 ring-accent ring-offset-2 ring-offset-background",
        isHidden && "opacity-20 pointer-events-none",
        slot.label.length > 7 ? "text-[0.6rem] leading-tight" : "text-sm"
      )}
    >
      {slot.label}
      {!slot.available && slot.cargoType === 'reefer' && (
        <Snowflake className="absolute top-1 right-1 h-3 w-3 text-white/80" />
      )}
    </button>
  );
}
