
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
import YardChat from '@/components/yard-chat';
import ServiceSummary from '@/components/service-summary';
import CategorySummary from '@/components/category-summary';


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
              service: undefined,
              cargoType: undefined,
              category: undefined,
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
          
          if (newAvailable) {
            return {
              ...slot,
              available: true,
              containerId: undefined,
              shipName: undefined,
              service: undefined,
              cargoType: undefined,
              category: undefined,
              isConflict: false,
            };
          } else { // Occupying a slot
            return {
              ...slot,
              available: false,
              containerId: slot.containerId || `C${Math.floor(Math.random() * 900) + 100}${slot.label}`,
              // Preserve existing data if present, otherwise set defaults
              shipName: slot.shipName, 
              service: slot.service,
              category: slot.category,
              cargoType: slot.cargoType || 'dry',
              isConflict: false, // Reset conflict on interaction
            };
          }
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
            service: undefined,
            cargoType: undefined,
            category: undefined,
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
            service: undefined,
            cargoType: undefined,
            category: undefined,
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
      
      if (isManuallyBlocked && uploadedSlotData) {
        conflictCount++;
        return {
          ...gridSlot, 
          isBlocked: true,
          available: false,
          isConflict: true,
          containerId: uploadedSlotData?.containerId,
          shipName: uploadedSlotData?.shipName,
          service: uploadedSlotData?.service,
          category: uploadedSlotData?.category,
          cargoType: uploadedSlotData?.cargoType,
        };
      }

      if (isManuallyBlocked) {
        return {
          ...gridSlot, 
          isBlocked: true,
          available: false,
          containerId: undefined,
          shipName: undefined,
          service: undefined,
          category: undefined,
          cargoType: undefined,
          isConflict: false,
        };
      }
      
      if (uploadedSlotData) {
        updatedCount++;
        return {
          ...gridSlot,
          available: false,
          containerId: uploadedSlotData.containerId,
          shipName: uploadedSlotData.shipName,
          service: uploadedSlotData.service,
          category: uploadedSlotData.category,
          cargoType: uploadedSlotData.cargoType,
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
        <header className="py-1 px-4 sm:px-6 lg:px-8 border-b">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2">
                <Anchor className="h-5 w-5 text-primary" />
                <h1 className="text-xl font-bold text-primary tracking-tight">
                SlotMapper
                </h1>
            </div>
            <p className="text-xs text-muted-foreground">
              Gerencie e otimize de forma inteligente a disponibilidade de suas posições.
            </p>
          </div>
        </header>
        <main className="flex-grow px-4 sm:px-6 lg:px-8 pt-2">
            <Tabs defaultValue="map" className="w-full">
              <TabsList className="grid w-full grid-cols-2 max-w-sm mx-auto mb-2">
                <TabsTrigger value="map">
                  <Map className="mr-2 h-4 w-4" />
                  Mapa do Pátio
                </TabsTrigger>
                <TabsTrigger value="summary">
                  <List className="mr-2 h-4 w-4" />
                  Resumo do Pátio
                </TabsTrigger>
              </TabsList>
              <TabsContent value="map">
                <div className="flex flex-col gap-2">
                    <header className="flex flex-col md:flex-row gap-2">
                         <ExcelUploader onDataUpload={handleDataUpload} />
                         <MisplacedContainers slots={slots} />
                         <RevezamentoShips slots={slots} />
                    </header>
                    <div className="space-y-4">
                        <SlotGrid 
                            slots={slots} 
                            uniqueShips={uniqueShips} 
                            onToggleSlot={handleToggleSlot} 
                            onBlockStreet={handleBlockStreet}
                            onBlockHeight={handleBlockHeight}
                        />
                    </div>
                </div>
              </TabsContent>
              <TabsContent value="summary">
                  <div className="flex flex-col md:flex-row gap-4">
                      <div className="flex-grow space-y-4">
                          <YardSummary slots={slots} />
                          <ShipRemovalsSummary slots={slots} />
                      </div>
                      <aside className="md:w-1/3 lg:w-1/4 space-y-4">
                           <YardChat slots={slots} />
                           <CategorySummary slots={slots} />
                           <ServiceSummary slots={slots} />
                           <RevezamentoShips slots={slots} />
                           <MisplacedContainers slots={slots} />
                      </aside>
                  </div>
              </TabsContent>
            </Tabs>
        </main>
        <footer className="py-1 mt-2 px-4 sm:px-6 lg:px-8">
          <div className="text-center text-xs text-muted-foreground">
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
