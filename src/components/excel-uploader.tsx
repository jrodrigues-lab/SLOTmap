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
        if (colMapping.label === undefined && (colMapping.block === undefined || colMapping.street === undefined || colMapping.module === undefined || colMapping.height === undefined)) {
            throw new Error("A planilha precisa de uma coluna 'Position' ou as colunas 'Bloco', 'Rua', 'Módulo' e 'Altura' para identificar as posições.");
        }


        const slots: Slot[] = dataRows.map((row, index) => {
            const containerId = String(row[colMapping.containerId!] ?? '').trim();
            if (!containerId) return null;

            let canonicalLabel: string | null = null;

            // Strategy 1: Use dedicated columns if they all exist
            const block = colMapping.block !== undefined ? String(row[colMapping.block] ?? '').trim() : '';
            const street = colMapping.street !== undefined ? String(row[colMapping.street] ?? '').trim() : '';
            const module = colMapping.module !== undefined ? String(row[colMapping.module] ?? '').trim() : '';
            const height = colMapping.height !== undefined ? String(row[colMapping.height] ?? '').trim() : '';

            if (block && street && module && height) {
                const paddedModule = module.padStart(2, '0');
                canonicalLabel = `${block}-${street}-${paddedModule}-${height}`;
            }

            // Strategy 2: If dedicated columns failed, parse the 'position' column
            if (!canonicalLabel && colMapping.label !== undefined) {
                let positionString = String(row[colMapping.label] ?? '').trim();
                if (positionString) {
                    const strippedPosition = positionString.replace(/[^A-Z0-9]/gi, ''); // Clean non-alphanumeric chars
                    let pBlock, pStreet, pModule, pHeight;
        
                    // Try to parse format like A05102A (Block=3, Street=1, Module=2, Height=1)
                    if (strippedPosition.length === 7) {
                        pBlock = strippedPosition.substring(0, 3);
                        pStreet = strippedPosition.substring(3, 4);
                        pModule = strippedPosition.substring(4, 6);
                        pHeight = strippedPosition.substring(6, 7);
                    } 
                    // Try to parse format like A0512A (Block=3, Street=1, Module=1, Height=1)
                    else if (strippedPosition.length === 6) {
                        pBlock = strippedPosition.substring(0, 3);
                        pStreet = strippedPosition.substring(3, 4);
                        pModule = strippedPosition.substring(4, 5);
                        pHeight = strippedPosition.substring(5, 6);
                    }
        
                    if (pBlock && pStreet && pModule && pHeight) {
                        try {
                            // Final validation that parts look correct before creating the label
                            if (/^A\d{2}$/i.test(pBlock) && /^\d+$/.test(pStreet) && /^\d+$/.test(pModule) && /^[A-Z]$/i.test(pHeight)) {
                                canonicalLabel = `${pBlock.toUpperCase()}-${pStreet}-${pModule.padStart(2, '0')}-${pHeight.toUpperCase()}`;
                            }
                        } catch(e) { /* ignore */ }
                    }
                }
            }

            if (!canonicalLabel) {
                return null; 
            }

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
                available: false,
                containerId: containerId,
                cargoType: cargoType,
                shipName: shipName || undefined,
                block: canonicalLabel.split('-')[0],
                street: canonicalLabel.split('-')[1],
                module: canonicalLabel.split('-')[2],
                height: canonicalLabel.split('-')[3],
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
                A planilha deve conter 'Posicao' e 'Container' das posições ocupadas.
            </p>
        </CardContent>
    </Card>
  );
}
