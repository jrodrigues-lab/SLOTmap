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

const headerMapping: { [key: string]: keyof Slot } = {
    'posicao': 'label',
    'posição': 'label',
    'disponivel': 'available',
    'disponível': 'available',
    'bloco': 'block',
    'modulo': 'module',
    'módulo': 'module',
    'rua': 'street',
    'altura': 'height',
    'container': 'containerId'
};

export default function ExcelUploader({ onDataUpload }: ExcelUploaderProps) {
  const [loading, setLoading] = useState(false);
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
        
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

        if (jsonData.length < 2) {
            throw new Error("A planilha está vazia ou não contém cabeçalhos e dados.");
        }
        
        const headerRow = jsonData[0].map(h => String(h).toLowerCase().trim());
        const dataRows = jsonData.slice(1);

        const colMapping: { [key in keyof Slot]?: number } = {};
        headerRow.forEach((header, index) => {
            const slotKey = headerMapping[header];
            if (slotKey) {
                (colMapping as any)[slotKey] = index;
            }
        });
        
        if (colMapping.label === undefined) {
             throw new Error("A coluna 'Posição' é obrigatória na planilha.");
        }

        const slots: Slot[] = dataRows.map((row, index) => {
            const isAvailable = ['true', 'sim', 'disponivel', 'disponível', '1', true].includes(
                String(row[colMapping.available ?? -1]).toLowerCase()
            );
            
            return {
                id: `slot-upload-${index}`,
                label: String(row[colMapping.label!]),
                available: isAvailable,
                block: colMapping.block !== undefined ? String(row[colMapping.block]) : '',
                module: colMapping.module !== undefined ? String(row[colMapping.module]) : '',
                street: colMapping.street !== undefined ? String(row[colMapping.street]) : '',
                height: colMapping.height !== undefined ? String(row[colMapping.height]) : '',
                containerId: !isAvailable && colMapping.containerId !== undefined ? String(row[colMapping.containerId]) : undefined,
            };
        }).filter(slot => slot.label && slot.label.trim() !== '');

        onDataUpload(slots);
        toast({
          title: "Sucesso!",
          description: `${slots.length} posições carregadas da planilha.`,
        });
      } catch (error) {
        console.error("Failed to parse Excel file:", error);
        const errorMessage = error instanceof Error ? error.message : "Um erro desconhecido ocorreu.";
        toast({
          variant: "destructive",
          title: "Erro ao carregar planilha",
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
          description: "Não foi possível ler o arquivo.",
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
                Carregar de Planilha
            </CardTitle>
            <CardDescription>Use um arquivo Excel (.xlsx, .xls) para definir as posições.</CardDescription>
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
                {loading ? <Loader2 className="animate-spin" /> : 'Selecionar Arquivo'}
            </Button>
            <p className="text-xs text-muted-foreground mt-2 text-center">
                A planilha deve conter a coluna 'Posição'. Outras colunas: Disponivel, Bloco, Modulo, Rua, Altura, Container.
            </p>
        </CardContent>
    </Card>
  );
}
