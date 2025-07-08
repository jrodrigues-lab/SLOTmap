"use client";

import { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { Upload, Loader2 } from 'lucide-react';
import type { Slot } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

interface ExcelUploaderProps {
  onDataUpload: (data: Slot[]) => void;
}

const headerMapping: { [key: string]: keyof Slot | 'cargoTypeMapped' } = {
    'position': 'label',
    'posicao': 'label',
    'posição': 'label',
    'unit nbr': 'containerId',
    'container': 'containerId',
    'contêiner': 'containerId',
    'navio': 'shipName',
    'bloco': 'block',
    'modulo': 'module',
    'módulo': 'module',
    'rua': 'street',
    'altura': 'height',
    'reqs pow': 'cargoTypeMapped',
    'reqs power': 'cargoTypeMapped',
    'power required': 'cargoTypeMapped',
    'power': 'cargoTypeMapped',
};

export default function ExcelUploader({ onDataUpload }: ExcelUploaderProps) {
  const [loading, setLoading] = useState(false);
  const [uploadDate, setUploadDate] = useState<Date | null>(null);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, blankrows: false }) as any[][];

        if (jsonData.length <= 1) {
            throw new Error("A planilha está vazia ou contém apenas o cabeçalho.");
        }
        
        const headerRow = jsonData[0].map(h => String(h || '').toLowerCase().trim());
        const dataRows = jsonData.slice(1);

        const colMapping: { [key in keyof Partial<Slot> | 'cargoTypeMapped']?: number } = {};
        headerRow.forEach((header, index) => {
            const slotKey = headerMapping[header];
            if (slotKey) {
                (colMapping as any)[slotKey] = index;
            }
        });
        
        if (colMapping.containerId === undefined) {
             throw new Error("Não foi possível encontrar uma coluna de contêiner ('Unit Nbr', 'Container', etc.) na planilha.");
        }

        const slots: Slot[] = dataRows.map((row, index) => {
            const containerId = String(row[colMapping.containerId!] ?? '').trim();
            if (!containerId) return null;

            let slotDetails: { block?: string, street?: string, module?: string, height?: string } = {};
            let parsedLabel: string | undefined;

            // Strategy 1: Attempt to parse from a single 'Posicao' column. This is the most reliable method.
            if (colMapping.label !== undefined) {
                const positionString = String(row[colMapping.label] ?? '').trim();
                if (positionString) {
                    const parts = positionString.split('-').map(p => p.trim());
                    // Expecting [Block, Street, Module, Height]
                    if (parts.length === 4) {
                        const [block, street, module, height] = parts;
                        if (block && street && module && height) {
                            slotDetails = { block, street, module, height };
                            // We construct the standardized label right away to ensure it matches the layout generation.
                            parsedLabel = `${block.toUpperCase()}-${street}-${module.padStart(2, '0')}-${height.toUpperCase()}`;
                        }
                    } else {
                        // Fallback for formats without hyphens like A053102A
                        const cleanedPosition = positionString.replace(/[^a-zA-Z0-9]/g, '');
                        // A05 (3) + 31 (2) + 02 (2) + A (1) = 8 chars
                        if (cleanedPosition.length === 8) {
                           slotDetails = {
                                block: cleanedPosition.substring(0, 3),
                                street: cleanedPosition.substring(3, 5),
                                module: cleanedPosition.substring(5, 7),
                                height: cleanedPosition.substring(7, 8),
                           };
                           parsedLabel = `${slotDetails.block.toUpperCase()}-${slotDetails.street}-${slotDetails.module.padStart(2, '0')}-${slotDetails.height.toUpperCase()}`;
                        }
                    }
                }
            }

            // Strategy 2: Fallback to individual columns if the 'Posicao' column is missing or failed to parse.
            if (!parsedLabel) {
                const block = colMapping.block !== undefined ? String(row[colMapping.block] ?? '').trim() : undefined;
                const street = colMapping.street !== undefined ? String(row[colMapping.street] ?? '').trim() : undefined;
                const module = colMapping.module !== undefined ? String(row[colMapping.module] ?? '').trim() : undefined;
                const height = colMapping.height !== undefined ? String(row[colMapping.height] ?? '').trim() : undefined;

                if (block && street && module && height) {
                    slotDetails = { block, street, module, height };
                    parsedLabel = `${block.toUpperCase()}-${street}-${module.padStart(2, '0')}-${height.toUpperCase()}`;
                }
            }
            
            // If we have a valid, parsed label, assemble the final slot object.
            if (parsedLabel && slotDetails.block) {
                let cargoType: 'reefer' | 'dry' = 'dry';
                if (colMapping.cargoTypeMapped !== undefined) {
                    const powerValue = String(row[colMapping.cargoTypeMapped] || '').trim().toLowerCase();
                    if (powerValue === '1' || powerValue === 'true' || powerValue === 'yes') {
                        cargoType = 'reefer';
                    }
                }

                const shipName = colMapping.shipName !== undefined ? String(row[colMapping.shipName] ?? '').trim() : undefined;

                return {
                    id: `slot-upload-${index}-${parsedLabel}`,
                    label: parsedLabel, // Use the standardized label for matching
                    available: false,
                    containerId: containerId,
                    cargoType: cargoType,
                    shipName: shipName || undefined,
                    block: slotDetails.block,
                    street: slotDetails.street!,
                    module: slotDetails.module!,
                    height: slotDetails.height!,
                };
            }
            
            return null; // Return null if no valid position could be determined for this row.
        }).filter((slot): slot is Slot => slot !== null);
        
        if (slots.length === 0 && dataRows.length > 0) {
          throw new Error("Não foi possível processar o arquivo. Nenhuma posição válida foi encontrada nos dados da planilha. Verifique se as colunas ('Posicao', 'Container', etc.) estão corretas e se os valores correspondem ao layout do pátio.");
        }

        onDataUpload(slots);
        setUploadDate(new Date());

      } catch (error) {
        console.error("Falha ao processar arquivo Excel:", error);
        const errorMessage = error instanceof Error ? error.message : "Um erro desconhecido ocorreu.";
        toast({
          variant: "destructive",
          title: "Erro ao Carregar Planilha",
          description: `Não foi possível processar o arquivo. ${errorMessage}`,
        });
      } finally {
        setLoading(false);
        if(fileInputRef.current) {
            fileInputRef.current.value = "";
        }
      }
    };

    reader.onerror = () => {
         toast({
          variant: "destructive",
          title: "Erro de Leitura",
          description: "Não foi possível ler o arquivo selecionado.",
        });
        setLoading(false);
    }

    reader.readAsArrayBuffer(file);
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <Card className="shadow-lg">
        <CardHeader>
            <CardTitle className="font-headline flex items-center gap-2">
                <Upload className="text-primary" />
                Carregar Ocupação do Pátio
            </CardTitle>
            <CardDescription>Use um arquivo Excel (.xlsx, .xls) para preencher as posições ocupadas no mapa.</CardDescription>
        </CardHeader>
        <CardContent>
             <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".xlsx, .xls, .csv"
                style={{ display: 'none' }}
                disabled={loading}
            />
            <Button onClick={handleButtonClick} disabled={loading} className="w-full">
                {loading ? <Loader2 className="animate-spin" /> : 'Selecionar Arquivo de Ocupação'}
            </Button>
            {uploadDate && (
                <p className="text-xs text-muted-foreground mt-2 text-center">
                    Último carregamento: {uploadDate.toLocaleString('pt-BR')}
                </p>
            )}
            <p className="text-xs text-muted-foreground mt-2 text-center">
                A planilha deve conter 'Posicao' e 'Container' das posições ocupadas.
            </p>
        </CardContent>
    </Card>
  );
}
