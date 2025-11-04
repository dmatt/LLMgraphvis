import GraphCanvas from '../GraphCanvas';

const mockData = {
  nodes: [
    { id: '1', label: 'Apple Inc.', type: 'organization' as const },
    { id: '2', label: 'Steve Jobs', type: 'person' as const },
    { id: '3', label: 'Cupertino', type: 'location' as const },
    { id: '4', label: 'iPhone', type: 'technology' as const },
    { id: '5', label: 'Innovation', type: 'concept' as const },
  ],
  links: [
    { source: '2', target: '1', label: 'founded', strength: 0.9 },
    { source: '1', target: '3', label: 'located in', strength: 0.7 },
    { source: '1', target: '4', label: 'created', strength: 0.8 },
    { source: '4', target: '5', label: 'represents', strength: 0.6 },
  ],
};

export default function GraphCanvasExample() {
  return (
    <div className="h-screen w-full">
      <GraphCanvas
        data={mockData}
        onNodeClick={(node) => console.log('Node clicked:', node)}
        onNodeHover={(node) => console.log('Node hover:', node?.label)}
        onEdgeHover={(edge) => console.log('Edge hover:', edge?.label)}
      />
    </div>
  );
}
