import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Menu, FileText, FileCode, Eye } from "lucide-react";
import FileBrowser from "./FileBrowser";
import type { FileMetadata } from "@shared/schema";

interface MobileNavProps {
  activeView: 'files' | 'text' | 'yaml' | 'graph';
  onViewChange: (view: 'files' | 'text' | 'yaml' | 'graph') => void;
  textFiles: FileMetadata[];
  graphFiles: FileMetadata[];
  selectedFile?: string;
  onSelectFile: (filename: string, type: 'text' | 'yaml') => void;
  onNewFile: (type: 'text' | 'yaml') => void;
  onDeleteFile: (filename: string, type: 'text' | 'yaml') => void;
}

export default function MobileNav({
  activeView,
  onViewChange,
  textFiles,
  graphFiles,
  selectedFile,
  onSelectFile,
  onNewFile,
  onDeleteFile,
}: MobileNavProps) {
  return (
    <>
      {/* Files Drawer */}
      <Sheet>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            data-testid="button-mobile-menu"
          >
            <Menu className="w-5 h-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-[280px] p-0">
          <FileBrowser
            textFiles={textFiles}
            graphFiles={graphFiles}
            selectedFile={selectedFile}
            onSelectFile={(filename, type) => {
              onSelectFile(filename, type);
              // Auto-switch to appropriate view
              if (type === 'text') {
                onViewChange('text');
              } else {
                onViewChange('yaml');
              }
            }}
            onNewFile={onNewFile}
            onDeleteFile={onDeleteFile}
          />
        </SheetContent>
      </Sheet>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-card-border p-2 lg:hidden z-20">
        <TabsList className="grid w-full grid-cols-4 h-12">
          <TabsTrigger
            value="files"
            onClick={() => onViewChange('files')}
            className={activeView === 'files' ? 'data-[state=active]:bg-accent' : ''}
            data-testid="tab-files"
          >
            <Menu className="w-4 h-4" />
          </TabsTrigger>
          <TabsTrigger
            value="text"
            onClick={() => onViewChange('text')}
            className={activeView === 'text' ? 'data-[state=active]:bg-accent' : ''}
            data-testid="tab-text"
          >
            <FileText className="w-4 h-4" />
          </TabsTrigger>
          <TabsTrigger
            value="yaml"
            onClick={() => onViewChange('yaml')}
            className={activeView === 'yaml' ? 'data-[state=active]:bg-accent' : ''}
            data-testid="tab-yaml"
          >
            <FileCode className="w-4 h-4" />
          </TabsTrigger>
          <TabsTrigger
            value="graph"
            onClick={() => onViewChange('graph')}
            className={activeView === 'graph' ? 'data-[state=active]:bg-accent' : ''}
            data-testid="tab-graph"
          >
            <Eye className="w-4 h-4" />
          </TabsTrigger>
        </TabsList>
      </div>
    </>
  );
}