import Editor from "@monaco-editor/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Save, FileText } from "lucide-react";

interface TextEditorProps {
  content: string;
  onChange: (value: string) => void;
  onSave: () => void;
  filename?: string;
  isModified?: boolean;
}

export default function TextEditor({ 
  content, 
  onChange, 
  onSave, 
  filename,
  isModified = false 
}: TextEditorProps) {
  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-muted-foreground" />
          <CardTitle className="text-sm font-medium">
            Input Text {filename && `(${filename})`}
            {isModified && <span className="text-xs text-muted-foreground ml-2">• Modified</span>}
          </CardTitle>
        </div>
        <Button 
          size="sm" 
          variant="ghost" 
          onClick={onSave}
          data-testid="button-save-text"
        >
          <Save className="w-4 h-4 mr-1" />
          Save
        </Button>
      </CardHeader>
      <CardContent className="flex-1 p-0 overflow-hidden">
        <Editor
          height="100%"
          defaultLanguage="markdown"
          value={content}
          onChange={(value) => onChange(value || "")}
          theme="vs-light"
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            lineNumbers: "on",
            wordWrap: "on",
            padding: { top: 16, bottom: 16 },
            scrollBeyondLastLine: false,
            automaticLayout: true,
          }}
        />
      </CardContent>
    </Card>
  );
}