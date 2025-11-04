import GraphTooltip from '../GraphTooltip';

export default function GraphTooltipExample() {
  const mockNode = {
    id: '1',
    label: 'Steve Jobs',
    type: 'person' as const,
    properties: {
      role: 'Co-founder',
      company: 'Apple Inc.',
    },
  };

  return (
    <div className="h-screen w-full bg-background relative">
      <GraphTooltip
        node={mockNode}
        edge={null}
        position={{ x: 100, y: 100 }}
      />
    </div>
  );
}
