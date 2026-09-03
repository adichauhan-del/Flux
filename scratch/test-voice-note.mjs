import fs from 'node:fs';

// Helper to generate a valid PCM WAV buffer
function createSyntheticWavBuffer(durationSeconds = 1, sampleRate = 8000) {
  const numChannels = 1;
  const bytesPerSample = 2; // 16-bit
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const dataSize = numSamples * blockAlign;
  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);

  // fmt subchunk
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
  buffer.writeUInt16LE(1, 20); // AudioFormat (1 = PCM)
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(16, 34); // BitsPerSample

  // data subchunk
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  // Fill with a synthetic 440Hz sine wave tone
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const sample = Math.sin(2 * Math.PI * 440 * t) * 32767 * 0.5;
    buffer.writeInt16LE(Math.floor(sample), 44 + i * 2);
  }

  return buffer;
}

async function runVoiceNoteTests() {
  console.log('=== STARTING STUDY VOICE NOTE PIPELINE VERIFICATION ===\n');

  const userId = 'aarav-mehta';
  const baseUrl = 'http://localhost:5173';
  const headers = { 'x-user-id': userId };

  // 1. Test Unsupported Format Rejection
  console.log('1. Testing rejection of unsupported audio format (.txt)...');
  const badFormData = new FormData();
  const badBlob = new Blob(['This is not audio content'], { type: 'text/plain' });
  badFormData.append('audio', badBlob, 'notes.txt');
  badFormData.append('userId', userId);

  const badRes = await fetch(`${baseUrl}/api/voice-notes/process`, {
    method: 'POST',
    headers,
    body: badFormData,
  });
  const badData = await badRes.json();
  console.log(`   Status: ${badRes.status} (expected 400)`);
  console.log(`   Error response:`, badData.error);
  if (badRes.status !== 400 || !badData.error.includes('Unsupported audio format')) {
    throw new Error('Failed to reject unsupported format!');
  }
  console.log('   ✅ Unsupported format rejected correctly.');

  // 2. Test Empty/Silent Audio Detection
  console.log('\n2. Testing empty audio detection (<300 bytes)...');
  const emptyFormData = new FormData();
  const emptyBlob = new Blob([Buffer.alloc(120)], { type: 'audio/wav' });
  emptyFormData.append('audio', emptyBlob, 'silent.wav');
  emptyFormData.append('userId', userId);

  const emptyRes = await fetch(`${baseUrl}/api/voice-notes/process`, {
    method: 'POST',
    headers,
    body: emptyFormData,
  });
  const emptyData = await emptyRes.json();
  console.log(`   Status: ${emptyRes.status}`);
  console.log(`   Result transcription:`, emptyData.transcription);
  if (!emptyData.transcription.includes('No audible speech was detected')) {
    throw new Error('Empty audio was not detected properly!');
  }
  console.log('   ✅ Empty audio detected and handled gracefully.');

  // 3. Test Valid Audio Processing & Smart Note Creation
  console.log('\n3. Testing valid lecture recording upload & processing...');
  const validWav = createSyntheticWavBuffer(2, 8000); // 2 seconds of valid audio
  console.log(`   Created synthetic audio buffer: ${validWav.length} bytes`);

  const validFormData = new FormData();
  const validBlob = new Blob([validWav], { type: 'audio/wav' });
  validFormData.append('audio', validBlob, 'Lecture_OS_Virtual_Memory.wav');
  validFormData.append('userId', userId);
  validFormData.append('query', 'Explain the significance of paging and the MMU');

  const processRes = await fetch(`${baseUrl}/api/voice-notes/process`, {
    method: 'POST',
    headers,
    body: validFormData,
  });
  const processData = await processRes.json();
  console.log(`   Status: ${processRes.status}`);
  console.log(`   Success: ${processData.success}`);
  console.log(`   Generated Note ID: ${processData.noteId}`);
  console.log(`   Chat ID: ${processData.chatId}`);
  console.log(`   Title: "${processData.note?.title}"`);
  console.log(`   Summary snippet: "${processData.summary.slice(0, 180)}..."`);

  if (!processData.success || !processData.noteId) {
    throw new Error('Voice note processing failed!');
  }
  console.log('   ✅ Voice note processed and response received.');

  // 4. Verify Note Record in Database via GET /api/notes/:id
  console.log('\n4. Verifying note saved in SQLite notes table...');
  const noteRes = await fetch(`${baseUrl}/api/notes/${processData.noteId}`, {
    headers,
  });
  const noteData = await noteRes.json();
  console.log(`   Status: ${noteRes.status}`);
  console.log(`   Title: "${noteData.title}"`);
  console.log(`   Source Type: "${noteData.sourceType}"`);
  console.log(`   Tags:`, noteData.tags);
  console.log(`   Short Answers count:`, (noteData.shortAnswers || []).length);
  console.log(`   Key Takeaways count:`, (noteData.keyTakeaways || []).length);

  if (noteData.sourceType !== 'voice_note') {
    throw new Error(`Expected sourceType 'voice_note', got '${noteData.sourceType}'`);
  }
  if (!noteData.tags.includes('voice_note')) {
    throw new Error('Expected tags to include "voice_note"');
  }
  console.log('   ✅ Note record verified in database with source_type: "voice_note".');

  // 5. Verify Chat Message History via GET /api/chats/:id
  console.log('\n5. Verifying message logged to Chat History...');
  const chatRes = await fetch(`${baseUrl}/api/chats/${processData.chatId}`, {
    headers,
  });
  const chatData = await chatRes.json();
  console.log(`   Status: ${chatRes.status}`);
  console.log(`   Chat Title: "${chatData.title}"`);
  console.log(`   Message count: ${chatData.messages?.length}`);

  const lastUserMsg = chatData.messages?.find((m) => m.role === 'user');
  const lastAssistantMsg = chatData.messages?.find((m) => m.role === 'assistant');

  console.log(`   User message attachments:`, lastUserMsg?.attachments?.map((a) => a.type));
  console.log(`   Assistant message snippet: "${lastAssistantMsg?.content?.slice(0, 160)}..."`);

  if (!lastUserMsg?.attachments?.some((a) => a.type === 'voice_note')) {
    throw new Error('Expected user message to include voice_note attachment!');
  }
  if (!lastAssistantMsg?.content) {
    throw new Error('Expected assistant message content to be present!');
  }
  console.log('   ✅ Chat history verified with voice_note attachment and AI response.');

  console.log('\n=== ALL STUDY VOICE NOTE TESTS PASSED SUCCESSFULLY! ===');
}

runVoiceNoteTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
