import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import SlotComponent from "@/components/slot";
import type { Slot } from "@/types";
import { HardDriveUpload } from "lucide-react";

interface SlotGridProps {
  slots: Slot[];
  onToggleSlot: (slotId: string) => void;
  onSelectSlot: (slot: Slot) => void;
  selectedSlotId?: string;
}

export default function SlotGrid({ slots, onToggleSlot, onSelectSlot, selectedSlotId }: SlotGridProps) {
  
  const getGridData = () => {
    if (slots.length === 0) return null;

    const groupedSlots = slots.reduce((acc, slot) => {
        const groupKey = slot.height && slot.height !== 'N/A' ? slot.height : 'Outros';
        if (!acc[groupKey]) {
            acc[groupKey] = [];
        }
        acc[groupKey].push(slot);
        return acc;
    }, {} as { [key: string]: Slot[] });

    Object.keys(groupedSlots).forEach(key => {
        groupedSlots[key].sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: 'base' }));
    });

    const sortedGroupKeys = Object.keys(groupedSlots).sort((a, b) => {
        if (a === 'Outros') return 1;
        if (b === 'Outros') return -1;
        return b.localeCompare(a);
    });

    return { groupedSlots, sortedGroupKeys };
  }

  const gridData = getGridData();

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline">Disponibilidade de Posições</CardTitle>
        <CardDescription>
          Clique em uma posição para ver os detalhes ou clique duas vezes para alterar a disponibilidade. Posições azuis estão ocupadas.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {gridData ? (
          <div className="space-y-6">
            {gridData.sortedGroupKeys.map(groupKey => (
              <div key={groupKey}>
                <h3 className="text-lg font-bold mb-2 border-b pb-1 text-primary">
                  {groupKey === 'Outros' ? 'Outros' : `Altura ${groupKey}`}
                </h3>
                <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
                  {gridData.groupedSlots[groupKey].map(slot => (
                    <SlotComponent 
                      key={slot.id} 
                      slot={slot} 
                      onClick={() => onSelectSlot(slot)} 
                      onDoubleClick={() => onToggleSlot(slot.id)}
                      isSelected={slot.id === selectedSlotId}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-10 border-2 border-dashed rounded-lg text-center text-muted-foreground">
            <HardDriveUpload className="w-12 h-12 mb-4" />
            <h3 className="text-lg font-semibold">Nenhuma posição carregada</h3>
            <p className="text-sm">Por favor, carregue uma planilha para visualizar o mapa de posições.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
