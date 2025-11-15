import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface WikipediaArticle {
  title: string;
  content: string;
}

interface UseRandomWikipediaArticleOptions {
  onSuccess?: (data: WikipediaArticle) => void;
}

export function useRandomWikipediaArticle(options?: UseRandomWikipediaArticleOptions) {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/wikipedia/random');
      if (!response.ok) throw new Error('Failed to fetch Wikipedia article');
      return response.json();
    },
    onSuccess: (data: WikipediaArticle) => {
      toast({ 
        title: "Wikipedia article loaded",
        description: `Loaded "${data.title}"` 
      });
      options?.onSuccess?.(data);
    },
    onError: () => {
      toast({ title: "Failed to fetch Wikipedia article", variant: "destructive" });
    },
  });
}