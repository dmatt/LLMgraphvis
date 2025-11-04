import { Network } from "lucide-react";

export default function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full" data-testid="empty-state">
      <div className="text-center max-w-md px-4">
        <div className="mb-4 inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted">
          <Network className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-2">
          Create Your First Knowledge Graph
        </h3>
        <p className="text-sm text-muted-foreground">
          Enter text in the input panel to extract entities and relationships using AI
        </p>
      </div>
    </div>
  );
}
