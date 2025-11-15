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

// Obsidian-inspired purple color palette
const nodeColors: Record<string, string> = {
  person: '#9333ea',      // Vibrant purple
  organization: '#7c3aed', // Deep purple
  location: '#a855f7',     // Light purple
  concept: '#8b5cf6',      // Medium purple
  event: '#a78bfa',        // Soft purple
  technology: '#6366f1',   // Purple-blue
  other: '#9ca3af',        // Gray-purple
};

// Glow colors for each node type
const glowColors: Record<string, string> = {
  person: '#c084fc',
  organization: '#a78bfa',
  location: '#d8b4fe',
  concept: '#c4b5fd',
  event: '#ddd6fe',
  technology: '#a5b4fc',
  other: '#cbd5e1',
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
      className="w-full h-full touch-none"
      style={{ background: 'linear-gradient(to bottom right, #0f0f0f, #1a1a2e, #0f0f0f)' }}
      data-testid="graph-canvas"
    >
      <ForceGraph2D
        ref={graphRef}
        graphData={data}
        width={dimensions.width}
        height={dimensions.height}
        backgroundColor="transparent"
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
          // Skip rendering if node positions are not initialized
          if (!node.x || !node.y || !isFinite(node.x) || !isFinite(node.y)) {
            return;
          }
          
          const label = node.label;
          const fontSize = 10 / globalScale;
          
          // Calculate node size based on connections
          const connections = data.links.filter(
            (l) => l.source === node.id || l.target === node.id
          ).length;
          const nodeSize = Math.max(5, Math.min(15, 6 + connections * 1.5));
          
          const nodeColor = nodeColors[node.type] || nodeColors.other;
          const glowColor = glowColors[node.type] || glowColors.other;
          
          // Save context for glow effects
          ctx.save();
          
          // Draw outer glow layers (multiple halos for soft effect)
          for (let i = 4; i > 0; i--) {
            ctx.beginPath();
            ctx.arc(node.x, node.y, nodeSize + i * 8, 0, 2 * Math.PI);
            const alpha = 0.08 / i;
            ctx.fillStyle = `${glowColor}${Math.floor(255 * alpha).toString(16).padStart(2, '0')}`;
            ctx.fill();
          }
          
          // Add shadow blur for additional glow
          ctx.shadowBlur = 25;
          ctx.shadowColor = glowColor;
          
          // Draw main node with gradient
          const gradient = ctx.createRadialGradient(
            node.x - nodeSize * 0.3,
            node.y - nodeSize * 0.3,
            0,
            node.x,
            node.y,
            nodeSize
          );
          gradient.addColorStop(0, `${nodeColor}ff`);
          gradient.addColorStop(1, nodeColor);
          
          ctx.beginPath();
          ctx.arc(node.x, node.y, nodeSize, 0, 2 * Math.PI);
          ctx.fillStyle = gradient;
          ctx.fill();
          
          // Inner highlight for depth
          ctx.beginPath();
          ctx.arc(node.x - nodeSize * 0.3, node.y - nodeSize * 0.3, nodeSize * 0.5, 0, 2 * Math.PI);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
          ctx.fill();
          
          // Reset shadow for text
          ctx.restore();
          
          // Draw label with subtle background
          ctx.font = `${fontSize}px Inter, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          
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
          
          // Text with subtle shadow for readability
          const textY = node.y + nodeSize + 8 / globalScale;
          ctx.shadowBlur = 3;
          ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
          ctx.fillStyle = '#e0e0e0';
          ctx.fillText(displayText, node.x, textY);
        }}
        linkLabel="label"
        linkColor={() => 'rgba(148, 163, 255, 0.25)'}
        linkWidth={(link: any) => Math.max(0.5, (link.strength || 0.3) * 1.5)}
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
