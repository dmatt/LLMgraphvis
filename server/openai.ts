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
  try {
    const response = await openai.chat.completions.create({
      // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      model: "gpt-5",
      messages: [
        { role: "system", content: EXTRACTION_PROMPT },
        { role: "user", content: text }
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 8192,
    });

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

    return graph;
  } catch (error) {
    console.error("Error extracting graph:", error);
    throw new Error("Failed to extract knowledge graph from text");
  }
}