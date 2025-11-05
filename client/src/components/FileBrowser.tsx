import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { 
  FileText, 
  FileCode, 
  Plus, 
  Trash2,
  ChevronDown,
  ChevronRight 
} from "lucide-react";
import type { FileMetadata } from "@shared/schema";

interface FileBrowserProps {
  textFiles: FileMetadata[];
  graphFiles: FileMetadata[];
  selectedFile?: string;
  onSelectFile: (filename: string, type: 'text' | 'yaml') => void;
  onNewFile: (type: 'text' | 'yaml') => void;
  onDeleteFile: (filename: string, type: 'text' | 'yaml') => void;
}

export default function FileBrowser({
  textFiles,
  graphFiles,
  selectedFile,
  onSelectFile,
  onNewFile,
  onDeleteFile,
}: FileBrowserProps) {
  const [textExpanded, setTextExpanded] = useState(true);
  const [graphExpanded, setGraphExpanded] = useState(true);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <Card className="h-full flex flex-col border-0 lg:border">
      <div className="p-3 lg:p-4 border-b border-card-border">
        <h3 className="text-sm font-semibold text-foreground">Files</h3>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2">
          {/* Text Files Section */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <button
                onClick={() => setTextExpanded(!textExpanded)}
                className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                data-testid="button-toggle-text-files"
              >
                {textExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                Input Texts ({textFiles.length})
              </button>
              <Button
                size="icon"
                variant="ghost"
                className="w-6 h-6"
                onClick={() => onNewFile('text')}
                data-testid="button-new-text"
              >
                <Plus className="w-3 h-3" />
              </Button>
            </div>

            {textExpanded && (
              <div className="space-y-1">
                {textFiles.map((file) => (
                  <div
                    key={file.filename}
                    className={`group flex items-center justify-between px-2 py-1.5 rounded cursor-pointer hover-elevate ${
                      selectedFile === file.filename ? 'bg-accent' : ''
                    }`}
                    onClick={() => onSelectFile(file.filename, 'text')}
                    data-testid={`file-text-${file.filename}`}
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <FileText className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                      <span className="text-xs truncate">{file.filename}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-muted-foreground">{formatFileSize(file.size)}</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="w-5 h-5 opacity-0 group-hover:opacity-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteFile(file.filename, 'text');
                        }}
                        data-testid={`button-delete-text-${file.filename}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Graph Files Section */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <button
                onClick={() => setGraphExpanded(!graphExpanded)}
                className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                data-testid="button-toggle-graph-files"
              >
                {graphExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                Graph YAMLs ({graphFiles.length})
              </button>
              <Button
                size="icon"
                variant="ghost"
                className="w-6 h-6"
                onClick={() => onNewFile('yaml')}
                data-testid="button-new-yaml"
              >
                <Plus className="w-3 h-3" />
              </Button>
            </div>

            {graphExpanded && (
              <div className="space-y-1">
                {graphFiles.map((file) => (
                  <div
                    key={file.filename}
                    className={`group flex items-center justify-between px-2 py-1.5 rounded cursor-pointer hover-elevate ${
                      selectedFile === file.filename ? 'bg-accent' : ''
                    }`}
                    onClick={() => onSelectFile(file.filename, 'yaml')}
                    data-testid={`file-yaml-${file.filename}`}
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <FileCode className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                      <span className="text-xs truncate">{file.filename}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-muted-foreground">{formatFileSize(file.size)}</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="w-5 h-5 opacity-0 group-hover:opacity-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteFile(file.filename, 'yaml');
                        }}
                        data-testid={`button-delete-yaml-${file.filename}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </ScrollArea>
    </Card>
  );
}