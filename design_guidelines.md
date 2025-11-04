# Design Guidelines: Knowledge Graph Visualization App

## Design Approach

**Selected Approach:** Design System with Linear & Observable Inspiration

This data visualization tool requires a utility-first, minimal approach where the graph visualization is the hero. Drawing from Linear's clean interface principles and Observable's data-focused design, we'll create an environment that lets the knowledge graph shine while maintaining intuitive controls.

## Core Design Elements

### Typography

**Font Stack:**
- Primary: Inter (Google Fonts) - main UI, labels, tooltips
- Monospace: JetBrains Mono (Google Fonts) - entity IDs, technical details

**Hierarchy:**
- Page Title: text-2xl font-semibold (24px)
- Section Headers: text-lg font-medium (18px)
- Body Text: text-sm (14px)
- Labels & Metadata: text-xs font-medium (12px)
- Graph Node Labels: text-xs font-semibold (12px), truncated with ellipsis

### Layout System

**Spacing Primitives:** Tailwind units of 2, 4, 8, and 16
- Component padding: p-4, p-8
- Section spacing: gap-4, gap-8
- Graph controls: space-x-2, space-y-2
- Container margins: m-4, m-8

**Grid Structure:**
- Two-panel layout: Input panel (35% width, fixed) | Graph canvas (65% width, flexible)
- Mobile: Stack vertically with input collapsible drawer
- Canvas: Full viewport height minus header (calc(100vh - 64px))

## Component Library

### Primary Components

**Header Bar** (h-16, border-b)
- App title/logo (left)
- Quick action buttons: Clear Graph, Download SVG, Share (right)
- Minimalist design, subtle border separator

**Input Panel** (Left sidebar, bg-gray-50/white depending on theme)
- Floating card design with subtle shadow
- Textarea for text input: min-h-32, max-h-64, resize-y, rounded border
- "Extract Graph" CTA button: full-width, prominent
- Loading state: skeleton animation during LLM extraction
- Example prompts: Collapsible section with 3-4 sample texts

**Graph Canvas** (Main content area)
- Full-bleed background with subtle gradient
- SVG-based D3.js/React-Force-Graph rendering area
- No visible borders, seamless integration

**Graph Controls Overlay** (Floating bottom-right)
- Compact control panel with backdrop-blur-md
- Zoom controls: +/- buttons with icons
- Reset view button
- Layout algorithm selector: Force-directed, Hierarchical, Radial (dropdown)
- Rounded corners, subtle shadow, glass morphism effect

**Node Design**
- Circle shapes with 3 size variants based on connection count
- Stroke width: 2px
- Drop shadow for depth
- Label: Positioned below node, white background with padding, rounded

**Edge Design**
- Curved paths (D3 curve interpolation)
- Stroke width: 1-2px based on relationship strength
- Animated dash pattern for newly created edges (3s duration)
- Directional arrows for one-way relationships

**Legend Panel** (Floating top-right)
- Glass morphism card (backdrop-blur-md, bg-white/90)
- Color swatches with entity type labels
- Compact grid layout
- Collapsible with smooth transition

**Tooltip Component**
- Appears on node/edge hover
- White background, subtle shadow, rounded-lg
- Compact layout: Entity name (bold), Type, Properties (if any)
- Positioned 8px from cursor, follows mouse movement
- Fade in/out transition (200ms)

### Secondary Components

**Empty State** (When no graph exists)
- Centered layout in canvas
- Icon: Simple graph network illustration (from Heroicons)
- Heading: "Create Your First Knowledge Graph"
- Subtext: "Enter text in the input panel to extract entities and relationships"
- Minimal, encouraging tone

**Loading State**
- Pulsing network animation in canvas center
- Status text: "Analyzing text..." / "Building graph..."
- Progress bar if extraction has multiple steps

**Error State**
- Alert banner at top of canvas (rounded, red accent)
- Clear error message
- "Try Again" button
- Dismissible

## Visual System

### Node Color Palette (Entity Types)
- Person: Vibrant blue
- Organization: Deep purple  
- Location: Emerald green
- Concept: Amber orange
- Event: Rose pink
- Technology: Cyan blue
- Default/Other: Neutral gray

All colors: 600 saturation level with white text for labels

### Edge Styling
- Default relationship: Gray, opacity 0.6
- Strong relationship: Increased opacity 0.9, thicker stroke
- Hover state: Full opacity, slight glow effect

### Depth & Hierarchy
- Input panel: z-10, subtle shadow-md
- Canvas: z-0, base layer
- Graph controls: z-20, shadow-lg
- Legend: z-20, shadow-lg
- Tooltips: z-30, shadow-xl
- Modals/Overlays: z-40

## Interaction Patterns

### Physics Simulation Settings
- Link strength: 0.3-0.7 based on relationship confidence
- Charge strength: -300 (repulsion between nodes)
- Collision radius: Node radius + 10px
- Alpha decay: 0.02 for smooth settling
- Velocity decay: 0.4

### User Interactions
- **Node Drag:** Smooth drag with momentum, temporary pin on release
- **Canvas Pan:** Click and drag on empty space
- **Zoom:** Mouse wheel, pinch gesture, or control buttons
- **Node Click:** Highlight connected nodes and edges, dim others
- **Edge Hover:** Brighten edge and connected nodes
- **Double-click Node:** Expand details in side panel (optional enhancement)

### Micro-interactions
- Smooth transitions: 300ms ease-in-out for UI elements
- Graph stabilization animation on initial render (2-3s)
- Node entrance: Fade in + scale from 0.8 to 1.0
- Button hover: Subtle background change, no color shift
- Input focus: Border highlight with ring effect

## Layout Specifications

### Desktop (≥1024px)
- Two-column layout: 480px input panel | Remaining canvas
- Header: 64px height
- Graph controls: Fixed position, bottom-16 right-8
- Legend: Fixed position, top-24 right-8

### Tablet (768px - 1023px)  
- Collapsible input panel (slides from left)
- Toggle button in header
- Canvas takes full width when panel closed
- Controls scale down slightly

### Mobile (<768px)
- Full-screen canvas
- Bottom drawer for input (swipe up to expand)
- Simplified controls: Essential zoom/reset only
- Legend moves to bottom sheet

## Animations

**Use Very Sparingly:**
- Graph initial render animation (one-time)
- Node entrance on new entity extraction
- Smooth zoom/pan transitions
- No decorative animations
- Focus on data clarity over visual flair

## Images

No hero images or decorative imagery needed for this utility-focused application. The graph visualization itself serves as the primary visual element.