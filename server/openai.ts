import OpenAI from "openai";
import type { Graph } from "@shared/schema";
import * as yaml from "js-yaml";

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
- filename: A short, memorable filename (2-4 words, lowercase, hyphenated) that captures the MAIN TOPIC or KEY CONCEPTS from the text. NEVER use generic names like "empty-document", "knowledge-graph", or "document". The filename MUST reflect the actual content (e.g., "quantum-computing", "climate-change", "machine-learning")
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
  "filename": "topic-keywords",
  "nodes": [
    {"id": "node_1", "label": "Entity Name", "type": "entity_type"}
  ],
  "edges": [
    {"source": "node_1", "target": "node_2", "label": "relationship"}
  ]
}`;

const STREAMING_PROMPT = `You are a knowledge graph extraction expert. Extract entities and relationships from text.

Output ONLY valid JSON with this exact structure:
{"nodes":[{"id":"node_1","label":"Name","type":"type"}],"edges":[{"source":"node_1","target":"node_2","label":"relationship"}]}

Types: person, organization, location, concept, event, technology, other
Extract 3-20 nodes and relevant edges. Be concise.`;

// SSE Message types for streaming
export interface SSEMessage {
  type: 'delta' | 'complete' | 'error' | 'progress';
  data?: any;
  message?: string;
}

// Streaming extraction function with proper SSE events
export async function* extractGraphFromTextStream(
  text: string,
  signal?: AbortSignal
): AsyncGenerator<SSEMessage, void, unknown> {
  console.log(`Starting streaming extraction for text of length ${text.length}`);
  
  try {
    // Stream without structured output format (incompatible with streaming in some cases)
    const stream = await openai.chat.completions.create({
      // the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
      model: "gpt-5",
      messages: [
        { role: "system", content: STREAMING_PROMPT },
        { role: "user", content: `Extract knowledge graph from: ${text.slice(0, 4000)}` }
      ],
      max_completion_tokens: 2048,
      stream: true // Enable streaming
    });
    
    let accumulatedContent = "";
    let lastValidPartial: any = null;
    
    // Yield initial progress
    yield { type: 'progress', message: 'Starting extraction...' };
    
    for await (const chunk of stream) {
      // Check if aborted
      if (signal?.aborted) {
        console.log('Stream aborted by signal');
        yield { type: 'error', message: 'Request aborted' };
        return;
      }
      
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) {
        accumulatedContent += content;
        
        // Try to parse partial JSON and create a preview
        const preview = tryParsePartialGraph(accumulatedContent);
        if (preview) {
          lastValidPartial = preview;
          // Convert to YAML for display
          const partialYaml = yaml.dump(preview, { indent: 2 });
          yield { 
            type: 'delta', 
            data: {
              yaml: partialYaml,
              accumulated: accumulatedContent.length,
              preview: preview
            }
          };
        }
      }
    }
    
    // Try to parse the complete JSON
    try {
      const extractedData = JSON.parse(accumulatedContent);
      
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
      
      const finalYaml = yaml.dump(graph, { indent: 2 });
      yield { 
        type: 'complete', 
        data: {
          graph: graph,
          yaml: finalYaml
        }
      };
      
      console.log(`Streaming extraction complete: ${graph.nodes.length} nodes, ${graph.edges.length} edges`);
    } catch (parseError) {
      console.error("Failed to parse final JSON:", parseError);
      
      // If we have a partial result, use it
      if (lastValidPartial) {
        const now = new Date().toISOString();
        const partialGraph: Graph = {
          nodes: lastValidPartial.nodes || [],
          edges: lastValidPartial.edges || [],
          metadata: {
            created_at: now,
            updated_at: now,
            title: 'Partial extraction',
            description: 'Incomplete extraction (partial data)'
          }
        };
        
        const finalYaml = yaml.dump(partialGraph, { indent: 2 });
        yield { 
          type: 'complete', 
          data: {
            graph: partialGraph,
            yaml: finalYaml
          }
        };
      } else {
        yield { type: 'error', message: 'Failed to parse extraction result' };
      }
    }
    
  } catch (error: any) {
    console.error("Error in streaming extraction:", error);
    console.error("Error stack:", error.stack);
    yield { type: 'error', message: error.message || 'Extraction failed' };
    
    // Try fallback extraction
    try {
      const fallbackGraph = createSimpleExtraction(text);
      const fallbackYaml = yaml.dump(fallbackGraph, { indent: 2 });
      yield {
        type: 'complete',
        data: {
          graph: fallbackGraph,
          yaml: fallbackYaml,
          fallback: true
        }
      };
    } catch (fallbackError) {
      console.error("Fallback extraction also failed:", fallbackError);
    }
  }
}

// Helper function to try parsing partial JSON for preview
function tryParsePartialGraph(jsonStr: string): any | null {
  try {
    // First try direct parsing
    return JSON.parse(jsonStr);
  } catch {
    // Try to extract partial nodes and edges arrays
    const nodeMatch = jsonStr.match(/"nodes"\s*:\s*\[([^\]]*(?:\][^\]]*)?)\]/);
    const edgeMatch = jsonStr.match(/"edges"\s*:\s*\[([^\]]*(?:\][^\]]*)?)\]/);
    
    if (nodeMatch || edgeMatch) {
      const partialObj: any = {};
      
      if (nodeMatch) {
        try {
          partialObj.nodes = JSON.parse(`[${nodeMatch[1]}]`);
        } catch {
          // Try to extract individual nodes
          const nodePattern = /\{\s*"id"\s*:\s*"[^"]+"\s*,\s*"label"\s*:\s*"[^"]+"\s*,\s*"type"\s*:\s*"[^"]+"\s*\}/g;
          const nodes = jsonStr.match(nodePattern);
          if (nodes) {
            partialObj.nodes = nodes.map(n => {
              try {
                return JSON.parse(n);
              } catch {
                return null;
              }
            }).filter(Boolean);
          }
        }
      }
      
      if (edgeMatch) {
        try {
          partialObj.edges = JSON.parse(`[${edgeMatch[1]}]`);
        } catch {
          // Try to extract individual edges
          const edgePattern = /\{\s*"source"\s*:\s*"[^"]+"\s*,\s*"target"\s*:\s*"[^"]+"\s*,\s*"label"\s*:\s*"[^"]+"\s*\}/g;
          const edges = jsonStr.match(edgePattern);
          if (edges) {
            partialObj.edges = edges.map(e => {
              try {
                return JSON.parse(e);
              } catch {
                return null;
              }
            }).filter(Boolean);
          }
        }
      }
      
      if (partialObj.nodes?.length || partialObj.edges?.length) {
        return {
          nodes: partialObj.nodes || [],
          edges: partialObj.edges || []
        };
      }
    }
    
    return null;
  }
}

// Helper function to sanitize filename
function sanitizeFilename(filename: string): string {
  // Remove special characters, keep only alphanumeric and hyphens
  let sanitized = filename.toLowerCase()
    .replace(/[^a-z0-9-\s]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
  
  // Limit length and ensure it's not empty
  if (!sanitized) {
    sanitized = 'knowledge-graph';
  }
  
  // Limit to 50 characters
  if (sanitized.length > 50) {
    sanitized = sanitized.slice(0, 50).replace(/-$/, '');
  }
  
  return sanitized;
}

export interface ExtractedGraph extends Graph {
  suggestedFilename?: string;
}

export async function extractGraphFromText(text: string): Promise<ExtractedGraph> {
  console.log(`Starting extraction for text of length ${text.length}`);
  
  try {
    // Add timeout wrapper
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000); // 30 second timeout
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // Using gpt-4o which is more reliable
      messages: [
        { role: "system", content: EXTRACTION_PROMPT },
        { role: "user", content: text.slice(0, 4000) } // Limit input to 4000 chars for faster processing
      ],
      response_format: { type: "json_object" },
      max_tokens: 2048, // Reduce for faster response
    });
    
    clearTimeout(timeout);
    
    console.log("OpenAI response received");
    const content = response.choices[0]?.message?.content || "{}";
    console.log("OpenAI raw response:", content);
    
    let extractedData;
    try {
      extractedData = JSON.parse(content);
    } catch (parseError) {
      console.error("Failed to parse OpenAI response:", parseError);
      console.log("Content that failed to parse:", content);
      // If parsing fails, return fallback
      return createSimpleExtraction(text);
    }
    
    // Extract and sanitize the suggested filename
    const rawFilename = extractedData.filename;
    console.log(`Raw filename from OpenAI: "${rawFilename}"`);
    
    const suggestedFilename = rawFilename ? 
      sanitizeFilename(rawFilename) : 
      'knowledge-graph';
    
    console.log(`Sanitized filename: "${suggestedFilename}"`);
    
    // Add metadata with Obsidian-style theme
    const now = new Date().toISOString();
    const graph: ExtractedGraph = {
      nodes: extractedData.nodes || [],
      edges: extractedData.edges || [],
      suggestedFilename,
      metadata: {
        created_at: now,
        updated_at: now,
        title: `Graph from ${text.slice(0, 50)}...`,
        description: `Extracted from ${text.length} characters of text`,
        theme: {
          background: '#0d0d0d',
          node: {
            defaultColor: '#9ca3af',
            glowColor: ''
          },
          link: {
            color: '#9ca3af',
            opacity: 0.2
          }
        },
        layout: {
          mode: 'force',
          centerStrength: 0.3
        }
      }
    };

    console.log(`Extraction complete: ${graph.nodes.length} nodes, ${graph.edges.length} edges`);
    console.log(`Suggested filename: ${suggestedFilename}`);
    
    // If we got an empty response, use fallback
    if (graph.nodes.length === 0 && graph.edges.length === 0) {
      console.log("Empty extraction result, using fallback extraction");
      return createSimpleExtraction(text);
    }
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
function createSimpleExtraction(text: string): ExtractedGraph {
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
  
  // Generate a simple filename from the most common words
  const suggestedFilename = importantWords.slice(0, 3).join('-') || 'knowledge-graph';
  
  const nodes = importantWords.slice(0, 8).map((word, i) => ({
    id: `node_${i + 1}`,
    label: word.charAt(0).toUpperCase() + word.slice(1),
    type: i < 2 ? 'concept' as const : i < 4 ? 'technology' as const : 'other' as const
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
    suggestedFilename: sanitizeFilename(suggestedFilename),
    metadata: {
      created_at: now,
      updated_at: now,
      title: 'Simplified extraction',
      description: 'Generated using fallback method',
      theme: {
        background: '#0d0d0d',
        node: {
          defaultColor: '#9ca3af',
          glowColor: ''
        },
        link: {
          color: '#9ca3af',
          opacity: 0.2
        }
      },
      layout: {
        mode: 'force',
        centerStrength: 0.3
      }
    }
  };
}