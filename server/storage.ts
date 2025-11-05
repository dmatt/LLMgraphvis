import { type Graph, type FileMetadata } from "@shared/schema";
import * as fs from "fs/promises";
import * as path from "path";
import * as yaml from "js-yaml";

// File-based storage implementation
const DATA_DIR = path.join(process.cwd(), "data");
const TEXTS_DIR = path.join(DATA_DIR, "texts");
const GRAPHS_DIR = path.join(DATA_DIR, "graphs");

// Ensure directories exist
async function ensureDirectories() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(TEXTS_DIR, { recursive: true });
  await fs.mkdir(GRAPHS_DIR, { recursive: true });
}

export interface IStorage {
  // Text file operations
  saveTextFile(filename: string, content: string): Promise<void>;
  getTextFile(filename: string): Promise<string>;
  listTextFiles(): Promise<FileMetadata[]>;
  deleteTextFile(filename: string): Promise<void>;
  
  // Graph file operations
  saveGraphFile(filename: string, graph: Graph): Promise<void>;
  getGraphFile(filename: string): Promise<Graph>;
  listGraphFiles(): Promise<FileMetadata[]>;
  deleteGraphFile(filename: string): Promise<void>;
}

export class FileStorage implements IStorage {
  constructor() {
    ensureDirectories().catch(console.error);
  }

  async saveTextFile(filename: string, content: string): Promise<void> {
    await ensureDirectories();
    const filepath = path.join(TEXTS_DIR, filename);
    await fs.writeFile(filepath, content, 'utf-8');
  }

  async getTextFile(filename: string): Promise<string> {
    const filepath = path.join(TEXTS_DIR, filename);
    return await fs.readFile(filepath, 'utf-8');
  }

  async listTextFiles(): Promise<FileMetadata[]> {
    await ensureDirectories();
    const files = await fs.readdir(TEXTS_DIR);
    const metadata: FileMetadata[] = [];
    
    for (const file of files) {
      if (file.endsWith('.txt') || file.endsWith('.md')) {
        const filepath = path.join(TEXTS_DIR, file);
        const stats = await fs.stat(filepath);
        metadata.push({
          filename: file,
          type: 'text',
          created_at: stats.birthtime.toISOString(),
          updated_at: stats.mtime.toISOString(),
          size: stats.size,
        });
      }
    }
    
    return metadata;
  }

  async deleteTextFile(filename: string): Promise<void> {
    const filepath = path.join(TEXTS_DIR, filename);
    await fs.unlink(filepath);
  }

  async saveGraphFile(filename: string, graph: Graph): Promise<void> {
    await ensureDirectories();
    const filepath = path.join(GRAPHS_DIR, filename.endsWith('.yaml') ? filename : `${filename}.yaml`);
    const yamlContent = yaml.dump(graph, { 
      indent: 2,
      noRefs: true,
      sortKeys: false 
    });
    await fs.writeFile(filepath, yamlContent, 'utf-8');
  }

  async getGraphFile(filename: string): Promise<Graph> {
    const filepath = path.join(GRAPHS_DIR, filename);
    const content = await fs.readFile(filepath, 'utf-8');
    return yaml.load(content) as Graph;
  }

  async listGraphFiles(): Promise<FileMetadata[]> {
    await ensureDirectories();
    const files = await fs.readdir(GRAPHS_DIR);
    const metadata: FileMetadata[] = [];
    
    for (const file of files) {
      if (file.endsWith('.yaml') || file.endsWith('.yml')) {
        const filepath = path.join(GRAPHS_DIR, file);
        const stats = await fs.stat(filepath);
        metadata.push({
          filename: file,
          type: 'yaml',
          created_at: stats.birthtime.toISOString(),
          updated_at: stats.mtime.toISOString(),
          size: stats.size,
        });
      }
    }
    
    return metadata;
  }

  async deleteGraphFile(filename: string): Promise<void> {
    const filepath = path.join(GRAPHS_DIR, filename);
    await fs.unlink(filepath);
  }
}

export const storage = new FileStorage();