"use client";

import { useState } from 'react';
import type { Slot } from '@/types';
import SlotGrid from '@/components/slot-grid';
import SuggestionTool from '@/components/suggestion-tool';
import SlotDetails from '@/components/slot-details';
import ExcelUploader from '@/components/excel-uploader';
import { generateInitialGrid } from '@/data/layout';
import { useToast } from '@/hooks/use-toast';

export default function Home() {
  const [slots, setSlots] = useState<Slot[]>(generateInitialGrid());
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const { toast } = useToast();

  const handleToggleSlot = (slotId: string) => {
    setSlots(prevSlots =>
      prevSlots.map(slot => {
        if (slot.id === slotId) {
          const newAvailable = !slot.available;
          const newContainerId = newAvailable ? undefined : `C${Math.floor(Math.random() * 900) + 100}${slot.label}`;
          const updatedSlot = { 
            ...slot, 
            available: newAvailable, 
            containerId: newContainerId,
            shipName: newAvailable ? undefined : slot.shipName
          };
          
          if (selectedSlot?.id === slotId) {
            setSelectedSlot(updatedSlot);
          }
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
        return {
          ...slot,
          available: isSuggestedAvailable,
          containerId: !isSuggestedAvailable ? slot.containerId || `C${Math.floor(Math.random() * 900) + 100}${slot.label}` : undefined,
          shipName: !isSuggestedAvailable ? slot.shipName : undefined,
        }
      })
    );
  };
  
  const handleSelectSlot = (slot: Slot) => {
    setSelectedSlot(slot);
  };

  const handleDataUpload = (uploadedSlots: Slot[]) => {
    const initialGrid = generateInitialGrid(); // Start with a clean, complete grid.

    const uploadedSlotsMap = new Map<string, Slot>();
    uploadedSlots.forEach(slot => {
      if (slot.label) {
        uploadedSlotsMap.set(slot.label, slot);
      }
    });

    let foundSlotsCount = 0;
    const updatedGrid = initialGrid.map(gridSlot => {
      const uploadedSlot = uploadedSlotsMap.get(gridSlot.label);
      if (uploadedSlot) {
        foundSlotsCount++;
        // This slot is in the uploaded file, so it's occupied.
        return {
          ...gridSlot, // Keep id, block, street, etc. from the master layout
          available: false,
          containerId: uploadedSlot.containerId,
          cargoType: uploadedSlot.cargoType,
          shipName: uploadedSlot.shipName,
        };
      }
      // This slot is not in the upload file, so it's available.
      return gridSlot;
    });

    setSlots(updatedGrid);

    if (uploadedSlots.length > 0 && foundSlotsCount === 0) {
       toast({
        variant: "destructive",
        title: "Nenhuma Posição Correspondente",
        description: "Os dados da planilha foram carregados, mas nenhuma posição corresponde ao layout do pátio. Verifique os nomes das posições no arquivo.",
      });
    } else {
       toast({
        title: "Sucesso!",
        description: `${foundSlotsCount} posições foram atualizadas a partir da planilha.`,
      });
    }

    if (updatedGrid.length > 0) {
      const firstOccupied = updatedGrid.find(s => !s.available);
      setSelectedSlot(firstOccupied || updatedGrid[0]);
    } else {
      setSelectedSlot(null);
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
            <SlotGrid slots={slots} onToggleSlot={handleToggleSlot} onSelectSlot={handleSelectSlot} selectedSlotId={selectedSlot?.id} />
            {selectedSlot && <SlotDetails slot={selectedSlot} />}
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
