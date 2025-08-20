"use client";

import { useState, useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertTriangle, Clipboard } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from './ui/scroll-area';

interface MisplacedContainersProps {
  slots: Slot[];
}

export default function MisplacedContainers({ slots }: MisplacedContainersProps) {
  const { toast } = useToast();
  const [filter, setFilter] = useState('');

  const misplacedSlots = useMemo(() => {
    return slots.filter(slot => {
      if (!slot.isMisplaced) return false;
      if (filter === '') return true;
      const lowerCaseFilter = filter.toLowerCase();
      const containerId = slot.containerId?.toLowerCase() || '';
      const shipName = slot.shipName?.toLowerCase() || '';
      return containerId.includes(lowerCaseFilter) || shipName.includes(lowerCaseFilter);
    });
  }, [slots, filter]);

  const handleCopy = () => {
    if (misplacedSlots.length === 0) return;

    const tableContent = misplacedSlots.map(slot => 
      `${slot.label}\t${slot.containerId || 'N/A'}\t${slot.shipName || 'N/A'}`
    ).join('\n');
    
    const header = "Posição\tContêiner\tNavio\n";
    
    navigator.clipboard.writeText(header + tableContent).then(() => {
      toast({
        title: 'Copiado!',
        description: `${misplacedSlots.length} linhas copiadas para a área de transferência.`,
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

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2">
          <AlertTriangle className="text-destructive" />
          Contêineres Fora de Posição
        </CardTitle>
        <CardDescription>
          Lista de contêineres 'reefer' em posições sem energia (altura 'E').
        </CardDescription>
      </CardHeader>
      <CardContent>
        {slots.some(s => s.isMisplaced) ? (
          <div className="space-y-4">
            <Input
              placeholder="Filtrar por contêiner ou navio..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full"
            />
            <ScrollArea className="h-[200px] border rounded-md">
              <Table>
                <TableHeader className="sticky top-0 bg-muted/90">
                  <TableRow>
                    <TableHead>Posição</TableHead>
                    <TableHead>Contêiner</TableHead>
                    <TableHead>Navio</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {misplacedSlots.length > 0 ? (
                    misplacedSlots.map((slot) => (
                      <TableRow key={slot.id}>
                        <TableCell className="font-mono text-xs">{slot.label}</TableCell>
                        <TableCell>{slot.containerId}</TableCell>
                        <TableCell>{slot.shipName || 'N/A'}</TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={3} className="h-24 text-center">
                        Nenhum resultado para o filtro atual.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ScrollArea>
          </div>
        ) : (
          <div className="text-center text-sm text-muted-foreground p-4 border-2 border-dashed rounded-lg">
            Nenhum contêiner fora de posição encontrado.
          </div>
        )}
      </CardContent>
       {misplacedSlots.length > 0 && (
        <CardFooter>
          <Button onClick={handleCopy} className="w-full" variant="outline">
            <Clipboard className="mr-2" />
            Copiar Lista
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
