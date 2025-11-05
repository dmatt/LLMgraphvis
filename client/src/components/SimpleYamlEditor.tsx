import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Save, FileCode } from "lucide-react";

interface SimpleYamlEditorProps {
  content: string;
  onChange: (value: string) => void;
  onSave: () => void;
  filename?: string;
  isModified?: boolean;
}

export default function SimpleYamlEditor({ 
  content, 
  onChange, 
  onSave, 
  filename,
  isModified = false 
}: SimpleYamlEditorProps) {
  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div className="flex items-center gap-2">
          <FileCode className="w-4 h-4 text-muted-foreground" />
          <CardTitle className="text-sm font-medium">
            Graph YAML {filename && `(${filename})`}
            {isModified && <span className="text-xs text-muted-foreground ml-2">• Modified</span>}
          </CardTitle>
        </div>
        <Button 
          size="sm" 
          variant="ghost" 
          onClick={onSave}
          data-testid="button-save-yaml"
        >
          <Save className="w-4 h-4 mr-1" />
          Save
        </Button>
      </CardHeader>
      <CardContent className="flex-1 p-4">
        <Textarea
          value={content}
          onChange={(e) => onChange(e.target.value)}
          placeholder="YAML graph data will appear here after extraction..."
          className="h-full min-h-[300px] resize-none font-mono text-sm"
          data-testid="textarea-yaml"
        />
      </CardContent>
    </Card>
  );
}