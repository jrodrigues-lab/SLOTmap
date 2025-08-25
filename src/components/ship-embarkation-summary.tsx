
"use client";

import { useMemo, useState } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Ship, Snowflake, Box, Search } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Input } from './ui/input';

interface ShipEmbarkationSummaryProps {
  slots: Slot[];
}

interface ShipCargoInfo {
  name: string;
  total: number;
  rh: number;
  dry: number;
}

export default function ShipEmbarkationSummary({ slots }: ShipEmbarkationSummaryProps) {
  const [shipFilter, setShipFilter] = useState('');

  const shipData = useMemo(() => {
    const data: { [key: string]: { rh: number; dry: number } } = {};

    const relevantSlots = slots.filter(s => {
      if (!s.shipName || s.shipName.includes('_') || s.shipName.toLowerCase() === 'inbount') {
        return false;
      }
      return true;
    });

    relevantSlots.forEach(slot => {
      if (!data[slot.shipName!]) {
        data[slot.shipName!] = { rh: 0, dry: 0 };
      }
      if (slot.cargoType === 'reefer') {
        data[slot.shipName!].rh++;
      } else {
        data[slot.shipName!].dry++;
      }
    });

    const result: ShipCargoInfo[] = Object.entries(data)
      .map(([name, counts]) => ({
        name,
        rh: counts.rh,
        dry: counts.dry,
        total: counts.rh + counts.dry,
      }))
      .filter(ship => ship.name.toLowerCase().includes(shipFilter.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name));

    return result;

  }, [slots, shipFilter]);
  
  const hasAnyData = useMemo(() => {
      return slots.some(s => s.shipName && !s.shipName.includes('_') && s.shipName.toLowerCase() !== 'inbount');
  }, [slots]);

  if (!hasAnyData) {
    return (
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Ship className="text-primary" />
            Resumo de Embarque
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
          Resumo de Embarque
        </CardTitle>
        <CardDescription>
          Total de contêineres a embarcar, agrupados por navio.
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
        <ScrollArea className="h-[250px] pr-4">
          {shipData.length > 0 ? (
            <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Navio</TableHead>
                    <TableHead className="text-center">Total</TableHead>
                    <TableHead className="text-center">Reefer (RH)</TableHead>
                    <TableHead className="text-right">Dry</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                    {shipData.map((ship) => (
                        <TableRow key={ship.name}>
                            <TableCell className="font-semibold text-primary truncate" title={ship.name}>{ship.name}</TableCell>
                            <TableCell className="text-center font-bold text-base">{ship.total}</TableCell>
                            <TableCell className="text-center font-medium text-blue-500">{ship.rh}</TableCell>
                            <TableCell className="text-right font-medium text-green-600">{ship.dry}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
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
