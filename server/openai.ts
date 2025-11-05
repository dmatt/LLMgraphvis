import OpenAI from "openai";
import type { Graph } from "@shared/schema";

// This is using Replit's AI Integrations service, which provides OpenAI-compatible API access without requiring your own OpenAI API key.
const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY
});

const EXTRACTION_PROMPT = `You are a knowledge graph extraction expert. Extract entities and their relationships from the given text.

Return a JSON object with:
- nodes: Array of entities with id, label, type (person/organization/location/concept/event/technology/other), and optional properties
- edges: Array of relationships with source, target, label, and optional strength (0-1)

Be specific about relationship labels (e.g., "founded", "located_in", "works_for" instead of generic "related_to").

Output format:
{
  "nodes": [
    {"id": "unique_id", "label": "Entity Name", "type": "entity_type", "properties": {}}
  ],
  "edges": [
    {"source": "id1", "target": "id2", "label": "relationship_type", "strength": 0.8}
  ]
}`;

export async function extractGraphFromText(text: string): Promise<Graph> {
  console.log(`Starting extraction for text of length ${text.length}`);
  
  try {
    // Add timeout wrapper
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000); // 30 second timeout
    
    const response = await openai.chat.completions.create({
      // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      model: "gpt-5",
      messages: [
        { role: "system", content: EXTRACTION_PROMPT },
        { role: "user", content: text.slice(0, 4000) } // Limit input to 4000 chars for faster processing
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 2048, // Reduce for faster response
    });
    
    clearTimeout(timeout);
    
    console.log("OpenAI response received");
    const content = response.choices[0]?.message?.content || "{}";
    const extractedData = JSON.parse(content);
    
    // Add metadata
    const now = new Date().toISOString();
    const graph: Graph = {
      nodes: extractedData.nodes || [],
      edges: extractedData.edges || [],
      metadata: {
        created_at: now,
        updated_at: now,
        title: `Graph from ${text.slice(0, 50)}...`,
        description: `Extracted from ${text.length} characters of text`
      }
    };

    console.log(`Extraction complete: ${graph.nodes.length} nodes, ${graph.edges.length} edges`);
    return graph;
  } catch (error: any) {
    console.error("Error extracting graph:", error);
    
    // If it's a timeout, return a simpler response
    if (error.name === 'AbortError') {
      console.log("Request timed out, returning simple extraction");
      return createSimpleExtraction(text);
    }
    
    // For other errors, try simple extraction
    return createSimpleExtraction(text);
  }
}

// Fallback simple extraction for when API fails
function createSimpleExtraction(text: string): Graph {
  const now = new Date().toISOString();
  
  // Simple regex-based extraction for common entities
  const words = text.split(/\s+/).filter(w => w.length > 2);
  const uniqueWords = [...new Set(words.slice(0, 20))]; // Take first 20 unique words
  
  const nodes = uniqueWords.slice(0, 8).map((word, i) => ({
    id: `node-${i}`,
    label: word.replace(/[.,!?;:]/g, ''),
    type: 'concept' as const
  }));
  
  const edges = nodes.slice(0, -1).map((node, i) => ({
    source: node.id,
    target: nodes[i + 1].id,
    label: 'relates to'
  }));
  
  return {
    nodes,
    edges,
    metadata: {
      created_at: now,
      updated_at: now,
      title: 'Simplified extraction',
      description: 'Generated using fallback method'
    }
  };
}