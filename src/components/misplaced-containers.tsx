
"use client";

import { useState, useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AlertTriangle, Clipboard, Ship } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

const POWERED_BLOCKS_ON_E = ['B03', 'B04', 'B05', 'C02', 'C03', 'C04'];

interface MisplacedContainersProps {
  slots: Slot[];
}

interface GroupedMisplacedSlots {
  [block: string]: Slot[];
}

export default function MisplacedContainers({ slots }: MisplacedContainersProps) {
  const { toast } = useToast();
  const [textFilter, setTextFilter] = useState('');
  const [shipFilter, setShipFilter] = useState('');
  const [openBlocks, setOpenBlocks] = useState<string[]>([]);

  const uniqueShips = useMemo(() => {
    const ships = new Set<string>();
    slots.forEach(slot => {
      if (slot.shipName) {
        ships.add(slot.shipName);
      }
    });
    return Array.from(ships).sort();
  }, [slots]);

  const { groupedSlots, totalCount } = useMemo(() => {
    const filteredSlots = slots.filter(slot => {
      // A container is misplaced if it's a reefer, on height 'E', and its block is NOT in the powered list.
      const isMisplaced = slot.cargoType === 'reefer' && slot.height === 'E' && !POWERED_BLOCKS_ON_E.includes(slot.block);
      if (!isMisplaced) return false;

      // Ship filter
      if (shipFilter && slot.shipName !== shipFilter) return false;

      // Text filter
      if (textFilter === '') return true;
      
      const lowerCaseFilter = textFilter.toLowerCase();
      const containerId = slot.containerId?.toLowerCase() || '';
      const currentShipName = slot.shipName?.toLowerCase() || '';
      const module = slot.module?.toLowerCase() || '';
      const position = slot.label?.toLowerCase() || '';
      const block = slot.block?.toLowerCase() || '';
      
      return containerId.includes(lowerCaseFilter) || currentShipName.includes(lowerCaseFilter) || module.includes(lowerCaseFilter) || position.includes(lowerCaseFilter) || block.includes(lowerCaseFilter);
    });

    const grouped: GroupedMisplacedSlots = filteredSlots.reduce((acc, slot) => {
      const blockKey = slot.block;
      if (!acc[blockKey]) {
        acc[blockKey] = [];
      }
      acc[blockKey].push(slot);
      return acc;
    }, {} as GroupedMisplacedSlots);

    // Sort slots within each group
    Object.keys(grouped).forEach(blockKey => {
      grouped[blockKey].sort((a, b) => a.label.localeCompare(b.label));
    });
    
    return {
      // Sort the groups by block key
      groupedSlots: Object.fromEntries(Object.entries(grouped).sort(([keyA], [keyB]) => keyA.localeCompare(keyB))),
      totalCount: filteredSlots.length
    };
  }, [slots, textFilter, shipFilter]);
  
  const handleShipFilterChange = (value: string) => {
    const newShipFilter = value === 'all' ? '' : value;
    setShipFilter(newShipFilter);
  };

  const copyToClipboard = (slotsToCopy: Slot[], type: 'visible' | 'all') => {
    if (slotsToCopy.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Nada para copiar',
        description: type === 'visible' ? 'Nenhuma seção está aberta.' : 'Não há contêineres fora de posição.',
      });
      return;
    }
    
    const tableContent = slotsToCopy.map(slot => 
      `${slot.block}\t${slot.label}\t${slot.containerId || 'N/A'}\t${slot.shipName || 'N/A'}`
    ).join('\n');
    
    const header = "Bloco\tPosição\tContêiner\tNavio\n";
    
    navigator.clipboard.writeText(header + tableContent).then(() => {
      toast({
        title: 'Copiado!',
        description: `${slotsToCopy.length} linhas copiadas para a área de transferência.`,
      });
    }, (err) => {
      toast({
        variant: 'destructive',
        title: 'Falha ao copiar',
        description: 'Não foi possível copiar os dados.',
      });
      console.error('Could not copy text: ', err);
    });
  };

  const handleCopyVisible = () => {
    const visibleSlots = openBlocks.flatMap(blockKey => groupedSlots[blockKey] || []);
    copyToClipboard(visibleSlots, 'visible');
  };

  const handleCopyAll = () => {
    const allSlots = Object.values(groupedSlots).flat();
    copyToClipboard(allSlots, 'all');
  };
  
  const blockKeys = Object.keys(groupedSlots);
  const anyMisplaced = useMemo(() => slots.some(s => {
      return s.cargoType === 'reefer' && s.height === 'E' && !POWERED_BLOCKS_ON_E.includes(s.block);
  }), [slots]);

  return (
    <Card className="shadow-lg flex-1">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="text-destructive" />
          RH na Fileira E (Sem Energia)
        </CardTitle>
        <CardDescription>
          Contêineres 'reefer' em posições da fileira 'E' que não possuem energia.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {anyMisplaced ? (
          <div className="space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
                <Select
                    value={shipFilter}
                    onValueChange={handleShipFilterChange}
                    disabled={uniqueShips.length === 0}
                  >
                    <SelectTrigger className="w-full sm:w-[200px]">
                       <div className="flex items-center gap-2">
                          <Ship className="h-4 w-4 text-muted-foreground" />
                          <SelectValue placeholder="Filtrar por Navio..." />
                        </div>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os Navios</SelectItem>
                      {uniqueShips.map(ship => (
                        <SelectItem key={ship} value={ship}>{ship}</SelectItem>
                      ))}
                    </SelectContent>
                </Select>
                <Input
                  placeholder="Filtrar por contêiner..."
                  value={textFilter}
                  onChange={(e) => setTextFilter(e.target.value)}
                  className="w-full"
                />
            </div>
            <ScrollArea className="h-[240px] border rounded-md">
                {blockKeys.length > 0 ? (
                    <Accordion type="multiple" value={openBlocks} onValueChange={setOpenBlocks} className="w-full px-2">
                      {blockKeys.map((blockKey) => (
                        <AccordionItem value={blockKey} key={blockKey}>
                          <AccordionTrigger className="text-sm font-medium hover:no-underline py-2">
                            <div className="flex justify-between items-center w-full">
                              <span className="font-mono text-sm font-bold">Bloco {blockKey}</span>
                               <span className="font-mono bg-destructive/10 text-destructive rounded-md px-2 py-0.5 text-xs">
                                {groupedSlots[blockKey].length}
                              </span>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pt-1 pb-2 pl-0 pr-1 text-xs">
                             <Table>
                               <TableHeader>
                                 <TableRow>
                                   <TableHead className="h-6 w-[80px] py-1">Posição</TableHead>
                                   <TableHead className="h-6 w-[120px] py-1">Contêiner</TableHead>
                                   <TableHead className="h-6 py-1">Navio</TableHead>
                                 </TableRow>
                               </TableHeader>
                               <TableBody>
                                 {groupedSlots[blockKey].map(slot => (
                                   <TableRow key={slot.id}>
                                     <TableCell className="font-mono text-xs py-0.5">{slot.label}</TableCell>
                                     <TableCell className="text-xs py-0.5">{slot.containerId}</TableCell>
                                     <TableCell className="text-xs py-0.5">{slot.shipName || 'N/A'}</TableCell>
                                   </TableRow>
                                 ))}
                               </TableBody>
                             </Table>
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                ) : (
                    <div className="h-full flex items-center justify-center text-center text-sm text-muted-foreground p-4">
                        Nenhum resultado para os filtros atuais.
                    </div>
                )}
            </ScrollArea>
          </div>
        ) : (
          <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
            Nenhum contêiner RH fora de posição encontrado.
          </div>
        )}
      </CardContent>
       {totalCount > 0 && (
        <CardFooter>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="w-full" variant="outline">
                <Clipboard className="mr-2 h-4 w-4" />
                Copiar Lista...
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
              <DropdownMenuItem onClick={handleCopyVisible}>
                Copiar Visíveis ({openBlocks.flatMap(m => groupedSlots[m] || []).length})
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleCopyAll}>
                Copiar Tudo ({totalCount})
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardFooter>
      )}
    </Card>
  );
}
