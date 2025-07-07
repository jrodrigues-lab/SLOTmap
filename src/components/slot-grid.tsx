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
      
      const rows: { [key: string]: (Slot | null)[] } = {};
      
      const sortedSlots = [...slots].sort((a, b) => {
        const rowA = a.label.charAt(0);
        const rowB = b.label.charAt(0);
        const colA = parseInt(a.label.substring(1), 10);
        const colB = parseInt(b.label.substring(1), 10);
  
        if (rowA < rowB) return 1;
        if (rowA > rowB) return -1;
        return colA - colB;
      });

      const rowLabels = [...new Set(sortedSlots.map(s => s.label.charAt(0)))].sort().reverse();
      const colLabels = [...new Set(sortedSlots.map(s => parseInt(s.label.substring(1), 10)))].sort((a, b) => a - b);
      const maxCol = colLabels.length > 0 ? Math.max(...colLabels) : 0;
      
      const colMap = new Map(colLabels.map((label, index) => [label, index]));
      
      rowLabels.forEach(label => {
          rows[label] = Array(maxCol).fill(null);
      });

      sortedSlots.forEach(slot => {
          const rowLabel = slot.label.charAt(0);
          const colNum = parseInt(slot.label.substring(1), 10);
          const colIndex = colMap.get(colNum);
          if(rows[rowLabel] && colIndex !== undefined) {
              rows[rowLabel][colIndex] = slot;
          }
      });

      return { rows, rowLabels, colLabels };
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
            <div 
                className="grid gap-2 sm:gap-4 items-center font-mono"
                style={{ gridTemplateColumns: `auto repeat(${gridData.colLabels.length}, minmax(0, 1fr))` }}
            >
                {/* Column Headers */}
                <div />
                {gridData.colLabels.map((label) => (
                    <div key={`col-header-${label}`} className="text-center font-bold text-muted-foreground p-2 text-sm sm:text-base">
                      {label}
                    </div>
                ))}

                {/* Rows */}
                {gridData.rowLabels.map((rowLabel) => (
                    <>
                    <div key={`row-header-${rowLabel}`} className="text-center font-bold text-muted-foreground p-2 text-sm sm:text-base">
                        {rowLabel}
                    </div>
                    {gridData.rows[rowLabel].map((slot, index) => (
                        slot ? (
                            <SlotComponent 
                                key={slot.id} 
                                slot={slot} 
                                onClick={() => onSelectSlot(slot)} 
                                onDoubleClick={() => onToggleSlot(slot.id)}
                                isSelected={slot.id === selectedSlotId}
                            />
                        ) : (
                            <div key={`empty-${rowLabel}-${index}`} className="aspect-square w-full rounded-md bg-muted/20" />
                        )
                    ))}
                    </>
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
