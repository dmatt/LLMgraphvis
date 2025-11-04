import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Loader2, Sparkles, ChevronDown, ChevronUp } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface InputPanelProps {
  onExtract: (text: string) => void;
  isLoading: boolean;
}

const exampleTexts = [
  {
    title: "Tech Company",
    text: "Apple Inc. was founded by Steve Jobs, Steve Wozniak, and Ronald Wayne in Cupertino, California. The company revolutionized personal computing with the Macintosh and later transformed mobile technology with the iPhone.",
  },
  {
    title: "Scientific Discovery",
    text: "Marie Curie conducted pioneering research on radioactivity at the University of Paris. She discovered polonium and radium, becoming the first woman to win a Nobel Prize.",
  },
  {
    title: "Historical Event",
    text: "The Apollo 11 mission, led by NASA, landed astronauts Neil Armstrong and Buzz Aldrin on the Moon in 1969. Armstrong became the first person to walk on the lunar surface.",
  },
];

export default function InputPanel({ onExtract, isLoading }: InputPanelProps) {
  const [text, setText] = useState("");
  const [examplesOpen, setExamplesOpen] = useState(false);

  const handleSubmit = () => {
    if (text.trim()) {
      onExtract(text);
    }
  };

  const loadExample = (exampleText: string) => {
    setText(exampleText);
    setExamplesOpen(false);
  };

  return (
    <div className="h-full flex flex-col bg-card border-r border-card-border p-6 gap-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-1">Extract Knowledge Graph</h2>
        <p className="text-xs text-muted-foreground">
          Paste or type unstructured text to extract entities and relationships
        </p>
      </div>

      <div className="flex-1 flex flex-col gap-4">
        <Textarea
          data-testid="input-text"
          placeholder="Enter text to analyze... For example: 'Tesla Inc. was founded by Elon Musk in Palo Alto, California. The company develops electric vehicles and renewable energy solutions.'"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="flex-1 min-h-[200px] resize-none text-sm"
          disabled={isLoading}
        />

        <Button
          data-testid="button-extract"
          onClick={handleSubmit}
          disabled={!text.trim() || isLoading}
          className="w-full"
          size="default"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Extracting...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Extract Graph
            </>
          )}
        </Button>

        <Collapsible open={examplesOpen} onOpenChange={setExamplesOpen}>
          <CollapsibleTrigger asChild>
            <Button
              data-testid="button-toggle-examples"
              variant="ghost"
              size="sm"
              className="w-full justify-between"
            >
              <span className="text-xs font-medium">Example Texts</span>
              {examplesOpen ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-2 mt-2">
            {exampleTexts.map((example, index) => (
              <Card
                key={index}
                className="p-3 cursor-pointer hover-elevate active-elevate-2 transition-all"
                onClick={() => loadExample(example.text)}
                data-testid={`card-example-${index}`}
              >
                <h4 className="text-xs font-semibold text-foreground mb-1">
                  {example.title}
                </h4>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {example.text}
                </p>
              </Card>
            ))}
          </CollapsibleContent>
        </Collapsible>
      </div>
    </div>
  );
}
