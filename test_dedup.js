async function testDeduplication() {
  // First merge - extract from simple text
  console.log("=== TEST 1: First merge ===");
  const response1 = await fetch('http://localhost:5000/api/extract-merge', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      text: "Albert Einstein was a physicist.",
      existingGraph: {
        nodes: [{id: "1", label: "Test Node", type: "person"}],
        edges: []
      }
    })
  });
  
  const result1 = await response1.json();
  console.log(`Result 1: ${result1.nodes.length} nodes`);
  console.log('Nodes:', result1.nodes.map(n => n.label));
  
  // Second merge - same text with the merged graph
  console.log("\n=== TEST 2: Second merge with same text ===");
  const response2 = await fetch('http://localhost:5000/api/extract-merge', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      text: "Albert Einstein was a physicist.",
      existingGraph: result1  // Use the merged graph from first merge
    })
  });
  
  const result2 = await response2.json();
  console.log(`Result 2: ${result2.nodes.length} nodes`);
  console.log('Nodes:', result2.nodes.map(n => n.label));
  
  // Check if deduplication worked
  if (result1.nodes.length === result2.nodes.length) {
    console.log("\n✅ PASS: Deduplication working - no duplicates created!");
  } else {
    console.log(`\n❌ FAIL: Node count increased from ${result1.nodes.length} to ${result2.nodes.length}`);
    console.log("Duplicates were created!");
  }
}

testDeduplication().catch(err => console.error('Error:', err));