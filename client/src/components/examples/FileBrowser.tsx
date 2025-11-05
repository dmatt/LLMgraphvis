import FileBrowser from '../FileBrowser';

const mockTextFiles = [
  { filename: 'apple-history.txt', type: 'text' as const, size: 2048, created_at: '2024-01-01T10:00:00Z', updated_at: '2024-01-01T10:00:00Z' },
  { filename: 'tech-companies.md', type: 'text' as const, size: 4096, created_at: '2024-01-02T10:00:00Z', updated_at: '2024-01-02T10:00:00Z' },
];

const mockGraphFiles = [
  { filename: 'apple-graph.yaml', type: 'yaml' as const, size: 1024, created_at: '2024-01-01T11:00:00Z', updated_at: '2024-01-01T11:00:00Z' },
  { filename: 'tech-ecosystem.yaml', type: 'yaml' as const, size: 3072, created_at: '2024-01-02T11:00:00Z', updated_at: '2024-01-02T11:00:00Z' },
];

export default function FileBrowserExample() {
  return (
    <div className="h-screen p-4 max-w-sm">
      <FileBrowser
        textFiles={mockTextFiles}
        graphFiles={mockGraphFiles}
        selectedFile="apple-history.txt"
        onSelectFile={(filename, type) => console.log('Select:', filename, type)}
        onNewFile={(type) => console.log('New file:', type)}
        onDeleteFile={(filename, type) => console.log('Delete:', filename, type)}
      />
    </div>
  );
}