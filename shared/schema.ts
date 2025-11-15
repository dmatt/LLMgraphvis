import { z } from "zod";

// Visual Style Schema
export const nodeStyleSchema = z.object({
  color: z.string().optional(),
  size: z.number().optional(),
  glowIntensity: z.number().optional(),
  glowColor: z.string().optional(),
});

export const edgeStyleSchema = z.object({
  opacity: z.number().min(0).max(1).optional(),
  strength: z.number().min(0).max(1).optional(),
  color: z.string().optional(),
});

export const themeSchema = z.object({
  background: z.string().optional(),
  node: z.object({
    defaultColor: z.string().optional(),
    glowColor: z.string().optional(),
  }).optional(),
  link: z.object({
    color: z.string().optional(),
    opacity: z.number().optional(),
  }).optional(),
});

export const layoutSchema = z.object({
  root: z.string().optional(),
  mode: z.enum(['force', 'radial', 'hierarchical']).optional(),
  centerStrength: z.number().optional(),
});

// Knowledge Graph Schema
export const nodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  type: z.enum(['person', 'organization', 'location', 'concept', 'event', 'technology', 'other']),
  properties: z.record(z.string()).optional(),
  style: nodeStyleSchema.optional(),
});

export const edgeSchema = z.object({
  source: z.string(),
  target: z.string(),
  label: z.string(),
  strength: z.number().min(0).max(1).optional(),
  style: edgeStyleSchema.optional(),
});

export const graphSchema = z.object({
  nodes: z.array(nodeSchema),
  edges: z.array(edgeSchema),
  metadata: z.object({
    created_at: z.string(),
    updated_at: z.string(),
    title: z.string().optional(),
    description: z.string().optional(),
    theme: themeSchema.optional(),
    layout: layoutSchema.optional(),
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