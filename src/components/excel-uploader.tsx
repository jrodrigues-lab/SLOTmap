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

        if (jsonData.length === 0) {
            throw new Error("A planilha está vazia.");
        }
        
        let headerRow = jsonData[0].map(h => String(h || '').toLowerCase().trim());
        let dataRows = jsonData.slice(1);

        const knownHeaders = Object.keys(headerMapping);
        const isHeaderRow = headerRow.some(h => knownHeaders.includes(h));
        
        if (!isHeaderRow) {
          dataRows = jsonData; // The first row is data, not a header
          headerRow = []; // No headers
        }

        const colMapping: { [key in keyof Partial<Slot> | 'cargoTypeMapped']?: number } = {};
        
        if (isHeaderRow) {
            headerRow.forEach((header, index) => {
                const slotKey = headerMapping[header];
                if (slotKey) {
                    (colMapping as any)[slotKey] = index;
                }
            });
        } else {
            // No headers, try to find the container column by content
            const firstDataRow = dataRows[0];
            const potentialContainerIndex = firstDataRow.findIndex(cell => {
                const value = String(cell || '').trim();
                // Simple heuristic: container IDs are usually alphanumeric and > 5 chars
                return value.length > 5 && /[a-zA-Z]/.test(value) && /[0-9]/.test(value);
            });
            if (potentialContainerIndex !== -1) {
                colMapping.containerId = potentialContainerIndex;
            }
        }
        
        if (colMapping.containerId === undefined) {
             throw new Error("Não foi possível encontrar uma coluna de contêiner ('Unit Nbr' ou 'Container') na planilha.");
        }

        const slots: Slot[] = dataRows.map((row, index) => {
            const containerId = String(row[colMapping.containerId!] ?? '').trim();
            if (!containerId) return null;

            let label = String(row[colMapping.label!] ?? '').trim();
            let block = String(row[colMapping.block!] ?? '').trim();
            let module = String(row[colMapping.module!] ?? '').trim();
            let street = String(row[colMapping.street!] ?? '').trim();
            let height = String(row[colMapping.height!] ?? '').trim();

            if (!block || !module || !street || !height) {
                if (label) {
                    const parts = label.split('-');
                    if (parts.length === 4) {
                        block = parts[0];
                        street = parts[1];
                        module = parts[2];
                        height = parts[3];
                    }
                }
            }

            if (!block || !module || !street || !height) {
                if (containerId.length === 7) {
                    try {
                        block = containerId.slice(0, 3);
                        street = containerId.slice(3, 4);
                        module = containerId.slice(4, 6);
                        height = containerId.slice(6, 7);
                    } catch (e) { /* Ignore parsing errors */ }
                }
            }

            if (!block || !street || !module || !height) {
                return null; // Cannot determine position, skip.
            }

            const canonicalLabel = `${block}-${street}-${module}-${height}`;
            const isAvailable = false;

            let cargoType: 'reefer' | 'dry' = 'dry';
            if (colMapping.cargoTypeMapped !== undefined) {
                const powerValue = String(row[colMapping.cargoTypeMapped] || '').trim().toLowerCase();
                if (powerValue === '1' || powerValue === 'true' || powerValue === 'yes') {
                    cargoType = 'reefer';
                }
            }

            const shipName = colMapping.shipName !== undefined ? String(row[colMapping.shipName] ?? '').trim() : undefined;

            return {
                id: `slot-upload-${index}-${canonicalLabel}`,
                label: canonicalLabel,
                available: isAvailable,
                containerId: containerId,
                cargoType: cargoType,
                shipName: shipName,
                block: block,
                module: module,
                street: street,
                height: height,
            };
        }).filter((slot): slot is Slot => slot !== null);
        
        if (slots.length === 0 && dataRows.length > 0) {
          throw new Error("Nenhuma posição válida foi encontrada nos dados da planilha. Verifique se as colunas ('Posicao', 'Container', etc.) estão corretas e se os valores correspondem ao layout do pátio.");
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
                A planilha deve conter os 'Container' das posições ocupadas.
            </p>
        </CardContent>
    </Card>
  );
}
