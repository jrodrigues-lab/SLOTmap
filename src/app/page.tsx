"use client";

import { useState } from 'react';
import type { Slot } from '@/types';
import SlotGrid from '@/components/slot-grid';
import SuggestionTool from '@/components/suggestion-tool';
import ExcelUploader from '@/components/excel-uploader';
import YardStats from '@/components/yard-stats';
import { generateInitialGrid } from '@/data/layout';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Home() {
  const [slots, setSlots] = useState<Slot[]>(generateInitialGrid());
  const { toast } = useToast();
  const [pendingUpload, setPendingUpload] = useState<{ uploadedSlots: Slot[]; currentlyBlockedSlots: Slot[] } | null>(null);

  const handleToggleSlot = (slotId: string, event: React.MouseEvent) => {
    setSlots(prevSlots =>
      prevSlots.map(slot => {
        if (slot.id === slotId) {
          if (event.shiftKey) {
            const newBlocked = !slot.isBlocked;
            return {
              ...slot,
              isBlocked: newBlocked,
              available: !newBlocked,
              containerId: undefined,
              shipName: undefined,
              cargoType: undefined,
              isMisplaced: false,
            };
          }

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
          const newCargoType = newAvailable ? undefined : 'dry';
          const isMisplaced = newCargoType === 'reefer' && slot.block.startsWith('A05') && slot.height === 'E';

          const updatedSlot = { 
            ...slot, 
            available: newAvailable, 
            containerId: newContainerId,
            shipName: newAvailable ? undefined : slot.shipName,
            isMisplaced: isMisplaced,
            cargoType: newCargoType,
          };
          
          return updatedSlot;
        }
        return slot;
      })
    );
  };

  const handleBlockStreet = (blockId: string, street: string) => {
    setSlots(prevSlots =>
      prevSlots.map(slot => {
        if (slot.block === blockId && slot.street === street) {
          return {
            ...slot,
            isBlocked: true,
            available: false,
            containerId: undefined,
            shipName: undefined,
            cargoType: undefined,
            isMisplaced: false,
          };
        }
        return slot;
      })
    );
    toast({
      title: "Rua Bloqueada",
      description: `A rua ${street} do módulo ${blockId} foi bloqueada.`,
    });
  };

  const handleApplySuggestion = (suggestedLabels: string[]) => {
    setSlots(prevSlots =>
      prevSlots.map(slot => {
        const isSuggestedAvailable = suggestedLabels.includes(slot.label);

        if (slot.isBlocked && isSuggestedAvailable) {
          return slot;
        }

        const isNowOccupied = !isSuggestedAvailable;
        const newCargoType = isNowOccupied ? (slot.cargoType || 'dry') : undefined;
        const isMisplaced = newCargoType === 'reefer' && slot.block.startsWith('A05') && slot.height === 'E';

        return {
          ...slot,
          available: isSuggestedAvailable,
          containerId: isNowOccupied ? (slot.containerId || `C${Math.floor(Math.random() * 900) + 100}${slot.label}`) : undefined,
          shipName: isNowOccupied ? slot.shipName : undefined,
          cargoType: newCargoType,
          isMisplaced: isMisplaced,
          isBlocked: isSuggestedAvailable ? false : slot.isBlocked,
        }
      })
    );
  };
  
  const applyUpload = (uploadedSlots: Slot[], slotsToKeepBlocked: Slot[]) => {
    const baseGrid = generateInitialGrid();
    let updatedCount = 0;

    const blockedLabels = new Set(slotsToKeepBlocked.map(s => s.label));

    const finalSlots = baseGrid.map(gridSlot => {
      if (blockedLabels.has(gridSlot.label)) {
        return {
          ...gridSlot,
          isBlocked: true,
          available: false,
        };
      }
      
      const uploadedSlot = uploadedSlots.find(s => s.label === gridSlot.label);
      if (uploadedSlot) {
        updatedCount++;
        const isMisplaced = uploadedSlot.cargoType === 'reefer' && gridSlot.block.startsWith('A05') && gridSlot.height === 'E';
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
    setPendingUpload(null);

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

  const handleDataUpload = (uploadedSlots: Slot[]) => {
    const currentlyBlockedSlots = slots.filter(s => s.isBlocked);
    if (currentlyBlockedSlots.length > 0) {
      setPendingUpload({ uploadedSlots, currentlyBlockedSlots });
    } else {
      applyUpload(uploadedSlots, []);
    }
  };
  
  const handleConfirmUpload = (keepBlocks: boolean) => {
    if (!pendingUpload) return;
    const { uploadedSlots, currentlyBlockedSlots } = pendingUpload;
    applyUpload(uploadedSlots, keepBlocks ? currentlyBlockedSlots : []);
  };


  return (
    <>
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
              <SlotGrid slots={slots} onToggleSlot={handleToggleSlot} onBlockStreet={handleBlockStreet} />
            </div>
            <div className="lg:col-span-1 space-y-8">
              <YardStats slots={slots} />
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

      <AlertDialog open={pendingUpload !== null} onOpenChange={() => setPendingUpload(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Manter Posições Bloqueadas?</AlertDialogTitle>
            <AlertDialogDescription>
              Você carregou uma nova planilha de ocupação, mas existem posições bloqueadas no mapa atual. Deseja manter essas posições bloqueadas?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => handleConfirmUpload(false)}>
              Não, limpar tudo
            </AlertDialogCancel>
            <AlertDialogAction onClick={() => handleConfirmUpload(true)}>
              Sim, manter bloqueios
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
