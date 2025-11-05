import { useState, useRef, useCallback, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import AppHeader from "@/components/AppHeader";
import MobileNav from "@/components/MobileNav";
import SimpleTextEditor from "@/components/SimpleTextEditor";
import SimpleYamlEditor from "@/components/SimpleYamlEditor";
import GraphCanvas from "@/components/GraphCanvas";
import GraphControls from "@/components/GraphControls";
import GraphLegend from "@/components/GraphLegend";
import GraphTooltip from "@/components/GraphTooltip";
import EmptyState from "@/components/EmptyState";
import LoadingState from "@/components/LoadingState";
import FileBrowser from "@/components/FileBrowser";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile, useIsTablet } from "@/hooks/useMediaQuery";
import type { Node, Graph, FileMetadata } from "@shared/schema";
import * as yaml from "js-yaml";
import { Sparkles } from "lucide-react";
import Home from "./Home";

interface GraphData {
  nodes: Array<Node & { x?: number; y?: number; vx?: number; vy?: number }>;
  links: Array<{ source: string; target: string; label: string; strength?: number }>;
}

export default function HomeMobile() {
  // All hooks must be called before any conditional returns
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  const [activeView, setActiveView] = useState<'files' | 'text' | 'yaml' | 'graph'>('text');
  const [selectedFile, setSelectedFile] = useState<{ name: string; type: 'text' | 'yaml' } | null>(null);
  const [textContent, setTextContent] = useState("");
  const [yamlContent, setYamlContent] = useState("");
  const [isTextModified, setIsTextModified] = useState(false);
  const [isYamlModified, setIsYamlModified] = useState(false);
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [hoveredNode, setHoveredNode] = useState<Node | null>(null);
  const [hoveredEdge, setHoveredEdge] = useState<any>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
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
      // Add client-side timeout
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 40000); // 40 second timeout
      
      try {
        const res = await fetch('/api/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, filename }),
          signal: controller.signal,
          credentials: 'include'
        });
        
        clearTimeout(timeout);
        
        if (!res.ok) {
          const error = await res.json();
          throw new Error(error.error || 'Extraction failed');
        }
        
        return res.json();
      } catch (error: any) {
        clearTimeout(timeout);
        if (error.name === 'AbortError') {
          throw new Error('Request timed out. Try with shorter text.');
        }
        throw error;
      }
    },
    onSuccess: (graph: Graph) => {
      const yamlStr = yaml.dump(graph, { indent: 2 });
      setYamlContent(yamlStr);
      setIsYamlModified(true);
      updateVisualization(graph);
      queryClient.invalidateQueries({ queryKey: ['/api/graphs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/texts'] });
      setActiveView('graph'); // Auto-switch to graph view on mobile
      toast({ 
        title: "Graph extracted!",
        description: `${graph.nodes.length} entities, ${graph.edges.length} relationships` 
      });
    },
    onError: (error: any) => {
      toast({ 
        title: "Extraction failed", 
        description: error.message || "Try with shorter or simpler text",
        variant: "destructive" 
      });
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
      toast({ title: `File deleted` });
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
      setActiveView('text');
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
      setActiveView('yaml');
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

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    setMousePos({ x: e.clientX, y: e.clientY });
  }, []);

  // After all hooks, check if we should render desktop version
  if (!isTablet) {
    return <Home />;
  }

  return (
    <div className="h-screen flex flex-col bg-background">
      <AppHeader
        onClear={handleClear}
        onDownload={handleDownload}
        hasGraph={!!graphData}
      />
      
      <div className="flex-1 overflow-hidden pb-14" onMouseMove={handleMouseMove}>
        {/* Mobile Navigation in Header */}
        {isMobile && (
          <div className="absolute top-3 left-3 z-30">
            <MobileNav
              activeView={activeView}
              onViewChange={setActiveView}
              textFiles={textFiles}
              graphFiles={graphFiles}
              selectedFile={selectedFile?.name}
              onSelectFile={handleSelectFile}
              onNewFile={handleNewFile}
              onDeleteFile={(filename, type) => deleteMutation.mutate({ filename, type })}
            />
          </div>
        )}

        {/* Content Views */}
        <div className="h-full relative">
          {/* Files View (Tablet Only) */}
          {!isMobile && activeView === 'files' && (
            <div className="h-full p-4">
              <FileBrowser
                textFiles={textFiles}
                graphFiles={graphFiles}
                selectedFile={selectedFile?.name}
                onSelectFile={handleSelectFile}
                onNewFile={handleNewFile}
                onDeleteFile={(filename, type) => deleteMutation.mutate({ filename, type })}
              />
            </div>
          )}

          {/* Text Editor View */}
          {activeView === 'text' && (
            <div className="h-full flex flex-col">
              <div className="p-3 border-b border-border flex justify-between items-center">
                <span className="text-sm font-medium">Text Editor</span>
                <Button
                  size="sm"
                  onClick={handleExtractFromText}
                  disabled={!textContent.trim() || extractMutation.isPending}
                  data-testid="button-mobile-extract"
                >
                  {extractMutation.isPending ? (
                    <>Extracting...</>
                  ) : (
                    <>
                      <Sparkles className="w-3 h-3 mr-1" />
                      Extract
                    </>
                  )}
                </Button>
              </div>
              <div className="flex-1">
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
              </div>
            </div>
          )}

          {/* YAML Editor View */}
          {activeView === 'yaml' && (
            <div className="h-full">
              <SimpleYamlEditor
                content={yamlContent}
                onChange={handleYamlChange}
                onSave={handleSaveYaml}
                filename={selectedFile?.type === 'yaml' ? selectedFile.name : undefined}
                isModified={isYamlModified}
              />
            </div>
          )}

          {/* Graph View */}
          {activeView === 'graph' && (
            <div className="h-full relative">
              {extractMutation.isPending ? (
                <LoadingState message="Extracting knowledge graph..." />
              ) : graphData && graphData.nodes.length > 0 ? (
                <>
                  <GraphCanvas
                    data={graphData}
                    onNodeHover={setHoveredNode}
                    onEdgeHover={setHoveredEdge}
                  />
                  <div className="fixed bottom-20 right-4 z-20">
                    <GraphControls
                      onZoomIn={() => graphRef.current?.zoom(1.5, 400)}
                      onZoomOut={() => graphRef.current?.zoom(0.75, 400)}
                      onResetView={() => graphRef.current?.zoomToFit(400, 50)}
                    />
                  </div>
                  {!isMobile && <GraphLegend />}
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
          )}
        </div>
      </div>
    </div>
  );
}