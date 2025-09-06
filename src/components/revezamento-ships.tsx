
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
    const revezamentoBlocks = ['A02', 'A03', 'A04', 'A05'];
    const revezamentoModules = ['42', '46'];
    
    const shipData: { [key: string]: { count: number; containers: { containerId: string; label: string }[] } } = {};

    const revezamentoSlots = slots.filter(slot => {
        if (slot.available || !slot.shipName || !slot.containerId || slot.shipName.toLowerCase() === 'revezamento') return false;
        
        const isRevezamentoBlock = revezamentoBlocks.includes(slot.block);
        const isRevezamentoModule = revezamentoModules.includes(slot.module);
        
        return isRevezamentoBlock && isRevezamentoModule;
    });

    revezamentoSlots.forEach(slot => {
      const shipName = slot.shipName!;
      if (!shipData[shipName]) {
        shipData[shipName] = { count: 0, containers: [] };
      }
      shipData[shipName].count++;
      shipData[shipName].containers.push({ containerId: slot.containerId!, label: slot.label });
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
    <Card className="shadow-lg flex-1">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Anchor className="text-primary" />
          Navios no Revezamento
        </CardTitle>
        <CardDescription>
          Contêineres alocados em módulos de revezamento.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {revezamentoShips.length > 0 ? (
          <ScrollArea className="h-[80px]">
            <Accordion type="single" collapsible className="w-full">
              {revezamentoShips.map((ship) => (
                <AccordionItem value={ship.name} key={ship.name}>
                  <AccordionTrigger className="text-sm font-medium hover:no-underline px-2 py-1 rounded-md hover:bg-accent">
                    <div className="flex justify-between items-center w-full">
                      <span className="truncate" title={ship.name}>{ship.name}</span>
                      <span className="font-mono bg-primary/10 text-primary rounded-md px-2 py-0.5 text-xs">
                        {ship.count}
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pt-1 pb-0">
                    <div className="border rounded-md">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="h-6 py-1">Posição</TableHead>
                            <TableHead className="h-6 py-1">Contêiner</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {ship.containers.map(c => (
                            <TableRow key={c.containerId}>
                              <TableCell className="font-mono text-xs py-0.5">{c.label}</TableCell>
                              <TableCell className="py-0.5 text-xs">{c.containerId}</TableCell>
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

    