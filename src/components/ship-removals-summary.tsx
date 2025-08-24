
"use client";

import { useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Ship } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from './ui/badge';

interface ShipRemovalsSummaryProps {
  slots: Slot[];
}

interface RemovalCounts {
  totalContainers: number;
  directAccess: number;
  removals1: number;
  removals2: number;
  removals3: number;
  containersByBlock: { [block: string]: { label: string; containerId: string, removalTier: string, removals: number }[] };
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
  containersByBlock: {},
});

export default function ShipRemovalsSummary({ slots }: ShipRemovalsSummaryProps) {

  const shipData = useMemo(() => {
    const data: { [shipName: string]: ShipData } = {};
    const occupiedSlots = slots.filter(s => !s.available && s.shipName && s.containerId && s.height !== 'E');

    if (occupiedSlots.length === 0) {
      return null;
    }
    
    // Create a map for quick lookups of slots by their position (block-street-height)
    const slotsMap = new Map<string, Slot>();
    slots.forEach(slot => {
      slotsMap.set(`${slot.block}-${slot.street}-${slot.height}`, slot);
    });

    occupiedSlots.forEach(slot => {
      const cargoType = slot.cargoType || 'dry';

      if (!data[slot.shipName!]) {
        data[slot.shipName!] = {
          dry: initialRemovalCounts(),
          reefer: initialRemovalCounts(),
        };
      }

      const shipInfo = data[slot.shipName!][cargoType];
      shipInfo.totalContainers++;
      
      const heightsAbove = ['D', 'C', 'B', 'A'];
      const currentHeightIndex = heightsAbove.indexOf(slot.height);
      
      let hasForeignShipAbove = false;
      // Check slots above the current one in the same stack
      for (let i = 0; i < currentHeightIndex; i++) {
        const heightToCheck = heightsAbove[i];
        const slotAbove = slotsMap.get(`${slot.block}-${slot.street}-${heightToCheck}`);
        
        // A removal is needed if there is a container above from a DIFFERENT ship
        if (slotAbove && !slotAbove.available && slotAbove.shipName !== slot.shipName) {
            hasForeignShipAbove = true;
            break; // Found a foreign ship, no need to check further up.
        }
      }
      
      const removals = hasForeignShipAbove ? 1 : 0;
      let removalTier = '';

      if (removals === 0) {
        shipInfo.directAccess++;
        removalTier = 'Acesso Direto';
      } else {
        shipInfo.removals1++; // Any number of foreign ships above counts as 1 removal operation
        removalTier = '1ª Remoção';
      }
      
      if(removals > 0) {
          if (!shipInfo.containersByBlock[slot.block]) {
              shipInfo.containersByBlock[slot.block] = [];
          }
          shipInfo.containersByBlock[slot.block].push({
              label: slot.label,
              containerId: slot.containerId!,
              removalTier,
              removals,
          });
      }
    });

    Object.values(data).forEach(shipInfo => {
        Object.values(shipInfo).forEach(typeInfo => {
             Object.keys(typeInfo.containersByBlock).forEach(block => {
                typeInfo.containersByBlock[block].sort((a, b) => a.label.localeCompare(b.label));
            });
        });
    });

    return Object.entries(data).sort(([nameA], [nameB]) => nameA.localeCompare(nameB));

  }, [slots]);
  
  const hasRemovals = shipData && shipData.some(([,info]) => 
    (info.dry.removals1 + info.dry.removals2 + info.dry.removals3 > 0) ||
    (info.reefer.removals1 + info.reefer.removals2 + info.reefer.removals3 > 0)
  );

  const renderRemovalsContent = (counts: RemovalCounts, type: 'Dry' | 'Reefer') => {
    const totalRemovals = counts.removals1 + counts.removals2 + counts.removals3;
    if (totalRemovals === 0) {
      return (
         <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg mt-2">
           Nenhuma remoção necessária para contêineres {type}.
        </div>
      );
    }

    return (
        <div className="border rounded-md p-2 space-y-4 mt-4 bg-background">
          <div className="flex justify-around items-center text-center text-xs font-mono p-2 bg-muted rounded-md">
                <span className="text-blue-500">1ª: <span className="font-bold text-base">{counts.removals1}</span></span>
                <span className="text-amber-500">2ª: <span className="font-bold text-base">{counts.removals2}</span></span>
                <span className="text-destructive">3ª: <span className="font-bold text-base">{counts.removals3}</span></span>
                <span className="font-bold text-foreground">Total: <span className="font-bold text-base">{totalRemovals}</span></span>
          </div>

          {Object.entries(counts.containersByBlock).map(([block, containers]) => (
              <div key={`${type}-${block}`}>
                  <h4 className="font-mono text-sm font-bold mb-1">Bloco: {block}</h4>
                  <Table>
                      <TableHeader>
                      <TableRow>
                          <TableHead className="h-8">Posição</TableHead>
                          <TableHead className="h-8">Contêiner</TableHead>
                          <TableHead className="h-8">Remoções</TableHead>
                      </TableRow>
                      </TableHeader>
                      <TableBody>
                      {containers.map(c => (
                          <TableRow key={c.label}>
                          <TableCell className="font-mono text-xs py-1">{c.label}</TableCell>
                          <TableCell className="text-xs py-1">{c.containerId}</TableCell>
                          <TableCell className="text-xs py-1">{c.removals}</TableCell>
                          </TableRow>
                      ))}
                      </TableBody>
                  </Table>
              </div>
          ))}
        </div>
    );
  };

  if (!hasRemovals) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="font-headline flex items-center gap-2">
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
        <CardTitle className="font-headline flex items-center gap-2">
          <Ship className="text-primary" />
          Análise de Remoções por Navio
        </CardTitle>
        <CardDescription>
          Contêineres que necessitam de remoções de outros navios para serem acessados.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px]">
            <Accordion type="multiple" className="w-full">
              {shipData!.map(([shipName, info]) => {
                  const totalDryRemovals = info.dry.removals1 + info.dry.removals2 + info.dry.removals3;
                  const totalReeferRemovals = info.reefer.removals1 + info.reefer.removals2 + info.reefer.removals3;
                  if (totalDryRemovals === 0 && totalReeferRemovals === 0) return null;

                  const defaultTab = totalDryRemovals > 0 ? "dry" : "reefer";

                  return (
                    <AccordionItem value={shipName} key={shipName}>
                      <AccordionTrigger className="text-sm font-medium hover:no-underline px-2 rounded-md hover:bg-muted/50">
                        <div className="flex justify-between items-center w-full">
                          <span className="font-semibold text-primary">{shipName}</span>
                           <div className="flex items-center gap-2 text-xs font-mono">
                              <Badge variant={totalDryRemovals > 0 ? "secondary" : "outline"}>DRY: {totalDryRemovals}</Badge>
                              <Badge variant={totalReeferRemovals > 0 ? "destructive" : "outline"}>REEFER: {totalReeferRemovals}</Badge>
                           </div>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="pt-2 pb-0 bg-muted/30 p-2 rounded-b-md">
                        <Tabs defaultValue={defaultTab} className="w-full">
                          <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="dry" disabled={totalDryRemovals === 0}>Dry</TabsTrigger>
                            <TabsTrigger value="reefer" disabled={totalReeferRemovals === 0}>Reefer (RH)</TabsTrigger>
                          </TabsList>
                          <TabsContent value="dry">
                            {renderRemovalsContent(info.dry, 'Dry')}
                          </TabsContent>
                          <TabsContent value="reefer">
                            {renderRemovalsContent(info.reefer, 'Reefer')}
                          </TabsContent>
                        </Tabs>
                      </AccordionContent>
                    </AccordionItem>
                  )
              })}
            </Accordion>
          </ScrollArea>
      </CardContent>
    </Card>
  );
}
