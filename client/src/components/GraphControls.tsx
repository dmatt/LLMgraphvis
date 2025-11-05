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
    <Card className="p-1.5 lg:p-2 backdrop-blur-md bg-card/90 border-card-border flex flex-col gap-1 shadow-lg">
      <Button
        data-testid="button-zoom-in"
        size="icon"
        variant="ghost"
        onClick={onZoomIn}
        className="w-10 h-10 lg:w-8 lg:h-8"
      >
        <ZoomIn className="w-5 h-5 lg:w-4 lg:h-4" />
      </Button>
      <Button
        data-testid="button-zoom-out"
        size="icon"
        variant="ghost"
        onClick={onZoomOut}
        className="w-10 h-10 lg:w-8 lg:h-8"
      >
        <ZoomOut className="w-5 h-5 lg:w-4 lg:h-4" />
      </Button>
      <div className="w-full h-px bg-border my-1" />
      <Button
        data-testid="button-reset-view"
        size="icon"
        variant="ghost"
        onClick={onResetView}
        className="w-10 h-10 lg:w-8 lg:h-8"
      >
        <Maximize2 className="w-5 h-5 lg:w-4 lg:h-4" />
      </Button>
    </Card>
  );
}
