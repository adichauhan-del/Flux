async function runComprehensiveVerification() {
  console.log('=== RUNNING COMPREHENSIVE MULTI-SERVICE AI TONE AUDIT ===\n');

  const userId = 'aarav-mehta';
  const baseUrl = 'http://localhost:5173';
  const headers = {
    'Content-Type': 'application/json',
    'x-user-id': userId,
  };

  for (const tone of ['professional', 'friendly', 'genz']) {
    console.log(`\n======================================================`);
    console.log(`⭐ TESTING TONE: ${tone.toUpperCase()}`);
    console.log(`======================================================`);

    // 1. Save tone to UserSettings in DB
    const patchRes = await fetch(`${baseUrl}/api/settings/ai-personality`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ aiPersonality: tone, userId }),
    });
    const patchData = await patchRes.json();
    console.log(`1. PATCH /api/settings/ai-personality -> status: ${patchRes.status}, db tone: ${patchData.ai_personality}`);

    // 2. Ask Flux Chat
    console.log(`2. Testing Ask Flux Chat with question: "Explain virtual memory"`);
    const askRes = await fetch(`${baseUrl}/api/askflux`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query: 'Explain virtual memory in 2-3 sentences.', userId }),
    });
    const askData = await askRes.json();
    console.log(`   Ask Flux Answer:\n   ${(askData.answer || '').slice(0, 300)}...\n`);

    // 3. Study Buddy Greeting
    console.log(`3. Testing Study Buddy Greeting:`);
    const greetRes = await fetch(`${baseUrl}/api/study-buddy/greeting`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ userId }),
    });
    const greetData = await greetRes.json();
    console.log(`   Greeting: "${greetData.message}"\n`);

    // 4. MCQ Mistake Teaching
    console.log(`4. Testing Assessment Hub MCQ Mistake Teaching:`);
    const mcqRes = await fetch(`${baseUrl}/api/assessment/mcq/mistake-teaching`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        userId,
        missedQuestions: [
          {
            question: 'What happens during a page fault?',
            options: ['CPU halts', 'OS fetches page from disk swap to RAM', 'Cache is flushed', 'Process terminates'],
            answer: 'OS fetches page from disk swap to RAM',
            userChoice: 'CPU halts',
          },
        ],
      }),
    });
    const mcqData = await mcqRes.json();
    const item = mcqData.teachingBlocks?.[0];
    if (item) {
      console.log(`   Why wrong explanation: "${item.whyUserChoiceWrong}"`);
      console.log(`   Memory Tip: "${item.memoryTip}"\n`);
    }
  }

  console.log('\n=== ALL MULTI-SERVICE AUDITS COMPLETED SUCCESSFULLY! ===');
}

runComprehensiveVerification().catch((err) => {
  console.error('Audit failed:', err);
  process.exit(1);
});
