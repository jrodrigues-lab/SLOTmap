
"use client";

import { useState, useMemo, useRef } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Ship, Clipboard, Search, Info, Snowflake, Box } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import PdfExportButton from './pdf-export-button';


interface ShipRemovalsSummaryProps {
  slots: Slot[];
}

interface BlockingContainer {
  containerId: string;
  label: string;
}

interface ContainerInfo {
  label: string;
  containerId: string;
  removalTier: string;
  removals: number;
  block: string;
  blockingContainers: BlockingContainer[];
}

interface RemovalCounts {
  totalContainers: number;
  removalsByCount: Record<number, number>; 
  containers: ContainerInfo[];
}

interface ShipData {
  dry: RemovalCounts;
  reefer: RemovalCounts;
  totalDry: number;
  totalReefer: number;
  totalRemovalsByCount: Record<number, number>;
}

const initialRemovalCounts = (): RemovalCounts => ({
  totalContainers: 0,
  removalsByCount: {},
  containers: [],
});

const HEIGHT_ORDER_DESC = ['E', 'D', 'C', 'B', 'A'];

export default function ShipRemovalsSummary({ slots }: ShipRemovalsSummaryProps) {
  const [shipFilter, setShipFilter] = useState('');
  const contentRefs = useRef<Map<string, HTMLDivElement | null>>(new Map());


  const shipData = useMemo(() => {
    const data: { [shipName: string]: ShipData } = {};
    const occupiedSlots = slots.filter(s => !s.available && s.shipName && s.containerId);

    const relevantShips = occupiedSlots.filter(s => {
        if (!s.shipName) return false;
        if (s.shipName.includes('_')) return false;
        if (s.shipName.toLowerCase() === 'inbount') return false;
        return true;
    });

    const allShipNames = new Set(relevantShips.map(s => s.shipName!));
    
    allShipNames.forEach(shipName => {
      data[shipName] = { 
        dry: initialRemovalCounts(), 
        reefer: initialRemovalCounts(),
        totalDry: 0,
        totalReefer: 0,
        totalRemovalsByCount: {},
      };
    });
    
    // First, calculate totalDry and totalReefer for each ship by iterating through ALL relevant ships.
    // This is the definitive count for "EMBARQUE".
    for (const slot of relevantShips) {
        if (slot.shipName && data[slot.shipName]) {
            const cargoType = slot.cargoType === 'reefer' ? 'reefer' : 'dry';
            if (cargoType === 'reefer') {
                data[slot.shipName].totalReefer++;
            } else {
                data[slot.shipName].totalDry++;
            }
        }
    }
      
    const stacks = new Map<string, Slot[]>();
    for (const slot of relevantShips) {
      const stackKey = slot.label.slice(0, -1);
      if (!stacks.has(stackKey)) {
        stacks.set(stackKey, []);
      }
      stacks.get(stackKey)!.push(slot);
    }
    
    stacks.forEach(stackSlots => {
      stackSlots.sort((a, b) => HEIGHT_ORDER_DESC.indexOf(a.height) - HEIGHT_ORDER_DESC.indexOf(b.height));
    });

    // Second, calculate removals. This part only populates the removal details.
    // The totals for EMBARQUE are already correctly calculated above.
    stacks.forEach(stack => {
      for (let i = 0; i < stack.length; i++) {
        const currentSlot = stack[i];
        if (!currentSlot.shipName || !data[currentSlot.shipName]) continue;

        const containersAbove = stack.slice(0, i);
        const blockingContainers = containersAbove.filter(s => s.shipName !== currentSlot.shipName);
        const removals = blockingContainers.length;
        
        if (removals > 0) {
            const shipName = currentSlot.shipName;
            const cargoType = currentSlot.cargoType === 'reefer' ? 'reefer' : 'dry';
            const shipTypeInfo = data[shipName][cargoType];
            
            // This is the count of containers *with* removals.
            shipTypeInfo.totalContainers++;
        
            if (!shipTypeInfo.removalsByCount[removals]) {
                shipTypeInfo.removalsByCount[removals] = 0;
            }
            shipTypeInfo.removalsByCount[removals]++;

            if (!data[shipName].totalRemovalsByCount[removals]) {
              data[shipName].totalRemovalsByCount[removals] = 0;
            }
            data[shipName].totalRemovalsByCount[removals]++;
            
            shipTypeInfo.containers.push({
                label: currentSlot.label,
                containerId: currentSlot.containerId!,
                removalTier: `${removals} Remoç${removals === 1 ? 'ão' : 'ões'}`,
                removals,
                block: currentSlot.block,
                blockingContainers: blockingContainers.map(b => ({ containerId: b.containerId!, label: b.label })),
            });
        }
      }
    });

    Object.values(data).forEach(shipInfo => {
      Object.values(shipInfo).forEach(typeInfo => {
        if (typeof typeInfo === 'object' && typeInfo.containers) {
            typeInfo.containers.sort((a, b) => a.block.localeCompare(b.block) || a.label.localeCompare(b.label));
        }
      });
    });

    const filteredData = Object.entries(data).filter(([shipName, shipInfo]) => {
      const totalCargo = shipInfo.totalDry + shipInfo.totalReefer;
      if (totalCargo === 0) return false;
      if (!shipName.toLowerCase().includes(shipFilter.toLowerCase())) return false;
      return true;
    });

    return filteredData.sort(([nameA], [nameB]) => nameA.localeCompare(nameB));
  }, [slots, shipFilter]);
  
  const hasAnyData = useMemo(() => {
      return slots.some(s => {
          if (!s.available && s.shipName) {
              if (s.shipName.includes('_') || s.shipName.toLowerCase() === 'inbount') {
                  return false;
              }
              return true;
          }
          return false;
      });
  }, [slots]);

  if (!hasAnyData) {
    return (
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Ship className="text-primary" />
            Análise de Embarque e Remoções
          </CardTitle>
          <CardDescription>
            Nenhum contêiner de embarque encontrado no pátio.
          </CardDescription>
        </CardHeader>
        <CardContent>
           <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
                O pátio está vazio ou sem contêineres designados para embarque.
            </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Ship className="text-primary" />
          Análise de Embarque e Remoções
        </CardTitle>
        <CardDescription>
          Resumo de contêineres a embarcar e análise de remoções. Clique no navio para ver os detalhes e gerar PDF.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
                placeholder="Buscar navio..."
                value={shipFilter}
                onChange={(e) => setShipFilter(e.target.value)}
                className="pl-10"
            />
        </div>
        <ScrollArea className="h-[400px] pr-4">
            {shipData.length > 0 ? (
                <Accordion type="multiple" className="w-full">
                  {shipData.map(([shipName, info]) => {
                      const totalDry = info.totalDry;
                      const totalReefer = info.totalReefer;
                      const totalCargo = totalDry + totalReefer;
                      if (totalCargo === 0) return null;
                      
                      const defaultTab = info.dry.containers.length > 0 ? "dry" : "reefer";
                      
                      const removalSummary = Object.entries(info.totalRemovalsByCount)
                        .sort(([removalsA], [removalsB]) => parseInt(removalsA) - parseInt(removalsB))
                        .map(([removals, count]) => `${removals}R: ${count}`)
                        .join(' | ');

                      return (
                        <AccordionItem value={shipName} key={shipName}>
                          <AccordionTrigger className="text-sm font-medium hover:no-underline px-2 py-3 rounded-md hover:bg-accent">
                            <div className="flex flex-col w-full text-left">
                                <span className="font-semibold text-base text-primary truncate" title={shipName}>{shipName}</span>
                                <div className="flex items-center gap-x-3 gap-y-1 text-xs font-mono shrink-0 flex-wrap justify-start mt-2">
                                   <TooltipProvider>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                           <div className="font-bold text-foreground flex items-center gap-1.5">
                                              <Ship className="h-4 w-4"/>
                                              EMBARQUE: {totalCargo}
                                            </div>
                                        </TooltipTrigger>
                                        <TooltipContent>Total de contêineres a embarcar</TooltipContent>
                                      </Tooltip>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                           <div className="font-bold text-blue-500 flex items-center gap-1.5">
                                             <Snowflake className="h-4 w-4"/>
                                             RH: {totalReefer}
                                            </div>
                                        </TooltipTrigger>
                                        <TooltipContent>Contêineres Reefer (RH)</TooltipContent>
                                      </Tooltip>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                           <div className="font-bold text-green-600 flex items-center gap-1.5">
                                            <Box className="h-4 w-4" />
                                            DRY: {totalDry}
                                           </div>
                                        </TooltipTrigger>
                                        <TooltipContent>Contêineres Dry</TooltipContent>
                                      </Tooltip>
                                    </TooltipProvider>
                                   {removalSummary && <Badge variant="destructive" className="whitespace-nowrap">{removalSummary}</Badge>}
                               </div>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pt-2 pb-0 bg-muted/50 p-2 rounded-b-md">
                            <div ref={el => contentRefs.current.set(shipName, el)}>
                                <div className="flex justify-end mb-2">
                                    <PdfExportButton 
                                      elementRef={() => contentRefs.current.get(shipName)} 
                                      fileName={`Remoções_${shipName}.pdf`}
                                    />
                                </div>
                                <Tabs defaultValue={defaultTab} className="w-full">
                                  <TabsList className="grid w-full grid-cols-2">
                                    <TabsTrigger value="dry" disabled={info.dry.containers.length === 0}>Dry ({info.dry.containers.length})</TabsTrigger>
                                    <TabsTrigger value="reefer" disabled={info.reefer.containers.length === 0}>Reefer (RH) ({info.reefer.containers.length})</TabsTrigger>
                                  </TabsList>
                                  <TabsContent value="dry">
                                    <RemovalsView counts={info.dry} shipName={shipName} type="dry"/>
                                  </TabsContent>
                                  <TabsContent value="reefer">
                                     <RemovalsView counts={info.reefer} shipName={shipName} type="reefer"/>
                                  </TabsContent>
                                </Tabs>
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      )
                  })}
                </Accordion>
            ) : (
                <div className="text-center text-sm text-muted-foreground p-4">
                    Nenhum navio encontrado para o filtro "{shipFilter}".
                </div>
            )}
          </ScrollArea>
      </CardContent>
    </Card>
  );
}


interface RemovalsViewProps {
    counts: RemovalCounts;
    shipName: string;
    type: 'dry' | 'reefer';
}

function RemovalsView({ counts, shipName, type }: RemovalsViewProps) {
    const { toast } = useToast();
    const [removalFilter, setRemovalFilter] = useState('all');

    const totalContainersWithRemovals = counts.containers.length;
    
    const filteredContainers = useMemo(() => {
        if (removalFilter === 'all') {
            return counts.containers;
        }
        const filterNum = parseInt(removalFilter, 10);
        if (filterNum === 5) { // '5+' case
             return counts.containers.filter(c => c.removals >= 5);
        }
        return counts.containers.filter(c => c.removals === filterNum);
    }, [counts.containers, removalFilter]);

    const groupedByBlock = useMemo(() => {
       return filteredContainers.reduce((acc, container) => {
            const blockKey = container.block;
            if (!acc[blockKey]) {
              acc[blockKey] = [];
            }
            acc[blockKey].push(container);
            return acc;
        }, {} as Record<string, ContainerInfo[]>);
    }, [filteredContainers]);

    const sortedBlocks = Object.keys(groupedByBlock).sort((a,b) => a.localeCompare(b));
    
    const handleCopyFiltered = () => {
      if (filteredContainers.length === 0) {
        toast({ variant: 'destructive', title: 'Nenhum item na lista', description: 'Filtre os contêineres que deseja copiar.' });
        return;
      }
      
      const header = "Bloco\tPosição\tContêiner\tRemoções\tBloqueado Por\n";
      const tableContent = filteredContainers.map(c => {
        const blockingInfo = c.blockingContainers.map(b => `${b.containerId} (${b.label})`).join(', ');
        return `${c.block}\t${c.label}\t${c.containerId}\t${c.removals}\t${blockingInfo}`;
      }).join('\n');
      
      navigator.clipboard.writeText(header + tableContent).then(() => {
        toast({ title: 'Copiado!', description: `${filteredContainers.length} linhas copiadas para a área de transferência.` });
      });
    };

    if (totalContainersWithRemovals === 0) {
      return (
         <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg mt-2">
           Nenhuma remoção necessária.
        </div>
      );
    }

    return (
        <div className="border rounded-md p-2 space-y-4 mt-4 bg-background">
          <div className="flex items-center justify-between gap-4 px-1">
              <Select value={removalFilter} onValueChange={setRemovalFilter}>
                  <SelectTrigger className="w-full sm:w-[200px]">
                      <SelectValue placeholder="Filtrar por remoções..." />
                  </SelectTrigger>
                  <SelectContent>
                      <SelectItem value="all">Todas as Remoções ({totalContainersWithRemovals})</SelectItem>
                      <SelectItem value="1">1 Remoção ({counts.removalsByCount[1] || 0})</SelectItem>
                      <SelectItem value="2">2 Remoções ({counts.removalsByCount[2] || 0})</SelectItem>
                      <SelectItem value="3">3 Remoções ({counts.removalsByCount[3] || 0})</SelectItem>
                      <SelectItem value="4">4 Remoções ({counts.removalsByCount[4] || 0})</SelectItem>
                      <SelectItem value="5">5+ Remoções</SelectItem>
                  </SelectContent>
              </Select>
              
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleCopyFiltered}
                disabled={filteredContainers.length === 0}
               >
                <Clipboard className="mr-2 h-3 w-3" />
                Copiar ({filteredContainers.length})
              </Button>
          </div>

          {filteredContainers.length > 0 ? (
            <div className="space-y-4">
              {sortedBlocks.map((blockKey) => (
                  <div key={`${shipName}-${type}-${blockKey}`}>
                      <h4 className="font-mono text-sm font-bold mb-1 ml-1 text-muted-foreground">Bloco: {blockKey}</h4>
                      <Table>
                          <TableHeader>
                          <TableRow>
                              <TableHead className="h-8">Posição</TableHead>
                              <TableHead className="h-8">Contêiner</TableHead>
                              <TableHead className="h-8 text-right">Remoções</TableHead>
                          </TableRow>
                          </TableHeader>
                          <TableBody>
                          <TooltipProvider>
                          {groupedByBlock[blockKey].map(c => (
                              <TableRow key={c.containerId}>
                                <TableCell className="font-mono text-xs py-1">{c.label}</TableCell>
                                <TableCell className="text-xs py-1">{c.containerId}</TableCell>
                                <TableCell className="text-xs py-1 text-right font-bold">
                                   <Tooltip>
                                        <TooltipTrigger asChild>
                                            <span className="flex items-center justify-end gap-1 cursor-help">
                                                {c.removals}
                                                <Info className="h-3 w-3 text-muted-foreground"/>
                                            </span>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <div className="p-2 text-sm">
                                                <p className="font-bold mb-2">Bloqueado por:</p>
                                                <ul className="list-disc pl-4 space-y-1">
                                                {c.blockingContainers.map(b => (
                                                    <li key={b.containerId}>
                                                        <span className="font-semibold">{b.containerId}</span> na posição <span className="font-mono">{b.label}</span>
                                                    </li>
                                                ))}
                                                </ul>
                                            </div>
                                        </TooltipContent>
                                    </Tooltip>
                                </TableCell>
                              </TableRow>
                          ))}
                          </TooltipProvider>
                          </TableBody>
                      </Table>
                  </div>
              ))}
            </div>
          ) : (
             <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
                Nenhum contêiner corresponde aos filtros selecionados.
            </div>
          )}
        </div>
    );
};

    