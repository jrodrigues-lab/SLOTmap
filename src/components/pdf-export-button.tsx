
"use client";

import { useState } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Button } from './ui/button';
import { FileDown, Loader2 } from 'lucide-react';

interface PdfExportButtonProps {
    elementRef: () => (HTMLElement | null | undefined);
    fileName: string;
}

export default function PdfExportButton({ elementRef, fileName }: PdfExportButtonProps) {
    const [loading, setLoading] = useState(false);

    const handleExport = async () => {
        const input = elementRef();
        if (!input) {
            console.error("Element to export not found!");
            return;
        }

        setLoading(true);

        try {
            const canvas = await html2canvas(input, {
                scale: 2, // Aumenta a resolução para melhor qualidade
                useCORS: true,
                backgroundColor: window.getComputedStyle(document.body).backgroundColor, // Usa o fundo da página
            });

            const imgData = canvas.toDataURL('image/png');
            
            // A4 page size: 210mm x 297mm
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4',
            });
            
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();
            const canvasWidth = canvas.width;
            const canvasHeight = canvas.height;
            const ratio = canvasWidth / canvasHeight;
            
            let imgWidth = pdfWidth;
            let imgHeight = pdfWidth / ratio;

            // Se a imagem for muito alta, ajusta pela altura
            if (imgHeight > pdfHeight) {
                imgHeight = pdfHeight;
                imgWidth = pdfHeight * ratio;
            }

            const x = (pdfWidth - imgWidth) / 2;
            const y = (pdfHeight - imgHeight) / 2;

            pdf.addImage(imgData, 'PNG', x, y, imgWidth, imgHeight);
            pdf.save(fileName);

        } catch (error) {
            console.error("Error generating PDF", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Button onClick={handleExport} disabled={loading} size="sm" variant="outline">
            {loading ? (
                <Loader2 className="animate-spin" />
            ) : (
                <FileDown className="mr-2 h-4 w-4" />
            )}
            Gerar PDF
        </Button>
    );
}
