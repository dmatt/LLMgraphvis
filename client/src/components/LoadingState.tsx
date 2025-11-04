import { Loader2 } from "lucide-react";

interface LoadingStateProps {
  message?: string;
}

export default function LoadingState({ message = "Analyzing text..." }: LoadingStateProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full" data-testid="loading-state">
      <div className="text-center max-w-md px-4">
        <div className="mb-4 inline-flex items-center justify-center">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
        </div>
        <p className="text-sm font-medium text-foreground mb-1">{message}</p>
        <p className="text-xs text-muted-foreground">
          Extracting entities and relationships
        </p>
      </div>
    </div>
  );
}
