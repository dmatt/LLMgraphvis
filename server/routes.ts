import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { extractGraphFromText } from "./openai";
import { extractGraphRequestSchema, type Graph } from "@shared/schema";
import { z } from "zod";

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
      
      const graph = await Promise.race([extractPromise, timeoutPromise]) as Graph;
      
      // Optionally save the graph if filename is provided
      if (validatedData.filename) {
        await storage.saveGraphFile(validatedData.filename, graph);
        
        // Also save the input text
        const textFilename = validatedData.filename.replace('.yaml', '.txt');
        await storage.saveTextFile(textFilename, validatedData.text);
      }
      
      console.log("Sending response with graph");
      res.json(graph);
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

  const httpServer = createServer(app);
  return httpServer;
}