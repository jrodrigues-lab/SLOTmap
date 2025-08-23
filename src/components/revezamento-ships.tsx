
"use client";

import { useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Anchor } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface RevezamentoShipsProps {
  slots: Slot[];
}

interface ShipRevezamentoInfo {
    name: string;
    count: number;
    containers: { containerId: string; label: string }[];
}

export default function RevezamentoShips({ slots }: RevezamentoShipsProps) {

  const revezamentoShips = useMemo(() => {
    const revezamentoSubModulesA02_A04 = ['38', '42'];
    const revezamentoSubModulesA05 = ['42', '46'];
    
    const shipData: { [key: string]: { count: number; containers: { containerId: string; label: string }[] } } = {};

    slots.forEach(slot => {
      if (slot.available || !slot.shipName || !slot.containerId) return;

      const module = slot.module;
      const subModule = slot.block.substring(3);

      let isRevezamento = false;
      if (['A02', 'A03', 'A04'].includes(module) && revezamentoSubModulesA02_A04.includes(subModule)) {
        isRevezamento = true;
      } else if (module === 'A05' && revezamentoSubModulesA05.includes(subModule)) {
        isRevezamento = true;
      }
      
      if (isRevezamento) {
          if (!shipData[slot.shipName]) {
            shipData[slot.shipName] = { count: 0, containers: [] };
          }
          shipData[slot.shipName].count++;
          shipData[slot.shipName].containers.push({ containerId: slot.containerId, label: slot.label });
      }
    });

    return Object.entries(shipData)
        .map(([name, data]) => ({ 
            name, 
            count: data.count, 
            containers: data.containers.sort((a,b) => a.label.localeCompare(b.label)) 
        }))
        .sort((a,b) => b.count - a.count);

  }, [slots]);

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2">
          <Anchor className="text-primary" />
          Navios no Revezamento
        </CardTitle>
        <CardDescription>
          Clique em um navio para ver a lista de contêineres no revezamento.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {revezamentoShips.length > 0 ? (
          <ScrollArea className="h-[240px]">
            <Accordion type="single" collapsible className="w-full">
              {revezamentoShips.map((ship) => (
                <AccordionItem value={ship.name} key={ship.name}>
                  <AccordionTrigger className="text-sm font-medium hover:no-underline px-2 rounded-md hover:bg-muted/50">
                    <div className="flex justify-between items-center w-full">
                      <span>{ship.name}</span>
                      <span className="font-mono bg-primary/10 text-primary rounded-md px-2 py-0.5 text-xs">
                        {ship.count}
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pt-2 pb-0">
                    <div className="border rounded-md">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="h-8">Posição</TableHead>
                            <TableHead className="h-8">Contêiner</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {ship.containers.map(c => (
                            <TableRow key={c.containerId}>
                              <TableCell className="font-mono text-xs py-1">{c.label}</TableCell>
                              <TableCell className="py-1">{c.containerId}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </ScrollArea>
        ) : (
          <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
            Nenhum navio no revezamento.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
