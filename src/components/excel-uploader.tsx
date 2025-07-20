"use client";

import { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { Upload, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';

export interface UploadedSlotData {
  containerId: string;
  shipName?: string;
}

interface ExcelUploaderProps {
  onDataUpload: (slotData: Map<string, UploadedSlotData>) => void;
}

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
        
        // Read data assuming no headers for simplicity and robustness
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, blankrows: false, defval: null }) as any[][];

        if (jsonData.length === 0) {
            throw new Error("A planilha está vazia.");
        }

        const slotDataMap = new Map<string, UploadedSlotData>();
        let processedRows = 0;

        // Process all rows, validating each one. This handles sheets with or without headers.
        jsonData.forEach((row) => {
            // A valid row must have at least two non-empty cells for position and container
            if (!row || row.length < 2 || !row[0] || !row[1]) {
                return;
            }
            
            const positionString = String(row[0]).trim();
            const containerId = String(row[1]).trim();

            // Skip if either position or container ID is empty after trimming. Also filters out header rows.
            if (!containerId || !positionString) return;

            // Further check to avoid processing header rows like ['Posição', 'Contêiner']
            if (positionString.toLowerCase() === 'posição' || containerId.toLowerCase() === 'contêiner') {
              return;
            }

            const parsedLabel = positionString.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
            if (!parsedLabel) return;
            
            const shipNameValue = row[2] ? String(row[2]).trim() : undefined;
            
            slotDataMap.set(parsedLabel, {
                containerId: containerId,
                shipName: shipNameValue && shipNameValue.length > 0 ? shipNameValue : undefined,
            });
            processedRows++;
        });

        if (processedRows === 0) {
          throw new Error("Nenhuma linha válida com posição e contêiner foi encontrada na planilha.");
        }
        
        onDataUpload(slotDataMap);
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
                A planilha deve ter as colunas na ordem: Posição (A), Contêiner (B), Navio (C, opcional).
            </p>
        </CardContent>
    </Card>
  );
}
