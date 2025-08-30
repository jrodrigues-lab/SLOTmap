
"use client";

import { useState, useMemo } from 'react';
import type { Slot } from '@/types';
import SlotGrid from '@/components/slot-grid';
import YardSummary from '@/components/yard-summary';
import ExcelUploader, { UploadedSlotData } from '@/components/excel-uploader';
import MisplacedContainers from '@/components/misplaced-containers';
import RevezamentoShips from '@/components/revezamento-ships';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Map, List, Anchor } from 'lucide-react';
import ShipRemovalsSummary from '@/components/ship-removals-summary';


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
          const newContainerId = newAvailable ? undefined : (slot.containerId || `C${Math.floor(Math.random() * 900) + 100}${slot.label}`);
          
          // When making a slot available, clear cargo type.
          // When occupying, default to 'dry' if it's not already set.
          // If already occupied, PRESERVE the existing cargo type.
          let newCargoType: Slot['cargoType'];
          if (newAvailable) { // Slot is being made available
            newCargoType = undefined;
          } else if (slot.available) { // Slot is being occupied for the first time
            newCargoType = 'dry';
          } else { // Slot is already occupied, preserve its type
            newCargoType = slot.cargoType;
          }
          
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

  const handleBlockStreet = (moduleId: string, street: string) => {
    setSlots(prevSlots =>
      prevSlots.map(slot => {
        if (slot.module === moduleId && slot.street === street) {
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
      description: `A rua ${street} do módulo ${moduleId} foi bloqueada.`,
    });
  };

  const handleBlockHeight = (moduleId: string, height: string) => {
    setSlots(prevSlots =>
      prevSlots.map(slot => {
        if (slot.module === moduleId && slot.height === height) {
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
      description: `A fileira ${height} do módulo ${moduleId} foi bloqueada.`,
    });
  };

  const applyUpload = (uploadedData: Map<string, UploadedSlotData>, slotsToKeepBlocked: Slot[]) => {
    const baseGrid = generateInitialGrid();
    let updatedCount = 0;
    let conflictCount = 0;
    let notFoundCount = 0;
    const blockedLabels = new Set(slotsToKeepBlocked.map(s => s.label));

    const finalSlots = baseGrid.map(gridSlot => {
      const uploadedSlotData = uploadedData.get(gridSlot.label);
      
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

      return gridSlot;
    });

    const gridLabels = new Set(baseGrid.map(s => s.label));
    uploadedData.forEach((_, label) => {
        if (!gridLabels.has(label)) {
            notFoundCount++;
        }
    });

    setSlots(finalSlots);
    setPendingUpload(null);
    setKeepBlockedSelection(new Set());

    if (updatedCount === 0 && conflictCount === 0 && notFoundCount > 0) {
       toast({
        variant: "destructive",
        title: "Nenhuma Posição Correspondente",
        description: `Os dados foram carregados, mas ${notFoundCount} posições da planilha não existem no layout do pátio.`,
      });
    } else {
       toast({
        title: "Sucesso!",
        description: `${updatedCount} posições atualizadas. ${conflictCount > 0 ? `${conflictCount} conflitos.` : ''} ${notFoundCount > 0 ? `${notFoundCount} não encontradas.` : ''}`,
      });
    }
  };

  const handleDataUpload = (uploadedData: Map<string, UploadedSlotData>) => {
    const currentlyBlockedSlots = slots.filter(s => s.isBlocked);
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
        <header className="py-6 px-4 sm:px-6 lg:px-8 border-b">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2">
                <Anchor className="h-8 w-8 text-primary" />
                <h1 className="text-3xl font-bold text-primary tracking-tight">
                SlotMapper
                </h1>
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Gerencie e otimize de forma inteligente a disponibilidade de suas posições.
            </p>
          </div>
        </header>
        <main className="flex-grow px-4 sm:px-6 lg:px-8 pt-8">
            <div className="flex justify-end mb-8">
                <div className="w-full max-w-sm">
                    <ExcelUploader onDataUpload={handleDataUpload} />
                </div>
            </div>

            <Tabs defaultValue="map" className="w-full">
              <TabsList className="grid w-full grid-cols-2 max-w-sm mx-auto">
                <TabsTrigger value="map">
                  <Map className="mr-2 h-4 w-4" />
                  Mapa do Pátio
                </TabsTrigger>
                <TabsTrigger value="summary">
                  <List className="mr-2 h-4 w-4" />
                  Resumo do Pátio
                </TabsTrigger>
              </TabsList>
              <TabsContent value="map" className="mt-8">
                <div className="flex flex-col md:flex-row gap-8">
                    <div className="md:w-3/4 lg:w-4/5">
                        <div className="space-y-8">
                            <SlotGrid 
                                slots={slots} 
                                uniqueShips={uniqueShips} 
                                onToggleSlot={handleToggleSlot} 
                                onBlockStreet={handleBlockStreet}
                                onBlockHeight={handleBlockHeight}
                            />
                        </div>
                    </div>
                    <aside className="md:w-1/4 lg:w-1/5 space-y-8">
                         <MisplacedContainers slots={slots} />
                         <RevezamentoShips slots={slots} />
                    </aside>
                </div>
              </TabsContent>
              <TabsContent value="summary" className="mt-8">
                  <div className="flex flex-col md:flex-row gap-8">
                      <div className="flex-grow space-y-8">
                          <YardSummary slots={slots} />
                          <ShipRemovalsSummary slots={slots} />
                          <RevezamentoShips slots={slots} />
                      </div>
                      <aside className="md:w-1/3 lg:w-1/4 space-y-8">
                           <MisplacedContainers slots={slots} />
                      </aside>
                  </div>
              </TabsContent>
            </Tabs>
        </main>
        <footer className="py-6 mt-8 px-4 sm:px-6 lg:px-8">
          <div className="text-center text-sm text-muted-foreground">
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
