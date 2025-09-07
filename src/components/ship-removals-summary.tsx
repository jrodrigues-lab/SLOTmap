
"use client";

import { useState, useMemo, useRef } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Ship, Clipboard, Search, Info, Snowflake, Box, CheckCircle } from 'lucide-react';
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
  summary: {
    dry: { count: number; removals: Record<number, number> };
    reefer: { count: number; removals: Record<number, number> };
  };
}

interface PerfectStackCounts {
    dry: number;
    reefer: number;
}


const initialRemovalCounts = (): RemovalCounts => ({
  totalContainers: 0,
  removalsByCount: {},
  containers: [],
});

const HEIGHT_ORDER_DESC = ['E', 'D', 'C', 'B', 'A'];

export default function ShipRemovalsSummary({ slots }: ShipRemovalsSummaryProps) {
  const [shipFilter, setShipFilter] = useState('');
  const cardRef = useRef<HTMLDivElement | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement | null>(null);


  const { shipData, perfectStacks } = useMemo(() => {
    const data: { [shipName: string]: ShipData } = {};
    const perfectStacksCount: PerfectStackCounts = { dry: 0, reefer: 0 };
    
    const allRelevantShipNames = new Set(
        slots
            .filter(s => {
                if (!s.shipName || !s.containerId) return false;
                const lowerCaseShipName = s.shipName.toLowerCase();
                return lowerCaseShipName !== 'inbount' 
                    && lowerCaseShipName !== 'indtbn24001' 
                    && lowerCaseShipName !== 'revezamento' 
                    && !s.shipName.includes('_');
            })
            .map(s => s.shipName!)
    );

    allRelevantShipNames.forEach(shipName => {
      data[shipName] = { 
        dry: initialRemovalCounts(), 
        reefer: initialRemovalCounts(),
        summary: {
          dry: { count: 0, removals: {} },
          reefer: { count: 0, removals: {} },
        }
      };
    });
      
    const stacks = new Map<string, Slot[]>();
    slots.forEach(slot => {
      if (!slot.containerId) return;
      const stackKey = slot.label.slice(0, -1);
      if (!stacks.has(stackKey)) {
        stacks.set(stackKey, []);
      }
      stacks.get(stackKey)!.push(slot);
    });
    
    stacks.forEach(stackSlots => {
      stackSlots.sort((a, b) => HEIGHT_ORDER_DESC.indexOf(a.height) - HEIGHT_ORDER_DESC.indexOf(b.height));
    });

    stacks.forEach(stack => {
      for (let i = 0; i < stack.length; i++) {
        const currentSlot = stack[i];
        
        if (!currentSlot.shipName || !data[currentSlot.shipName]) continue;

        const containersAbove = stack.slice(0, i);
        const blockingContainers = containersAbove.filter(s => s.shipName !== currentSlot.shipName);
        const removals = blockingContainers.length;
        const cargoType = currentSlot.cargoType === 'reefer' ? 'reefer' : 'dry';
        
        if (removals === 0) {
            perfectStacksCount[cargoType]++;
        } else {
            const shipName = currentSlot.shipName;
            
            if (data[shipName]) {
                const shipTypeInfo = data[shipName][cargoType];
                
                shipTypeInfo.totalContainers++;

                if (!data[shipName].summary[cargoType].removals[removals]) {
                  data[shipName].summary[cargoType].removals[removals] = 0;
                }
                data[shipName].summary[cargoType].removals[removals]++;
                data[shipName].summary[cargoType].count++;
            
                if (!shipTypeInfo.removalsByCount[removals]) {
                    shipTypeInfo.removalsByCount[removals] = 0;
                }
                shipTypeInfo.removalsByCount[removals]++;
                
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
      }
    });

    Object.values(data).forEach(shipInfo => {
      shipInfo.dry.containers.sort((a, b) => a.block.localeCompare(b.block) || a.label.localeCompare(b.label));
      shipInfo.reefer.containers.sort((a, b) => a.block.localeCompare(b.block) || a.label.localeCompare(b.label));
    });

    const filteredData = Object.entries(data).filter(([shipName, shipInfo]) => {
      const totalRemovals = shipInfo.dry.containers.length + shipInfo.reefer.containers.length;
      if (totalRemovals === 0) return false;
      if (!shipName.toLowerCase().includes(shipFilter.toLowerCase())) return false;
      return true;
    });

    return {
        shipData: filteredData.sort(([nameA], [nameB]) => nameA.localeCompare(nameB)),
        perfectStacks: perfectStacksCount
    };
  }, [slots, shipFilter]);
  
  const hasAnyData = useMemo(() => {
      return shipData.length > 0;
  }, [shipData]);

  if (!hasAnyData && perfectStacks.dry === 0 && perfectStacks.reefer === 0) {
    return (
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Ship className="text-primary" />
            Análise de Remoções
          </CardTitle>
          <CardDescription>
            Nenhum contêiner de embarque encontrado no pátio para análise.
          </CardDescription>
        </CardHeader>
        <CardContent>
           <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
                Carregue uma planilha com navios para ver a análise.
            </div>
        </CardContent>
      </Card>
    );
  }

  const renderSummary = (summary: ShipData['summary']) => {
    const renderBadges = (removals: Record<number, number>, baseColorClass: string, textColorClass: string) =>
      Object.entries(removals)
        .sort(([a], [b]) => parseInt(a, 10) - parseInt(b, 10))
        .map(([removals, count]) => (
          <Badge key={`${removals}R`} variant="secondary" className={cn("text-xs font-mono", baseColorClass, textColorClass)}>
            {`${removals}R: ${count}`}
          </Badge>
        ));
  
    return (
      <div className="flex flex-col items-end gap-1">
        {summary.dry.count > 0 && (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">{renderBadges(summary.dry.removals, 'bg-green-100', 'text-black')}</div>
            <Badge variant="secondary" className="bg-green-600/80 text-white w-20 justify-center">
              {summary.dry.count} DRY
            </Badge>
          </div>
        )}
        {summary.reefer.count > 0 && (
          <div className="flex items-center gap-2">
             <div className="flex items-center gap-1.5">{renderBadges(summary.reefer.removals, 'bg-orange-100', 'text-black')}</div>
            <Badge variant="secondary" className="bg-orange-500/80 text-white w-20 justify-center">
              {summary.reefer.count} RH
            </Badge>
          </div>
        )}
      </div>
    );
  };


  return (
    <Card className="shadow-lg" ref={cardRef}>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle className="flex items-center gap-2">
                <Ship className="text-primary" />
                Análise de Remoções
                </CardTitle>
                <CardDescription>
                Contêineres com remoções e em pilhas perfeitas (0 remoções).
                </CardDescription>
            </div>
             <div className="flex flex-col gap-2 items-end">
                <PdfExportButton 
                    elementRef={() => cardRef.current} 
                    fileName={`Analise_Remocoes_Completa.pdf`}
                />
                 <div className="flex flex-col items-end gap-1">
                    <div className="text-xs font-semibold flex items-center gap-1">
                        <CheckCircle className="h-3 w-3 text-green-600"/>
                        <span>Pilhas Perfeitas</span>
                    </div>
                    <div className="flex gap-2">
                         <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-300">
                           {perfectStacks.dry} Dry
                         </Badge>
                         <Badge variant="secondary" className="bg-blue-100 text-blue-800 border-blue-300">
                           {perfectStacks.reefer} RH
                         </Badge>
                    </div>
                 </div>
            </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="relative mb-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
                placeholder="Buscar navio..."
                value={shipFilter}
                onChange={(e) => setShipFilter(e.target.value)}
                className="pl-10"
            />
        </div>
        <ScrollArea className="h-[250px] pr-4" ref={scrollAreaRef}>
            {shipData.length > 0 ? (
                <Accordion type="multiple" className="w-full">
                  {shipData.map(([shipName, info]) => {
                      const totalContainersWithRemovals = info.dry.containers.length + info.reefer.containers.length;
                      if (totalContainersWithRemovals === 0) return null;
                      
                      const defaultTab = info.dry.containers.length >= info.reefer.containers.length ? "dry" : "reefer";
                      
                      return (
                        <AccordionItem value={shipName} key={shipName}>
                          <AccordionTrigger className="text-sm font-medium hover:no-underline px-2 py-2 rounded-md hover:bg-accent">
                            <div className="flex justify-between items-center w-full">
                                <span className="font-semibold text-base text-primary truncate" title={shipName}>{shipName}</span>
                                {renderSummary(info.summary)}
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pt-2 pb-0 bg-muted/50 p-2 rounded-b-md">
                            <div>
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
                    Nenhum navio com remoções encontrado para o filtro "{shipFilter}".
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
        <div className="border rounded-md p-2 space-y-2 mt-2 bg-background">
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
                      <h4 className="font-mono text-xs font-bold mb-1 ml-1 text-muted-foreground">Bloco: {blockKey}</h4>
                      <Table>
                          <TableHeader>
                          <TableRow>
                              <TableHead className="h-6">Posição</TableHead>
                              <TableHead className="h-6">Contêiner</TableHead>
                              <TableHead className="h-6 text-right">Remoções</TableHead>
                          </TableRow>
                          </TableHeader>
                          <TableBody>
                          <TooltipProvider>
                          {groupedByBlock[blockKey].map(c => (
                              <TableRow key={c.containerId}>
                                <TableCell className="font-mono text-xs py-0.5">{c.label}</TableCell>
                                <TableCell className="text-xs py-0.5">{c.containerId}</TableCell>
                                <TableCell className="text-xs py-0.5 text-right font-bold">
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
