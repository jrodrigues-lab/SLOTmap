
"use client";

import { useState, useMemo, useEffect } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Ship, Clipboard, Search } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from './ui/badge';
import { Checkbox } from './ui/checkbox';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';

interface ShipRemovalsSummaryProps {
  slots: Slot[];
}

interface ContainerInfo {
  label: string;
  containerId: string;
  removalTier: string;
  removals: number;
  block: string;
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

export default function ShipRemovalsSummary({ slots }: ShipRemovalsSummaryProps) {
  const [shipFilter, setShipFilter] = useState('');

  const shipData = useMemo(() => {
    const data: { [shipName: string]: ShipData } = {};
    const occupiedSlots = slots.filter(s => !s.available && s.shipName && s.containerId);

    if (occupiedSlots.length === 0) {
      return [];
    }
    
    // Create a map for quick lookups of any slot by its label.
    const slotsMapByLabel = new Map<string, Slot>();
    slots.forEach(slot => {
      slotsMapByLabel.set(slot.label, slot);
    });

    occupiedSlots.forEach(slot => {
      const cargoType = slot.cargoType || 'dry';
      const shipName = slot.shipName!;

      if (!data[shipName]) {
        data[shipName] = {
          dry: initialRemovalCounts(),
          reefer: initialRemovalCounts(),
        };
      }

      const shipTypeInfo = data[shipName][cargoType];
      shipTypeInfo.totalContainers++;
      
      const heightsAbove = ['E', 'D', 'C', 'B', 'A'];
      const currentHeightIndex = heightsAbove.indexOf(slot.height);
      let removals = 0;
      
      // Only calculate removals for slots that are not on the top-most layer ('E')
      if (currentHeightIndex > 0) {
        const stackBaseLabel = slot.label.slice(0, -1); // e.g., A022601
        
        // Iterate through the physical positions *above* the current slot
        for (let i = 0; i < currentHeightIndex; i++) {
            const heightToCheck = heightsAbove[i];
            const slotAboveLabel = `${stackBaseLabel}${heightToCheck}`;
            const slotAbove = slotsMapByLabel.get(slotAboveLabel);

            // A removal is counted if there is a container in the slot above, AND it belongs to a different ship.
            if (slotAbove && !slotAbove.available && slotAbove.shipName !== slot.shipName) {
                removals++;
            }
        }
      }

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
      
      // Only add to the list if it requires at least one removal
      if(removals > 0) {
          shipTypeInfo.containers.push({
              label: slot.label,
              containerId: slot.containerId!,
              removalTier,
              removals,
              block: slot.block,
          });
      }
    });

    // Sort containers within each ship's data
    Object.values(data).forEach(shipInfo => {
        Object.values(shipInfo).forEach(typeInfo => {
            typeInfo.containers.sort((a, b) => a.block.localeCompare(b.block) || a.label.localeCompare(b.label));
        });
    });
    
    // Filter and sort the final list of ships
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
                      const totalDryRemovals = info.dry.removals1 + info.dry.removals2 + info.dry.removals3 + info.dry.removals4;
                      const totalReeferRemovals = info.reefer.removals1 + info.reefer.removals2 + info.reefer.removals3 + info.reefer.removals4;
                      
                      const totalCargo = info.dry.totalContainers + info.reefer.totalContainers;
                      const totalRemovals = totalDryRemovals + totalReeferRemovals;

                      // Skip rendering if a filter is active and the ship has no removals at all
                      if (shipFilter && totalRemovals === 0) return null;

                      const removalPercentage = totalCargo > 0 ? (totalRemovals / totalCargo) * 100 : 0;

                      const defaultTab = totalDryRemovals > 0 ? "dry" : "reefer";

                      return (
                        <AccordionItem value={shipName} key={shipName}>
                          <AccordionTrigger className="text-sm font-medium hover:no-underline px-2 rounded-md hover:bg-accent">
                            <div className="flex justify-between items-center w-full">
                              <span className="font-semibold text-primary truncate" title={shipName}>{shipName}</span>
                               <div className="flex items-center gap-2 text-xs font-mono shrink-0 ml-2">
                                   <Badge variant="outline">Total: {totalCargo}</Badge>
                                   <Badge variant={totalRemovals > 0 ? "destructive" : "secondary"}>
                                    Remoções: {totalRemovals} ({removalPercentage.toFixed(0)}%)
                                    </Badge>
                               </div>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pt-2 pb-0 bg-muted/50 p-2 rounded-b-md">
                            <Tabs defaultValue={defaultTab} className="w-full">
                              <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="dry" disabled={totalDryRemovals === 0}>Dry ({totalDryRemovals})</TabsTrigger>
                                <TabsTrigger value="reefer" disabled={totalReeferRemovals === 0}>Reefer (RH) ({totalReeferRemovals})</TabsTrigger>
                              </TabsList>
                              <TabsContent value="dry">
                                <RemovalsView counts={info.dry} type='Dry' shipName={shipName}/>
                              </TabsContent>
                              <TabsContent value="reefer">
                                 <RemovalsView counts={info.reefer} type='Reefer' shipName={shipName}/>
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


// Sub-component to handle the view for each cargo type
interface RemovalsViewProps {
    counts: RemovalCounts;
    type: 'Dry' | 'Reefer';
    shipName: string;
}

function RemovalsView({ counts, type, shipName }: RemovalsViewProps) {
    const { toast } = useToast();
    const [activeFilters, setActiveFilters] = useState<number[]>([1, 2, 3, 4]);
    const [selectedContainers, setSelectedContainers] = useState<Set<string>>(new Set());

    const totalRemovals = counts.removals1 + counts.removals2 + counts.removals3 + counts.removals4;

    useEffect(() => {
        // Reset selections when filters change or ship changes
        setSelectedContainers(new Set());
    }, [activeFilters, shipName, type]);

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
            if (removals >= 4) return activeFilters.includes(4);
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

    const handleSelectContainer = (containerId: string, isSelected: boolean) => {
        setSelectedContainers(prev => {
            const newSet = new Set(prev);
            if (isSelected) {
                newSet.add(containerId);
            } else {
                newSet.delete(containerId);
            }
            return newSet;
        });
    };

    const handleSelectAllFiltered = (isChecked: boolean) => {
        if (isChecked) {
            setSelectedContainers(new Set(filteredContainers.map(c => c.containerId)));
        } else {
            setSelectedContainers(new Set());
        }
    };
    
    const handleCopySelected = () => {
      const selectedData = filteredContainers.filter(c => selectedContainers.has(c.containerId));
      if (selectedData.length === 0) {
        toast({ variant: 'destructive', title: 'Nenhum item selecionado', description: 'Selecione os contêineres que deseja copiar.' });
        return;
      }
      
      const header = "Bloco\tPosição\tContêiner\tRemoções\n";
      const tableContent = selectedData.map(c => 
        `${c.block}\t${c.label}\t${c.containerId}\t${c.removals}`
      ).join('\n');
      
      navigator.clipboard.writeText(header + tableContent).then(() => {
        toast({ title: 'Copiado!', description: `${selectedData.length} linhas copiadas para a área de transferência.` });
      });
    };

    if (totalRemovals === 0) {
      return (
         <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg mt-2">
           Nenhuma remoção necessária para contêineres {type}.
        </div>
      );
    }
    
    const removalCounts = [
      { label: '1', count: counts.removals1, filter: 1, color: "text-blue-500" },
      { label: '2', count: counts.removals2, filter: 2, color: "text-amber-500" },
      { label: '3', count: counts.removals3, filter: 3, color: "text-destructive" },
      { label: '4+', count: counts.removals4, filter: 4, color: "text-purple-600" }
    ];

    const isAllFilteredSelected = selectedContainers.size > 0 && selectedContainers.size === filteredContainers.length;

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
                    <span className="font-bold text-base">{totalRemovals}</span>
                </div>
          </div>

          {filteredContainers.length > 0 ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center px-1">
                 <div className="flex items-center space-x-2">
                    <Checkbox 
                      id={`select-all-${type}-${shipName}`}
                      onCheckedChange={(checked) => handleSelectAllFiltered(!!checked)}
                      checked={isAllFilteredSelected}
                      aria-label="Selecionar todos os visíveis"
                    />
                     <Label htmlFor={`select-all-${type}-${shipName}`} className="text-xs">
                        {isAllFilteredSelected ? "Limpar" : "Sel. Todos"} ({filteredContainers.length})
                     </Label>
                 </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={handleCopySelected}
                    disabled={selectedContainers.size === 0}
                   >
                    <Clipboard className="mr-2 h-3 w-3" />
                    Copiar ({selectedContainers.size})
                  </Button>
              </div>

              {sortedBlocks.map((blockKey) => (
                  <div key={`${type}-${blockKey}`}>
                      <h4 className="font-mono text-sm font-bold mb-1 ml-1 text-muted-foreground">Bloco: {blockKey}</h4>
                      <Table>
                          <TableHeader>
                          <TableRow>
                              <TableHead className="w-10 px-2"></TableHead>
                              <TableHead className="h-8">Posição</TableHead>
                              <TableHead className="h-8">Contêiner</TableHead>
                              <TableHead className="h-8 text-right">Remoções</TableHead>
                          </TableRow>
                          </TableHeader>
                          <TableBody>
                          {groupedByBlock[blockKey].map(c => (
                              <TableRow key={c.containerId} data-state={selectedContainers.has(c.containerId) ? 'selected' : ''}>
                                <TableCell className="px-2">
                                  <Checkbox 
                                     checked={selectedContainers.has(c.containerId)}
                                     onCheckedChange={(checked) => handleSelectContainer(c.containerId, !!checked)}
                                     aria-label={`Selecionar contêiner ${c.containerId}`}
                                  />
                                </TableCell>
                                <TableCell className="font-mono text-xs py-1">{c.label}</TableCell>
                                <TableCell className="text-xs py-1">{c.containerId}</TableCell>
                                <TableCell className="text-xs py-1 text-right font-bold">{c.removals}</TableCell>
                              </TableRow>
                          ))}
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
