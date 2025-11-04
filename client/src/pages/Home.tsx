import { useState, useRef, useCallback } from "react";
import AppHeader from "@/components/AppHeader";
import InputPanel from "@/components/InputPanel";
import GraphCanvas from "@/components/GraphCanvas";
import GraphControls from "@/components/GraphControls";
import GraphLegend from "@/components/GraphLegend";
import GraphTooltip from "@/components/GraphTooltip";
import EmptyState from "@/components/EmptyState";
import LoadingState from "@/components/LoadingState";
import type { Node, Edge } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

interface GraphData {
  nodes: Array<Node & { x?: number; y?: number; vx?: number; vy?: number }>;
  links: Array<{ source: string; target: string; label: string; strength?: number }>;
}

// TODO: Remove mock functionality - this is just for the design prototype
const mockExtractGraph = (text: string): Promise<GraphData> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const words = text.split(/\s+/);
      const entities = words.slice(0, Math.min(8, words.length));
      
      const nodes: Node[] = entities.map((word, idx) => ({
        id: `node-${idx}`,
        label: word.replace(/[.,!?;:]/g, ''),
        type: ['person', 'organization', 'location', 'concept', 'event', 'technology'][
          idx % 6
        ] as any,
      }));

      const links: Edge[] = [];
      for (let i = 0; i < nodes.length - 1; i++) {
        if (Math.random() > 0.3) {
          links.push({
            source: nodes[i].id,
            target: nodes[i + 1].id,
            label: ['founded', 'located in', 'created', 'related to', 'works with'][
              Math.floor(Math.random() * 5)
            ],
            strength: 0.5 + Math.random() * 0.5,
          });
        }
      }

      resolve({ nodes, links });
    }, 1500);
  });
};

export default function Home() {
  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hoveredNode, setHoveredNode] = useState<Node | null>(null);
  const [hoveredEdge, setHoveredEdge] = useState<any>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const graphRef = useRef<any>();
  const { toast } = useToast();

  const handleExtract = async (text: string) => {
    setIsLoading(true);
    try {
      // TODO: Replace with actual API call to backend
      const result = await mockExtractGraph(text);
      setGraphData(result);
      toast({
        title: "Graph extracted successfully",
        description: `Found ${result.nodes.length} entities and ${result.links.length} relationships`,
      });
    } catch (error) {
      toast({
        title: "Extraction failed",
        description: "Please try again with different text",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    setGraphData(null);
    setHoveredNode(null);
    setHoveredEdge(null);
  };

  const handleDownload = () => {
    if (!graphData) return;
    const dataStr = JSON.stringify(graphData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'knowledge-graph.json';
    link.click();
    URL.revokeObjectURL(url);
    
    toast({
      title: "Graph downloaded",
      description: "Saved as knowledge-graph.json",
    });
  };

  const handleZoomIn = () => {
    if (graphRef.current) {
      graphRef.current.zoom(1.5, 400);
    }
  };

  const handleZoomOut = () => {
    if (graphRef.current) {
      graphRef.current.zoom(0.75, 400);
    }
  };

  const handleResetView = () => {
    if (graphRef.current) {
      graphRef.current.zoomToFit(400, 50);
    }
  };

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
      
      <div className="flex-1 flex overflow-hidden" onMouseMove={handleMouseMove}>
        <div className="w-[420px] flex-shrink-0">
          <InputPanel onExtract={handleExtract} isLoading={isLoading} />
        </div>
        
        <div className="flex-1 relative">
          {isLoading ? (
            <LoadingState message="Analyzing text..." />
          ) : graphData ? (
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
      </div>
    </div>
  );
}
