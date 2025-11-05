import { useState } from 'react';
import TextEditor from '../TextEditor';

export default function TextEditorExample() {
  const [content, setContent] = useState(`# Knowledge Graph Example

This is a sample text document that can be processed by the LLM to extract entities and relationships.

Apple Inc. was founded by Steve Jobs, Steve Wozniak, and Ronald Wayne in Cupertino, California. The company revolutionized personal computing with the Macintosh and later transformed mobile technology with the iPhone.`);

  return (
    <div className="h-screen p-4">
      <TextEditor
        content={content}
        onChange={setContent}
        onSave={() => console.log('Save text:', content)}
        filename="example.md"
        isModified={true}
      />
    </div>
  );
}