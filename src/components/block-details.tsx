
"use client";

import React, { useState, useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Search, Snowflake, Box } from 'lucide-react';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';

interface BlockDetailsProps {
  slots: Slot[];
}

export default function BlockDetails({ slots }: BlockDetailsProps) {
  const [filterText, setFilterText] = useState('');

  const { blockStats, sortedBlocks, hasData } = useMemo(() => {
    const operationalSlots = slots.filter(s => s.height !== 'E');
    
    if (slots.length === 0 || !slots.some(s => s.containerId)) {
        return { blockStats: {}, sortedBlocks: [], hasData: false };
    }
    
    const stats = operationalSlots.reduce((acc, slot) => {
        const blockKey = slot.block;
        if (!acc[blockKey]) {
            acc[blockKey] = {
                rh: { total: 0, occupied: 0, available: 0, blocked: 0 },
                dry: { total: 0, occupied: 0, available: 0, blocked: 0 },
            };
        }
        
        const poweredBlocks = ['B03', 'B04', 'B05', 'C02', 'C03', 'C04'];
        const type = poweredBlocks.includes(slot.block) ? 'rh' : 'dry';
        
        acc[blockKey][type].total++;
          if (slot.isBlocked) {
            acc[blockKey][type].blocked++;
        } else if (slot.available) {
            acc[blockKey][type].available++;
        } else { // It's occupied
            acc[blockKey][type].occupied++;
        }
        return acc;
    }, {} as { [key: string]: { 
        rh: { total: number; occupied: number; available: number; blocked: number };
        dry: { total: number; occupied: number; available: number; blocked: number };
     }});

    return {
      blockStats: stats,
      sortedBlocks: Object.keys(stats).sort(),
      hasData: true,
    };
  }, [slots]);

  const filteredBlockKeys = useMemo(() => {
    if (!sortedBlocks) return [];
    if (!filterText) return sortedBlocks;
    return sortedBlocks.filter(key => 
      key.toLowerCase().includes(filterText.toLowerCase())
    );
  }, [sortedBlocks, filterText]);


  if (!hasData) {
      return null;
  }
  
  return (
    <Card className="shadow-lg">
        <CardHeader>
            <CardTitle>Detalhes por Bloco</CardTitle>
            <CardDescription>Análise de ocupação e disponibilidade para cada bloco no pátio (excluindo fileira E).</CardDescription>
             <div className="relative pt-2">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Pesquisar bloco..."
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                className="pl-8"
              />
            </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[calc(100vh-20rem)]">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[80px]">Bloco</TableHead>
                        <TableHead className="w-[70px]">Tipo</TableHead>
                        <TableHead className="w-[100px] text-right">Ocupadas</TableHead>
                        <TableHead className="w-[100px] text-right">Disponíveis</TableHead>
                        <TableHead className="w-[100px] text-right">Bloqueadas</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {filteredBlockKeys.map(blockKey => {
                        const blockData = blockStats[blockKey];
                        const hasRhData = blockData.rh.total > 0;
                        const hasDryData = blockData.dry.total > 0;

                        return (
                            <React.Fragment key={blockKey}>
                                {hasRhData && (
                                     <TableRow>
                                        <TableCell className="font-medium">{blockKey}</TableCell>
                                        <TableCell>
                                            <span className="font-semibold text-blue-500 flex items-center gap-1"><Snowflake className="h-3 w-3"/>RH</span>
                                        </TableCell>
                                        <TableCell className="text-right font-mono">{blockData.rh.occupied}</TableCell>
                                        <TableCell className="text-right font-mono text-green-600">{blockData.rh.available}</TableCell>
                                        <TableCell className="text-right font-mono text-amber-500">{blockData.rh.blocked}</TableCell>
                                        <TableCell className="text-right font-mono font-bold">{blockData.rh.total}</TableCell>
                                    </TableRow>
                                )}
                                {hasDryData && (
                                     <TableRow>
                                        <TableCell className="font-medium">{blockKey}</TableCell>
                                        <TableCell>
                                            <span className="font-semibold text-green-600 flex items-center gap-1"><Box className="h-3 w-3" />Dry</span>
                                        </TableCell>
                                        <TableCell className="text-right font-mono">{blockData.dry.occupied}</TableCell>
                                        <TableCell className="text-right font-mono text-green-600">{blockData.dry.available}</TableCell>
                                        <TableCell className="text-right font-mono text-amber-500">{blockData.dry.blocked}</TableCell>
                                        <TableCell className="text-right font-mono font-bold">{blockData.dry.total}</TableCell>
                                    </TableRow>
                                )}
                            </React.Fragment>
                        );
                    })}
                </TableBody>
            </Table>
            </ScrollArea>
        </CardContent>
    </Card>
  );
}
