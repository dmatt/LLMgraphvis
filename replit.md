# Knowledge Graph Visualization App

## Overview

This application is an AI-powered knowledge graph visualization tool that extracts entities and relationships from unstructured text using Large Language Models (LLMs) and renders them as interactive, physics-based graph visualizations. Users can input text, have the system automatically identify nodes (entities like people, organizations, locations, etc.) and edges (relationships between entities), then view and manipulate the resulting knowledge graph in a visual canvas with zoom, pan, and interactive controls.

The application features a clean, minimalist design inspired by Linear and Observable, with a focus on data visualization where the graph itself is the hero element. Users can save their work as text files and YAML graph definitions, manage multiple documents, and export their visualizations.

## Recent Updates (November 2025)

- **File-Based Storage**: Implemented filesystem storage for input texts (`.txt/.md`) and graph outputs (`.yaml`)
- **Dual Editor Interface**: Added Monaco editors for both text input and YAML graph editing with live updates
- **OpenAI Integration**: Connected GPT-5 for real entity and relationship extraction from text
- **File Browser**: Created file management system with create/load/save/delete operations
- **Real-time Updates**: YAML edits automatically update the visualization
- **Wikipedia Node Exploration**: Added ability to explore nodes by fetching Wikipedia articles and incrementally expanding the graph
- **Graph Merging**: Implemented intelligent graph merging with proper deduplication of nodes and edges
- **Interactive Node Details**: Click any node to see its relationships and explore further via Wikipedia

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- **React 18** with TypeScript for component-based UI development
- **Vite** as the build tool and development server
- **Wouter** for lightweight client-side routing
- **TanStack Query (React Query)** for server state management and API data fetching
- **Tailwind CSS** with custom design tokens for styling
- **shadcn/ui** component library (Radix UI primitives) for accessible UI components

**Layout Design:**
- Two-panel resizable layout using `react-resizable-panels`
- Left panel (35% width): File browser and editors for text/YAML content
- Right panel (65% width): Interactive graph canvas with controls
- Mobile-responsive with collapsible panels
- Fixed header (64px height) with app branding and action buttons

**Graph Visualization:**
- **react-force-graph-2d** library for physics-based graph rendering
- Custom node coloring by entity type (7 distinct types: person, organization, location, concept, event, technology, other)
- Interactive features: hover tooltips, click handling, zoom/pan controls
- Real-time physics simulation for node positioning
- SVG-based rendering for crisp visualization

**State Management:**
- Local component state for UI interactions (hover, selection, editing)
- TanStack Query for server data (files, graphs) with automatic caching
- Form state managed through controlled components
- Monaco Editor integration for text/YAML editing with syntax highlighting

**Design System:**
- Custom Tailwind configuration with HSL color variables for theming
- Typography: Inter (UI), JetBrains Mono (code/technical)
- Spacing primitives: 2, 4, 8, 16 unit scale
- Utility-first approach with custom elevation classes (`hover-elevate`, `active-elevate-2`)
- Consistent border radius: lg (9px), md (6px), sm (3px)

### Backend Architecture

**Technology Stack:**
- **Node.js** with **Express.js** as the web server framework
- **TypeScript** for type safety across the full stack
- **Drizzle ORM** configured for PostgreSQL (schema defined but storage currently file-based)

**API Design:**
- RESTful API endpoints under `/api` namespace
- File management endpoints:
  - `GET/POST/DELETE /api/texts/:filename` - Text file operations
  - `GET/POST/DELETE /api/graphs/:filename` - Graph YAML file operations
  - `GET /api/texts` and `GET /api/graphs` - List all files
- Graph extraction endpoint:
  - `POST /api/extract` - Accepts text, returns extracted graph data
- JSON request/response format with Zod schema validation

**File Storage:**
- File-based persistence in `data/texts/` and `data/graphs/` directories
- Text files stored as plain text (.txt, .md)
- Graph files stored as YAML with structured schema (nodes, edges, metadata)
- File metadata tracked: filename, size, created_at, updated_at
- Alternative PostgreSQL storage layer available via Drizzle ORM (not currently active)

**Request Flow:**
1. Client sends text content to extraction endpoint
2. Server forwards to OpenAI-compatible API
3. LLM processes text and returns structured JSON (nodes + edges)
4. Server validates response against Zod schema
5. Graph data returned to client or saved as YAML file

**Development Tools:**
- Vite middleware integration for HMR in development
- Custom logging middleware for API request tracking
- Error handling with appropriate HTTP status codes
- Raw body preservation for webhook support

### External Dependencies

**AI/LLM Integration:**
- **OpenAI SDK** configured to use Replit AI Integrations service
- Model: GPT-5 (as of August 2025)
- Structured output format using `response_format: { type: "json_object" }`
- Custom system prompt for knowledge graph extraction with specific instructions for entity types and relationship labeling
- Maximum token limit: 8192 completion tokens

**Database:**
- **Neon Serverless PostgreSQL** driver configured via `@neondatabase/serverless`
- **Drizzle ORM** for type-safe database operations
- Connection via `DATABASE_URL` environment variable
- Schema migrations managed in `migrations/` directory
- Note: Currently using file-based storage; database layer is prepared but not actively used

**UI Component Libraries:**
- **Radix UI** primitives (30+ components) for accessible, unstyled component foundations
- **Monaco Editor** (VSCode editor) via `@monaco-editor/react` for text/YAML editing
- **react-force-graph-2d** for physics-based graph visualization
- **cmdk** for command palette functionality
- **js-yaml** for YAML parsing and serialization
- **date-fns** for date manipulation
- **Lucide React** for icon system

**Development & Build:**
- **esbuild** for fast production builds of server code
- **tsx** for TypeScript execution in development
- **Vite plugins** from Replit for runtime error overlay, cartographer, and dev banner
- **PostCSS** with Tailwind and Autoprefixer

**Validation & Forms:**
- **Zod** for runtime schema validation across shared types
- **React Hook Form** with `@hookform/resolvers` for form state management
- Shared schema definitions in `shared/schema.ts` used by both client and server

**Styling:**
- **Tailwind CSS** utility-first framework
- **tailwind-merge** and **clsx** for conditional class composition
- **class-variance-authority** for component variant patterns
- Google Fonts CDN for Inter and JetBrains Mono typography