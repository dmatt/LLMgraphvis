import GraphControls from '../GraphControls';

export default function GraphControlsExample() {
  return (
    <div className="h-screen w-full bg-background relative">
      <GraphControls
        onZoomIn={() => console.log('Zoom in')}
        onZoomOut={() => console.log('Zoom out')}
        onResetView={() => console.log('Reset view')}
      />
    </div>
  );
}
