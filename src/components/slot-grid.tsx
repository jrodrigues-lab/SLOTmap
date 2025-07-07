import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import SlotComponent from "@/components/slot";
import type { Slot } from "@/types";

interface SlotGridProps {
  slots: Slot[];
  onToggleSlot: (slotId: string) => void;
}

export default function SlotGrid({ slots, onToggleSlot }: SlotGridProps) {
  const gridSize = 5;

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline">Slot Availability</CardTitle>
        <CardDescription>Click a slot to toggle its availability. Blue slots are unavailable.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-[auto_repeat(5,minmax(0,1fr))] gap-2 sm:gap-4 items-center font-mono">
          {/* Column Headers */}
          <div />
          {Array.from({ length: gridSize }).map((_, i) => (
            <div key={`col-header-${i}`} className="text-center font-bold text-muted-foreground p-2 text-sm sm:text-base">
              {i + 1}
            </div>
          ))}

          {/* Rows */}
          {Array.from({ length: gridSize }).map((_, rowIndex) => (
            <>
              {/* Row Header */}
              <div key={`row-header-${rowIndex}`} className="text-center font-bold text-muted-foreground p-2 text-sm sm:text-base">
                {String.fromCharCode(65 + 4 - rowIndex)}
              </div>
              {/* Slots */}
              {slots.slice(rowIndex * gridSize, (rowIndex + 1) * gridSize).map((slot) => (
                <SlotComponent key={slot.id} slot={slot} onClick={() => onToggleSlot(slot.id)} />
              ))}
            </>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
