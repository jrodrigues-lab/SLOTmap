
"use client";

import { useMemo } from 'react';
import type { Slot } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Wind, Clipboard } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';

interface IsolatedStacksListProps {
  slots: Slot[];
}

export default function IsolatedStacksList({ slots }: IsolatedStacksListProps) {
  const { toast } = useToast();

  const { isolatedModuleKeys, listString } = useMemo(() => {
    if (slots.length === 0) {
      return { isolatedModuleKeys: [], listString: '' };
    }

    const modules = new Map<string, Slot[]>();
    slots.forEach(slot => {
      const moduleKey = `${slot.block}-${slot.module}`;
      if (!modules.has(moduleKey)) {
        modules.set(moduleKey, []);
      }
      modules.get(moduleKey)!.push(slot);
    });

    const atRiskModules = new Set<string>();

    modules.forEach((moduleSlots, moduleKey) => {
      const streets = new Map<string, Slot[]>();
      moduleSlots.forEach(slot => {
        if (!streets.has(slot.street)) {
          streets.set(slot.street, []);
        }
        streets.get(slot.street)!.push(slot);
      });
      
      const sortedStreetNumbers = Array.from(streets.keys()).map(Number).sort((a, b) => a - b);

      for (let i = 0; i < sortedStreetNumbers.length; i++) {
        const currentStreetNum = sortedStreetNumbers[i];
        const currentStreetKey = String(currentStreetNum);
        const currentStreetSlots = streets.get(currentStreetKey)!;
        
        const containersInStreet = currentStreetSlots.filter(s => s.containerId);
        
        if (containersInStreet.length < 4) continue;

        const leftStreetNum = sortedStreetNumbers[i - 1];
        const isLeftEmpty = leftStreetNum === undefined || streets.get(String(leftStreetNum))!.every(s => !s.containerId);

        const rightStreetNum = sortedStreetNumbers[i + 1];
        const isRightEmpty = rightStreetNum === undefined || streets.get(String(rightStreetNum))!.every(s => !s.containerId);

        if (isLeftEmpty && isRightEmpty) {
          const formattedModuleKey = moduleKey.replace('-', '');
          atRiskModules.add(formattedModuleKey);
        }
      }
    });

    const sortedKeys = Array.from(atRiskModules).sort();
    
    return { 
        isolatedModuleKeys: sortedKeys,
        listString: sortedKeys.join(',')
    };

  }, [slots]);

  const copyToClipboard = () => {
    if (!listString) {
        toast({ 
            variant: 'destructive', 
            title: 'Nada para copiar'
        });
        return;
    }
    
    navigator.clipboard.writeText(listString).then(() => {
      toast({
        title: 'Copiado!',
        description: `Lista de ${isolatedModuleKeys.length} módulos copiada.`,
      });
    }, (err) => {
      toast({
        variant: 'destructive',
        title: 'Falha ao copiar',
      });
    });
  };

  const hasData = useMemo(() => slots.some(s => !s.available), [slots]);

  if (!hasData || isolatedModuleKeys.length === 0) {
    return null;
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wind className="text-destructive" />
          Módulos com Pilhas Isoladas
        </CardTitle>
        <CardDescription>
          Lista horizontal de módulos (`Bloco`+`Módulo`) que contêm pilhas em risco.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="p-4 border bg-muted rounded-md text-sm font-mono break-all">
          {listString}
        </div>
      </CardContent>
       <CardFooter>
          <Button className="w-full" variant="outline" onClick={copyToClipboard}>
            <Clipboard className="mr-2 h-4 w-4" />
            Copiar Lista de Módulos ({isolatedModuleKeys.length})
          </Button>
        </CardFooter>
    </Card>
  );
}

    