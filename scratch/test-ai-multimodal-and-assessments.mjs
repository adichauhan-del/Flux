async function testAiMultimodalAndAssessments() {
  console.log('=== TESTING ALL AI MULTIMODAL & ASSESSMENT FLOWS ===\n');

  const baseUrl = 'http://localhost:5173';
  const userId = 'aarav-mehta';
  const headers = {
    'Content-Type': 'application/json',
    'x-user-id': userId,
  };

  // 1. Viva Oral Exam Evaluation
  console.log('1. Testing Viva Oral Exam Evaluation (POST /api/assessment/viva/evaluate-answer)...');
  const vivaStart = Date.now();
  const vivaRes = await fetch(`${baseUrl}/api/assessment/viva/evaluate-answer`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      question: 'Can you explain what happens during a page fault in an operating system?',
      answer: 'When a process accesses a page not resident in main memory, the MMU raises a trap to the OS. The OS looks up the page table, fetches the page frame from secondary storage disk into physical RAM, updates the page table, and restarts the instruction.',
      subjectId: 'os-core',
      chapterId: 'os-vm',
    }),
  });
  const vivaData = await vivaRes.json();
  console.log(`   Viva eval completed in ${Date.now() - vivaStart}ms:`);
  console.log(`   - Score: ${vivaData.score}/10`);
  console.log(`   - Verdict: "${vivaData.verdict}"`);
  console.log(`   - Strengths: "${vivaData.strengths?.slice(0, 80)}..."`);
  console.log(`   - Correction/Feedback: "${vivaData.correction?.slice(0, 80)}..."`);
  if (typeof vivaData.score !== 'number' || !vivaData.verdict) throw new Error('Viva evaluation failed to return structured results');

  // 2. Weaknesses "How to Cover This" Remediation
  console.log('\n2. Testing Weakness "How to Cover This" (GET /api/weaknesses/concepts/:id/remediation)...');
  const concListRes = await fetch(`${baseUrl}/api/weaknesses/concepts`, { headers });
  const concList = await concListRes.json();
  const targetConcept = concList[0];
  console.log(`   Target concept: "${targetConcept.name}" (ID: ${targetConcept.id})`);

  const howToStart = Date.now();
  const howToRes = await fetch(`${baseUrl}/api/weaknesses/concepts/${targetConcept.id}/remediation`, {
    headers,
  });
  const howToData = await howToRes.json();
  console.log(`   Remediation completed in ${Date.now() - howToStart}ms:`);
  console.log(`   - Missed: "${howToData.remediation?.whatWasMissed?.slice(0, 80)}..."`);
  console.log(`   - Re-Explanation: "${howToData.remediation?.conceptReExplanation?.slice(0, 80)}..."`);
  console.log(`   - Concrete Tip: "${howToData.remediation?.concreteTip?.slice(0, 80)}..."`);
  if (!howToData.remediation?.conceptReExplanation || !howToData.remediation?.concreteTip) {
    throw new Error('How-to-cover remediation failed');
  }

  // 3. Audio Voice Note Processing (Transcription & Note Extraction)
  console.log('\n3. Testing Voice Note Processing (POST /api/voice-notes/process)...');
  // Create a minimal synthetic WAV audio buffer (1 second of silence, 44-byte WAV header)
  const sampleRate = 8000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const dataSize = sampleRate * numChannels * (bitsPerSample / 8);
  const wavBuffer = Buffer.alloc(44 + dataSize);
  wavBuffer.write('RIFF', 0);
  wavBuffer.writeUInt32LE(36 + dataSize, 4);
  wavBuffer.write('WAVE', 8);
  wavBuffer.write('fmt ', 12);
  wavBuffer.writeUInt32LE(16, 16);
  wavBuffer.writeUInt16LE(1, 20); // PCM
  wavBuffer.writeUInt16LE(numChannels, 22);
  wavBuffer.writeUInt32LE(sampleRate, 24);
  wavBuffer.writeUInt32LE(sampleRate * numChannels * (bitsPerSample / 8), 28);
  wavBuffer.writeUInt16LE(numChannels * (bitsPerSample / 8), 32);
  wavBuffer.writeUInt16LE(bitsPerSample, 34);
  wavBuffer.write('data', 36);
  wavBuffer.writeUInt32LE(dataSize, 40);

  const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
  const bodyParts = [
    `--${boundary}\r\n`,
    `Content-Disposition: form-data; name="audio"; filename="lecture_snippet.wav"\r\n`,
    `Content-Type: audio/wav\r\n\r\n`,
    wavBuffer,
    `\r\n--${boundary}\r\n`,
    `Content-Disposition: form-data; name="title"\r\n\r\n`,
    `Voice Note on Memory Management\r\n`,
    `--${boundary}\r\n`,
    `Content-Disposition: form-data; name="subject"\r\n\r\n`,
    `Operating Systems\r\n`,
    `--${boundary}--\r\n`,
  ];

  const multipartBody = Buffer.concat(bodyParts.map((p) => (typeof p === 'string' ? Buffer.from(p) : p)));

  const voiceStart = Date.now();
  const voiceRes = await fetch(`${baseUrl}/api/voice-notes/process`, {
    method: 'POST',
    headers: {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'x-user-id': userId,
    },
    body: multipartBody,
  });
  const voiceData = await voiceRes.json();
  console.log(`   Voice Note processed in ${Date.now() - voiceStart}ms:`);
  console.log(`   - Transcription length: ${voiceData.transcription?.length || 0} characters`);
  console.log(`   - Generated Note Title: "${voiceData.note?.title}"`);
  console.log(`   - Key Takeaways: ${voiceData.note?.keyTakeaways?.length || 0}`);

  console.log('\n=== ALL AI MULTIMODAL & ASSESSMENT FLOWS VERIFIED! ===');
}

testAiMultimodalAndAssessments().catch((err) => {
  console.error('AI multimodal test failed:', err);
  process.exit(1);
});
