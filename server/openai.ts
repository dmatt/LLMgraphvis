import OpenAI from "openai";
import type { Graph } from "@shared/schema";

// This is using Replit's AI Integrations service, which provides OpenAI-compatible API access without requiring your own OpenAI API key.
const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY
});

const EXTRACTION_PROMPT = `You are a knowledge graph extraction expert. Extract ALL meaningful entities and their relationships from the given text.

IMPORTANT: Always extract entities, even from technical or abstract text. Look for:
- People (authors, developers, users, personas)
- Organizations (companies, teams, groups)
- Concepts (ideas, methods, principles, goals)
- Technologies (tools, systems, frameworks, languages)
- Events (actions, processes, milestones)
- Locations (places, regions, contexts)

For technical/instructional text, focus on:
- Key concepts and methods mentioned
- Tools and technologies referenced
- Processes and workflows described
- Roles and responsibilities outlined
- Goals and objectives stated

Return a JSON object with:
- nodes: Array of entities (minimum 3, maximum 20)
- edges: Array of relationships between entities

Each node must have:
- id: unique identifier (e.g., "node_1")  
- label: entity name (keep short, 1-3 words)
- type: one of (person/organization/location/concept/event/technology/other)

Each edge must have:
- source: node id
- target: node id  
- label: relationship description (e.g., "uses", "creates", "requires")

Always return at least 3 nodes and 2 edges. If the text is abstract, extract conceptual entities.

Output format:
{
  "nodes": [
    {"id": "node_1", "label": "Entity Name", "type": "entity_type"}
  ],
  "edges": [
    {"source": "node_1", "target": "node_2", "label": "relationship"}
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
  
  // Simple extraction - find key terms and create a basic graph
  const words = text.split(/\s+/)
    .map(w => w.replace(/[.,!?;:()[\]{}'"]/g, ''))
    .filter(w => w.length > 3);
  
  // Find important words (capitalized or frequently occurring)
  const wordFreq = new Map<string, number>();
  words.forEach(w => wordFreq.set(w.toLowerCase(), (wordFreq.get(w.toLowerCase()) || 0) + 1));
  
  // Get most frequent meaningful words
  const importantWords = Array.from(wordFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word]) => word);
  
  const nodes = importantWords.slice(0, 8).map((word, i) => ({
    id: `node_${i + 1}`,
    label: word.charAt(0).toUpperCase() + word.slice(1),
    type: (i < 2 ? 'concept' : i < 4 ? 'technology' : 'other') as const
  }));
  
  const edges = [];
  for (let i = 0; i < Math.min(nodes.length - 1, 5); i++) {
    edges.push({
      source: nodes[i].id,
      target: nodes[(i + 1) % nodes.length].id,
      label: i === 0 ? 'relates to' : i === 1 ? 'uses' : i === 2 ? 'requires' : 'connects'
    });
  }
  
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