"use client";

import { useState, useMemo } from 'react';
import type { Slot } from '@/types';
import SlotGrid from '@/components/slot-grid';
import SuggestionTool from '@/components/suggestion-tool';
import ShipSelector from '@/components/slot-details';
import ExcelUploader from '@/components/excel-uploader';
import { generateInitialGrid } from '@/data/layout';
import { useToast } from '@/hooks/use-toast';

export default function Home() {
  const [slots, setSlots] = useState<Slot[]>(generateInitialGrid());
  const [selectedShip, setSelectedShip] = useState<string | null>(null);
  const { toast } = useToast();

  const handleToggleSlot = (slotId: string) => {
    setSlots(prevSlots =>
      prevSlots.map(slot => {
        if (slot.id === slotId) {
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
        const isNowOccupied = !isSuggestedAvailable;
        const isMisplaced = isNowOccupied && slot.block.startsWith('A05') && slot.height === 'E';

        return {
          ...slot,
          available: isSuggestedAvailable,
          containerId: !isSuggestedAvailable ? slot.containerId || `C${Math.floor(Math.random() * 900) + 100}${slot.label}` : undefined,
          shipName: !isSuggestedAvailable ? slot.shipName : undefined,
          isMisplaced: isSuggestedAvailable ? undefined : isMisplaced,
        }
      })
    );
    setSelectedShip(null);
  };
  
  const handleSelectShip = (shipName: string | null) => {
    setSelectedShip(shipName);
  }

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
        
        const isMisplaced = gridSlot.block.startsWith('A05') && gridSlot.height === 'E';

        // This slot is in the uploaded file, so it's occupied.
        return {
          ...gridSlot, // Keep id, block, street, etc. from the master layout
          available: false,
          containerId: uploadedSlot.containerId,
          cargoType: uploadedSlot.cargoType,
          shipName: uploadedSlot.shipName,
          isMisplaced: isMisplaced,
        };
      }
      // This slot is not in the upload file, so it's available.
      return gridSlot;
    });

    setSlots(updatedGrid);
    setSelectedShip(null);
    
    const shipNamesFound = new Set(updatedGrid.filter(s => s.shipName && s.shipName.trim() !== "").map(s => s.shipName));
    const shipCount = shipNamesFound.size;

    if (uploadedSlots.length > 0 && foundSlotsCount === 0) {
       toast({
        variant: "destructive",
        title: "Nenhuma Posição Correspondente",
        description: "Os dados da planilha foram carregados, mas nenhuma posição corresponde ao layout do pátio. Verifique os nomes das posições no arquivo.",
      });
    } else {
       toast({
        title: "Sucesso!",
        description: `${foundSlotsCount} posições atualizadas. Encontrados ${shipCount} navios distintos.`,
      });
    }
  };

  const highlightedSlotIds = useMemo(() => {
    if (!selectedShip) return [];
    return slots.filter(s => s.shipName === selectedShip).map(s => s.id);
  }, [selectedShip, slots]);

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
            <SlotGrid slots={slots} onToggleSlot={handleToggleSlot} highlightedSlotIds={highlightedSlotIds} />
            <ShipSelector slots={slots} selectedShip={selectedShip} onSelectShip={handleSelectShip} />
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
