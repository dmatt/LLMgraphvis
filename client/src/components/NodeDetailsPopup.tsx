import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { X, GitFork, ArrowRight, ArrowLeft, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Node } from "@shared/schema";

interface Edge {
  source: string;
  target: string;
  label: string;
}

interface NodeDetailsPopupProps {
  node: Node;
  edges: Edge[];
  nodes: Node[];
  onClose: () => void;
  onExplore?: (node: Node) => void;
  position: { x: number; y: number };
}

export default function NodeDetailsPopup({ 
  node, 
  edges, 
  nodes,
  onClose,
  onExplore,
  position 
}: NodeDetailsPopupProps) {
  // Find all edges connected to this node
  const outgoingEdges = edges.filter(e => e.source === node.id);
  const incomingEdges = edges.filter(e => e.target === node.id);
  
  // Get node labels for relationships
  const getNodeLabel = (nodeId: string) => {
    const foundNode = nodes.find(n => n.id === nodeId);
    return foundNode?.label || nodeId;
  };
  
  // Position the popup near the click but ensure it stays on screen
  const popupStyle: React.CSSProperties = {
    position: 'fixed',
    top: Math.min(position.y, window.innerHeight - 400),
    left: Math.min(position.x, window.innerWidth - 320),
    zIndex: 50,
    maxWidth: '300px',
  };
  
  return (
    <div style={popupStyle} data-testid="node-details-popup">
      <Card className="shadow-lg border-border bg-background/95 backdrop-blur">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">{node.label}</CardTitle>
            <div className="flex items-center gap-1">
              {onExplore && (
                <Button 
                  size="icon" 
                  variant="ghost" 
                  className="h-6 w-6"
                  onClick={() => onExplore(node)}
                  data-testid="button-explore-wiki"
                  title="Explore on Wikipedia"
                >
                  <BookOpen className="h-4 w-4" />
                </Button>
              )}
              <Button 
                size="icon" 
                variant="ghost" 
                className="h-6 w-6"
                onClick={onClose}
                data-testid="button-close-popup"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <Badge variant="outline" className="w-fit mt-1">
            {node.type}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Outgoing relationships */}
          {outgoingEdges.length > 0 && (
            <div>
              <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground mb-2">
                <ArrowRight className="h-3 w-3" />
                Relationships from this node
              </div>
              <div className="space-y-1">
                {outgoingEdges.map((edge, idx) => (
                  <div 
                    key={idx} 
                    className="text-sm flex items-center gap-2 p-1.5 rounded bg-muted/50"
                  >
                    <span className="text-muted-foreground">{edge.label}</span>
                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                    <span className="font-medium">{getNodeLabel(edge.target)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Incoming relationships */}
          {incomingEdges.length > 0 && (
            <div>
              <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground mb-2">
                <ArrowLeft className="h-3 w-3" />
                Relationships to this node
              </div>
              <div className="space-y-1">
                {incomingEdges.map((edge, idx) => (
                  <div 
                    key={idx} 
                    className="text-sm flex items-center gap-2 p-1.5 rounded bg-muted/50"
                  >
                    <span className="font-medium">{getNodeLabel(edge.source)}</span>
                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                    <span className="text-muted-foreground">{edge.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* No relationships */}
          {outgoingEdges.length === 0 && incomingEdges.length === 0 && (
            <div className="text-sm text-muted-foreground italic">
              No relationships found for this node
            </div>
          )}
          
          {/* Total connections */}
          <div className="pt-2 border-t text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <GitFork className="h-3 w-3" />
              {outgoingEdges.length + incomingEdges.length} total connection{outgoingEdges.length + incomingEdges.length !== 1 ? 's' : ''}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}