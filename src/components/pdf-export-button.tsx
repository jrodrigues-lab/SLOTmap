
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

        // Find all scrollable areas within the element and temporarily remove height restrictions
        const scrollAreas = input.querySelectorAll('[data-radix-scroll-area-viewport]');
        const originalHeights: string[] = [];
        scrollAreas.forEach((area, index) => {
            const viewport = area as HTMLElement;
            originalHeights[index] = viewport.style.height;
            viewport.style.height = 'auto';
        });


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
            
            // Adjust image dimensions to fit within a margin
            const margin = 10;
            let imgWidth = pdfWidth - margin * 2;
            let imgHeight = imgWidth / ratio;

            if (imgHeight > pdfHeight - margin * 2) {
                imgHeight = pdfHeight - margin * 2;
                imgWidth = imgHeight * ratio;
            }

            const x = (pdfWidth - imgWidth) / 2;
            const y = margin; // Start from top margin

            pdf.addImage(imgData, 'PNG', x, y, imgWidth, imgHeight);

            // Add date and time footer
            const now = new Date();
            const dateTimeString = `Gerado em: ${now.toLocaleString('pt-BR')}`;
            pdf.setFontSize(8);
            pdf.setTextColor(150);
            // Position footer at the bottom left with a margin
            pdf.text(dateTimeString, margin, pdfHeight - 5);


            pdf.save(fileName);

        } catch (error) {
            console.error("Error generating PDF", error);
        } finally {
            // Restore original heights of scrollable areas
            scrollAreas.forEach((area, index) => {
                const viewport = area as HTMLElement;
                viewport.style.height = originalHeights[index];
            });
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
