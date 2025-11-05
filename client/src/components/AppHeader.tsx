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
    <header className="h-14 lg:h-16 border-b border-border bg-card flex items-center justify-between px-3 lg:px-6">
      <div className="flex items-center gap-2 lg:gap-3 pl-10 lg:pl-0">
        <div className="flex items-center justify-center w-7 h-7 lg:w-8 lg:h-8 rounded-md bg-primary text-primary-foreground">
          <Network className="w-4 h-4 lg:w-5 lg:h-5" />
        </div>
        <div>
          <h1 className="text-base lg:text-lg font-semibold text-foreground">Knowledge Graph</h1>
          <p className="hidden lg:block text-xs text-muted-foreground">AI-Powered Visualization</p>
        </div>
      </div>
      
      {hasGraph && (
        <div className="flex items-center gap-1 lg:gap-2">
          <Button
            data-testid="button-download"
            variant="ghost"
            size="icon"
            className="lg:w-auto lg:h-auto lg:px-3 lg:py-1.5"
            onClick={onDownload}
          >
            <Download className="w-4 h-4" />
            <span className="hidden lg:inline ml-2">Download</span>
          </Button>
          <Button
            data-testid="button-clear"
            variant="ghost"
            size="icon"
            className="lg:w-auto lg:h-auto lg:px-3 lg:py-1.5"
            onClick={onClear}
          >
            <Trash2 className="w-4 h-4" />
            <span className="hidden lg:inline ml-2">Clear</span>
          </Button>
        </div>
      )}
    </header>
  );
}
