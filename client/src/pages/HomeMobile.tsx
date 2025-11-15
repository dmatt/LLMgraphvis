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
import { Sparkles, BookOpen } from "lucide-react";
import Home from "./Home";
import { useRandomWikipediaArticle } from "@/hooks/useRandomWikipediaArticle";
import NodeDetailsPopup from "@/components/NodeDetailsPopup";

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
  const [clickedNode, setClickedNode] = useState<Node | null>(null);
  const [clickPosition, setClickPosition] = useState({ x: 0, y: 0 });
  const [isStreaming, setIsStreaming] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);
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

  // Fetch random Wikipedia article
  const wikipediaMutation = useRandomWikipediaArticle({
    onSuccess: (data) => {
      setTextContent(data.content);
      setIsTextModified(true);
      // Set a new filename based on the article title
      const filename = `wikipedia-${data.title.toLowerCase().replace(/[^a-z0-9]/g, '-').substring(0, 50)}.txt`;
      setSelectedFile({ name: filename, type: 'text' });
    }
  });

  // Explore node via Wikipedia and merge into existing graph
  const exploreNodeMutation = useMutation({
    mutationFn: async ({ node, currentGraph }: { node: Node; currentGraph: Graph }) => {
      // First, search Wikipedia for the node's label using fetch for GET
      const searchResponse = await fetch(`/api/wikipedia/search?term=${encodeURIComponent(node.label)}`);
      if (!searchResponse.ok) throw new Error('Failed to search Wikipedia');
      const article = await searchResponse.json();
      
      // Then extract and merge the new graph using apiRequest for POST
      const mergeResponse = await apiRequest('POST', '/api/extract-merge', { 
        text: article.content,
        existingGraph: currentGraph 
      });
      
      return mergeResponse.json();
    },
    onSuccess: (mergedGraph: Graph) => {
      // Update the graph with the merged data
      const yamlStr = yaml.dump(mergedGraph, { indent: 2 });
      setYamlContent(yamlStr);
      setIsYamlModified(true);
      updateVisualization(mergedGraph);
      
      // Auto-save if there's a selected file
      if (selectedFile?.type === 'yaml') {
        saveGraphMutation.mutate({ filename: selectedFile.name, graph: mergedGraph });
      }
      
      toast({ 
        title: "Node explored!",
        description: `Added ${mergedGraph.nodes.length - (graphData?.nodes.length || 0)} new nodes` 
      });
      
      // Close the popup after successful exploration
      setClickedNode(null);
    },
    onError: (error: any) => {
      toast({ 
        title: "Exploration failed", 
        description: error.message || "Could not fetch Wikipedia article",
        variant: "destructive" 
      });
    }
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
    
    // Start the extraction with simulated streaming effect
    startExtraction();
  };

  const startExtraction = () => {
    console.log('Starting extraction...');
    
    setIsStreaming(true);
    
    // Immediately switch to YAML tab to show streaming
    setActiveView('yaml');
    
    // Show initial loading message
    setYamlContent("# Extracting knowledge graph...\n# Please wait while AI processes your text...\n");
    
    const graphFilename = selectedFile?.name.replace(/\.(txt|md)$/, '.yaml') || 
                          `graph-${Date.now()}.yaml`;
    
    // Simulate progressive loading with timeout messages  
    const timeoutId1 = setTimeout(() => {
      setYamlContent(prev => prev + "\n# Analyzing entities...");
    }, 1000);
    
    const timeoutId2 = setTimeout(() => {
      setYamlContent(prev => prev + "\n# Identifying relationships...");
    }, 2000);
    
    // Use the regular extraction endpoint
    fetch('/api/extract', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: textContent, filename: graphFilename }),
      credentials: 'include'
    })
    .then(response => {
      if (!response.ok) {
        throw new Error('Extraction failed');
      }
      return response.json();
    })
    .then((graph: Graph) => {
      // Clear timeouts
      clearTimeout(timeoutId1);
      clearTimeout(timeoutId2);
      
      // Update with the final YAML
      const yamlStr = yaml.dump(graph, { indent: 2 });
      setYamlContent(yamlStr);
      setIsYamlModified(false); // Mark as saved since backend already saved it
      updateVisualization(graph);
      
      // Set the selected file to the newly created graph
      if (graphFilename) {
        setSelectedFile({ name: graphFilename, type: 'yaml' });
      }
      
      // Invalidate queries to refresh file lists
      queryClient.invalidateQueries({ queryKey: ['/api/graphs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/texts'] });
      
      setIsStreaming(false);
      setActiveView('graph'); // Auto-switch to graph view on mobile
      
      toast({
        title: "Graph extracted!",
        description: `${graph.nodes.length} entities, ${graph.edges.length} relationships`
      });
    })
    .catch(error => {
      clearTimeout(timeoutId1);
      clearTimeout(timeoutId2);
      
      console.error('Extraction error:', error);
      setIsStreaming(false);
      
      toast({
        title: "Extraction failed",
        description: error.message || "Please try again with different text",
        variant: "destructive"
      });
    });
  };
  
  const startStreamingExtraction = () => {
    // Close any existing stream
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    setIsStreaming(true);
    
    // Immediately switch to YAML tab to show streaming
    setActiveView('yaml');
    
    // Clear current YAML content
    setYamlContent("# Extracting knowledge graph...\n# Please wait while AI processes your text...\n");

    const graphFilename = selectedFile?.name.replace(/\.(txt|md)$/, '.yaml') || 
                          `graph-${Date.now()}.yaml`;

    // Create request body
    const requestBody = JSON.stringify({
      text: textContent,
      filename: graphFilename
    });

    // Use fetch with POST to send body, then read stream
    fetch('/api/extract-stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: requestBody,
      credentials: 'include'
    })
    .then(response => {
      if (!response.ok) {
        throw new Error('Failed to start streaming');
      }
      
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      
      if (!reader) {
        throw new Error('No reader available');
      }

      let buffer = '';

      const processChunk = async () => {
        try {
          const { done, value } = await reader.read();
          
          if (done) {
            setIsStreaming(false);
            return;
          }

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          let currentEvent = '';
          for (const line of lines) {
            if (line.startsWith('event:')) {
              currentEvent = line.slice(6).trim();
              continue;
            }
            
            if (line.startsWith('data:')) {
              const dataStr = line.slice(5).trim();
              if (!dataStr) continue;
              
              try {
                const data = JSON.parse(dataStr);
                
                // Handle different event types based on the current event
                if (currentEvent === 'delta') {
                  // Update YAML content progressively
                  if (data?.yaml) {
                    setYamlContent(data.yaml);
                    setIsYamlModified(true);
                    
                    // Try to update visualization with preview
                    if (data.preview) {
                      updateVisualization({
                        nodes: data.preview.nodes || [],
                        edges: data.preview.edges || [],
                        metadata: {
                          created_at: new Date().toISOString(),
                          updated_at: new Date().toISOString(),
                          title: 'Extracting...',
                          description: 'Live preview'
                        }
                      });
                    }
                  }
                } else if (currentEvent === 'complete') {
                  // Final graph received
                  if (data?.yaml) {
                    setYamlContent(data.yaml);
                    setIsYamlModified(true);
                  }
                  
                  if (data?.graph) {
                    updateVisualization(data.graph);
                    queryClient.invalidateQueries({ queryKey: ['/api/graphs'] });
                    queryClient.invalidateQueries({ queryKey: ['/api/texts'] });
                    
                    toast({
                      title: "Graph extracted!",
                      description: `${data.graph.nodes.length} entities, ${data.graph.edges.length} relationships`
                    });
                  }
                } else if (currentEvent === 'error') {
                  toast({
                    title: "Extraction failed",
                    description: data || "An error occurred during extraction",
                    variant: "destructive"
                  });
                  setIsStreaming(false);
                  return;
                } else if (currentEvent === 'saved') {
                  console.log('Graph saved:', data);
                }
              } catch (parseError) {
                console.error('Failed to parse SSE data:', parseError);
              }
            }
          }

          // Continue reading
          await processChunk();
        } catch (error) {
          console.error('Stream reading error:', error);
          setIsStreaming(false);
        }
      };

      processChunk();
    })
    .catch(error => {
      console.error('Streaming extraction error:', error);
      toast({
        title: "Failed to start extraction",
        description: error.message || "Please try again",
        variant: "destructive"
      });
      setIsStreaming(false);
    });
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

  const handleNodeClick = useCallback((node: Node, event?: MouseEvent) => {
    setClickedNode(node);
    // Use event coordinates if available, otherwise use current mouse position
    if (event) {
      setClickPosition({ x: event.clientX, y: event.clientY });
    } else {
      setClickPosition(mousePos);
    }
  }, [mousePos]);

  const handleExploreNode = useCallback((node: Node) => {
    // Build the current graph structure from graphData
    const currentGraph: Graph = {
      nodes: graphData?.nodes || [],
      edges: graphData?.links.map(l => ({
        source: l.source,
        target: l.target,
        label: l.label
      })) || [],
      metadata: {
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        title: "Expanded Graph",
        description: `Graph expanded from ${node.label}`
      }
    };
    
    exploreNodeMutation.mutate({ node, currentGraph });
  }, [graphData, exploreNodeMutation]);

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
          {/* Files View */}
          {activeView === 'files' && (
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
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => wikipediaMutation.mutate()}
                    disabled={wikipediaMutation.isPending}
                    data-testid="button-mobile-wikipedia"
                  >
                    {wikipediaMutation.isPending ? (
                      <>Loading...</>
                    ) : (
                      <>
                        <BookOpen className="w-3 h-3 mr-1" />
                        Wiki
                      </>
                    )}
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleExtractFromText}
                    disabled={!textContent.trim() || isStreaming}
                    data-testid="button-mobile-extract"
                  >
                    {isStreaming ? (
                      <>Extracting...</>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3 mr-1" />
                        Extract
                      </>
                    )}
                  </Button>
                </div>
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
                    onNodeClick={handleNodeClick}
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
                  {/* Node details popup with Wiki button */}
                  {clickedNode && (
                    <NodeDetailsPopup
                      node={clickedNode}
                      edges={graphData.links.map(l => ({
                        source: l.source,
                        target: l.target,
                        label: l.label
                      }))}
                      nodes={graphData.nodes}
                      onClose={() => setClickedNode(null)}
                      onExplore={handleExploreNode}
                      position={clickPosition}
                    />
                  )}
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