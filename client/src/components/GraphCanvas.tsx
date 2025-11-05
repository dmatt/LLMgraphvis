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

const nodeColors: Record<string, string> = {
  person: '#3b82f6',
  organization: '#8b5cf6',
  location: '#10b981',
  concept: '#f59e0b',
  event: '#f43f5e',
  technology: '#06b6d4',
  other: '#6b7280',
};

export default function GraphCanvas({ data, onNodeClick, onNodeHover, onEdgeHover }: GraphCanvasProps) {
  const graphRef = useRef<any>();
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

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
    if (graphRef.current) {
      graphRef.current.d3Force('charge').strength(-300);
      graphRef.current.d3Force('link').distance(80);
      graphRef.current.d3Force('collision', 
        graphRef.current.d3Force('collision') || 
        (window as any).d3?.forceCollide?.(30)
      );
    }
  }, [data]);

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
      className="w-full h-full bg-gradient-to-br from-background via-background to-muted/20 touch-none"
      data-testid="graph-canvas"
    >
      <ForceGraph2D
        ref={graphRef}
        graphData={data}
        width={dimensions.width}
        height={dimensions.height}
        nodeLabel="label"
        nodeColor={(node: any) => nodeColors[node.type] || nodeColors.other}
        nodeRelSize={6}
        nodeVal={(node: any) => {
          const connections = data.links.filter(
            (l) => l.source === node.id || l.target === node.id
          ).length;
          return Math.max(4, Math.min(12, 4 + connections * 1.5));
        }}
        nodeCanvasObject={(node: any, ctx, globalScale) => {
          const label = node.label;
          const fontSize = 12 / globalScale;
          const nodeSize = Math.max(4, Math.min(12, 4 + (node.val || 4) * 0.3));
          
          ctx.beginPath();
          ctx.arc(node.x, node.y, nodeSize, 0, 2 * Math.PI);
          ctx.fillStyle = nodeColors[node.type] || nodeColors.other;
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2 / globalScale;
          ctx.stroke();
          
          ctx.font = `${fontSize}px Inter, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillStyle = 'hsl(var(--foreground))';
          
          const maxWidth = 80 / globalScale;
          const textMetrics = ctx.measureText(label);
          let displayText = label;
          
          if (textMetrics.width > maxWidth) {
            let truncated = label;
            while (ctx.measureText(truncated + '...').width > maxWidth && truncated.length > 0) {
              truncated = truncated.slice(0, -1);
            }
            displayText = truncated + '...';
          }
          
          const padding = 4 / globalScale;
          const textWidth = ctx.measureText(displayText).width;
          const bgHeight = fontSize + padding * 2;
          const bgY = node.y + nodeSize + 4 / globalScale;
          
          ctx.fillStyle = 'hsl(var(--background))';
          ctx.fillRect(
            node.x - textWidth / 2 - padding,
            bgY,
            textWidth + padding * 2,
            bgHeight
          );
          
          ctx.fillStyle = 'hsl(var(--foreground))';
          ctx.fillText(displayText, node.x, bgY + padding);
        }}
        linkLabel="label"
        linkColor={() => 'hsl(var(--border))'}
        linkWidth={(link: any) => (link.strength || 0.5) * 2}
        linkDirectionalArrowLength={6}
        linkDirectionalArrowRelPos={1}
        linkCurvature={0.2}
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
