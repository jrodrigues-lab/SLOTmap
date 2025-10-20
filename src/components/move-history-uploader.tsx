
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
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        const jsonData = XLSX.utils.sheet_to_json(worksheet, {
          defval: null,
          header: 0,
          raw: false, // Important for dates
        }) as any[];

        if (jsonData.length === 0) {
            throw new Error("A planilha de histórico está vazia.");
        }

        const moves: Move[] = [];
        
        const headers = Object.keys(jsonData[0] || {});
        
        // Simple header detection
        const containerHeader = headers.find(h => h.toLowerCase().includes('unit'));
        const fromHeader = headers.find(h => h.toLowerCase().includes('from'));
        const toHeader = headers.find(h => h.toLowerCase().includes('to'));
        const dateHeader = headers.find(h => h.toLowerCase().includes('time'));

        if (!containerHeader || !fromHeader || !toHeader || !dateHeader) {
            throw new Error("Colunas necessárias (Unit, From, To, Time) não encontradas.");
        }

        jsonData.forEach((row, index) => {
            const containerId = row[containerHeader];
            const fromPosition = row[fromHeader];
            const toPosition = row[toHeader];
            const dateValue = row[dateHeader];

            if (containerId && fromPosition && toPosition && dateValue) {
                moves.push({
                    id: `move-${Date.now()}-${index}`,
                    containerId: String(containerId),
                    fromPosition: String(fromPosition),
                    toPosition: String(toPosition),
                    date: dateValue,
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
                <span className="font-bold text-foreground">Colunas Esperadas:</span> Unit Nbr, From Pos, To Pos, Move Time.
            </p>
        </CardContent>
    </Card>
  );
}
