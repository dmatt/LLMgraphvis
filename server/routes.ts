import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { extractGraphFromText, extractGraphFromTextStream } from "./openai";
import { extractGraphRequestSchema, type Graph } from "@shared/schema";
import { z } from "zod";
import { getRandomWikipediaArticle, searchWikipediaArticle } from "./wikipedia";

export async function registerRoutes(app: Express): Promise<Server> {
  // Text file endpoints
  app.get("/api/texts", async (req, res) => {
    try {
      const files = await storage.listTextFiles();
      res.json(files);
    } catch (error) {
      res.status(500).json({ error: "Failed to list text files" });
    }
  });

  app.get("/api/texts/:filename", async (req, res) => {
    try {
      const content = await storage.getTextFile(req.params.filename);
      res.json({ filename: req.params.filename, content });
    } catch (error) {
      res.status(404).json({ error: "Text file not found" });
    }
  });

  app.post("/api/texts/:filename", async (req, res) => {
    try {
      const { content } = req.body;
      await storage.saveTextFile(req.params.filename, content);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to save text file" });
    }
  });

  app.delete("/api/texts/:filename", async (req, res) => {
    try {
      await storage.deleteTextFile(req.params.filename);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete text file" });
    }
  });

  // Graph file endpoints
  app.get("/api/graphs", async (req, res) => {
    try {
      const files = await storage.listGraphFiles();
      res.json(files);
    } catch (error) {
      res.status(500).json({ error: "Failed to list graph files" });
    }
  });

  app.get("/api/graphs/:filename", async (req, res) => {
    try {
      const graph = await storage.getGraphFile(req.params.filename);
      res.json(graph);
    } catch (error) {
      res.status(404).json({ error: "Graph file not found" });
    }
  });

  app.post("/api/graphs/:filename", async (req, res) => {
    try {
      const graph = req.body as Graph;
      await storage.saveGraphFile(req.params.filename, graph);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to save graph file" });
    }
  });

  app.delete("/api/graphs/:filename", async (req, res) => {
    try {
      await storage.deleteGraphFile(req.params.filename);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete graph file" });
    }
  });

  // Extract and merge graph - for incremental additions
  // Helper function to normalize labels for deduplication
  const normalizeLabel = (label: string): string => {
    return label
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ') // Collapse multiple spaces to single space
      .replace(/[^\w\s-]/g, ''); // Remove punctuation except hyphens
  };

  app.post("/api/extract-merge", async (req, res) => {
    console.log("POST /api/extract-merge received");
    
    try {
      const { text, existingGraph } = req.body;
      
      if (!text) {
        return res.status(400).json({ error: "Text is required" });
      }
      
      console.log(`Extracting graph from ${text.length} characters to merge with existing graph`);
      
      // Extract new graph from text
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 35000)
      );
      
      const extractPromise = extractGraphFromText(text);
      const newGraph = await Promise.race([extractPromise, timeoutPromise]) as any;
      
      // If there's an existing graph, merge the new nodes and edges
      let mergedGraph: Graph;
      
      if (existingGraph && existingGraph.nodes && existingGraph.edges) {
        console.log(`Merging with existing graph: ${existingGraph.nodes.length} nodes, ${existingGraph.edges.length} edges`);
        
        // Create a map of existing node labels to IDs for deduplication
        const existingNodeMap = new Map<string, string>();
        existingGraph.nodes.forEach((node: any) => {
          existingNodeMap.set(normalizeLabel(node.label), node.id);
        });
        
        // Find the highest node ID number to continue from
        let maxNodeId = 0;
        existingGraph.nodes.forEach((node: any) => {
          const match = node.id.match(/node_(\d+)/);
          if (match) {
            maxNodeId = Math.max(maxNodeId, parseInt(match[1]));
          }
        });
        
        // Process new nodes - deduplicate and renumber
        const nodeIdMap = new Map<string, string>();
        const mergedNodes = [...existingGraph.nodes];
        let nodeCounter = maxNodeId + 1;
        
        newGraph.nodes.forEach((node: any) => {
          const normalizedLabel = normalizeLabel(node.label);
          console.log(`Processing node: "${node.label}" -> normalized: "${normalizedLabel}"`);
          
          // Check if a node with this label already exists
          if (existingNodeMap.has(normalizedLabel)) {
            // Map the new node's ID to the existing node's ID
            const existingId = existingNodeMap.get(normalizedLabel)!;
            console.log(`  Found existing node with ID: ${existingId}`);
            nodeIdMap.set(node.id, existingId);
          } else {
            // Add as a new node with a new ID
            const newNodeId = `node_${nodeCounter++}`;
            console.log(`  Creating new node with ID: ${newNodeId}`);
            nodeIdMap.set(node.id, newNodeId);
            mergedNodes.push({
              ...node,
              id: newNodeId
            });
            existingNodeMap.set(normalizedLabel, newNodeId);
          }
        });
        
        // Process new edges - update IDs and check for duplicates
        const existingEdgeSet = new Set(
          existingGraph.edges.map((e: any) => `${e.source}-${e.target}-${e.label}`)
        );
        
        const mergedEdges = [...existingGraph.edges];
        
        newGraph.edges.forEach((edge: any) => {
          const newSource = nodeIdMap.get(edge.source) || edge.source;
          const newTarget = nodeIdMap.get(edge.target) || edge.target;
          const edgeKey = `${newSource}-${newTarget}-${edge.label}`;
          
          // Only add if this exact edge doesn't already exist
          if (!existingEdgeSet.has(edgeKey)) {
            mergedEdges.push({
              ...edge,
              source: newSource,
              target: newTarget
            });
          }
        });
        
        mergedGraph = {
          nodes: mergedNodes,
          edges: mergedEdges,
          metadata: {
            ...existingGraph.metadata,
            updated_at: new Date().toISOString(),
            description: `Merged graph with ${mergedNodes.length} nodes and ${mergedEdges.length} edges`
          }
        };
        
        console.log(`Merged graph: ${mergedGraph.nodes.length} nodes, ${mergedGraph.edges.length} edges`);
      } else {
        // No existing graph, just use the new one
        mergedGraph = newGraph;
      }
      
      res.json(mergedGraph);
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error("Validation error:", error.errors);
        res.status(400).json({ error: error.errors });
      } else {
        console.error("Extraction error:", error);
        res.status(500).json({ error: "Failed to extract and merge knowledge graph" });
      }
    }
  });

  // Extract graph from text using OpenAI
  app.post("/api/extract", async (req, res) => {
    console.log("POST /api/extract received");
    
    try {
      const validatedData = extractGraphRequestSchema.parse(req.body);
      console.log(`Extracting graph from ${validatedData.text.length} characters`);
      
      // Set a timeout for the entire request
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 35000)
      );
      
      const extractPromise = extractGraphFromText(validatedData.text);
      
      const extractedGraph = await Promise.race([extractPromise, timeoutPromise]) as any;
      
      // Use the suggested filename from LLM or fallback to provided one
      const filename = extractedGraph.suggestedFilename 
        ? `${extractedGraph.suggestedFilename}.yaml`
        : validatedData.filename 
        ? validatedData.filename 
        : `graph-${Date.now()}.yaml`;
      
      // Remove the suggestedFilename from the graph before saving
      const graph = {
        nodes: extractedGraph.nodes,
        edges: extractedGraph.edges,
        metadata: extractedGraph.metadata
      };
      
      // Save the graph with the smart filename
      await storage.saveGraphFile(filename, graph);
      
      // Also save the input text with matching name
      const textFilename = filename.replace('.yaml', '.txt');
      await storage.saveTextFile(textFilename, validatedData.text);
      
      console.log("Sending response with graph and filename");
      res.json({
        ...graph,
        filename: filename
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error("Validation error:", error.errors);
        res.status(400).json({ error: error.errors });
      } else {
        console.error("Extraction error:", error);
        res.status(500).json({ error: "Failed to extract knowledge graph. The text might be too complex. Try with simpler text." });
      }
    }
  });

  // Get random Wikipedia article
  app.get("/api/wikipedia/random", async (req, res) => {
    console.log("GET /api/wikipedia/random received");
    
    try {
      const article = await getRandomWikipediaArticle();
      res.json(article);
    } catch (error) {
      console.error("Error fetching Wikipedia article:", error);
      res.status(500).json({ error: "Failed to fetch Wikipedia article" });
    }
  });

  // Search Wikipedia for a specific term
  app.get("/api/wikipedia/search", async (req, res) => {
    const { term } = req.query;
    console.log(`GET /api/wikipedia/search?term=${term}`);
    
    if (!term || typeof term !== 'string') {
      return res.status(400).json({ error: "Search term is required" });
    }
    
    try {
      const article = await searchWikipediaArticle(term);
      res.json(article);
    } catch (error) {
      console.error("Error searching Wikipedia:", error);
      res.status(500).json({ error: "Failed to search Wikipedia" });
    }
  });

  // Streaming extraction endpoint using SSE
  app.post("/api/extract-stream", async (req, res) => {
    console.log("POST /api/extract-stream received");
    
    try {
      const validatedData = extractGraphRequestSchema.parse(req.body);
      console.log(`Starting streaming extraction for ${validatedData.text.length} characters`);
      
      // Set SSE headers
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', '*');
      
      // Create abort controller for handling client disconnect
      const controller = new AbortController();
      
      // Handle client disconnect
      req.on('close', () => {
        console.log('Client disconnected from SSE stream');
        controller.abort();
      });
      
      // Stream extraction results
      const stream = extractGraphFromTextStream(validatedData.text, controller.signal);
      
      let finalGraph: Graph | null = null;
      
      for await (const message of stream) {
        // Send SSE message
        const sseData = `event: ${message.type}\ndata: ${JSON.stringify(message.data || message.message)}\n\n`;
        res.write(sseData);
        
        // Track final graph for saving
        if (message.type === 'complete' && message.data?.graph) {
          finalGraph = message.data.graph;
        }
      }
      
      // Save the graph if filename is provided and we have a complete graph
      if (validatedData.filename && finalGraph) {
        try {
          await storage.saveGraphFile(validatedData.filename, finalGraph);
          
          // Also save the input text
          const textFilename = validatedData.filename.replace('.yaml', '.txt');
          await storage.saveTextFile(textFilename, validatedData.text);
          
          // Send save confirmation
          res.write(`event: saved\ndata: ${JSON.stringify({ filename: validatedData.filename })}\n\n`);
        } catch (saveError) {
          console.error("Failed to save extraction results:", saveError);
        }
      }
      
      // Send final close event
      res.write('event: close\ndata: "Stream complete"\n\n');
      res.end();
      
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error("Validation error:", error.errors);
        res.write(`event: error\ndata: ${JSON.stringify({ error: error.errors })}\n\n`);
      } else {
        console.error("Extraction error:", error);
        res.write(`event: error\ndata: ${JSON.stringify({ error: "Failed to start extraction" })}\n\n`);
      }
      res.end();
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}