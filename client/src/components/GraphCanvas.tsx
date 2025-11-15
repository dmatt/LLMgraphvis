import { useRef, useEffect, useCallback, useState } from "react";
import ForceGraph2D from "react-force-graph-2d";
import type { Node, Edge } from "@shared/schema";

interface GraphData {
  nodes: Array<Node & { x?: number; y?: number; vx?: number; vy?: number }>;
  links: Array<{ source: string; target: string; label: string; strength?: number }>;
}

interface GraphCanvasProps {
  data: GraphData;
  onNodeClick?: (node: Node) => void;
  onNodeHover?: (node: Node | null) => void;
  onEdgeHover?: (edge: { source: string; target: string; label: string } | null) => void;
}

// Obsidian-style grey color palette
const nodeColors: Record<string, string> = {
  person: '#9ca3af',      // Light grey
  organization: '#94a3b8', // Blue-grey
  location: '#a8a29e',     // Warm grey
  concept: '#9ca3af',      // Light grey
  event: '#94a3b8',        // Blue-grey
  technology: '#a8a29e',   // Warm grey
  other: '#6b7280',        // Medium grey
};

export default function GraphCanvas({ data, onNodeClick, onNodeHover, onEdgeHover }: GraphCanvasProps) {
  const graphRef = useRef<any>();
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight,
        });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  useEffect(() => {
    if (graphRef.current && data) {
      // Make nodes cluster tighter
      graphRef.current.d3Force('charge').strength(-150);  // Less repulsion
      graphRef.current.d3Force('link').distance(50);      // Shorter links
      graphRef.current.d3Force('collision', 
        graphRef.current.d3Force('collision') || 
        (window as any).d3?.forceCollide?.(20)           // Smaller collision radius
      );
      
      // Ensure proper centering with strong force
      graphRef.current.d3Force('center')
        .x(dimensions.width / 2)
        .y(dimensions.height / 2)
        .strength(1.0);  // Stronger centering force
      
      // Reheat the simulation when data changes to reconnect any disconnected nodes
      // This ensures newly added nodes properly connect to the graph
      graphRef.current.d3ReheatSimulation();
      
      // Center and zoom to fit on first load
      if (!isInitialized && data.nodes.length > 0) {
        // Initial centering with delay to ensure graph is ready
        setTimeout(() => {
          if (graphRef.current) {
            // Zoom to fit all nodes
            graphRef.current.zoomToFit(400, 50);
            setIsInitialized(true);
          }
        }, 1000);
      }
    }
  }, [data, dimensions.width, dimensions.height, isInitialized]);

  const handleNodeClick = useCallback((node: any) => {
    if (onNodeClick) {
      onNodeClick(node as Node);
    }
  }, [onNodeClick]);

  const handleNodeHover = useCallback((node: any) => {
    if (onNodeHover) {
      onNodeHover(node as Node | null);
    }
  }, [onNodeHover]);

  const handleLinkHover = useCallback((link: any) => {
    if (onEdgeHover) {
      onEdgeHover(link);
    }
  }, [onEdgeHover]);

  return (
    <div 
      ref={containerRef} 
      className="w-full h-full touch-none"
      style={{ background: '#0d0d0d' }}
      data-testid="graph-canvas"
    >
      <ForceGraph2D
        ref={graphRef}
        graphData={data}
        width={dimensions.width}
        height={dimensions.height}
        backgroundColor="transparent"
        nodeId="id"
        linkSource="source"
        linkTarget="target"
        nodeColor={(node: any) => nodeColors[node.type] || nodeColors.other}
        nodeRelSize={6}
        nodeVal={(node: any) => {
          const connections = data.links.filter(
            (l) => l.source === node.id || l.target === node.id
          ).length;
          return Math.max(4, Math.min(12, 4 + connections * 1.5));
        }}
        nodeCanvasObject={(node: any, ctx, globalScale) => {
          // Skip rendering if node positions are not initialized
          if (!node.x || !node.y || !isFinite(node.x) || !isFinite(node.y)) {
            return;
          }
          
          const label = node.label;
          const fontSize = 11 / globalScale;
          
          // Calculate node size based on connections
          const connections = data.links.filter(
            (l) => l.source === node.id || l.target === node.id
          ).length;
          const nodeSize = Math.max(4, Math.min(12, 5 + connections * 1.2));
          
          const nodeColor = nodeColors[node.type] || nodeColors.other;
          
          // Draw simple circle node - no glow, no gradients
          ctx.beginPath();
          ctx.arc(node.x, node.y, nodeSize, 0, 2 * Math.PI);
          ctx.fillStyle = nodeColor;
          ctx.fill();
          
          // Subtle border for definition
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
          ctx.lineWidth = 1 / globalScale;
          ctx.stroke();
          
          // Draw label
          ctx.font = `${fontSize}px Inter, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          
          // Much larger max width - only truncate really long labels
          const maxWidth = 200 / globalScale;  // Increased from 80 to 200
          const textMetrics = ctx.measureText(label);
          let displayText = label;
          
          // Only truncate if it's really long
          if (textMetrics.width > maxWidth && label.length > 30) {
            let truncated = label;
            while (ctx.measureText(truncated + '...').width > maxWidth && truncated.length > 0) {
              truncated = truncated.slice(0, -1);
            }
            displayText = truncated + '...';
          }
          
          // Simple text label
          const textY = node.y + nodeSize + 6 / globalScale;
          ctx.fillStyle = '#9ca3af';
          ctx.fillText(displayText, node.x, textY);
        }}
        linkLabel="label"
        linkColor={() => 'rgba(156, 163, 175, 0.2)'}
        linkWidth={(link: any) => Math.max(0.5, (link.strength || 0.3))}
        linkDirectionalArrowLength={0}
        linkDirectionalArrowRelPos={0}
        linkCurvature={0.1}
        linkLineDash={[]}
        linkHoverPrecision={10}
        onNodeClick={handleNodeClick}
        onNodeHover={handleNodeHover}
        onLinkHover={handleLinkHover}
        cooldownTicks={100}
        enableNodeDrag={true}
        enableZoomInteraction={true}
        enablePanInteraction={true}
      />
    </div>
  );
}
