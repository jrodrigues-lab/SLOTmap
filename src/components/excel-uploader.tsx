"use client";

import { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { Upload, Loader2 } from 'lucide-react';
import type { Slot } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

interface ExcelUploaderProps {
  onDataUpload: (slots: Slot[]) => void;
}

const headerKeywords: { [key in keyof Pick<Slot, 'label' | 'containerId' | 'shipName'>]: string[] } = {
  label: ['posicao', 'position'],
  containerId: ['container', 'conteiner', 'unidade'],
  shipName: ['navio', 'ship', 'visita', 'vessel', 'actualvisit', 'obactualvist'],
};

const findColumnIndex = (headers: string[], keywords: string[]): number | undefined => {
  const normalizedHeaders = headers.map(h => String(h || '').toLowerCase().replace(/[^a-z0-9]/g, ''));
  
  for (const keyword of keywords) {
    const index = normalizedHeaders.findIndex(header => header.includes(keyword));
    if (index !== -1) {
      return index;
    }
  }
  
  return undefined;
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

        const colMapping: { [key in keyof Partial<Slot>]?: number } = {
            label: findColumnIndex(headerRow, headerKeywords.label),
            containerId: findColumnIndex(headerRow, headerKeywords.containerId),
            shipName: findColumnIndex(headerRow, headerKeywords.shipName),
        };
        
        if (colMapping.label === undefined) {
             throw new Error(`Não foi possível encontrar uma coluna de posição ('${headerKeywords.label.join("', '")}') na planilha.`);
        }
        if (colMapping.containerId === undefined) {
             throw new Error(`Não foi possível encontrar uma coluna de contêiner ('${headerKeywords.containerId.join("', '")}') na planilha.`);
        }

        const slots: Slot[] = dataRows.map((row, index) => {
            if (!row || row.length === 0 || row.every(cell => cell === null || cell === '')) return null;
            
            const containerId = String(row[colMapping.containerId!] ?? '').trim();
            if (!containerId) return null;

            const positionString = String(row[colMapping.label!] ?? '').trim();
            if (!positionString) return null;

            const cleanedPosition = positionString.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
            
            // Expected format like: A020201A -> Block(A02) Module(02) Street(01) Height(A) - Total 8 chars
            if (cleanedPosition.length !== 8) return null;

            const block = cleanedPosition.substring(0, 3); // e.g., A02
            const module = cleanedPosition.substring(3, 5); // e.g., 02
            const street = cleanedPosition.substring(5, 7); // e.g., 01
            const height = cleanedPosition.substring(7, 8); // e.g., A
            
            const parsedLabel = `${block}${module}${street}${height}`;
            
            let cargoType: 'reefer' | 'dry' = 'dry';
            
            const shipNameValue = colMapping.shipName !== undefined ? String(row[colMapping.shipName] ?? '').trim() : undefined;

            return {
                id: `slot-upload-${index}`,
                label: parsedLabel,
                available: false,
                containerId: containerId,
                cargoType: cargoType,
                shipName: shipNameValue && shipNameValue.length > 0 ? shipNameValue : undefined,
                block: `${block}${module}`, // The full block ID is A0202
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
                A planilha deve conter colunas para 'posicao', 'container' e 'navio' (ou variações).
            </p>
        </CardContent>
    </Card>
  );
}
