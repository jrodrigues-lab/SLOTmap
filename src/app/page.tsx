"use client";

import { useState } from 'react';
import type { Slot } from '@/types';
import SlotGrid from '@/components/slot-grid';
import SuggestionTool from '@/components/suggestion-tool';
import ExcelUploader from '@/components/excel-uploader';
import { generateInitialGrid } from '@/data/layout';
import { useToast } from '@/hooks/use-toast';

export default function Home() {
  const [slots, setSlots] = useState<Slot[]>(generateInitialGrid());
  const { toast } = useToast();

  const handleToggleSlot = (slotId: string, event: React.MouseEvent) => {
    setSlots(prevSlots =>
      prevSlots.map(slot => {
        if (slot.id === slotId) {
          // Shift-click toggles the blocked state
          if (event.shiftKey) {
            const newBlocked = !slot.isBlocked;
            // When blocking, the slot becomes unavailable and empty.
            // When unblocking, it becomes available and empty.
            return {
              ...slot,
              isBlocked: newBlocked,
              available: !newBlocked,
              containerId: undefined,
              shipName: undefined,
              cargoType: undefined,
              isMisplaced: undefined,
            };
          }

          // Normal double-click toggles availability
          // Cannot toggle a blocked slot's availability without unblocking it first
          if (slot.isBlocked) {
            toast({
              variant: "destructive",
              title: "Posição Bloqueada",
              description: "Você precisa desbloquear esta posição (Shift + Duplo Clique) antes de alterar a disponibilidade.",
            });
            return slot;
          }
          
          const newAvailable = !slot.available;
          const newContainerId = newAvailable ? undefined : `C${Math.floor(Math.random() * 900) + 100}${slot.label}`;
          const isMisplaced = !newAvailable && slot.block.startsWith('A05') && slot.height === 'E';

          const updatedSlot = { 
            ...slot, 
            available: newAvailable, 
            containerId: newContainerId,
            shipName: newAvailable ? undefined : slot.shipName,
            isMisplaced: newAvailable ? undefined : isMisplaced,
          };
          
          return updatedSlot;
        }
        return slot;
      })
    );
  };

  const handleApplySuggestion = (suggestedLabels: string[]) => {
    setSlots(prevSlots =>
      prevSlots.map(slot => {
        const isSuggestedAvailable = suggestedLabels.includes(slot.label);

        // Cannot make a blocked slot available via suggestion
        if (slot.isBlocked && isSuggestedAvailable) {
          return slot;
        }

        const isNowOccupied = !isSuggestedAvailable;
        const isMisplaced = isNowOccupied && slot.block.startsWith('A05') && slot.height === 'E';

        return {
          ...slot,
          available: isSuggestedAvailable,
          containerId: !isSuggestedAvailable ? slot.containerId || `C${Math.floor(Math.random() * 900) + 100}${slot.label}` : undefined,
          shipName: !isSuggestedAvailable ? slot.shipName : undefined,
          isMisplaced: isSuggestedAvailable ? undefined : isMisplaced,
          isBlocked: isSuggestedAvailable ? false : slot.isBlocked,
        }
      })
    );
  };
  
  const handleDataUpload = (uploadedSlots: Slot[]) => {
    const baseGrid = generateInitialGrid();
    let updatedCount = 0;

    const finalSlots = baseGrid.map(gridSlot => {
      const uploadedSlot = uploadedSlots.find(s => s.label === gridSlot.label);
      if (uploadedSlot) {
        updatedCount++;
        const isMisplaced = gridSlot.block.startsWith('A05') && gridSlot.height === 'E';
        return {
          ...gridSlot,
          available: false,
          containerId: uploadedSlot.containerId,
          cargoType: uploadedSlot.cargoType,
          shipName: uploadedSlot.shipName,
          isMisplaced: isMisplaced,
        };
      }
      return gridSlot;
    });

    setSlots(finalSlots);
    
    if (uploadedSlots.length > 0 && updatedCount === 0) {
       toast({
        variant: "destructive",
        title: "Nenhuma Posição Correspondente",
        description: "Os dados da planilha foram carregados, mas nenhuma posição corresponde ao layout do pátio. Verifique os nomes das posições no arquivo.",
      });
    } else {
       toast({
        title: "Sucesso!",
        description: `${updatedCount} posições atualizadas.`,
      });
    }
  };

  return (
    <div className="flex flex-col min-h-screen">
      <header className="py-6">
        <div className="container mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold font-headline text-primary tracking-tight">
            SlotMapper
          </h1>
          <p className="text-lg text-muted-foreground mt-2">
            Gerencie e otimize de forma inteligente a disponibilidade de suas posições.
          </p>
        </div>
      </header>
      <main className="flex-grow container mx-auto p-4 md:p-0">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2 space-y-8">
            <SlotGrid slots={slots} onToggleSlot={handleToggleSlot} />
          </div>
          <div className="lg:col-span-1 space-y-8">
            <ExcelUploader onDataUpload={handleDataUpload} />
            <SuggestionTool slots={slots} onApplySuggestion={handleApplySuggestion} />
          </div>
        </div>
      </main>
      <footer className="py-6 mt-8">
        <div className="container mx-auto text-center text-sm text-muted-foreground">
          <p>Powered by AI. Construído para eficiência.</p>
        </div>
      </footer>
    </div>
  );
}
