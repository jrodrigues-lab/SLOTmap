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

interface MisplacedContainersProps {
  slots: Slot[];
}

interface GroupedMisplacedSlots {
  [block: string]: Slot[];
}

export default function MisplacedContainers({ slots }: MisplacedContainersProps) {
  const { toast } = useToast();
  const [filter, setFilter] = useState('');

  const { groupedSlots, totalCount } = useMemo(() => {
    const filteredSlots = slots.filter(slot => {
      if (!slot.isMisplaced) return false;
      if (filter === '') return true;
      const lowerCaseFilter = filter.toLowerCase();
      const containerId = slot.containerId?.toLowerCase() || '';
      const shipName = slot.shipName?.toLowerCase() || '';
      const block = slot.block?.toLowerCase() || '';
      return containerId.includes(lowerCaseFilter) || shipName.includes(lowerCaseFilter) || block.includes(lowerCaseFilter);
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

  const handleCopy = () => {
    if (totalCount === 0) return;

    const allSlots = Object.values(groupedSlots).flat();
    
    const tableContent = allSlots.map(slot => 
      `${slot.block}\t${slot.label}\t${slot.containerId || 'N/A'}\t${slot.shipName || 'N/A'}`
    ).join('\n');
    
    const header = "Bloco\tPosição\tContêiner\tNavio\n";
    
    navigator.clipboard.writeText(header + tableContent).then(() => {
      toast({
        title: 'Copiado!',
        description: `${totalCount} linhas copiadas para a área de transferência.`,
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
              placeholder="Filtrar por bloco, contêiner ou navio..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full"
            />
            <ScrollArea className="h-[200px] border rounded-md">
                {blockKeys.length > 0 ? (
                    <Accordion type="multiple" className="w-full px-2">
                      {blockKeys.map((blockKey) => (
                        <AccordionItem value={blockKey} key={blockKey}>
                          <AccordionTrigger className="text-sm font-medium hover:no-underline py-2">
                            <div className="flex justify-between items-center w-full">
                              <span className="font-mono text-xs font-bold">{blockKey}</span>
                               <span className="font-mono bg-destructive/10 text-destructive rounded-md px-2 py-0.5 text-xs">
                                {groupedSlots[blockKey].length}
                              </span>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pt-1 pb-2 pl-2 text-xs">
                             <Accordion type="multiple" className="w-full border-l pl-2">
                               {groupedSlots[blockKey].map(slot => (
                                 <AccordionItem value={slot.id} key={slot.id} className="border-b-0">
                                    <AccordionTrigger className="text-sm font-medium hover:no-underline py-1">
                                      <span className="font-mono text-xs">{slot.label}</span>
                                    </AccordionTrigger>
                                     <AccordionContent className="pt-1 pb-2 pl-4 text-xs">
                                         <p><span className="font-semibold">Contêiner:</span> {slot.containerId}</p>
                                         <p><span className="font-semibold">Navio:</span> {slot.shipName || 'N/A'}</p>
                                     </AccordionContent>
                                 </AccordionItem>
                               ))}
                             </Accordion>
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
          <Button onClick={handleCopy} className="w-full" variant="outline">
            <Clipboard className="mr-2" />
            Copiar Lista ({totalCount})
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
