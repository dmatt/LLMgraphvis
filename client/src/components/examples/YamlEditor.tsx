import { useState } from 'react';
import YamlEditor from '../YamlEditor';

export default function YamlEditorExample() {
  const [content, setContent] = useState(`nodes:
  - id: node-1
    label: Apple Inc.
    type: organization
    properties:
      industry: Technology
      founded: 1976
  - id: node-2
    label: Steve Jobs
    type: person
    properties:
      role: Co-founder
edges:
  - source: node-2
    target: node-1
    label: founded
    strength: 0.9
metadata:
  created_at: '2024-01-01T12:00:00Z'
  updated_at: '2024-01-01T12:00:00Z'
  title: Apple Company Graph`);

  return (
    <div className="h-screen p-4">
      <YamlEditor
        content={content}
        onChange={setContent}
        onSave={() => console.log('Save YAML:', content)}
        filename="apple-graph.yaml"
        isModified={false}
      />
    </div>
  );
}