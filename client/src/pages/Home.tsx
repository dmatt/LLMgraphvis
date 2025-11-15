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
import NodeDetailsPopup from "@/components/NodeDetailsPopup";
import EmptyState from "@/components/EmptyState";
import LoadingState from "@/components/LoadingState";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { useToast } from "@/hooks/use-toast";
import type { Node, Graph, FileMetadata } from "@shared/schema";
import * as yaml from "js-yaml";
import { Sparkles, Eye, Code, BookOpen } from "lucide-react";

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
  const [clickedNode, setClickedNode] = useState<Node | null>(null);
  const [clickPosition, setClickPosition] = useState({ x: 0, y: 0 });
  const [activeTab, setActiveTab] = useState<"edit" | "view">("edit");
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

  // Fetch random Wikipedia article
  const wikipediaMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/wikipedia/random');
      if (!response.ok) throw new Error('Failed to fetch Wikipedia article');
      return response.json();
    },
    onSuccess: (data: { title: string; content: string }) => {
      setTextContent(data.content);
      setIsTextModified(true);
      // Set a new filename based on the article title
      const filename = `wikipedia-${data.title.toLowerCase().replace(/[^a-z0-9]/g, '-').substring(0, 50)}.txt`;
      setSelectedFile({ name: filename, type: 'text' });
      toast({ 
        title: "Wikipedia article loaded",
        description: `Loaded "${data.title}"` 
      });
    },
    onError: () => {
      toast({ title: "Failed to fetch Wikipedia article", variant: "destructive" });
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
      
      // Invalidate cache to refresh file lists
      queryClient.invalidateQueries({ queryKey: ['/api/graphs'] });
      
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
    
    // Start the extraction with simulated streaming effect
    startExtraction();
  };

  const startExtraction = () => {
    console.log('Starting extraction...');
    console.log('Text length:', textContent.length);
    
    setIsStreaming(true);
    
    // Switch to view tab to show progress
    setActiveTab("view");
    
    // Show initial loading message
    setYamlContent("# Extracting knowledge graph...\n# Please wait while AI processes your text...\n");
    
    // Simulate progressive loading with timeout messages
    const timeoutId1 = setTimeout(() => {
      if (isStreaming) {
        setYamlContent(prev => prev + "\n# Analyzing entities...");
      }
    }, 1000);
    
    const timeoutId2 = setTimeout(() => {
      if (isStreaming) {
        setYamlContent(prev => prev + "\n# Identifying relationships...");
      }
    }, 2000);
    
    // Use the regular extraction endpoint - server will generate smart filename
    fetch('/api/extract', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: textContent }),
      credentials: 'include'
    })
    .then(response => {
      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);
      
      if (!response.ok) {
        return response.json().then(err => {
          throw new Error(err.error || 'Extraction failed');
        });
      }
      return response.json();
    })
    .then((response: any) => {
      console.log('Received response:', response);
      
      // Extract filename from response
      const smartFilename = response.filename;
      
      // Remove filename from graph data
      const graph: Graph = {
        nodes: response.nodes,
        edges: response.edges,
        metadata: response.metadata
      };
      
      console.log('Smart filename:', smartFilename);
      console.log('Nodes count:', graph.nodes?.length);
      console.log('Edges count:', graph.edges?.length);
      
      // Clear timeouts
      clearTimeout(timeoutId1);
      clearTimeout(timeoutId2);
      
      // Update with the final YAML
      const yamlStr = yaml.dump(graph, { indent: 2 });
      console.log('Generated YAML length:', yamlStr.length);
      
      setYamlContent(yamlStr);
      setIsYamlModified(false); // Mark as saved since backend already saved it
      updateVisualization(graph);
      
      // Set the selected file to the smart filename from server
      if (smartFilename) {
        console.log('Setting selected file:', smartFilename);
        setSelectedFile({ name: smartFilename, type: 'yaml' });
      }
      
      // Invalidate queries to refresh file lists
      queryClient.invalidateQueries({ queryKey: ['/api/graphs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/texts'] });
      
      setIsStreaming(false);
      
      toast({
        title: "Graph extracted!",
        description: `${graph.nodes.length} entities, ${graph.edges.length} relationships`
      });
    })
    .catch(error => {
      clearTimeout(timeoutId1);
      clearTimeout(timeoutId2);
      
      console.error('Extraction error:', error);
      console.error('Error stack:', error.stack);
      setIsStreaming(false);
      
      // Try to show more detailed error
      const errorMsg = error.message || "Please try again with different text";
      
      setYamlContent(`# Extraction failed\n# Error: ${errorMsg}`);
      
      toast({
        title: "Extraction failed",
        description: errorMsg,
        variant: "destructive"
      });
    });
  };
  
  const startStreamingExtraction = () => {
    console.log('Starting streaming extraction...');
    
    // Close any existing stream
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    setIsStreaming(true);
    
    // Switch to view tab to show streaming YAML
    setActiveTab("view");
    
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
    console.log('Sending extraction request...');
    fetch('/api/extract-stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: requestBody,
      credentials: 'include'
    })
    .then(response => {
      console.log('Response received:', response.status);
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
                <div className="border-b border-border px-2 sm:px-4 py-2">
                  <div className="flex items-center justify-between">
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
                      <div className="flex items-center gap-1 sm:gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => wikipediaMutation.mutate()}
                          disabled={wikipediaMutation.isPending}
                          data-testid="button-random-wikipedia"
                          className="text-xs sm:text-sm"
                        >
                          {wikipediaMutation.isPending ? (
                            <>Loading...</>
                          ) : (
                            <>
                              <BookOpen className="w-3 h-3 sm:mr-1" />
                              <span className="hidden sm:inline">Random Article</span>
                              <span className="sm:hidden">Wiki</span>
                            </>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          onClick={handleExtractFromText}
                          disabled={!textContent.trim() || isStreaming}
                          data-testid="button-extract-graph"
                          className="text-xs sm:text-sm"
                        >
                          {isStreaming ? (
                            <>Extracting...</>
                          ) : (
                            <>
                              <Sparkles className="w-3 h-3 sm:mr-1" />
                              <span className="hidden sm:inline">Extract Graph</span>
                              <span className="sm:hidden">Extract</span>
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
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
                    onNodeClick={handleNodeClick}
                    onNodeHover={handleNodeHover}
                    onEdgeHover={handleEdgeHover}
                  />
                  <GraphControls
                    onZoomIn={handleZoomIn}
                    onZoomOut={handleZoomOut}
                    onResetView={handleResetView}
                  />
                  <GraphLegend />
                  {/* Show node details popup when a node is clicked */}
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
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}