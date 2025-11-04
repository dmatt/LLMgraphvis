import { Button } from "@/components/ui/button";
import { Trash2, Download } from "lucide-react";
import { Network } from "lucide-react";

interface AppHeaderProps {
  onClear: () => void;
  onDownload: () => void;
  hasGraph: boolean;
}

export default function AppHeader({ onClear, onDownload, hasGraph }: AppHeaderProps) {
  return (
    <header className="h-16 border-b border-border bg-card flex items-center justify-between px-6">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-8 h-8 rounded-md bg-primary text-primary-foreground">
          <Network className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-foreground">Knowledge Graph</h1>
          <p className="text-xs text-muted-foreground">AI-Powered Visualization</p>
        </div>
      </div>
      
      {hasGraph && (
        <div className="flex items-center gap-2">
          <Button
            data-testid="button-download"
            variant="ghost"
            size="sm"
            onClick={onDownload}
          >
            <Download className="w-4 h-4 mr-2" />
            Download
          </Button>
          <Button
            data-testid="button-clear"
            variant="ghost"
            size="sm"
            onClick={onClear}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Clear
          </Button>
        </div>
      )}
    </header>
  );
}
