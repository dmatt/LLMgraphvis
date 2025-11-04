import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Node } from "@shared/schema";

interface GraphTooltipProps {
  node?: Node | null;
  edge?: { source: string; target: string; label: string } | null;
  position: { x: number; y: number };
}

export default function GraphTooltip({ node, edge, position }: GraphTooltipProps) {
  if (!node && !edge) return null;

  return (
    <Card
      className="fixed pointer-events-none z-30 p-3 shadow-xl backdrop-blur-md bg-card/95 border-card-border max-w-xs"
      style={{
        left: `${position.x + 16}px`,
        top: `${position.y + 16}px`,
      }}
    >
      {node && (
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm font-semibold text-foreground">{node.label}</h4>
            <Badge variant="secondary" className="text-xs">
              {node.type}
            </Badge>
          </div>
          {node.properties && Object.keys(node.properties).length > 0 && (
            <div className="space-y-1">
              {Object.entries(node.properties).map(([key, value]) => (
                <div key={key} className="text-xs">
                  <span className="text-muted-foreground">{key}:</span>{' '}
                  <span className="text-foreground">{value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {edge && (
        <div className="space-y-1">
          <div className="text-xs text-muted-foreground">Relationship</div>
          <div className="text-sm font-medium text-foreground">{edge.label}</div>
        </div>
      )}
    </Card>
  );
}
