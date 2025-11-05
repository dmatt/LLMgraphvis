import { z } from "zod";

// Knowledge Graph Schema
export const nodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  type: z.enum(['person', 'organization', 'location', 'concept', 'event', 'technology', 'other']),
  properties: z.record(z.string()).optional(),
});

export const edgeSchema = z.object({
  source: z.string(),
  target: z.string(),
  label: z.string(),
  strength: z.number().min(0).max(1).optional(),
});

export const graphSchema = z.object({
  nodes: z.array(nodeSchema),
  edges: z.array(edgeSchema),
  metadata: z.object({
    created_at: z.string(),
    updated_at: z.string(),
    title: z.string().optional(),
    description: z.string().optional(),
  }).optional(),
});

export const extractGraphRequestSchema = z.object({
  text: z.string().min(1, "Text cannot be empty"),
  filename: z.string().optional(),
});

export const fileMetadataSchema = z.object({
  filename: z.string(),
  type: z.enum(['text', 'yaml']),
  created_at: z.string(),
  updated_at: z.string(),
  size: z.number(),
});

export type Node = z.infer<typeof nodeSchema>;
export type Edge = z.infer<typeof edgeSchema>;
export type Graph = z.infer<typeof graphSchema>;
export type ExtractGraphRequest = z.infer<typeof extractGraphRequestSchema>;
export type FileMetadata = z.infer<typeof fileMetadataSchema>;