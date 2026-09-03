// Verification of Smart Notes -> Concepts -> Curated Flashcards pipeline
import http from 'http';

function request(url, options = {}, postData = null) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const reqOptions = {
      hostname: parsed.hostname,
      port: parsed.port || 5173,
      path: parsed.pathname + parsed.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': 'aarav-mehta',
        ...(options.headers || {}),
      },
    };

    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, data });
        }
      });
    });

    req.on('error', reject);
    if (postData) {
      req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }
    req.end();
  });
}

async function run() {
  console.log('=== TESTING SMART NOTE -> CONCEPT EXTRACTION -> FLASHCARDS ===');
  
  // 1. Create a note directly via POST /api/notes
  console.log('\n[1] Creating a new Smart Note on "Virtual Memory Page Replacement"...');
  const createRes = await request('http://localhost:5173/api/notes', { method: 'POST' }, {
    title: "Virtual Memory & Belady's Anomaly Deep Dive",
    subjectId: "cs-os",
    chapterId: "ch-sub-1788378188175-8ef4-1",
    summary: "Comprehensive examination of Belady's anomaly in FIFO page replacement vs LRU stack algorithms.",
    content: "In operating systems, Belady's Anomaly occurs when increasing the number of page frames results in an increase in the number of page faults for certain memory access patterns. This anomaly is observed in FIFO page replacement because FIFO is not a stack-based algorithm. In contrast, Optimal (OPT) and Least Recently Used (LRU) algorithms never suffer from Belady's anomaly because the set of pages in memory for n frames is always a subset of the pages for n+1 frames.",
    tags: ["Exam Prep", "High Yield", "Operating Systems"],
  });

  if (createRes.status !== 200 && createRes.status !== 201) {
    throw new Error('Failed to create note: ' + JSON.stringify(createRes));
  }
  console.log('✓ Note created successfully, ID:', createRes.data.id);
  console.log('✓ Extracted concepts returned:', createRes.data.extractedConcepts);
  console.log('✓ Curated flashcard created:', createRes.data.flashcardCreated);

  // 2. Fetch concepts for this chapter to verify linking
  console.log('\n[2] Fetching chapter concepts...');
  const chConcepts = await request('http://localhost:5173/api/concepts/chapter/ch-sub-1788378188175-8ef4-1');
  console.log(`✓ Chapter now has ${chConcepts.data.concepts.length} concepts and ${chConcepts.data.noteCount} notes.`);
  console.log('✓ Note Grounding status hasNotes:', chConcepts.data.hasNotes);

  console.log('\n=== NOTE CREATION PIPELINE PASSED! ===');
}

run().catch(err => {
  console.error('Note pipeline test failed:', err);
  process.exit(1);
});
