"use client";

import { useState } from 'react';
import type { Slot } from '@/types';
import SlotGrid from '@/components/slot-grid';
import SuggestionTool from '@/components/suggestion-tool';
import SlotDetails from '@/components/slot-details';

const initialSlots: Slot[] = Array.from({ length: 25 }, (_, i) => {
    const row = 4 - Math.floor(i / 5);
    const col = (i % 5) + 1;
    const heightChar = String.fromCharCode(65 + row);

    const isAvailable = ![3, 4, 5, 8, 12, 18, 22, 23].includes(i);
    let containerId: string | undefined = undefined;
    if (!isAvailable) {
        containerId = `C${Math.floor(Math.random() * 900) + 100}${heightChar}${col}`;
    }

    return {
        id: `slot-${i + 1}`,
        label: `${heightChar}${col}`,
        available: isAvailable,
        block: `Bloco ${38 + Math.floor(i/10)}`,
        module: `Módulo ${col.toString().padStart(2, '0')}`,
        street: `Rua ${String.fromCharCode(67 - Math.floor(i/5))}`,
        height: `Altura ${heightChar}`,
        containerId,
    };
});

export default function Home() {
  const [slots, setSlots] = useState<Slot[]>(initialSlots);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(initialSlots.find(s => !s.available) || initialSlots[0]);

  const handleToggleSlot = (slotId: string) => {
    setSlots(prevSlots =>
      prevSlots.map(slot => {
        if (slot.id === slotId) {
          const newAvailable = !slot.available;
          const newContainerId = newAvailable ? undefined : `C${Math.floor(Math.random() * 900) + 100}${slot.label}`;
          const updatedSlot = { ...slot, available: newAvailable, containerId: newContainerId };
          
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
      prevSlots.map(slot => ({
        ...slot,
        available: suggestedLabels.includes(slot.label),
      }))
    );
  };
  
  const handleSelectSlot = (slot: Slot) => {
    setSelectedSlot(slot);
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
          <div className="lg:col-span-1">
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
