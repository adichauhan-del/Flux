async function runTests() {
  console.log('=== STARTING AI PERSONALITY END-TO-END VERIFICATION ===\n');

  const userId = 'aarav-mehta';
  const baseUrl = 'http://localhost:5173';
  const headers = {
    'Content-Type': 'application/json',
    'x-user-id': userId,
  };

  // 1. Fetch initial settings
  console.log('1. Testing GET /api/user/settings...');
  const initRes = await fetch(`${baseUrl}/api/user/settings?userId=${userId}`, {
    headers,
  });
  const initData = await initRes.json();
  console.log(`   Status: ${initRes.status}`);
  console.log(`   Initial ai_personality: "${initData.ai_personality}"`);

  // 2. Test invalid personality validation
  console.log('\n2. Testing invalid tone validation (PATCH /api/settings/ai-personality with "pirate")...');
  const invalidRes = await fetch(`${baseUrl}/api/settings/ai-personality`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ aiPersonality: 'pirate', userId }),
  });
  const invalidData = await invalidRes.json();
  console.log(`   Status: ${invalidRes.status} (expected 400)`);
  console.log(`   Error body:`, invalidData);
  if (invalidRes.status !== 400) {
    throw new Error(`Expected status 400 for invalid personality, got ${invalidRes.status}`);
  }

  // 3. Test updating to each of the 3 tones in DB
  const tones = ['friendly', 'genz', 'professional'];
  for (const tone of tones) {
    console.log(`\n3. Testing PATCH /api/settings/ai-personality -> "${tone}"...`);
    const patchRes = await fetch(`${baseUrl}/api/settings/ai-personality`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ aiPersonality: tone, userId }),
    });
    const patchData = await patchRes.json();
    console.log(`   Status: ${patchRes.status}`);
    console.log(`   Response:`, patchData);
    if (!patchData.success || patchData.ai_personality !== tone) {
      throw new Error(`Failed to update personality to ${tone}`);
    }

    // Verify persistence via GET /api/user/settings
    const verifyRes = await fetch(`${baseUrl}/api/user/settings?userId=${userId}`, {
      headers,
    });
    const verifyData = await verifyRes.json();
    console.log(`   Verified persisted in DB: "${verifyData.ai_personality}" === "${tone}"`);
    if (verifyData.ai_personality !== tone) {
      throw new Error(`Database did not persist tone ${tone}`);
    }
  }

  // 4. Test Ask Flux across all 3 personalities with "explain virtual memory"
  console.log('\n4. Testing Ask Flux response generation across all 3 tones...');
  const prompt = 'Explain virtual memory in 2-3 sentences.';

  for (const tone of ['professional', 'friendly', 'genz']) {
    console.log(`\n--- Testing Ask Flux with Tone: [${tone.toUpperCase()}] ---`);
    // First set personality in DB
    await fetch(`${baseUrl}/api/settings/ai-personality`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ aiPersonality: tone, userId }),
    });

    const askRes = await fetch(`${baseUrl}/api/askflux`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        query: prompt,
        userId,
      }),
    });

    console.log(`Status: ${askRes.status}`);
    const askData = await askRes.json();
    const answer = askData.answer || askData.reply || '';
    console.log(`Response Snippet:\n${answer.slice(0, 450)}...\n`);
  }

  console.log('\n=== ALL PERSONALITY TESTS COMPLETED SUCCESSFULLY! ===');
}

runTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
