"use client";

import { useState } from 'react';
import type { Slot } from '@/types';
import SlotGrid from '@/components/slot-grid';
import SuggestionTool from '@/components/suggestion-tool';

const initialSlots: Slot[] = Array.from({ length: 25 }, (_, i) => ({
  id: `slot-${i + 1}`,
  label: `${String.fromCharCode(65 + 4 - Math.floor(i / 5))}${(i % 5) + 1}`,
  available: ![3, 4, 5, 8, 12, 18, 22, 23].includes(i),
}));

export default function Home() {
  const [slots, setSlots] = useState<Slot[]>(initialSlots);

  const handleToggleSlot = (slotId: string) => {
    setSlots(prevSlots =>
      prevSlots.map(slot =>
        slot.id === slotId ? { ...slot, available: !slot.available } : slot
      )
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

  return (
    <div className="flex flex-col min-h-screen">
      <header className="py-6">
        <div className="container mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold font-headline text-primary tracking-tight">
            SlotMapper
          </h1>
          <p className="text-lg text-muted-foreground mt-2">
            Intelligently manage and optimize your slot availability.
          </p>
        </div>
      </header>
      <main className="flex-grow container mx-auto p-4 md:p-0">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2">
            <SlotGrid slots={slots} onToggleSlot={handleToggleSlot} />
          </div>
          <div className="lg:col-span-1">
            <SuggestionTool slots={slots} onApplySuggestion={handleApplySuggestion} />
          </div>
        </div>
      </main>
      <footer className="py-6 mt-8">
        <div className="container mx-auto text-center text-sm text-muted-foreground">
          <p>Powered by AI. Built for efficiency.</p>
        </div>
      </footer>
    </div>
  );
}
