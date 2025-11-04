import { Button } from "@/components/ui/button";
import { ZoomIn, ZoomOut, Maximize2 } from "lucide-react";
import { Card } from "@/components/ui/card";

interface GraphControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
}

export default function GraphControls({ onZoomIn, onZoomOut, onResetView }: GraphControlsProps) {
  return (
    <Card className="fixed bottom-8 right-8 p-2 backdrop-blur-md bg-card/90 border-card-border flex flex-col gap-1 z-20 shadow-lg">
      <Button
        data-testid="button-zoom-in"
        size="icon"
        variant="ghost"
        onClick={onZoomIn}
        className="w-8 h-8"
      >
        <ZoomIn className="w-4 h-4" />
      </Button>
      <Button
        data-testid="button-zoom-out"
        size="icon"
        variant="ghost"
        onClick={onZoomOut}
        className="w-8 h-8"
      >
        <ZoomOut className="w-4 h-4" />
      </Button>
      <div className="w-full h-px bg-border my-1" />
      <Button
        data-testid="button-reset-view"
        size="icon"
        variant="ghost"
        onClick={onResetView}
        className="w-8 h-8"
      >
        <Maximize2 className="w-4 h-4" />
      </Button>
    </Card>
  );
}
