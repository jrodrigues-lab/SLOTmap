"use client";

import { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { Upload, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import type { Slot } from '@/types';

export interface UploadedSlotData {
  containerId: string;
  shipName?: string;
  cargoType?: 'reefer' | 'dry';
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
        
        const jsonData = XLSX.utils.sheet_to_json(worksheet, {
          defval: null,
          header: 0
        }) as any[];

        if (jsonData.length === 0) {
            throw new Error("A planilha está vazia.");
        }

        const slotDataMap = new Map<string, UploadedSlotData>();
        let processedRows = 0;

        // Keywords to find the correct columns, resilient to case variations and accents.
        const positionKeywords = ['posição', 'posicao', 'position', 'pos'];
        const containerKeywords = ['contêiner', 'conteiner', 'container', 'unidade', 'unit nbr', 'unit'];
        const shipKeywords = ['navio', 'ship', 'ob actual visit'];
        const typeKeywords = ['tipo', 'categoria', 'category', 'type', 'reefer'];
        const powerKeywords = ['reqs pow', 'power', 'energia'];


        const normalizeHeader = (header: string) => {
            if (!header) return "";
            return header
                .toLowerCase()
                .trim()
                .normalize("NFD") // Decompose accents
                .replace(/[\u0300-\u036f]/g, ""); // Remove accent characters
        };

        const findHeader = (headers: string[], keywords: string[]) => {
            for (const header of headers) {
                const normalizedHeader = normalizeHeader(header);
                for (const keyword of keywords) {
                    if (normalizedHeader.includes(keyword)) {
                        return header; // Return original header name
                    }
                }
            }
            return null;
        }

        const headers = Object.keys(jsonData[0] || {});
        const positionHeader = findHeader(headers, positionKeywords);
        const containerHeader = findHeader(headers, containerKeywords);
        const shipHeader = findHeader(headers, shipKeywords);
        const typeHeader = findHeader(headers, typeKeywords);
        const powerHeader = findHeader(headers, powerKeywords);

        if (!positionHeader) throw new Error("Não foi possível encontrar uma coluna de 'Posição' na planilha.");
        if (!containerHeader) throw new Error("Não foi possível encontrar uma coluna de 'Contêiner' ou 'Unit Nbr' na planilha.");

        jsonData.forEach((row) => {
            const positionString = row[positionHeader] ? String(row[positionHeader]).trim() : null;
            const containerId = row[containerHeader] ? String(row[containerHeader]).trim() : null;

            if (!positionString || !containerId) {
                return; // Skip invalid rows
            }
            
            const parsedLabel = positionString.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
            if (!parsedLabel) return; // Skip if label becomes empty
            
            const shipNameValue = shipHeader && row[shipHeader] ? String(row[shipHeader]).trim() : undefined;
            
            let cargoType: Slot['cargoType'] = 'dry';

            if (powerHeader && row[powerHeader] !== null) {
                // Primary logic: Use the "Reqs Pow" column if it exists
                cargoType = String(row[powerHeader]).trim() === '1' ? 'reefer' : 'dry';
            } else if (typeHeader && row[typeHeader] !== null) {
                // Fallback logic: Use the "Type" column
                 const typeValue = String(row[typeHeader]).toLowerCase();
                 if (typeValue.includes('reefer') || typeValue.includes('rf')) {
                    cargoType = 'reefer';
                }
            }
            
            slotDataMap.set(parsedLabel, {
                containerId: containerId,
                shipName: shipNameValue && shipNameValue.length > 0 ? shipNameValue : undefined,
                cargoType: cargoType,
            });
            processedRows++;
        });

        if (processedRows === 0) {
          throw new Error("Nenhuma linha válida com posição e contêiner foi encontrada na planilha. Verifique o conteúdo do arquivo.");
        }
        
        onDataUpload(slotDataMap);
        setUploadDate(new Date());

      } catch (error) {
        console.error("Falha ao processar arquivo Excel:", error);
        const errorMessage = error instanceof Error ? error.message : "Um erro desconhecido ocorreu.";
        toast({
          variant: "destructive",
          title: "Erro ao Carregar Planilha",
          description: `${errorMessage}`,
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
                A planilha deve ter colunas como 'Posição', 'Contêiner' e 'Reqs Pow' (1 para Reefer, 0 para Dry).
            </p>
        </CardContent>
    </Card>
  );
}
