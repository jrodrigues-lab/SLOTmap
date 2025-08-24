
"use client";

import { useState, useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AlertTriangle, Clipboard } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';

interface MisplacedContainersProps {
  slots: Slot[];
}

interface GroupedMisplacedSlots {
  [block: string]: Slot[];
}

export default function MisplacedContainers({ slots }: MisplacedContainersProps) {
  const { toast } = useToast();
  const [filter, setFilter] = useState('');
  const [openBlocks, setOpenBlocks] = useState<string[]>([]);

  const { groupedSlots, totalCount } = useMemo(() => {
    const filteredSlots = slots.filter(slot => {
      if (!slot.isMisplaced) return false;
      if (filter === '') return true;
      const lowerCaseFilter = filter.toLowerCase();
      const containerId = slot.containerId?.toLowerCase() || '';
      const shipName = slot.shipName?.toLowerCase() || '';
      const module = slot.module?.toLowerCase() || '';
      const position = slot.label?.toLowerCase() || '';
      const block = slot.block?.toLowerCase() || '';
      return containerId.includes(lowerCaseFilter) || shipName.includes(lowerCaseFilter) || module.includes(lowerCaseFilter) || position.includes(lowerCaseFilter) || block.includes(lowerCaseFilter);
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
  }, [slots, filter]);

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

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2">
          <AlertTriangle className="text-destructive" />
          Contêineres Fora de Posição
        </CardTitle>
        <CardDescription>
          Contêineres 'reefer' em posições sem energia. Agrupados por bloco.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {slots.some(s => s.isMisplaced) ? (
          <div className="space-y-4">
            <Input
              placeholder="Filtrar por bloco, posição, contêiner..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full"
            />
            <ScrollArea className="h-[200px] border rounded-md">
                {blockKeys.length > 0 ? (
                    <Accordion type="multiple" value={openBlocks} onValueChange={setOpenBlocks} className="w-full px-2">
                      {blockKeys.map((blockKey) => (
                        <AccordionItem value={blockKey} key={blockKey}>
                          <AccordionTrigger className="text-sm font-medium hover:no-underline py-2">
                            <div className="flex justify-between items-center w-full">
                              <span className="font-mono text-sm font-bold">{blockKey}</span>
                               <span className="font-mono bg-destructive/10 text-destructive rounded-md px-2 py-0.5 text-xs">
                                {groupedSlots[blockKey].length}
                              </span>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pt-1 pb-2 pl-0 pr-1 text-xs">
                             <Table>
                               <TableHeader>
                                 <TableRow>
                                   <TableHead className="h-8 w-[80px]">Posição</TableHead>
                                   <TableHead className="h-8 w-[120px]">Contêiner</TableHead>
                                   <TableHead className="h-8">Navio</TableHead>
                                 </TableRow>
                               </TableHeader>
                               <TableBody>
                                 {groupedSlots[blockKey].map(slot => (
                                   <TableRow key={slot.id}>
                                     <TableCell className="font-mono text-xs py-1">{slot.label}</TableCell>
                                     <TableCell className="text-xs py-1">{slot.containerId}</TableCell>
                                     <TableCell className="text-xs py-1">{slot.shipName || 'N/A'}</TableCell>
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
                        Nenhum resultado para o filtro atual.
                    </div>
                )}
            </ScrollArea>
          </div>
        ) : (
          <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
            Nenhum contêiner fora de posição encontrado.
          </div>
        )}
      </CardContent>
       {totalCount > 0 && (
        <CardFooter>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button className="w-full" variant="outline">
                <Clipboard className="mr-2" />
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
