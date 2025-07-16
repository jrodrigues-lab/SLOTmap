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

const headerKeywords: { [key in keyof Slot | 'cargoTypeMapped']: string[] } = {
  label: ['posic', 'position', 'local'], 
  containerId: ['unit', 'container', 'contêiner', 'conteiner'],
  shipName: ['navio', 'ship', 'visita', 'vessel', 'actualvisit', 'obactualvist'],
  cargoTypeMapped: ['reefer', 'power', 'reqspow'],
};

// Function to find the best column index for a given field based on exact keyword matching
const findColumnIndex = (headers: string[], keywords: string[]): number | undefined => {
  let bestMatch: { index: number } | undefined;

  headers.forEach((header, index) => {
    // Normalize header by converting to lowercase and removing non-alphanumeric characters
    const normalizedHeader = String(header || '').toLowerCase().replace(/[^a-z0-9]/gi, '');
    if (!normalizedHeader) return;

    for (const keyword of keywords) {
      // Prioritize exact matches to avoid ambiguity
      if (normalizedHeader === keyword) {
        bestMatch = { index };
        return; // Exit loop once an exact match is found
      }
    }
  });

  if (bestMatch) {
    return bestMatch.index;
  }
  
  // Fallback to partial match if no exact match is found
  headers.forEach((header, index) => {
    const normalizedHeader = String(header || '').toLowerCase().replace(/[^a-z0-9]/gi, '');
     if (!normalizedHeader) return;

    for (const keyword of keywords) {
      if (normalizedHeader.includes(keyword)) {
        if (!bestMatch) {
          bestMatch = { index };
        }
      }
    }
  });

  return bestMatch?.index;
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
        
        const headerRow = jsonData[0].map(h => String(h || '').trim());
        const dataRows = jsonData.slice(1);

        const colMapping: { [key in keyof Partial<Slot> | 'cargoTypeMapped']?: number } = {
            label: findColumnIndex(headerRow, headerKeywords.label),
            containerId: findColumnIndex(headerRow, headerKeywords.containerId),
            shipName: findColumnIndex(headerRow, headerKeywords.shipName),
            cargoTypeMapped: findColumnIndex(headerRow, headerKeywords.cargoTypeMapped)
        };
        
        if (colMapping.label === undefined) {
             throw new Error("Não foi possível encontrar uma coluna de posição ('Posicao', 'Posição', etc.) na planilha.");
        }
        if (colMapping.containerId === undefined) {
             throw new Error("Não foi possível encontrar uma coluna de contêiner ('Unit Nbr', 'Container', etc.) na planilha.");
        }

        const slots: Slot[] = dataRows.map((row, index) => {
            if (row.length === 0) return null; // Skip completely empty rows
            
            const containerId = String(row[colMapping.containerId!] ?? '').trim();
            if (!containerId) return null;

            const positionString = String(row[colMapping.label!] ?? '').trim();
            if (!positionString) return null;

            const cleanedPosition = positionString.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
            
            if (cleanedPosition.length !== 8) return null;

            const block = cleanedPosition.substring(0, 5);
            const street = cleanedPosition.substring(5, 7);
            const height = cleanedPosition.substring(7, 8);
            const module = block.substring(3, 5);
            
            const parsedLabel = `${block}${street}${height}`;

            let cargoType: 'reefer' | 'dry' = 'dry';
            if (colMapping.cargoTypeMapped !== undefined) {
                const powerValue = String(row[colMapping.cargoTypeMapped] || '').trim().toLowerCase();
                if (powerValue === '1' || powerValue === 'true' || powerValue === 'yes' || powerValue === 'sim' || powerValue === 's') {
                    cargoType = 'reefer';
                }
            }

            const shipName = colMapping.shipName !== undefined ? String(row[colMapping.shipName] ?? '').trim() : undefined;

            return {
                id: `slot-upload-${index}`,
                label: parsedLabel,
                available: false,
                containerId: containerId,
                cargoType: cargoType,
                shipName: shipName && shipName.length > 0 ? shipName : undefined,
                block: block,
                street: parseInt(street, 10).toString(),
                module: module,
                height: height,
            };
            
        }).filter((slot): slot is Slot => slot !== null);
        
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
                A planilha deve conter 'Posicao', 'Container' e 'Navio' das posições ocupadas.
            </p>
        </CardContent>
    </Card>
  );
}
