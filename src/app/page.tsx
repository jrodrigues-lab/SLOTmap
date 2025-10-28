
"use client";

import { useState, useMemo, useEffect } from 'react';
import type { Move, Slot } from '@/types';
import SlotGrid from '@/components/slot-grid';
import YardSummary from '@/components/yard-summary';
import ExcelUploader, { UploadedSlotData } from '@/components/excel-uploader';
import MoveHistoryUploader from '@/components/move-history-uploader';
import MisplacedContainers from '@/components/misplaced-containers';
import RiskyEmptyStacks from '@/components/risky-empty-stacks';
import { generateGridFromData } from '@/data/layout';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Map as MapIcon, List, Anchor, Blocks, History, IterationCcw, Truck, PackageCheck, Package, Ship, ArrowDownToLine, Move as MoveIcon, Search, Scale } from 'lucide-react';
import MixedStacks from '@/components/mixed-stacks';
import BlockDetails from '@/components/block-details';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';

const HEIGHT_ORDER_DESC = ['F', 'E', 'D', 'C', 'B', 'A'];
const HEIGHT_RANK: { [key: string]: number } = { 'A': 1, 'B': 2, 'C': 3, 'D': 4, 'E': 5, 'F': 6 };


export default function Home() {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [moves, setMoves] = useState<Move[]>([]);
  const { toast } = useToast();
  const [pendingUpload, setPendingUpload] = useState<{ uploadedData: Map<string, UploadedSlotData>; currentlyBlockedSlots: Slot[] } | null>(null);
  const [keepBlockedSelection, setKeepBlockedSelection] = useState<Set<string>>(new Set());
  const [selectedBlocks, setSelectedBlocks] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState("map");
  const [moveHistoryFilter, setMoveHistoryFilter] = useState('');

  const slotsWithPerfectStack = useMemo(() => {
    const exportSlots = slots.filter(s => s.shipName && s.containerId);
    if (exportSlots.length === 0) return slots.map(s => ({...s, isPerfectStack: false}));

    const streetGroups = new Map<string, Slot[]>();
    exportSlots.forEach(slot => {
        const streetKey = `${slot.block}-${slot.module}-${slot.street}`;
        if (!streetGroups.has(streetKey)) {
            streetGroups.set(streetKey, []);
        }
        streetGroups.get(streetKey)!.push(slot);
    });

    const perfectStreetKeys = new Set<string>();
    streetGroups.forEach((group, streetKey) => {
        if (group.length > 1) { 
            const firstShipName = group[0].shipName;
            const isPerfectStreet = group.every(slot => slot.shipName === firstShipName);
            if (isPerfectStreet) {
                perfectStreetKeys.add(streetKey);
            }
        }
    });

    return slots.map(slot => {
        if (!slot.containerId) {
            return { ...slot, isPerfectStack: false };
        }
        const streetKey = `${slot.block}-${slot.module}-${slot.street}`;
        return {
            ...slot,
            isPerfectStack: perfectStreetKeys.has(streetKey)
        };
    });
}, [slots]);

 const rehandleSummary = useMemo(() => {
    if (moves.length === 0) return null;

    const rehandles = moves.filter(move => move.moveKind === 'REHANDLE');
    if (rehandles.length === 0) {
      return { total: 0, byCategory: [] };
    }

    const slotMap = new Map(slots.map(s => [s.containerId, s]));

    const countsByCategory = rehandles.reduce((acc, move) => {
      // 1. Try to get category from the move itself (from history file)
      // 2. If not present, try to find it in the current yard layout (slots)
      // 3. If still not found, mark as 'Não identificado'
      let category = move.category;
      if (!category) {
        const slot = slotMap.get(move.containerId!);
        if (slot) {
          category = slot.category || (slot.frghtKind === 'MTY' ? 'MTY' : (slot.frghtKind === 'FCL' ? 'FCL' : 'Não identificado'));
        }
      }
      
      const finalCategory = category || 'Não identificado';
      
      acc[finalCategory] = (acc[finalCategory] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    const sortedByCategory = Object.entries(countsByCategory)
      .sort(([, countA], [, countB]) => countB - countA);

    return {
      total: rehandles.length,
      byCategory: sortedByCategory,
    };
  }, [moves, slots]);

  const moveKindSummary = useMemo(() => {
    if (moves.length === 0) {
      return null;
    }

    const counts = moves.reduce((acc, move) => {
      const kind = move.moveKind || 'INDEFINIDO';
      acc[kind] = (acc[kind] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    return {
      allCounts: Object.entries(counts).sort(([, a], [, b]) => b - a),
    };
  }, [moves]);

  const loadByCheSummary = useMemo(() => {
    if (moves.length === 0) {
      return null;
    }
    const loadMoves = moves.filter(move => move.moveKind === 'LOAD' && move.carryChe);

    if (loadMoves.length === 0) {
      return null;
    }

    const countsByChe = loadMoves.reduce((acc, move) => {
      acc[move.carryChe!] = (acc[move.carryChe!] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    return {
      total: loadMoves.length,
      byChe: Object.entries(countsByChe).sort(([, countA], [, countB]) => countB - countA),
    };
  }, [moves]);

  const dischByCheSummary = useMemo(() => {
    if (moves.length === 0) {
      return null;
    }
    const dischMoves = moves.filter(move => move.moveKind === 'DISCH' && move.carryChe);

    if (dischMoves.length === 0) {
      return null;
    }

    const countsByChe = dischMoves.reduce((acc, move) => {
      acc[move.carryChe!] = (acc[move.carryChe!] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    return {
      total: dischMoves.length,
      byChe: Object.entries(countsByChe).sort(([, countA], [, countB]) => countB - countA),
    };
  }, [moves]);

  const internalMoveSummary = useMemo(() => {
    const internalMoves = moves.filter(move => move.moveKind === 'MOVE');
    if (internalMoves.length === 0) return null;

    const summary = {
        'Remoção de Módulo': 0,
        'AZ': 0,
        'FUMIG': 0,
        'B30': 0,
        'FERROVIA': 0,
    };
    
    // Separate moves with and without CHE
    const movesWithChe = internalMoves.filter(m => m.carryChe);
    const movesWithoutChe = internalMoves.filter(m => !m.carryChe);
    
    // Process moves without CHE as "Remoção de Módulo"
    summary['Remoção de Módulo'] = movesWithoutChe.length;

    // Process moves with CHE for POSIC (Envios)
    movesWithChe.forEach(move => {
        const to = move.toPosition.toUpperCase();
        if (to === 'DAZ') {
            summary['AZ']++;
        } else if (to.startsWith('A16')) {
            summary['FUMIG']++;
        } else if (to.startsWith('B30')) {
            summary['B30']++;
        } else if (to.startsWith('A17') || to.startsWith('B17')) {
            summary['FERROVIA']++;
        }
    });

    return summary;
}, [moves]);
  
 const internalReturnSummary = useMemo(() => {
    const internalMovesWithChe = moves.filter(move => move.moveKind === 'MOVE' && move.carryChe);
    if (internalMovesWithChe.length === 0) return null;
  
    const summary = {
      'AZ': 0,
      'FUMIG': 0,
      'B30': 0,
      'FERROVIA': 0,
    };
  
    internalMovesWithChe.forEach(move => {
        const from = move.fromPosition.toUpperCase();
        if (from === 'DAZ' || from.startsWith('L11')) {
          summary['AZ']++;
        } else if (from.startsWith('A16')) {
          summary['FUMIG']++;
        } else if (from.startsWith('B30')) {
          summary['B30']++;
        } else if (from.startsWith('A17') || from.startsWith('B17')) {
          summary['FERROVIA']++;
        }
    });
    
    return summary;
  }, [moves]);


 const internalMovesBalance = useMemo(() => {
    if (moves.length === 0) return null;

    const areas = ['AZ', 'FUMIG', 'B30', 'FERROVIA'];
    let totalEnvios = 0;
    let totalDevolucoes = 0;

    const balance = areas.map(area => {
        const envios = internalMoveSummary?.[area as keyof typeof internalMoveSummary] || 0;
        const devolucoes = internalReturnSummary?.[area as keyof typeof internalReturnSummary] || 0;
        totalEnvios += envios;
        totalDevolucoes += devolucoes;
        return {
            area: area,
            envios: envios,
            devolucoes: devolucoes,
        };
    });

    const remocaoDeModulo = internalMoveSummary?.['Remoção de Módulo'] || 0;
    totalEnvios += remocaoDeModulo;
    
    const filteredBalance = balance.filter(item => item.envios > 0 || item.devolucoes > 0);

    if (filteredBalance.length === 0 && remocaoDeModulo === 0) return null;
    
    return {
        balance: filteredBalance.sort((a,b) => a.area.localeCompare(b.area)),
        totalEnvios,
        totalDevolucoes,
        remocaoDeModulo
    };
  }, [moves, internalMoveSummary, internalReturnSummary]);


 const filteredMoves = useMemo(() => {
    if (!moveHistoryFilter) {
      return moves;
    }
    const lowercasedFilter = moveHistoryFilter.toLowerCase();
    return moves.filter(move => {
      const containerId = move.containerId?.toLowerCase() || '';
      const fromPosition = move.fromPosition?.toLowerCase() || '';
      const toPosition = move.toPosition?.toLowerCase() || '';
      const moveKind = move.moveKind?.toLowerCase() || '';
      const carryChe = move.carryChe?.toLowerCase() || '';

      return (
        containerId.includes(lowercasedFilter) ||
        fromPosition.includes(lowercasedFilter) ||
        toPosition.includes(lowercasedFilter) ||
        moveKind.includes(lowercasedFilter) ||
        carryChe.includes(lowercasedFilter)
      );
    });
  }, [moves, moveHistoryFilter]);


  const handleToggleSlot = (slotId: string, event: React.MouseEvent) => {
    setSlots(prevSlots =>
      prevSlots.map(slot => {
        if (slot.id === slotId) {
          if (event.shiftKey) {
            const newBlocked = !slot.isBlocked;
            return {
              ...slot,
              isBlocked: newBlocked,
              available: !newBlocked,
              containerId: undefined,
              shipName: undefined,
              service: undefined,
              cargoType: undefined,
              category: undefined,
              frghtKind: undefined,
              isConflict: false,
            };
          }
          
          if (slot.isBlocked) {
            toast({
              variant: "destructive",
              title: "Posição Bloqueada",
              description: "Você precisa desbloquear esta posição (Shift + Duplo Clique) antes de alterar a disponibilidade.",
            });
            return slot;
          }
          
          const newAvailable = !slot.available;
          
          if (newAvailable) {
            return {
              ...slot,
              available: true,
              containerId: undefined,
              shipName: undefined,
              service: undefined,
              category: undefined,
              cargoType: undefined,
              frghtKind: undefined,
              isConflict: false,
            };
          } else { 
            return {
              ...slot,
              available: false,
              containerId: slot.containerId || `C${Math.floor(Math.random() * 900) + 100}${slot.label}`,
              shipName: slot.shipName, 
              service: slot.service,
              category: slot.category,
              frghtKind: slot.frghtKind,
              cargoType: slot.cargoType || 'dry',
              isConflict: false,
            };
          }
        }
        return slot;
      })
    );
  };

  const handleBlockStreet = (moduleId: string, street: string) => {
    setSlots(prevSlots =>
      prevSlots.map(slot => {
        if (slot.module === moduleId && slot.street === street) {
          return {
            ...slot,
            isBlocked: true,
            available: false,
            containerId: undefined,
            shipName: undefined,
            service: undefined,
            cargoType: undefined,
            category: undefined,
            frghtKind: undefined,
            isConflict: false,
          };
        }
        return slot;
      })
    );
    toast({
      title: "Rua Bloqueada",
      description: `A rua ${street} do módulo ${moduleId} foi bloqueada.`,
    });
  };

  const handleBlockHeight = (moduleId: string, height: string) => {
    setSlots(prevSlots =>
      prevSlots.map(slot => {
        if (slot.module === moduleId && slot.height === height) {
          return {
            ...slot,
            isBlocked: true,
            available: false,
            containerId: undefined,
            shipName: undefined,
            service: undefined,
            cargoType: undefined,
            category: undefined,
            frghtKind: undefined,
            isConflict: false,
          };
        }
        return slot;
      })
    );
    toast({
      title: "Fileira Bloqueada",
      description: `A fileira ${height} do módulo ${moduleId} foi bloqueada.`,
    });
  };

  const applyUpload = (uploadedData: Map<string, UploadedSlotData>, slotsToKeepBlocked: Slot[]) => {
    const { slots: finalSlots, stats } = generateGridFromData(uploadedData, slotsToKeepBlocked);
    
    setSlots(finalSlots);
    setPendingUpload(null);
    setKeepBlockedSelection(new Set());

    if (stats.updatedCount === 0 && stats.conflictCount === 0 && stats.notFoundCount > 0) {
       toast({
        variant: "destructive",
        title: "Nenhuma Posição Correspondente",
        description: `Os dados foram carregados, mas ${stats.notFoundCount} posições da planilha não existem no layout do pátio.`,
      });
    } else {
       toast({
        title: "Sucesso!",
        description: `${stats.updatedCount} posições atualizadas. ${stats.conflictCount > 0 ? `${stats.conflictCount} conflitos.` : ''}`,
      });
    }
  };

  const handleDataUpload = (uploadedData: Map<string, UploadedSlotData>) => {
    const currentlyBlockedSlots = slots.filter(s => s.isBlocked);
    if (currentlyBlockedSlots.length > 0) {
      setPendingUpload({ uploadedData, currentlyBlockedSlots });
      setKeepBlockedSelection(new Set(currentlyBlockedSlots.map(s => s.id)));
    } else {
      applyUpload(uploadedData, []);
    }
  };

   const handleMoveHistoryUpload = (uploadedMoves: Move[]) => {
    setMoves(uploadedMoves);
    toast({
      title: "Histórico de Movimentação Carregado",
      description: `${uploadedMoves.length} registros foram importados.`,
    });
  };
  
  const handleConfirmUpload = () => {
    if (!pendingUpload) return;
    const { uploadedData, currentlyBlockedSlots } = pendingUpload;
    const slotsToKeep = currentlyBlockedSlots.filter(s => keepBlockedSelection.has(s.id));
    applyUpload(uploadedData, slotsToKeep);
  };

  const handleBlockedSelectionChange = (slotId: string, checked: boolean) => {
    setKeepBlockedSelection(prev => {
      const newSelection = new Set(prev);
      if (checked) {
        newSelection.add(slotId);
      } else {
        newSelection.delete(slotId);
      }
      return newSelection;
    });
  };

  const sortedBlockedSlots = useMemo(() => {
    return pendingUpload?.currentlyBlockedSlots.sort((a,b) => a.label.localeCompare(b.label)) || [];
  }, [pendingUpload]);

  const uniqueShips = useMemo(() => {
    const ships = new Set<string>();
    slots.forEach(slot => {
      if (slot.shipName) {
        ships.add(slot.shipName);
      }
    });
    return Array.from(ships).sort();
  }, [slots]);

  const handleSelectBlockFromSummary = (block: string) => {
    setSelectedBlocks([block]);
    setActiveTab("map");
  };

  const getIconForMoveKind = (kind: string) => {
    if (kind.startsWith('T-')) return <Package className="h-4 w-4 text-muted-foreground" />;
    if (kind === 'REHANDLE') return <IterationCcw className="h-4 w-4 text-amber-500" />;
    if (kind === 'DELY') return <Truck className="h-4 w-4 text-destructive" />;
    if (kind === 'RECV') return <PackageCheck className="h-4 w-4 text-green-600" />;
    if (kind === 'LOAD') return <Ship className="h-4 w-4 text-blue-500" />;
    if (kind === 'DISCH') return <ArrowDownToLine className="h-4 w-4 text-purple-500" />;
    if (kind === 'MOVE') return <MoveIcon className="h-4 w-4 text-gray-500" />;
    return <Package className="h-4 w-4 text-muted-foreground" />;
  };

  return (
    <>
      <div className="flex flex-col min-h-screen">
        <header className="py-1 px-4 sm:px-6 lg:px-8 border-b">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2">
                <Anchor className="h-5 w-5 text-primary" />
                <h1 className="text-xl font-bold text-primary tracking-tight">
                SlotMapper
                </h1>
            </div>
            <p className="text-xs text-muted-foreground">
              Gerencie e otimize de forma inteligente a disponibilidade de suas posições.
            </p>
          </div>
        </header>
        <main className="flex-grow px-4 sm:px-6 lg:px-8 pt-2">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-4 max-w-2xl mx-auto mb-2">
                <TabsTrigger value="map">
                  <MapIcon className="mr-2 h-4 w-4" />
                  Mapa do Pátio
                </TabsTrigger>
                <TabsTrigger value="summary">
                  <List className="mr-2 h-4 w-4" />
                  Resumo Geral
                </TabsTrigger>
                 <TabsTrigger value="details">
                  <Blocks className="mr-2 h-4 w-4" />
                  Detalhes por Bloco
                </TabsTrigger>
                <TabsTrigger value="history">
                  <History className="mr-2 h-4 w-4" />
                  Move History
                </TabsTrigger>
              </TabsList>
              <TabsContent value="map">
                <div className="flex flex-col gap-2">
                    <header className="flex flex-col md:flex-row gap-2">
                         <ExcelUploader onDataUpload={handleDataUpload} />
                         <MisplacedContainers slots={slots} />
                    </header>
                    <div className="space-y-4">
                        <SlotGrid 
                            slots={slotsWithPerfectStack} 
                            uniqueShips={uniqueShips} 
                            onToggleSlot={handleToggleSlot} 
                            onBlockStreet={handleBlockStreet}
                            onBlockHeight={handleBlockHeight}
                            selectedBlocks={selectedBlocks}
                            onSelectedBlocksChange={setSelectedBlocks}
                        />
                    </div>
                </div>
              </TabsContent>
              <TabsContent value="summary">
                <div className="flex flex-col gap-4">
                    <YardSummary slots={slotsWithPerfectStack} onSelectBlock={handleSelectBlockFromSummary} />
                    <div className="flex flex-col gap-4">
                        <MisplacedContainers slots={slots} />
                        <RiskyEmptyStacks slots={slots} />
                        <MixedStacks slots={slots} />
                    </div>
                </div>
              </TabsContent>
              <TabsContent value="details">
                  <BlockDetails slots={slotsWithPerfectStack} />
              </TabsContent>
               <TabsContent value="history">
                <div className="flex flex-col gap-4">
                  <MoveHistoryUploader onDataUpload={handleMoveHistoryUpload} />
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {moveKindSummary && (
                      <Card>
                        <CardHeader>
                          <CardTitle>Resumo por Tipo de Movimento</CardTitle>
                          <CardDescription>Contagem total para cada 'Move Kind' encontrado.</CardDescription>
                        </CardHeader>
                        <CardContent>
                           <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Tipo</TableHead>
                                  <TableHead className="text-right">Quantidade</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {moveKindSummary.allCounts.map(([kind, count]) => (
                                  <TableRow key={kind}>
                                    <TableCell className="font-medium flex items-center gap-2">
                                      {getIconForMoveKind(kind)}
                                      {kind}
                                    </TableCell>
                                    <TableCell className="text-right font-mono font-bold">{count}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                        </CardContent>
                      </Card>
                    )}
                    
                    {internalMovesBalance && (
                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                              <Scale className="h-4 w-4 text-primary" />
                                Balanço de Movimentos Internos
                            </CardTitle>
                             <CardDescription>
                              Total de {internalMovesBalance.totalEnvios} envios (POSIC) e {internalMovesBalance.totalDevolucoes} devoluções (DEVOL). {internalMovesBalance.remocaoDeModulo > 0 && `(${internalMovesBalance.remocaoDeModulo} remoções de módulo)`}
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Área</TableHead>
                                  <TableHead className="text-right">Envios (POSIC)</TableHead>
                                  <TableHead className="text-right">Devoluções (DEVOL)</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {internalMovesBalance.balance.map((item) => (
                                  <TableRow key={item.area}>
                                    <TableCell className="font-medium">{item.area}</TableCell>
                                    <TableCell className="text-right font-mono font-bold">{item.envios > 0 ? item.envios : '-'}</TableCell>
                                     <TableCell className="text-right font-mono font-bold">{item.devolucoes > 0 ? item.devolucoes : '-'}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </CardContent>
                        </Card>
                    )}

                    {rehandleSummary && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <IterationCcw className="h-4 w-4 text-primary" />
                            Remoções por Categoria
                          </CardTitle>
                          <CardDescription>
                            Total de {rehandleSummary.total} remoções, agrupadas por categoria do contêiner.
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          {rehandleSummary.byCategory.length > 0 ? (
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Categoria</TableHead>
                                  <TableHead className="text-right">Quantidade</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {rehandleSummary.byCategory.map(([category, count]) => (
                                  <TableRow key={category}>
                                    <TableCell className="font-medium">{category}</TableCell>
                                    <TableCell className="text-right font-mono font-bold">{count}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          ) : (
                            <p className="text-sm text-muted-foreground text-center p-4">
                              Nenhuma movimentação "REHANDLE" ou dados de categoria encontrados.
                            </p>
                          )}
                        </CardContent>
                      </Card>
                    )}
                  </div>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     {loadByCheSummary && (
                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                              <Ship className="h-4 w-4 text-primary" />
                              Loads por Equipamento (CHE)
                            </CardTitle>
                            <CardDescription>
                              Total de {loadByCheSummary.total} loads, agrupados por equipamento.
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Equipamento (CHE)</TableHead>
                                  <TableHead className="text-right">Quantidade</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {loadByCheSummary.byChe.map(([che, count]) => (
                                  <TableRow key={che}>
                                    <TableCell className="font-medium">{che}</TableCell>
                                    <TableCell className="text-right font-mono font-bold">{count}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </CardContent>
                        </Card>
                      )}

                      {dischByCheSummary && (
                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                              <ArrowDownToLine className="h-4 w-4 text-primary" />
                              Descargas por Equipamento (CHE)
                            </CardTitle>
                            <CardDescription>
                              Total de {dischByCheSummary.total} descargas, agrupadas por equipamento.
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Equipamento (CHE)</TableHead>
                                  <TableHead className="text-right">Quantidade</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {dischByCheSummary.byChe.map(([che, count]) => (
                                  <TableRow key={che}>
                                    <TableCell className="font-medium">{che}</TableCell>
                                    <TableCell className="text-right font-mono font-bold">{count}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </CardContent>
                        </Card>
                      )}
                   </div>

                  <Card>
                    <CardHeader>
                      <CardTitle>Histórico de Movimentações</CardTitle>
                      <CardDescription>
                        {moves.length > 0
                          ? `Exibindo ${filteredMoves.length} de ${moves.length} movimentações.`
                          : "Carregue uma planilha para ver o histórico de movimentações."}
                      </CardDescription>
                       <div className="relative pt-2">
                        <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Filtrar movimentações..."
                          value={moveHistoryFilter}
                          onChange={(e) => setMoveHistoryFilter(e.target.value)}
                          className="pl-8"
                          disabled={moves.length === 0}
                        />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-[calc(100vh-32rem)]">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Contêiner</TableHead>
                              <TableHead>Origem</TableHead>
                              <TableHead>Destino</TableHead>
                              <TableHead>Move Kind</TableHead>
                              <TableHead>Carry CHE</TableHead>
                              <TableHead>Data</TableHead>
                              <TableHead>Turno</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {filteredMoves.length > 0 ? (
                              filteredMoves.map((move) => (
                                <TableRow key={move.id}>
                                  <TableCell className="font-medium">{move.containerId}</TableCell>
                                  <TableCell>{move.fromPosition}</TableCell>
                                  <TableCell>{move.toPosition}</TableCell>
                                  <TableCell>{move.moveKind}</TableCell>
                                  <TableCell>{move.carryChe}</TableCell>
                                  <TableCell>{move.date ? new Date(move.date).toLocaleString('pt-BR') : 'N/A'}</TableCell>
                                  <TableCell className="font-bold">{move.turno}</TableCell>
                                </TableRow>
                              ))
                            ) : (
                              <TableRow>
                                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                                  {moves.length > 0 ? "Nenhum resultado encontrado para o filtro atual." : "Nenhum dado de movimentação."}
                                </TableCell>
                              </TableRow>
                            )}
                          </TableBody>
                        </Table>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
        </main>
        <footer className="py-1 mt-2 px-4 sm:px-6 lg:px-8">
          <div className="text-center text-xs text-muted-foreground">
            <p>Powered by AI. Construído para eficiência.</p>
          </div>
        </footer>
      </div>

      <AlertDialog open={pendingUpload !== null} onOpenChange={() => setPendingUpload(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Manter Posições Bloqueadas?</AlertDialogTitle>
            <AlertDialogDescription>
              Selecione as posições que você deseja MANTER bloqueadas após o carregamento da planilha. Posições bloqueadas que constam na planilha serão marcadas como um conflito.
            </AlertDialogDescription>
          </AlertDialogHeader>
          
          <ScrollArea className="border rounded-md p-4 max-h-[300px]">
            <div className="space-y-2">
              {sortedBlockedSlots.map(slot => (
                <div key={slot.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={`keep-block-${slot.id}`}
                    checked={keepBlockedSelection.has(slot.id)}
                    onCheckedChange={(checked) => handleBlockedSelectionChange(slot.id, !!checked)}
                  />
                  <Label htmlFor={`keep-block-${slot.id}`} className="font-mono text-sm">
                    {slot.label}
                  </Label>
                </div>
              ))}
            </div>
          </ScrollArea>

          <div className="flex justify-between mt-2">
             <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setKeepBlockedSelection(new Set(sortedBlockedSlots.map(s => s.id)))}
              >
                Manter Todos
              </Button>
               <Button 
                variant="outline" 
                size="sm"
                onClick={() => setKeepBlockedSelection(new Set())}
              >
                Limpar Todos
              </Button>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmUpload}>
              Confirmar e Carregar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
