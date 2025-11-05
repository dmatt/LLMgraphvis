import { useState, useRef, useCallback, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import AppHeader from "@/components/AppHeader";
import FileBrowser from "@/components/FileBrowser";
import SimpleTextEditor from "@/components/SimpleTextEditor";
import SimpleYamlEditor from "@/components/SimpleYamlEditor";
import GraphCanvas from "@/components/GraphCanvas";
import GraphControls from "@/components/GraphControls";
import GraphLegend from "@/components/GraphLegend";
import GraphTooltip from "@/components/GraphTooltip";
import EmptyState from "@/components/EmptyState";
import LoadingState from "@/components/LoadingState";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { useToast } from "@/hooks/use-toast";
import type { Node, Graph, FileMetadata } from "@shared/schema";
import * as yaml from "js-yaml";
import { Sparkles, Eye, Code } from "lucide-react";

interface GraphData {
  nodes: Array<Node & { x?: number; y?: number; vx?: number; vy?: number }>;
  links: Array<{ source: string; target: string; label: string; strength?: number }>;
}

export default function Home() {
  const [selectedFile, setSelectedFile] = useState<{ name: string; type: 'text' | 'yaml' } | null>(null);
  const [textContent, setTextContent] = useState("");
  const [yamlContent, setYamlContent] = useState("");
  const [isTextModified, setIsTextModified] = useState(false);
  const [isYamlModified, setIsYamlModified] = useState(false);
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [hoveredNode, setHoveredNode] = useState<Node | null>(null);
  const [hoveredEdge, setHoveredEdge] = useState<any>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [activeTab, setActiveTab] = useState<"edit" | "view">("edit");
  const graphRef = useRef<any>();
  const { toast } = useToast();

  // Fetch text files
  const { data: textFiles = [] } = useQuery<FileMetadata[]>({
    queryKey: ['/api/texts'],
  });

  // Fetch graph files
  const { data: graphFiles = [] } = useQuery<FileMetadata[]>({
    queryKey: ['/api/graphs'],
  });

  // Load text file
  const loadTextMutation = useMutation({
    mutationFn: async (filename: string) => {
      const response = await fetch(`/api/texts/${filename}`);
      if (!response.ok) throw new Error('Failed to load text file');
      return response.json();
    },
    onSuccess: (data) => {
      setTextContent(data.content);
      setIsTextModified(false);
    },
    onError: () => {
      toast({ title: "Failed to load text file", variant: "destructive" });
    },
  });

  // Load graph file
  const loadGraphMutation = useMutation({
    mutationFn: async (filename: string) => {
      const response = await fetch(`/api/graphs/${filename}`);
      if (!response.ok) throw new Error('Failed to load graph file');
      return response.json();
    },
    onSuccess: (graph: Graph) => {
      const yamlStr = yaml.dump(graph, { indent: 2 });
      setYamlContent(yamlStr);
      setIsYamlModified(false);
      updateVisualization(graph);
    },
    onError: () => {
      toast({ title: "Failed to load graph file", variant: "destructive" });
    },
  });

  // Save text file
  const saveTextMutation = useMutation({
    mutationFn: async ({ filename, content }: { filename: string; content: string }) => {
      const res = await apiRequest('POST', `/api/texts/${filename}`, { content });
      return res.json();
    },
    onSuccess: () => {
      setIsTextModified(false);
      queryClient.invalidateQueries({ queryKey: ['/api/texts'] });
      toast({ title: "Text file saved" });
    },
    onError: () => {
      toast({ title: "Failed to save text file", variant: "destructive" });
    },
  });

  // Save graph file
  const saveGraphMutation = useMutation({
    mutationFn: async ({ filename, graph }: { filename: string; graph: Graph }) => {
      const res = await apiRequest('POST', `/api/graphs/${filename}`, graph);
      return res.json();
    },
    onSuccess: () => {
      setIsYamlModified(false);
      queryClient.invalidateQueries({ queryKey: ['/api/graphs'] });
      toast({ title: "Graph file saved" });
    },
    onError: () => {
      toast({ title: "Failed to save graph file", variant: "destructive" });
    },
  });

  // Extract graph from text
  const extractMutation = useMutation({
    mutationFn: async ({ text, filename }: { text: string; filename?: string }) => {
      const res = await apiRequest('POST', '/api/extract', { text, filename });
      return res.json();
    },
    onSuccess: (graph: Graph) => {
      const yamlStr = yaml.dump(graph, { indent: 2 });
      setYamlContent(yamlStr);
      setIsYamlModified(true);
      updateVisualization(graph);
      queryClient.invalidateQueries({ queryKey: ['/api/graphs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/texts'] });
      toast({ 
        title: "Graph extracted successfully",
        description: `Found ${graph.nodes.length} entities and ${graph.edges.length} relationships` 
      });
    },
    onError: () => {
      toast({ title: "Failed to extract graph", variant: "destructive" });
    },
  });

  // Delete file
  const deleteMutation = useMutation({
    mutationFn: async ({ filename, type }: { filename: string; type: 'text' | 'yaml' }) => {
      const endpoint = type === 'text' ? `/api/texts/${filename}` : `/api/graphs/${filename}`;
      const res = await apiRequest('DELETE', endpoint);
      return res.json();
    },
    onSuccess: (_, variables) => {
      if (selectedFile?.name === variables.filename) {
        setSelectedFile(null);
        setTextContent("");
        setYamlContent("");
        setGraphData(null);
      }
      queryClient.invalidateQueries({ queryKey: variables.type === 'text' ? ['/api/texts'] : ['/api/graphs'] });
      toast({ title: `${variables.type === 'text' ? 'Text' : 'Graph'} file deleted` });
    },
    onError: () => {
      toast({ title: "Failed to delete file", variant: "destructive" });
    },
  });

  const updateVisualization = (graph: Graph) => {
    setGraphData({
      nodes: graph.nodes,
      links: graph.edges.map(edge => ({
        source: edge.source,
        target: edge.target,
        label: edge.label,
        strength: edge.strength,
      })),
    });
  };

  const handleSelectFile = (filename: string, type: 'text' | 'yaml') => {
    setSelectedFile({ name: filename, type });
    if (type === 'text') {
      loadTextMutation.mutate(filename);
    } else {
      loadGraphMutation.mutate(filename);
    }
  };

  const handleNewFile = (type: 'text' | 'yaml') => {
    const timestamp = Date.now();
    const filename = type === 'text' ? `new-text-${timestamp}.txt` : `new-graph-${timestamp}.yaml`;
    
    if (type === 'text') {
      setTextContent("# New Document\n\nEnter your text here...");
      setSelectedFile({ name: filename, type: 'text' });
      setIsTextModified(true);
    } else {
      const emptyGraph: Graph = {
        nodes: [],
        edges: [],
        metadata: {
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          title: "New Graph",
        },
      };
      const yamlStr = yaml.dump(emptyGraph, { indent: 2 });
      setYamlContent(yamlStr);
      setSelectedFile({ name: filename, type: 'yaml' });
      setIsYamlModified(true);
    }
  };

  const handleSaveText = () => {
    if (selectedFile && selectedFile.type === 'text') {
      saveTextMutation.mutate({ filename: selectedFile.name, content: textContent });
    }
  };

  const handleSaveYaml = () => {
    if (selectedFile && selectedFile.type === 'yaml') {
      try {
        const graph = yaml.load(yamlContent) as Graph;
        saveGraphMutation.mutate({ filename: selectedFile.name, graph });
      } catch (error) {
        toast({ title: "Invalid YAML format", variant: "destructive" });
      }
    }
  };

  const handleExtractFromText = () => {
    if (!textContent.trim()) {
      toast({ title: "Please enter some text first", variant: "destructive" });
      return;
    }
    
    const graphFilename = selectedFile?.name.replace(/\.(txt|md)$/, '.yaml') || 
                          `graph-${Date.now()}.yaml`;
    extractMutation.mutate({ text: textContent, filename: graphFilename });
  };

  const handleYamlChange = (value: string) => {
    setYamlContent(value);
    setIsYamlModified(true);
    
    // Try to parse and update visualization
    try {
      const graph = yaml.load(value) as Graph;
      updateVisualization(graph);
    } catch {
      // Invalid YAML, don't update visualization
    }
  };

  const handleClear = () => {
    setGraphData(null);
    setTextContent("");
    setYamlContent("");
    setSelectedFile(null);
    setIsTextModified(false);
    setIsYamlModified(false);
  };

  const handleDownload = () => {
    if (!yamlContent) return;
    const blob = new Blob([yamlContent], { type: 'text/yaml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = selectedFile?.name || 'knowledge-graph.yaml';
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: "Graph downloaded" });
  };

  const handleZoomIn = () => graphRef.current?.zoom(1.5, 400);
  const handleZoomOut = () => graphRef.current?.zoom(0.75, 400);
  const handleResetView = () => graphRef.current?.zoomToFit(400, 50);

  const handleNodeHover = useCallback((node: Node | null) => {
    setHoveredNode(node);
  }, []);

  const handleEdgeHover = useCallback((edge: any) => {
    setHoveredEdge(edge);
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    setMousePos({ x: e.clientX, y: e.clientY });
  }, []);

  return (
    <div className="h-screen flex flex-col">
      <AppHeader
        onClear={handleClear}
        onDownload={handleDownload}
        hasGraph={!!graphData}
      />
      
      <div className="flex-1 flex overflow-hidden">
        <ResizablePanelGroup direction="horizontal">
          {/* File Browser */}
          <ResizablePanel defaultSize={15} minSize={10} maxSize={25}>
            <FileBrowser
              textFiles={textFiles}
              graphFiles={graphFiles}
              selectedFile={selectedFile?.name}
              onSelectFile={handleSelectFile}
              onNewFile={handleNewFile}
              onDeleteFile={(filename, type) => deleteMutation.mutate({ filename, type })}
            />
          </ResizablePanel>

          <ResizableHandle />

          {/* Editor Panel */}
          <ResizablePanel defaultSize={35} minSize={25} maxSize={50}>
            <div className="h-full flex flex-col">
              <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "edit" | "view")}>
                <div className="border-b border-border px-4 py-2 flex items-center justify-between">
                  <TabsList className="h-8">
                    <TabsTrigger value="edit" className="text-xs">
                      <Code className="w-3 h-3 mr-1" />
                      Edit
                    </TabsTrigger>
                    <TabsTrigger value="view" className="text-xs">
                      <Eye className="w-3 h-3 mr-1" />
                      View
                    </TabsTrigger>
                  </TabsList>
                  {activeTab === "edit" && (
                    <Button
                      size="sm"
                      onClick={handleExtractFromText}
                      disabled={!textContent.trim() || extractMutation.isPending}
                      data-testid="button-extract-graph"
                    >
                      {extractMutation.isPending ? (
                        <>Extracting...</>
                      ) : (
                        <>
                          <Sparkles className="w-3 h-3 mr-1" />
                          Extract Graph
                        </>
                      )}
                    </Button>
                  )}
                </div>
                
                <TabsContent value="edit" className="flex-1 mt-0 h-full">
                  <ResizablePanelGroup direction="vertical">
                    <ResizablePanel defaultSize={50}>
                      <SimpleTextEditor
                        content={textContent}
                        onChange={(v) => {
                          setTextContent(v);
                          setIsTextModified(true);
                        }}
                        onSave={handleSaveText}
                        filename={selectedFile?.type === 'text' ? selectedFile.name : undefined}
                        isModified={isTextModified}
                      />
                    </ResizablePanel>
                    <ResizableHandle />
                    <ResizablePanel defaultSize={50}>
                      <SimpleYamlEditor
                        content={yamlContent}
                        onChange={handleYamlChange}
                        onSave={handleSaveYaml}
                        filename={selectedFile?.type === 'yaml' ? selectedFile.name : undefined}
                        isModified={isYamlModified}
                      />
                    </ResizablePanel>
                  </ResizablePanelGroup>
                </TabsContent>

                <TabsContent value="view" className="flex-1 mt-0 h-full overflow-auto p-4">
                  <div className="prose prose-sm max-w-none">
                    {textContent ? (
                      <div dangerouslySetInnerHTML={{ 
                        __html: textContent.replace(/\n/g, '<br>') 
                      }} />
                    ) : (
                      <p className="text-muted-foreground">No text content to display</p>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </ResizablePanel>

          <ResizableHandle />

          {/* Graph Visualization */}
          <ResizablePanel defaultSize={50} minSize={30}>
            <div className="h-full relative" onMouseMove={handleMouseMove}>
              {extractMutation.isPending ? (
                <LoadingState message="Extracting knowledge graph..." />
              ) : graphData && graphData.nodes.length > 0 ? (
                <>
                  <GraphCanvas
                    data={graphData}
                    onNodeHover={handleNodeHover}
                    onEdgeHover={handleEdgeHover}
                  />
                  <GraphControls
                    onZoomIn={handleZoomIn}
                    onZoomOut={handleZoomOut}
                    onResetView={handleResetView}
                  />
                  <GraphLegend />
                  <GraphTooltip
                    node={hoveredNode}
                    edge={hoveredEdge}
                    position={mousePos}
                  />
                </>
              ) : (
                <EmptyState />
              )}
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}