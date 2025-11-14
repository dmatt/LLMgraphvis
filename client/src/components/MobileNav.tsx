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

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-card-border p-2 lg:hidden z-20">
        <Tabs value={activeView} onValueChange={(v) => onViewChange(v as any)}>
          <TabsList className="grid w-full grid-cols-4 h-12">
            <TabsTrigger value="files" data-testid="tab-files">
              <Menu className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="text" data-testid="tab-text">
              <FileText className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="yaml" data-testid="tab-yaml">
              <FileCode className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="graph" data-testid="tab-graph">
              <Eye className="w-4 h-4" />
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
    </>
  );
}