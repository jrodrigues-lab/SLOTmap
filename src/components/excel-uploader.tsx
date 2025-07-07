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
    'position': 'label',
    'posicao': 'label',
    'posição': 'label',
    'unit nbr': 'containerId',
    'container': 'containerId',
    'bloco': 'block',
    'modulo': 'module',
    'módulo': 'module',
    'rua': 'street',
    'altura': 'height'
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

        if (jsonData.length < 2) {
            throw new Error("A planilha está vazia ou contém apenas o cabeçalho.");
        }
        
        const headerRow = jsonData[0].map(h => String(h || '').toLowerCase().trim());
        const dataRows = jsonData.slice(1);

        const colMapping: { [key in keyof Partial<Slot>]: number } = {};
        
        headerRow.forEach((header, index) => {
            const slotKey = headerMapping[header];
            if (slotKey) {
                (colMapping as any)[slotKey] = index;
            }
        });
        
        if (colMapping.label === undefined) {
             throw new Error("Não foi possível encontrar a coluna 'Position' ou 'Posição' na planilha. Verifique o cabeçalho.");
        }

        const slots: Slot[] = dataRows.map((row, index) => {
            const label = String(row[colMapping.label!] ?? '').trim();
            if (!label) return null;

            const containerId = String(row[colMapping.containerId!] ?? '').trim();
            const isAvailable = !containerId;

            return {
                id: `slot-upload-${index}-${label}`,
                label: label,
                available: isAvailable,
                containerId: containerId || undefined,
                block: String(row[colMapping.block!] ?? ''),
                module: String(row[colMapping.module!] ?? ''),
                street: String(row[colMapping.street!] ?? ''),
                height: String(row[colMapping.height!] ?? ''),
            };
        }).filter((slot): slot is Slot => slot !== null);
        
        if (slots.length === 0) {
          throw new Error("Nenhuma posição válida foi encontrada nos dados da planilha.");
        }

        onDataUpload(slots);
        setUploadDate(new Date());
        toast({
          title: "Sucesso!",
          description: `${slots.length} posições carregadas da planilha.`,
        });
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
            {uploadDate && (
                <p className="text-xs text-muted-foreground mt-2 text-center">
                    Último carregamento: {uploadDate.toLocaleString('pt-BR')}
                </p>
            )}
            <p className="text-xs text-muted-foreground mt-2 text-center">
                A planilha deve conter as colunas 'Position' e 'Unit Nbr'.
            </p>
        </CardContent>
    </Card>
  );
}
