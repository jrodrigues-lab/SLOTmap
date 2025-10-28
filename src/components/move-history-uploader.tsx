
"use client";

import { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { Upload, Loader2, History } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import type { Move } from '@/types';

interface MoveHistoryUploaderProps {
  onDataUpload: (moves: Move[]) => void;
}

const getTurno = (date: Date): string => {
    const hour = date.getHours();
    if (hour >= 7 && hour < 15) {
        return 'P1';
    } else if (hour >= 15 && hour < 23) {
        return 'P2';
    } else {
        return 'P3';
    }
};

export default function MoveHistoryUploader({ onDataUpload }: MoveHistoryUploaderProps) {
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
        const workbook = XLSX.read(data, { type: 'array', cellDates: true });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        const jsonData = XLSX.utils.sheet_to_json(worksheet, {
          defval: null,
          header: 0,
          raw: false, 
        }) as any[];

        if (jsonData.length === 0) {
            throw new Error("A planilha de histórico está vazia.");
        }

        const moves: Move[] = [];
        
        const normalizeHeader = (header: string) => {
            if (!header) return "";
            return header.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        };

        const findHeader = (headers: string[], keywords: string[]) => {
            for (const header of headers) {
                if (!header) continue;
                const normalizedHeader = normalizeHeader(header);
                for (const keyword of keywords) {
                    if (normalizedHeader.includes(keyword)) {
                        return header;
                    }
                }
            }
            return null;
        }
        
        const headers = Object.keys(jsonData[0] || {});

        const containerKeywords = ['container no', 'unit'];
        const fromKeywords = ['from'];
        const toKeywords = ['to'];
        const dateKeywords = ['completion time', 'time'];
        const moveKindKeywords = ['move kind'];
        const carryCheKeywords = ['carry che'];
        const categoryKeywords = ['category', 'categoria', 'catg'];
        const frghtKindKeywords = ['frght kind', 'freight kind'];


        const containerHeader = findHeader(headers, containerKeywords);
        const fromHeader = findHeader(headers, fromKeywords);
        const toHeader = findHeader(headers, toKeywords);
        const dateHeader = findHeader(headers, dateKeywords);
        const moveKindHeader = findHeader(headers, moveKindKeywords);
        const carryCheHeader = findHeader(headers, carryCheKeywords);
        const categoryHeader = findHeader(headers, categoryKeywords);
        const frghtKindHeader = findHeader(headers, frghtKindKeywords);


        if (!containerHeader || !fromHeader || !toHeader || !dateHeader) {
            throw new Error("Colunas necessárias (Container No., From, To, Completion Time) não encontradas.");
        }

        jsonData.forEach((row, index) => {
            const containerId = row[containerHeader!];
            const fromPosition = row[fromHeader!];
            const toPosition = row[toHeader!];
            const dateValue = row[dateHeader!];
            const moveKind = moveKindHeader ? row[moveKindHeader] : undefined;
            const carryChe = carryCheHeader ? row[carryCheHeader] : undefined;
            const category = categoryHeader ? row[categoryHeader] : undefined;
            const frghtKind = frghtKindHeader ? row[frghtKindHeader] : undefined;


            if (containerId && fromPosition && toPosition && dateValue) {
                const moveDate = dateValue instanceof Date ? dateValue : new Date(dateValue);
                const toPositionString = String(toPosition).trim().toUpperCase();

                moves.push({
                    id: `move-${Date.now()}-${index}`,
                    containerId: String(containerId),
                    fromPosition: String(fromPosition),
                    toPosition: toPositionString,
                    date: moveDate.toISOString(),
                    turno: getTurno(moveDate),
                    moveKind: moveKind ? String(moveKind) : undefined,
                    carryChe: carryChe ? String(carryChe) : undefined,
                    category: category ? String(category) : undefined,
                    frghtKind: frghtKind ? String(frghtKind) : undefined,
                });
            }
        });
        
        onDataUpload(moves.sort((a,b) => new Date(b.date!).getTime() - new Date(a.date!).getTime()));
        setUploadDate(new Date());

      } catch (error) {
        console.error("Falha ao processar arquivo de histórico:", error);
        const errorMessage = error instanceof Error ? error.message : "Um erro desconhecido ocorreu.";
        toast({
          variant: "destructive",
          title: "Erro ao Carregar Histórico",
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
            <CardTitle className="flex items-center gap-2">
                <History className="text-primary h-4 w-4" />
                Carregar Histórico
            </CardTitle>
            <CardDescription>Importe um arquivo .xlsx com o histórico de movimentações.</CardDescription>
        </CardHeader>
        <CardContent>
             <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".xlsx, .xls"
                style={{ display: 'none' }}
                disabled={loading}
            />
            <Button onClick={handleButtonClick} disabled={loading} className="w-full">
                {loading ? <Loader2 className="animate-spin" /> : 'Selecionar Arquivo de Histórico'}
            </Button>
            {uploadDate && (
                <p className="text-xs text-muted-foreground mt-2 text-center">
                    Última importação: {uploadDate.toLocaleTimeString('pt-BR')}
                </p>
            )}
             <p className="text-[10px] text-muted-foreground mt-1 text-left space-y-1 bg-muted p-1 rounded-md">
                <span className="font-bold text-foreground">Colunas Esperadas:</span> Container No., From, To, Completion Time, Move Kind, Carry CHE, Category, Frght Kind.
            </p>
        </CardContent>
    </Card>
  );
}
