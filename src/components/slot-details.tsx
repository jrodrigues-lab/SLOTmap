import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import type { Slot } from "@/types";
import { Package, MapPin, Building, Blocks, ChevronsUpDown, Snowflake, Box, Ship } from "lucide-react";

interface SlotDetailsProps {
  slot: Slot;
}

export default function SlotDetails({ slot }: SlotDetailsProps) {
  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-3">
          <Package className="text-primary" />
          Detalhes da Posição: {slot.label}
        </CardTitle>
        <CardDescription>
          Informações detalhadas sobre a posição selecionada.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="flex items-center gap-4 p-2 rounded-md bg-muted/50">
          <Building className="text-muted-foreground" size={20} />
          <div className="flex-grow">
            <p className="font-semibold text-foreground">{slot.block}</p>
            <p className="text-xs text-muted-foreground">Bloco</p>
          </div>
        </div>
        <div className="flex items-center gap-4 p-2 rounded-md bg-muted/50">
          <Blocks className="text-muted-foreground" size={20} />
          <div className="flex-grow">
            <p className="font-semibold text-foreground">{slot.module}</p>
            <p className="text-xs text-muted-foreground">Módulo</p>
          </div>
        </div>
        <div className="flex items-center gap-4 p-2 rounded-md bg-muted/50">
          <MapPin className="text-muted-foreground" size={20} />
          <div className="flex-grow">
            <p className="font-semibold text-foreground">{slot.street}</p>
            <p className="text-xs text-muted-foreground">Rua</p>
          </div>
        </div>
        <div className="flex items-center gap-4 p-2 rounded-md bg-muted/50">
          <ChevronsUpDown className="text-muted-foreground" size={20} />
          <div className="flex-grow">
            <p className="font-semibold text-foreground">{slot.height}</p>
            <p className="text-xs text-muted-foreground">Altura</p>
          </div>
        </div>
        
        {!slot.available && (
          <div className="flex items-center gap-4 p-2 rounded-md bg-muted/50">
            {slot.cargoType === 'reefer' ? 
              <Snowflake className="text-muted-foreground" size={20} /> : 
              <Box className="text-muted-foreground" size={20} />
            }
            <div className="flex-grow">
              <p className="font-semibold text-foreground">
                {slot.cargoType === 'reefer' ? "Reefer (Refrigerado)" : "Carga Seca"}
              </p>
              <p className="text-xs text-muted-foreground">Tipo de Carga</p>
            </div>
          </div>
        )}

        {!slot.available && slot.shipName && (
          <div className="flex items-center gap-4 p-2 rounded-md bg-muted/50">
            <Ship className="text-muted-foreground" size={20} />
            <div className="flex-grow">
              <p className="font-semibold text-foreground">{slot.shipName}</p>
              <p className="text-xs text-muted-foreground">Navio</p>
            </div>
          </div>
        )}

        <div className="mt-4 p-3 rounded-lg border text-center">
            <p className="font-semibold text-lg text-primary">Container</p>
            {slot.available ? (
                <p className="text-muted-foreground italic mt-1">Posição Vazia</p>
            ) : (
                <p className="font-mono text-xl font-bold text-foreground mt-1">{slot.containerId || 'N/A'}</p>
            )}
        </div>
      </CardContent>
    </Card>
  );
}
