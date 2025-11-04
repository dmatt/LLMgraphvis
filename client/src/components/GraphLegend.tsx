import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const entityTypes = [
  { type: 'person', label: 'Person', color: '#3b82f6' },
  { type: 'organization', label: 'Organization', color: '#8b5cf6' },
  { type: 'location', label: 'Location', color: '#10b981' },
  { type: 'concept', label: 'Concept', color: '#f59e0b' },
  { type: 'event', label: 'Event', color: '#f43f5e' },
  { type: 'technology', label: 'Technology', color: '#06b6d4' },
  { type: 'other', label: 'Other', color: '#6b7280' },
];

export default function GraphLegend() {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <Card className="fixed top-20 right-8 backdrop-blur-md bg-card/90 border-card-border z-20 shadow-lg overflow-hidden">
      <div className="p-3 flex items-center justify-between gap-2 border-b border-card-border">
        <h3 className="text-xs font-semibold text-foreground">Entity Types</h3>
        <Button
          data-testid="button-toggle-legend"
          size="icon"
          variant="ghost"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="w-6 h-6"
        >
          {isCollapsed ? (
            <ChevronDown className="w-3 h-3" />
          ) : (
            <ChevronUp className="w-3 h-3" />
          )}
        </Button>
      </div>
      {!isCollapsed && (
        <div className="p-3 grid grid-cols-2 gap-2" data-testid="legend-content">
          {entityTypes.map((entity) => (
            <div key={entity.type} className="flex items-center gap-2">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: entity.color }}
              />
              <span className="text-xs text-muted-foreground">{entity.label}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
