"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import SlotComponent from "@/components/slot";
import type { Slot } from "@/types";
import { HardDriveUpload, Filter } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

interface SlotGridProps {
  slots: Slot[];
  onToggleSlot: (slotId: string) => void;
  onSelectSlot: (slot: Slot) => void;
  selectedSlotId?: string;
}

export default function SlotGrid({ slots, onToggleSlot, onSelectSlot, selectedSlotId }: SlotGridProps) {
  const [filter, setFilter] = useState<'all' | 'reefer' | 'dry' | 'available'>('all');

  const filteredSlots = slots.filter(slot => {
    switch (filter) {
        case 'reefer':
            return !slot.available && slot.cargoType === 'reefer';
        case 'dry':
            return !slot.available && slot.cargoType === 'dry';
        case 'available':
            return slot.available;
        case 'all':
        default:
            return true;
    }
  });

  const getGridData = () => {
    if (slots.length === 0) return null; // Check original slots length

    const sourceForGrouping = filter === 'all' ? slots : filteredSlots;

    if (sourceForGrouping.length === 0 && slots.length > 0) {
        return { groupedSlots: {}, sortedGroupKeys: [] };
    }

    const groupedSlots = sourceForGrouping.reduce((acc, slot) => {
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
        // Sort descending: E, D, C, B, A
        return b.localeCompare(a);
    });

    return { groupedSlots, sortedGroupKeys };
  }

  const gridData = getGridData();
  const showEmptyState = !gridData || gridData.sortedGroupKeys.length === 0;

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline">Mapa de Posições do Pátio</CardTitle>
        <CardDescription>
          Clique em uma posição para ver os detalhes ou clique duas vezes para alterar a disponibilidade. Posições azuis estão ocupadas.
        </CardDescription>
        <div className="pt-4 border-t mt-4">
            <RadioGroup 
                value={filter}
                onValueChange={(value) => setFilter(value as 'all' | 'reefer' | 'dry' | 'available')} 
                className="flex items-center gap-2 sm:gap-4 flex-wrap"
            >
                <Label className="flex items-center gap-2 font-semibold text-sm mr-2 shrink-0">
                    <Filter className="h-4 w-4" />
                    Filtrar:
                </Label>
                <div className="flex items-center space-x-2">
                    <RadioGroupItem value="all" id="filter-all" />
                    <Label htmlFor="filter-all" className="font-normal cursor-pointer">Todos</Label>
                </div>
                 <div className="flex items-center space-x-2">
                    <RadioGroupItem value="available" id="filter-available" />
                    <Label htmlFor="filter-available" className="font-normal cursor-pointer">Vazias</Label>
                </div>
                <div className="flex items-center space-x-2">
                    <RadioGroupItem value="reefer" id="filter-reefer" />
                    <Label htmlFor="filter-reefer" className="font-normal cursor-pointer">Apenas Reefer</Label>
                </div>
                <div className="flex items-center space-x-2">
                    <RadioGroupItem value="dry" id="filter-dry" />
                    <Label htmlFor="filter-dry" className="font-normal cursor-pointer">Apenas Carga Seca</Label>
                </div>
            </RadioGroup>
        </div>
      </CardHeader>
      <CardContent>
        {!showEmptyState ? (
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
                      isHidden={!filteredSlots.some(fs => fs.id === slot.id)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-10 border-2 border-dashed rounded-lg text-center text-muted-foreground">
            <HardDriveUpload className="w-12 h-12 mb-4" />
            <h3 className="text-lg font-semibold">
                {slots.length > 0 ? 'Nenhum resultado para o filtro' : 'Aguardando dados'}
            </h3>
            <p className="text-sm">
                {slots.length > 0 ? 'Tente um filtro diferente.' : 'O mapa do pátio está pronto. Carregue uma planilha de ocupação para preenchê-lo.'}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
