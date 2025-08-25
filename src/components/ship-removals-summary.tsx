
"use client";

import { useState, useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Ship, Clipboard, Search, Info } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";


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
  directAccess: number;
  removals1: number;
  removals2: number;
  removals3: number;
  removals4: number;
  containers: ContainerInfo[];
}

interface ShipData {
  dry: RemovalCounts;
  reefer: RemovalCounts;
}

const initialRemovalCounts = (): RemovalCounts => ({
  totalContainers: 0,
  directAccess: 0,
  removals1: 0,
  removals2: 0,
  removals3: 0,
  removals4: 0,
  containers: [],
});

const HEIGHT_ORDER_DESC = ['E', 'D', 'C', 'B', 'A'];

export default function ShipRemovalsSummary({ slots }: ShipRemovalsSummaryProps) {
  const [shipFilter, setShipFilter] = useState('');

  const shipData = useMemo(() => {
    const data: { [shipName: string]: ShipData } = {};
    const occupiedSlots = slots.filter(s => !s.available && s.shipName && s.containerId);

    if (occupiedSlots.length === 0) {
      return [];
    }
    
    const allShipNames = new Set(occupiedSlots.map(s => s.shipName!));
    allShipNames.forEach(shipName => {
      data[shipName] = { dry: initialRemovalCounts(), reefer: initialRemovalCounts() };
    });

    for (const slot of occupiedSlots) {
        const shipName = slot.shipName!;
        const cargoType = slot.cargoType === 'reefer' ? 'reefer' : 'dry';
        data[shipName][cargoType].totalContainers++;
    }
      
    const stacks = new Map<string, Slot[]>();
    for (const slot of occupiedSlots) {
      const stackKey = slot.label.slice(0, -1);
      if (!stacks.has(stackKey)) {
        stacks.set(stackKey, []);
      }
      stacks.get(stackKey)!.push(slot);
    }
    
    stacks.forEach(stackSlots => {
      stackSlots.sort((a, b) => HEIGHT_ORDER_DESC.indexOf(b.height) - HEIGHT_ORDER_DESC.indexOf(a.height));
    });

    stacks.forEach(stack => {
      for (let i = 0; i < stack.length; i++) {
        const currentSlot = stack[i];
        const shipName = currentSlot.shipName!;
        const cargoType = currentSlot.cargoType === 'reefer' ? 'reefer' : 'dry';
        const shipTypeInfo = data[shipName][cargoType];
        
        const containersAbove = stack.slice(0, i);
        const blockingContainers = containersAbove.filter(s => s.shipName !== shipName);
        const removals = blockingContainers.length;
        
        let removalTier = '';
        if (removals === 0) {
          shipTypeInfo.directAccess++;
          removalTier = 'Acesso Direto';
        } else if (removals === 1) {
          shipTypeInfo.removals1++;
          removalTier = '1 Remoção';
        } else if (removals === 2) {
          shipTypeInfo.removals2++;
          removalTier = '2 Remoções';
        } else if (removals === 3) {
          shipTypeInfo.removals3++;
          removalTier = '3 Remoções';
        } else {
          shipTypeInfo.removals4++;
          removalTier = '4+ Remoções';
        }

        const highestContainerOfShipInStack = stack.find(s => s.shipName === shipName);
        if (removals > 0 && currentSlot.id === highestContainerOfShipInStack?.id) {
            shipTypeInfo.containers.push({
              label: currentSlot.label,
              containerId: currentSlot.containerId!,
              removalTier,
              removals,
              block: currentSlot.block,
              blockingContainers: blockingContainers.map(b => ({ containerId: b.containerId!, label: b.label })),
            });
        }
      }
    });

    Object.values(data).forEach(shipInfo => {
      Object.values(shipInfo).forEach(typeInfo => {
        typeInfo.containers.sort((a, b) => a.block.localeCompare(b.block) || a.label.localeCompare(b.label));
      });
    });

    const filteredData = Object.entries(data).filter(([shipName]) =>
      shipName.toLowerCase().includes(shipFilter.toLowerCase())
    );

    return filteredData.sort(([nameA], [nameB]) => nameA.localeCompare(nameB));
  }, [slots, shipFilter]);
  
  const hasAnyData = useMemo(() => slots.some(s => !s.available && s.shipName), [slots]);

  if (!hasAnyData) {
    return (
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Ship className="text-primary" />
            Análise de Remoções por Navio
          </CardTitle>
          <CardDescription>
            Nenhuma remoção necessária para os contêineres atualmente no pátio.
          </CardDescription>
        </CardHeader>
        <CardContent>
           <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
                Todos os contêineres estão em posições de acesso direto ou o pátio está vazio.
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
          Análise de Remoções por Navio
        </CardTitle>
        <CardDescription>
          Contêineres que necessitam de remoções de outros navios para serem acessados.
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
                      const totalCargo = info.dry.totalContainers + info.reefer.totalContainers;
                      const totalContainersWithRemovals = info.dry.containers.length + info.reefer.containers.length;
                      
                      if (totalCargo === 0) return null;

                      const removalPercentage = totalCargo > 0 ? (totalContainersWithRemovals / totalCargo) * 100 : 0;
                      const defaultTab = info.dry.totalContainers > 0 ? "dry" : "reefer";

                      return (
                        <AccordionItem value={shipName} key={shipName}>
                          <AccordionTrigger className="text-sm font-medium hover:no-underline px-2 rounded-md hover:bg-accent">
                            <div className="flex justify-between items-center w-full">
                              <span className="font-semibold text-primary truncate" title={shipName}>{shipName}</span>
                               <div className="flex items-center gap-2 text-xs font-mono shrink-0 ml-2">
                                   <Badge variant="outline">Total: {totalCargo}</Badge>
                                   <Badge variant={totalContainersWithRemovals > 0 ? "destructive" : "secondary"}>
                                    Remoções: {totalContainersWithRemovals} ({removalPercentage.toFixed(0)}%)
                                    </Badge>
                               </div>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pt-2 pb-0 bg-muted/50 p-2 rounded-b-md">
                            <Tabs defaultValue={defaultTab} className="w-full">
                              <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="dry" disabled={info.dry.totalContainers === 0}>Dry ({info.dry.totalContainers})</TabsTrigger>
                                <TabsTrigger value="reefer" disabled={info.reefer.totalContainers === 0}>Reefer (RH) ({info.reefer.totalContainers})</TabsTrigger>
                              </TabsList>
                              <TabsContent value="dry">
                                <RemovalsView counts={info.dry} type="dry" shipName={shipName}/>
                              </TabsContent>
                              <TabsContent value="reefer">
                                 <RemovalsView counts={info.reefer} type="reefer" shipName={shipName}/>
                              </TabsContent>
                            </Tabs>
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
    type: 'dry' | 'reefer';
    shipName: string;
}

function RemovalsView({ counts, type, shipName }: RemovalsViewProps) {
    const { toast } = useToast();
    const [activeFilters, setActiveFilters] = useState<number[]>([1, 2, 3, 4, 5]);

    const totalContainersWithRemovals = counts.containers.length;
    
    const handleFilterToggle = (filter: number) => {
        setActiveFilters(prev => 
            prev.includes(filter) 
            ? prev.filter(f => f !== filter)
            : [...prev, filter]
        );
    }
    
    const filteredContainers = useMemo(() => {
        return counts.containers.filter(c => {
            const removals = c.removals;
            if (removals >= 5) return activeFilters.includes(5);
            return activeFilters.includes(removals);
        });
    }, [counts.containers, activeFilters]);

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
           Nenhuma remoção necessária para contêineres {type === 'dry' ? 'Dry' : 'Reefer'}.
        </div>
      );
    }
    
    const removalCounts = [
      { label: '1', count: counts.removals1, filter: 1, color: "text-blue-500" },
      { label: '2', count: counts.removals2, filter: 2, color: "text-amber-500" },
      { label: '3', count: counts.removals3, filter: 3, color: "text-destructive" },
      { label: '4', count: counts.removals4, filter: 4, color: "text-purple-600" },
      { label: '5+', count: 0, filter: 5, color: "text-pink-600" }
    ];
    
    // Calculate 5+ removals
    removalCounts[4].count = counts.containers.filter(c => c.removals >= 5).length;


    return (
        <div className="border rounded-md p-2 space-y-4 mt-4 bg-background">
          <div className="flex justify-around items-center text-center text-xs font-mono p-2 bg-muted rounded-md flex-wrap gap-2">
              {removalCounts.map(item => item.count > 0 && (
                <button 
                  key={item.label}
                  onClick={() => handleFilterToggle(item.filter)}
                  className={cn(
                    "flex items-baseline gap-1.5 p-1 rounded-md transition-all",
                    item.color,
                    activeFilters.includes(item.filter) ? 'bg-background shadow-sm' : 'opacity-50 hover:opacity-100'
                  )}
                >
                  <span>{item.label}:</span>
                  <span className="font-bold text-base">{item.count}</span>
                </button>
              ))}
                <div className="flex items-baseline gap-1.5 p-1 rounded-md">
                    <span className="font-bold text-foreground">Total:</span>
                    <span className="font-bold text-base">{totalContainersWithRemovals}</span>
                </div>
          </div>

          {filteredContainers.length > 0 ? (
            <div className="space-y-4">
              <div className="flex justify-end items-center px-1">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={handleCopyFiltered}
                   >
                    <Clipboard className="mr-2 h-3 w-3" />
                    Copiar Lista ({filteredContainers.length})
                  </Button>
              </div>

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
