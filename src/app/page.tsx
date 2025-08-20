"use client";

import { useState, useMemo } from 'react';
import type { Slot } from '@/types';
import SlotGrid from '@/components/slot-grid';
import SuggestionTool from '@/components/suggestion-tool';
import ExcelUploader, { UploadedSlotData } from '@/components/excel-uploader';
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
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';

export default function Home() {
  const [slots, setSlots] = useState<Slot[]>(generateInitialGrid());
  const { toast } = useToast();
  const [pendingUpload, setPendingUpload] = useState<{ uploadedData: Map<string, UploadedSlotData>; currentlyBlockedSlots: Slot[] } | null>(null);
  const [keepBlockedSelection, setKeepBlockedSelection] = useState<Set<string>>(new Set());

  const handleToggleSlot = (slotId: string, event: React.MouseEvent) => {
    setSlots(prevSlots =>
      prevSlots.map(slot => {
        if (slot.id === slotId) {
          // Handle blocking/unblocking with Shift + Click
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
              isConflict: false,
            };
          }
          
          // Prevent interaction if slot is blocked
          if (slot.isBlocked) {
            toast({
              variant: "destructive",
              title: "Posição Bloqueada",
              description: "Você precisa desbloquear esta posição (Shift + Duplo Clique) antes de alterar a disponibilidade.",
            });
            return slot;
          }
          
          const newAvailable = !slot.available;
          // When making available, clear data. When occupying, generate data.
          const newContainerId = newAvailable ? undefined : (slot.containerId || `C${Math.floor(Math.random() * 900) + 100}${slot.label}`);
          // Preserve cargoType if it exists, otherwise default to 'dry' when occupying
          const newCargoType = newAvailable ? undefined : (slot.cargoType || 'dry');
          const isMisplaced = newCargoType === 'reefer' && slot.height === 'E';

          const updatedSlot = { 
            ...slot,
            available: newAvailable, 
            containerId: newContainerId,
            shipName: newAvailable ? undefined : slot.shipName,
            cargoType: newCargoType,
            isMisplaced: isMisplaced,
            isConflict: false, // Reset conflict on interaction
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
            isConflict: false,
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

  const handleBlockHeight = (blockId: string, height: string) => {
    setSlots(prevSlots =>
      prevSlots.map(slot => {
        if (slot.block === blockId && slot.height === height) {
          return {
            ...slot,
            isBlocked: true,
            available: false,
            containerId: undefined,
            shipName: undefined,
            cargoType: undefined,
            isMisplaced: false,
            isConflict: false,
          };
        }
        return slot;
      })
    );
    toast({
      title: "Fileira Bloqueada",
      description: `A fileira ${height} do módulo ${blockId} foi bloqueada.`,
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
        const isMisplaced = newCargoType === 'reefer' && slot.height === 'E';

        return {
          ...slot,
          available: isSuggestedAvailable,
          containerId: isNowOccupied ? (slot.containerId || `C${Math.floor(Math.random() * 900) + 100}${slot.label}`) : undefined,
          shipName: isNowOccupied ? slot.shipName : undefined,
          cargoType: newCargoType,
          isMisplaced: isMisplaced,
          isBlocked: isSuggestedAvailable ? false : slot.isBlocked,
          isConflict: false,
        }
      })
    );
  };
  
  const applyUpload = (uploadedData: Map<string, UploadedSlotData>, slotsToKeepBlocked: Slot[]) => {
    const baseGrid = generateInitialGrid();
    let updatedCount = 0;
    let conflictCount = 0;
    const blockedLabels = new Set(slotsToKeepBlocked.map(s => s.label));

    const finalSlots = baseGrid.map(gridSlot => {
      const uploadedSlotData = uploadedData.get(gridSlot.label);

      // Regra especial para A02, Altura E: Desbloquear se houver contêiner na planilha
      if (gridSlot.module === 'A02' && gridSlot.height === 'E' && uploadedSlotData) {
        updatedCount++;
        const cargoType = uploadedSlotData.cargoType || 'dry';
        const isMisplaced = cargoType === 'reefer' && gridSlot.height === 'E';
        return {
          ...gridSlot,
          isBlocked: false, // Desbloqueia automaticamente
          available: false,
          isConflict: false,
          containerId: uploadedSlotData.containerId,
          shipName: uploadedSlotData.shipName,
          cargoType: cargoType,
          isMisplaced: isMisplaced,
        };
      }
      
      const isManuallyBlocked = blockedLabels.has(gridSlot.label);
      const isConflict = isManuallyBlocked && !!uploadedSlotData;

      if (isConflict) {
        conflictCount++;
        return {
          ...gridSlot, 
          isBlocked: true,
          available: false,
          isConflict: true,
          containerId: uploadedSlotData?.containerId,
          shipName: uploadedSlotData?.shipName,
          cargoType: uploadedSlotData?.cargoType || 'dry',
          isMisplaced: false,
        };
      }

      if (isManuallyBlocked) {
        return {
          ...gridSlot, 
          isBlocked: true,
          available: false,
          containerId: undefined,
          shipName: undefined,
          cargoType: undefined,
          isMisplaced: false,
          isConflict: false,
        };
      }
      
      if (uploadedSlotData) {
        updatedCount++;
        const cargoType = uploadedSlotData.cargoType || 'dry'; 
        const isMisplaced = cargoType === 'reefer' && gridSlot.height === 'E';
        
        return {
          ...gridSlot,
          available: false,
          containerId: uploadedSlotData.containerId,
          shipName: uploadedSlotData.shipName,
          cargoType: cargoType,
          isMisplaced: isMisplaced,
          isBlocked: false, 
          isConflict: false,
        };
      }

      return gridSlot; // Retorna o slot da grade base (que já tem A02 E bloqueado)
    });

    setSlots(finalSlots);
    setPendingUpload(null);
    setKeepBlockedSelection(new Set());

    if (uploadedData.size > 0 && updatedCount === 0 && conflictCount === 0) {
       toast({
        variant: "destructive",
        title: "Nenhuma Posição Correspondente",
        description: "Os dados da planilha foram carregados, mas nenhuma posição corresponde ao layout do pátio.",
      });
    } else {
       toast({
        title: "Sucesso!",
        description: `${updatedCount} posições atualizadas. ${conflictCount > 0 ? `${conflictCount} conflitos encontrados.` : ''}`,
      });
    }
  };

  const handleDataUpload = (uploadedData: Map<string, UploadedSlotData>) => {
    const currentlyBlockedSlots = slots.filter(s => s.isBlocked && !(s.module === 'A02' && s.height === 'E'));
    if (currentlyBlockedSlots.length > 0) {
      setPendingUpload({ uploadedData, currentlyBlockedSlots });
      setKeepBlockedSelection(new Set(currentlyBlockedSlots.map(s => s.id)));
    } else {
      applyUpload(uploadedData, []);
    }
  };
  
  const handleConfirmUpload = () => {
    if (!pendingUpload) return;
    const { uploadedData, currentlyBlockedSlots } = pendingUpload;
    const slotsToKeep = currentlyBlockedSlots.filter(s => keepBlockedSelection.has(s.id));
    applyUpload(uploadedData, slotsToKeep);
  };

  const handleBlockedSelectionChange = (slotId: string, checked: boolean) => {
    setKeepBlockedSelection(prev => {
      const newSelection = new Set(prev);
      if (checked) {
        newSelection.add(slotId);
      } else {
        newSelection.delete(slotId);
      }
      return newSelection;
    });
  };

  const sortedBlockedSlots = useMemo(() => {
    return pendingUpload?.currentlyBlockedSlots.sort((a,b) => a.label.localeCompare(b.label)) || [];
  }, [pendingUpload]);

  const uniqueShips = useMemo(() => {
    const ships = new Set<string>();
    slots.forEach(slot => {
      if (slot.shipName) {
        ships.add(slot.shipName);
      }
    });
    return Array.from(ships).sort();
  }, [slots]);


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
              <SlotGrid 
                slots={slots} 
                uniqueShips={uniqueShips} 
                onToggleSlot={handleToggleSlot} 
                onBlockStreet={handleBlockStreet}
                onBlockHeight={handleBlockHeight}
              />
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
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Manter Posições Bloqueadas?</AlertDialogTitle>
            <AlertDialogDescription>
              Selecione as posições que você deseja MANTER bloqueadas após o carregamento da planilha. Posições bloqueadas que constam na planilha serão marcadas como um conflito.
            </AlertDialogDescription>
          </AlertDialogHeader>
          
          <ScrollArea className="border rounded-md p-4 max-h-[300px]">
            <div className="space-y-2">
              {sortedBlockedSlots.map(slot => (
                <div key={slot.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={`keep-block-${slot.id}`}
                    checked={keepBlockedSelection.has(slot.id)}
                    onCheckedChange={(checked) => handleBlockedSelectionChange(slot.id, !!checked)}
                  />
                  <Label htmlFor={`keep-block-${slot.id}`} className="font-mono text-sm">
                    {slot.label}
                  </Label>
                </div>
              ))}
            </div>
          </ScrollArea>

          <div className="flex justify-between mt-2">
             <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setKeepBlockedSelection(new Set(sortedBlockedSlots.map(s => s.id)))}
              >
                Manter Todos
              </Button>
               <Button 
                variant="outline" 
                size="sm"
                onClick={() => setKeepBlockedSelection(new Set())}
              >
                Limpar Todos
              </Button>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmUpload}>
              Confirmar e Carregar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
